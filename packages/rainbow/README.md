# lumesync-rainbow（外观层）

接管 DSH Web 的**配色**与**字体**，运行时向页面注入一条最高优先级的 `<style>`，并提供设置面板。

## 功能

- 每套明/暗主题 **5 个颜色**：强调色、背景色、前景色、气泡底色、气泡内文字色，外加一个对比度滑块
- 这 5 个颜色推导出全部 `--dsw-*` alias token（层级面板、边框、滚动条、文字梯度、悬浮态等都由它们算出来），所以改色是整站改色
- 字体三档：CJK（中日韩）、Latin（拉丁）、Code（代码）
- 气泡底色 / 气泡内文字色、液相玻璃材质、背景渐变或图片
- 设置面板写入 `lume-appearance.config.json`（**不入库、不外传**）
- 纯 CSS/DOM 注入，不改 DSH 源码

## 结构

- `lib/index.js` — 主机侧：只做配置读写路由（`GET|POST /api/lume-appearance/config`）
- `lib/client.js` — 浏览器侧：读配置、注入 `<style>`、渲染设置面板

## 已验证的 DSH 版本

| DSH | 结果 | 依据 |
|---|---|---|
| 0.2.2-rc.5 | ✅ | 迁移与实测的基线版本 |
| 0.3.0-rc.1 | ✅ | 见下 |
| 0.3.0-rc.2 | ✅ | 2026-12-15 复查；本版本的 1.1.x 就是在这上面验证的 |

0.3.0-rc.1 的核对结果（2026-12-14）：插件行 `fiberPhase: active`；`settings.section` 的占用者
`lume-appearance` `active: true`；`webServer.register(route)` 签名未变；界面引用的 256 个
`--dsw-*` 中，我们设置的 109 个里 95 个仍被引用；`data-message-bubble` /
`data-question-reply` / `data-composer-seat` / `data-dockkit-pane` / `data-dockkit-column` /
`data-sidebar-right-session` 六个 DOM 钩子全部存在；四套离线测试全绿。

0.3.0 的两处变化（都不影响使用）：

1. **`WebRoute` 新增 `auth` 字段**（`'anonymous' | 'required' | 'deny'`）。本插件的配置路由没有声明，
   继承默认策略后**外部脚本**直接 GET 会拿到 401；页面内（自带凭据）正常。
2. **14 个 token 成了孤儿**（`--dsw-alias-menu-surface-fill`、`markdown-code-segment-*`、
   `fill-l1/-l2` 等）—— 仍在设置但界面不再引用，属于无害的死声明。

0.3.0-rc.2 的核对结果（2026-12-15）：与 rc.1 同一组检查全部通过 —— 行 active、`lume-appearance`
占用者 active、256 个 token 仍在、五个 DOM 钩子（气泡 / 提问回复 / 输入区 / 停靠面板 /
设置段）都在、四套离线测试全绿；配置（颜色、`paneAlpha`、背景）升级后原样保留。
同一天的代码复查（1.1.0）修复了 `ResizeObserver` 观察错对象的问题、删除了诊断轮询与
`/diag` 路由，并做了若干去重与文档对齐（详见 `docs/OFFICE-2026-12-08.md` 第 10 节）。

## 安装

见仓库根 `README.md`。挂载后重启 DSH。

## 配置

主机侧把配置写到 **`<DSH home>/plugin-data/lumesync-rainbow/lume-appearance.config.json`**，浏览器侧通过插件私有路由读写。

`<DSH home>` 的解析顺序（0.4.1）：

1. `process.env.DSH_HOME`
2. `os.homedir() + '.dsh'`
3. 包目录（最后手段，仅当上面都拿不到）

> **踩过的坑**：`DSH_*` 这些变量只注入给工具 shell，**不在桌面 app 自己的进程里**。0.2.1 起只读了 `DSH_HOME`，结果主机进程里它是空的，于是静默回落到包目录 —— 每次装新版仍然把配置清掉。0.4.0 实测到这一点，0.4.1 补了 `os.homedir()` 兜底，两条分支都有离线测试（`verify-host.mjs` 的 env / homedir 两种模式）。

> 更早（0.2.1 之前）这份文件直接写在包目录里。tgz 安装的包落在包管理器 store 中，重装或升级会整目录替换，用户的配色会被静默丢弃。旧位置的文件仍会被**读取**一次作为回退，但不再写入。


## 弥散玻璃 haze（0.5.0）

家里的生产版有 `haze` 材质，参数小抄在 `弥散玻璃haze-参数小抄.md`（2026-12-08）。office 端按那份小抄重建，**结构不变，但降级机制更硬**：

| 参数 | 值 | 出处 |
|---|---|---|
| 弥散带 `HAZE_BAND_PX` | 14 | 10（折射带）+ 4 |
| 中心填充 | `fill(bg, glassAlpha)`，浅色 ×1.27 / 深色 ×0.85 | 与 glass 共用同一个滑块 |
| 模糊（CSS 版） | `blur(glassBlur) saturate(1.35)` | 小抄 |
| 模糊（折射版） | `blur(glassBlur) saturate(1.4) url(#…)` | 小抄 |

### 结构

元素本身：`background: transparent` + `isolation: isolate` + `position: relative`，
`backdrop-filter: var(--lume-haze-filter, blur(Npx) saturate(1.35))`。

`::before` 承担实色：`inset: 0`、`border-radius: inherit`、`z-index: -1`，填充用 **两条十字相交的线性渐变遮罩** 裁出中心块（`mask-composite: intersect` / `-webkit-mask-composite: source-in`）。相交而不是相加，所以四角不会叠重；裁掉的外圈就是弥散带 —— 那里没有实色填充，只剩元素自己的模糊折射。

### 为什么 haze 比 glass 更适合手机

glass 把 `url(#refract)` 直接写进元素的 `backdrop-filter`，WebKit 会**把整条声明丢掉**（连模糊一起没）。所以 glass 必须靠 UA 嗅探提前躲开。

haze 把它放进 CSS 变量：变量只在能解析时才由 JS 赋值，否则 `var()` 回落到纯 `blur+saturate`。**引擎自己决定降级**，不需要判断、也不会因为解析失败而丢掉模糊。

JS 侧对应 `syncRefraction()`：glass 元素写内联 `backdrop-filter`，haze 元素写内联 `--lume-haze-filter`；切换材质时会先清掉另一套内联属性，否则会残留。

## 容器级颜色覆盖（1.0.0 起固定开启）

DSH 界面实际引用 **254 个** `--dsw-*`，基础 5 色只推导出其中 **68 个**。剩下的分两类：

- **约 105 个非颜色**（圆角 / 字体 / 阴影 / 抬升 / 遮罩 / 静态色阶）—— 与配色无关，永远不碰
- **约 100 个颜色**，其中真正值得接管的 **39 个**

**没有开关**：半套统一的界面比全套统一更难看 —— 关掉之后 DSH 的冷灰会和用户配色打架，
而且"只改前景不改背景"正是 hovercard 文字看不清的成因（见下）。

覆盖的 6 组，**全部由现有基色推导，没有写死的字面量**：

| 组 | 数量 | 内容 |
|---|---|---|
| 侧边栏 | 5 | `sidebar-glass-fill/-hover`、`glass-collapsed-fill/-hover`、`sidebar-right-flash` |
| 卡片/菜单 | 12 | `card-fill(-hover)`、`card-tile-fill`、`settings-card-fill/-stroke`、`menu-surface-fill`、`bg-layer-4`、`bg-l1/-l2`、`fill-l1/-l2`、`fill-tsp-secondary` |
| 文字/链接/浮窗 | 9 | `link`（=强调色）、`label-on-color`、`label-quaternary`、`label-primary-bluish`、`menu-icon`、`hovercard-bg`、`hovercard-label-*` |
| 边框 | 3 | `border-selected`（强调色 45%）、`separator-primary`、`border-inverted` |
| 次级按钮 | 10 | `button-info-fill/-hover`、`button-floating-*`、`button-ghost-active-*`、`button-elevated-fill`、`button-tool-bar-*` |

**侧边栏的 `tint` 与 `wash-top/-bottom` 不接管**（0.7.2 修正）。侧栏的背景是
`linear-gradient(wash…) , sidebar-tint` **叠在** `sidebar-fill` 上面；再接管那三层，
等于在一个半透明面上再叠两层半透明，侧栏会从"透出壁纸"变成"纯色"。现在只给 `sidebar-fill`
上色，`tint`/`wash` 保留 DSH 默认。

**`hovercard` 必须连底色一起接管**（0.9.2 修正）。DSH 给浮窗的默认底色是
`neutral-bluish-850`（近黑），而我们给它的文字用的是页面文字色 —— 浅色模式下就是
深底深字，读不了。现在 `hovercard-bg` 一起接到 `surf(layer3)`，浮窗变成和菜单同族的表面。
这条经验通用：**改前景就必须改背景**，否则总有一种明暗组合会翻车。

**刻意不覆盖**（测试里锁死）：

- `state-error / warn / success / idle` —— 这些是"含义"，不是"风格"。让配色图把报错改成紫色，报错就不像报错了
- `--dsw-static-*` —— 底层色阶，上层所有颜色由它换算，直接覆盖会连锁破坏别处的推导

### 可读性下限（0.7.1 起）

背景用图片/渐变时，「背景层不透明度」只驱动**最底层的页面背景**；卡片、菜单、设置面板、
输入框这些有字的表面有 **80%** 的下限（`PANEL_ALPHA_FLOOR`），否则它们直接叠在壁纸上，
文字读不清。滑块调高于下限时以滑块为准。

边框在图片/渐变背景下自动加深 1.8 倍（`borderA()`），否则 0.05 透明的线在壁纸上等于没有。

- **代码块比面板软一档**（80 − 10 = 70%，`softSurf()`）：代码块读起来像卡片而不是面板
- **右侧文件预览面板在窄屏（≤900px）升到 88%**（`paneAlpha`，见下一节）：手机/窄窗时它
  **盖在对话文字上面**，半透明会让人读不清；桌面端它后面只有壁纸，所以不需要这么实
- 侧边栏**不受下限约束**：它本身就是"背景层"的一部分，用户要能看到壁纸透过来

### 右侧预览面板（0.9.x）

文件预览所在的面板由 DSH 用 `var(--dsw-alias-bg-base)` 上色 —— 那是**页面背景档**，
跟着滑块走，窄窗时它就是半透明的。窄屏（≤900px）下面板会滑到对话之上，聊天文字直接
从半透里透上来，读不了。

处理：`@media (max-width: 900px)` 下给 `[data-dockkit-pane]` 换成 `--lume-pane-solid`
（浅色 = `bg` 的 **88%**，深色 = `darken(bg, 0.06)` 的 88%；`paneAlpha` 配置键，默认 88，
面板里没有滑块）。桌面保持 DSH 原样（壁纸透出来是那个面板的设计意图）。

两个坑记在这，都是实测踩出来的：

1. 面板**不是"没有背景"**，而是用了页面档 —— 一开始按"补一个底色"去改，方向就错了
2. 拼这个值时把 RGB 对象直接串进了 CSS，产出
   `color-mix(in srgb, [object Object] 88%, transparent)` —— **语法合法、值非法，浏览器
   静默丢弃**，于是规则看起来"写了但没效果"。现在 `csscheck` 有一条全局断言：
   任何样式表里出现 `[object Object]` 即失败

## 配色图：上传一张图，整站换色（0.3.0）

### 回滚

容器覆盖没有运行时开关（1.0.0 起）。要退回到"只覆盖 68 个"的状态，装回 0.9.x 之前的版本即可 ——
覆盖本身只是往注入的 `<style>` 里多写几十条声明，**没有持久化副作用**，卸载插件就完全恢复原状，
配色数据（那 5 个基色）不受影响。

设置面板「外观」顶部有一张**配色图**卡片。上传任意图片后，它在浏览器里直接算出 5 个颜色并推导明暗两套，然后一键套进现有的 5 个色板 —— 不新增配置字段，整站 68 个 token 依旧由这 5 色推导。

**隐私**：像素只在 `canvas` 里读取（缩到 96px 以内采样），图片不上传、不写入配置、不进服务器。
存下来的只有 10 个 hex（明暗各 5 色）和 `paletteTint`。

### 为什么在 OKLab 里聚类

"主色"必须等于"人眼觉得显眼"。在 sRGB 里算欧氏距离、或在 HSV 里按色相聚类，会把**一个高饱和的小 logo 像素**判成主色 —— 它在 RGB 里离背景很远，但它几乎没有面积。OKLab 近似感知均匀，在那里做 k-means，分出来的簇和眼睛分出来的一致。

### 流程

1. 采样：缩到 ≤96px，跳过 alpha<128 的像素；近黑近白（`L<0.05` 或 `L>0.97`）也跳过 —— 照片里它们占大头却不携带配色信息。若跳完后剩下的像素不足 12 个（近乎纯黑/纯白的图），回退为使用全部像素，至少还能推出一个底色。
2. 聚类：OKLab k-means（k=6），**最远点播种**（不用随机数，同一张图永远出同一套颜色），Lloyd 迭代 10 次。
3. 角色映射（0.4.0 起，按手调参考的实测关系重建）：

| 角色 | 规则 | 参考值 |
|---|---|---|
| `accent` | **有面积的主色里色度最高**的那个簇（面积 ≥8%），色度夹到 `[0.10, 0.20]`，明度 0.573 / 0.541 | 0.193 / 0.162 |
| `bg` | 最低饱和，且**跟强调色同族**；明度 0.965 / 0.34，色度由 `paletteTint` 控制 | 色度 0.012 / 0.034 |
| `fg` | **强调色相** + 低色度（0.06 / 0.07），按对比度解方程（10:1 / 7.5:1） | 距强调色 15° / 7° |
| `bubble` | **强调色的互补色相**，再往暖侧偏：浅色 −7°，深色 −50° | 距强调色 173° / 130° |
| `bubbleInk` | 气泡自己的色相再 −18°，更暗/更亮一档，解到能读 | 距气泡 18° / 21° |

关键点：

- **强调色必须在"主色"里选**。上一版按色度直接挑，一张 92% 是深蓝、8% 是品红的图会让品红当强调色 —— 面积门槛（≥8%）是 0.4.0 加的。只有**没有任何**簇达到 8%（近乎纯色的图）才放宽到最大的三簇。
- **气泡取互补色**是这套配色的灵魂（蓝主题配桃子色气泡、砖红主题配蓝紫气泡）。上一版让气泡跟随背景色相，所以看着"同色系一片"，没有层次。
- **深色气泡要往暖侧多偏 50°**。正互补色在中等暗度（L 0.58）落在黄绿区，出来是橄榄色 `#91763f`；参考里的陶土色 `#A86F5C` 实际偏离正互补 50°。补上这个偏转后才复现。
- **气泡内文字色是"气泡族的一档"**，不是纯对比墨色；但它的对比度下限是必须守的 —— 参考里深色那档只有 2.0:1，读不清，实现里浅色抬到 7:1、深色抬到 4.5:1。
4. 纯灰 / 单色图没有可用强调色时，用主色相旋转 32° 合成一个；面板会提示"强调色由背景色推导"。

### 背景染色强度（0.3.2）

背景色度不是常数，而是一个滑块（`paletteTint`，0–100，默认 25）：

| 值 | 浅色背景色度 | 效果 |
|---|---|---|
| 0 | 0.002 | 完全中性（接近 `#f4f4f2` 那种） |
| 25（默认） | 0.007 | 能说出"带一点调子" |
| 100 | 0.022 | 上限，仍远低于强调色 |

这个旋钮是被实测逼出来的：初版把背景色度给到 0.048（因为要"保留色相"），结果绿色相的图铺满整页，反馈是"有点跳"；收到 0.014 后仍然跳。既然"背景该带多少色"是主观的，就不该由代码替你决定。拖滑块时预览实时重算（只重算角色映射，不重新解码图片），改完再点「套用」。

同时把前景色对比度目标从 4.6 提到 11:1，并给墨色加了一点点图像色相的色度（0.022）—— 4.6:1 出来的正文字色明显发灰"素"。


### 测试

`probe/palettecheck.mjs`（离线）：6 类合成图（奶油+青、暗调+金、纯灰、四原色、单色、水洗低对比）+ 退化输入 + 确定性断言，覆盖"fg 对比度 ≥7:1""accent 与 bg 色相可区分""同一输入两次输出一致"等。
`probe/uicheck.mjs`：在 Node 里真实渲染设置面板，断言不抛异常、配色图卡片存在、未选图时不出现套用按钮。

## 0.2.x 迁移（0.2.0 起）


| 改动 | 原因 |
|---|---|
| 去掉客户端 `settingsScope` hard inject | 0.2.x 客户端服务里已经没有它。硬依赖缺失会让整个插件永远 pending、不报错、面板不出现。settings 写盘改为走插件私有路由。 |
| 去掉主机侧 `settings.register` / `installSection` | 0.2.x 的 `ctx.settings` 只剩 `configure / describe / update / replace / mutate`，原有两个分支是死代码。 |
| 去掉 `schemastery` 依赖 | 唯一用途是上面那个已删的 `Schema`。配置改为不透明 JSON，校验统一由客户端 `normalizeConfig` 承担。 |
| client 模块 id 改为 `lumesync-rainbow` | `__ModuleLoader__.load({ id })` 的 id 必须等于包名。改名前的 `lumesync-appearance` 会让浏览器侧挂不上。 |
| 配置路径移出包目录 | 见上节。 |
| `apply()` 包 try/catch | 外观层的任何异常都不该把页面搞白。 |

`inject` 现在只剩 `["slots", "locale", "theme"]`（都是 0.2.x 现存服务），`settings.section` slot 在 0.2.x 仍以 list 形式存在，注册参数 `{ id, order, label }` 未变。

## 用户气泡在 0.2.x 是**两套**实现（0.2.7 修）

DSH 0.2.x 用两个不同的组件画"用户气泡"，两者都是 `ui-primitives` 的 `UserMessageBubble`（实现为 `({className, ...rest}) => <div {...rest} className={cx(styles.bubble, className)} />`）：

| 场景 | 归属 | 可用的稳定钩子 | 祖先 |
|---|---|---|---|
| 普通用户消息 | `ui-chat` MessageItem | `[data-message-bubble]` | `.userRow > .userStack` |
| 回答 `ask_user_question` 卡片 | `ui-user-questions` QuestionReplyView | 外层行的 `[data-question-reply]` | `.row > .bubbleWidth` |

0.2.7 之前只覆盖了第一种 —— 在一场问了很多问题的会话里，屏幕上大多数气泡是第二种，于是"玻璃没生效""气泡字色不跟"看起来像 bug，其实规则一直在生效、只是没命中那些元素。

现在的选择器（墨水 / 材质 / 折射三层共用 `USER_BUBBLE_SEL`）：

```
[data-message-bubble],
[data-question-reply] [class*="_bubble"],
[class*="_userRow"] [class*="_bubble"],
[class*="_userStack"] [class*="_bubble"]
```

后两条是留给没有钩子的旧版本的兜底，并且限制在 `.userRow`/`.userStack` 下 —— 因为 tooltip 气泡（`_bubble_<另一个哈希>`）和目标命令回显（`ui-goal`）也用了 `_bubble` 类，不能被顺手改掉。

顺带修掉一个兜底块 bug：`@supports not (backdrop-filter)` 里逗号选择器原来只给第一个分支加了 `body:…` 前缀，第 2、3 个分支会变成全局规则（Safari/Firefox 上无差别加半透明底）。现在每个分支各自带前缀。


## 回退

从 profile `dependencies` 移除 → 重启 DSH。外观配置留在 `DSH_HOME/plugin-data/` 下，可重新挂载后继续用。
