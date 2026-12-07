window.__ModuleLoader__.load({
	id: "lumesync-rainbow",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		let React = require("react");

		//#region color utilities
		function clamp255(n) { return Math.max(0, Math.min(255, Math.round(n))); }
		function clamp01(n) { return n < 0 ? 0 : n > 1 ? 1 : n; }
		function normHex(v, fallback) {
			if (typeof v !== "string") return fallback;
			var s = v.trim().replace(/^#/, "");
			if (/^[0-9a-fA-F]{3}$/.test(s)) s = s.split("").map(function (c) { return c + c; }).join("");
			return /^[0-9a-fA-F]{6}$/.test(s) ? "#" + s.toLowerCase() : fallback;
		}
		function hexToRgb(hex) {
			var s = hex.slice(1);
			return {
				r: parseInt(s.slice(0, 2), 16),
				g: parseInt(s.slice(2, 4), 16),
				b: parseInt(s.slice(4, 6), 16)
			};
		}
		function toHex(c) {
			return "#" + [c.r, c.g, c.b].map(function (x) {
				return clamp255(x).toString(16).padStart(2, "0");
			}).join("");
		}
		function mix(a, b, t) {
			return { r: a.r + (b.r - a.r) * t, g: a.g + (b.g - a.g) * t, b: a.b + (b.b - a.b) * t };
		}
		function lighten(c, amt) { return mix(c, { r: 255, g: 255, b: 255 }, amt); }
		function darken(c, amt) { return mix(c, { r: 0, g: 0, b: 0 }, amt); }
		function relLum(c) {
			function f(v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
			return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
		}
		function inkOf(c) { return relLum(c) > 0.55 ? "#111418" : "#ffffff"; }
		function rgba(c, a) {
			return "rgba(" + clamp255(c.r) + ", " + clamp255(c.g) + ", " + clamp255(c.b) + ", " + a + ")";
		}
		function isDataUrl(v) {
			return typeof v === "string" && /^data:image\//i.test(v.trim());
		}
		//#endregion

		//#region config model
		const NS = "lume-appearance";
		const DEFAULTS = {
			accentLight: "#7ba14f",
			bgLight: "#f4f4f2",
			fgLight: "#2b3440",
			contrastLight: 100,
			accentDark: "#b9e28a",
			bgDark: "#0d1117",
			fgDark: "#dbe3ea",
			contrastDark: 100,
			cjkFont: "",
			latinFont: "",
			codeFont: "",
			bubbleLight: "",
			bubbleInkLight: "",
			bubbleDark: "",
			bubbleInkDark: "",
			bubbleMaterial: "solid",
			sendMaterial: "solid",
			glassAlpha: 55,
			glassBlur: 5,
			bgKind: "color",
			bgGradFrom: "#1f2937",
			bgGradTo: "#4b5563",
			bgGradAngle: 135,
			bgImageLight: "",
			bgImageDark: "",
			bgSurfaceAlpha: 78,
			bgBlur: 0,
			paletteTint: 25,
			// Opacity of the docked preview panel once it overlays content (narrow).
			paneAlpha: 88,
			// Temporary diagnostic: colour-codes the candidate "dock panel" layers so a
			// report can name the element that actually paints. Never shipped on.
			debugLayers: false,
			// Container / secondary colours are always derived since 1.0.0 — no
			// toggle: a half-themed UI is worse than a fully themed one.
		};
		const BG_KINDS = ["color", "gradient", "image"];
		const MATERIALS = ["solid", "translucent", "glass", "haze"];
		// Edge-refraction filter id (the reference's bare <feDisplacementMap>).
		const REFRACT_ID = "lume-appearance-refract";
		const REFRACT_FILTER_ID = "lume-glass-refract";
		function pickStr(v, d) { return typeof v === "string" ? v : d; }
		function pickMaterial(v) { return MATERIALS.indexOf(v) === -1 ? "solid" : v; }
		function pickNum(v, d, min, max) {
			var lo = typeof min === "number" ? min : 0;
			var hi = typeof max === "number" ? max : 100;
			return typeof v === "number" && isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : d;
		}
		function pickHex(v, d) {
			var n = normHex(v, null);
			return n === null ? d : n;
		}
		function pickImg(v) { return isDataUrl(v) ? v.trim() : ""; }
		function normalizeConfig(value) {
			var v = value && typeof value === "object" ? value : {};
			var kind = pickStr(v.bgKind, DEFAULTS.bgKind);
			if (BG_KINDS.indexOf(kind) === -1) kind = DEFAULTS.bgKind;
			return {
				accentLight: normHex(v.accentLight, DEFAULTS.accentLight),
				bgLight: normHex(v.bgLight, DEFAULTS.bgLight),
				fgLight: normHex(v.fgLight, DEFAULTS.fgLight),
				contrastLight: pickNum(v.contrastLight, DEFAULTS.contrastLight, 0, 100),
				accentDark: normHex(v.accentDark, DEFAULTS.accentDark),
				bgDark: normHex(v.bgDark, DEFAULTS.bgDark),
				fgDark: normHex(v.fgDark, DEFAULTS.fgDark),
				contrastDark: pickNum(v.contrastDark, DEFAULTS.contrastDark, 0, 100),
				cjkFont: pickStr(v.cjkFont, DEFAULTS.cjkFont).trim(),
				latinFont: pickStr(v.latinFont, DEFAULTS.latinFont).trim(),
				codeFont: pickStr(v.codeFont, DEFAULTS.codeFont).trim(),
				bubbleLight: pickHex(v.bubbleLight, ""),
				bubbleInkLight: pickHex(v.bubbleInkLight, ""),
				bubbleDark: pickHex(v.bubbleDark, ""),
				bubbleInkDark: pickHex(v.bubbleInkDark, ""),
				bubbleMaterial: pickMaterial(v.bubbleMaterial),
				sendMaterial: pickMaterial(v.sendMaterial),
				glassAlpha: pickNum(v.glassAlpha, DEFAULTS.glassAlpha, 0, 100),
				glassBlur: pickNum(v.glassBlur, DEFAULTS.glassBlur, 0, 24),
				bgKind: kind,
				bgGradFrom: pickHex(v.bgGradFrom, DEFAULTS.bgGradFrom),
				bgGradTo: pickHex(v.bgGradTo, DEFAULTS.bgGradTo),
				bgGradAngle: pickNum(v.bgGradAngle, DEFAULTS.bgGradAngle, 0, 360),
				bgImageLight: pickImg(v.bgImageLight),
				bgImageDark: pickImg(v.bgImageDark),
				bgSurfaceAlpha: pickNum(v.bgSurfaceAlpha, DEFAULTS.bgSurfaceAlpha, 0, 100),
				bgBlur: pickNum(v.bgBlur, DEFAULTS.bgBlur, 0, 40),
				paletteTint: pickNum(v.paletteTint, DEFAULTS.paletteTint, 0, 100),
				paneAlpha: pickNum(v.paneAlpha, DEFAULTS.paneAlpha, 40, 100),
				debugLayers: v.debugLayers === true
			};
		}
		//#endregion

		//#region server config file (v6-dev)
		// The host half stores one `lume-appearance.config.json` and exposes it
		// on this plugin-private route. The server config is the DEFAULT layer:
		// it overrides the built-in DEFAULTS, and the user's runtime settings
		// (snapshot.user) override it in turn. On a phone / per-origin page
		// whose settings scope stays process-local (memory mode) there is no
		// user layer, so the look comes straight from the server config.
		const SERVER_CONFIG_ROUTE = "/api/lume-appearance/config";
		function isPlainObject(v) {
			return typeof v === "object" && v !== null && !Array.isArray(v);
		}
		function fetchServerConfig(done) {
			try {
				if (typeof fetch !== "function") { done(null); return; }
				fetch(SERVER_CONFIG_ROUTE, {
					method: "GET",
					headers: { accept: "application/json" },
					credentials: "same-origin",
					cache: "no-store"
				}).then(function (res) {
					return res && res.ok ? res.json() : null;
				}).then(function (data) {
					done(isPlainObject(data) ? data : null);
				}).catch(function () { done(null); });
			} catch (e) {
				done(null);
			}
		}
		function pushServerConfig(config, done) {
			try {
				if (typeof fetch !== "function") { done("写入失败（已忽略）"); return; }
				fetch(SERVER_CONFIG_ROUTE, {
					method: "POST",
					headers: { "content-type": "application/json" },
					credentials: "same-origin",
					body: JSON.stringify(config)
				}).then(function (res) {
					return res && res.ok ? res.json() : null;
				}).then(function (body) {
					done(body && body.ok ? "已写入 · 全端同款" : "写入失败（已忽略）");
				}).catch(function () { done("写入失败（已忽略）"); });
			} catch (e) {
				done("写入失败（已忽略）");
			}
		}
		//#endregion

		//#region palette extraction (upload one image -> the 5 base colours x light/dark)
		// The whole pipeline runs in the browser: the file never leaves the page,
		// nothing is uploaded, and only the resulting hex values are stored.
		//
		// Why OKLab and not RGB/HSV: "dominant colour" has to mean "looks
		// distinct" to a human. Euclidean distance in sRGB (and hue-first
		// clustering in HSV) happily reports a stray saturated logo pixel as the
		// main accent, because it is far from the backdrop in RGB while carrying
		// almost none of the picture's area. OKLab is approximately perceptually
		// uniform, so k-means there groups what an eye groups.
		//
		// The UI only ever needs the 5 fields the panel already exposes
		// (accent / bg / fg per scheme; bubble and bubble-ink stay "auto" and are
		// derived from them by buildSchemeCss). So extraction stops at those and
		// the entire token layer keeps working untouched.
		const PALETTE_SAMPLE_MAX = 96;
		const PALETTE_CLUSTERS = 6;

		function srgbToLinear(v) {
			v = v / 255;
			return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
		}
		function linearToSrgb255(v) {
			var s = v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(Math.max(v, 0), 1 / 2.4) - 0.055;
			return s * 255;
		}
		function rgbToOklab(rgb) {
			var R = srgbToLinear(rgb.r), G = srgbToLinear(rgb.g), B = srgbToLinear(rgb.b);
			var l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
			var m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
			var s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
			return {
				L: 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
				a: 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
				b: 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s
			};
		}
		/** OKLab -> linear sRGB floats (may leave [0,1]; the caller checks gamut). */
		function oklabToLinearRgb(ok) {
			var l_ = ok.L + 0.3963377774 * ok.a + 0.2158037573 * ok.b;
			var m_ = ok.L - 0.1055613458 * ok.a - 0.0638541728 * ok.b;
			var s_ = ok.L - 0.0894841775 * ok.a - 1.2914855480 * ok.b;
			var l = l_ * l_ * l_, m = m_ * m_ * m_, s = s_ * s_ * s_;
			return {
				R: 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
				G: -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
				B: -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
			};
		}
		function inGamut(lin) {
			var eps = 0.0015;
			return lin.R >= -eps && lin.R <= 1 + eps && lin.G >= -eps && lin.G <= 1 + eps && lin.B >= -eps && lin.B <= 1 + eps;
		}
		function chromaOf(c) { return Math.sqrt(c.a * c.a + c.b * c.b); }
		function hueOf(c) { return Math.atan2(c.b, c.a) * 180 / Math.PI; }
		function hueDelta(h1, h2) {
			var d = Math.abs(((h1 - h2) % 360 + 360) % 360);
			return d > 180 ? 360 - d : d;
		}
		/** Build a hex colour from OKLCH, shrinking chroma until it fits sRGB. */
		function lchToHex(L, C, hueDeg) {
			var rad = hueDeg * Math.PI / 180;
			var ok = { L: Math.max(0, Math.min(1, L)), a: Math.cos(rad) * C, b: Math.sin(rad) * C };
			for (var i = 0; i < 16; i++) {
				if (inGamut(oklabToLinearRgb(ok))) break;
				ok.a *= 0.88;
				ok.b *= 0.88;
			}
			var lin = oklabToLinearRgb(ok);
			return toHex({
				r: linearToSrgb255(lin.R),
				g: linearToSrgb255(lin.G),
				b: linearToSrgb255(lin.B)
			});
		}
		function contrastRatio(hexA, hexB) {
			var a = relLum(hexToRgb(hexA)) + 0.05;
			var b = relLum(hexToRgb(hexB)) + 0.05;
			return a > b ? a / b : b / a;
		}
		function dist2(p, q) {
			var dL = p.L - q.L, da = p.a - q.a, db = p.b - q.b;
			return dL * dL + da * da + db * db;
		}

		/** Decode an uploaded file into a small ImageData-like object. */
		function readImagePixels(file, done, fail) {
			try {
				var reader = new FileReader();
				reader.onerror = function () { fail && fail("read-failed"); };
				reader.onload = function () {
					var url = String(reader.result || "");
					if (!/^data:image\//i.test(url)) { fail && fail("not-image"); return; }
					var img = new Image();
					img.onerror = function () { fail && fail("decode-failed"); };
					img.onload = function () {
						try {
							var w = img.naturalWidth || img.width;
							var h = img.naturalHeight || img.height;
							var scale = Math.min(1, PALETTE_SAMPLE_MAX / Math.max(w, h));
							var cw = Math.max(1, Math.round(w * scale));
							var ch = Math.max(1, Math.round(h * scale));
							var canvas = document.createElement("canvas");
							canvas.width = cw;
							canvas.height = ch;
							var g = canvas.getContext("2d");
							g.drawImage(img, 0, 0, cw, ch);
							done(g.getImageData(0, 0, cw, ch));
						} catch (e) { fail && fail(String(e)); }
					};
					img.src = url;
				};
				reader.readAsDataURL(file);
			} catch (e) {
				fail && fail(String(e));
			}
		}

		/** Keep the pixels that carry colour information. Near-black and
		 *  near-white pixels dominate almost every photo yet say nothing about
		 *  its palette; if filtering removes everything, fall back to all. */
		function collectSamples(imageData) {
			var px = imageData && imageData.data;
			if (!px) return [];
			var all = [];
			var useful = [];
			for (var i = 0; i + 3 < px.length; i += 4) {
				if (px[i + 3] < 128) continue;
				var lab = rgbToOklab({ r: px[i], g: px[i + 1], b: px[i + 2] });
				all.push(lab);
				if (lab.L > 0.05 && lab.L < 0.97) useful.push(lab);
			}
			return useful.length >= 12 ? useful : all;
		}

		/** Deterministic k-means in OKLab: farthest-point seeding (no RNG, so the
		 *  same image always yields the same palette) then Lloyd iterations. */
		function clusterSamples(samples, k) {
			var n = samples.length;
			if (n === 0) return [];
			k = Math.min(k, n);
			var mean = { L: 0, a: 0, b: 0 };
			for (var i = 0; i < n; i++) { mean.L += samples[i].L; mean.a += samples[i].a; mean.b += samples[i].b; }
			mean.L /= n; mean.a /= n; mean.b /= n;
			var centers = [];
			var first = 0, best = Infinity;
			for (i = 0; i < n; i++) {
				var d = dist2(samples[i], mean);
				if (d < best) { best = d; first = i; }
			}
			centers.push({ L: samples[first].L, a: samples[first].a, b: samples[first].b });
			while (centers.length < k) {
				var pick = 0, pickD = -1;
				for (i = 0; i < n; i++) {
					var nearest = Infinity;
					for (var c = 0; c < centers.length; c++) {
						var cd = dist2(samples[i], centers[c]);
						if (cd < nearest) nearest = cd;
					}
					if (nearest > pickD) { pickD = nearest; pick = i; }
				}
				centers.push({ L: samples[pick].L, a: samples[pick].a, b: samples[pick].b });
			}
			var assign = new Array(n);
			for (var iter = 0; iter < 10; iter++) {
				var sums = [];
				for (c = 0; c < centers.length; c++) sums.push({ L: 0, a: 0, b: 0, n: 0 });
				for (i = 0; i < n; i++) {
					var bi = 0, bd = Infinity;
					for (c = 0; c < centers.length; c++) {
						var dd = dist2(samples[i], centers[c]);
						if (dd < bd) { bd = dd; bi = c; }
					}
					assign[i] = bi;
					sums[bi].L += samples[i].L;
					sums[bi].a += samples[i].a;
					sums[bi].b += samples[i].b;
					sums[bi].n++;
				}
				for (c = 0; c < centers.length; c++) {
					if (!sums[c].n) continue;
					centers[c] = { L: sums[c].L / sums[c].n, a: sums[c].a / sums[c].n, b: sums[c].b / sums[c].n };
				}
			}
			var counts = new Array(centers.length).fill(0);
			for (i = 0; i < n; i++) counts[assign[i]]++;
			return centers.map(function (cItem, idx) {
				return { L: cItem.L, a: cItem.a, b: cItem.b, share: counts[idx] / n };
			}).filter(function (cItem) { return cItem.share > 0; });
		}

		/** Lightest passing tone: walk L toward the background and stop at the
		 *  first value that still clears the contrast target, so the result is
		 *  the softest legible tone rather than the harshest one. */
		function solveInk(bgHex, hueDeg, dark, target, chroma) {
			var C = typeof chroma === "number" ? chroma : 0.022;
			var hex = lchToHex(dark ? 0.96 : 0.12, C, hueDeg);
			var step, from, to;
			if (dark) { from = 0.72; to = 0.99; step = 0.01; }
			else { from = 0.52; to = 0.06; step = -0.01; }
			for (var L = from; dark ? L <= to : L >= to; L += step) {
				var candidate = lchToHex(L, C, hueDeg);
				if (contrastRatio(candidate, bgHex) >= target) return candidate;
			}
			return hex;
		}

		/** Clusters -> the 5 panel fields for both schemes.
		 *  `tint` (0..100) is the user's "background tint strength": taste about
		 *  how coloured a full-page background may look varies, so it is a knob
		 *  rather than a constant. 35 ≈ OKLab chroma 0.009 — a tint you can
		 *  name, not a coloured sheet; 0 is neutral, 100 is the most this
		 *  pipeline will ever apply. */
		/** Clusters -> the 5 panel fields for both schemes.
		 *
		 *  The role model below comes from the user's own hand-tuned palettes,
		 *  measured in OKLCH instead of guessed:
		 *
		 *    accent    = the most chromatic MAIN colour (a main colour is one
		 *                with real area, so a 4% neon highlight can no longer
		 *                beat the 35% body colour)
		 *    bg        = lowest saturation, in the ACCENT's hue family
		 *    fg        = accent hue, low chroma, solved for contrast
		 *                (reference: 15 deg from accent, 10.9:1)
		 *    bubble    = the COMPLEMENT of the accent hue
		 *                (reference: 173 deg away; blue accent -> peach bubble)
		 *    bubbleInk = a tone in the bubble's own family, one step darker in
		 *                light / lighter in dark (reference: 18 deg from bubble,
		 *                7.4:1)
		 *
		 *  Lightness targets come from the same reference: accent 0.573/0.541,
		 *  bg 0.965/0.34, bubble 0.89/0.58.
		 *
		 *  `tint` (0..100) is the background tint strength: 0 is neutral, 100 is
		 *  the most this pipeline will ever apply. How coloured a full-page
		 *  background may look is taste, so it stays a knob.
		 */
		function derivePalette(clusters, tint) {
			if (!clusters || !clusters.length) return null;
			var strength = typeof tint === "number" && isFinite(tint) ? Math.max(0, Math.min(100, tint)) : 25;
			var sorted = clusters.slice().sort(function (x, y) { return y.share - x.share; });

			// 1. accent = most chromatic MAIN colour.
			var main = sorted.filter(function (c) { return c.share >= 0.08; });
			if (main.length < 2) main = sorted.slice(0, Math.min(3, sorted.length));
			var accentPick = null;
			var bestChroma = 0;
			for (var i = 0; i < main.length; i++) {
				var cc = chromaOf(main[i]);
				if (cc > bestChroma) { bestChroma = cc; accentPick = main[i]; }
			}
			var accentFromImage = !!(accentPick && bestChroma >= 0.03);
			var accentHue = accentFromImage ? hueOf(accentPick) : (hueOf(sorted[0]) + 32);
			var accentChroma = accentFromImage ? Math.max(0.10, Math.min(0.20, bestChroma * 1.15)) : 0.12;

			// 2. background: lowest saturation, in the accent's hue family. Chroma
			//    stays tiny because it covers the whole page (the plugin's own
			//    neutral defaults are ~0.004).
			var bgChromaLight = 0.002 + 0.020 * strength / 100;
			var bgChromaDark = 0.004 + 0.034 * strength / 100;
			var bgLight = lchToHex(0.965, bgChromaLight, accentHue);
			var bgDark = lchToHex(0.34, bgChromaDark, accentHue);

			// 3. accent pair.
			var accentLight = lchToHex(0.573, accentChroma, accentHue);
			var accentDark = lchToHex(0.541, accentChroma * 0.84, accentHue);

			// 4. foreground: same family as the accent, solved for contrast.
			var fgLight = solveInk(bgLight, accentHue, false, 10, 0.060);
			var fgDark = solveInk(bgDark, accentHue, true, 7.5, 0.070);

			// 5. bubble: the complement of the accent, rotated slightly warm. The
			//    reference palettes are 173 deg (light) and 130 deg (dark) off the
			//    accent, i.e. 7 deg and 50 deg toward red: a pure complement at
			//    mid-dark lightness lands in the yellow-green zone and reads as
			//    olive (#91763f) instead of the intended terracotta (#A86F5C).
			var bubbleHueLight = accentHue + 180 - 7;
			var bubbleHueDark = accentHue + 180 - 50;
			var bubbleChroma = Math.max(0.030, Math.min(0.080, accentChroma * 0.35));
			var bubbleLight = lchToHex(0.89, bubbleChroma, bubbleHueLight);
			var bubbleDark = lchToHex(0.58, Math.min(0.090, bubbleChroma * 1.15), bubbleHueDark);

			// 6. bubble ink: one step inside the bubble's own family, 18 deg
			//    warmer than the bubble. This token also paints the composer
			//    input text, so it has to stay readable; the dark reference sits
			//    at only 2.0:1, which cannot be shipped.
			var bubbleInkLight = solveInk(bubbleLight, bubbleHueLight - 18, false, 7, 0.035);
			var bubbleInkDark = solveInk(bubbleDark, bubbleHueDark - 18, true, 4.5, 0.040);

			var swatches = sorted.slice(0, 5).map(function (c) {
				return { hex: lchToHex(c.L, Math.max(chromaOf(c), 0.008), hueOf(c)), share: c.share };
			});

			return {
				accentLight: accentLight,
				bgLight: bgLight,
				fgLight: fgLight,
				bubbleLight: bubbleLight,
				bubbleInkLight: bubbleInkLight,
				accentDark: accentDark,
				bgDark: bgDark,
				fgDark: fgDark,
				bubbleDark: bubbleDark,
				bubbleInkDark: bubbleInkDark,
				swatches: swatches,
				accentFromImage: accentFromImage
			};
		}		/** Sample + cluster only: the UI keeps this so the tint slider can
		 *  re-derive a preview without decoding the picture again. */
		function extractClusters(imageData) {
			var samples = collectSamples(imageData);
			if (!samples.length) return null;
			return clusterSamples(samples, PALETTE_CLUSTERS);
		}

		function extractPalette(imageData, tint) {
			return derivePalette(extractClusters(imageData), tint);
		}
		//#endregion

		//#region CSS generation
		function declLines(pairs, important) {
			return pairs.map(function (pair) {
				return "  " + pair[0] + ": " + pair[1] + (important ? " !important" : "") + ";";
			}).join("\n");
		}
		function buildSchemeCss(selector, s, dark) {
			var accent = hexToRgb(s.accent);
			var bg = hexToRgb(s.bg);
			var fg = mix(bg, hexToRgb(s.fg), clamp01(s.contrast / 100));
			var accentHover = toHex(lighten(accent, 0.15));
			var accentInk = inkOf(accent);
			var layer1 = dark ? toHex(lighten(bg, 0.035)) : toHex(mix(bg, fg, 0.025));
			var layer2 = dark ? toHex(lighten(bg, 0.06)) : toHex(mix(bg, fg, 0.05));
			var layer3 = dark ? toHex(lighten(bg, 0.095)) : toHex(mix(bg, fg, 0.075));
			var overlay = dark ? toHex(lighten(bg, 0.22)) : toHex(mix(fg, bg, 0.25));
			var labelPrimary = toHex(fg);
			var labelPrimaryDimmed = toHex(mix(fg, bg, 0.15));
			var labelPrimaryInverted = dark ? toHex(mix(bg, fg, 0.05)) : "#ffffff";
			var labelPrimaryForeground = labelPrimary;
			var labelSecondary = toHex(mix(fg, bg, 0.30));
			var labelTertiary = toHex(mix(fg, bg, 0.48));
			var labelCaption = toHex(mix(fg, bg, 0.65));
			var labelDimmed = toHex(mix(fg, bg, 0.80));
			var borderInk = dark ? { r: 255, g: 255, b: 255 } : { r: 0, g: 0, b: 0 };
			var scrollBgL1 = dark ? toHex(mix(fg, bg, 0.55)) : toHex(mix(fg, bg, 0.75));
			var scrollBgL2 = dark ? toHex(mix(fg, bg, 0.68)) : toHex(mix(fg, bg, 0.82));
			var scrollHoverL1 = dark ? toHex(mix(fg, bg, 0.35)) : toHex(mix(fg, bg, 0.55));
			var scrollHoverL2 = toHex(mix(fg, bg, dark ? 0.30 : 0.52));
			var accentDim = rgba(accent, dark ? 0.18 : 0.16);
			var accentGlow = rgba(accent, dark ? 0.5 : 0.35);
			var skeleton = dark ? toHex(lighten(bg, 0.04)) : toHex(mix(bg, fg, 0.04));

			// A. bubble: explicit override, else derived from base palette.
			var bubble = normHex(s.bubble, null) || (dark ? toHex(lighten(bg, 0.05)) : toHex(mix(bg, accent, 0.04)));
			var bubbleHl = toHex(dark ? lighten(hexToRgb(bubble), 0.09) : mix(hexToRgb(bubble), accent, 0.10));
			// Default bubble ink adapts to the bubble fill (light fill -> dark ink,
			// dark fill -> light ink); an explicit "气泡内文字色" still wins.
			var bubbleInk = normHex(s.bubbleInk, null) || inkOf(hexToRgb(bubble));

			// C. translucent surfaces while a gradient/image backdrop is on.
			// Two tiers, on purpose: the page backdrop follows the user's slider,
			// but every surface that carries text gets a floor (PANEL_ALPHA_FLOOR).
			// The floor only raises alpha — a slider value above it still wins.
			var translucent = s.bgKind !== "color" && s.surfaceAlpha < 100;
			var panelAlpha = Math.max(s.surfaceAlpha, PANEL_ALPHA_FLOOR);
			function mixA(v, alpha) {
				return translucent ? "color-mix(in srgb, " + v + " " + alpha + "%, transparent)" : v;
			}
			/** Surfaces that carry text: cards, menus, settings, inputs, sidebars. */
			function surf(v) { return mixA(v, panelAlpha); }
			/** The page backdrop only — the one surface the slider drives. */
			function surfBase(v) { return mixA(v, s.surfaceAlpha); }
			/** Code blocks read as cards, not panels: one tier softer than a panel. */
			function softSurf(v) { return mixA(v, Math.max(s.surfaceAlpha, PANEL_ALPHA_FLOOR - 10)); }
			/** Borders over a wallpaper need more contrast to stay visible.
			 *  Rounded to 2 decimals: 0.05 * 1.8 must not leak "0.09000000000000001"
			 *  into the stylesheet. */
			function borderA(a) {
				return translucent ? Math.min(0.6, Math.round(a * 1.8 * 100) / 100) : a;
			}

			var key = [
				["--lume-accent", s.accent],
				["--lume-accent-hover", accentHover],
				["--lume-accent-ink", accentInk],
				["--lume-accent-dim", accentDim],
				["--lume-accent-glow", accentGlow],
				["--lume-orange", s.accent],
				["--lume-orange-hover", accentHover],
				["--lume-orange-ink", accentInk],
				["--lume-orange-dim", accentDim],
				["--lume-orange-glow", accentGlow],
				["--lume-bubble-ink", bubbleInk],
				["--dsw-alias-brand-primary", s.accent],
				["--dsw-alias-brand-text", s.accent],
				["--dsw-alias-brand-primary-invert", accentInk],
				["--dsw-alias-button-primary-fill", s.accent],
				["--dsw-alias-button-primary-hover", accentHover],
				["--dsw-alias-button-primary-dimmed", rgba(accent, dark ? 0.22 : 0.16)],
				["--dsw-alias-state-business-primary", s.accent]
			];
			var rest = [
				["--dsw-alias-bg-base", surfBase(s.bg)],
				["--dsw-alias-bg-layer-1", surf(layer1)],
				["--dsw-alias-bg-layer-2", surf(layer2)],
				["--dsw-alias-bg-layer-3", surf(layer3)],
				["--dsw-alias-bg-module-platform", surf(layer1)],
				["--dsw-alias-bg-multi-select", surf(layer2)],
				["--dsw-alias-bg-overlay", surf(overlay)],
				["--dsw-alias-bg-skeleton", surf(skeleton)],
				["--dsw-alias-label-primary", labelPrimary],
				["--dsw-alias-label-primary-dimmed", labelPrimaryDimmed],
				["--dsw-alias-label-primary-inverted", labelPrimaryInverted],
				["--dsw-alias-label-primary-foreground", labelPrimaryForeground],
				["--dsw-alias-label-secondary", labelSecondary],
				["--dsw-alias-label-tertiary", labelTertiary],
				["--dsw-alias-label-caption", labelCaption],
				["--dsw-alias-label-dimmed", labelDimmed],
				["--dsw-alias-border-l1", rgba(borderInk, borderA(0.05))],
				["--dsw-alias-border-l2", rgba(borderInk, borderA(0.10))],
				["--dsw-alias-border-l3", rgba(borderInk, borderA(0.14))],
				["--dsw-alias-border-l4", rgba(borderInk, borderA(0.18))],
				["--dsw-alias-button-contrast-fill", labelPrimary],
				["--dsw-alias-interactive-bg-hover", rgba(accent, dark ? 0.08 : 0.07)],
				["--dsw-alias-interactive-bg-hover-solid", surf(layer1)],
				["--dsw-alias-interactive-bg-hover-accent", rgba(accent, dark ? 0.16 : 0.12)],
				["--dsw-alias-interactive-bg-active", rgba(accent, dark ? 0.22 : 0.16)],
				["--dsw-alias-state-business-tertiary", dark ? surf(layer2) : surf(toHex(mix(accent, bg, 0.9)))],
				["--dsw-alias-markdown-code-block", softSurf(dark ? toHex(darken(bg, 0.15)) : layer2)],
				["--dsw-alias-markdown-code-block-banner", softSurf(dark ? toHex(darken(bg, 0.10)) : layer1)],
				["--dsw-alias-markdown-inline-code", surf(layer1)],
				["--dsw-alias-markdown-code-segment-selected", surf(layer2)],
				["--dsw-alias-markdown-code-segment-unselected", dark ? surf(toHex(darken(bg, 0.15))) : surf(layer2)],
				["--dsw-alias-markdown-citation", dark ? surf(layer2) : surf(layer1)],
				["--dsw-alias-markdown-placeholder", surf(layer2)],
				["--dsw-alias-markdown-tag", surf(layer2)],
				["--dsw-alias-scrollbar-bg-l1", scrollBgL1],
				["--dsw-alias-scrollbar-bg-l2", scrollBgL2],
				["--dsw-alias-scrollbar-hover-l1", scrollHoverL1],
				["--dsw-alias-scrollbar-hover-l2", scrollHoverL2],
				["--dsw-alias-tooltip-bg", dark ? surf(layer1) : surf(toHex(mix(fg, bg, 0.20)))],
				["--dsw-alias-toast-bg", dark ? surf(layer2) : surf(toHex(mix(fg, bg, 0.20)))],
				["--dsw-specific-menu", surf(layer3)],
				["--dsw-specific-selector", surf(layer3)],
				["--dsw-specific-sidebar-fill", dark ? surfBase(toHex(darken(bg, 0.15))) : surfBase(layer1)],
				["--dsw-specific-sidebar-nav-item-active-accent", surf(layer3)],
				["--dsw-specific-sidebar-nav-item-active", surf(layer2)],
				["--dsw-specific-sidebar-nav-item-hover", surf(layer1)],
				["--dsw-specific-tip", surf(layer3)],
				["--dsw-specific-input-major", surf(layer1)],
				["--dsw-specific-bubble", bubble],
				["--dsw-specific-bubble-highlight", bubbleHl],
				// The dock panel (right sidebar: file preview) paints NO background of
				// its own — DSH leaves it transparent so the wallpaper shows through.
				// That reads fine next to the conversation, but on a phone the same
				// panel slides OVER the chat and its text sits on the chat's text.
				// NOTE: the light branch must go through toHex too — `bg` is an RGB
				// object here, and interpolating it wrote "[object Object]" into the
				// stylesheet, which the browser drops as an invalid value.
				["--lume-pane-panel", mixA(toHex(dark ? darken(bg, 0.06) : bg), panelAlpha)],
				["--lume-pane-solid", mixA(toHex(dark ? darken(bg, 0.06) : bg), Math.round(s.paneAlpha))]
			];
			// Container coverage, always on since 1.0.0. Everything here is
			// DERIVED from the same five colours — never a hard-coded literal — so it
			// follows any palette change and can be switched off without residue.
			// Deliberately NOT included: state-error / warn / success / idle (they
			// carry meaning, not style) and the `--dsw-static-*` ramp (everything is
			// computed from it; overriding it breaks unrelated derivations).
			var ext = [
				// containers: cards, tiles, menus, the fourth surface layer
				["--dsw-alias-card-fill", surf(layer1)],
				["--dsw-alias-card-fill-hover", surf(layer2)],
				["--dsw-alias-card-tile-fill", surf(layer2)],
				["--dsw-alias-settings-card-fill", surf(layer1)],
				["--dsw-alias-settings-card-stroke", rgba(borderInk, borderA(0.10))],
				["--dsw-alias-menu-surface-fill", surf(layer3)],
				["--dsw-alias-bg-layer-4", surf(layer3)],
				["--dsw-alias-bg-l1", surf(layer1)],
				["--dsw-alias-bg-l2", surf(layer2)],
				["--dsw-alias-fill-l1", surf(layer1)],
				["--dsw-alias-fill-l2", surf(layer2)],
				["--dsw-alias-fill-tsp-secondary", rgba(layer2, 0.60)],
				// text hierarchy, links, icons
				["--dsw-alias-link", s.accent],
				["--dsw-alias-label-on-color", accentInk],
				["--dsw-alias-label-quaternary", labelDimmed],
				["--dsw-alias-label-primary-bluish", labelPrimary],
				["--dsw-alias-menu-icon", labelSecondary],
				// The hovercard ships a near-black background by default (850 on the
				// ramp). Recolouring only its labels left dark text on that dark box —
				// unreadable in light mode. Paint the box too, so it reads as the same
				// surface family as menus.
				["--dsw-alias-hovercard-bg", surf(layer3)],
				["--dsw-alias-hovercard-label-primary", labelPrimary],
				["--dsw-alias-hovercard-label-secondary", labelSecondary],
				["--dsw-alias-hovercard-label-tertiary", labelTertiary],
				// borders and separators
				["--dsw-alias-border-selected", rgba(accent, borderA(0.45))],
				["--dsw-alias-separator-primary", rgba(borderInk, borderA(0.08))],
				["--dsw-alias-border-inverted", rgba(fg, 0.18)],
				// secondary buttons and interaction states
				["--dsw-alias-button-info-fill", s.accent],
				["--dsw-alias-button-info-hover", accentHover],
				["--dsw-alias-button-floating-fill", surf(layer2)],
				["--dsw-alias-button-floating-hover", surf(layer3)],
				["--dsw-alias-button-ghost-active-fill", rgba(accent, 0.14)],
				["--dsw-alias-button-ghost-active-hover", rgba(accent, 0.10)],
				["--dsw-alias-button-ghost-active-border", rgba(accent, 0.35)],
				["--dsw-alias-button-elevated-fill", surf(layer2)],
				["--dsw-alias-button-tool-bar-fill", rgba(bg, 0.55)],
				["--dsw-alias-button-tool-bar-hover", rgba(bg, 0.65)],
				// sidebar: tint, its glass layer, the edge washes
				["--dsw-specific-sidebar-glass-fill", rgba(bg, dark ? 0.58 : 0.72)],
				["--dsw-specific-sidebar-glass-hover", rgba(bg, dark ? 0.68 : 0.82)],
				["--dsw-specific-sidebar-glass-collapsed-fill", rgba(bg, dark ? 0.72 : 0.88)],
				["--dsw-specific-sidebar-glass-collapsed-hover", rgba(bg, dark ? 0.80 : 0.94)],
				["--dsw-specific-sidebar-right-flash", accentDim]
			];
			var body = declLines(key, true) + "\n" + declLines(rest, true);
			if (ext.length) body += "\n" + declLines(ext, true);
			var out = selector + " {\n" + body + "\n}";
			return out;
		}
		function quoteFont(name) { return '"' + name.replace(/"/g, "") + '"'; }
		// The docked panel (file preview) is painted by DSH with
		// `background: var(--dsw-alias-bg-base)` — the PAGE-backdrop tier — so it
		// follows the 背景层不透明度 slider and gets very see-through. Desktop keeps
		// that look (the wallpaper behind it is the point); only the narrow layout,
		// where the panel slides over the conversation, swaps in a solid surface.
		function buildPaneCss() {
			return [
				"/* E-pane. 窄屏时右侧面板会盖在对话上，换成实心表面 */",
				"@media (max-width: " + NARROW_BREAKPOINT_PX + "px) {",
				"  [data-dockkit-pane] { background-color: var(--lume-pane-solid) !important; }",
				"}"
			].join("\n");
		}
		function buildFontCss(cfg) {
			var latin = cfg.latinFont ? quoteFont(cfg.latinFont) + ", " : "";
			var cjk = cfg.cjkFont ? quoteFont(cfg.cjkFont) + ", " : "";
			var family = latin + cjk
				+ "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', "
				+ "'Microsoft YaHei', 'Helvetica Neue', Helvetica, Arial, sans-serif";
			var code = (cfg.codeFont ? quoteFont(cfg.codeFont) + ", " : "")
				+ "'SF Mono', 'JetBrains Mono', 'Fira Code', Consolas, 'Liberation Mono', Menlo, Courier, "
				+ "'PingFang SC', 'Microsoft YaHei'";
			return ":root, html, body {\n"
				+ "  --dsw-font-family: " + family + " !important;\n"
				+ "  --ds-font-family-code: " + code + " !important;\n"
				+ "}";
		}
		// A. user-bubble selector, shared by the ink, material and refraction layers.
		// DSH 0.2.x paints a user message with TWO independent Bubble components,
		// both `ui-primitives` UserMessageBubble (`({className, ...rest}) =>
		// <div {...rest} className={cx(styles.bubble, className)} />`):
		//
		//   1. `ui-chat` MessageItem renders it with an explicit hook,
		//      `data-message-bubble`, inside `.userRow > .userStack`;
		//   2. `ui-user-questions` QuestionReplyView renders the same component
		//      for an answer to an `ask_user_question` card, WITHOUT the hook,
		//      inside `<div data-question-reply={callId} data-reply-outcome=…>`.
		//
		// Covering only (1) is why glass and bubble ink looked "not applied"
		// while every other theme colour followed: in a session full of
		// questions, most bubbles on screen are (2).
		//
		// The hashed `_bubble_<hash>` class stays as the fallback for releases
		// without either hook, scoped under `.userRow`/`.userStack` so the
		// tooltip bubble (`_bubble_<other-hash>`) and the goal command echo keep
		// their own look.
		//
		// `:not([class*="_bubbleWidth"])` matters: the question-reply row wraps
		// its bubble in `.<hash>_bubbleWidth`, whose class CONTAINS `_bubble`.
		// Painting that wrapper put a faint right-angled fill outside the rounded
		// bubble (the wrapper has no radius) and stacked a second translucent
		// layer on top of the bubble's own, so the ask bubble read as a different
		// opacity than a normal message bubble.
		var USER_BUBBLE_SEL = "[data-message-bubble], [data-question-reply] [class*=\"_bubble\"]:not([class*=\"_bubbleWidth\"]), [class*=\"_userRow\"] [class*=\"_bubble\"]:not([class*=\"_bubbleWidth\"]), [class*=\"_userStack\"] [class*=\"_bubble\"]:not([class*=\"_bubbleWidth\"])";
		// A. user-bubble text ink (the bubble token above already owns its fill).
		function buildBubbleInkCss() {
			// Plain runs inside inherit this colour; reference chips keep their own
			// accent. The primitives rule sets `color: var(--dsw-alias-label-primary)`
			// on the same element without `!important`, so this wins.
			var sel = USER_BUBBLE_SEL;
			return [
				"/* A. user-bubble text ink (contrast against --dsw-specific-bubble) */",
				sel + " {",
				"  color: var(--lume-bubble-ink) !important;",
				"}"
			].join("\n");
		}
		// WO-38y: composer (message input) follows the font setting explicitly (some
		// engines give <input>/<textarea>/contenteditable their own default font that
		// does not inherit), and takes the user-bubble ink for its text.
		function buildComposerInkCss() {
			var sel = "[data-composer-seat] [contenteditable=\"true\"], [data-composer-seat] textarea, [class*=\"_input\"][contenteditable=\"true\"]";
			return [
				"/* A2. composer input text ink = user-bubble ink (caret left to the app) */",
				sel + " {",
				"  color: var(--lume-bubble-ink) !important;",
				"}"
			].join("\n");
		}
		// F. composer send button follows the accent.
		// ui-conversation paints its send circle (`InputBar.module.css` .primary)
		// with the fixed info-fill pair — `--dsw-alias-button-info-fill` and
		// `-hover`, i.e. DeepSeek blue 500/400 — plus an on-color glyph. Those
		// are deliberately NOT button-primary tokens, so the ordinary accent
		// tokens never reached the button and changing the accent left it
		// unchanged in both schemes. Scoped here instead of redefining the info
		// tokens globally: other info buttons keep their own meaning, and the
		// material rules emitted after this one still win in glass/translucent
		// mode (same specificity, later wins).
		function buildSendAccentCss() {
			var sel = "[data-composer-seat] button[class*=\"_primary\"]";
			return [
				"/* F. send button = accent (material rules below still win) */",
				sel + " {",
				"  background: var(--lume-accent) !important;",
				"  color: var(--lume-accent-ink) !important;",
				"}",
				"@media (hover: hover) {",
				"  " + sel + ":hover:not(:disabled) {",
				"    background: var(--lume-accent-hover) !important;",
				"  }",
				"}"
			].join("\n");
		}

		// glass element's OWN backdrop-filter (samples the page, never the text). The
		// map is a capsule/rounded-rect SDF with a FIXED-PIXEL-WIDTH edge band, so the
		// refraction band thickness is identical for short and long/multi-line
		// bubbles. A single canonical map stretched onto each element would scale the
		// band with the element, so one filter is built per distinct element size
		// (maps cached) and the element gets an inline
		// `backdrop-filter: ... url(#<filter>)`. userSpaceOnUse keeps the scale in
		// real pixels.
		const REFRACT_BAND_PX = 10;
		const REFRACT_SCALE_PX = 25;
		const REFRACT_MARGIN_PX = 20;
		const REFRACT_ZOOM = 0.22;        // zoom/lens strength (fraction)
		// haze (弥散玻璃): the diffuse band inside the bubble edge. 14 = the
		// refraction band (10) + 4, measured from the home build's cheat sheet.
		const HAZE_BAND_PX = 14;
		// Lowest alpha a surface that CARRY TEXT may take while a wallpaper is on.
		// At 58% the settings panel and the file-preview frame sat straight over
		// the image and their text became unreadable, so panels get a floor while
		// the page backdrop still follows the slider.
		const PANEL_ALPHA_FLOOR = 80;
		// Width at which the right dock panel overlays the conversation instead of
		// sitting beside it, so the panel needs a real surface there.
		const NARROW_BREAKPOINT_PX = 900;
		// Only Blink can resolve an SVG url() filter inside backdrop-filter; on
		// other engines (Safari/WebKit, Firefox) we skip it so the base
		// blur()+saturate() glass is kept instead of losing the whole declaration.
		var refractSupportsUrl = null;
		function refractionSupported() {
			if (refractSupportsUrl !== null) return refractSupportsUrl;
			try {
				var ua = (typeof navigator !== "undefined" && navigator.userAgent) || "";
				// Only Blink actually renders an SVG url() filter inside
				// backdrop-filter. WebKit PARSES url() (so CSS.supports lies) but then
				// drops the WHOLE backdrop-filter — which would kill the blur too. So we
				// additionally require a Blink UA (AppleWebKit + Chrome/Chromium/Edge).
				var blink = /AppleWebKit/.test(ua) && /Chrome|Chromium|Edg\//.test(ua);
				refractSupportsUrl = blink && !!(typeof CSS !== "undefined" && CSS.supports && (CSS.supports("backdrop-filter", "url(#x)") || CSS.supports("-webkit-backdrop-filter", "url(#x)")));
			} catch (e) { refractSupportsUrl = false; }
			return refractSupportsUrl;
		}
		var refractMapCache = {};
		function refractMap(W, H, rad, band) {
			W = Math.max(8, Math.round(W)); H = Math.max(8, Math.round(H));
			rad = Math.max(0, Math.min(Math.min(W, H) / 2, Math.round(rad)));
			var M = REFRACT_MARGIN_PX;
			var We = W + 2 * M, He = H + 2 * M;
			var key = W + "x" + H + "x" + Math.round(rad) + "x" + Math.round(band) + "x" + M + "z" + REFRACT_ZOOM;
			if (refractMapCache[key] !== undefined) return refractMapCache[key];
			var out = { href: "", scale: 0 };
			if (typeof document === "undefined") return out;
			try {
				var canvas = document.createElement("canvas");
				canvas.width = We; canvas.height = He;
				var ctx = canvas.getContext("2d");
				var img = ctx.createImageData(We, He);
				var data = img.data;
				function ss(a, b, t) { t = Math.max(0, Math.min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); }
				function len(x, y) { return Math.sqrt(x * x + y * y); }
				var hx = W / 2, hy = H / 2, e = 0.5;
				function sdf(X, Y) {
					var qx = Math.abs(X) - (hx - rad), qy = Math.abs(Y) - (hy - rad);
					return Math.min(Math.max(qx, qy), 0) + len(Math.max(qx, 0), Math.max(qy, 0)) - rad;
				}
				var raw = new Float32Array(We * He * 2);
				var maxAbs = 0, idx = 0;
				for (var yy = 0; yy < He; yy++) {
					for (var xx = 0; xx < We; xx++) {
						var X = xx + 0.5 - We / 2, Y = yy + 0.5 - He / 2;
						var d = sdf(X, Y);
						var mag = ss(-band, 0, d);
						// ZOOM/lens: near the rim, sample toward the centre of the
						// element (magnify) instead of shifting along the edge normal.
						var dxv = -X * REFRACT_ZOOM * mag, dyv = -Y * REFRACT_ZOOM * mag;
						raw[idx * 2] = dxv; raw[idx * 2 + 1] = dyv;
						var a = Math.max(Math.abs(dxv), Math.abs(dyv)); if (a > maxAbs) maxAbs = a;
						idx++;
					}
				}
				if (!maxAbs) maxAbs = 1;
				for (var i = 0; i < We * He; i++) {
					data[i * 4] = Math.max(0, Math.min(255, (0.5 + 0.5 * raw[i * 2] / maxAbs) * 255));
					data[i * 4 + 1] = 128;
					data[i * 4 + 2] = Math.max(0, Math.min(255, (0.5 + 0.5 * raw[i * 2 + 1] / maxAbs) * 255));
					data[i * 4 + 3] = 255;
				}
				ctx.putImageData(img, 0, 0);
				out = { href: canvas.toDataURL(), scale: 2 * maxAbs };
			} catch (err) { out = { href: "", scale: 0 }; }
			refractMapCache[key] = out;
			return out;
		}
		function refractHash(str) {
			var h = 5381, i = str.length;
			while (i) { h = ((h * 33) ^ str.charCodeAt(--i)) >>> 0; }
			return h.toString(36);
		}
		var GLASS_SELECTORS = [
			USER_BUBBLE_SEL,
			"[data-composer-seat] button[class*=\"_primary\"]"
		];
		/** Which elements a material applies to, and WHICH material asked for them:
		 *  glass gets an inline backdrop-filter, haze gets an inline
		 *  `--lume-haze-filter` variable (so its CSS fallback still works). */
		function collectMaterialEls(cfg) {
			var mapping = [
				{ sel: USER_BUBBLE_SEL, material: cfg.bubbleMaterial },
				{ sel: "[data-composer-seat] button[class*=\"_primary\"]", material: cfg.sendMaterial }
			];
			var out = [];
			var seen = [];
			for (var i = 0; i < mapping.length; i++) {
				var want = mapping[i].material;
				if (want !== "glass" && want !== "haze") continue;
				var nodes = document.querySelectorAll(mapping[i].sel);
				for (var j = 0; j < nodes.length; j++) {
					var node = nodes[j];
					if (seen.indexOf(node) !== -1) continue;
					seen.push(node);
					out.push({ el: node, material: want });
				}
			}
			return out;
		}
		function borderRadiusPx(el) {
			try { return parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0; } catch (e) { return 0; }
		}
		function buildRefractSvg(list) {
			var M = REFRACT_MARGIN_PX;
			var body = "";
			for (var i = 0; i < list.length; i++) {
				var fl = list[i];
				var We = fl.W + 2 * M, He = fl.H + 2 * M;
				body += "<filter id=\"" + fl.id + "\" x=\"" + (-M) + "\" y=\"" + (-M) + "\" width=\"" + We + "\" height=\"" + He + "\" filterUnits=\"userSpaceOnUse\" color-interpolation-filters=\"sRGB\">"
					+ "<feImage href=\"" + fl.href + "\" xlink:href=\"" + fl.href + "\" x=\"" + (-M) + "\" y=\"" + (-M) + "\" width=\"" + We + "\" height=\"" + He + "\" preserveAspectRatio=\"none\" result=\"MAP\"/>"
					+ "<feDisplacementMap in=\"SourceGraphic\" in2=\"MAP\" xChannelSelector=\"R\" yChannelSelector=\"B\" scale=\"" + fl.scale + "\"/>"
					+ "</filter>";
			}
			if (!body) return "";
			return "<svg aria-hidden=\"true\" focusable=\"false\" width=\"0\" height=\"0\" style=\"position:absolute;left:0;top:0;overflow:hidden\"><defs>" + body + "</defs></svg>";
		}
		function hasGlassTarget(cfg) {
			return cfg.bubbleMaterial === "glass" || cfg.sendMaterial === "glass" ||
				cfg.bubbleMaterial === "haze" || cfg.sendMaterial === "haze";
		}
		// E. material (v3/v4/v5): user bubble + send button.
		// Targets are scoped so assistant bubbles, tooltips and the goal bubble
		// keep their own look. "solid" emits nothing (current behaviour).
		// v4: the glass edge is a layered mirror rim (bright top -> faint bottom
		// + hairline inner ring + soft cast shadow) instead of a uniform 1px
		// border, and is tuned per scheme (light vs dark) so the dark surface no
		// longer looks washed out. The fill alpha is driven by cfg.glassAlpha.
		// v5: thicker liquid glass. The single glassAlpha slider is mapped per
		// scheme (light lifted 55->70 so the pane stops washing out; dark eased
		// 55->47 so it stops looking murky), the top rim is a brighter lit edge,
		// the inner glow goes cool in dark, and the cast shadow splits into a
		// near + far pair so the pane visibly floats. Still static, no animation.
		// v6 (WO-38b): pull the glass back toward the Apple "clean glass"
		// reference. The red/blue chromatic lens rims and the SVG
		// feTurbulence/feDisplacementMap refraction are removed (they read as
		// weird, and the lone refraction knob was not legible), the edge becomes
		// one faint neutral white highlight + a hairline ring + a soft float
		// shadow, and a new glassBlur slider drives the backdrop blur with a
		// lower default (5px, replacing the fixed 9px). Still static, no motion.
		// v7 (WO-38c): the single top highlight read as a flat sheet, so the
		// edge regains volume: a layered inset bevel (thick lit top + darker
		// inner bottom) + a top-left specular sheen (background-image) + a
		// masked gradient rim (::before) that wraps the rounded corners + a
		// tight contact shadow under the soft float pair. A new glassEdge
		// slider (0-12, default 4) adds a narrow edge-band refraction: a masked
		// ::after ring whose backdrop-filter blurs only the outer ~3px. Neutral
		// white/black only, no chromatic split, still static.
		function buildMaterialCss(cfg) {
			var bubbleSel = USER_BUBBLE_SEL;
			var sendSel = "[data-composer-seat] button[class*=\"_primary\"]";
			var targets = [
				{ sel: bubbleSel, bg: "var(--dsw-specific-bubble)", material: cfg.bubbleMaterial },
				{ sel: sendSel, bg: "var(--lume-orange)", material: cfg.sendMaterial }
			];
			function fill(bg, alpha) { return "color-mix(in srgb, " + bg + " " + alpha + "%, transparent)"; }
			// glassAlpha drives the themed fill alpha again (so the slider is
			// visibly doing something): the 38c mapping (light x1.27, dark x0.85).
			function alphaLight(a) { return Math.min(100, Math.round(a * 1.27)); }
			function alphaDark(a) { return Math.round(a * 0.85); }
			var blurPx = Math.round(cfg.glassBlur);
			// Edge + shadow copied from the production plugin (v5): a soft top-lit
			// rim, a faint bottom rim, a hairline inner ring, a soft inner glow and
			// a near/far cast-shadow pair, tuned per scheme (so dark mode stays
			// coherent instead of showing a hard white ring).
			var EDGE_LIGHT = [
				"inset 0 1px 0 rgba(255, 255, 255, .60)",
				"inset 0 -1px 0 rgba(255, 255, 255, .12)",
				"inset 0 0 0 .5px rgba(255, 255, 255, .16)",
				"inset 0 0 12px rgba(255, 255, 255, .06)",
				"0 1px 2px rgba(0, 0, 0, .10)",
				"0 8px 24px rgba(0, 0, 0, .18)"
			].join(", ");
			var EDGE_DARK = [
				"inset 0 1px 0 rgba(255, 255, 255, .30)",
				"inset 0 -1px 0 rgba(255, 255, 255, .08)",
				"inset 0 0 0 .5px rgba(255, 255, 255, .10)",
				"inset 0 0 12px rgba(150, 190, 225, .07)",
				"0 1px 2px rgba(0, 0, 0, .35)",
				"0 8px 24px rgba(0, 0, 0, .55)"
			].join(", ");
			function scoped(scheme, sel, pe) {
				return sel.split(",").map(function (s) { return scheme + " " + s.trim() + pe; }).join(", ");
			}
			function indentCss(css) {
				return css.split("\n").map(function (l) { return "  " + l; }).join("\n");
			}
			function glassRule(scheme, sel, bg, edge, alpha) {
				return [
					scoped(scheme, sel, "") + " {",
					"  background: " + fill(bg, alpha) + " !important;",
					"  -webkit-backdrop-filter: blur(" + blurPx + "px) saturate(1.4) !important;",
					"  backdrop-filter: blur(" + blurPx + "px) saturate(1.4) !important;",
					"  border: 0 !important;",
					"  box-shadow: " + edge + " !important;",
					// ::before rim layer (the non-Blink fallback) anchors to the box.
					"  position: relative !important;",
					"}"
				].join("\n");
			}
			var parts = [];
			// Each alternative of a comma-joined selector needs BOTH scheme
			// prefixes; concatenating the whole list after one prefix used to
			// leave the 2nd/3rd alternatives unprefixed (a global rule leak).
			function bothSchemes(sel) {
				return sel.split(",").map(function (s) {
					var one = s.trim();
					return "body:not([data-ds-dark-theme]) " + one + ", body[data-ds-dark-theme] " + one;
				}).join(", ");
			}
			targets.forEach(function (t) {
				if (t.material === "translucent") {
					parts.push("/* E. translucent: semi-transparent fill, no blur */");
					parts.push(t.sel + " {");
					parts.push("  background: " + fill(t.bg, cfg.glassAlpha) + " !important;");
					parts.push("}");
				}
			});

			// E-haze (弥散玻璃, from the home build's cheat sheet): a solid centre
			// plus a uniform diffuse band inside the edge. The refraction filter is
			// delivered through the `--lume-haze-filter` variable, so the ENGINE
			// picks the fallback: where an SVG url() cannot live inside
			// backdrop-filter the variable is simply never set and the declared
			// fallback (blur + saturate) applies. That is what makes haze degrade
			// gracefully on iOS/Safari without any UA sniffing.
			var HAZE_STOPS = "transparent 0, #000 " + HAZE_BAND_PX + "px, #000 calc(100% - " + HAZE_BAND_PX + "px), transparent 100%";
			function hazeRule(scheme, sel, bg, edge, alpha) {
				return [
					scoped(scheme, sel, "") + " {",
					"  background: transparent !important;",
					"  position: relative !important;",
					"  isolation: isolate !important;",
					"  border: 0 !important;",
					"  box-shadow: " + edge + " !important;",
					"  -webkit-backdrop-filter: var(--lume-haze-filter, blur(" + blurPx + "px) saturate(1.35)) !important;",
					"  backdrop-filter: var(--lume-haze-filter, blur(" + blurPx + "px) saturate(1.35)) !important;",
					"}",
					scoped(scheme, sel, "::before") + " {",
					"  content: \"\" !important;",
					"  position: absolute !important;",
					"  inset: 0 !important;",
					"  border-radius: inherit !important;",
					"  z-index: -1 !important;",
					"  background: " + fill(bg, alpha) + " !important;",
					"  -webkit-mask-image: linear-gradient(to right, " + HAZE_STOPS + "), linear-gradient(to bottom, " + HAZE_STOPS + ") !important;",
					"  -webkit-mask-composite: source-in;",
					"  mask-image: linear-gradient(to right, " + HAZE_STOPS + "), linear-gradient(to bottom, " + HAZE_STOPS + ") !important;",
					"  mask-composite: intersect;",
					"}"
				].join("\n");
			}
			var hazeTargets = targets.filter(function (t) { return t.material === "haze"; });
			if (hazeTargets.length) {
				parts.push("/* E-haze. 实色中心 + 等宽弥散带；折射走 --lume-haze-filter，不支持时自动落到纯模糊 */");
				hazeTargets.forEach(function (t) {
					parts.push(hazeRule("body:not([data-ds-dark-theme])", t.sel, t.bg, EDGE_LIGHT, alphaLight(cfg.glassAlpha)));
					parts.push(hazeRule("body[data-ds-dark-theme]", t.sel, t.bg, EDGE_DARK, alphaDark(cfg.glassAlpha)));
				});
				// Without backdrop-filter there is no blur to diffuse; a hollow ring
				// would read as a broken border, so fall back to a plain solid fill.
				parts.push("@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {");
				hazeTargets.forEach(function (t) {
					parts.push("  " + bothSchemes(t.sel) + " { background: " + fill(t.bg, alphaLight(cfg.glassAlpha)) + " !important; }");
				});
				parts.push("}");
			}

			var glassTargets = targets.filter(function (t) { return t.material === "glass"; });
			if (glassTargets.length) {
				parts.push("/* E. liquid glass v10 (WO-38g): Shuding edge refraction on the element's own backdrop-filter (samples the page, not the text) + our glassBlur/glassAlpha */");
				glassTargets.forEach(function (t) {
					parts.push(glassRule("body:not([data-ds-dark-theme])", t.sel, t.bg, EDGE_LIGHT, alphaLight(cfg.glassAlpha)));
					parts.push(glassRule("body[data-ds-dark-theme]", t.sel, t.bg, EDGE_DARK, alphaDark(cfg.glassAlpha)));
				});
				// 0.5.1: on engines that cannot resolve url() inside backdrop-filter the
				// refraction layer degrades to a FEATHERED RIM instead of flat blur.
				// Only ::before is used — ::after paints above the text, so its backdrop
				// blur would smudge the characters near the edge. The mask fades the
				// layer inward (18px) with a nonlinear stop so the strength ramps down
				// instead of ending in a hard band.
				if (!refractionSupported()) {
					// Peak alpha is .88, not 1: a fully opaque stop at the very edge
					// read as "too white" against a light page. brightness stays near
					// 1 — lifting it is what made the rim glow.
					var rimStops = "rgba(0,0,0,.88) 0, rgba(0,0,0,.45) 8px, transparent 18px";
					var rimMask = "linear-gradient(to right, " + rimStops + "), linear-gradient(to left, " + rimStops +
						"), linear-gradient(to bottom, " + rimStops + "), linear-gradient(to top, " + rimStops + ")";
					var rimBlur = Math.max(8, blurPx + 9);
					parts.push("/* E-glass-fallback. 不支持 url() 的引擎：折射层退成向内渐隐的伪折射羽化 */");
					glassTargets.forEach(function (t) {
						var pseudoSel = t.sel.split(",").map(function (s) { return s.trim() + "::before"; }).join(", ");
						parts.push(pseudoSel + " {");
						parts.push("  content: \"\" !important;");
						parts.push("  position: absolute !important;");
						parts.push("  inset: 0 !important;");
						parts.push("  border-radius: inherit !important;");
						parts.push("  pointer-events: none !important;");
						parts.push("  -webkit-mask-image: " + rimMask + " !important;");
						parts.push("  -webkit-mask-composite: source-over;");
						parts.push("  mask-image: " + rimMask + " !important;");
						parts.push("  mask-composite: add;");
						parts.push("  -webkit-backdrop-filter: blur(" + rimBlur + "px) saturate(1.5) brightness(1.01) !important;");
						parts.push("  backdrop-filter: blur(" + rimBlur + "px) saturate(1.5) brightness(1.01) !important;");
						parts.push("}");
					});
				}
				// WO-38s: non-Blink fallback (Safari/WebKit, Firefox). WebKit cannot
				// resolve an SVG url() filter in backdrop-filter, so instead we add a
				// thin MASKED backdrop band on ::after (WebKit DOES support
				// backdrop-filter blur/brightness/saturate + mask) to approximate the
				// rim refraction, plus a hairline inner highlight. Chromium ignores
				// this block and uses the real feDisplacementMap instead.
				// (Non-Blink edge-band fallback REVERTED 2026-10-09: it read as a stiff white ring.)
				// (WO-38j) The url() filter is applied per element by JS in syncRefraction,
				// because a fixed-pixel band needs a filter sized to each element.
				// Last resort: no backdrop-filter at all.
				parts.push("@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {");
				glassTargets.forEach(function (t) {
					parts.push("  " + bothSchemes(t.sel) + " { background: " + fill(t.bg, alphaLight(cfg.glassAlpha)) + " !important; }");
				});
				parts.push("}");
			}
			return parts.length ? parts.join("\n") : "";
		}
		function bgValueFor(cfg, dark) {
			if (cfg.bgKind === "gradient") {
				var from = normHex(cfg.bgGradFrom, dark ? cfg.accentDark : cfg.accentLight);
				var to = normHex(cfg.bgGradTo, dark ? cfg.bgDark : cfg.bgLight);
				return "linear-gradient(" + cfg.bgGradAngle + "deg, " + from + ", " + to + ")";
			}
			if (cfg.bgKind === "image") {
				var img = dark ? (cfg.bgImageDark || cfg.bgImageLight) : (cfg.bgImageLight || cfg.bgImageDark);
				return img ? 'url("' + img + '")' : "none";
			}
			return "none";
		}
		function buildBackgroundCss(cfg) {
			if (cfg.bgKind === "color") return "";
			return [
				"/* C. background layer (colour/gradient/uploaded image + blur) */",
				"#lume-appearance-bg {",
				"  position: fixed !important;",
				"  inset: 0 !important;",
				"  z-index: -1 !important;",
				"  pointer-events: none !important;",
				"  background-repeat: no-repeat !important;",
				"  background-position: center center !important;",
				"  background-size: cover !important;",
				"  filter: blur(" + cfg.bgBlur + "px) !important;",
				"  transform: scale(1.06) !important;",
				"}",
				"body:not([data-ds-dark-theme]) #lume-appearance-bg { background-image: " + bgValueFor(cfg, false) + " !important; }",
				"body[data-ds-dark-theme] #lume-appearance-bg { background-image: " + bgValueFor(cfg, true) + " !important; }"
			].join("\n");
		}
		// D. mobile layout: REMOVED (2026-09-30). The old best-effort block forced
		// `font-size: 15px !important` onto the composer surface, which overrode
		// the user's content-font-size and tripped iOS Safari's auto-zoom-on-focus
		// for any composer text below 16px. The host already sizes the composer and
		// sets flex:none on its own controls, so the block is dropped outright.
		function buildCss(cfg) {
			return [
				"/* lumesync-appearance - generated at runtime; do not edit */",
				buildSchemeCss("body:not([data-ds-dark-theme])", {
					accent: cfg.accentLight, bg: cfg.bgLight, fg: cfg.fgLight, contrast: cfg.contrastLight,
					bubble: cfg.bubbleLight, bubbleInk: cfg.bubbleInkLight,
					bgKind: cfg.bgKind, surfaceAlpha: cfg.bgSurfaceAlpha, paneAlpha: cfg.paneAlpha
				}, false),
				buildSchemeCss("body[data-ds-dark-theme]", {
					accent: cfg.accentDark, bg: cfg.bgDark, fg: cfg.fgDark, contrast: cfg.contrastDark,
					bubble: cfg.bubbleDark, bubbleInk: cfg.bubbleInkDark,
					bgKind: cfg.bgKind, surfaceAlpha: cfg.bgSurfaceAlpha, paneAlpha: cfg.paneAlpha
				}, true),
				buildFontCss(cfg),
				buildPaneCss(),
				buildBubbleInkCss(),
				buildComposerInkCss(),
				buildSendAccentCss(),
				buildMaterialCss(cfg),
				buildBackgroundCss(cfg)
			].join("\n");
		}
		//#endregion

		//#region style injection
		const STYLE_ID = "lume-appearance-style";
		const BG_ID = "lume-appearance-bg";
		var lastRefractSig = "";
		var refractApplied = [];
		var refractBusy = false;
		var refractRO = null;
		function injectCss(css) {
			if (typeof document === "undefined") return;
			var el = document.getElementById(STYLE_ID);
			if (!el) {
				el = document.createElement("style");
				el.id = STYLE_ID;
				el.setAttribute("data-plugin", "lumesync-appearance");
			}
			if (el.textContent !== css) el.textContent = css;
			// Always (re)append so this sheet stays the LAST author style in head.
			(document.head || document.documentElement).appendChild(el);
		}
		function syncBackgroundLayer(cfg) {
			if (typeof document === "undefined" || !document.body) return;
			var el = document.getElementById(BG_ID);
			if (cfg.bgKind === "color") {
				if (el && el.parentNode) el.parentNode.removeChild(el);
				return;
			}
			if (!el) {
				el = document.createElement("div");
				el.id = BG_ID;
				el.setAttribute("aria-hidden", "true");
				document.body.appendChild(el);
			}
		}
		// NOTE: the iOS status-bar "full-bleed" experiment (theme-color: transparent
		// + apple-mobile-web-app-status-bar-style: black-translucent) was REVERTED
		// 2026-10-09: on iOS it flips env(safe-area-inset-top) from 0 to the status
		// bar height, which pushed bottom-anchored panels (e.g. the file-preview
		// close button) below the viewport. Keeping the app's own status-bar style.
		// Injects the SVG <filter> the glass backdrop-filter references. It is
		// only needed while at least one target is glass; removed otherwise so
		// solid/translucent pages carry no extra DOM.
		function syncRefraction(cfg) {
			if (refractBusy) return;
			refractBusy = true;
			try {
			if (typeof document === "undefined" || !document.body) return;
			var container = document.getElementById(REFRACT_ID);
			var prev = refractApplied;
			refractApplied = [];
			function clearRx(el) {
				try {
					el.style.removeProperty("backdrop-filter");
					el.style.removeProperty("-webkit-backdrop-filter");
					el.style.removeProperty("--lume-haze-filter");
				} catch (e) {}
				el.__lumeRefractVal = "";
				el.__lumeHazeVal = "";
				el.__lumeMatApplied = "";
			}
			if (!hasGlassTarget(cfg) || !refractionSupported()) {
				for (var p = 0; p < prev.length; p++) clearRx(prev[p]);
				if (container && container.parentNode) container.parentNode.removeChild(container);
				lastRefractSig = "";
				return;
			}
			var blurPx = Math.round(cfg.glassBlur);
			var els = collectMaterialEls(cfg);
			var seen = {}, filters = [], sig = [];
			for (var k = 0; k < els.length; k++) {
				var el = els[k].el;
				var W = el.offsetWidth || 0, H = el.offsetHeight || 0;
				if (W < 8 || H < 8) continue;
				var rad = borderRadiusPx(el);
				var key = W + "x" + H + "x" + Math.round(rad);
				var id = REFRACT_FILTER_ID + "-" + refractHash(key);
				sig.push(key);
				if (!seen[id]) { seen[id] = 1; var mp = refractMap(W, H, rad, REFRACT_BAND_PX); filters.push({ id: id, href: mp.href, scale: mp.scale, W: W, H: H }); }
				var val = "blur(" + blurPx + "px) saturate(1.4) url(#" + id + ")";
				// Switching materials leaks the previous inline mechanism unless it
				// is cleared: glass paints through `backdrop-filter`, haze through
				// `--lume-haze-filter`.
				if (el.__lumeMatApplied !== els[k].material) clearRx(el);
				if (els[k].material === "haze") {
					if (el.__lumeHazeVal !== val) {
						el.style.setProperty("--lume-haze-filter", val, "important");
						el.__lumeHazeVal = val;
					}
				} else {
					if (el.__lumeRefractVal !== val) {
						el.style.setProperty("backdrop-filter", val, "important");
						el.style.setProperty("-webkit-backdrop-filter", val, "important");
						el.__lumeRefractVal = val;
					}
				}
				el.__lumeMatApplied = els[k].material;
				refractApplied.push(el);
			}
			for (var q = 0; q < prev.length; q++) {
				if (refractApplied.indexOf(prev[q]) === -1) clearRx(prev[q]);
			}
			if (refractRO) { for (var r = 0; r < els.length; r++) { try { refractRO.observe(els[r]); } catch (e) {} } }
			sig.sort();
			var s = sig.join("|") + "@" + blurPx;
			if (!container) {
				container = document.createElement("div");
				container.id = REFRACT_ID;
				container.setAttribute("aria-hidden", "true");
				document.body.appendChild(container);
			}
			if (s !== lastRefractSig) { container.innerHTML = buildRefractSvg(filters); lastRefractSig = s; }
			} finally { refractBusy = false; }
		}
		//#endregion

		//#region runtime
		function createRuntime(ctx) {
			// The settings-scope binder is OPTIONAL: 0.2.x dropped the client
			// `settingsScope` service, and `apply` throwing here used to take the
			// whole plugin down. Without a binder the runtime keeps the same
			// layered model (server file < local edits) and persists through the
			// config route instead of a settings namespace.
			var binder = null;
			try { binder = ctx.get("webUiSettings") || ctx.get("settingsScope"); } catch (e) { binder = null; }
			var scope = binder && typeof binder.bind === "function"
				? binder.bind({ namespace: NS })
				: {
					getSnapshot: function () { return undefined; },
					subscribe: function () { return function () {}; },
					set: function () {}
				};
			// Debounced flush of the local layer to the server config file. Below
			// 0.2.x the settings scope already persisted each edit; from 0.2.x on,
			// this route write is the ONLY durable layer.
			var saveTimer = 0;
			function scheduleSave() {
				if (saveTimer) clearTimeout(saveTimer);
				saveTimer = setTimeout(function () {
					saveTimer = 0;
					try { pushServerConfig(currentConfig(), function () {}); } catch (e) {}
				}, 700);
			}
			function snapshot() {
				try { return scope.getSnapshot(); } catch (e) { return undefined; }
			}
			// Server-side config file = the default layer (loaded below), the
			// user's explicit settings (snapshot.user) sit above it when a
			// settings scope exists, and the client-local edit layer sits on
			// top of everything so an edit renders before any write settles.
			var serverConfig = null;
			// Client-local edit layer. It sits ABOVE the server config, so an
			// edit renders immediately on every page, including one whose
			// edits cannot be persisted right away. Persisting across devices
			// is done by the debounced POST below or by 「一键适配」, both to
			// /api/lume-appearance/config.
			var localConfig = {};
			var localListeners = [];
			function notifyLocal() {
				var listeners = localListeners.slice();
				for (var i = 0; i < listeners.length; i++) {
					try { listeners[i](); } catch (e) { console.error("[lume-appearance] local listener failed", e); }
				}
			}
			function subscribeLocal(listener) {
				localListeners.push(listener);
				return function () {
					var idx = localListeners.indexOf(listener);
					if (idx !== -1) localListeners.splice(idx, 1);
				};
			}
			function currentConfig() {
				var snap = snapshot();
				var override = isPlainObject(snap && snap.user)
					? snap.user
					: (isPlainObject(snap && snap.value) ? snap.value : {});
				var merged = {};
				var key;
				for (key in serverConfig) {
					if (Object.prototype.hasOwnProperty.call(serverConfig, key)) merged[key] = serverConfig[key];
				}
				for (key in override) {
					if (Object.prototype.hasOwnProperty.call(override, key)) merged[key] = override[key];
				}
				for (key in localConfig) {
					if (Object.prototype.hasOwnProperty.call(localConfig, key)) merged[key] = localConfig[key];
				}
				return normalizeConfig(merged);
			}
			function render() {
				var cfg = currentConfig();
				injectCss(buildCss(cfg));
				syncBackgroundLayer(cfg);
				syncRefraction(cfg);
			}
			render();
			var unsubscribe = null;
			try {
				unsubscribe = scope.subscribe(function () {
					try { render(); } catch (e) { console.error("[lume-appearance] render failed", e); }
				});
			} catch (e) {
				console.error("[lume-appearance] subscribe failed", e);
			}
			// Load the server config asynchronously: the first paint keeps the
			// current behaviour, then one re-render applies the file (if any).
			fetchServerConfig(function (cfg) {
				if (!isPlainObject(cfg)) return;
				serverConfig = cfg;
				try { render(); } catch (e) { console.error("[lume-appearance] config render failed", e); }
			});
			// Re-sync the per-element filters only when the set of glass elements
			// actually changes (NOT on unrelated DOM churn such as a hover action
			// button, which used to make the copy button flicker), when a glass
			// element resizes, or when the window resizes.
			var refractObserver = null, refractResize = null, refractTimer = 0;
			function scheduleRefract() {
				if (refractTimer) clearTimeout(refractTimer);
				refractTimer = setTimeout(function () { refractTimer = 0; try { syncRefraction(currentConfig()); } catch (e) {} }, 150);
			}
			function nodeTouchesGlass(node) {
				if (!node || node.nodeType !== 1) return false;
				try {
					for (var i = 0; i < GLASS_SELECTORS.length; i++) {
						if (node.matches && node.matches(GLASS_SELECTORS[i])) return true;
						if (node.querySelector && node.querySelector(GLASS_SELECTORS[i])) return true;
					}
				} catch (e) {}
				return false;
			}
			try {
				if (typeof MutationObserver === "function") {
					refractObserver = new MutationObserver(function (muts) {
						for (var i = 0; i < muts.length; i++) {
							var m = muts[i];
							if (m.type !== "childList") continue;
							var j;
							for (j = 0; j < m.addedNodes.length; j++) if (nodeTouchesGlass(m.addedNodes[j])) { scheduleRefract(); return; }
							for (j = 0; j < m.removedNodes.length; j++) if (nodeTouchesGlass(m.removedNodes[j])) { scheduleRefract(); return; }
						}
					});
					refractObserver.observe(document.body, { childList: true, subtree: true });
				}
			} catch (e) {}
			try {
				if (typeof ResizeObserver === "function") refractRO = new ResizeObserver(function () { scheduleRefract(); });
			} catch (e) {}
			try {
				refractResize = function () { scheduleRefract(); };
				window.addEventListener("resize", refractResize);
			} catch (e) {}
			return {
				scope: scope,
				currentConfig: currentConfig,
				render: render,
				subscribe: subscribeLocal,
				set: function (key, value) {
					// 1. Local, always: render the new value immediately without
					//    waiting for (or depending on) any /api round-trip.
					localConfig[key] = value;
					try { render(); } catch (e) { console.error("[lume-appearance] render after set failed", e); }
					notifyLocal();
					// 2. Best-effort host persistence: on a loopback page this
					//    keeps the existing per-namespace settings write; on a
					//    phone page the scope is memory-only, so this resolves
					//    without touching /api and the edit above already stands.
					try {
						var write = scope.set(key, value);
						if (write && typeof write.catch === "function") write.catch(function () {});
					} catch (e) { console.error("[lume-appearance] set " + key + " failed", e); }
					// 3. Durable host persistence for releases without a settings
					//    scope: one debounced write of the whole config, so a burst
					//    of slider moves still costs a single POST.
					scheduleSave();
				},
				// Apply a whole palette in one pass: one render, one notification,
				// one debounced save — instead of N of each while a picture is
				// being applied.
				setMany: function (patch) {
					if (!patch) return;
					for (var key in patch) {
						if (!Object.prototype.hasOwnProperty.call(patch, key)) continue;
						localConfig[key] = patch[key];
						try {
							var write = scope.set(key, patch[key]);
							if (write && typeof write.catch === "function") write.catch(function () {});
						} catch (e) {}
					}
					try { render(); } catch (e) { console.error("[lume-appearance] render after setMany failed", e); }
					notifyLocal();
					scheduleSave();
				},
				dispose: function () {
					if (saveTimer) clearTimeout(saveTimer);
					if (typeof unsubscribe === "function") unsubscribe();
					try { if (refractObserver) refractObserver.disconnect(); } catch (e) {}
					try { if (refractResize) window.removeEventListener("resize", refractResize); } catch (e) {}
					try { if (refractRO) refractRO.disconnect(); } catch (e) {}
					if (refractTimer) clearTimeout(refractTimer);
					for (var i = 0; i < refractApplied.length; i++) { try { refractApplied[i].style.removeProperty("backdrop-filter"); refractApplied[i].style.removeProperty("-webkit-backdrop-filter"); } catch (e) {} }
					refractApplied = [];
					var el = document.getElementById(STYLE_ID);
					if (el && el.parentNode) el.parentNode.removeChild(el);
					var bg = document.getElementById(BG_ID);
					if (bg && bg.parentNode) bg.parentNode.removeChild(bg);
					var rf = document.getElementById(REFRACT_ID);
					if (rf && rf.parentNode) rf.parentNode.removeChild(rf);
					lastRefractSig = "";
				}
			};
		}
		//#endregion

		//#region image upload (browser-side compress to keep settings small)
		const IMG_MAX_CHARS = 900000;
		function readImageFile(file, done, fail) {
			try {
				var reader = new FileReader();
				reader.onerror = function () { fail && fail("read-failed"); };
				reader.onload = function () {
					var dataUrl = String(reader.result || "");
					if (!/^data:image\//i.test(dataUrl)) { fail && fail("not-image"); return; }
					var img = new Image();
					img.onerror = function () { done && done(dataUrl); };
					img.onload = function () {
						var attempt = 0;
						var steps = [
							{ max: 1920, q: 0.85 },
							{ max: 1600, q: 0.8 },
							{ max: 1280, q: 0.72 },
							{ max: 1024, q: 0.66 },
							{ max: 800, q: 0.6 }
						];
						function run() {
							var step = steps[Math.min(attempt, steps.length - 1)];
							var w = img.naturalWidth || img.width;
							var h = img.naturalHeight || img.height;
							var scale = Math.min(1, step.max / Math.max(w, h));
							var cw = Math.max(1, Math.round(w * scale));
							var ch = Math.max(1, Math.round(h * scale));
							var canvas = document.createElement("canvas");
							canvas.width = cw;
							canvas.height = ch;
							var g = canvas.getContext("2d");
							g.drawImage(img, 0, 0, cw, ch);
							var out = canvas.toDataURL("image/jpeg", step.q);
							if (out.length > IMG_MAX_CHARS && attempt < steps.length - 1) { attempt++; run(); return; }
							done && done(out);
						}
						run();
					};
					img.src = dataUrl;
				};
				reader.readAsDataURL(file);
			} catch (e) {
				fail && fail(String(e));
			}
		}
		//#endregion

		//#region settings section UI
		var CARD_STYLE = {
			border: "1px solid var(--dsw-alias-border-l2)",
			borderRadius: "10px",
			padding: "12px",
			display: "flex",
			flexDirection: "column",
			gap: "10px"
		};
		var GROUP_TITLE_STYLE = {
			fontWeight: 600,
			fontSize: "13px",
			color: "var(--dsw-alias-label-primary)"
		};
		var FIELD_STYLE = {
			display: "flex",
			flexDirection: "column",
			gap: "4px",
			fontSize: "12px",
			color: "var(--dsw-alias-label-secondary)"
		};
		var INPUT_STYLE = {
			height: "28px",
			border: "1px solid var(--dsw-alias-border-l2)",
			borderRadius: "6px",
			padding: "0 8px",
			font: "inherit",
			color: "var(--dsw-alias-label-primary)",
			background: "var(--dsw-alias-bg-layer-3)"
		};
		var FONT_PRESETS = {
			cjk: ["Microsoft YaHei", "PingFang SC", "Source Han Sans SC", "Noto Sans SC", "SimSun", "SimHei", "KaiTi"],
			latin: ["Inter", "Segoe UI", "Roboto", "Arial", "Helvetica Neue", "Georgia", "Times New Roman"],
			code: ["JetBrains Mono", "Fira Code", "Cascadia Code", "Consolas", "SF Mono", "Source Code Pro"]
		};
		var MATERIAL_OPTIONS = [
			{ value: "solid", label: "实心（现状）" },
			{ value: "translucent", label: "半透明（不模糊）" },
			{ value: "glass", label: "液态玻璃（轻度模糊）" },
			{ value: "haze", label: "弥散玻璃（实心中心 + 弥散带，手机上也能用）" }
		];
		function createSection(runtime) {
			var h = React.createElement;
			function colorField(label, value, onChange) {
				return h("label", { style: FIELD_STYLE }, label,
					h("input", {
						type: "color",
						value: value,
						onChange: function (e) { onChange(e.target.value); },
						style: { width: "52px", height: "28px", padding: "0", border: "1px solid var(--dsw-alias-border-l2)", borderRadius: "6px", background: "transparent" }
					}));
			}
			function rangeField(label, value, min, max, onChange) {
				return h("label", { style: FIELD_STYLE }, label + " (" + value + ")",
					h("input", {
						type: "range",
						min: String(min),
						max: String(max),
						value: value,
						onChange: function (e) { onChange(Number(e.target.value)); },
						style: { width: "150px" }
					}));
			}
			function fontField(id, label, value, presets, onChange) {
				return h("div", { style: FIELD_STYLE }, label,
					h("input", {
						list: id,
						value: value,
						placeholder: "系统默认（下拉选择或直接输入）",
						onChange: function (e) { onChange(e.target.value); },
						style: INPUT_STYLE
					}),
					h("datalist", { id: id }, presets.map(function (p) {
						return h("option", { key: p, value: p });
					})));
			}
			function selectField(label, value, options, onChange) {
				return h("label", { style: FIELD_STYLE }, label,
					h("select", {
						value: value,
						onChange: function (e) { onChange(e.target.value); },
						style: INPUT_STYLE
					}, options.map(function (o) { return h("option", { key: o.value, value: o.value }, o.label); })));
			}
			function schemeGroup(title, cfg, suffix, derived) {
				return h("div", { style: CARD_STYLE },
					h("div", { style: GROUP_TITLE_STYLE }, title),
					h("div", { style: { display: "flex", gap: "14px", flexWrap: "wrap", alignItems: "flex-end" } },
						colorField("强调色", cfg["accent" + suffix], function (v) { runtime.set("accent" + suffix, v); }),
						colorField("背景色", cfg["bg" + suffix], function (v) { runtime.set("bg" + suffix, v); }),
						colorField("前景色", cfg["fg" + suffix], function (v) { runtime.set("fg" + suffix, v); }),
						rangeField("对比度", cfg["contrast" + suffix], 0, 100, function (v) { runtime.set("contrast" + suffix, v); })),
					h("div", { style: { display: "flex", gap: "14px", flexWrap: "wrap", alignItems: "flex-end" } },
						colorField("气泡底色", cfg["bubble" + suffix] || derived.bubble, function (v) { runtime.set("bubble" + suffix, v); }),
						colorField("气泡内文字色", cfg["bubbleInk" + suffix] || derived.bubbleInk, function (v) { runtime.set("bubbleInk" + suffix, v); }),
						h("button", {
							type: "button",
							onClick: function () { runtime.set("bubble" + suffix, ""); runtime.set("bubbleInk" + suffix, ""); },
							style: { height: "28px", padding: "0 10px", border: "1px solid var(--dsw-alias-border-l2)", borderRadius: "6px", background: "transparent", color: "var(--dsw-alias-label-secondary)", cursor: "pointer", font: "inherit" }
						}, "气泡跟随基色")));
			}
			function imageField(label, value, onPick, onClear) {
				return h("div", { style: FIELD_STYLE }, label + (value ? "（已设，" + Math.round(value.length / 1024) + " KB）" : "（未设）"),
					h("div", { style: { display: "flex", gap: "8px", alignItems: "center" } },
						h("input", {
							type: "file",
							accept: "image/*",
							onChange: function (e) {
								var f = e.target.files && e.target.files[0];
								if (!f) return;
								readImageFile(f, function (url) { onPick(url); }, function (err) { console.error("[lume-appearance] image read failed", err); });
							},
							style: { fontSize: "11px" }
						}),
						h("button", {
							type: "button",
							onClick: onClear,
							style: { height: "24px", padding: "0 8px", border: "1px solid var(--dsw-alias-border-l2)", borderRadius: "6px", background: "transparent", color: "var(--dsw-alias-label-secondary)", cursor: "pointer", font: "inherit" }
						}, "清除")),
					value ? h("img", { src: value, alt: "", style: { maxWidth: "160px", maxHeight: "80px", objectFit: "cover", borderRadius: "6px", border: "1px solid var(--dsw-alias-border-l2)" } }) : null);
			}
			return function Section() {
				var bumpState = React.useState(0);
				var bump = bumpState[1];
				var statusState = React.useState("");
				var status = statusState[0];
				var setStatus = statusState[1];
				// palette-by-picture state (see the 配色图 card below)
				var clustersState = React.useState(null);
				var clusters = clustersState[0];
				var setClusters = clustersState[1];
				var tintState = React.useState(runtime.currentConfig().paletteTint);
				var tint = tintState[0];
				var setTint = tintState[1];
				var palMsgState = React.useState("");
				var palMsg = palMsgState[0];
				var setPalMsg = palMsgState[1];
				React.useEffect(function () {
					var bumpFn = function () { bump(function (x) { return x + 1; }); };
					// Follow BOTH the host scope (loopback persistence) and the
					// local edit layer (phone / non-loopback immediate edits).
					var unsubScope = runtime.scope.subscribe(bumpFn);
					var unsubLocal = runtime.subscribe(bumpFn);
					return function () {
						if (typeof unsubScope === "function") unsubScope();
						if (typeof unsubLocal === "function") unsubLocal();
					};
				}, []);
				var cfg = runtime.currentConfig();
				var derivedLight = derivedBubble(cfg, false);
				var derivedDark = derivedBubble(cfg, true);

				function miniButton(label, onClick) {
					return h("button", {
						type: "button",
						onClick: onClick,
						style: {
							height: "26px",
							padding: "0 10px",
							border: "1px solid var(--dsw-alias-border-l2)",
							borderRadius: "6px",
							background: "transparent",
							color: "var(--dsw-alias-label-primary)",
							cursor: "pointer",
							font: "inherit",
							fontSize: "12px"
						}
					}, label);
				}
				function swatchRow(label, hexes) {
					return h("div", { style: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" } },
						h("span", { style: { fontSize: "11px", width: "30px", color: "var(--dsw-alias-label-secondary)" } }, label),
						hexes.map(function (hex, index) {
							return h("span", { key: label + index, style: { display: "inline-flex", alignItems: "center", gap: "4px" } },
								h("span", {
									style: {
										width: "24px",
										height: "24px",
										borderRadius: "6px",
										background: hex,
										border: "1px solid var(--dsw-alias-border-l2)"
									}
								}),
								h("span", { style: { fontSize: "10px", fontFamily: "monospace", color: "var(--dsw-alias-label-tertiary)" } }, hex));
						}));
				}
				function applyPalette(which) {
					if (!palette) return;
					var patch = {};
					if (which !== "dark") {
						patch.accentLight = palette.accentLight;
						patch.bgLight = palette.bgLight;
						patch.fgLight = palette.fgLight;
						patch.bubbleLight = palette.bubbleLight;
						patch.bubbleInkLight = palette.bubbleInkLight;
					}
					if (which !== "light") {
						patch.accentDark = palette.accentDark;
						patch.bgDark = palette.bgDark;
						patch.fgDark = palette.fgDark;
						patch.bubbleDark = palette.bubbleDark;
						patch.bubbleInkDark = palette.bubbleInkDark;
					}
					patch.paletteTint = tint;
					runtime.setMany(patch);
					setPalMsg(which === "both"
						? "已套用到明暗两套：强调/背景/前景同族，气泡取互补色"
						: which === "light" ? "已套用到浅色主题" : "已套用到深色主题");
				}
				function onPalettePick(event) {
					var file = event.target.files && event.target.files[0];
					if (!file) return;
					setPalMsg("正在读取图片…");
					readImagePixels(file, function (imageData) {
						var clustersFound = null;
						try { clustersFound = extractClusters(imageData); } catch (error) { clustersFound = null; }
						if (!clustersFound) { setPalMsg("这张图没有可用的颜色，换一张试试"); return; }
						setClusters(clustersFound);
						var probe = derivePalette(clustersFound, tint);
						setPalMsg(probe && probe.accentFromImage
							? "已提取。先调背景染色强度，再选套用范围"
							: "这张图偏灰，强调色由背景色推导；可套用后再手动微调");
					}, function (error) {
						setPalMsg("图片读取失败：" + error);
					});
				}
				// Re-derived on every render, so dragging the tint slider updates the
				// preview live without decoding the picture again.
				var palette = clusters ? derivePalette(clusters, tint) : null;
				var lightPreview = palette ? [
					palette.accentLight, palette.bgLight, palette.fgLight,
					palette.bubbleLight, palette.bubbleInkLight
				] : null;
				var darkPreview = palette ? [
					palette.accentDark, palette.bgDark, palette.fgDark,
					palette.bubbleDark, palette.bubbleInkDark
				] : null;

				return h("div", { style: { display: "flex", flexDirection: "column", gap: "16px", padding: "4px 2px" } },
					h("div", { style: { fontSize: "13px", lineHeight: 1.6, color: "var(--dsw-alias-label-tertiary)" } },
						"配色、字体、气泡与背景由本插件接管，修改即时生效并跨端保持；注入优先级高于皮肤中心。"),
					h("div", { style: CARD_STYLE },
						h("div", { style: GROUP_TITLE_STYLE }, "配色图"),
						h("div", { style: { fontSize: "12px", lineHeight: 1.5, color: "var(--dsw-alias-label-tertiary)" } },
							"上传任意配色图，自动提取 5 个颜色并推导明暗两套。像素只在浏览器里读取，图片不上传、不写入配置。"),
						h("div", { style: { display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" } },
							h("input", { type: "file", accept: "image/*", onChange: onPalettePick, style: { fontSize: "11px" } }),
							palette ? miniButton("两套都应用", function () { applyPalette("both"); }) : null,
							palette ? miniButton("仅浅色", function () { applyPalette("light"); }) : null,
							palette ? miniButton("仅深色", function () { applyPalette("dark"); }) : null,
							palette ? miniButton("清除", function () { setClusters(null); setPalMsg(""); }) : null),
						palette ? h("label", { style: FIELD_STYLE }, "背景染色强度 (" + tint + ")",
							h("input", {
								type: "range",
								min: "0",
								max: "100",
								value: tint,
								onChange: function (e) {
									var next = Number(e.target.value);
									setTint(next);
									runtime.set("paletteTint", next);
								},
								style: { width: "180px" }
							}),
							h("span", { style: { fontSize: "11px", color: "var(--dsw-alias-label-tertiary)" } },
								"0 = 完全中性；越大，背景越带图里的色调。改完需重新点「套用」。")) : null,
						lightPreview ? swatchRow("浅", lightPreview) : null,
						darkPreview ? swatchRow("深", darkPreview) : null,
						lightPreview ? h("div", { style: { fontSize: "11px", color: "var(--dsw-alias-label-tertiary)" } },
							"色块顺序：强调色 / 背景色 / 前景色 / 气泡底色 / 气泡内文字色") : null,
						palMsg ? h("div", { style: { fontSize: "12px", color: "var(--dsw-alias-label-tertiary)" } }, palMsg) : null),
					schemeGroup("浅色", cfg, "Light", derivedLight),
					schemeGroup("深色", cfg, "Dark", derivedDark),
					h("div", { style: CARD_STYLE },
						h("div", { style: GROUP_TITLE_STYLE }, "容器与次级颜色"),
						h("div", { style: { fontSize: "12px", lineHeight: 1.5, color: "var(--dsw-alias-label-tertiary)" } },
							"侧边栏玻璃、卡片、菜单、链接、边框、次级按钮、浮窗底色等 39 个颜色全部由你的 5 个基色推导，没有写死的值。"
							+ "不再提供开关 —— 半套统一的界面比全套统一更难看，而关掉之后 DSH 的冷灰会和你的配色打架。")),
					h("div", { style: CARD_STYLE },
						h("div", { style: GROUP_TITLE_STYLE }, "字体"),
						fontField("lume-font-cjk", "中文字体", cfg.cjkFont, FONT_PRESETS.cjk, function (v) { runtime.set("cjkFont", v); }),
						fontField("lume-font-latin", "英数字体", cfg.latinFont, FONT_PRESETS.latin, function (v) { runtime.set("latinFont", v); }),
						fontField("lume-font-code", "代码字体", cfg.codeFont, FONT_PRESETS.code, function (v) { runtime.set("codeFont", v); })),
					h("div", { style: CARD_STYLE },
						h("div", { style: GROUP_TITLE_STYLE }, "背景"),
						h("div", { style: { display: "flex", gap: "14px", flexWrap: "wrap", alignItems: "flex-end" } },
							selectField("类型", cfg.bgKind, [
								{ value: "color", label: "纯色（跟随基色）" },
								{ value: "gradient", label: "渐变" },
								{ value: "image", label: "图片（上传）" }
							], function (v) { runtime.set("bgKind", v); })),
						cfg.bgKind === "gradient" ? h("div", { style: { display: "flex", gap: "14px", flexWrap: "wrap", alignItems: "flex-end" } },
							colorField("起点色", cfg.bgGradFrom, function (v) { runtime.set("bgGradFrom", v); }),
							colorField("终点色", cfg.bgGradTo, function (v) { runtime.set("bgGradTo", v); }),
							rangeField("角度", cfg.bgGradAngle, 0, 360, function (v) { runtime.set("bgGradAngle", v); })) : null,
						cfg.bgKind === "image" ? h("div", { style: { display: "flex", gap: "22px", flexWrap: "wrap" } },
							imageField("浅色图片", cfg.bgImageLight, function (v) { runtime.set("bgImageLight", v); }, function () { runtime.set("bgImageLight", ""); }),
							imageField("深色图片", cfg.bgImageDark, function (v) { runtime.set("bgImageDark", v); }, function () { runtime.set("bgImageDark", ""); })) : null,
						cfg.bgKind !== "color" ? h("div", { style: { display: "flex", flexDirection: "column", gap: "6px" } },
							h("div", { style: { display: "flex", gap: "18px", flexWrap: "wrap", alignItems: "flex-end" } },
								rangeField("背景层不透明度", cfg.bgSurfaceAlpha, 0, 100, function (v) { runtime.set("bgSurfaceAlpha", v); }),
								rangeField("背景模糊(px)", cfg.bgBlur, 0, 40, function (v) { runtime.set("bgBlur", v); })),
							h("div", { style: { fontSize: "11px", lineHeight: 1.5, color: "var(--dsw-alias-label-tertiary)" } },
								"「背景层」只影响最底层的页面背景。卡片、菜单、设置面板、输入框这些有字的表面最低保持 "
								+ PANEL_ALPHA_FLOOR + "%，免得叠在壁纸上读不清；边框在图片/渐变背景下也会自动加深。"
								+ "窄屏（≤" + NARROW_BREAKPOINT_PX + "px）时文件预览会盖到对话上，那里固定用 "
								+ cfg.paneAlpha + "% 的实心底色，保证能读。")) : null),
					h("div", { style: CARD_STYLE },
						h("div", { style: GROUP_TITLE_STYLE }, "材质（液态玻璃）"),
						h("div", { style: { fontSize: "12px", lineHeight: 1.5, color: "var(--dsw-alias-label-tertiary)" } },
							"仅作用于用户气泡与发送按钮；轻度、静态，不含悬停 / 按下动效。玻璃透明度调节填充的透明度，玻璃模糊(px)调节透过气泡的背景模糊（默认 5）；边缘折射仅 Chromium 可见，其余引擎自动退化为无折射的模糊玻璃。"),
						h("div", { style: { display: "flex", gap: "14px", flexWrap: "wrap", alignItems: "flex-end" } },
							selectField("用户气泡", cfg.bubbleMaterial, MATERIAL_OPTIONS, function (v) { runtime.set("bubbleMaterial", v); }),
							selectField("发送按钮", cfg.sendMaterial, MATERIAL_OPTIONS, function (v) { runtime.set("sendMaterial", v); }),
							rangeField("玻璃透明度", cfg.glassAlpha, 0, 100, function (v) { runtime.set("glassAlpha", v); }),
							rangeField("玻璃模糊(px)", cfg.glassBlur, 0, 24, function (v) { runtime.set("glassBlur", v); }))),
					h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" } },
						h("div", { style: { fontSize: "12px", lineHeight: 1.5, color: "var(--dsw-alias-label-tertiary)", flex: "1 1 220px" } },
							status || "「一键适配」把当前整份外观写入服务器配置：写入后所有端（含手机）同款。"),
						h("div", { style: { display: "flex", gap: "8px" } },
							h("button", {
								type: "button",
								onClick: function () {
									setStatus("写入中…");
									pushServerConfig(runtime.currentConfig(), setStatus);
								},
								style: {
									height: "30px",
									padding: "0 14px",
									border: "1px solid var(--dsw-alias-button-primary-fill, var(--dsw-alias-border-l2))",
									borderRadius: "6px",
									background: "var(--dsw-alias-button-primary-fill, transparent)",
									color: "var(--dsw-alias-label-primary-foreground, var(--dsw-alias-label-primary))",
									cursor: "pointer",
									font: "inherit"
								}
							}, "一键适配"),
							h("button", {
								type: "button",
								onClick: function () {
									Object.keys(DEFAULTS).forEach(function (k) { runtime.set(k, DEFAULTS[k]); });
								},
								style: {
									height: "30px",
									padding: "0 14px",
									border: "1px solid var(--dsw-alias-border-l2)",
									borderRadius: "6px",
									background: "transparent",
									color: "var(--dsw-alias-label-primary)",
									cursor: "pointer",
									font: "inherit"
								}
							}, "恢复默认"))));
			};
		}
		function derivedBubble(cfg, dark) {
			var accent = hexToRgb(dark ? cfg.accentDark : cfg.accentLight);
			var bg = hexToRgb(dark ? cfg.bgDark : cfg.bgLight);
			var bubble = dark ? toHex(lighten(bg, 0.05)) : toHex(mix(bg, accent, 0.04));
			return {
				bubble: bubble,
				bubbleInk: toHex(inkOf(hexToRgb(bubble)))
			};
		}
		//#endregion

		//#region plugin
		// 0.2.x: the client `settingsScope` service no longer exists (settings
		// became a projection of profile Config fields), so declaring it here
		// would leave the whole client half pending forever and the plugin
		// would silently never apply. Persistence now goes through the
		// plugin-private config route instead.
		const inject = ["slots", "locale", "theme"];
		function apply(ctx) {
			var runtime;
			try {
				runtime = createRuntime(ctx);
			} catch (e) {
				// Never let the appearance layer break the page: log and give up.
				console.error("[lume-appearance] runtime init failed", e);
				return;
			}
			ctx.effect(function () {
				return function () { runtime.dispose(); };
			}, "lume-appearance: runtime");
			// Diagnostic: when `debugLayers` is on, report the real element stack at a
			// few points to the host so the docked-panel layer can be identified
			// without guessing class names. Posts once after layout settles and again
			// after a resize (the narrow layout is the interesting one).
			ctx.effect(function () {
				var armed = false;
				var timer = 0;
				var poll = 0;
				function describe(el) {
					var cs = null;
					try { cs = window.getComputedStyle(el); } catch (e) { cs = null; }
					var data = {};
					try {
						if (el.dataset) {
							Object.keys(el.dataset).slice(0, 6).forEach(function (k) {
								data[k] = String(el.dataset[k]).slice(0, 40);
							});
						}
					} catch (e) {}
					var rect = [0, 0, 0, 0];
					try {
						var r = el.getBoundingClientRect();
						rect = [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)];
					} catch (e) {}
					var tokens = {};
					try {
						var bs = window.getComputedStyle(document.body);
						["--lume-pane-solid", "--lume-pane-panel", "--dsw-alias-bg-base"].forEach(function (k) {
							tokens[k] = String(bs.getPropertyValue(k)).trim().slice(0, 60);
						});
					} catch (e) {}
					return {
						tag: el.tagName,
						cls: (el.className && String(el.className)) ? String(el.className).slice(0, 140) : "",
						id: el.id || "",
						data: data,
						rect: rect,
						inline: String(el.getAttribute("style") || "").slice(0, 160),
						bg: cs ? cs.backgroundColor : "",
						bgImage: cs ? String(cs.background || "").slice(0, 120) : "",
						img: cs ? String(cs.backgroundImage || "").slice(0, 90) : "",
						bf: cs ? String(cs.backdropFilter || cs.webkitBackdropFilter || "") : "",
						op: cs ? cs.opacity : "",
						z: cs ? cs.zIndex : "",
						tokens: tokens
					};
				}
				function send() {
					var points = {};
					[[0.85, 0.4], [0.62, 0.55], [0.3, 0.5]].forEach(function (p, i) {
						try {
							var stack = document.elementsFromPoint(window.innerWidth * p[0], window.innerHeight * p[1]) || [];
							points["p" + i] = stack.slice(0, 14).map(describe);
						} catch (e) { points["p" + i] = [{ error: String(e).slice(0, 80) }]; }
					});
					// Named candidates: their rect and computed background are what decide
					// whether the paint rule reached the element that actually overlaps.
					var targets = [];
					var sels = [
						"[data-dockkit-pane]",
						"[data-dockkit-column]",
						"[data-dockkit-float]",
						"[class*='rightbarCol']",
						"[class*='acoR2W_panel']",
						"[class*='_preview_']"
					];
					sels.forEach(function (sel) {
						try {
							var list = document.querySelectorAll(sel);
							for (var i = 0; i < list.length && i < 3; i++) {
								var d = describe(list[i]);
								d.sel = sel;
								targets.push(d);
							}
						} catch (e) {}
					});
					var media = {};
					["(max-width: 900px)", "(max-width: 1100px)"].forEach(function (q) {
						try { media[q] = window.matchMedia(q).matches; } catch (e) { media[q] = "err"; }
					});
					var body = JSON.stringify({
						viewport: { w: window.innerWidth, h: window.innerHeight },
						url: String(location.href).slice(0, 120),
						media: media,
						targets: targets,
						points: points
					});
					try {
						fetch("/api/lume-appearance/diag", {
							method: "POST",
							headers: { "content-type": "application/json" },
							body: body
						}).catch(function () {});
					} catch (e) {}
				}
				function schedule(delay) {
					if (timer) clearTimeout(timer);
					timer = setTimeout(send, delay);
				}
				var onResize = function () { if (armed) schedule(700); };
				function arm() {
					if (armed) return;
					armed = true;
					schedule(1200);
					window.addEventListener("resize", onResize);
				}
				// The config arrives asynchronously, so `apply` cannot read it yet:
				// poll until the flag shows up, then arm once.
				try { if (runtime.currentConfig().debugLayers) arm(); } catch (e) {}
				if (!armed) {
					var tries = 0;
					poll = setInterval(function () {
						tries++;
						try {
							if (runtime.currentConfig().debugLayers) {
								clearInterval(poll);
								poll = 0;
								arm();
								return;
							}
						} catch (e) {}
						// Give up after a minute: a diagnostic must not poll forever.
						if (tries > 100) { clearInterval(poll); poll = 0; }
					}, 600);
				}
				return function () {
					if (poll) clearInterval(poll);
					if (timer) clearTimeout(timer);
					window.removeEventListener("resize", onResize);
				};
			}, "lume-appearance: layer diagnostic");
			try {
				ctx.slots.inject("settings.section", function () {
					try {
						return ctx.slots.register({
							name: "settings.section",
							id: "lume-appearance",
							order: 130,
							label: "外观",
							inject: function () {
								return {
									slots: ctx.get("slots"),
									locale: ctx.get("locale"),
									theme: ctx.get("theme")
								};
							}
						}, createSection(runtime));
					} catch (e) {
						console.error("[lume-appearance] settings.section register failed", e);
						return function () {};
					}
				});
			} catch (e) {
				console.error("[lume-appearance] settings.section inject failed", e);
			}
		}
		//#endregion

		exports.NS = NS;
		exports.apply = apply;
		exports.inject = inject;
		// Internal, for the offline palette tests: pure functions with no DOM or
		// React dependency. Not part of the plugin's public surface.
		exports.__palette = {
			extractPalette: extractPalette,
			extractClusters: extractClusters,
			derivePalette: derivePalette,
			clusterSamples: clusterSamples,
			collectSamples: collectSamples,
			rgbToOklab: rgbToOklab,
			lchToHex: lchToHex,
			contrastRatio: contrastRatio
		};
		return module.exports;
	}
});

