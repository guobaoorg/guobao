# 国宝地图（guobao.org）项目总结报告

> 文档日期：2026-12-28  
> 版本：v3.2（2026-12-28 非国保内容出版级达标收口；基线 `c85707a4` + 出版级提交 `6f565d3e` + CI 前导空行修复 `be1e400d`）  
> 适用读者：项目负责人、后续开发者、接手 AI  
> 配套文档：`HANDOFF.md`（AI 交接文档）、`CONTENT-STANDARD.md`（内容标准 v1.2）、`DEPLOYMENT.md`（部署手册）、`NONBUILDING-PUBLICATION-PLAN.md`（非国保出版级达标计划 v1.0）、`CONTENT-UPGRADE-PLAN.md`（历史内容升级计划）、`OVERSEAS-COLLECTION-PLAN.md`（海外馆藏计划）

---

## 0. 2026-12-28 非国保出版级达标更新

按《国宝地图 · 非国保内容出版级达标计划 v1.0》完成全站除 5,469 条国保建筑（buildings）以外全部内容的出版级收口，**国保建筑重做项目尚未启动**。

- **内容达标**：relics 415/415（国内 195 + 海外 220）、nature 100/100、craft 300/300，中英双语均通过 `verify-content --gate`（0 fail / 0 warn）与 `audit-content-deep --gate`（阻断项全 0）；trails 49 组双语通过。
- **本轮重写与复读**：CMA 文物 110 条中英文独立重写（中文做同义变体降重、英文去除逐句 accession 灌水）；craft 180 条中英文按模式词池重写；290 条 100% 二轮复读通过，整句复读 0；保留内容 20% 抽检 115 条（relics 61 / nature 20 / craft 24 / trails 10）全部通过，抽检发现并修正 2 处英文复读（`aic-28444`、`aic-75574`）。详见 `reports/editorial-review-2026-12-28.md`。
- **图片台账**：780 张图片，`verify-images` 0 fail / 0 warn；`activeMissingImages` 0；36 条无合规图已走无图终审（`data/image-waivers.json`），不再挂 `pending-review`。
- **策展专题**：6 个专题、57 条条目引用 + 8 条路线引用全部有效（坏引用 0），中英文导语/注记/图片 alt 已校对。
- **内容呈现**：给 nature / craft / trail 六套中英文详情模板补齐可见“参考来源”块；修复移动端来源长 URL 导致的横向溢出（`met-39942`）；手机 375 / 平板 768 / 桌面 1440 三端对 20 组中英文内容页（40 页 × 3 = 120 项）做真实浏览器检查并留存 36 张代表截图，详见 `reports/PUBLICATION-ACCEPTANCE-2026-12-28.md`。
- **构建与门禁**：`npx astro check` 0 error / 0 warning / 22 hints；`npm run build` 成功，14,351 页；`npm run verify:all` 全绿（590,169 条站内链接、SEO 重复标题/描述 0、a11y 扫描、体积预算、深度审计全通过）。
- **发布与验证**：`be1e400d` 已推 `ssh-origin main:test`；GitHub Actions run `52221626367` 的 `build` 与 `deploy-test` 均 success；线上复核 `test.guobao.org` 首页与 8 个关键内容页（含 `/trail/beijing-axis/` 中英文“参考来源”块、`/relics/met-39942/` 中英文）、sitemap 14,350 条及 8 个三级域名分站全部 200。首次推送的 run `52220622869` 在 Linux CI 失败，原因是 24 个文件 frontmatter 后有多余空行、Windows CRLF 掩盖差异；`be1e400d` 清理空行并修正 `audit-content-deep.mjs` 的 CRLF 兼容后通过。生产 `guobao.org` 仍保持旧站，未切换。下一阶段可启动 5,469 条国保建筑重做。

---

## 一、执行摘要

**国宝地图**（guobao.org）是一个以中国文化遗产为核心的全静态双语门户：覆盖全国重点文物保护单位、国宝文物（含海外博物馆藏中国文物）、国宝自然、国宝非遗技艺与主题文化路线，并提供全屏卫星地球、交互地图、搜索、策展专题、图片版权台账等功能。

截至 2026-12-24，**内容升级计划（阶段 0–6）与首页连续卫星地球改造均已完成并部署到测试环境 `https://test.guobao.org/`**；主站测试环境与 8 个三级域名分站全部返回 200。生产域名 `guobao.org` 仍由旧站提供，按既定规则**尚未切换**，需用户明确确认后再执行。

### 1.1 核心指标总览

| 指标 | 当前数值 | 说明 |
|---|---|---:|
| 当前代码基线 | `be1e400d` | 2026-12-28 非国保出版级提交 `6f565d3e` + CI 前导空行修复；已推 `main:test`，Actions run `52221626367` 成功 |
| 已发布内容条目 | **6,284** | relics 415 + nature 100 + craft 300 + buildings 5,469；trails 49 单独校验 |
| 中英双语 Markdown | **12,666** 个文件 | 6,333 组条目，中英同 id 对称 |
| 静态构建页面 | **14,351** 页 | `npm run build` 全量输出 `dist/`（+4 个新页面：探索/离线/中英） |
| 图片总量 | **780** 张 | 全部为可免费商用许可并带署名与来源 |
| 三站图片覆盖 | **779 / 815 = 95.6%** | relics/nature/craft 共 815 条；36 条缺图已走无图终审（`data/image-waivers.json`） |
| 图片许可风险分布 | low 448 / low-medium 331 / medium 1 | 依据 `data/image-ledger.json` 自动统计 |
| 策展专题 | **6** 个中英专题 | 共收录 57 个条目引用、8 个路线引用 |
| 主题路线 | **49** 条（中英各 49） | 含 6 条新增主题路线；12 zh + 12 en cross，0 fail 0 warn |
| 密码学坐标数据 | 建筑 **5,469** 条 / 三站 **815** 条 | AES-256-GCM 加密，Markdown 中不出现经纬度 |
| 站内链接校验 | **590,169** 条全部通过 | `verify-routes`（含 `/explore/`、`/offline/` 等新页） |
| SEO 重复标题/描述组 | **0 / 0** | 14,351 个 HTML，详情页 12,666 个 |
| 已上线站点 | **9** 个域名 | 1 个测试主站 + 8 个三级域名分站，2026-12-28 出版级部署后复核全部 200 |
| Lighthouse 复测 | **已完成** | 移动端 8 页 Performance 100、A11y 100、SEO 100、BP 除 `/map/` 96（第三方 Esri 瓦片）外 100；桌面 98–100；详见 `reports/lighthouse-2026-12-24.md` 与 M0 基线 `reports/ui-baseline-2026-12-24.md` |

### 1.2 里程碑时间线

| 日期 | 里程碑 | 关键结果 |
|---|---|---|
| 2026-12-12 | 重构骨架与旧内容迁移 | Astro 5 全静态架构、5,469 条国保建筑迁移、坐标加密、搜索与地图骨架 |
| 2026-12-16 | 质量基建与内容标准 | `CONTENT-STANDARD.md`、`verify-content.mjs` 多维自验证、P0 修复、CI 与 `test.guobao.org` 部署 |
| 2026-12-17 | 全站 UI 审计与分站上线 | 修复地图 CSS、英文元数据本地化、画廊渐进加载、英文 404；8 个三级域名分站上线；首批 110 件海外馆藏上线 |
| 2026-12-17 | 首页改版为“国宝地图” | 首页全屏卫星地球 + 四主题/年代选项；后续追加 110 件海外馆藏（累计 220 件） |
| 2026-12-18 | 内容升级阶段 0–6 完成 | relics 415（国内 195 + 海外 220）、nature 100、craft 300、buildings 5,469、trails 49；780 图；6 策展专题；地图 JSON 拆包；全量验收 |
| 2026-12-18 | 首页地球连续缩放修复 | 由 Three.js 单纹理 + Leaflet z18 覆盖层重构为 **MapLibre GL JS Globe + Esri World Imagery 单画布连续缩放至 20 级**；`three` 依赖移除 |
| 2026-12-24 | 文档更新与线上复查 | 更新项目总结与 AI 交接文档；复查 test 主站与 8 个分站全部 200 |
| 2026-12-28 | 非国保内容出版级达标 | CMA 110 条与 craft 180 条中英文重写、保留内容精修与 115 条抽检、图片无图终审闭环、6 策展专题、内容呈现来源块与移动端溢出修复、三端 120 项检查、最终 build 14,351 页、verify:all 全绿、test 发布 |

---

## 二、项目定位与站点矩阵

### 2.1 产品定位

- **主站**：聚合门户 + 全屏卫星地球首页 + 完整地图 + 搜索 + 建筑详情 + 路线 + 省份/城市/标签/年代/类别索引 + 图片版权台账 + 策展专题。
- **内容分站**：`sites`（国保建筑）、`relics`（国宝文物，含海外馆藏）、`nature`（国宝自然）、`craft`（国宝非遗技艺）。
- **图片分站**：`sitesimg` / `relicsimg` / `natureimg` / `craftimg`，按主题提供合法授权图片瀑布流与 `images.json`。
- **核心原则**：Astro 全静态 SEO 友好、内容出版级、坐标合规加密、图片只用可免费商用真实素材、每个图片带完整可检索版权台账。

### 2.2 当前部署矩阵（2026-12-24 复查）

| 站点 | 域名 | 仓库 / 分支 | 状态与当前内容 |
|---|---|---|---|
| 生产旧站 | `guobao.org` | `guobaoorg/www`（main） | **未切换，保持旧站不动** |
| 测试主站 | `test.guobao.org` | `guobaoorg/guobao`（test） | 200；14,347 页全路径测试站，Actions 自动构建部署 |
| 建筑分站 | `sites.guobao.org` | `guobaoorg/sites` | 200；5,469 条建筑；本轮内容升级未改动，保持已部署版本 |
| 文物分站 | `relics.guobao.org` | `guobaoorg/relics` | 200；415 条（国内 195 + 海外 220） |
| 自然分站 | `nature.guobao.org` | `guobaoorg/nature` | 200；100 条 |
| 非遗分站 | `craft.guobao.org` | `guobaoorg/craft` | 200；300 条 |
| 建筑图片站 | `sitesimg.guobao.org` | `guobaoorg/sitesimg` | 200；0 张图片（诚实说明页） |
| 文物图片站 | `relicsimg.guobao.org` | `guobaoorg/relicsimg` | 200；381 张图片，`/data/images.json` 正常 |
| 自然图片站 | `natureimg.guobao.org` | `guobaoorg/natureimg` | 200；100 张图片 |
| 非遗图片站 | `craftimg.guobao.org` | `guobaoorg/craftimg` | 200；299 张图片 |

> 分站由 `scripts/build-subsites.mjs` 从主站 `dist/` 派生，`scripts/deploy-subsites.mjs` 推送到各独立仓库。所有分站均绑定 Cloudflare 代理的 GitHub Pages。主站跨站链接目前默认指向 `https://test.guobao.org`，正式切生产时需同步改写。

---

## 三、内容体系与完成度

### 3.1 内容总览

| 内容集合 | 条目数（中/英） | 当前状态 | 说明 |
|---|---:|---|---|
| `buildings` 国保建筑 | 5,469 / 5,469 | ✅ 全量 published pass | 全部全国重点文物保护单位；阶段 4 已重写；但**尚未做“国保建筑专项”升级与配图** |
| `trails` 主题路线 | 49 / 49 | ✅ 0 fail 0 warn | 旧 43 条补齐来源并扩写 + 新增 6 条主题路线（`five-kilns`、`jiangnan-gardens`、`grotto-art-corridor`、`silk-road`、`huizhou-villages`、`beijing-axis`） |
| `relics` 国宝文物 | 415 / 415 | ✅ 全量 published pass | 国内 195 + 海外馆藏 220 |
| `nature` 国宝自然 | 100 / 100 | ✅ 全量 published pass | 自然遗产、旗舰物种等 |
| `craft` 国宝非遗技艺 | 300 / 300 | ✅ 全量 published pass | 国家级非遗代表性项目 |
| **合计 published** | **6,284** | ✅ 质量门 6,284 条全 pass | 不含 49 条 trail（独立校验） |

### 3.2 海外馆藏扩展

- 海外馆藏合计 **220 件**：克利夫兰艺术博物馆 **160** 件、芝加哥艺术博物馆 **50** 件、大都会艺术博物馆 **10** 件。
- 阶段 3 新增的 **110 件** 来自克利夫兰艺术博物馆 Open Access（CC0），类别构成为：书画 36、瓷器 38、青铜 21、金银 2、玉 6、漆 1、竹木 6。
- 去重规则：馆藏号根号 + 图片 URL 双重去重；每条均配中英文内容、WebP 图片（480/800/1600）、地图坐标、馆址与来源信息。
- 地图与首页地球已融合海外馆藏点位，点击可显示“国宝文物 · 海外馆藏”标识与馆址信息。
- 4 个改名/补图保护条目已固化，**不要随意重跑** `.deploy/overseas/expand-v3.mjs`：
  - `cma-95208` → 任预山水图 / Landscape by Ren Yu
  - `cma-159099` → 多乳博局式镜（1995.295）
  - `cma-159102` → 多乳博局式镜（1995.298）
  - `cma-131794` → 汉青釉壶
  - `cma-103701` → 阴刻唐草文皿

### 3.3 策展专题（6 个，中英对称）

| 专题 slug | 标题 | 条目引用 | 路线引用 |
|---|---|---:|---:|
| `overseas-museums` | 海外馆藏：世界博物馆里的中国国宝 | 12 | 0 |
| `five-kilns` | 宋代五大名窑与名窑谱系 | 11 | 1 |
| `jiangnan-gardens` | 江南园林：咫尺山林的营造智慧 | 10 | 1 |
| `grottoes` | 石窟艺术走廊：从河西到中原的崖壁史诗 | 7 | 1 |
| `tea-culture` | 茶文化：一片树叶的技艺与道路 | 10 | 1 |
| `silk-road` | 丝绸之路：跨越绿洲与海洋的文明网络 | 7 | 4 |

### 3.4 内容质量标准与遗留

- 现行标准 `CONTENT-STANDARD.md` **v1.1**；`verify-content.mjs --gate` 从 **结构 / 反模板 / 具体性 / 事实一致 / 双语 / 坐标 / 图片合规** 7 个维度审计。
- 最新审计：`reports/content-audit.md` / `.json`；2026-12-18 全量验收输出为 **6,284 条 published 全部 pass**。
- 已明确的遗留：
  1. **国保建筑专项未启动**：5,469 条建筑已上线且通过现有质量门，但 v1.1 的 `opening_reused` / `opening_reused_en` 编辑门当前只覆盖 relics/nature/craft/trails 四站；建筑英文仍有 **1,193 条开头句复用**待专项处理。
  2. **6 条新路线**目前约 1,500–2,200 汉字，未完全达到 2,500 字目标，可继续修订。
  3. 海外新增 110 条中文正文数据驱动比例偏高；部分 nature/craft 英文存在机械句式，后续可继续精修。

---

## 四、图片体系与版权合规

### 4.1 图片数据总览

| 指标 | 数值 |
|---|---:|
| 图片总数 | **780** |
| 覆盖条目 | **779** |
| 缺图条目 | **36**（`pending-review`，宁缺毋滥） |
| 三站条目总数 | **815**（relics 415 + nature 100 + craft 300） |
| 三站图片覆盖率 | **95.6%** |
| 图片分站分布 | relics 381、craft 299、nature 100、buildings 0 |

### 4.2 许可与风险分布

| 许可 | 图片数 |
|---|---:|
| CC0 1.0 | 313 |
| Public Domain | 71 |
| CC BY-SA 4.0 | 241 |
| CC BY-SA 3.0 | 69 |
| CC BY 4.0 | 25 |
| CC BY 2.0 | 18 |
| CC BY-SA 2.0 | 17 |
| CC BY 3.0 | 14 |
| CC BY 2.5 | 8 |
| CC BY-SA 2.5 | 4 |
| **合计** | **780** |

| 风险等级 | 图片数 |
|---|---:|
| low | 448 |
| low-medium | 331 |
| medium | 1 |

- 图片格式：每条图片生成 480 / 800 / 1600 等尺寸 WebP；详情页与台账展示作者、来源、许可与署名文本。
- 来源：Wikimedia Commons（CC0 / Public Domain / CC BY / CC BY-SA）、克利夫兰艺术博物馆 Open Access（CC0）、芝加哥艺术博物馆与大都会艺术博物馆开放资源等；**禁止 NC / ND / 带水印图库图**。
- 缺图策略：无法核验许可或无法找到与条目直接对应图片的，列入 `data/image-ledger.json` 的 `missingImages`，不使用无关图或 AI 生成图冒充实物。

### 4.3 台账与数据产物

| 文件 / 页面 | 用途 |
|---|---|
| `data/image-manifest.json` | 780 张图片的清单与本地派生信息 |
| `data/image-ledger.json` | 结构化版权台账（统计 + 每图条目） |
| `public/data/image-ledger.json` | 线上 JSON 台账 |
| `public/data/image-ledger.csv` | 线上 CSV 台账（约 728KB，便于筛选检索） |
| `reports/IMAGE-LEDGER.md` | 人类可读的完整图片台账（约 326KB） |
| `/image-ledger/`、`/en/image-ledger/` | 站内可检索台账页面 |
| `scripts/build-image-ledger.mjs` | 台账生成脚本；已接入 `prebuild-geo.mjs`，CI 干净环境自动生成 |

> 风险处置：发现权属或署名争议时按 `manifestId` 定位，下线对应图片并修正授权记录；不要删除或绕过台账生成链路。

---

## 五、技术架构

### 5.1 技术栈

| 层 | 选型 |
|---|---|
| 框架 | Astro **5.18**（static 输出，SSG，零前端框架） |
| 语言 | TypeScript（strict） |
| 内容 | Astro Content Collections 自定义 loader + Markdown（`src/content/zh` 与 `src/content/en` 分仓） |
| Schema / 校验 | Zod 4 + 自研 `verify-content` / `verify-trails` / `verify-images` / `verify-routes` / `verify-seo` |
| 首页地球 | **MapLibre GL JS 6.22.0**，Globe projection + Esri World Imagery 栅格瓦片 |
| 地图页 | Leaflet 1.9 + leaflet.markercluster（仅 `/map/` 与旧地图页，不做首页跳转覆盖层） |
| 搜索 | Fuse.js（构建期静态索引 `public/search-index.json`，12,666 条） |
| 坐标加密 | AES-256-GCM（Node 构建期加密 / 浏览器 Web Crypto 运行时解密） |
| 图片处理 | sharp |
| 数据处理 | xlsx、gray-matter |
| 部署 | GitHub Pages + GitHub Actions（main 校验 / test 自动部署） |

> 依赖调整：首页地图由 Three.js 改为 `maplibre-gl`，已从 `package.json` 移除 `three`；`@msgpack/msgpack` 为早期遗留依赖，当前管线未使用；Leaflet 仍用于 `/map/`。

### 5.2 目录结构（核心）

```text
guobao/
├─ src/
│  ├─ content/
│  │  ├─ config.ts                 # 8 个 collection schema
│  │  ├─ loader.ts                 # 自定义 loader（frontmatter + ## 分段 → sections）
│  │  ├─ zh/  en/                  # 12,666 个 Markdown
│  │  │  ├─ buildings/{省}/*.md    # 5,469 × 2
│  │  │  ├─ trails/*.md            # 49 × 2
│  │  │  ├─ relics/*.md            # 415 × 2
│  │  │  ├─ nature/*.md            # 100 × 2
│  │  │  └─ craft/*.md             # 300 × 2
│  ├─ components/
│  │  ├─ HomePage.astro            # 首页全屏地球 + 主题/年代浮层
│  │  ├─ FactCard.astro            # 详情页事实卡
│  │  ├─ RelatedItems.astro        # 相关条目
│  │  ├─ CurationPage.astro / CurationIndex.astro
│  │  ├─ ImageLedger.astro
│  │  └─ ImageWithAttribution.astro
│  ├─ islands/
│  │  ├─ globe.ts                  # MapLibre 首页地球（单画布连续缩放 0–20）
│  │  ├─ map.ts                    # /map/ Leaflet 地图岛屿
│  │  └─ search.ts                 # Fuse.js 搜索
│  ├─ utils/
│  │  ├─ config.ts / i18n.ts
│  │  ├─ geo-key.ts / geo-decrypt.ts / geo-parts/*
│  │  ├─ geo-index / map-data.ts / images.ts
│  ├─ pages/                       # 18+ 页面与被引用路由
│  │  ├─ index.astro               # 首页
│  │  ├─ map.astro / en/map.astro
│  │  ├─ data/map-zh.json.ts / map-en.json.ts
│  │  ├─ image-ledger.astro / en/image-ledger.astro
│  │  ├─ curation/ 与 en/curation/
│  │  ├─ relics/ nature/ craft/ building/ trail/ province/ city/ tag/ eras/ categories/ gallery/
│  ├─ data/curations.json          # 6 个策展专题配置
│  └─ styles/global.css
├─ scripts/
│  ├─ prebuild-geo.mjs             # 构建前管线入口
│  ├─ extract-coordinates.mjs      # 建筑 5,469 坐标加密
│  ├─ extract-site-coordinates.mjs # 三站 815 坐标加密
│  ├─ inject-geo-key.mjs           # 密钥片段注入
│  ├─ build-search-index.mjs       # 12,666 条搜索索引
│  ├─ build-image-ledger.mjs       # 图片台账
│  ├─ build-curations.cjs / build-relations.mjs
│  ├─ verify-*.mjs                 # 全套质量校验
│  ├─ build-subsites.mjs / deploy-subsites.mjs
├─ data/
│  ├─ image-manifest.json          # 780 图清单
│  ├─ image-ledger.json            # 版权台账
│  ├─ relations.json               # 相关条目关系
│  ├─ museum-coordinates.json      # 博物馆坐标
│  ├─ fact-reference.json          # 权威事实参照
│  ├─ .geo-key / *.enc.json        # 忽略，不进 git
├─ public/
│  ├─ vendor/maplibre-gl-worker.js # MapLibre 6.x 独立 worker（prebuild 同步）
│  ├─ data/                        # 忽略，构建期生成
│  └─ search-index.json            # 忽略，构建期生成
├─ reports/                        # content-audit / IMAGE-LEDGER 等
├─ PROJECT-SUMMARY.md / HANDOFF.md / CONTENT-STANDARD.md / DEPLOYMENT.md
└─ .github/workflows/deploy.yml
```

### 5.3 路由与页面能力

| 路由（中文；英文加 `/en` 前缀） | 说明 |
|---|---|
| `/` | 首页：全屏 MapLibre 卫星地球 + 建筑/文物/自然/技艺四主题 + 年代筛选（自然/技艺不设年代） |
| `/map/` | 完整 Leaflet 地图页：懒初始化 + 地图 JSON 拆包 + 主题/年代/图例/统计栏 |
| `/search/` | Fuse.js 搜索页 |
| `/building/{省}/{slug}/` | 国保建筑详情，5,469 × 2 |
| `/trail/`、`/trail/{id}/` | 主题路线列表与详情，49 × 2 |
| `/relics/`、`/relics/{id}/` | 国宝文物列表与详情，415 × 2 |
| `/nature/`、`/nature/{id}/` | 国宝自然列表与详情，100 × 2 |
| `/craft/`、`/craft/{id}/` | 国宝非遗列表与详情，300 × 2 |
| `/province/{id}/`、`/city/{省}/{市}/`、`/tag/{tag}/` | 省份 / 城市 / 标签聚合页 |
| `/eras/`、`/categories/` | 年代与类别索引 |
| `/gallery/` | 瀑布流画廊（36 张渐进加载） |
| `/curation/`、`/curation/{slug}/` | 6 个策展专题中英页面 |
| `/image-ledger/` | 可检索图片版权台账页面 |
| `/data/map-zh.json`、`/data/map-en.json` | 地图页拆分数据（约 1.31MB / 1.64MB） |
| `/en/...` | 英文对称路由；英文 404 自动跳转 `/en/404/` |

### 5.4 首页连续卫星地球（重点改造）

**旧实现的问题**：首页原用 Three.js 渲染单张 4096×2048 Esri 纹理球体，最大仅能显示全球/大洲级；滚轮到达极限后直接加载 Leaflet 固定 `zoom: 18` 全屏覆盖层，导致中间缩放层级全部缺失，视觉上“放大后脱节/跳变”。

**当前实现**（`src/islands/globe.ts` + `src/components/HomePage.astro`）：

- **单一视图**：MapLibre GL JS `projection: { type: 'globe' }` + Esri World Imagery 栅格瓦片源，同一 WebGL 画布从全球一路连续缩放到 **z20 街区/建筑/车辆级**；无 Leaflet 切换、无覆盖层、无固定 z18 跳变。
- **瓦片源**：`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}`，`maxZoom: 20`（源 maxzoom 19，z20 为最后一级过采样显示）。
- **初始适配**：加载后测量 zoom=1 球半径（1440×900 实测约 145.42px），按 `desiredR = 0.44 * min(w, h)` 计算 `fitZoom = 1 + log2(desiredR / R)`，自动适配桌面与移动端。
- **交互细节**：滚轮速率从 MapLibre 默认 1/450 调为 1/160；缩放按钮、重置飞回、拖拽旋转、自动缓慢旋转（空闲 2800ms 且接近全球视角时）、窗口 resize 保持相对缩放；原生支持双指缩放与键盘。
- **图层与筛选**：四个 GeoJSON 点源（sites/relics/nature/craft），每个 feature 带 `idx` 与 `eraIdx`；主题切换走图层 `visibility`，年代筛选走 `setFilter`；圆点 + 光晕样式随 zoom 插值；点击用 `queryRenderedFeatures` 做 8px 命中范围，保留同址约 5km 合并（博物馆多件藏品合并列表）与详情卡。
- **UI 保留**：中英文案、主题计数、年代计数/禁用/重置/横向滚动、悬停 tooltip、点击 popover、`Escape` 关闭、加载动画、WebGL 失败 fallback（背景仍用 `public/textures/esri-world-imagery-4096.webp`）。
- **Worker 处理**：MapLibre 6.x 的 `import.meta.url` 在 Vite 分包后无法找到 `maplibre-gl-worker.mjs`，因此在创建地图前显式 `maplibregl.setWorkerUrl('/vendor/maplibre-gl-worker.js')`；`scripts/prebuild-geo.mjs` 每次构建前从 `node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs` 复制到 `public/vendor/maplibre-gl-worker.js`（已纳入 git，dev 环境直接可用）。
- **旧代码清理**：`HomePage.astro` 已删除 `#globeSatellite` / `#globeSatelliteMap` / `#globeSatelliteBack` DOM 与 `.globe-satellite` 样式；新增 `.globe-stage .globe-map` 全屏绝对定位样式；`package.json` 移除 `three`。
- **验证结果（2026-12-18）**：
  - 开发环境实测 40 次滚轮连续从 2.45 → 20.00，逐级变化约 0.44 级/次，无跳变；截图确认 z6、z9、z13、z17、z20 连续过渡，z17–z20 可辨建筑、操场、道路、车辆。
  - 主题切换、年代过滤、悬停 tooltip、点击详情卡、同址分组、按钮缩放、重置、旋转开关、移动端 390×844、英文 `/en/` 全部无报错。
  - 生产包实测：worker 加载正常、CSS/JS chunk 正确、`import.meta.env.DEV` 调试钩子已剔除。
  - 线上 `https://test.guobao.org/` 直连网络实测：34 个 Esri 瓦片 200、0 失败、0 console error。
- **本地代理注意**：本机 Windows 系统代理 `127.0.0.1:7890` 的出口访问 Esri 会返回 403（Chrome 走代理会表现为黑球、CORS 报错），直连正常。若浏览器看到黑球，请将 `server.arcgisonline.com` 加入直连/绕过规则，或用 `--no-proxy-server` 验证；这不是站点代码问题。

### 5.5 其他关键 UI/体验能力

- 全站暗/亮主题，`localStorage.guobao_theme` 持久化；地图 cluster 44px。
- 地图页 `/map/`：懒初始化 + 拆包 JSON（HTML 从约 2.1MB 降至约 9KB）；主题与图例 `button` + `aria-pressed`；统计栏 `aria-live`。
- 详情页：FactCard 事实卡、RelatedItems 相关条目（`data/relations.json`）、图片署名与许可、双语元数据。
- 策展专题：6 个中英对称专题页与索引。
- 画廊渐进加载 36 项；英文 404 重定向；建筑详情位置去重。
- 图片版权台账页面支持检索并展示许可/风险/作者/来源。

---

## 六、质量保障与验收结果

### 6.1 校验命令与最新结果

| 命令 | 检查内容 | 最新结果（2026-12-18 全量；12-24 复查仍通过） |
|---|---|---|
| `npm run build` | prebuild（坐标/密钥/搜索索引/台账/worker/CNAME）→ astro build | ✅ 14,347 页；本地完整构建约 9–10 分钟（内容层缓存冷启动较慢） |
| `npm run verify:migration` | 旧数据迁移一致性、id 对齐 | ✅ 通过 |
| `npm run verify:content --gate` | 7 维内容质量门 | ✅ 6,284 条 published 全部 pass |
| `npm run verify:trails` | 路线结构、中英对应、cross | ✅ 49 zh / 49 en（12 zh + 12 en cross），0 fail 0 warn |
| `npm run verify:images` | manifest、许可、文件、变体、台账 | ✅ 780 images，0 fail 0 warn |
| `npm run verify:routes` | 路由、内链、hreflang、sitemap、搜索索引 | ✅ 14,347 HTML；314,540 站内链接；12,666 搜索索引；14,346 sitemap；元信息页 14,345 全部通过 |
| `npm run verify:seo` | 标题/描述去重与长度、OG/Twitter/JSON-LD | ✅ 14,347 HTML；12,666 详情页；标题重复组 0；描述重复组 0 |
| `npm run verify:all` | 以上串行 | ✅ exit 0 |

### 6.2 CI / 部署验收（2026-12-18）

- 最新提交 `907f5226` 已推送 `main` 与远端 `test`。
- GitHub Actions：
  - `main` 运行 `50225640419`：**success**（构建校验，不部署）。
  - `test` 运行 `50225650497`：**success**（build + deploy-test）。
- 线上抽查：`/vendor/maplibre-gl-worker.js` 200（`application/javascript`，524,620 bytes）；`/_astro/globe.DaqYmSaK.js` 200；首页无旧 `#globeSatellite`；8 个分站 2026-12-24 全部 200。

### 6.3 构建与缓存注意事项

- `npm run build` 自动执行 `prebuild`（`prebuild-geo.mjs`），不要单独再跑 prebuild 后再 build。
- Astro content loader 会缓存到 `node_modules/.astro/data-store.json`（dev 用 `.astro/data-store.json`）；改动 frontmatter（尤其 `name`）后若 dist 仍显示旧值，先删除两处 `.astro` 缓存再构建。
- 不要让本地静态预览服务占用 `dist` 目录（会锁目录，删除/替换极慢）；预览完及时关闭。
- 本地全量构建约 14,347 页，内容层冷缓存收集阶段可能耗时数分钟；生成阶段约 1–2 分钟。

---

## 七、部署、凭据与运维

### 7.1 Git / 远端

- 本地仓库：`C:\Users\yuyan\Desktop\guobao`；当前分支 `main`，HEAD `907f5226`。
- `origin`：`https://github.com/guobaoorg/guobao.git`（HTTPS push 曾因账号权限被拒，日常使用 `ssh-origin`）。
- `ssh-origin`：`ssh://git@ssh.github.com:443/guobaoorg/guobao.git`。
- SSH 推送环境（PowerShell）：

```powershell
$env:GIT_SSH_COMMAND = '"C:\Users\yuyan\AppData\Local\Microsoft\WinGet\Packages\Git.MinGit_Microsoft.Winget.Source_8wekyb3d8bbwe\usr\bin\ssh.exe" -i "C:\Users\yuyan\Desktop\gh_api_env\guobao_deploy_ed25519" -o UserKnownHostsFile="C:\Users\yuyan\Desktop\gh_api_env\guobao_known_hosts" -o StrictHostKeyChecking=no'
git push ssh-origin main:main
git push ssh-origin main:test
```

- 凭据文件：`C:\Users\yuyan\Desktop\gh_api_env\guobao.org.env`（含 `GH_DOMAIN` / `GH_ACCOUNT` / `GH_TOKEN`，**不得打印或提交**）。
- 注意：本地 `test` 分支是旧引用（落后远端很多），不要直接 `git push origin test`；应推送 `main:test` 更新远端 test。
- 分站部署 key 位于 `C:\Users\yuyan\Desktop\gh_api_env\subsites_deploy\<repo>_ed25519(.pub)`；分站生成产物位于 `.deploy/subsites/`（已 gitignore）。

### 7.2 CI 流程

```
push main / test（或 workflow_dispatch）
  → build (ubuntu-latest, Node 22)
    checkout → setup-node → npm ci
    → 注入 data/.geo-key（test 用 GEO_KEY_TEST，其他用 GEO_KEY）
    → verify-migration → verify-content --gate
    → npm ci build（prebuild → astro build）
    → [test] configure-pages + upload-pages-artifact
  → [test] deploy-test → actions/deploy-pages@v4 → test.guobao.org
```

- `prebuild-geo.mjs` 当前依次执行：坐标提取/加密 → 密钥片段注入 → 复制加密坐标 → 搜索索引 → 图片台账（`data/image-ledger.json`、`public/data/image-ledger.{json,csv}`、`reports/IMAGE-LEDGER.md`）→ 复制 MapLibre worker → 写 `public/CNAME`（`SITE_DOMAIN` 可覆盖为 `test.guobao.org`）→ 三站坐标 → 自检。
- `.gitignore` 已忽略 `data/.geo-key`、`*.enc.json`、`public/data/`、`public/search-index.json`、`public/CNAME`、`dist/`、`.astro/`、`.deploy/` 等。

### 7.3 分站维护

```powershell
npm run build
npm run subsites:build      # 全量生成 8 个分站到 .deploy/subsites/
node scripts/build-subsites.mjs relicsimg natureimg craftimg sitesimg
npm run subsites:deploy     # 幂等创建/更新 8 个仓库与 Pages（需凭据与专用 key）
```

- 最近一次内容里程碑只重建并部署了 7 个分站：`relics` / `nature` / `craft` 内容站 + `relicsimg` / `natureimg` / `craftimg` / `sitesimg` 图片站；`sites` 因国保建筑未改动保持旧部署。
- 图片分站 `/data/images.json` 当前条数：relicsimg 381、natureimg 100、craftimg 299、sitesimg 0。
- 正式切生产时，分站生成的跨站链接需用 `SUBSITE_MAIN_ORIGIN=https://guobao.org` 覆盖并重建。

---

## 八、仓库文档与资产清单

| 文件 | 用途 | 状态 |
|---|---|---|
| `PROJECT-SUMMARY.md` | 本文件：详细项目总结报告 | 2026-12-24 更新为 v3.0 |
| `HANDOFF.md` | 给新接手的 AI 读取的操作交接文档 | 2026-12-24 更新 |
| `CONTENT-STANDARD.md` | 内容写作与验收标准 v1.1 | 有效 |
| `DEPLOYMENT.md` | 部署手册（部分旧计数仍需以本报告为准） | 有效；生产切换待办 |
| `CONTENT-UPGRADE-PLAN.md` | 内容升级阶段 0–6 计划与勾选 | 阶段 0–6 已完成 |
| `OVERSEAS-COLLECTION-PLAN.md` | 海外馆藏专项计划 | 已完成 220 件 |
| `MASTER-PLAN-v4.md` / `MASTER-PLAN.md` / `REFACTOR-PLAN.md` / `NEW-SITES-CONTENT-PLAN.md` | 历史计划与架构依据 | 仅作历史参考 |
| `reports/content-audit.md` / `.json` | 内容质量门审计 | 自动生成 |
| `reports/IMAGE-LEDGER.md` | 图片版权台账（人类可读） | 自动生成 |
| `data/image-manifest.json` / `data/image-ledger.json` / `src/data/curations.json` | 图片、台账、专题配置 | 权威数据源 |
| `data/relations.json` / `data/fact-reference.json` / `data/museum-coordinates.json` | 相关条目、事实参照、博物馆坐标 | 权威数据源 |

---

## 九、已知遗留、风险与后续路线

### 9.1 待办清单（按优先级）

| 优先级 | 事项 | 当前状态 / 说明 |
|---|---|---|
| P0 | **生产切换 `guobao.org`** | 未执行。需用户明确确认后再改 DNS/Pages/HTTPS、workflow main 部署、分站 cross-link 改生产域名、归档 `guobaoorg/www` |
| P1 | **国保建筑专项** | 未启动（用户明确说“国保建筑先不用管，最后再处理”）；5,469 条已发布，但需专项提升内容、补配图、处理英文开头复用 1,193 条、建设 sitesimg |
| P1 | **36 条缺失图片** | `pending-review`；需继续从可核验免费商用来源补图，宁缺毋滥 |
| — | **Lighthouse / 性能复测** | ✅ 已完成：M0 基线 `reports/ui-baseline-2026-12-24.md`（基于 `907f5226`），M4 复测 `reports/lighthouse-2026-12-24.md`（移动 8 页全 100、CLS ≤0.017、LCP 最大 1.9s；地图移动 BP 96 为第三方 Esri 瓦片限制） |
| P2 | **内容精修** | 6 条新路线约 1,500–2,200 字；海外新增中文数据驱动比例偏高；部分 nature/craft 英文模板化 |
| P2 | **分站同步** | 只改了主站内容/配置后，记得重建对应内容站与图片站；`sites`、`sitesimg` 当前较旧 |
| P2 | **旧文档口径** | `DEPLOYMENT.md` 等旧文档仍写 relics 195 / trails 43 / 556 图等历史数字；以本报告和 `HANDOFF.md` 为准 |

### 9.2 已知风险与操作红线

1. **坐标安全红线**：任何 Markdown、HTML、提交进仓库的文件都不允许出现明文经纬度；加密坐标与 `.geo-key` 不进 git。
2. **图片版权红线**：只收录可免费商用且可核验来源的真实图片；拒绝 NC/ND；不把北京故宫图片当免费图源；不使用无关图或 AI 生成图冒充。
3. **线上保护**：`guobao.org` 生产旧站、`old/`、`legacy-vue/`、`.workbuddy/` 不得擅自修改/删除。
4. **不重跑脚本红线**：不要随意重跑 `.deploy/overseas/expand-v3.mjs`（会覆盖手工补写/改名）；不要随意重跑 `migrate` 迁移脚本覆盖现有内容。
5. **本地网络**：系统代理 `127.0.0.1:7890` 可能导致 Chrome 访问 Esri 瓦片 403；站点本身在直连下正常。测试首页地球的自动化脚本请加 `--no-proxy-server`，或让浏览器绕过 `server.arcgisonline.com`。
6. **无人工核验约定**：内容质量由 AI 多维自验证 + 全套 verify 脚本负责，不要求用户逐条复核；但生产切换、重大设计系统/站点矩阵调整必须用户确认。

### 9.3 完成度看板

| 模块 | 状态 | 说明 |
|---|---|---|
| 工程架构 / 路由 / 双语骨架 | ✅ 已完成 | Astro 5 全静态，14,347 页，双层路由与 SEO 通过 |
| 内容体系阶段 0–6（relics/nature/craft/trails） | ✅ 已完成 | 6,284 条 published 全 pass；49 条路线校验通过 |
| 海外馆藏融合（220 件） | ✅ 已完成 | 内容、坐标、图片、地图、首页地球、策展专题全链路 |
| 图片合规体系与台账 | ✅ 已完成 | 780 图、台账页面/JSON/CSV/MD、0 fail；36 条待补图 |
| 策展专题与详情页增强 | ✅ 已完成 | 6 专题中英页、FactCard、RelatedItems |
| 首页连续卫星地球与全站 UI | ✅ 已完成 | MapLibre Globe 连续缩放 z0–z20；全站 UI 审计修复已上线 |
| 测试环境与 8 个分站 | ✅ 已完成 | 9 域名 200；CI build/deploy-test 成功 |
| 国保建筑专项升级与配图 | ⏳ 待启动 | 约 5,469 条已上线，但专项内容/配图/英文开头复用待处理 |
| 生产 `guobao.org` 切换 | ⏳ 待用户确认 | 不可擅自执行 |
| 全站体验提升（设计系统 / 三端适配 / 性能 / 无障碍 / PWA） | ✅ 已完成 | WP-01..WP-11 全部落地；`verify:all`、`astro check`、axe 52 次扫描、Lighthouse 复测全过；详见 `reports/ui-audit-m4.md`、`reports/a11y-audit.md`、`reports/ui-budget.md`、`reports/lighthouse-2026-12-24.md` |

---

## 十、结论

项目已从旧站完整重构为可上线的出版级双语文化遗产门户：内容、图片合规、地图/地球交互、测试部署和自动化质量门均已收口；**测试主站与 8 个分站当前全部在线可用**。2026-12-24 全站体验提升（`SITE-OPTIMIZATION-PLAN.md` v1.0，WP-01..WP-11）已完成：14,351 页构建、`verify:all` 与 `astro check` 全过，Lighthouse 移动端 8 页 Performance 全部 100（地图页移动端 Best Practices 96 仅因第三方 Esri 瓦片审计，其余全 100），CLS 最大 0.017，PWA 可安装/离线。剩余工作集中在生产切换（需确认）、国保建筑独立专项、36 条缺图补齐与内容精修，不影响当前测试环境的展示与验收。

*本报告数据以本地仓库、`data/image-ledger.json`、2026-12-24 全量 `npm run verify:all`（14,351 页 / 590,169 链接）、`npx astro check`、axe 扫描与 Lighthouse 复测输出为准；如后续内容/代码变动，请同步更新本报告与 `HANDOFF.md`。*