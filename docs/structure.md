# docs · 两包结构说明

## 共同结构（DSH web 插件）

```
package/
├── package.json      # name / version / exports / dsh{engines,bundle,client}
├── cordis.patch.yml  # insert 一行：把本包挂进 web 插件 roster
└── lib/
    ├── index.js      # 主机侧（node 进程里跑；可注册 tools / settings / 路由）
    └── client.js     # 浏览器侧（DSH 前端加载 exports["./client"]）
```

要点：

1. `package.json` 的 `dsh.client.platform = "web"` 告诉 host「本包有浏览器半边」；
2. `dsh.bundle.patch` 指向 `cordis.patch.yml`，DSH 装配时把这一行插进 roster；
3. `cordis.patch.yml` 里的 `name` **必须**等于 `package.json` 的 `name`；
4. `exports["./client"]` 指向浏览器半边，由 client-modules host 扫描后下发。

## rainbow（外观）

- 主机侧：**只**做配置路由读写（`/api/lume-appearance/config`），配置落在 `$DSH_HOME/plugin-data/lumesync-rainbow/`
- 浏览器侧：拉配置 → 生成 `<style>` 插到 `<head>` 末尾（最高优先级）→ 渲染设置面板到 `settings.section` slot
- 不再依赖 `schemastery`：配置校验由客户端 `normalizeConfig` 单独承担

## inhand（移动层）

- 主机侧：空壳（`inject: []`，`apply()` 空），只为 roster 解析
- 浏览器侧：注入 `@deepseek-ai/dsh-client-ui-layout` 与 `@deepseek-ai/dsh-client-ui-slots`，做抽屉/缩放守卫/viewport/安全区/输入框稳定
- 仅窄屏生效

## 0.2.x 迁移结论（已落地，0.2.0 起）

在 DSH **0.2.2-rc.5** 上核对运行时契约后的结论：

- **settings 服务**只剩 `configure / describe / update / replace / mutate`，旧 `register` / `installSection` 没有等价物 → rainbow 主机侧已删除这两个分支，不再注册设置段。
- **客户端 `settingsScope` 服务已不存在**（现存：`layout / locale / sessions / slots / theme / timer / uiWorkspace / workspaces`）。把它留在 `inject` 里会让插件永远 pending 且**不报错**。已改为可选 binder，写盘走私有路由。
- **`settings.section` slot 仍在**，仍是 list，注册参数 `{ id, order, label }` 未变 → 面板入口不需要改。
- **`theme.overrideTokens(source, tokens)` 是 0.2.x 新增的官方口子**：一次给 `{ light, dark }` 两套、运行时校验、整层可撤销。当前 rainbow 仍用「注入 `<style>` + `!important`」；后续做调色板功能时建议迁到这个 API。
- **`__ModuleLoader__.load({ id })` 的 id 必须等于包名**。两个包改名后 client.js 里的 id 还停在旧名（`lumesync-appearance` / `lumesync-mobile`），会导致浏览器侧挂不上、且不报错。**两个都已在 0.5.2 修正**（`lumesync-rainbow` / `lumesync-inhand`）。
- **配置不要写在包目录**：tgz 安装的包在包管理器 store 里，重装/升级整目录替换，会丢用户配置。已迁到 `$DSH_HOME/plugin-data/<包名>/`。


## 安全

本仓库不含任何凭据。外观配置里可能有使用者本地偏好（颜色/字体），**不要**把带个人数据的 `lume-appearance.config.json` 提交进来。
