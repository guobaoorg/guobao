# 国宝地图 · 全站体验提升计划（代码核心 · UI · 多端适配）v1.0

> 制定日期：2026-12-24
> 状态：待执行（按工作包 + 里程碑分轮推进）
> 代码基线：`main @ 907f5226`（与 `HANDOFF.md`、`PROJECT-SUMMARY.md` v3.0 对齐）
> 定位：网站体验专项计划（代码核心 / UI / 手机·平板·桌面三端体验），不替代现有总计划与内容标准
> 配套文档：`HANDOFF.md`、`PROJECT-SUMMARY.md`、`CONTENT-STANDARD.md`、`DEPLOYMENT.md`、`reports/lighthouse-baseline.md`
> 执行红线：沿用 `HANDOFF.md` §1 / §13——全静态 Astro、坐标加密不入库、图片只认免费商用、测试走 `test`、生产 `guobao.org` 未获确认不动、本地优先不写飞书、不每轮全量构建打包（仅里程碑执行）

---

## 0. 执行摘要

网站的功能与内容骨架已经完整：14,347 页全静态双语站、6,284 条内容、780 张合规图片、MapLibre 卫星地球、Leaflet 地图、Fuse 搜索、9 个域名在线。**下一阶段的重点不是再加功能，而是把“能用”提升到“好用”**：让手机、平板、桌面三类设备都能流畅打开、舒服阅读、顺手找到内容。

本计划围绕一条主线：**先修体验地基（设计系统 + 多端骨架），再砍性能短板（首页 / 地图 / 搜索 / 大页面），然后打磨阅读与检索细节，最后补齐无障碍、国际化与离线容错。**

当前诊断出的核心短板（均有代码/构建产物证据，见 §1）：

1. **单一一刀切断点 768px**：全站只有 13 处 `@media`，平板（769–1023px）与桌面共用一套布局，没有针对平板的双栏 / 侧栏适配；移动端底栏塞了 7 个入口、文字 10px；顶部按钮与地球控件热区普遍只有 28–36px（低于 44px 触控标准）。
2. **首页首屏太重**：`dist/index.html` 约 **1.50MB**（英文 1.73MB，全量点位 JSON 内联），`globe` 脚本 **1.07MB**，MapLibre worker **512KB**，且页面一加载就立即初始化地球。
3. **搜索索引 8.95MB 整包加载**：`public/search-index.json` 未分片、未按语言拆分，`/search/` 打开即拉全量并用 Fuse 全量建索引；输入框无显式标签、无键盘上下选择、无搜索历史。
4. **地图页是已知性能洼地**：Lighthouse 移动端 Performance **57**、TBT **1,380ms**、LCP 3.5s、Accessibility 92；初始化即解密两套坐标并一次性载入 6,384 个点位。
5. **大页面 HTML 臃肿**：`image-ledger` 页面 HTML 约 **1.77MB**，`gallery` 约 **465KB**，全部行内输出。
6. **全局样式泄漏**：BaseLayout 在所有 14,347 页全局引入 Leaflet + MarkerCluster CSS（仅 `/map/` 需要）；50 个 `.astro` 里有 **37 个** 使用 `<style is:global>`，页面里还重复定义 `.site-header`（与全站头部组件同名冲突）、`.breadcrumb` 等，样式层缺乏统一 token 与组件规范。
7. **无障碍与国际化细节**：暗色模式下标签色仍是浅色硬编码（对比度不足）、`prefers-reduced-motion` 只在 globe 里处理、语言切换会丢查询参数、404 页没有搜索框、图标全部依赖 emoji（跨平台不一致）、manifest 图标是内联 SVG emoji 无 PNG 兜底、无 Service Worker。
8. **工程护栏不足**：没有 typecheck / lint、没有多端 UI 回归脚本入库、没有性能预算门禁（bundle 尺寸、HTML 体积、Lighthouse 分数），改动质量靠人工自觉。

预计 5 个里程碑、约 6–8 轮完成；每轮只做局部验证，里程碑才全量构建 + `verify:all` + 推送 `test`。

---

## 1. 现状诊断（证据）

### 1.1 当前基线数据（2026-12-24 实测/盘点）

| 维度 | 现状 | 来源 |
|---|---|---|
| 页面 / 内容 | 14,347 页；published 6,284；trails 49；双语 Markdown 12,666 | `PROJECT-SUMMARY.md` |
| 图片 | 780 张，三站覆盖 95.6%；缺图 36 条 `pending-review` | `data/image-ledger.json` |
| 产物 · 首页 HTML | 中文 **~1,501KB** / 英文 **~1,727KB**（内联全量 `homeMapData`） | `dist/index.html`、`src/components/HomePage.astro` |
| 产物 · JS | `globe.*.js` **1,067KB**；`map.*.js` 189KB；`search.*.js` 30KB；`config.*.js` 8KB | `dist/_astro/` |
| 产物 · 其他 | `maplibre-gl-worker.js` 512KB；`globe.*.css` 70KB；`index.*.css` 27KB + 14KB | `dist/` |
| 搜索索引 | `public/search-index.json` **8.95MB**（gzip 约 896KB），客户端整包 fetch + Fuse 建索引 | `public/`、`src/islands/search.ts` |
| 大页面 HTML | `image-ledger` 中/英 ~1,771KB / 1,768KB；`gallery` 465KB / 430KB | `dist/**/index.html` |
| Lighthouse 移动端（12-16 基线） | 首页 96 / 93(en)；列表 100；搜索 95；文物详情 96；**地图页 57（TBT 1,380ms，A11y 92）** | `reports/lighthouse-baseline.md` |
| 响应式断点 | 全站 13 处 `@media`，主断点仅 `768px`（另有 420/600/640/760/900 局部） | `src/**` 检索 |
| 触控热区 | 顶部按钮高 28px、宽 32px；地球控件 36px（移动端 33px）；移动底栏标签 10px、7 项 | `SiteHeader.astro`、`HomePage.astro`、`MobileTabBar.astro` |
| 样式作用域 | 37 / 50 个 `.astro` 使用 `<style is:global>`；`building/index.astro` 等页面定义了全局 `.site-header` | `src/**` 检索 |
| 全局依赖 | `BaseLayout.astro` 每页 import Leaflet CSS + MarkerCluster CSS | `src/layouts/BaseLayout.astro` |
| 图标/品牌资产 | 全部 emoji 图标；favicon / manifest 图标为 data-URI emoji SVG；无 PNG 图标、无 apple-touch-icon | `BaseLayout.astro`、`public/manifest.json` |
| 无障碍/动效 | `prefers-reduced-motion` 仅 `globe.ts` 处理；`html { scroll-behavior: smooth }` 无降级；暗色标签色硬编码 | `global.css`、`relics/[...id].astro` 等 |
| 工程护栏 | 无 `astro check`、无 lint、无 UI 回归脚本入库、无性能预算脚本 | `package.json` |

> 说明：12-16 的 Lighthouse 基线是在首页还是旧 Three.js 地球时的数据（12-18 才切换 MapLibre）；首页的真实性能基线需在 M0 重新采集。

### 1.2 问题清单（按优先级）

#### P0 · 直接影响三端可用性与性能

| ID | 问题 | 证据 | 影响 |
|---|---|---|---|
| UX-01 | 首页 HTML 内联 ~1.5MB 点位 JSON，且首屏立即初始化 1.07MB 的 MapLibre 地球 | `HomePage.astro` `homeMapJson`；`dist/index.html` 1.5MB | 移动网络首屏慢、解析阻塞；低端机发热/卡顿 |
| UX-02 | 搜索索引 8.95MB 整包加载，Fuse 在主线程全量建索引 | `search.ts` 全量 `index.items.filter` + `new Fuse` | 手机打开搜索页卡顿、耗流量 |
| UX-03 | `/map/` 移动端 Performance 57、TBT 1,380ms、A11y 92；初始化即全量解密 + 载入 6,384 点位 | `map.ts` `initMapIsland`、`reports/lighthouse-baseline.md` | 移动端地图页明显卡顿，触控/对比度不达标 |
| UX-04 | 仅 768px 单断点：平板无专属布局；移动底栏 7 项拥挤；顶部/地球按钮热区 < 44px | `global.css`、`SiteHeader.astro`、`MobileTabBar.astro`、`HomePage.astro` | 平板体验“放大版桌面/缩小版桌面”；误触 |
| UX-05 | `image-ledger` 1.77MB、`gallery` 465KB 行内 HTML | `dist/image-ledger/index.html`、`dist/gallery/index.html` | 手机打开慢，滚动卡 |

#### P1 · 体验质量与一致性

| ID | 问题 | 证据 | 影响 |
|---|---|---|---|
| UX-06 | 37 个页面使用 `is:global`；页面自定义 `.site-header` 与组件同名；样式无 tokens 分区、无组件层 | `building/index.astro` 等 | 样式互相污染，改一处坏一片，难维护 |
| UX-07 | 全站页面（含 14,347 页）都加载 Leaflet + MarkerCluster CSS | `BaseLayout.astro` 顶部 import | 每页多余 CSS，首屏阻塞 |
| UX-08 | 全部使用 emoji 做图标；favicon/manifest 为 emoji SVG，无 PNG/apple-touch-icon | `SiteHeader.astro`、`MobileTabBar.astro`、`manifest.json` | 不同系统渲染不一致、品牌感弱、PWA 安装图标缺失 |
| UX-09 | 暗色模式下 `.meta-tag.*` 等硬编码浅底深字 | `relics/[...id].astro` 等 | 对比度不足，A11y 扣分 |
| UX-10 | 搜索无显式 `<label>` / aria-label、无键盘上下选、无高亮匹配片段、无历史/热门词、无空结果建议 | `search.ts` | 键盘/读屏用户可用性差，手机端转化低 |
| UX-11 | 语言切换丢弃 query/hash；英文 404 依赖根 404 内联脚本跳转 | `SiteHeader.astro` langHref 计算 | 分享链接、搜索结果回跳丢失 |
| UX-12 | 列表/聚合页无筛选排序、无“加载更多”，全部条目一次性 SSR | `building/index.astro`、`province`、`city`、`tag`、`gallery` | 大省列表页过长、手机滚动疲劳 |
| UX-13 | 详情页无目录（TOC）、无字号调节、无图片灯箱、无“在地图中查看”深链、无上一篇/下一篇 | `relics/[...id].astro`、`building/[...id].astro` | 长文阅读与探索链路断裂 |
| UX-14 | `prefers-reduced-motion` 仅地球处理；全局 `scroll-behavior: smooth` 与过渡未降级 | `global.css`、`globe.ts` | 前庭敏感用户不友好 |
| UX-15 | 404 页无搜索框；首页沉浸模式隐藏底栏后无替代入口 | `404.astro`、`HomePage.astro` | 迷路用户找不到出口 |

#### P2 · 工程护栏与长尾

| ID | 问题 | 证据 | 影响 |
|---|---|---|---|
| UX-16 | 无 `astro check` / typecheck / lint；无多端 UI 回归脚本入库；无性能预算门禁 | `package.json` | 回归不可见，质量靠记性 |
| UX-17 | `manifest.json` 文案仍写“5000+ 处”；无 Service Worker / 离线页；无 apple-touch-icon | `public/manifest.json` | 可安装性弱，断网即白屏 |
| UX-18 | 英文页可能存在中文残留/格式不统一（年份、朝代、单位） | 需脚本扫描 | 英文体验打折 |
| UX-19 | `DEPLOYMENT.md` 等历史文档数字口径过期 | `HANDOFF.md` §11 | 交接易误读 |

---

## 2. 目标与量化验收指标

### 2.1 三类设备的体验目标

| 设备 | 典型视口 | 目标体验 |
|---|---|---|
| 手机 | 360–430px 宽（iPhone SE 375×667、Android 360×800、iPhone 15 393×852） | 单手可达：底部 4–5 个主入口；所有可点元素热区 ≥ 44×44px；首页首屏 3 秒内可交互；地图/搜索/详情不卡顿；横屏不塌 |
| 平板 | 744–1024px 宽（iPad 768×1024、iPad Air 820×1180、Android 平板 800×1280） | 专属双栏/侧栏布局：详情页左文右卡、列表页多列、地图页侧栏+地图；触控与键鼠都可操作；横竖屏切换不丢状态 |
| 桌面 | ≥1024px（1366×768、1440×900、1920×1080、2560×1440） | 宽屏内容不散：最大阅读宽度 720–820px；工具条常驻；搜索 ⌘K/斜杠快捷键；hover/focus 状态完整；超宽屏留白合理 |

### 2.2 性能与质量预算（硬指标）

| 指标 | 首页 | 列表/详情/聚合 | `/map/` `/search/`（重交互） |
|---|---|---|---|
| Lighthouse Performance（移动端模拟） | ≥ 90（中/英） | ≥ 90 | ≥ 80（当前地图 57） |
| Lighthouse Accessibility | ≥ 98 | ≥ 98 | ≥ 95（当前地图 92） |
| Best Practices / SEO | 100 / 100 | 100 / 100 | 100 / 100 |
| LCP | ≤ 2.5s | ≤ 2.0s | ≤ 3.0s |
| INP（替换 TBT 观察） | ≤ 200ms | ≤ 200ms | ≤ 300ms |
| CLS | ≤ 0.05 | ≤ 0.05 | ≤ 0.05 |
| HTML 体积（单页） | ≤ 250KB（当前 1.5MB） | ≤ 150KB | ≤ 100KB（地图数据外置） |
| 首屏 JS（gzip） | ≤ 350KB，且可延迟 | ≤ 60KB | map / search 按需加载，单 chunk ≤ 250KB(gzip) |
| 搜索首包 | — | — | ≤ 600KB(gzip)/分片，按需追加 |

> 预算写进 `scripts/verify-ui-budget.mjs`（WP-09 新建），CI 只做告警不阻断，里程碑验收硬性比对。

### 2.3 端到端体验验收（每端必过）

1. 手机 375×667 与 390×844：首页 → 切主题 → 点光点 → 详情 → 返回；全程无水平滚动条、无 100vh 遮挡、无点击无响应。
2. 手机断网/弱网（Lighthouse Slow 4G）：首页 5 秒内出可交互画面（地球或降级海报+入口），不白屏。
3. 平板 768×1024：详情页双栏显示；列表页 3–4 列；导航为完整顶栏，无汉堡按钮。
4. 桌面 1440×900：键盘 Tab 可走通全部交互；`/` 或 `⌘K` 唤起搜索；地图页可用键盘平移缩放。
5. 暗色模式 + `prefers-reduced-motion: reduce`：全站无对比度不足（axe 0 serious），无自动动画。
6. 读屏（VoiceOver / NVDA 抽检）：首页地球有可读的替代入口；地图/搜索/筛选项有明确名称与状态。

---

## 3. 多端适配与设计系统规范

### 3.1 断点体系（替代单一 768px）

| 名称 | 范围 | 布局策略 | 导航 |
|---|---|---|---|
| `xs` 手机 | ≤ 639px | 单列；容器左右 16px；底栏 4–5 项；浮层用底部抽屉 | Logo + 主题切换 + 汉堡（次要入口） + 底栏主入口 |
| `md` 平板 | 640–1023px | 2 列网格；详情页双栏（主文 1fr + 侧栏 280–320px）；卡片 2–3 列；地图侧栏 | 顶栏完整导航（不显示底栏、不显示汉堡） |
| `lg` 桌面 | 1024–1439px | 容器 1200px；详情双栏；列表 3–4 列 | 顶栏完整导航 + 桌面搜索入口 |
| `xl` 宽屏 | ≥ 1440px | 容器 1400px；详情主文限宽 780px 居中 + 侧栏；首页浮层不贴边 | 同上 + 快捷键提示 |

- CSS 优先用 `@media (min-width: …)` 移动优先；现有样式重构时统一并入 `global.css` 的新媒体查询区，页面局部媒体查询**只允许**写在对应组件的 scoped style 中。
- 同时使用 `@media (hover: hover)` 区分悬停增强（桌面）与触控（移动/平板），触控端不允许任何“只能 hover 才能用”的交互。

### 3.2 布局与网格

- 容器：`--container-pad: 16px (xs) / 24px (md) / 32px (lg+)`；`max-width: 1400px`。
- 内容阅读宽：正文 68–76 字符（中文约 36–42 字/行）；详情主栏 ≤ 820px。
- 间距采用 4px 基准刻度：`--space-1: 4px … --space-12: 48px`；布局用 gap 不用 margin hack。
- 安全区：`padding-bottom: env(safe-area-inset-bottom)` 进底栏与固定浮层；横向 `padding-left/right: env(safe-area-inset-left/right)` 进容器。
- 视口：统一 `100dvh`（已用）；不用 `vh` 与 JS 测量兜底；软键盘弹出时搜索页输入框保持贴顶 + 结果区滚动。

### 3.3 触控与手势规范

| 项 | 规范 |
|---|---|
| 最小热区 | 44×44px（视觉可以小，用透明 padding 或伪元素扩热区）；相邻热区间距 ≥ 8px |
| 顶栏 | 高度 40px → 56px（xs）/ 60px（md+），所有按钮 ≥ 44px 方形 |
| 移动底栏 | 最多 5 项：首页 / 地图 / 探索（建筑·文物·自然·技艺 汇总页）/ 搜索 / 更多（主题·语言·关于）。当前 7 项拆掉；标签字号 ≥ 11px |
| 底部抽屉 | 地图点位详情、首页探索入口、筛选面板统一用 bottom sheet：圆角 20px、拖拽柄、可下滑关闭、`aria-modal`、焦点圈闭、Esc 关闭 |
| 图片 | 点击进入灯箱（缩放、左右滑、关闭热区 ≥ 44px、焦点还原） |
| 手势 | 地图/地球双指缩放与单指拖动保留；页面滚动不与地图手势冲突（地图容器内才拦截） |
| 触控反馈 | `:active` 状态、`-webkit-tap-highlight-color` 统一；按钮按压缩放 ≤ 0.98 且尊重 reduced-motion |

### 3.4 视觉令牌（tokens）重构

新建 `src/styles/tokens.css`，把现有 `global.css` 的 `:root` / `[data-theme="dark"]` 扩成完整系统：

```css
/* 颜色：语义化，不直接写 hex */
--color-bg / --color-surface / --color-surface-raised / --color-border
--color-text / --color-text-secondary / --color-text-muted
--color-accent / --color-accent-hover / --color-accent-soft / --color-on-accent
--color-success / --color-warning / --color-danger / --color-info
--color-tag-era-bg / --color-tag-era-fg / …（dark 模式同步覆盖）

/* 字号：1.2 比例，支持系统字号放大 */
--text-xs: 0.75rem; --text-sm: 0.875rem; --text-base: 1rem;
--text-lg: 1.125rem; --text-xl: 1.375rem; --text-2xl: 1.75rem; --text-3xl: 2.25rem

/* 间距 / 圆角 / 阴影 / 层级 / 动效 */
--space-*; --radius-xs…full; --shadow-sm…lg; --z-header / --z-drawer / --z-toast / --z-modal;
--ease-standard; --dur-fast: 150ms; --dur-base: 220ms;
```

- 正文基准从 14px 调到 **16px**（移动端），`xs` 手机不小于 15px；行高 1.7–1.8；`text-wrap: pretty`（长标题 balance）。
- 暗色模式：所有标签/徽章/提示色使用 token 成对定义，对比度 ≥ 4.5:1（正文）/ 3:1（大文本与图形）；颜色不能只靠色相区分状态（加图标/文字）。
- 字体栈保留系统字体（性能优先）；中文标题可保留 `Songti SC` 衬线做点缀，但声明统一 fallback，并加 `font-display` 无关（无网络字体）。
- 打印样式：详情页 `@media print` 隐藏导航/底栏/浮层，保留正文与署名。

### 3.5 组件与图标规范

- 新建 `src/styles/components.css`：`.btn`（primary/ghost/soft，3 尺寸）、`.chip`、`.card`、`.badge`、`.input`、`.sheet`、`.dialog`、`.tabs`、`.tooltip`、`.skeleton`、`.toast` 统一在组件层定义；页面只组合，不再重复造轮子。
- 图标：自建一套 **SVG Sprite**（`public/icons/sprite.svg` 或 inline `<symbol>` 集，约 30 个：home/map/building/relic/nature/craft/search/menu/close/theme/lang/zoom/reset/rotate/chevron/share/map-pin/clock/filter/expand/…），用 `<svg><use href="#i-…"></use></svg>` 引用；替换导航、底栏、分类、按钮里的 emoji；内容里的表情（如类别 icon 配置）逐步替换或降级为文字。
- 品牌资产：设计 1 套真正的 Logo SVG（龙纹/地图意象，替换 🐲）+ `favicon.ico`、`icon-192.png`、`icon-512.png`、`apple-touch-icon.png`、`og:image` 复核；更新 `manifest.json` 文案（去掉“5000+ 处”，改 5,469 处/或动态描述，并补齐 shortcuts 图标 PNG）。
- 组件库以 Astro 组件存在（`SiteHeader`、`MobileTabBar`、`BottomSheet`、`Lightbox`、`Toc`、`FilterChips`、`ShareButton` 等），不引入 Vue/React。

### 3.6 动效与降级

- 全局 `@media (prefers-reduced-motion: reduce)`：关闭 `scroll-behavior: smooth`、所有 transition/animation 时长归零或仅保留 opacity 变化；`globe.ts` 已有逻辑统一纳入。
- `@media (prefers-contrast: more)` 加粗边框与文本；`@media (forced-colors: active)` 保留系统色。
- 弱设备降级：`navigator.connection?.saveData`、`hardwareConcurrency <= 4`、`deviceMemory <= 4` 或 WebGL 不可用时，首页直接展示静态海报 + “进入地图/浏览内容”入口（不加载 MapLibre，不自动旋转）；`/map/` 同理降级为列表入口或加载低配节点渲染。

---

## 4. 工作包（Work Packages）

> 每个 WP 独立可验收、可单独派发。改动前先读对应文件，改动后按“验收标准”逐项勾。涉及构建的验证只在里程碑统一执行（见 §6.4）。

### WP-01 · 设计系统与全局样式治理（P0）

**问题**：`global.css` 9414 字节里混着：设计令牌 + 重置 + 通用类 + 地图组件全局样式；37 个页面 `is:global`；页面里 `.site-header` 与全站头部同名冲突；暗色标签硬编码。

**改造内容**：
1. 拆分为 `src/styles/tokens.css`、`base.css`（reset/排版/无障碍）、`components.css`、`map.css`（仅供地图页按需 import）。
2. `global.css` 仅做聚合入口；所有 `is:global` 页面样式逐一审查：能 scoped 的改 scoped；公共命名加前缀（如 `.page-head` 替代 `.site-header`）；删除重复的 `.breadcrumb`、`.meta-tag` 定义，统一收进组件层。
3. 补全 tokens（§3.4）；暗色模式全部走 token；正文 16px。
4. 新增 `reduced-motion`、`focus-visible` 统一规则、`:target` 高亮、`::selection`。
5. `BaseLayout.astro` 移除顶层 Leaflet CSS import，改为只在 `map.astro` / `en/map.astro` 引入（验证首页 `#mapIsland` 不再需要 —— 首页 MapLibre 不依赖 Leaflet CSS）。

**涉及文件**：`src/styles/*`、`src/layouts/BaseLayout.astro`、`src/layouts/PageLayout.astro`、所有含 `is:global` 的页面（分批）。

**验收标准**：
- [ ] 全站 grep 不再出现页面级 `.site-header` 定义；`is:global` 数量 ≤ 10 且均为跨组件公共类。
- [ ] 暗色模式 axe 对比度 0 violation；正文基准 16px。
- [ ] 非地图页 HTML 不再包含 leaflet CSS。
- [ ] 首页 / 列表 / 详情 / 搜索 / 地图 五类页面截图无布局回归（375 / 390 / 768 / 1024 / 1440）。

### WP-02 · 导航与全站骨架三端适配（P0）

**问题**：顶栏仅 40px，按钮 28px；≤768 用汉堡 + 7 项底栏；769–1023 平板沿用桌面导航，无平板布局；底栏标签 10px；语言切换丢参数。

**改造内容**：
1. `SiteHeader.astro`：高度 56/60px；Logo 换 SVG；桌面导航 6 项（首页/地图/建筑/文物/自然/技艺 + 搜索入口按钮）；触控热区 ≥ 44px；移动端（≤639）只保留 Logo + 主题 + 汉堡（全站菜单抽屉：主导航 + 主题/语言/关于 + 主题路线/策展入口）；平板/桌面显示完整导航（不出现汉堡）。
2. `MobileTabBar.astro`：改为 ≤639 显示，5 项（首页 / 地图 / 探索 / 搜索 / 更多）；激活态加粗+色块；标签 ≥ 11px；点击区域 ≥ 44px；“探索”指向新汇总入口（或 `/building/` 及各分站聚合页，详见 WP-06）。
3. 新增 `BottomSheet.astro` 通用底部抽屉组件（导航菜单、筛选项、地图点位详情复用）；支持拖拽关闭、焦点圈闭、Esc、遮罩点击关闭、`aria-modal`、`role="dialog"`、关闭后焦点还原。
4. `SiteHeader` 语言切换保留 pathname + search + hash；英文页面 `lang`、面包屑、导航文案核对。
5. `PageLayout`：加入 `<main>` 顶距与底栏安全区；页面级 `main` padding 移动端统一；`skip-link` 保留。
6. 404 页：增加搜索框（可直接跳 `/search/?q=`）+ 首页/地图/四大分站入口；英文 404 改为独立页面内容（不靠 JS 重定向），根 404 保留跳转兜底。

**涉及文件**：`SiteHeader.astro`、`MobileTabBar.astro`、`PageLayout.astro`、`BaseLayout.astro`、`404.astro`、`en/404.astro`、`global.css`、`i18n.ts`。

**验收标准**：
- [ ] 375px：顶栏 56px，所有按钮 ≥ 44px 热区，底栏 5 项标签不截断；汉堡/抽屉可键盘与触控操作。
- [ ] 768px / 820px：完整顶栏、无汉堡、无底栏。
- [ ] 语言切换在带 `?q=` 的搜索结果页可保留参数。
- [ ] 抽屉打开时 Tab 焦点不逃逸、Esc 关闭、关闭后焦点回到触发按钮。

### WP-03 · 首页卫星地球：性能瘦身与移动端体验（P0）

**问题**：首页 HTML 1.5MB（内联全量点位 JSON）；`globe.js` 1.07MB 立即加载；首屏没有内容入口（只有地球）；弱机/弱网无降级；移动端控件 33px；hover tooltip 在触屏无意义；探索深度依赖点击光点。

**改造内容**：
1. **数据外置**：把 `homeMapData` 移到构建生成的静态 JSON（如 `/data/home-zh.json` / `/data/home-en.json`，prebuild 或 Astro endpoint 生成，构建后 HTML ≤ 250KB），前端 `fetch` + 空闲时加载；地球先用轻量首帧背景（现有纹理海报），数据到位后再绘制点位。
2. **加载策略**：`<script>` 改为 `requestIdleCallback` / 首屏可见后动态 `import('../islands/globe')`；对 `saveData`、低内存设备、`prefers-reduced-motion` 或 WebGL 不可用直接走静态海报 + 入口卡片（不下载 MapLibre）；首屏 LCP 优先显示海报与标题。
3. **首屏探索入口**：除光点外增加明确的 UI 路径——底栏/浮层提供“探索国保建筑 / 国宝文物 / 国宝自然 / 国宝技艺 / 主题路线”按钮（移动端放底部抽屉或主题切换后的“查看列表”按钮；桌面端可放在左侧/底部）；让不会拖动地球的用户也能一步进入内容。
4. **移动端控件**：`globe-controls` 按钮 ≥ 44px；主题切换改横向可滚动胶囊（保留当前 4 项，字号 ≥ 13px）；年代轨道节点高度 ≥ 36px 可点；popover 在 xs 改为底部 sheet 样式（见 WP-02），含关闭热区、链接按钮高度 44px。
5. **交互细节**：`touch-action` 只在地图容器生效；触屏不显示 hover tooltip（用 `matchMedia('(hover: hover)')` 判断）；点击空白处收起 popover；双击/双指缩放保留；自动旋转在用户交互/页面不可见/移动端省电模式停止。
6. **a11y**：地球画布提供可读的隐藏列表入口（前 N 条 + “查看全部”），`role="application"` 配说明；`aria-live` 仅在筛选结果变化时播报条数。
7. **WebGL 降级面板**：沿用 `#globeFallback`，补齐移动端排版与直接搜索入口。

**涉及文件**：`src/components/HomePage.astro`、`src/islands/globe.ts`、`src/pages/data/*`（新增 home json endpoint）、`scripts/prebuild-geo.mjs`（如需生成）、`src/styles/*`。

**验收标准**：
- [ ] `dist/index.html` ≤ 250KB（中/英）；首页 Lighthouse 移动端 Perf ≥ 90（中/英）、A11y ≥ 98。
- [ ] 375×667 移动端：主题可切、光点可点、popover 不遮挡操作、所有控件 ≥ 44px。
- [ ] `Save-Data` 模拟或 WebGL 禁用：不下载 globe chunk，展示海报 + 入口，无 console error。
- [ ] 地球连续缩放 2.45 → 20 仍无跳变（回归检查，别破坏 12-18 修复）。

### WP-04 · `/map/` 地图页性能与移动端重构（P0）

**问题**：Lighthouse 移动端 57 / TBT 1,380ms / LCP 3.5s / A11y 92；初始化即解密两套坐标并一次性对 4 个主题各 `loadThemePoints`（6,384 点位）；筛选条在手机上占满多行；点位详情用 Leaflet 默认 popup；簇标记触控 44px 已改但其余控件仍小；无点位深链。

**改造内容**：
1. **逐步加载**：首屏只解密当前主题需要的坐标文件（sites → `coordinates.enc.json`；relics/nature/craft → `site-coordinates.enc.json`），另一份延迟到用户切换主题时再解密；默认主题由 `all` 改为最常用的 `sites` 或按 URL 决定，避免一次建全部 marker。
2. **按需渲染**：每个主题首次激活才 `loadThemePoints`；使用 `L.canvas()` 或 canvas 渲染器承载单点（可选）；cluster 配置 `chunkedLoading: true`、`removeOutsideVisibleBounds: true`、`maxClusterRadius` 按缩放自适应；`preferCanvas: true`。
3. **筛选 UI 重构**：手机端把“主题 / 年代 / 类别图例 / 统计”收进顶部一条可横向滚动的筛选条 + “筛选”按钮打开底部抽屉；桌面/平板保持平铺。统计栏融入筛选条，不单独占一行。
4. **移动端点位详情**：点击点位/簇 → 底部抽屉（BottomSheet）展示名称、年代、类别、摘要、图片缩略图（如有）、“查看详情”按钮；替代 Leaflet popup 的窄气泡。
5. **深链**：支持 `/map/?theme=relics&id=xxx` 打开并定位到点位（详情页“在地图中查看”使用，见 WP-07）；URL 同步当前主题/年代筛选（`history.replaceState`）。
6. **a11y**：所有筛选按钮 `aria-pressed`、分组 `role="group"` + `aria-label`；地图区域保留方向键平移/加减缩放说明；簇与单点热区 ≥ 44px；暗色模式下筛选/统计文字对比度 ≥ 4.5:1；缩放控件 44px 并重新定位到底部安全区上方。
7. **降级**：地图数据加载失败/超时显示可重试卡片 + 列表入口；`saveData` 时提示“地图数据较大，是否继续加载？”，默认先展示按主题的列表摘要。
8. **性能测量**：M2 里程碑重跑 `/map/` 移动端 Lighthouse，目标 Perf ≥ 80、A11y ≥ 95。

**涉及文件**：`src/islands/map.ts`、`src/pages/map.astro`、`src/pages/en/map.astro`、`src/styles/map.css`、`src/components/BottomSheet.astro`。

**验收标准**：
- [ ] 移动端 Lighthouse：Perf ≥ 80、A11y ≥ 95、TBT 降低 ≥ 50%。
- [ ] 初次打开只解密/构建一个主题；切换主题按需加载，切换 ≤ 1s 可见变化。
- [ ] 375px：筛选条单行可横滑不撑破页面；点位抽屉可拖拽关闭；键盘可操作筛选与缩放。
- [ ] `/map/?theme=craft&id=<id>` 能定位并打开对应点位。

### WP-05 · 搜索体验与索引架构（P0）

**问题**：8.95MB 索引整包加载；Fuse 主线程建索引；无 label/aria、无键盘选择、无匹配高亮、无历史/热门、无排序分组、最多 50 条无分页、URL 不同步；`innerHTML` 拼接字符串。

**改造内容**：
1. **索引拆分**：`scripts/build-search-index.mjs` 输出按语言 + 站点分片：`search-index/{lang}/{sites|relics|nature|craft}.json`（每片 ≤ 1.5MB raw / ≤ 400KB gzip），加一个轻量 `meta.json`（总数、分片列表）。搜索页按当前语言先载入 meta + 默认片，或全部按需并行（在 Worker 中）；保留 `public/search-index.json` 兼容旧链接 1–2 个版本或直接 301/重定向。
2. **Web Worker**：把 Fuse 建索引与查询放到 `search.worker.ts`（Vite `new Worker(new URL(...), { type: 'module' })`），主线程只做渲染；索引加载显示 skeleton 与进度。
3. **输入与结果 UX**：显式 `<label>` / `aria-label`；输入防抖 150ms；`⌘K` / `Ctrl+K` / `/` 聚焦（全站可用，桌面浮层；移动端点击顶栏搜索进入 `/search/`）；输入框加清除按钮；结果高亮匹配片段（安全转义，不用裸 innerHTML）；按站点分组标签（建筑/文物/自然/技艺/路线）；结果可“加载更多”；空结果给建议词与热门搜索；最近搜索存 `localStorage`（最多 8 条，可清除）；支持 `?q=&site=` 预填与 `history.replaceState` 同步。
4. **键盘**：上下键在结果间移动、Enter 进入、Esc 清空/关闭；焦点回到输入框；`role="combobox"` + `aria-activedescendant` 或结果列表 `role="listbox"`。
5. **首屏**：未输入时展示“热门搜索 / 按主题浏览 / 最近搜索”，不再空等索引；索引加载中即可输入，加载完补跑查询。
6. **A11y**：结果条数用 `aria-live="polite"` 播报；高亮仅视觉与 `<mark>`；对比度达标。

**涉及文件**：`src/islands/search.ts`（拆 `search.worker.ts`）、`src/pages/search.astro`、`src/pages/en/search.astro`、`scripts/build-search-index.mjs`、`scripts/prebuild-geo.mjs`、`scripts/verify-routes.mjs`（索引入口校验）。

**验收标准**：
- [ ] 首屏传输（gzip）≤ 600KB；移动端打开搜索页 1 秒内可输入；构建输出索引总大小不增加（可分片）。
- [ ] 键盘全流程可用（Tab/↑↓/Enter/Esc）；读屏可感知结果数。
- [ ] `?q=长城` 直达结果；刷新保留；语言切换保留参数（WP-02）。
- [ ] 无 XSS 注入（对 `<`、`>`、`"` 做转义）；无 console error。

### WP-06 · 列表页 / 聚合页 / 画廊 / 图片台账：体量与筛选（P1）

**问题**：`/image-ledger/` HTML 1.77MB、`/gallery/` 465KB；省份/城市/标签/年代/类别页一次性 SSR 全部条目；列表页无筛选排序/加载更多；卡片网格在手机/平板列数生硬。

**改造内容**：
1. **图片台账页**：把 `ImageLedger.astro` 的数据改为构建产出独立 JSON（`/data/image-ledger.json` 已存在）→ 页面首屏只渲染统计与筛选控件，表格数据客户端按页取（每页 50 条，`加载更多`/分页 + 筛选 + 搜索）；或至少服务端只渲染前 50 条 + JSON 懒加载。目标 HTML ≤ 150KB。
2. **画廊**：当前 36 项渐进加载已做，进一步把大图 HTML 缩到 ≤ 150KB（图片 `loading="lazy"`、`decoding="async"`、宽高属性防 CLS）；手机 1–2 列、平板 3 列、桌面 4–5 列；瀑布流用 CSS columns/grid 而非固定高度。
3. **聚合页（省/市/标签/年代/类别）**：加排序（年代/名称/批次）与快速筛选条（覆盖 `?era=&cat=` 或客户端过滤）；条目 > 60 时默认展示前 60 + “加载更多”（客户端 DOM 追加，数据同页内嵌或 JSON）；面包屑/返回顶部按钮固定在手机右下（≥ 44px）。
4. **首页之外的“探索”汇总入口**：新建 `/explore/`（中英）作为底栏“探索”落点：四主题卡片 + 主题路线 + 策展专题 + 年代/类别/省份快捷入口，移动端优先排版。
5. **列表/卡片统一**：用 `components.css` 的 `.card`/`.chip`；卡片封面图统一 3:2 比例、懒加载、`aspect-ratio` 防抖动；无图条目用主题色占位块（不为建筑编造图片）。

**涉及文件**：`src/components/ImageLedger.astro`、`src/pages/image-ledger.astro`、`src/pages/en/image-ledger.astro`、`src/pages/gallery.astro`、`src/pages/en/gallery.astro`、`src/pages/province/[...id].astro`、`src/pages/city/[...path].astro`、`src/pages/tag/[...name].astro`、`src/pages/eras.astro`、`src/pages/categories.astro`、对应 `en/` 页、新建 `src/pages/explore.astro` / `en/explore.astro`。

**验收标准**：
- [ ] `dist/image-ledger/index.html` ≤ 150KB；`dist/gallery/index.html` ≤ 150KB。
- [ ] 手机列表 1–2 列、平板 3 列、桌面 ≥ 4 列；卡片无 CLS（有宽高或 aspect-ratio）。
- [ ] 省份/年代/类别页可筛选 + 可加载更多，且 SEO 首屏仍含前 60 条静态 HTML（JS 关闭可用）。
- [ ] `/explore/` 与 `/en/explore/` 路由纳入 verify-routes 且 200。

### WP-07 · 详情页阅读体验（P1）

**问题**：长文无目录、无字号调节、无图集灯箱、无“在地图中查看”、无上一篇/下一篇；事实卡与正文在移动端顺序不理想；图片无点击放大。

**改造内容**：
1. **桌面/平板双栏**：≥1024px 主文（≤ 820px）+ 右侧 sticky 栏（事实卡 FactCard + 页面目录 TOC + “在地图中查看”按钮）；640–1023px 平板：主文 + 收起的侧栏（TOC 折叠为顶部条）；≤639px 单列：标题 → 图集 → 事实卡（可折叠）→ 正文 → 相关条目。
2. **TOC 自动生成**：根据 `sections`（简介/历史/本体/价值 或 路线段落）生成锚点目录，滚动高亮当前节（IntersectionObserver）；支持 `#hash` 定位。
3. **字号调节**：文章工具栏加 A-/A+（三档 16/18/20px），存 `localStorage`；`prefers-reduced-motion` 无过渡。
4. **图集灯箱**：`ItemGallery` 点击放大（`<dialog>` 或自制 modal：左右切换、缩放、Esc/点遮罩关闭、焦点圈闭、图片 `alt` 与署名显示）；图片加载中 skeleton。
5. **操作栏**：分享/复制链接（`navigator.share` 支持时原生分享，否则复制 URL + 轻提示 toast）；`在地图中查看` → `/map/?theme=<site>&id=<id>`（WP-04 深链）；同省/同类别/同年代的相关条目已有 RelatedItems 保留。
6. **上一篇/下一篇**：按当前列表顺序（或 id 排序）给相邻条目导航，减少返回列表成本。
7. **移动端细节**：图片 `srcset` 已有，补 `sizes` 与 `aspect-ratio`；长表格横向滚动容器；引用/来源区格式统一；页尾“返回顶部”按钮（≥ 44px）。
8. **英文详情页**同步（`en/relics`、`en/nature`、`en/craft`、`en/building`、`en/trail`），检查 `sections` 标题与事实卡字段无中文残留。

**涉及文件**：`src/pages/relics/[...id].astro`、`nature/[...id].astro`、`craft/[...id].astro`、`building/[...id].astro`、`trail/[...id].astro` 及 `en/` 对应页；`src/components/FactCard.astro`、`RelatedItems.astro`、`ItemGallery.astro`；新建 `src/components/Toc.astro`、`Lightbox.astro`、`ShareBar.astro`、`ReadingTools.astro`。

**验收标准**：
- [ ] 1440px 详情页双栏 + sticky TOC；768px 平板双栏/折叠侧栏；375px 单列顺序正确。
- [ ] 灯箱键盘可用（←/→/Esc）、焦点还原、移动端可滑动；无 CLS。
- [ ] 字号调节生效并持久化；`/map/?theme=…&id=…` 深链可打开。
- [ ] 中英详情页结构一致、无中文残留（脚本扫描）。

### WP-08 · 无障碍（WCAG 2.2 AA）(P1)

**问题**：地图页 A11y 92；暗色标签对比度；热区不足；hover 依赖；焦点管理缺失；reduced-motion 未全局；表单无 label。

**改造内容**：
1. **对比度**：全站颜色 token 过 4.5:1 / 3:1；axe 扫描所有页面模板类型（首页、列表、详情、搜索、地图、台账、404、策展、路线）；暗色模式单独扫。
2. **键盘**：Tab 顺序检查（skip-link → header → 主内容 → footer）；抽屉/灯箱/浮层焦点圈闭；地图支持方向键与 +/-，焦点可见；搜索 combobox 完整键盘支持（WP-05）。
3. **触控目标（2.5.8）**：全站 ≥ 24×24 最低、关键 ≥ 44×44；列表项、标签、分页、关闭按钮逐一核对。
4. **语义与 ARIA**：每页唯一 `<h1>`；heading 层级不跳级；`<nav aria-label>` 区分主导航/面包屑/底栏/分页；图标按钮都有 `aria-label`；装饰性图标 `aria-hidden`；`aria-current="page"` 落在导航与面包屑；状态变化用 `aria-live` 适度播报。
5. **表单与错误**：搜索输入、筛选、台账筛选都有 `<label>`；错误/空状态有文字说明（不只靠颜色）。
6. **动效**：全局 `prefers-reduced-motion`；自动轮播/旋转可暂停（地球已有，补其他）。
7. **读屏文案**：`sr-only` 辅助说明（地图数据、图片署名、外部链接 `↗` 替代“将在新窗口打开”）；语言属性 `lang` 正确标注（英文页 `<html lang="en">`，页面内中文片段 `lang="zh-CN"`）。
8. **工具**：`scripts/verify-a11y.mjs`（基于 axe-core + puppeteer，抽检 12 类模板 × 中英 × 亮暗）入库或放 `.deploy` 说明。

**验收标准**：
- [ ] axe 自动扫描 0 serious / 0 critical；Lighthouse A11y 全页 ≥ 98（地图 ≥ 95）。
- [ ] 仅键盘可完成：首页切主题 → 点光点 → 看详情；搜索；地图筛选；灯箱。
- [ ] 200% 缩放 / 320px 宽不出现横向滚动（1.4.10 reflow）。

### WP-09 · 性能与代码核心工程（P1）

**问题**：Leaflet CSS 全站引入；首页/搜索/地图首屏过重；无 budget 门禁；无 typecheck；无 UI 回归脚本；build 耗时 5–10 分钟但缺增量验证；`@msgpack/msgpack` 等疑似未用依赖。

**改造内容**：
1. **依赖与引用治理**：核实并移除未用依赖（`@msgpack/msgpack` 若未用）；`BaseLayout` 不再 import Leaflet；CSS 按页拆分；图片、字体等静态资源设置长缓存（Pages 默认 hash 资源已长期缓存，`search-index` / `/data/*.json` 需要版本化 query 或 `Cache-Control` 策略说明）。
2. **加载优化**：`<link rel="preconnect" href="https://server.arcgisonline.com">`（仅首页/地图）；关键 CSS 内联或极简；非首屏脚本 `type="module"` 动态 import；`fetchpriority` 用于首屏 LCP 图（详情页主图 `loading="eager"` + `fetchpriority="high"`）。
3. **HTML 瘦身**：首页 JSON 外置（WP-03）、台账（WP-06）、地图数据已外置、搜索索引分片（WP-05）；检查所有页面模板的 SSR 全量数据输出，统一改为“首屏必要数据 + JSON 增量”。
4. **脚本与门禁**：
   - `npm run check`：`astro check`（类型检查）。
   - `npm run verify:budget`：读 `dist/` 统计 HTML/JS/CSS 体积与预算比对，输出 `reports/ui-budget.md`。
   - `npm run verify:ui`（或 `.deploy/ui/`）：puppeteer 多视口截图 + 关键流程冒烟（首页加载、搜索、地图初始化、抽屉开关、灯箱）。
   - 把 `verify:budget` 纳入里程碑检查；`verify:all` 内容校验保持不变。
5. **构建稳定性**：`prebuild-geo.mjs` 顺序保持；注意 `.astro` / `node_modules/.astro` 缓存坑（HANDOFF §12）；新增的 `/data/home-*.json`、`/data/search-index/*` 加入 `.gitignore` 与 prebuild 生成、CI 自动产出。
6. **代码组织**：`src/utils/config.ts` 27KB（朝代/类别/省份配置）保持；`globe.ts` 31KB 可按“视图/数据/交互”拆模块（可选）；给关键交互加注释与类型；`any` 逐步收敛（不强制大规模翻修）。

**涉及文件**：`package.json`、`scripts/prebuild-geo.mjs`、`scripts/build-search-index.mjs`、新脚本 `scripts/verify-ui-budget.mjs`、`src/layouts/*`、`src/pages/data/*`、`.github/workflows/deploy.yml`（仅增加非阻断检查时）。

**验收标准**：
- [ ] 预算脚本输出通过：首页 HTML ≤ 250KB、JS(gzip) ≤ 350KB；详情/列表 HTML ≤ 150KB。
- [ ] `astro check` 无 error；`npm ci && npm run build` 在干净环境通过（CI main run success）。
- [ ] 非地图页不再携带 Leaflet CSS；无未使用依赖。

### WP-10 · 国际化与文案一致性（P2）

**问题**：英文页可能有中文残留；语言切换丢参数；manifest 文案过期；英文 404 依赖跳转；日期/年代/数字格式无统一。

**改造内容**：
1. 脚本扫描 `src/content/en/**` 与 `src/pages/en/**` 中的 CJK 字符（排除允许保留的中文专名/署名），逐页清理 UI 模板残留。
2. 语言切换保留 `pathname + search + hash`（与 WP-02 合并实现）；`hreflang` 抽检。
3. `manifest.json` 更新描述与图标；补 `apple-touch-icon`、PNG 图标、`shortcuts` 指向真实入口。
4. 英文 404 独立内容页（不靠脚本 redirect），保留中文 404 对 `/en/*` 的兜底跳转。
5. 统一数字/年代/单位表达（如 “5,469 处 / 5,469 sites”），i18n key 清点无遗漏；`aria-label` 中英齐全。

**验收标准**：
- [ ] 扫描报告 0 处未处理中文残留；`/en/` 全模板抽检 10 页无中文 UI。
- [ ] 带 query 的语言切换不丢参；manifest 通过 Lighthouse PWA 基础项检查（有 PNG 图标）。

### WP-11 · PWA / 离线与容错（P2，可选）

**改造内容**：
1. Service Worker（仅缓存壳与静态资源：`/`、离线页、样式/脚本 hash 资源；不缓存大数据 JSON，必要时 stale-while-revalidate 仅缓存已访问页）；离线页显示“当前离线，可浏览已缓存页面”。
2. 全站错误边界：地图/地球/搜索加载失败给出可重试按钮与替代入口（部分已有，统一文案与样式）。
3. `manifest` 增加 screenshots（可选）、theme-color 双主题（media query）。

**验收标准**：
- [ ] 断网打开已访问页显示离线提示与可用内容；不出现白屏。
- [ ] Service Worker 更新策略不导致旧资源卡死（版本号 + skipWaiting 提示）。

---

## 5. 分阶段路线图

> 规则：按轮次推进；**每轮只跑受影响范围的验证**（如改首页 → 只构建首页相关或 `npm run dev` 抽检 + 局部截图），**里程碑 M1–M4 才执行全量 `npm run build` + `npm run verify:all` + 推送 `test` 并等 CI 部署**；生产不动。每轮结束更新 `HANDOFF.md` 的“状态”一行即可，不写长篇报告。

| 里程碑 | 包含工作包 | 目标结果 | 验收（硬性） | 部署动作 |
|---|---|---|---|---|
| **M0 基线冻结**（0.5 轮） | 基线采集 | 在当前 `907f5226` 上重跑三端 Lighthouse（移动/桌面 + 平板视口截图），补一份 `reports/ui-baseline-2026-12-24.md`；记录 5 类模板 × 5 视口截图到本地 `.deploy/ui-baseline/` | 数据与 §1.1 对齐；不夹带改动 | 不部署 |
| **M1 地基：设计系统 + 三端骨架**（1–2 轮） | WP-01、WP-02、WP-09（基础部分）、WP-08（对比度/触控部分） | tokens/组件层落地；顶栏 56px + 平板完整导航 + 手机 5 项底栏 + 底部抽屉；图标 SVG 化；暗色对比度修复；Leaflet CSS 按页引入 | 5 类模板 × 375/390/768/1024/1440 截图无回归；axe 0 serious；Lighthouse A11y ≥ 98 | 里程碑：build + verify:all + push `main:test` |
| **M2 性能核心：首页 / 地图 / 搜索 / 大页面**（2–3 轮） | WP-03、WP-04、WP-05、WP-06（台账+画廊） | 首页 HTML ≤ 250KB 且弱设备降级；地图移动端 Perf ≥ 80；搜索分片 + Worker + 键盘；台账/画廊 HTML ≤ 150KB | §2.2 预算表对应项达标；三端关键流程冒烟通过；地球连续缩放回归通过 | 里程碑：build + verify:all + push `main:test` |
| **M3 阅读与检索打磨**（1–2 轮） | WP-06 剩余（聚合页/探索）、WP-07、WP-10 | 详情页双栏/TOC/灯箱/字号/分享/地图深链/上下篇；列表筛选与加载更多；`/explore/`；英文一致性 | 三端详情/列表/搜索体验清单逐项过；英文残留扫描 0 | 里程碑：build + verify:all + push `main:test` |
| **M4 收口：无障碍、PWA 与全量验收**（1–2 轮） | WP-08 收尾、WP-11、WP-09 门禁 | 全站 axe 0 serious；Lighthouse 全表达标；PWA 基础可安装/离线；预算脚本入库 | `npm run verify:all` + `verify:budget` + `astro check` 全过；14,347 页构建成功；`/map/` `/search/` `/` `/en/` 线上抽查 200 | 里程碑：build + verify:all + push `main:test`，验证 `test.guobao.org` 与 8 分站 |

**工作量估计**：M0 0.5 轮、M1 1–2 轮、M2 2–3 轮、M3 1–2 轮、M4 1–2 轮；总计约 6–8 轮。每轮结束必须有可截图/可测量的变化，不做“只改代码看不见效果”的轮次。

**里程碑之外不做的事**：不每轮打 ZIP / 不写飞书 / 不发全套交付报告 / 不每轮全量审计。

---

## 6. 测试与质量保障

### 6.1 设备与视口矩阵（每次里程碑必截）

| 类别 | 视口 | 模式 | 重点页面 |
|---|---|---|---|
| 手机小屏 | 360×800、375×667 | 亮/暗 | 首页、详情、列表、搜索、地图、台账 |
| 手机主流 | 390×844、412×915 | 亮/暗 | 同上 + 横屏 844×390 |
| 平板 | 768×1024、820×1180、1024×1366 | 亮/暗 | 详情双栏、列表、地图、搜索 |
| 桌面 | 1366×768、1440×900、1920×1080、2560×1440 | 亮/暗 | 全部 + 宽屏留白 |
| 特殊 | 320×568（最小宽）、200% 缩放 | 亮 | Reflow 检查 |

### 6.2 自动化与脚本

- **必跑（里程碑）**：`npm run build`、`npm run verify:all`、`npx astro check`、`node scripts/verify-ui-budget.mjs`。
- **UI 冒烟（本地 `.deploy/ui/`，puppeteer-core + 系统 Chrome，加 `--no-proxy-server` 避开 Esri 403）**：
  - 首页：加载 → 主题切换 → 点击光点 → popover 出现 → 链接可跳；
  - 搜索：输入 → 结果出现 → ↓ 键选择 → Enter；
  - 地图：加载 → 切换主题 → 点击簇 → 抽屉打开；
  - 详情：灯箱打开/关闭、TOC 高亮、字号切换；
  - 每视口截图存 `.deploy/ui-shots/<milestone>/`，人工/视觉对比。
- **A11y**：axe-core 扫描 12 类模板 × 中英 × 亮暗；结果写 `reports/ui-a11y.md`（里程碑生成）。
- **Lighthouse**：移动端 + 桌面端跑 `/`、`/en/`、`/building/`、`/relics/<样本>/`、`/search/`、`/map/`、`/gallery/`、`/image-ledger/`；结果更新 `reports/lighthouse-baseline.md` 或新文件。
- **回归红线**：地球连续缩放 2.45→20 无跳变；`/map/` 地图渲染正常（Leaflet CSS 不能丢）；英文页无中文 UI；坐标不出现明文。

### 6.3 每轮 / 里程碑执行规则（对齐用户偏好）

| 时点 | 做什么 | 不做什么 |
|---|---|---|
| 每轮（工作包内） | 局部 `astro dev`/局部 build 抽检、单页截图、相关 verify 脚本、更新 HANDOFF 状态行 | 不全量 build、不打包、不部署、不写长报告 |
| 里程碑（M1–M4） | 全量 `npm run build` + `verify:all` + `astro check` + budget + push `main:test` + 等 CI + 线上抽查 | 不动生产域名/DNS/旧站 |

---

## 7. 风险与红线

1. **生产不动**：`guobao.org`、`guobaoorg/www`、DNS、Pages 自定义域名未获用户明确确认前不改（`HANDOFF.md` §9.3）。
2. **坐标红线**：任何新外置 JSON（首页/地图/搜索）不得包含明文经纬度；坐标只能走既有加密文件与运行时解密。
3. **图片版权红线**：不改动现有 manifest/台账合规结论；新图仍需完整许可/署名/来源；36 条缺图不在本计划内强行补（可另开内容轮次）。
4. **不重跑** `.deploy/overseas/expand-v3.mjs`；不重跑迁移脚本；`old/`、`legacy-vue/`、`.workbuddy/` 只读。
5. **不引入框架**：仍为 Astro 5 + 原生 TS islands；不引入 Vue/React/UI 库；图标手写 SVG；不引入网络字体（性能优先）。
6. **搜索索引兼容**：分片改造期间保留旧 `search-index.json` 生成或确保 `verify-routes.mjs`/`verify-seo.mjs` 对新路径同步；避免线上 `/search/` 404。
7. **构建与缓存坑**：改 frontmatter 后若页面不更新，清 `.astro` 与 `node_modules/.astro`；预览用完即关，避免占用 `dist`；本地代理访问 Esri 会 403，用 `--no-proxy-server` 验证。
8. **大改分批**：`is:global` 清理与 tokens 迁移按页面类型分批（先 5 类模板，再长尾页），每批截图对比，避免一次性全站样式崩坏。
9. **不要回退 12-18 修复**：首页地球只做加载优化与 UI 层包装，不动 MapLibre 连续缩放核心参数；`leaflet CSS` 只从 BaseLayout 挪到地图页，不删。
10. **工作范围**：本计划不含国保建筑内容专项、36 条缺图补齐、内容精修（另行安排）；若 UI 改动涉及内容字段展示，只做展示层调整。

---

## 8. 改动文件地图（速查）

| 工作包 | 主要文件 |
|---|---|
| WP-01 样式治理 | `src/styles/global.css` → 拆 `tokens.css` `base.css` `components.css` `map.css`；`src/layouts/BaseLayout.astro`；全部 `is:global` 页面 |
| WP-02 导航骨架 | `src/components/SiteHeader.astro`、`MobileTabBar.astro`、`PageLayout.astro`、`src/pages/404.astro`、`en/404.astro`、新建 `BottomSheet.astro` |
| WP-03 首页地球 | `src/components/HomePage.astro`、`src/islands/globe.ts`、`src/pages/data/`（新增 home JSON endpoint）、`scripts/prebuild-geo.mjs` |
| WP-04 地图页 | `src/islands/map.ts`、`src/pages/map.astro`、`en/map.astro`、`src/styles/map.css` |
| WP-05 搜索 | `src/islands/search.ts`、新建 `src/islands/search.worker.ts`、`src/pages/search.astro`、`en/search.astro`、`scripts/build-search-index.mjs`、`scripts/prebuild-geo.mjs` |
| WP-06 列表/台账/画廊 | `src/components/ImageLedger.astro`、`src/pages/image-ledger.astro`、`en/image-ledger.astro`、`gallery.astro`、`en/gallery.astro`、`province/[...id].astro`、`city/[...path].astro`、`tag/[...name].astro`、`eras.astro`、`categories.astro`、新增 `explore.astro` / `en/explore.astro` |
| WP-07 详情页 | `src/pages/{relics,nature,craft,building,trail}/**` 与 `en/**` 对应页；`FactCard.astro`、`RelatedItems.astro`、`ItemGallery.astro`；新建 `Toc.astro`、`Lightbox.astro`、`ShareBar.astro` |
| WP-08 无障碍 | 全站组件 + `src/styles/base.css`；新建 `scripts/verify-a11y.mjs`（或 `.deploy/ui/`） |
| WP-09 工程核心 | `package.json`、`scripts/prebuild-geo.mjs`、`scripts/build-search-index.mjs`、新建 `scripts/verify-ui-budget.mjs`、`src/layouts/*`、`.github/workflows/deploy.yml` |
| WP-10 国际化 | `src/utils/i18n.ts`、`SiteHeader.astro`、`public/manifest.json`、`en/**` 模板、`public/icons/*` |
| WP-11 PWA | 新建 `public/sw.js`、`src/pages/offline.astro`、`manifest.json`、`BaseLayout.astro` 注册脚本 |

---

## 9. 完成定义（DoD）

一个工作包算“完成”，必须同时满足：

- [ ] 代码改动已落到上述文件，无新增 `is:global`、无 Vue/React、无明文经纬度。
- [ ] 三类设备（375 / 768 / 1440）冒烟通过并截图存档（本地 `.deploy/ui-shots/`）。
- [ ] 亮/暗模式正常；`prefers-reduced-motion` 下无动画；键盘可操作新交互。
- [ ] 相关校验通过：`astro check`（如适用）、`verify:budget`、相关 `verify-*.mjs`。
- [ ] 未破坏既有硬指标：首页地球连续缩放、`/map/` 渲染、英文页无中文 UI、SEO 标题/描述零重复、14,347 页可构建（里程碑时验证）。
- [ ] 更新 `HANDOFF.md` 的当前状态与待办（1–3 行即可），不新增冗余报告。

---

## 10. 第一轮启动建议（从 M0 → M1 开始）

按性价比与依赖顺序，建议首轮直接做：

1. **M0 基线**：重跑移动端 Lighthouse（首页、/map/、/search/、详情、列表）并保存截图/报告——把“改前”钉死。
2. **WP-01 样式地基**：拆 `tokens.css` / `base.css` / `components.css`；移除 BaseLayout 的 Leaflet CSS 全局 import；修复 `.site-header` 冲突；暗色标签 token 化；正文 16px。
3. **WP-02 导航骨架**：顶栏 56px + 触控 44px；移动端底栏 7→5 项 + “探索”入口占位；平板断点（≥640）显示完整导航；语言切换保留 query；底部抽屉组件。
4. **WP-09 基础门禁**：`astro check`、`verify-ui-budget.mjs` 先跑起来，给后续每轮提供量化尺子。
5. **WP-03 首页瘦身**（第一刀）：`homeMapData` 外置为 JSON endpoint，先把 1.5MB HTML 降下来；再处理加载策略与移动端降级。
6. **WP-05 搜索分片**（第一刀）：先按语言/站点拆分索引 + Worker 查询，UI 键盘与高亮放第二轮一起。
7. **WP-04 地图首屏**（第一刀）：默认只加载一个主题 + 另一份坐标延迟解密，先砍 TBT；筛选抽屉与点位抽屉第二轮。

> 首轮不碰：详情页改造、画廊/台账重构、PWA、全站英文扫描——按里程碑顺序在 M2–M3 推进。

---

*本计划由 2026-12-24 代码与构建产物盘点得出；执行过程中如与 `HANDOFF.md` 数字不一致，以 `HANDOFF.md` / `PROJECT-SUMMARY.md` 最新口径为准，并在里程碑时同步更新本计划状态。*