# HANDOFF.md · 国宝地图（guobao.org）项目 · AI 交接文档

> 最后更新：2026-12-28  
> 当前代码基线：`c85707a4` + 出版级提交 `6f565d3e` + CI 修复提交 `be1e400d`（`be1e400d` 已推 `main:test`，Actions run `52221626367` build 与 deploy-test 均 success）  
> 测试主站：`https://test.guobao.org/`（14,351 页，已上线并完成出版级部署复核；首页、8 个关键内容页、sitemap 14,350 条均 200）；8 个三级域名分站均 200。  
> 生产 `guobao.org`：仍由旧仓库 `guobaoorg/www` 提供，**未切换，勿在未获用户明确确认前改动**。  
> 最新完整报告：`reports/PUBLICATION-ACCEPTANCE-2026-12-28.md`（2026-12-28 出版级验收）；项目总结：`PROJECT-SUMMARY.md`（2026-12-28，v3.2）；内容标准：`CONTENT-STANDARD.md` v1.2；部署细节：`DEPLOYMENT.md` v4。

**2026-12-28 非国保出版级达标完成态（取代下方旧进度口径）**

- `NONBUILDING-PUBLICATION-PLAN.md` v1.0 的 12 项最终判定清单已全部完成并勾选；**5,469 条国保建筑重做尚未启动**。
- 内容：relics 415、nature 100、craft 300、trails 49 组中英双语全部达标；CMA 110 条与 craft 180 条中英文重写；290 条 100% 二轮复读、115 条 20% 抽检全部通过（整句复读 0）；6 策展专题 57 引用 + 8 路线引用无坏引用。
- 图片：780 张，`verify-images` 0 fail / 0 warn；`activeMissingImages` 0；36 条走无图终审（`data/image-waivers.json`）。
- 内容呈现：nature / craft / trail 六套中英文模板补齐可见“参考来源”块；修复来源长 URL 移动端溢出；手机 375 / 平板 768 / 桌面 1440 共 40 页 × 3 = 120 项实测通过，36 张代表截图存 `.deploy/ui-final/`。
- 门禁：`npx astro check` 0 error / 0 warning / 22 hints；`npm run build` 14,351 页 exit 0；`npm run verify:all` 全绿（590,169 条站内链接、SEO 0 冲突、a11y、预算、深度审计阻断全 0）。
- 部署验证：`be1e400d` → `main:test`，Actions run `52221626367` build 与 deploy-test 均 success；`test.guobao.org` 首页与 8 个关键内容页、sitemap 14,350 条及 8 个三级域名分站线上复核 200；详见 `reports/PUBLICATION-ACCEPTANCE-2026-12-28.md` 第五节之二。
- 生成器与过程脚本在 `.deploy/`（gitignore）：`gen-cma-v2.mjs`、`gen-cma-en-v2.mjs`、`gen-craft-v3-zh.mjs`、`gen-craft-v3-en.mjs`、`second-pass-review.mjs`、`final-ui-accept.mjs`；备份在 `.deploy/backup-*`。
> 全站体验提升（`SITE-OPTIMIZATION-PLAN.md` v1.0，M0–M4）：WP-01..WP-11 全部完成并收口。M0 基线已冻结（`reports/ui-baseline-2026-12-24.md`、`.deploy/ui-baseline/` 25 张截图、`reports/lighthouse-baseline-2026-12-24-*.json`，均基于 `907f5226`）。最终验收：`npm run build` **14,351 页** EXIT=0；`npm run verify:all` 全绿（590,169 条站内链接、SEO 14,351 HTML、`verify:a11y`、`verify:ui-budget`）；`npx astro check` 0 error / 0 warning / 22 hints；axe 52 次扫描 0 serious/critical（`reports/ui-audit-m4.md`、`reports/a11y-audit.md`）。Lighthouse 复测（`reports/lighthouse-2026-12-24.md`）：移动端 8 页 Performance 全部 **100**、Accessibility 全部 100、SEO 全部 100、Best Practices 除 `/map/` 96（唯一失败项为第三方 Esri 瓦片 `image-size-responsive`，桌面端同页 100）外全部 100；LCP 最大 1.9s（`/map/` 1.7s）、CLS 最大 0.017；桌面端 8 页 Performance 98–100。改动已提交并推送 `ssh-origin main:test`，GitHub Actions 构建校验与 `test` 部署成功，`test.guobao.org` 与 8 分站线上抽查均 200。

---

## 0. 一分钟上手

```powershell
cd C:\Users\yuyan\Desktop\guobao

npm run build          # prebuild（坐标/密钥/搜索索引/图片台账/MapLibre worker/CNAME）→ astro build → dist/（14,347 页；约 5–10 分钟）
npm run preview        # 本地预览 dist（默认 http://localhost:4321，用完关掉，别长时间占用 dist）
npm run verify:all     # 迁移 + 内容质量门 + trails + images + routes + SEO 全套校验
```

**项目一句话**：把旧站“国保地图 guobao.org”（5,469 条全国重点文物保护单位）重构成 Astro 5 全静态双语站，品牌名 **国宝地图**；主站 + relics / nature / craft 三个内容分站在同仓库路径分区；首页为全屏 MapLibre 卫星地球，可连续放大到 20 级街区影像；另有 8 个独立三级域名内容/图片分站。

**最新完成态（2026-12-18 基线，2026-12-24 复查）**

- 内容升级 `CONTENT-UPGRADE-PLAN.md` 阶段 0–6 已完成并全量验收。
- 首页连续缩放修复已上线：由 Three.js 单纹理 + Leaflet z18 覆盖层改为 **MapLibre GL JS 6.22.0 Globe projection + Esri World Imagery 单画布连续缩放（全球 → z20）**。
- 当前数字：published **6,284**（relics 415 = 国内 195 + 海外 220 / nature 100 / craft 300 / buildings 5,469）；trails **49**（zh/en 各 49）；双语 Markdown **12,666** 个；图片 **780**（三站覆盖 779/815 ≈ 95.6%，缺图 36 条 `pending-review`）；6 个策展专题；14,347 页；站内链接 314,540 全部通过；标题/描述重复组 0。
- 最新构建与 `verify:all` 全部通过；CI 最新 `main` run `50225640419`、`test` run `50225650497` 均 success。
- 测试主站与 8 个分站（sites / relics / nature / craft / sitesimg / relicsimg / natureimg / craftimg）2026-12-24 全部 200；relicsimg 381 图、natureimg 100 图、craftimg 299 图、sitesimg 0 图。

---

## 1. 用户已确认的硬规则（不要推翻）

| # | 规则 | 备注 |
|---|---|---|
| 1 | **Astro 5 全静态 SSG**，不用 Vue/React | 旧 Vue 在 `legacy-vue/`，旧站在 `old/`；都只读归档，不要动 |
| 2 | **内容 = Markdown，中英分仓**：`src/content/zh/**` 与 `src/content/en/**`，同 id 互链 | 英文是重写不是直译（但目前部分 nature/craft 英文仍可继续打磨） |
| 3 | **坐标不进 Markdown** | 单独加密 `data/coordinates.enc.json`（建筑 5,469）与 `data/site-coordinates.enc.json`（三站 815），前端运行时 Web Crypto 解密；仓库里不能出现明文经纬度 |
| 4 | **根路径中文、`/en/` 英文** | `prefixDefaultLocale: false`；`localePath(path, lang)`；`build.format: 'directory'` 不要改回 `file` |
| 5 | **没有人工核验** | 用户明确要求全部由 AI 完成、用多维度自验证脚本保证质量；不要让用户逐条复核 |
| 6 | **测试前缀优先** | 所有开发验证走 `test` 分支 → `test.guobao.org`；`guobao.org` 生产旧站未切换，改动生产配置必须用户确认 |
| 7 | **首页是全屏卫星地球** | Esri World Imagery；须从全球**连续**放大到街区级（z20，能看到房屋/车辆），不能出现视图跳变/覆盖层切换；四主题（建筑/文物/自然/技艺）+ 年代两层筛选浮在图上 |
| 8 | **图片只认免费商用真实图片** | Wikimedia Commons（CC0/PD/CC BY/CC BY-SA）+ 博物馆 Open Access 等；拒绝 NC/ND；每张图必须有作者、来源、许可、署名与详细可检索台账（规避法律风险）；宁缺毋滥，不用无关图/AI 图冒充 |
| 9 | **出版级质量** | 内容、UI、多语言、暗色模式、移动端适配都要尽量做到最好 |
| 10 | **本地优先与极简交付** | 网站/内容任务只改本地内容与图片，不生成 ZIP、不写飞书、不做多余过程报告；按轮次推进时不要每轮全量审计/打包，只在里程碑或明确要求时执行构建/部署；长期记忆偏好见 `mem://preference/p1_AQAXJxwcsaA`、`mem://preference/p1_AQF6TeUvh6Q` |
| 11 | **不做的事** | 不做猜保小游戏、省保；北京故宫图片不能当免费图源（收费且限制 AI/数字展示）；不要未经确认大改设计系统/站点矩阵/命名 |

---

## 2. 当前状态数字速查

| 项目 | 数值 / 事实 |
|---|---|
| 当前分支 / HEAD | `main` @ `c85707a4` + 2026-12-28 非国保出版级达标提交；推送 `ssh-origin main:test` 后远端 `test` 同步 |
| 本地 `test` 分支 | 旧引用（behind），**别直接推本地 test**；用 `git push ssh-origin main:test` |
| 页面总数 | 14,351 HTML |
| 内容条目 | buildings 5,469 / trails 49 / relics 415 / nature 100 / craft 300（均 zh+en） |
| published 质量门 | 6,284 条全部 pass；trails 49 zh / 49 en（12 zh + 12 en cross）0 fail 0 warn |
| 图片 | manifest 780 张；`bySite`：relics 381、craft 299、nature 100；coveredItems 779 / missingItems 36 |
| 图片许可 | CC0 313、Public Domain 71、CC BY-SA 4.0 241、CC BY-SA 3.0 69、CC BY 4.0 25、CC BY 2.0 18、CC BY-SA 2.0 17、CC BY 3.0 14、CC BY 2.5 8、CC BY-SA 2.5 4 |
| 图片风险 | low 448 / low-medium 331 / medium 1 |
| 海外馆藏 | 220 件：Cleveland 160 + AIC 50 + Met 10；新增 110 件类型：书画 36 / 瓷 38 / 青铜 21 / 金 2 / 玉 6 / 漆 1 / 竹木 6 |
| 策展专题 | 6：overseas-museums 12 / five-kilns 11 / jiangnan-gardens 10 / grottoes 7 / tea-culture 10 / silk-road 7 |
| 路线 | 49 条；新增 6 条：five-kilns、jiangnan-gardens、grotto-art-corridor、silk-road、huizhou-villages、beijing-axis |
| 坐标加密 | 建筑 5,469 + 三站 815；AES-256-GCM |
| 搜索索引 | 12,666 条（`public/search-index.json`，gitignore，prebuild 生成） |
| 地图 JSON | `public/data/map-zh.json` ~1.31MB / `map-en.json` ~1.64MB（构建生成，gitignore） |
| 线上站点 | test 主站 + 8 分站全部 200 |

---

## 3. 最近里程碑与提交

| 提交 | 说明 |
|---|---|
| `907f5226` | **最新**：首页改 MapLibre 连续卫星地球（全球至 z20 无跳变）；移除 three 依赖；新增 `public/vendor/maplibre-gl-worker.js`；清理 `HomePage.astro` 旧 `#globeSatellite` 覆盖层 |
| `5b42740b` | 记录 2026-12-18 内容升级验收与 test 部署 |
| `a501ecac` | CI 修复：`prebuild-geo.mjs` 自动跑 `build-image-ledger.mjs`，保证干净 CI 有 `/data/image-ledger.*` |
| `dd8eafb7` | 内容升级阶段 0–6：relics 415、780 图、6 策展专题、地图性能优化、fact card/related items、trails 49 |
| `e451f58c` | 107 条海外文物条目重写（zh/en） |
| `3a434378` | 新增 110 件海外馆藏、博物馆坐标地图融合、街区卫星缩放 |
| `8ef451fc` | 首页改全屏旋转 Esri 卫星地球 + 四主题/年代选项 |
| `b162c8e4` | 网站更名“国宝地图”，首页以全屏地图为主 |
| `5db49378` | 8 个三级域名分站上线 |
| `bd68442a` / `cfd220d6` / `65c22350` | 2026-12-17 之前：全站 UI 审计、内容出版级完成、556 图基线 |

**2026-12-18 首页地球改造要点（必读）**

- 文件：`src/islands/globe.ts`（重写）、`src/components/HomePage.astro`（清理旧 satellite overlay + 增加 `.globe-stage .globe-map` 全屏样式）、`scripts/prebuild-geo.mjs`（复制 worker 步骤）、`package.json`（`maplibre-gl` 替换 `three`）。
- MapLibre 6.22.0：`projection: { type: 'globe' }`；Esri 瓦片 `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}`；`maxZoom: 20`（源 maxzoom 19）。
- 关键修复：MapLibre 6.x 的默认 worker 路径按 `import.meta.url` 推断，Vite 分包后找不到 worker → 地图加载超时。必须在 `new maplibregl.Map` 前 `maplibregl.setWorkerUrl('/vendor/maplibre-gl-worker.js')`；worker 文件由 `prebuild-geo.mjs` 每次从 `node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs` 复制到 `public/vendor/maplibre-gl-worker.js`（已提交）。
- 初始适配：`globeRadiusZoom1 ≈ 145.42`（1440×900 实测）；`desiredR = 0.44 * Math.min(w,h)`；`fitZoom = 1 + log2(desiredR / globeRadiusZoom1)`；`desiredR` 等逻辑在 `globe.ts` 顶部 `calcFitZoom`。
- 滚轮速率：MapLibre 默认 1/450 太慢，已 `map.scrollZoom.setWheelZoomRate(1 / 160)`；实测 40 次滚轮 2.45 → 20.00，逐级连续无跳变。
- 交互：四主题 GeoJSON 源 + circle 点/光晕；年代 `setFilter(['==',['get','eraIdx'],idx])`；`queryRenderedFeatures` 8px 命中；同址约 5km 合并 popover；tooltip、按钮缩放/重置、自动旋转（仅接近全球视角、空闲 2800ms）、resize 保持相对缩放、移动端/英文均支持；WebGL 失败回退 `showFallback()`。
- 旧覆盖层 DOM `#globeSatellite`、`#globeSatelliteMap`、`#globeSatelliteBack` 与 `.globe-satellite` CSS 已删除，**不要恢复**。
- DEV-only 调试钩子：`if (import.meta.env.DEV) (window as any).__globeMap = map;`；生产构建会剔除（线上 `hasDebug: false`）。

---

## 4. 目录 / 文件地图（改什么看哪里）

| 目标 | 文件 / 目录 |
|---|---|
| 首页（地球 + UI 浮层 + 脚本入口） | `src/components/HomePage.astro`、`src/islands/globe.ts` |
| 首页旧纹理 fallback 背景 | `public/textures/esri-world-imagery-4096.webp`（`HomePage.astro` fallback CSS 还在引用，保留） |
| 地图页 `/map/`（Leaflet） | `src/islands/map.ts`、`src/pages/map.astro`、`src/pages/en/map.astro`、`src/utils/map-data.ts` |
| 地图 JSON 拆包 | `src/pages/data/map-zh.json.ts`、`src/pages/data/map-en.json.ts` → 输出 `/data/map-{zh,en}.json` |
| 搜索 | `src/islands/search.ts`、`scripts/build-search-index.mjs` |
| 内容 schema（8 collection） | `src/content/config.ts` |
| 内容 loader（frontmatter + `##` → `sections`） | `src/content/loader.ts` |
| 内容文件 | `src/content/{zh,en}/{buildings,trails,relics,nature,craft}/` |
| 策展专题配置 | `src/data/curations.json`；组件 `CurationPage.astro` / `CurationIndex.astro`；页面 `src/pages/curation/**` 与 `en/curation/**` |
| 详情页事实卡 / 相关条目 | `src/components/FactCard.astro`、`RelatedItems.astro`；`scripts/build-relations.mjs`；`data/relations.json` |
| 图片组件 / 台账 | `ImageWithAttribution.astro`、`ImageLedger.astro`、`image-ledger.astro`、`en/image-ledger.astro` |
| 图片数据 | `data/image-manifest.json`、`data/image-ledger.json`、`public/images/**`、`scripts/build-image-ledger.mjs`、`scripts/ingest-image.mjs` |
| 坐标加密 | `scripts/extract-coordinates.mjs`、`extract-site-coordinates.mjs`、`inject-geo-key.mjs`；`src/utils/geo-key.ts`、`geo-decrypt.ts`、`geo-parts/*` |
| prebuild 入口 | `scripts/prebuild-geo.mjs`（坐标 → 密钥 → 搜索索引 → 图片台账 → MapLibre worker → CNAME → 三站坐标 → 自检） |
| 全套验证 | `scripts/verify-migration.mjs`、`verify-content.mjs`、`verify-trails.mjs`、`verify-images.mjs`、`verify-routes.mjs`、`verify-seo.mjs` |
| 分站构建/部署 | `scripts/build-subsites.mjs`、`scripts/deploy-subsites.mjs`、`.deploy/subsites/`（gitignore） |
| CI | `.github/workflows/deploy.yml` |
| 身份/密钥文件（不进 git） | `data/.geo-key`、`data/coordinates.enc.json`、`data/site-coordinates.enc.json`、`public/data/`、`public/search-index.json`、`public/CNAME` |
| 文档 | `PROJECT-SUMMARY.md`（总报告）、`HANDOFF.md`（本文）、`CONTENT-STANDARD.md`、`DEPLOYMENT.md`、`CONTENT-UPGRADE-PLAN.md`、`OVERSEAS-COLLECTION-PLAN.md`、`reports/content-audit.md`、`reports/IMAGE-LEDGER.md` |

---

## 5. 路由与数据端点

中文根路径，英文加 `/en`；`build.format: 'directory'` 必须保留。

| 中文路径 | 英文路径 | 说明 |
|---|---|---|
| `/` | `/en/` | 首页：MapLibre 连续卫星地球 + 主题/年代筛选 |
| `/map/` | `/en/map/` | 完整地图页（Leaflet + markercluster，懒初始化，JSON 拆包） |
| `/search/` | `/en/search/` | Fuse.js 搜索 |
| `/building/{省}/{slug}/` | `/en/building/{省}/{slug}/` | 5,469 × 2 |
| `/trail/` `/trail/{id}/` | `/en/trail/...` | 49 × 2 |
| `/relics/` `/relics/{id}/` | `/en/relics/...` | 415 × 2（含海外馆藏） |
| `/nature/` `/nature/{id}/` | `/en/nature/...` | 100 × 2 |
| `/craft/` `/craft/{id}/` | `/en/craft/...` | 300 × 2 |
| `/province/{id}/`、`/city/{省}/{市}/`、`/tag/{tag}/` | `/en/...` | 聚合页（列表只用中文 collection 生成，避免重复页） |
| `/eras/`、`/categories/`、`/gallery/` | `/en/...` | 索引/画廊（画廊 36 项渐进加载） |
| `/curation/`、`/curation/{slug}/` | `/en/curation/...` | 6 个策展专题 |
| `/image-ledger/` | `/en/image-ledger/` | 图片版权台账页面 |
| `/data/map-zh.json`、`/data/map-en.json` | — | 地图页数据（拆包后） |
| `/data/image-ledger.json`、`/data/image-ledger.csv` | — | 图片台账线上数据 |
| `/vendor/maplibre-gl-worker.js` | — | 首页地球 worker（prebuild 同步） |
| `/404/` | `/en/404/` | 英文 404 由根 404 脚本自动 redirect |

**路由陷阱**：
- 英文 catch-all 用 `[...id].astro`；单段 `[id]` 不能含斜杠。
- 每个 catch-all 的 `getStaticPaths` 返回英文路径要显式加 `en/` 前缀。
- 省份/城市/标签列表集合只用中文 collection 生成。

---

## 6. 内容生产、校验与图片台账

### 6.1 内容集合模型

| collection | 条目（中英各） | 主要字段 / sections | 备注 |
|---|---:|---|---|
| buildings | 5,469 | `id name province provinceName city district category era batch tags contentStatus` + sections(desc/hist/arch/feat) | 阶段 4 已全量 published；**国保建筑专项未做**（英文 1,193 条开头复用；无配图）；v1.1 `opening_reused` 门不覆盖建筑 |
| trails | 49 | `id title subtitle type icon color description stopCount` + sections(desc/route) | 43 旧 + 6 新；6 条新路线 1500–2200 字未达 2500 字目标 |
| relics | 415 | `id name era category museum province provinceName batch protection excavation tags confidence contentStatus sources` + sections(简介/历史/本体/价值) | 国内 195 + 海外 220 |
| nature | 100 | `id name nameEn scientificName category protection iucn distribution province provinceName tags confidence contentStatus sources` + sections | — |
| craft | 300 | `id name category subCategory level batch origin province provinceName inheritor tags confidence contentStatus sources` + sections(简介/历史渊源/技艺流程/文化价值) | 部分英文正文仍可精修 |

- `CONTENT-STANDARD.md` v1.1：结构 / 反模板 / 具体性 / 事实一致 / 双语 / 坐标 / 图片合规 7 维；`verify-content --gate` 要求所有 published 全 pass（目前 6,284）。
- 修改 frontmatter `name` 等后如页面仍显示旧值：删除 `.astro` 与 `node_modules/.astro` 缓存再 build。
- 改内容名称/分类后的推荐重建顺序：`node scripts/build-image-ledger.mjs` → `node scripts/build-curations.cjs` → `node scripts/build-relations.mjs` → `npm run build`。
- **禁止重跑** `.deploy/overseas/expand-v3.mjs`：会覆盖 22 条手工补写段与 4 个改名（`cma-95208` 任预山水图 / `cma-159099` 多乳博局式镜 1995.295 / `cma-159102` 多乳博局式镜 1995.298 / `cma-131794` 汉青釉壶；另有 `cma-103701` 阴刻唐草文皿）。
- 数据源：`data/fact-reference.json`、`data/museum-coordinates.json`、`data/relations.json`、`src/data/curations.json`。

### 6.2 图片与版权台账

- 780 张图，全部免费商用许可；统计：CC0 313 / Public Domain 71 / CC BY-SA 4.0 241 / CC BY-SA 3.0 69 / CC BY 4.0 25 / CC BY 2.0 18 / CC BY-SA 2.0 17 / CC BY 3.0 14 / CC BY 2.5 8 / CC BY-SA 2.5 4。
- 风险：low 448 / low-medium 331 / medium 1；缺图 36 条（`missingImages`，pending-review），覆盖 relics/nature/craft 815 条中的 779 条（95.6%）；buildings 图片 0（sitesimg 0 图为诚实说明页）。
- 图片生成：每图 480/800/1600 WebP；`data/image-manifest.json` 是主清单；`data/image-ledger.json` 是台账；`public/data/image-ledger.{json,csv}` 与 `reports/IMAGE-LEDGER.md` 由 `scripts/build-image-ledger.mjs` 生成，**已接入 `prebuild-geo.mjs`**（CI 干净环境必需）。
- 台账规则：拒绝 NC/ND/带水印图库图；每张需来源页、作者、许可、署名；争议按 `manifestId` 下线；找不到合规图就留 missing，不用无关图/AI 图。
- 发布/更新图片：`scripts/ingest-image.mjs`/图片管线见 `scripts/`；`verify-images` 需 0 fail 0 warn。

---

## 7. 坐标加密方案（红线）

```text
data/.geo-key（64 位 hex，不进 git）
  → inject-geo-key.mjs：拆 4 段 + 变换 → src/utils/geo-parts/{palette-nums,era-order,zoom-cfg,cat-icons}.ts
  → extract-coordinates.mjs：建筑 5,469 条 → data/coordinates.enc.json（AES-256-GCM）
  → extract-site-coordinates.mjs：三站 815 条 → data/site-coordinates.enc.json（AES-256-GCM）
  → prebuild-geo.mjs 复制到 public/data/ → dist/data/
浏览器：fetch 加密 JSON → geo-key.ts 拼装密钥 → geo-decrypt.ts Web Crypto 解密 → 地图/地球标点
```

- `extract-coordinates.mjs` 与 `migrate-to-new-format.mjs` 必须共用 `scripts/lib/slug.mjs`（`slugify` + `dedupeSlug`），保证内容 id 与坐标 id 严格对齐（已校验 5,469↔5,469；三站 815↔815）。
- 严禁把 lng/lat 写进 Markdown/HTML/提交文件；`dist/` 里不能出现明文经纬度；`.gitignore` 已覆盖 `data/.geo-key`、`*.enc.json`、`public/data/`、`public/search-index.json`、`public/CNAME`、`dist/`、`.astro/`。
- 威胁模型是防顺手抓取/搜索引擎/明文仓库，不是防专业逆向；用户已接受，不要过度设计。

---

## 8. 首页地球与地图页操作/排障

### 8.1 首页地球（`src/islands/globe.ts`）

- **不要改回** Three.js 单纹理球体 + Leaflet 覆盖层方案。
- 入口 DOM 在 `HomePage.astro`：`#globeApp`、`#globeStage`、`#globeLoading`、`#globeFallback`、主题按钮 `.globe-theme`、控制 `#globeZoomIn/#globeZoomOut/#globeReset/#globeRotate`、年代面板 `#globeEraPanel/#globeEraSelected/#globeEraHint/#globeEraReset/#globeEraPrev/#globeEraNext/#globeEraRail`、`#globeTooltip`、`#globePopover`。
- 坐标数据：`/data/coordinates.enc.json`（建筑）+ `/data/site-coordinates.enc.json`（三站），运行时解密；四主题分别构建 GeoJSON source：`globe-sites-{halo,dot}`、`globe-relics-{halo,dot}`、`globe-nature-{halo,dot}`、`globe-craft-{halo,dot}`。
- 主题/年代：`setTheme` 更新 layer visibility；`applyEraFilter` 对当前主题两层 `setFilter`；nature/craft 禁年代（显示分布地说明）。
- 缩放：MapLibre 原生 wheel + 手势；`scrollZoom.setWheelZoomRate(1/160)`；`maxZoom: 20`；`minZoom` 为 `fitZoom - 0.9`（下限 0）；重置 `flyTo` 回 `[104,35]` + `fitZoom`。
- Worker：`maplibregl.setWorkerUrl('/vendor/maplibre-gl-worker.js')`；`public/vendor/maplibre-gl-worker.js` 必须存在且构建前由 prebuild 复制最新版本（若升级 maplibre-gl 版本，记得同步 worker）。
- 验证脚本（`.deploy/pptr/` 有 puppeteer-core 脚手架，不入 git）：
  - dev 链接 `http://127.0.0.1:4322` 或 `astro preview` 4323；生产包测试可用 `https://test.guobao.org/`。
  - Chrome 在 `C:\Program Files (x86)\Google\Chrome\Application\chrome.exe`。
  - **实测注意**：Chrome 走系统代理 `127.0.0.1:7890` 访问 `server.arcgisonline.com` 会被 403（黑球/CORS 报错）；给 puppeteer 加 `--no-proxy-server` 或让浏览器绕过该域名即可（直连实测 34 tiles 200 / 0 errs）。不要误判为代码 bug。
- 旧 `#globeSatellite` 覆盖层与 `three` 依赖已移除；`public/textures/esri-world-imagery-4096.webp` 仅用于 fallback 背景，不要删。

### 8.2 `/map/` 地图页

- 仍用 Leaflet + markercluster（`src/islands/map.ts`）；数据通过 `/data/map-{zh,en}.json` 懒加载；首页不再导入 Leaflet 覆盖层。
- Leaflet 样式已按 WP-09 从 `BaseLayout.astro` 拆出，仅在 `/map/` 与 `/en/map/` 页面引入（首页不再加载；预算脚本有回归检查）。若新增地图页面，必须在该页 import `leaflet/dist/leaflet.css` 与 `leaflet.markercluster/dist/MarkerCluster.css`。
- 地图外壳由纯函数 `src/utils/map-shell.ts`（`renderMapShell`）生成：`map.astro` / `en/map.astro` 首屏 SSR 直出（含 `.map__poster` 海报），`src/islands/map.ts` 检测到已有 `.map-page` 时直接接管、不重建 DOM。勿把外壳改回仅客户端渲染，否则移动端 LCP 会从 1.7s 退化到 3.6s+。
- `/map/` ARIA/键盘/图例/统计本地化已完成；Lighthouse 复测结果见 `reports/lighthouse-2026-12-24.md`（移动端 P/A/BP/SEO = 100/100/96/100，桌面 100/100/100/100）。

---

## 9. 部署与凭据（不要泄露 token）

### 9.1 远端与推送

- 本地 root：`C:\Users\yuyan\Desktop\guobao`；`origin` 为 HTTPS（push 403 权限问题）；日常用 `ssh-origin`：`ssh://git@ssh.github.com:443/guobaoorg/guobao.git`。
- 凭据文件：`C:\Users\yuyan\Desktop\gh_api_env\guobao.org.env`，含 `GH_DOMAIN`、`GH_ACCOUNT`、`GH_TOKEN`（不要 `cat`/打印 token；脚本读取即可）。
- SSH key：`C:\Users\yuyan\Desktop\gh_api_env\guobao_deploy_ed25519`；known_hosts：`C:\Users\yuyan\Desktop\gh_api_env\guobao_known_hosts`；ssh.exe 在 Git MinGit 目录（见 `PROJECT-SUMMARY.md` §7.1）。
- 推送命令：

```powershell
$env:GIT_SSH_COMMAND = '"C:\Users\yuyan\AppData\Local\Microsoft\WinGet\Packages\Git.MinGit_Microsoft.Winget.Source_8wekyb3d8bbwe\usr\bin\ssh.exe" -i "C:\Users\yuyan\Desktop\gh_api_env\guobao_deploy_ed25519" -o UserKnownHostsFile="C:\Users\yuyan\Desktop\gh_api_env\guobao_known_hosts" -o StrictHostKeyChecking=no'
git push ssh-origin main:main
git push ssh-origin main:test
```

- **重要**：本地 `test` 分支落后远端 111 个提交，别直接推它；用 `main:test` 同步远端 test。
- 最新推送 `907f5226` 后，main run `50225640419` success；test run `50225650497`（build + deploy-test）success。
- CI workflow：`push main/test` → build（verify-migration + verify-content --gate + npm run build）→ 仅 test 执行 deploy-test；Secrets `GEO_KEY`（main）与 `GEO_KEY_TEST`（test）已配置；`prebuild-geo.mjs` 自动生成图片台账与 worker，不要破坏。

### 9.2 三级域名分站

```powershell
npm run build
npm run subsites:build
npm run subsites:deploy    # 幂等；首次需专用 deploy key；key 在 C:\Users\yuyan\Desktop\gh_api_env\subsites_deploy\<repo>_ed25519(.pub)
```

- 8 个分站：`sites`、`relics`、`nature`、`craft`、`sitesimg`、`relicsimg`、`natureimg`、`craftimg`；由 `.deploy/subsites/<repo>/` 推送至各自仓库 `main`（已是 GitHub Pages legacy 静态产物）。
- 最近只重建了 7 个（relics/nature/craft + relicsimg/natureimg/craftimg/sitesimg）；`sites` 保持旧部署（5,469 建筑未改）。图片站 JSON 条数：381 / 100 / 299 / 0。
- 主站跨站链接当前默认 `https://test.guobao.org`；切生产时用 `SUBSITE_MAIN_ORIGIN=https://guobao.org` 重建并推送。
- 图片分站不要频繁 force push（大文件多）；Cloudflare 缓存旧 404 可加 `?v=` 刷新。

### 9.3 生产切换清单（未获确认不要做）

- [ ] 用户明确确认后：新仓库 Pages 自定义域名改 `guobao.org` + HTTPS enforce；workflow 增加 main 部署 job
- [ ] Cloudflare DNS `guobao.org` 指向新 Pages；分站 cross-link 改生产域名并重建
- [ ] 停用/归档 `guobaoorg/www` 旧站
- [ ] 提交 sitemap 到 Google/Bing/百度，监控 404/索引
- [ ] 现有旧站 `guobao.org` 与 `guobaoorg/www` 仍未改动

---

## 10. 提交前检查清单

```powershell
git status --short                  # 确保不包含 .geo-key / *.enc.json / public/data / dist / .deploy
npm run verify:all                  # 期望：6284 pass; trails 49/49 0 fail; images 780 0 fail; routes 314540; SEO dup 0
npm run build                       # 期望：14,347 pages（约 5–10 分钟）
# 如改动首页/地球：用 dev 或 preview + puppeteer 验证，再 push main:test 等 CI
```

- 改动首页后重点验证：MapLibre 连续缩放 2.45→20、无 console error、worker 加载、四主题/年代、点位点击 popover、移动端 390×844、`/en/`。
- 验证线上（test 部署完成后）：`https://test.guobao.org/`、`/vendor/maplibre-gl-worker.js` 200、抽查分站 200。
- 构建后不要留 preview 进程占用 `dist`；`npm run preview` 默认 4321。

---

## 11. 待办优先级（接手后从这里继续）

1. **生产切换（需用户确认）**：`guobao.org` DNS/Pages/HTTPS/CI main 部署/分站链接改生产/归档旧站。未确认前不要动。
2. **国保建筑专项（待用户让做时启动）**：5,469 条建筑内容专项升级（含英文 1,193 条 `opening_reused`）、配图与 `sitesimg` 图片站、关系/专题联动；目前建筑无图片，`sitesimg.guobao.org` 是 0 图说明页。
3. **36 条缺图 `pending-review`**：见 `data/image-ledger.json` 的 `missingImages`；继续找可核验免费商用且直接相关的真实图片并走 `ingest-image`/manifest；宁缺毋滥。
4. **Lighthouse / 性能复测**：已随全站体验提升完成并入库：`reports/ui-baseline-2026-12-24.md`（M0 基线）、`reports/lighthouse-2026-12-24.md`（M4 复测）；后续大改后按 `DEPLOYMENT.md` §4 重跑 `.deploy/ui/run-lighthouse.mjs` 做回归。
5. **内容精修**：6 条新路线补到 2,500 字以上；海外新增 110 条中文降低数据驱动感；nature/craft 部分英文去模板化。
6. **分站同步**：任何主站内容/路由/图片变化后，按需重建对应内容分站与图片分站（至少 7 个；sites 在建筑未动时不动）。
7. **文档口径**：`DEPLOYMENT.md`、`MASTER-PLAN*.md` 中仍有历史数字（relics 195、trails 43、556 图等），以 `PROJECT-SUMMARY.md` 与本文为准；后续顺手同步。

---

## 12. 踩坑记录（省时间）

| 坑 | 表现 | 解法 |
|---|---|---|
| **MapLibre worker 404 / 地球黑屏** | 浏览器报 `Worker failed to load`，随后 15 秒“卫星地球加载超时” | 必须在创建 Map 前 `maplibregl.setWorkerUrl('/vendor/maplibre-gl-worker.js')`；prebuild 已自动复制 worker；升级 maplibre 版本后确认 worker 同步 |
| **Esri 瓦片 403（本地代理）** | Chrome 无头/有头均报 CORS/黑球，tile 请求 `ERR_FAILED`；直连正常 | 系统代理 `127.0.0.1:7890` 出口被 Esri 403；测试加 `--no-proxy-server` 或让浏览器绕过 `server.arcgisonline.com`；不是站点代码问题 |
| **MapLibre 默认滚轮太慢** | 每档只放大 0.18 级，到 z20 要 90 次 | `setWheelZoomRate(1/160)`；当前 40 次可从 2.45 到 20 |
| **MapLibre 6.x 无 UMD** | 旧写法 `maplibre-gl.js` 不存在 | 用 ESM `import * as maplibregl from 'maplibre-gl'`，CSS 单独 import |
| **Astro content loader 缓存** | 改了 frontmatter 但 dist 仍旧值 | 删 `.astro` 与 `node_modules/.astro` 后重新 build（dev 用 `.astro`，build 用 `node_modules/.astro`） |
| **Astro 5 loader API** | 旧 `{srcDir, selector}` 报错 | 用 `LoaderContext` + `store.set(...)`；schema 显式声明 `sections` 和 `body` |
| **YAML `#` 注释** | `color: #E65100` 变 null | 颜色值加引号 |
| **旧 Excel 列错位** | PCN/PEN 列实为年代 | 以迁移脚本中已验证列为准（年代 r[2]/[3]、类别 r[4]/[5]…） |
| **Leaflet CSS 缺失** | 地图页元素竖排，页高 5000px | BaseLayout 在 global.css 前 import leaflet CSS + MarkerCluster CSS；别删 |
| **英文页混中文** | 英文 frontmatter/UI 模板出现中文年代/类别/馆名 | 英文 frontmatter 做本地化；图片作者署名保留原名；改 UI 时检查 `/en/` |
| **构建锁 dist** | 本地 preview 进程占住 dist，删除/替换很慢 | 预览完停止进程；Windows 清理大目录可先 robocopy 空目录 /MIR 再 rmdir |
| **`opening_reused` 范围** | 误以为建筑英文已过 v1.1 | `verify-content.mjs` 的 `opening_reused/opening_reused_en` 只对 relics/nature/craft/trails 生效；建筑 1,193 条待专项 |
| **误跑海外脚本** | 重跑 `.deploy/overseas/expand-v3.mjs` 覆盖手工补写/改名 | 禁止随意重跑；如必须，先清理该脚本新增的 ledger 条目与 manifest/图片目录 |
| **分站跨站链接** | 分站指向 test 而非生产 | 生产切换时用 `SUBSITE_MAIN_ORIGIN` 重建；当前 test 验收阶段保持不变 |

---

## 13. 文档权威顺序与何时问用户

**读文档顺序**：`HANDOFF.md`（本文）→ `PROJECT-SUMMARY.md`（当前全貌与数字）→ `CONTENT-STANDARD.md`（内容标准）→ `DEPLOYMENT.md`（部署/凭据/分站）→ `CONTENT-UPGRADE-PLAN.md`（内容阶段状态）→ 需要历史设计依据再看 `REFACTOR-PLAN.md` / `MASTER-PLAN-v4.md` / `OVERSEAS-COLLECTION-PLAN.md`。

**需要先问用户的场景**：
- 是否切换生产 `guobao.org` / 改 DNS / 改 Pages / 动 `guobaoorg/www`；
- 大改站点矩阵、设计系统、品牌命名、导航结构；
- 任何可能影响 `old/`、`legacy-vue/`、`.workbuddy/` 或用户其他项目的操作；
- 图片许可存在争议、需要引入新的非 Wikimedia/Open Access 图源政策。

**不需要问、按既定规则直接做的**：
- 按计划继续内容/图片/UI/地球优化、写文档/台账、运行 verify/build/测试、在 `test` 验收范围内修复 bug；
- 增补合规免费商用图片（走完整台账与许可校验）。

*交接完。先确认当前状态，再动手；保持“test 验收、生产不动、坐标加密、图片合规、出版级质量”五条底线。*