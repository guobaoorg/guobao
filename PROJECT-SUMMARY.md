# 国保地图（guobao.org）重构项目 · 详细项目总结

> 文档日期：2026-12-17
> 适用读者：项目负责人 / 后续开发者
> 配套交接文档：`HANDOFF.md`（给接手的 AI 读）、`MASTER-PLAN-v4.md`（v4.0 唯一执行计划）、`CONTENT-STANDARD.md`（内容标准）、`DEPLOYMENT.md`（部署手册 v2）

> **✅ 2026-12-17 执行更新（以 `MASTER-PLAN-v4.md` 为准）**：阶段 0–4 全部完成，阶段 5 本地全量回归通过；生产切换/DNS 待用户明确确认。下文 §2 的旧“四步走”为历史快照。

| 阶段 | 内容 | 状态 / 验收结果 |
|---|---|---|
| 阶段 0 | 发布阻断、路由/导航、主题跟随、404、CI | ✅ 完成 |
| 阶段 1 | trails 43 对 + 6 跨省、SEO/无障碍/搜索/路由基线 | ✅ 完成（0 fail / 0 warn） |
| 阶段 2 | 图片管线与全站配图 | ✅ 556 张，所有许可合规、署名完整；`verify-images` 0 fail / 0 warn；relics 157/195≈80.5%、nature 100/100、craft 299/300≈99.7%（整体 93.4%）；194 张 nature/craft 同类门类参考图显式标注“非该条目专属实拍”，relics 全部为条目直接对应图 |
| 阶段 3 | 三站内容质量门与扩容 | ✅ relics 195、nature 100、craft 300 全部 published pass；`verify-content --gate` 6064 条全 pass |
| 阶段 4 | 国保建筑 5469 分级重写 | ✅ buildings 5469/5469 published pass |
| 阶段 5 | 全量回归与生产上线 | 🔄 本地构建 13,879 页成功；`verify:all` 全绿（迁移、质量门、trails 43、图片 556、内链 292,028、SEO 13,879）；**生产切换/DNS/301/回滚未执行，须另行确认** |
| 全站 UI 审计 | 地图/主题/双语/画廊/404/对比度/位置标签 | ✅ 2026-12-17 完成：Leaflet CSS 缺失根因修复、地图正常渲染、英文元数据全本地化、画廊渐进加载、英文 404 重定向、建筑位置去重；最终干净构建 + `verify:all` 全绿，详见 §7 |

当前里程碑口径：主要仓库资产 = `MASTER-PLAN-v4.md`（唯一计划）、`HANDOFF.md`（AI 交接）、`PROJECT-SUMMARY.md`（总结）、`reports/content-audit.md`（质量门审计）、`data/image-manifest.json`（图片清单 556 张）、`dist/`（最新全量构建 13,879 页）。

---

## 1. 项目是什么

**国保地图（guobao.org）** 是收录全国重点文物保护单位的文化遗产查询平台。本次项目把它从旧架构（静态 HTML + 手写 JS + Excel 数据源）**全套重构**为现代技术栈的新站，包含：

- **主站**（`guobao.org`）：聚合门户 + 地图 + 搜索 + 建筑详情 + 路线 + 省份/城市/标签/索引页
- **三个新分站**（主仓库路径分区）：`/relics/`（国宝文物）、`/nature/`（国宝自然）、`/craft/`（国宝技艺）
- **四个图片分站**（独立子域名机制已定义，待实际素材上线）：`{sites|relics|nature|craft}img.guobao.org`

**核心目标**：SEO 友好的全静态站 + 出版级内容 + 坐标合规 + 免费商用图片。

---

## 2. 重构路线（四步走）与当前进度

| 步骤 | 内容 | 状态 |
|------|------|------|
| **第一步 搭站** | 全站骨架 + 数据管线 + 地图/搜索岛屿 + 图片分站机制 + 部署配置（样本验证） | ✅ 完成（2026-12-12） |
| **第二步 填旧内容** | 5469 条国保 + 37 条路线机械迁移到新格式，主站带真实内容上线 | ✅ 完成（2026-12-12） |
| **第三步 新站内容** | relics / nature / craft 三站试点批次（AI 多维自验证，无人工核验） | ✅ 已完成（阶段 3 重做：relics 195 / nature 100 / craft 300 全部 published pass） |
| **第四步 国保重做** | 5469 条逐条出版级重做（分省分批，管线放大） | ✅ 已完成（阶段 4：5469/5469 pass） |
| **阶段 0/1 质量基建** | P0 修复 + git/CI + `test.guobao.org` 上线；内容标准 + `verify-content.mjs` + 3 条示范样条 | ✅ 完成（2026-12-16） |

另有 2026-12-13 的两项增量：
- **首页多主题地图**：首页嵌入地图，带图层切换（全部/建筑/文物/自然/技艺）
- **test 测试版部署配置**：`test` 分支 → `test.guobao.org`，与主站 `main → guobao.org` 隔离

---

## 3. 技术栈

| 层 | 选型 |
|---|---|
| 框架 | **Astro 5.18**（static 输出，SSG，零运行时框架） |
| 语言 | TypeScript（strict） |
| 内容 | Astro Content Collections（自定义 loader）+ Markdown（中英分仓） |
| 校验 | zod 4（schema）+ 自研 AI 多维自验证脚本 |
| 地图 | Leaflet 1.9 + leaflet.markercluster（原生 TS 岛屿，无框架） |
| 搜索 | Fuse.js（客户端模糊搜索，构建期生成静态索引） |
| 加密 | AES-256-GCM（Node `crypto` 加密 / 浏览器 Web Crypto 解密） |
| 数据处理 | xlsx（读旧 Excel）+ gray-matter（解析 Markdown） |
| 部署 | GitHub Pages + GitHub Actions（`main` 生产 / `test` 测试） |

依赖清单：`astro, @astrojs/sitemap, leaflet, leaflet.markercluster, fuse.js, gray-matter, zod, xlsx, sharp, typescript`（`@msgpack/msgpack` 为早期遗留依赖，当前管线已不使用）。

---

## 4. 架构总览

### 4.1 目录结构

```
guobao/
├─ REFACTOR-PLAN.md            # v2.0 总体计划（四步走、站点矩阵、坐标/图片方案）
├─ NEW-SITES-CONTENT-PLAN.md   # 三分站内容计划（含 AI 多维自验证设计）
├─ DEPLOYMENT.md               # 部署手册（GitHub Pages + test 分支 + 子域名）
├─ PROJECT-SUMMARY.md          # 本文件
├─ HANDOFF.md                  # AI 交接文档
├─ CNAME                       # guobao.org
├─ astro.config.mjs            # Astro 配置（i18n + directory 格式 + sitemap）
├─ package.json                # 脚本入口
├─ src/
│  ├─ content/
│  │  ├─ config.ts            # 8 个 collection schema（buildings/trails/relics/nature/craft × zh/en）
│  │  ├─ loader.ts            # 自定义 loader（frontmatter + 正文 ## 分段 → sections）
│  │  ├─ zh/  en/             # 内容（中英分仓）
│  │  │  ├─ buildings/{省}/{slug}.md      # 5469 × 2
│  │  │  ├─ trails/{id}.md                # 37 × 2
│  │  │  ├─ relics/{id}.md                # 144 × 2
│  │  │  ├─ nature/{id}.md                # 35 × 2
│  │  │  └─ craft/{id}.md                 # 64 × 2
│  ├─ pages/                   # 路由页面（18 个 .astro）
│  │  ├─ index.astro           # 首页（Hero + 统计 + 首页地图 + 足迹 + 浏览维度）
│  │  ├─ map.astro             # 完整地图页
│  │  ├─ search.astro          # 搜索页
│  │  ├─ building/[...id].astro        # 建筑详情
│  │  ├─ trail/index.astro + trail/[...id].astro   # 路线列表 + 详情
│  │  ├─ province/[...id].astro        # 省份页
│  │  ├─ city/[...path].astro          # 城市页
│  │  ├─ tag/[...name].astro           # 标签页
│  │  ├─ eras.astro / categories.astro # 年代/类别索引
│  │  ├─ gallery.astro                 # 瀑布流画廊（占位图）
│  │  ├─ relics/index.astro + [...id].astro   # 文物站
│  │  ├─ nature/index.astro + [...id].astro   # 自然站
│  │  └─ craft/index.astro + [...id].astro    # 非遗站
│  ├─ layouts/                 # BaseLayout / PageLayout
│  ├─ components/              # SiteHeader / SiteFooter / MobileTabBar / ImageWithAttribution
│  ├─ islands/
│  │  ├─ map.ts               # 地图岛屿（Leaflet + 聚类 + 时间轴 + 主题图层）
│  │  └─ search.ts            # 搜索岛屿（Fuse.js）
│  ├─ utils/
│  │  ├─ config.ts            # 省份样式/朝代/类别配置（从旧站移植）
│  │  ├─ i18n.ts              # 双语字符串 + localePath
│  │  ├─ geo-key.ts           # 密钥拼装（import 4 个片段逆变换）
│  │  ├─ geo-decrypt.ts       # Web Crypto AES-256-GCM 解密
│  │  ├─ geo-parts/           # 4 个密钥片段文件（构建期注入，单看无意义）
│  │  └─ images.ts            # 图片分站 URL 解析
│  └─ styles/global.css       # 设计系统（米色配色 + 暗色主题 CSS 变量）
├─ scripts/                    # 构建/迁移/生成/验证脚本
├─ data/                       # 加密坐标、事实参照表、博物馆坐标、密钥（部分不进 git）
├─ public/                     # 静态资源（CNAME / robots.txt / manifest / search-index / data）
├─ reports/                    # 验证报告
├─ old/                        # 旧站（归档参考，不动）
├─ legacy-vue/                 # 早期 Vue 版（归档，不动）
└─ dist/                       # 构建产物（13150 页，不进 git）
```

### 4.2 数据流

```
旧站数据（old/data/guobao.xlsx + old/*/trail/*.json）
   │
   ├─ scripts/migrate-to-new-format.mjs ──→ src/content/{zh,en}/buildings/（去坐标，中英分仓）
   ├─ scripts/migrate-trails-full.mjs   ──→ src/content/{zh,en}/trails/
   ├─ scripts/extract-coordinates.mjs   ──→ data/coordinates.enc.json（AES-256-GCM 加密）
   │       ▲ 同一 slug 逻辑 scripts/lib/slug.mjs 保证内容 id ↔ 坐标 id 对齐
   │
   ├─ scripts/gen-relics.mjs / gen-nature.mjs / gen-craft.mjs ──→ src/content/{zh,en}/{relics,nature,craft}/
   │       ▲ 数据源：data/fact-reference.json（权威事实参照表）
   │
   ├─ scripts/extract-site-coordinates.mjs ──→ data/site-coordinates.enc.json（三站坐标）
   ├─ scripts/build-search-index.mjs       ──→ public/search-index.json（全量搜索索引）
   ├─ scripts/inject-geo-key.mjs           ──→ src/utils/geo-parts/*.ts（密钥 4 段混淆）
   │
   └─ astro build ──→ dist/（13150 页）
         ├─ 构建期：Content Collections 校验（zod）
         ├─ 构建期：复制加密坐标到 dist/data/
         ├─ 运行时（浏览器）：fetch 加密坐标 → 拼装密钥 → Web Crypto 解密 → 地图标点
         └─ 运行时（浏览器）：fetch search-index.json → Fuse.js 模糊搜索
```

### 4.3 内容分段约定（loader）

Markdown 正文按 `##` 标题切分为 `sections` 字段：

| 内容类型 | 中文标题 → 字段 | 英文标题 → 字段 |
|---|---|---|
| buildings | 简介→desc / 历史→hist / 建筑→arch / 特色→feat | Introduction→desc / History→hist / Architecture→arch / Features→feat |
| trails | 简介→desc / 路线→route | Introduction→desc / Route→route |
| relics | 简介→desc / 历史→hist / 本体→arch / 价值→feat | Introduction→desc / History→hist / Body→arch / Value→feat |
| nature | 同上（本体→arch / 价值→feat） | 同上 |
| craft | 简介→desc / 历史渊源→hist / 技艺流程→arch / 文化价值→feat | Introduction→desc / History→hist / Technique→arch / Cultural Value→feat |

**注意**：`sections` 在 `entry.data.sections`（不是 `entry.sections`），schema 显式声明了 `sections`/`body` 两个字段。

---

## 5. 内容盘点（截至 2026-12-16）

| 分站 | 中文 | 英文 | 来源 | 状态 |
|---|---|---|---|---|
| buildings 建筑 | 5469 | 5469 | 旧 Excel 机械迁移 | `contentStatus: migrated` |
| trails 路线 | 37 | 37 | 旧 JSON 迁移（cross 聚合暂跳过） | migrated |
| relics 文物 | 144 | 144 | 禁出文物参照表生成 | `published` |
| nature 自然 | 35 | 35 | 15 旗舰物种 + 5 国家公园 + 15 世界自然遗产 | published |
| craft 非遗 | 64 | 64 | 国家级非遗传统技艺/美术精选 | published |

**构建产物**：13150 页（`dist/` 约 169M）。
**搜索索引**：`public/search-index.json`（含全量建筑 + 路线条目，构建期生成）。

### 坐标数据

| 文件 | 内容 | 条数 | 是否进 git |
|---|---|---|---|
| `data/.geo-key` | 64 位 hex 密钥 | — | ❌ 不进 git |
| `data/coordinates.enc.json` | 建筑坐标（AES-256-GCM） | 5469 | ❌ 不进 git |
| `data/site-coordinates.enc.json` | 三站坐标（加密） | 240（relics 141 + nature 35 + craft 64） | ❌ 不进 git（⚠️ 当前 .gitignore 尚未列入，见 §10） |
| `data/museum-coordinates.json` | 49 个博物馆坐标参照（明文，非敏感） | 49 | ✅ 可进 |
| `data/fact-reference.json` | 权威事实参照表（195 禁出/公园/遗产/物种） | — | ✅ 可进 |

**密钥拆分方案**：完整密钥拆 4 段（每段 16 hex），经 base64 偏移混淆后分别写入 `src/utils/geo-parts/{palette-nums,era-order,zoom-cfg,cat-icons}.ts`，前端 `geo-key.ts` 拼装 → `geo-decrypt.ts` Web Crypto 解密。**诚实定位**：防"顺手抓取/搜索引擎/明文仓库"，不防专业逆向（符合项目威胁模型）。

---

## 6. 关键设计决策记录

1. **弃 Vue 改 Astro**（用户确认）：SEO 优先，全静态站，零运行时框架。
2. **四步走路线**（用户确认）：搭站 → 填旧内容 → 新站内容试点 → 国保重做；先搭容器再灌数据；每步有质量门。
3. **中英分仓**：`src/content/zh/` 与 `src/content/en/` 纯语言分目录，同 id 互链；英文为**重写**而非机械翻译。
4. **坐标合规**（用户重点）：坐标**不进任何 Markdown/仓库**，单独加密文件 + 构建期复制到 `dist/data/`；前端运行时解密。`extract-coordinates.mjs` 与 `migrate-to-new-format.mjs` 共用 `scripts/lib/slug.mjs` 的 **slugify + dedupeSlug**，保证内容 id 与坐标 id 严格一致（已校验 5469↔5469 无缺失无孤儿）。
5. **去掉人工核验**（用户确认）：全部 AI 完成，用 `verify-new-sites.mjs` 的 **5 维度自验证**（结构 / 跨字段规则 / 知识库参照表 / 内容-元数据一致性 / 置信度分级）替代人工复核。
6. **图片版权务实策略**：北京故宫数字影像收费且拒绝 AI/数字展示 → 不用；优先**台北故宫（CC BY 4.0，41 万幅免费可商用高清）** + Wikimedia Commons（只接受 BY/BY-SA/CC0/PD，拒绝 NC/ND）；AI 示意图必须显式+隐式标注。
7. **URL 干净目录式**：`build.format: 'directory'`，如 `/relics/`、`/relics/{id}/`、`/map/`、`/en/...`。
8. **test 测试版隔离**：`main` → `guobao.org`，`test` → `test.guobao.org`；测试密钥用 `GEO_KEY_TEST`。
9. **首页地图多主题图层**：默认显示全部点位（建筑/文物/自然/技艺），顶部按钮切换图层；切换主题时重置类别/年代筛选。
10. **路线 cross 暂跳过**：`cross.json` 是跨省聚合结构（`{bs:[],ds:[]}`），非单条路线格式，留待内容重做阶段。

---

## 7. 验证结果（最近一次：2026-12-17 全站 UI 审计后干净构建）

**最终构建**：清理 `.astro` 与 `node_modules/.astro` 缓存后 `npm run build` exit 0，生成 **13,879 页**（约 6 分钟），dist 已含全部 UI/内容修复。

**`npm run verify:all`**（exit 0）：
- 迁移校验 4 项通过；质量门 **6064 条全部 pass**（relics 195 / nature 100 / craft 300 / buildings 5469），0 fail / 0 warn
- trails 43 中英 + 6 cross 校验 0 fail / 0 warn
- 图片 `verify-images`：**556 images / 0 fail / 0 warn**（194 fallback 中英文标注完整）
- HTML 13,879 页；站内链接 292,028；元信息页 13,877；搜索索引 12,214；sitemap 13,878
- SEO：13,879 HTML / 详情页 12,214 / 标题重复组 0 / 描述重复组 0

**UI / 双语实测（preview 4321 + Chrome headless CDP）**：
| 项 | 结果 |
|---|---|
| 地图 `/map/` 桌面 | `innerWidth=scrollWidth=1440`，`sh=1234`；地图区 1440×914，flex 布局正常 |
| 地图 `/map/` 移动 390px | `sw=390`，`sh=930`；图例换行正常、无横向溢出、无 `undefined` |
| 首页地图（桌面/移动） | wrapper 1374×483 / 368×387，正常渲染 |
| 中英地图 | 图例/统计/弹窗/年代轴本地化正确；英文图例 `All Categories / Ancient Architecture ...` |
| 英文详情页（craft/relic/nature/trail） | 主文本 CJK=0；元数据（年代/批次/地点/馆名/类别）全英文 |
| 主题切换持久化 | 切换后 `localStorage.guobao_theme=dark`，跳转 `/relics/` 后仍保持 dark |
| 画廊渐进加载 | 初始 36 项 `sh=4329`；“加载更多图片”后 72 项 |
| 英文 404 | `/en/this-page-does-not-exist/` → `/en/404/`，`Page Not Found | Guobao Map` |
| 英文 dist 扫描 | 6938 HTML 中 90 个含 CJK：89 个为图片作者/署名原名（craft 43 / relics 42 / nature 3 / gallery 1），1 个为 `/en/404/` 的中文首页语言链接 |
| 建筑位置标签 | 中英模板对省/市/区去重（修复 436 个 city=district 页面的重复显示，如 City Hall） |

**已知基线（未重跑 Lighthouse，2026-12-16 旧数据）**：首页 96/96/100/100、en 93/96/100/100、building 100/95/100/100、search 95/95/100/100、relic 96/96/100/100、`/map/` 57/92/96/100（性能 TBT 高，待优化）。

---

## 8. 部署现状（2026-12-17 更新）

- **主站验收**：`test.guobao.org`（`guobaoorg/guobao` 的 `test` 分支，GitHub Actions → Pages）
- **8 个三级域名分站已全部上线**（独立仓库 `guobaoorg/<repo>`，main 静态产物，Pages legacy + Cloudflare 代理）：
  - 内容分站：`sites.guobao.org`（建筑 5469）、`relics.guobao.org`（文物 195）、`nature.guobao.org`（自然 100）、`craft.guobao.org`（非遗 300）
  - 图片分站：`sitesimg.guobao.org`（0 张说明页）、`relicsimg.guobao.org`（157 张）、`natureimg.guobao.org`（100 张）、`craftimg.guobao.org`（299 张）
- **生成/部署脚本**：`scripts/build-subsites.mjs`（`npm run subsites:build`，可带分站 key 参数局部重建）、`scripts/deploy-subsites.mjs`（`npm run subsites:deploy`）；分站专用 deploy key 存于 `gh_api_env\subsites_deploy\`（不进仓库）；详见 `DEPLOYMENT.md` §1/§7
- **验证**：8 个域名与抽样页面/图片/JSON 全部 200；内容分站本地链接 0 broken；390px 移动端无横向溢出
- **新仓库**：`guobaoorg/guobao`（public），已推送 `main` 与 `test` 分支
- **GitHub Actions**（`.github/workflows/deploy.yml`）：
  - `push main` → 构建校验：`verify-migration` + `verify-content --gate` + `npm run build`（不部署）
  - `push test` → 同等校验 + `npm run build` + 部署到 GitHub Pages → `test.guobao.org`
  - Secrets：`GEO_KEY`、`GEO_KEY_TEST`（均与本地 `data/.geo-key` 一致）
  - `SITE_URL` / `SITE_DOMAIN` 在 test 分支自动注入为 `https://test.guobao.org` / `test.guobao.org`
- **Pages**：build_type=workflow，自定义域名 `test.guobao.org`；`github-pages` 环境已允许 `main` 与 `test` 分支
- **生产 `guobao.org`**：仍由旧仓库 `guobaoorg/www` 提供，**未改动**；正式切换时需同步把分站跨站链接改回 `https://guobao.org`
- **本地推送注意**：当前环境 `github.com:443` 直连不稳定，已配置 `ssh-origin`（`ssh://git@ssh.github.com:443/guobaoorg/guobao.git`）并使用临时 deploy key 推送

---

## 9. 已知限制与遗留问题（2026-12-17 UI 审计后）

| # | 问题 | 说明 |
|---|------|------|
| 1 | 生产切换未执行 | `guobao.org` 仍由 `guobaoorg/www` 提供；DNS / 301 / 回滚及分站跨站链接切换须用户明确确认 |
| 1b | `sitesimg.guobao.org` 暂无图 | manifest 无建筑图片，当前为诚实说明页（0 张）；后续补建筑图片后重建该分站即可 |
| 2 | `/map/` 性能 | 一次加载 6064 点位，TBT 偏高（旧 Lighthouse 性能 57）；本轮修复 CSS/布局/对比度但未重跑 Lighthouse，下一步可按区域/缩放聚合延迟加载 |
| 3 | 小触控控件 | 首页/详情页 28–32px 控件通过 WCAG 24px 最低线，低于 44px 推荐值 |
| 4 | craft 列表超长 | 300 卡在 390px 下页高约 36k px，尚未分页；gallery 已做 36 项渐进加载 |
| 5 | 英文 craft 部分正文模板化 | 不属 UI 缺陷，出版级精修可继续加强 |
| 6 | 隐藏中文来源 | `src/content/en/craft` 180 条与 `nature` 10 条 `sources` 仍中文（模板不渲染，不展示给用户） |
| 7 | 图片作者署名原名 | 89 个英文页保留中文 Wikimedia 作者名，属署名信息应保留 |
| 8 | ~~本轮 UI 修复未提交推送~~ | ✅ 已提交 `bd68442a` 并推送 `main` 与 `test` |

---

## 10. 文档索引

| 文档 | 内容 | 何时看 |
|---|---|---|
| `MASTER-PLAN.md` | **v3.0 唯一执行计划**（六阶段、质量门、里程碑） | 先看全局与进度 |
| `CONTENT-STANDARD.md` | 内容写作与验收标准 v1.0 | 做内容时 |
| `REFACTOR-PLAN.md` | v2.0 总体计划（设计依据，路线部分已被 MASTER-PLAN 取代） | 理解设计背景 |
| `NEW-SITES-CONTENT-PLAN.md` | 三分站内容计划（验收部分已被取代） | 做内容参考 |
| `DEPLOYMENT.md` | 部署手册 v3（主站 + 8 个分站 / test 环境 / Secrets / CI 流程 / 分站增量更新） | 部署时 |
| `PROJECT-SUMMARY.md` | 本文件（项目总结） | 了解现状 |
| `HANDOFF.md` | **AI 交接文档**（新 AI 先读这个） | **接手第一步** |
| `reports/content-audit.md` | 内容质量审计报告（自动生成） | 查验证状态 |

---

*总结完。所有数量、命令、文件清单均以 2026-12-16 项目实际状态为准。*
