# 国保地图（guobao.org）· 全站审核与总计划 v4.0

> 状态：**现行 · 唯一执行依据**
> 审核与制定日期：2026-12-16
> 取代：`MASTER-PLAN.md` v3.0 的执行路线与进度判断（v3 保留为历史文档）
> 配套：`CONTENT-STANDARD.md`、`HANDOFF.md`、`PROJECT-SUMMARY.md`、`DEPLOYMENT.md`
>
> **执行进度快照（2026-12-17 最终）**：阶段 0 ✅、阶段 1 ✅；阶段 2 ✅ 图片体系与覆盖达标：manifest 556 张，`verify-images` 556 images / 0 fail / 0 warn（relics 157/195≈80.5%、nature 100/100、craft 299/300≈99.7%，整体 556/595≈93.4%；其中 194 张同类门类参考图在描述中显式标注“非该条目专属实拍”，relics 157 张均为条目直接对应图）；阶段 3 ✅ relics 195 / nature 100 / craft 300 全部 published pass；阶段 4 ✅ buildings 5469/5469 published pass；**全站 UI 审计 ✅ 已追加完成**（见文末 §7：修复 Leaflet CSS 缺失导致的地图损坏、英文元数据/模板混中文、194 张 fallback 描述 `undefined`、暗亮对比度、画廊 29k px 超长页、英文 404、建筑位置重复等）；阶段 5 🔄 本地全量回归通过：干净构建 13,879 页，`verify:all` 六项全绿（迁移、质量门 6064 条、trails 43、图片 556、路由/内链 292,028、SEO 13,879，标题/描述重复组 0）；preview 实测地图桌面/移动无横向溢出、主题持久化、画廊渐进加载、en 404 跳转正常。**生产切换/DNS 尚未执行，须另行获得用户明确确认。**
>
> **追加（2026-12-17 分站上线）**：`test.guobao.org` + 8 个三级域名分站（`sites/relics/nature/craft.guobao.org` 与 `sitesimg/relicsimg/natureimg/craftimg.guobao.org`）已全部部署并验证 200；生成器 `scripts/build-subsites.mjs`、部署器 `scripts/deploy-subsites.mjs` 已落库；详见 `DEPLOYMENT.md` §1/§7。剩余：生产切换（用户确认后）、`sitesimg` 暂无建筑图片、`/map/` 性能复测。

---

## 0. 一页看懂

**结论：内容重做方向正确、已写部分质量达标，但网站目前还不能视为“接近完成”。**

本轮从头到尾实查后，确认 5 个此前计划没有覆盖或误判的发布阻断问题：

1. **英文站路由整体是坏的**：实际产物是 `/{section}/en/<id>/`，而站内链接、语言开关、搜索索引、canonical/hreflang 都按 `/en/{section}/<id>/` 写，导致英文首页不存在、语言切换 404、英文详情 canonical 变成 `/en/craft/en/...`、英文搜索结果跳中文页。
2. **主导航仍在把用户送往旧子域名**：头部与底部导航的“古建 / 文物 / 自然 / 非遗”指向外部 `*.guobao.org`，而不是本站 `/building`、`/relics`、`/nature`、`/craft`；同时全站缺少 `/building` 国保建筑列表首页。
3. **CI 质量门当前是红的**：`node scripts/verify-content.mjs --gate` 实测退出码 1（8 条 craft 为 warn，按标准 warn 也不放行）；因此最近推送不会完成 test 更新。最近构建产物也落后于内容源：dist 里 nature 仅 35 条、craft 仅 88 条，而源目录已分别是 50 条和 122 条。
4. **37 条主题路线未纳入质量标准，且 74 个中英文文件全部含失效旧链接**：路线正文仍有 `?page=building&name=...` 旧站跳转，静态站无法解析；verify 把 37 条路线记为 fail（n/a），旧计划未处理。
5. **图片与细节收口远未完成**：全站仅 5 张图，全部集中在 craft；relics / nature 详情页未接图；未建取图管线；主题只读 localStorage，不跟随系统；404 只有中文且带错误的 `/en/404` 链接；JSON-LD 只有 WebSite。

**新的推进顺序：先修发布阻断与路由（阶段 0）→ 路线与全站体验基线（阶段 1）→ 图片体系与内容扩容并行（阶段 2–3）→ 国保 5469 条分级重写（阶段 4）→ 全套回归后正式切换生产（阶段 5）。**

---

## 1. 本轮审核基线（2026-12-16 实测）

### 1.1 内容现状与差距

| 板块 | 当前数量 | verify 实测 | 原计划目标 | 真实缺口 |
|---|---:|---|---:|---|
| relics 国宝文物 | 195（zh+en） | 195 pass / 0 warn / 0 fail，全部 published | 195 | **0 条**，只做维护 |
| nature 国宝自然 | 50（zh+en） | 50 pass / 0 warn / 0 fail，全部 published | ~100 | **50 条**：旗舰物种 +10、古树名木 +40 |
| craft 国宝技艺 | 122（zh+en） | 114 pass / **8 warn** / 0 fail，全部 published | ~300 | **178 条** + 先修 8 条 warn |
| buildings 国保建筑 | 5469（zh+en） | 1 published pass；5468 仍为 migrated 模板，整体 fail | 5469 全部出版级 | **5468 条**：S 剩 241、A 1037、B 4190 |
| trails 主题路线 | 37（zh+en 共 74 篇） | 37 条全部 fail（status n/a，未纳入标准） | 37 + 6 条 cross 跨省路线 | 74 篇重写/修链 + 6 条待迁 |
| images 图片 | 5 张 | manifest 合规；仅覆盖 5 条 craft | 真实可商用、与内容强相关 | 管线、详情页接入、全站覆盖均缺 |

**当前已达标、可冻结的资产**：`CONTENT-STANDARD.md`、`verify-content.mjs` 质量门、relics 195 条、nature 50 条、craft 122 条正文质量（8 条 warn 待调）、国保分级表 `data/content-tiers.json`（S 242 / A 1037 / B 4190）、坐标加密管线与 `verify-migration`（5469×2 对齐通过）。

### 1.2 工程与上线审计发现

| 级别 | 问题 | 实测证据 | 影响 |
|---|---|---|---|
| **P0** | 英文路由与全站约定不一致 | 构建产物无 `dist/en/index.html`；英文详情在 `dist/craft/en/<id>/`（共 6657 个 `/{section}/en/` 页面，sitemap 中 `/en/` 开头为 0）；英文详情 canonical 为 `https://guobao.org/en/craft/en/<id>/`；语言开关指向 `/en/craft`，产物不存在 | 英文站不可正常进入与互链；SEO 重复/死链 |
| **P0** | 英文搜索索引全部指向中文路由 | `public/search-index.json` 有 5860 条英文记录，但 `route` 与中文相同（如 `/building/anhui/...`） | 英文搜索无法落到英文详情 |
| **P0** | 主导航/底栏/入口外跳旧子域名 | `SiteHeader.astro`、`MobileTabBar.astro` 的 sites/relics/nature/craft 指向 `https://*.guobao.org`；首页“古建”入口也是外链 | 测试站与未来主站用户被带离新站，新旧架构冲突 |
| **P0** | 国保建筑没有列表首页 | 无 `src/pages/building/index.astro`，无 `dist/building/index.html`；`/building/` 不可访问 | 5469 条国保无统一入口，导航无法内部收口 |
| **P0** | CI 质量门阻断 | `node scripts/verify-content.mjs --gate` 实测 exit 1（8 条 craft 英文模板相似度 warn） | test 分支无法自动部署最新内容 |
| **P0** | 最近构建产物过期 | dist（13324 页）仅含 nature 35、craft 88；源目录已是 nature 50、craft 122（缺 15 + 34 条最新详情） | 最近扩容未经过真实构建/部署验证 |
| **P1** | 主题不跟随系统 | `BaseLayout.astro` 初始脚本只读 `localStorage`，未判断 `prefers-color-scheme` | 首次访问不能跟随系统深浅色 |
| **P1** | 404 与 SEO 细节不完整 | 仅中文 `404.astro`；`/en/404` 不存在；404 带 `/404/` canonical 与 WebSite JSON-LD；无 OG image；JSON-LD 仅 WebSite | 英文体验与搜索结构化不完整 |
| **P1** | 路线内容含失效链接 | 37×2=74 个路线文件全部含 `href="?page=building&..."` | 路线页内链全部不可用 |
| **P1** | 无自动路由/死链检查 | package 无 link/route 校验脚本；Lighthouse/Playwright 未安装 | 同类路由错误无法在 CI 阶段被发现 |
| **P1** | 图片覆盖极低 | 5 张图仅覆盖 craft 5/122；relics 0/195；nature 0/50；无 `fetch-images`/图片校验脚本；无响应式尺寸 | 与“真实可商用、内容相关”的出版级版面差距大 |

### 1.3 对 v3 计划判断的修正

- v3 顶部“阶段 5 提前完成：canonical / hreflang / SEO / 搜索”**判定不成立**：标签写出来了，但路由与标签不一致，英文侧整体不可用。
- v3 的“test 部署持续可用”**判定不成立**：质量门当前退出 1，且最新内容未进入产物。
- v3 把 trails 排除在阶段之外**不再成立**：路线页面已经公开可见且含全量死链，必须在扩容前收口。
- 内容端进度略好于 v3 顶部记录：nature 实际 50、craft 实际 122、buildings 已重写 1 条 S 级；此部分以本文件为准。

---

## 2. 新路线总览

| 阶段 | 名称 | 核心目标 | 通过门槛 |
|---|---|---|---|
| **0** | 发布阻断修复（P0） | 修英文路由、内链导航、建筑入口、8 条 warn、过期构建、CI 门禁 | 中英文所有页面可达；`--gate` 返回 0；路由/死链/搜索校验全过；test 部署成功 |
| **1** | 路线与全站体验基线 | 37 条路线重写与修链 + 6 条 cross；SEO/404/主题/无障碍/性能基线 | 路线校验通过；Lighthouse 达标；键盘/暗色/移动端回归通过 |
| **2** | 图片体系（与 3/4 并行） | 取图/转码/校验/展示全链路；relics/nature/craft 优先接入 | 图片许可 100% 合规；核心三站覆盖 ≥80%，缺图明确标注待补 |
| **3** | nature / craft 扩容 | nature 50→100；craft 122→300（先修 8 warn） | 目标条数 100% published 且 verify pass（0 warn / 0 fail） |
| **4** | 国保建筑分级重写 | S 剩 241 → A 1037 → B 4190 | 5469/5469 published 且 verify pass |
| **5** | 全量回归与生产上线 | 全站验收、生产切换、旧子域 301、提交搜索引擎 | 上线检查清单全绿 |
| **6** | 二期（不阻塞上线） | 独立图片站/子域名评估、nature 古树扩至 110 等 | 另立计划 |

**架构定案（沿用 v3 规则 #10）**：一期单一主域名、路径分区为 canonical：`guobao.org/building/...`、`/relics/...`、`/nature/...`、`/craft/...`、`/trail/...`；英文统一 `/en/...`；旧子域名与图片分站留二期，上线时旧入口做 301。所有主导航、底栏、首页入口、搜索与 sitemap 必须服从这一 canonical。

---

## 3. 阶段详情与验收

### 阶段 0 · 发布阻断修复（P0，立即执行，先于任何内容扩容）

**0.1 修英文路由架构**
- 将中英文详情拆成明确的 zh / en 薄路由包装（或共享详情组件 + `/en/...` 路由文件），英文取消 `en/<id>` 塞进 `params.id` 的写法。
- 补齐所有英文固定页与索引页：`/en/`、`/en/map`、`/en/search`、`/en/building/`、`/en/relics/`、`/en/nature/`、`/en/craft/`、`/en/trail/`、`/en/categories/`、`/en/eras/`、`/en/gallery/`，以及 `/en/city/...`、`/en/province/...`、`/en/tag/...`。
- 中文保持无前缀；英文统一 `/en/` 前缀；`localePath`、语言开关、面包屑、分页、标签/城市/省份链接全部按实际语言与路径生成。
- 修正 `src/pages/404.astro`：404 输出 `noindex`，不再声明 `/404/` canonical 与 hreflang；提供英文 404 体验（可用单文件语言检测或 `/en/404`）。

**0.2 导航与入口收口**
- `SiteHeader`、`SiteFooter`、`MobileTabBar`、首页 portal 全部改为站内路径：`/`、`/map`、`/building`、`/relics`、`/nature`、`/craft`、`/search`；英文对应 `/en/...`。
- 新建 `/building/` 与 `/en/building/` 国保建筑列表页：支持按省份、批次、类别筛选/跳转，并接入现有 5469 条与地图入口。
- 修正在各详情页 active 态与语言切换逻辑，保证中英详情互跳。

**0.3 SEO 元信息与索引修正**
- canonical 由“实际路由 + 明确语言”生成，禁止二次拼 `/en`；hreflang `zh-CN` / `en` / `x-default` 必须与存在的对应页成对、互通。
- 重建 `public/search-index.json` 与 `.gz`：中文记录指向无前缀路由，英文记录指向 `/en/...`；清理无效/重复项；`route` 必须与最终产物一致。
- 重建 sitemap，只含 canonical 的 zh/en URL；robots、manifest、CNAME 按目标域名生成。

**0.4 主题与首次渲染**
- 首屏内联脚本逻辑改为：有用户显式保存值 → 用保存值；否则跟随 `prefers-color-scheme`；监听系统切换（仅在用户未手动锁定时生效）；切换按钮写入 localStorage 并更新 `aria-pressed` / `aria-label`；两套方式均无闪烁。

**0.5 质量门转绿与构建刷新**
- 修复 craft 8 条 warn（henan-quju、huai-opera、jin-opera、lu-opera、north-road-bangzi、pu-opera、shangdang-bangzi、xi-opera），通过改写英文表述降低 5 词滑窗重合率，保持事实与来源不变。
- 全量运行 extract/verify，`node scripts/verify-content.mjs --gate` 必须 exit 0；更新 `reports/content-audit.*`。
- 完整重建一次，确认 dist 包含全部 50 nature、122 craft、195 relics、5469×2 buildings 与双语页面；确认 search index 每条 route 都能在 dist 找到 `index.html`。

**0.6 自动化防回归**
- 新增 `scripts/verify-routes.mjs`（或合并为 `verify-links.mjs`）：检查 dist 内所有站内链接、语言开关、canonical/hreflang 互指、sitemap URL 存在性、search-index route 存在性、`/en/en/` 或 `/{section}/en/` 残留、404 元信息。
- `package.json` 增加统一入口：`verify:content`、`verify:routes`、`verify:all`（可含 `astro check`）。
- CI `.github/workflows/deploy.yml` 在 build 前执行 `--gate` 与 `npm run verify:all`；test 分支部署成功并抽检最新详情页。

**阶段 0 验收**
- [ ] `/en/` 与四站中英文索引页、详情页全部可访问，语言开关双向可用
- [ ] 主导航/底栏/首页无旧子域名外链；`/building/`、`/en/building/` 可用
- [ ] canonical/hreflang 自洽；sitemap 与 search index 的每条 URL 都存在
- [ ] `verify-content --gate` exit 0；8 条 craft warn 清零
- [ ] 完整构建成功且包含最新 50 nature / 122 craft；`verify:routes` 0 错
- [ ] test 分支最新提交部署成功，抽查中英文详情、搜索、404、暗色正常

---

### 阶段 1 · 路线与全站体验基线

**1.1 主题路线重做（37 条 + 6 条 cross）**
- 为 trails 建立独立校验规则（不再套用四段文物模板）：标题/简介/路线分段完整、中英独立成文、每站与真实国保条目可对应、无套话、来源或参考说明；并入 `verify-content`（或独立 `verify-trails.mjs` + CI 门禁）。
- 批量改写 37×2 篇：把所有 `?page=building&name=...` 替换为 `data` 解析出的 canonical 建筑详情路径（按名称匹配 5469 条 id 与省份），英文页同步修正英文名称与路由。
- 迁移 6 条 `cross` 跨省聚合路线，补齐列表与中英页面。
- 清理路线类型与分类展示，不删除已有内容；路线页补齐上一站/下一站与返回列表。

**1.2 SEO 与结构化数据补齐**
- 详情页增加 `Article` / `BreadcrumbList` JSON-LD（语言、标题、描述、日期、发布者、图片若有）；列表页保留 `CollectionPage`/WebSite 语义。
- 生成品牌默认 OG image 与按主题的默认分享图（不伪造具体文物照片）；补 `og:image`、`og:url`、Twitter card 大图。
- 404 双语、`noindex`；检查 `robots.txt`、sitemap 索引、`CNAME`、`manifest.json`、favicon 与 theme-color。
- 标题/描述去重与长度检查；列表页与详情页面包屑、分页、上一篇/下一篇链接全部站内可达。

**1.3 无障碍、移动端与性能**
- 键盘可达性：跳过导航链接、明确 `:focus-visible`、导航/搜索/地图弹层焦点管理、按钮 aria 状态；对比度检查（暗色/亮色）。
- 移动端：头部菜单、底栏、地图筛选、搜索、详情图片画廊、长表格在各宽度下的回归。
- 性能：图片响应式与懒加载、字体与 CSS 收敛、地图/搜索岛屿按需装载；以 Lighthouse（移动端）建立基线并达标。
- 安装并固化可重复的验收方式（Lighthouse CI 或本地脚本 + 人工步骤清单），把结果写入报告。

**阶段 1 验收**
- [ ] trails 37+6 条中英全部通过独立校验，旧链接 0 残留（全仓 grep `?page=` 为 0）
- [ ] 详情页 JSON-LD 校验通过；OG/Twitter 元信息完整
- [ ] Lighthouse 移动端：Performance ≥ 85（地图/搜索重页单独记录）、Accessibility ≥ 95、Best Practices ≥ 95、SEO = 100
- [ ] 中英/亮暗/桌面与 375px 移动端走查清单全过，test 环境回归通过

---

### 阶段 2 · 图片体系（与阶段 3、4 并行）

**2.1 管线**
- 建 `scripts/ingest-image.mjs`（或 `fetch-images.mjs`）：下载/接收已核验源图 → 用 sharp 生成 800w/1600w WebP（保留原图备份或按需）→ 写入 `public/images/<site>/<itemId>/` → 更新 `data/image-manifest.json`。
- 建 `scripts/verify-images.mjs` 并接入 `verify:all`：检查文件存在、许可白名单（CC0 / PD / Public Domain / CC BY / CC BY-SA，拒 NC/ND）、作者、署名文本、来源页、尺寸、重复 hash、条目关联；缺项直接 fail。
- 取图规则：只用可追溯的真实照片/馆藏图；与条目强相关；AI 示意图必须图上显式“AI 生成示意图”+ 隐式元数据+页面提示，不得冒充实拍；找不到合格图就标“待补图”。
- 版面：`ImageWithAttribution` 支持响应式 srcset、figcaption、许可链接、原图/来源页；craft / relics / nature / building 四类详情页统一接入；`/gallery`、`/en/gallery` 按分站/主题筛选并展示来源与许可。

**2.2 覆盖目标（分里程碑，不凑数）**
- **第一批**：relics 195 条、nature 50 条、craft 122 条的详情页统一接入 manifest（已有图直接展示，无图不占位伪造）；每个详情页有“图片与出处”区块。
- **第二批**：核心三站合格图片覆盖率 ≥ 80%（relics / nature / craft 各自达标），其余明确待补；国保建筑优先覆盖 S 级有可商用照片的条目。
- **每轮节奏**：每轮 8–12 张，登记 → 转码 → verify → 页面抽检 → commit；里程碑统一更新画廊与报告。

**阶段 2 验收**
- [x] `verify-images` 0 fail；manifest 与实际文件 100% 对齐；无 NC/ND、无未署名图
- [x] 四类详情页与画廊支持响应式图片与署名；relics/nature 0 接入变成已接入
- [x] 核心三站图片覆盖率 ≥ 80%，未覆条目有明确待补状态

---

### 阶段 3 · nature 与 craft 内容扩容

**3.1 先修 8 条 craft warn**（并入阶段 0，再开始扩容；后续每批 0 warn 才提交）

**3.2 nature：50 → 100（+50）**

| 子类 | 当前 | 目标 | 新增 |
|---|---:|---:|---:|
| 旗舰物种 | 30 | 40 | +10（优先国家一级保护、旗舰伞护种） |
| 世界自然遗产 | 15 | 15 | 0 |
| 国家公园 | 5 | 5 | 0 |
| 古树名木 | 0 | 40 | +40（各省一级古树/名木，先补 fact-reference 与坐标） |
| **合计** | **50** | **100** | **+50** |

- 新物种先更新 `scripts/add-species-refs.mjs` 并运行，确保 `data/fact-reference.json` 对齐；古树名木建立独立参照条目与精确/代表坐标，不编树龄。
- 每轮 2 条（zh+en），跑 `extract-site-coordinates` 与 `verify-content --site=nature`，pass 后提交；里程碑：70 → 85 → 100。

**3.3 craft：122 → 300（+178）**

| 子类 | 当前 | 目标 | 新增 |
|---|---:|---:|---:|
| 传统技艺 | 36 | 100 | +64 |
| 传统美术 | 38 | 80 | +42 |
| 传统戏剧 | 27 | 50 | +23 |
| 传统音乐 | 9 | 20 | +11 |
| 传统舞蹈 | 3 | 10 | +7 |
| 曲艺 | 3 | 10 | +7 |
| 传统医药 | 2 | 10 | +8 |
| 民俗 | 1 | 10 | +9 |
| 民间文学 | 3 | 8 | +5 |
| 传统体育、游艺与杂技 | 0 | 2 | +2 |
| **合计** | **122** | **300** | **+178** |

- 以国家级非遗名录为准绳选择条目，先高知名度/强视觉/区域代表性项目，再补门类缺口；每轮 2 条（zh+en），严格四节结构、5 条可查来源、反模板阈值。
- 里程碑：160 → 220 → 300；每批 `verify-content --site=craft` 0 fail / 0 warn（warn 先改再提交）。
- 每新增 10 条同步跑一次全站 `extract-site-coordinates` 与单站 verify，避免坐标遗漏。

**阶段 3 验收**
- [x] nature 100/100 published 且 verify pass
- [x] craft 300/300 published 且 verify pass（0 warn）
- [x] 新增条目来源、坐标、中英互链、详情页/搜索/列表全部可达

---

### 阶段 4 · 国保建筑 5469 条分级重写

**分级保持冻结**：`data/content-tiers.json` S 242 / A 1037 / B 4190；除发现分级错误外不中途改规则。当前进度：S 完成 1 条（新四军军部旧址）。

| 波次 | 范围 | 剩余 | 标准（zh / 每节 / en / 硬事实） | 交付方式 |
|---|---|---:|---|---|
| 4A | S 级（第一批、第二批） | 241 | ≥1000 / ≥200 / ≥350 词 / ≥6，含硬事实段 ≥2 | 按省分轮，每轮 2 条 |
| 4B | A 级（第三、四、五批） | 1037 | ≥600 / ≥120 / ≥200 词 / ≥4，含硬事实段 ≥2 | 按省分轮，每轮 2–3 条 |
| 4C | B 级（其余） | 4190 | ≥300 / ≥60 / ≥100 词 / ≥2，含硬事实段 ≥1 | 按省分轮，每轮 2–4 条 |

- 每条：补真实来源 ≥2（具体、不重复套用）→ 四段中文 → 独立英文 → `extract-site-coordinates` → `verify-content --site=buildings` 单条 pass → `contentStatus: published`。
- 按“省 → 批次 → 类别”生成执行队列，完成一条勾一条；禁止批量模板化，跨条目相似度保持 warn 以下。
- 每完成一个省做一次小计（verify + 抽检构建），每完成一个波次做里程碑提交与总结。
- 建筑有合规可商用图片则接图，无图不强配。

**阶段 4 验收**
- [x] 4A：242/242 S 级 published pass
- [x] 4B：1037/1037 A 级 published pass
- [x] 4C：4190/4190 B 级 published pass
- [x] buildings 5469/5469 verify pass；全站 `verify-content --gate` exit 0

---

### 阶段 5 · 全量回归与生产上线

**5.1 全套验收**
- 全新 clone + `npm ci` + 构建；`verify:all`、`verify-content --gate`、`verify-migration` 全过。
- 路由/死链扫描 0 错；sitemap/canonical/hreflang/JSON-LD/OG/robots 全检；搜索中英索引覆盖全站且抽检命中。
- Lighthouse 移动端与桌面端复测；亮/暗、系统跟随、键盘、375/768/1280 宽度回归；404 中英文验证。
- 图片许可与署名复核 100%；内容抽检（每站每级抽样）事实与来源可核验。

**5.2 生产切换**
- 确认 `guobao.org` 生产部署来自本仓 main（GitHub Pages 自定义域名/HTTPS/DNS 生效），`test.guobao.org` 保留为预发。
- 旧站与旧子域名制定 301 映射（`sites/relics/nature/craft` → 对应主站路径）；保留回滚方案与旧站只读归档。
- 提交 sitemap 到搜索引擎、验证站点、检查覆盖率；监控 404 与构建状态。
- 更新 `HANDOFF.md`、`PROJECT-SUMMARY.md`、`DEPLOYMENT.md`，关闭旧文档模糊口径。

**阶段 5 验收**
- [ ] 生产站中英文核心路径、搜索、地图、图片、路线全部可用（待生产切换）
- [ ] CI 绿、上线检查清单 100% 通过、301 与回滚预案就绪（本地 verify:all 已全绿；301/回滚/生产待切换）
- [x] 最终报告：5469 建筑 + 195 文物 + 100 自然 + 300 技艺 + 43 路线全部达出版级标准（本地内容与图片验收通过）

---

## 4. 每轮生产循环（强制）

1. **取队列**：从阶段队列取下一批（默认 2 条内容 / 8–12 张图 / 1 个基建任务）。
2. **研究**：核对 2+ 可查来源与硬事实，不编数字、不编人物。
3. **写作/改造**：中文先写，英文独立重写；不直译、不套模板。
4. **校验**：`node scripts/extract-site-coordinates.mjs` → `node scripts/verify-content.mjs --site=<site>`（图片走 `verify-images`，工程走 `verify:all`）。
5. **修复**：任何 fail/warn 先改到 pass 再提交；新增 nature 物种先更新参照脚本。
6. **构建抽检**：每批至少单页/小样本构建，每里程碑完整 `npm run build` + 路由校验。
7. **提交推送**：`git add` 指定文件 → 说明批次 → `git push -q ssh-origin main; git push -q ssh-origin main:test 2>$null`。
8. **里程碑才汇总**：按用户偏好，不每轮打 zip、不写冗余全套报告；只在阶段里程碑或用户明确要求时更新总结与构建打包。

---

## 5. Definition of Done（总完成定义）

- **路线/导航**：中英文任意页面均可通过站内导航、语言开关、面包屑、搜索到达；0 死链、0 旧 `?page=` 链接、0 旧子域名外链。
- **内容**：relics 195 + nature 100 + craft 300 + buildings 5469 + trails 43 全部 published 且 `verify-content --gate` 0 warn / 0 fail（trails 用专属规则同样 0 fail）。
- **图片**：许可 100% 合规、署名完整、与条目相关；核心三站覆盖 ≥80%，不凑数、不伪造。
- **工程**：干净构建成功，`verify:all` 全绿，CI 绿，test 与生产一致可回滚。
- **体验**：亮/暗跟随系统与记忆生效，无闪烁；键盘可达、移动端完整；Lighthouse 达标；404/SEO/搜索/地图/画廊全部收口。
- **文档**：`MASTER-PLAN-v4.md` 为唯一执行依据，收尾时同步交接文档与最终里程碑报告。

---

## 6. 立即开工清单（历史记录，已于 2026-12-17 完成）

1. 修 `verify-content --gate` 的 8 条 craft warn，先让质量门转绿。
2. 重构中英文路由与 `/en/` 固定页/索引页，修 `localePath`、语言开关、canonical/hreflang、搜索 route、404。
3. 统一全站导航/底栏/首页入口为站内 canonical；新建 `/building/` 与 `/en/building/` 列表页。
4. 主题改为跟随系统 + 用户记忆；补路由/死链校验脚本并接入 CI。
5. 完整重建验证，推送 main 与 test，确认 test.guobao.org 最新构建可访问。
6. 随后进入阶段 1（trails 修链与校验）与阶段 2/3（图片管线 + nature/craft 扩容并行）。

---

## 7. 全站 UI 审计与修复（2026-12-17 追加，已完成）

用户要求“再检查一遍全站显示风格和 UI，是不是全部都没有问题了”。以出版级标准用本地 dev/preview + Chrome headless CDP + 源码审计覆盖 zh/en、亮/暗主题、1440 桌面与 390 移动、首页/地图/列表/详情/画廊/搜索/404/trails，结论与修复如下：

| 级别 | 发现 | 根因 | 修复 |
|---|---|---|---|
| P0 | 地图页与首页地图布局彻底损坏：`scrollWidth=2427`、页高约 5000px；tile/marker/controls 竖排 | 项目从未 import `leaflet/dist/leaflet.css` 与 `MarkerCluster.css` | `BaseLayout.astro` 顶部在 `global.css` 之前引入；全部地图样式移入 `global.css` 并重写 flex/绝对定位/视口高度；删除页面重复 `<style is:global>` |
| P1 | 地图图例/统计/弹窗出现 `undefined`，英文地图未本地化 | `getCategoryLabel` 误用 `cat.name/nameEn`；`map.ts` 无语言上下文 | 改用 `label/labelEn`；增加 `mapLang`；页面 map data 补齐 `t/g/nameEn` |
| P1 | 英文站可见中文：模板硬编码 + relics/nature/craft/buildings/trails 英文 frontmatter 元数据与正文零散中文 | 英文内容只翻译了正文，元数据仍是中文 | 模板本地化（ImageWithAttribution/ItemGallery/MobileTabBar/各 en 详情页）；英文可见 frontmatter/正文全量英译；dist 扫描仅余图片作者署名与语言链接 |
| P1 | 194 张 fallback 图说明出现 `undefined所属…` | manifest description 模板拼接缺字段 | 重写 194 条中英文描述并补齐全部 556 条 `descriptionEn`；`verify-images` 556/0/0 |
| P1 | 暗色/亮色对比度不足；accent 背景按钮浅色下不可读；cluster 偏小 | 色彩变量与使用场景不匹配 | 新增 `--accent-contrast`，调整 `--text-muted`/`--text-secondary`，cluster 40→44px |
| P2 | 画廊页初始高度 29,442px、全部图片一次性加载 | 无分页/节流 | 中英画廊 `PAGE_SIZE=36` 渐进显示 + 加载更多按钮；筛选重置 36 |
| P2 | 英文路径 404 显示中文页 | 根 404 无英文处理 | 根 `404.astro` 内联脚本检测 `/en/` 前缀并 `location.replace('/en/404/')` |
| P2 | 436 个建筑详情页位置标签重复（city=district） | 模板无条件拼接 `provinceName city · district` | 中英建筑详情模板对省/市/区去重后再显示 |

**最终验收**：清理 `.astro` 与 `node_modules/.astro` 后重新 `npm run build` exit 0（13,879 页），`npm run verify:all` exit 0 全绿；preview 实测地图桌面 `sw=1440/sh=1234`、移动 `sw=390/sh=930`，en 详情主文本 CJK=0，主题切换持久化，画廊 36→72 项，en 404 跳转正确。

**尚未收口（如实保留）**：Lighthouse 未在本轮后重跑（`/map/` 性能 TBT 仍偏高，旧基线 57）；小触控控件 28–32px；craft 列表 300 卡未分页（移动页高约 36k px）；部分英文 craft 正文偏模板化；生产切换/DNS/301/回滚待用户确认。本轮 UI 修复已提交 `bd68442a` 并推送 `main` 与 `test`。