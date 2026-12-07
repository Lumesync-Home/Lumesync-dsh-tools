/**
 * Host half of lumesync-rainbow. The browser half ships via
 * exports["./client"] and is discovered through the package.json dsh.client
 * declaration.
 *
 * v7 (2026-11-26, DSH 0.2.x migration):
 *  - the host no longer registers a settings namespace. On 0.2.x `ctx.settings`
 *    exposes only `configure / describe / update / replace / mutate`; the
 *    `register` and `installSection` entry points this file used to prefer are
 *    gone, so both branches were dead code that silently did nothing.
 *  - `schemastery` is therefore no longer a dependency. The config shape is
 *    documented by the client half's DEFAULTS/normalizeConfig, which is the
 *    copy that actually validates; this half treats the file as opaque JSON.
 *  - the remaining job is the config file layer: read/write
 *    `<plugin>/lume-appearance.config.json` (atomic write; a bad or missing
 *    file is silently ignored so the client keeps its built-in defaults) and
 *    expose the plugin-private route `GET|POST /api/lume-appearance/config`.
 *    `ctx.webServer.register` and the WebRoute contract are unchanged on 0.2.x.
 *  - the handler never throws: on any read/write failure it answers a
 *    well-formed JSON error and stays silent, because the Web shell must not
 *    go down over an appearance preference.
 */

import { existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

/** Legacy config location: beside package.json. Still READ as a fallback so an
 *  existing config keeps working, but never written again. */
const LEGACY_CONFIG_PATH = join(dirname(fileURLToPath(import.meta.url)), '..', 'lume-appearance.config.json')

/** Absolute path of the server-side config file.
 *
 *  It MUST NOT live in the package directory: a tgz-installed package sits in
 *  the package manager's store, and a reinstall or upgrade replaces that
 *  directory wholesale — silently discarding the user's appearance settings.
 *
 *  `DSH_HOME` is the installation's stable per-user root, so the config goes
 *  under `plugin-data/<package>/` there. NOTE: the DSH_* variables are injected
 *  into tool shells, NOT into the desktop app's own process — measured on
 *  0.4.0, where `process.env.DSH_HOME` was empty inside the Host. That made the
 *  first version of this function fall through to the package directory and
 *  keep losing the file on every upgrade. `os.homedir() + '.dsh'` is DSH's
 *  documented default home, so it carries the case where the variable is
 *  absent; the package directory remains the last resort. */
function resolveDshHome() {
  const fromEnv = process.env.DSH_HOME
  if (typeof fromEnv === 'string' && fromEnv.trim() !== '') return fromEnv.trim()
  try {
    const home = homedir()
    if (typeof home === 'string' && home.trim() !== '') return join(home.trim(), '.dsh')
  } catch (_error) {}
  return ''
}

function resolveConfigPath() {
  const home = resolveDshHome()
  if (home !== '') return join(home, 'plugin-data', 'lumesync-rainbow', 'lume-appearance.config.json')
  return LEGACY_CONFIG_PATH
}

const CONFIG_PATH = resolveConfigPath()

/** Plugin-private route the browser half reads (GET) and writes (POST). */
const CONFIG_ROUTE = '/api/lume-appearance/config'
/** Upper bound for one POSTed config body (the seed with a wallpaper ~130 KB). */
const CONFIG_BODY_MAX_BYTES = 4 * 1024 * 1024

/** Read + parse the config file; any failure (missing, unreadable, bad JSON,
 *  non-object) yields null so the caller keeps the built-in defaults. The
 *  legacy package-directory file is consulted only when the stable path has
 *  nothing yet, so one upgrade does not look like a reset. */
function readConfigFile() {
  const fromStable = parseConfigFile(CONFIG_PATH)
  if (fromStable !== null) return fromStable
  return CONFIG_PATH === LEGACY_CONFIG_PATH ? null : parseConfigFile(LEGACY_CONFIG_PATH)
}

function parseConfigFile(path) {
  try {
    if (!existsSync(path)) return null
    const parsed = JSON.parse(readFileSync(path, 'utf8'))
    return parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null
  } catch (_error) {
    return null
  }
}

/** Atomically replace the config file (temp file + rename, with a Windows
 *  locked-target fallback). Returns whether the file was written; never throws. */
function writeConfigFile(config) {
  try {
    const dir = dirname(CONFIG_PATH)
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
    const json = JSON.stringify(config, null, 2)
    const tmp = join(dir, `.lume-appearance.config.${process.pid}.${Date.now()}.tmp`)
    writeFileSync(tmp, json, 'utf8')
    try {
      renameSync(tmp, CONFIG_PATH)
    } catch (_renameError) {
      try { if (existsSync(CONFIG_PATH)) unlinkSync(CONFIG_PATH) } catch (_unlinkError) {}
      try {
        renameSync(tmp, CONFIG_PATH)
      } catch (_retryError) {
        writeFileSync(CONFIG_PATH, json, 'utf8')
        try { unlinkSync(tmp) } catch (_cleanupError) {}
      }
    }
    return true
  } catch (_error) {
    return false
  }
}

/** Bounded lenient JSON body reader; resolves null on empty, invalid, or
 *  over-limit bodies. Never rejects. */
function readJsonBody(req, maxBytes) {
  return new Promise((resolve) => {
    const chunks = []
    let size = 0
    let settled = false
    const finish = (value) => {
      if (settled) return
      settled = true
      resolve(value)
    }
    try {
      req.on('data', (chunk) => {
        if (settled) return
        size += chunk.length
        if (size > maxBytes) {
          finish(null)
          try { req.destroy() } catch (_error) {}
          return
        }
        chunks.push(chunk)
      })
      req.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8')
        if (text === '') { finish(null); return }
        try { finish(JSON.parse(text)) } catch (_error) { finish(null) }
      })
      req.on('error', () => finish(null))
    } catch (_error) {
      finish(null)
    }
  })
}

/** Write one JSON response without throwing. */
function respondJson(res, status, body) {
  try {
    res.writeHead(status, {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'referrer-policy': 'no-referrer',
    })
    res.end(JSON.stringify(body))
  } catch (_error) {
    try { res.end() } catch (_error2) {}
  }
}

const DIAG_ROUTE = '/api/lume-appearance/diag'
const DIAG_PATH = join(dirname(CONFIG_PATH), 'lume-appearance.diag.json')
const DIAG_BODY_MAX_BYTES = 1024 * 1024

function readDiagFile() {
  try {
    if (!existsSync(DIAG_PATH)) return {}
    return JSON.parse(readFileSync(DIAG_PATH, 'utf8'))
  } catch (_error) {
    return {}
  }
}

function writeDiagFile(value) {
  try {
    writeFileSync(DIAG_PATH, JSON.stringify(value, null, 2), 'utf8')
    return true
  } catch (_error) {
    return false
  }
}

/** Register the private config route on the injected WebServer. Mounting
 *  problems are logged, never thrown (the web shell must not go down). */
function registerConfigRoutes(ctx) {
  const route = {
    kind: 'exact',
    path: CONFIG_ROUTE,
    handler: async (req, res) => {
      try {
        const method = req.method || 'GET'
        if (method === 'GET' || method === 'HEAD') {
          respondJson(res, 200, readConfigFile() ?? {})
          return
        }
        if (method !== 'POST') {
          respondJson(res, 405, { ok: false, error: 'method-not-allowed' })
          return
        }
        const body = await readJsonBody(req, CONFIG_BODY_MAX_BYTES)
        if (body === null || typeof body !== 'object' || Array.isArray(body)) {
          respondJson(res, 200, { ok: false, error: 'invalid-body' })
          return
        }
        respondJson(res, 200, { ok: writeConfigFile(body) })
      } catch (_error) {
        respondJson(res, 200, { ok: false, error: 'write-failed' })
      }
    },
  }
  try {
    ctx.effect(() => {
      const disposes = []
      try {
        disposes.push(ctx.webServer.register(route))
        console.info(`[lume-appearance] config route ready: ${CONFIG_ROUTE}`)
      } catch (error) {
        console.error('[lume-appearance] config route registration failed:', error)
      }
      // Diagnostic sink: the client posts its element stack here so the docked
      // panel layer can be identified from a real DOM instead of guessed names.
      try {
        disposes.push(ctx.webServer.register({
          kind: 'exact',
          path: DIAG_ROUTE,
          handler: async (req, res) => {
            try {
              const method = req.method || 'GET'
              if (method === 'GET' || method === 'HEAD') {
                respondJson(res, 200, readDiagFile())
                return
              }
              if (method !== 'POST') {
                respondJson(res, 405, { ok: false, error: 'method-not-allowed' })
                return
              }
              const body = await readJsonBody(req, DIAG_BODY_MAX_BYTES)
              if (body === null) {
                respondJson(res, 200, { ok: false, error: 'invalid-body' })
                return
              }
              respondJson(res, 200, { ok: writeDiagFile(body) })
            } catch (_error) {
              respondJson(res, 200, { ok: false, error: 'diag-failed' })
            }
          },
        }))
      } catch (error) {
        console.error('[lume-appearance] diag route registration failed:', error)
      }
      return () => {
        for (const dispose of disposes) {
          try { if (typeof dispose === 'function') dispose() } catch (_error) {}
        }
      }
    }, 'lume-appearance: config route')
  } catch (error) {
    console.error('[lume-appearance] config route effect failed:', error)
  }
}

export const inject = ['webServer']

/**
 * Mount the config file layer. The appearance itself is entirely client-side.
 * @param ctx - host plugin context.
 */
export function apply(ctx) {
  registerConfigRoutes(ctx)
}
