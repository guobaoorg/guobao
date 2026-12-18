# HANDOFF.md · 国保地图（guobao.org）重构项目 · AI 交接文档

> 写给**接手这个项目的下一个 AI**。先读本文，再按需读 `PROJECT-SUMMARY.md`、`REFACTOR-PLAN.md`。
> 最后更新：2026-12-18（《CONTENT-UPGRADE-PLAN》阶段 0–6 完成并全量验收：6284 条内容 pass、780 图 0 fail、14347 页构建成功、路由/SEO 0 错 0 警告；国保建筑 5,469 条本轮未动）
> 当前执行计划：`CONTENT-UPGRADE-PLAN.md`（阶段 0–6 已完成，最后国保建筑专项暂缓）。`CONTENT-STANDARD.md` 已升 v1.1；旧 `MASTER-PLAN-v4.md` 仅作历史。
> 部署基线：仍按 `test` 分支 → `test.guobao.org` 验收；生产 `guobao.org` DNS/301 切换未做，勿动。
> 2026-12-18 收口：里程碑提交 `dd8eafb7` + CI 修复 `a501ecac` 已推送 main/test，GitHub Actions main/test 均成功，`test.guobao.org` 已部署并抽查 200（地图 HTML 9.4KB、图片台账 780 图、新条目改名与 silk-road 路线链接正确）；7 个分站（relics/nature/craft 内容分站 + relicsimg/natureimg/craftimg/sitesimg 影像分站）已重建并部署，`relicsimg.guobao.org/data/images.json` 为 381 图；`sites.guobao.org` 因本轮国保建筑未改动保持原状。CI 修复：`prebuild-geo.mjs` 现自动运行 `build-image-ledger.mjs`，使 `/data/image-ledger.json` 与 `.csv` 在干净 CI 环境也能生成。
> 待办/遗留：① 36 条国内文物/技艺缺图 `pending-review`（宁缺毋滥，未找到同时满足直接对应 + 免费商用可核验来源）；② 国保建筑专项（S/A/B 分级重写与配图，独立计划）；③ 国保建筑仍有 1,193 条英文段落开头句复用（v1.1 `opening_reused` 编辑门当前只覆盖 relics/nature/craft/trails 四站）；④ `/map/` 性能优化已完成（懒初始化 + 地图 JSON 拆包 + ARIA），Lighthouse 未重跑；⑤ 海外新增 110 条中文正文数据驱动比例偏高、部分 nature/craft 英文存在机械句式，后续内容专项可继续打磨；⑥ 6 条新路线约 1500–2200 汉字未完全达 2500 字目标。

---

## 0. 一分钟上手

```powershell
cd C:\Users\yuyan\Desktop\guobao
npm run build              # prebuild-geo → astro build → dist/（14,347 页）
npm run preview            # 本地预览 dist（http://localhost:4321）
npm run verify:all         # 迁移 + 质量门 + trails + images + routes + SEO 全套校验
```

**项目一句话**：把旧站“国保地图 guobao.org”（5469 条全国重点文物保护单位）重构成 Astro 5 全静态站；主站 + relics/nature/craft 三个分站在同一仓库（路径分区），中文根路径、英文 `/en/` 对称路由；首页为全屏可缩放卫星地球，地图坐标加密分离。网站品牌名：**国宝地图**。

**当前进度（2026-12-18 里程碑）**：
- 阶段 0 ✅ 质量门 v1.1 + trails 口径统一 + 新基线。
- 阶段 1 ✅ 非遗技艺 300 条重写；阶段 2A ✅ 自然 100 条精修；阶段 3 ✅ 海外馆藏 110 → **220 件**（新增 110 件克利夫兰艺术博物馆 Open Access CC0，书画 36 / 瓷器 38 / 青铜 21 / 金银 2 / 玉 6 / 漆 1 / 竹木 6；馆藏号根号 + 图片 URL 双重去重；中英文、图片 480/800/1600 WebP、坐标、来源全配）。
- 阶段 2B ◐ 国内文物/技艺补图：从 39 条缺图降至 **36 条 pending-review**（补 3 张缺失：错金银镶松石狩猎纹铜伞铤、吴“赤乌十四年”款青釉虎子、五代耀州窑摩羯形水盂；另给国博藏三彩骆驼载乐俑加 1 张第二视角图）；补图图片全部来自 Wikimedia Commons，逐张核验许可与作者并写入图片台账。
- 阶段 4A/4B ✅ 路线 43 条来源补齐 + 扩写，新增 6 条主题路线（`five-kilns`、`jiangnan-gardens`、`grotto-art-corridor`、`silk-road`、`huizhou-villages`、`beijing-axis`），合计 **49 条 trail**（zh/en 各 49，12 条跨省中英对应，0 fail 0 warn）。
- 阶段 5 ✅ 详情页事实卡（FactCard）+ 相关条目（RelatedItems，基于 `data/relations.json`）+ 6 个策展专题中英文页（`overseas-museums:12, five-kilns:11, jiangnan-gardens:10, grottoes:7, tea-culture:10, silk-road:7`）。
- 阶段 6 ✅ `/map/` 首次进入空闲时再加载 + 建筑/文物/自然/技艺数据拆为 `/data/map-zh.json`（1.31MB）与 `/data/map-en.json`（1.64MB），页面 HTML 从约 2.1MB 降至约 9KB；主题与图例改为 button + `aria-pressed`，统计栏 `aria-live`；英文路线详情页 `## Route` 正常渲染路线停靠点。Lighthouse 未重跑。
- 全站体量：published 条目 **6,284**（relics 415 = 国内 195 + 海外 220 / nature 100 / craft 300 / buildings 5,469，另 trails 49）；**780 张图片**（missing 36；风险 low 448 / low-medium 331 / medium 1；CC0 313、CC BY-SA 4.0 241、Public Domain 71、CC BY-SA 3.0 69 等；`verify-images` 0 fail 0 warn）；图片台账输出 `data/image-ledger.json`、`public/data/image-ledger.json`、`public/data/image-ledger.csv`、`reports/IMAGE-LEDGER.md`，并上线 `/image-ledger/` 与 `/en/image-ledger/`。
- 最终验收（2026-12-18 本地）：`npm run build` → 14,347 页；`npm run verify:all` exit 0 → 迁移校验通过；质量门 6284 条全 pass 0 warn 0 fail；trails 49 zh/49 en 0 fail；images 780 0 fail；路由/内链 314,540 全过；SEO 标题/描述重复组 0，OG/Twitter/JSON-LD 结构通过。
- 关键约定：`verify-content.mjs` 的 `opening_reused` / `opening_reused_en` 检查当前只对 `relics/nature/craft/trails` 四站生效，国保建筑保留既有内容等待建筑专项；不要误认为建筑已过 v1.1 编辑门。
- 构建提示：Astro content layer 的自定义 loader 会受 `node_modules/.astro/data-store.json` 缓存影响；若改了 frontmatter（如名称）且新构建页面仍显示旧值，先删除 `node_modules/.astro` 与 `.astro` 再 `npm run build`。另勿留长期 HTTP 预览服务占用 `dist`，会拖慢/阻止目录替换。
- 图片与台账注意：不要随意重跑 `.deploy/overseas/expand-v3.mjs`，它会覆盖 22 条手工补写段与 4 个改名（`cma-95208` 任预山水图 / `cma-159099` 多乳博局式镜（1995.295） / `cma-159102` 多乳博局式镜（1995.298） / `cma-131794` 汉青釉壶）；如确需重跑先清理 ledger 中 `note === 'Cleveland Museum of Art Open Access (CC0)'` 的新条目与 manifest 对应 itemId/图片目录。改 content 名称后按顺序重跑 `build-image-ledger.mjs` → `build-curations.cjs` → `build-relations.mjs` → `npm run build`。
- 历史版本（2026-12-17 及之前）：阶段 0–4 全量完成、全站 UI 审计修复、里程碑提交 `65c22350` → `bd68442a` → `cfd220d6`（旧 556 图 / relics 195 / trails 43 基线，已推送 main 与 test）。

---

## 1. 这个项目的「用户已确认的硬规则」（不要推翻）

| # | 规则 | 备注 |
|---|------|------|
| 1 | **Astro 5 全静态**（SSG），不用 Vue/React | 旧 Vue 代码在 `legacy-vue/`（归档不要动）；`old/` 是旧站（参考不要动） |
| 2 | **内容 = Markdown，中英分仓**：`src/content/zh/**` 与 `src/content/en/**`，同 id 互链 | 英文是**重写**不是直译 |
| 3 | **坐标不进 Markdown**；单独加密文件 `data/coordinates.enc.json` + `data/site-coordinates.enc.json`，前端运行时解密 | 用户明确强调的合规红线，见 §4 |
| 4 | **根路径中文、`/en/` 英文** | `prefixDefaultLocale: false`；`localePath(path, lang)` 处理 |
| 5 | **没有人工核验**，全部由 AI 完成，质量靠 `verify-content.mjs` 的 7 维自验证 | 用户 2026-12-12 明确说"没有人工核验，全由 AI，多想点办法多维度验证" |
| 6 | **干净目录式 URL**：`build.format: 'directory'` | `/relics/`、`/relics/{id}/`、`/map/`、`/en/relics/`（**不要改回 `file`**） |
| 7 | **不改主站线上**：新东西全在 `test` 分支测试（`test.guobao.org`），`main` 才是生产（guobao.org） | 用户 2026-12-13 要求 |
| 8 | **首页要有地图 + 图层选择**：默认全部国宝点位，按钮切换 建筑/文物/自然/技艺 | 用户 2026-12-13 要求，已实现 |
| 9 | 删除/不做：猜保小游戏、省保、不做非免费商用图 | 见 REFACTOR-PLAN §5.3 |
| 10 | 图片只认免费商用：**台北故宫 CC BY 4.0** + Wikimedia Commons（BY/BY-SA/CC0/PD，**拒绝 NC/ND**）；北京故宫非遗可用 | 用户 2026-12-12 要求"真实、高质量、可免费商用" |

---

## 2. 目录速查（改什么看哪里）

| 要改的东西 | 文件 |
|---|---|
| 内容 schema（8 个 collection） | `src/content/config.ts` |
| 内容 loader（frontmatter + `##` 分段 → `data.sections`） | `src/content/loader.ts` |
| 页面（18 个 .astro） | `src/pages/`（见 §3 路由表） |
| 地图岛屿（Leaflet+聚类+时间轴+主题图层） | `src/islands/map.ts` |
| 搜索岛屿（Fuse.js） | `src/islands/search.ts` |
| 坐标解密 | `src/utils/geo-decrypt.ts`（Web Crypto） + `src/utils/geo-key.ts`（密钥拼装） |
| 密钥片段（构建期生成） | `src/utils/geo-parts/{palette-nums,era-order,zoom-cfg,cat-icons}.ts` |
| 旧站配置移植（朝代/类别/省份样式） | `src/utils/config.ts` |
| 双语字符串 / localePath | `src/utils/i18n.ts` |
| 图片分站 URL | `src/utils/images.ts` + `src/components/ImageWithAttribution.astro` |
| 构建前管线（prebuild） | `scripts/prebuild-geo.mjs` |
| 迁移旧数据 | `scripts/migrate-to-new-format.mjs`、`migrate-trails-full.mjs`、`lib/slug.mjs` |
| 三分站内容生成 | `scripts/gen-relics.mjs`、`gen-nature.mjs`、`gen-craft.mjs` |
| 坐标提取/加密 | `scripts/extract-coordinates.mjs`（建筑）、`extract-site-coordinates.mjs`（三站） |
| 密钥注入 | `scripts/inject-geo-key.mjs` |
| 搜索索引 | `scripts/build-search-index.mjs` |
| 校验 | `scripts/verify-migration.mjs`、`verify-new-sites.mjs` |
| 权威事实参照表（改内容数据源） | `data/fact-reference.json` |
| 博物馆坐标 | `data/museum-coordinates.json` |
| 部署 | `.github/workflows/deploy.yml`、`DEPLOYMENT.md` |
| 计划/交接/总结 | `REFACTOR-PLAN.md`、`NEW-SITES-CONTENT-PLAN.md`、`PROJECT-SUMMARY.md`、`HANDOFF.md` |

---

## 3. 路由表（中英各一套，英文加 `/en` 前缀）

| URL（中文） | 文件 | 说明 |
|---|---|---|
| `/` | `src/pages/index.astro` | 首页：Hero + 统计 + **首页地图（compact 多主题图层）** + 足迹 + 浏览维度 |
| `/map/` | `src/pages/map.astro` | 完整地图页（时间轴 + 图例 + 主题图层） |
| `/search/` | `src/pages/search.astro` | Fuse.js 搜索 |
| `/building/{省}/{slug}/` | `src/pages/building/[...id].astro` | 建筑详情（5469×2） |
| `/trail/` `/trail/{id}/` | `src/pages/trail/index.astro` + `[...id].astro` | 路线 37×2 |
| `/province/{id}/` | `src/pages/province/[...id].astro` | 省份页 |
| `/city/{省}/{市}/` | `src/pages/city/[...path].astro` | 城市页 |
| `/tag/{tag}/` | `src/pages/tag/[...name].astro` | 标签页 |
| `/eras/` `/categories/` | `eras.astro` / `categories.astro` | 索引页 |
| `/gallery/` | `gallery.astro` | 瀑布流画廊（占位图） |
| `/relics/` `/relics/{id}/` | `relics/index.astro` + `[...id].astro` | 文物站 144×2 |
| `/nature/` `/nature/{id}/` | `nature/index.astro` + `[...id].astro` | 自然站 35×2 |
| `/craft/` `/craft/{id}/` | `craft/index.astro` + `[...id].astro` | 非遗站 64×2 |

**路由注意**（踩过的坑，务必遵守）：
- 带 `/en/` 前缀的页面用 **catch-all 参数** `[...id].astro`（单段 `[id]` 不能含斜杠）
- 收集"城市/标签/省份"列表时**只用中文 collection**（否则中英两套值会生成重复页）
- 每个 `[...id].astro` 的 `getStaticPaths` 返回英文路径要显式拼 `en/` 前缀

---

## 4. 坐标合规方案（红线，别碰坏）

```
data/.geo-key（64位hex，不进git）
   │ inject-geo-key.mjs：拆4段 → base64偏移混淆 → src/utils/geo-parts/*.ts（4个"不起眼"文件）
   │ extract-coordinates.mjs：旧Excel → data/coordinates.enc.json（AES-256-GCM）；5469条
   │ extract-site-coordinates.mjs：三站 → data/site-coordinates.enc.json（240条）
   ▼ prebuild-geo.mjs 构建前复制 → public/data/ → dist/data/
浏览器：fetch 加密文件 → geo-key.ts 拼装密钥（逆变换）→ geo-decrypt.ts Web Crypto 解密 → 地图标点
```

**关键约束**：
- `extract-coordinates.mjs` 与 `migrate-to-new-format.mjs` **必须共用 `scripts/lib/slug.mjs`**（`slugify` + `dedupeSlug`）→ 内容 id 与坐标 id 严格对齐（已校验 5469↔5469）
- **任何 Markdown 不能出现 lng/lat**；`dist/` 里不能出现明文经纬度（构建后 `grep` 验证过）
- `.gitignore` 已忽略 `data/.geo-key`、`data/coordinates.enc.json`、`data/coordinates.sample.json`、`data/site-coordinates.enc.json`、`public/data/`、`public/search-index.json`、`public/CNAME`、`dist/`、`.astro/`（2026-12-16 已补齐）
- 威胁模型是"防顺手抓取/搜索引擎/明文仓库"，**不是**防专业逆向（用户已接受，别再卷）

---

## 5. 踩坑记录（省你时间）

| 坑 | 表现 | 解法 |
|---|---|---|
| Astro 5 loader API | 旧写法 `{srcDir, selector}` 报错 | 用 `LoaderContext`（`store`, `parseData`, `generateDigest`, `config.root`）+ `store.set({id,data,filePath,body,digest})` |
| schema strip 扩展字段 | `sections`/`body` 丢失 | schema **显式声明** `sections: z.record(z.string(),z.string())`, `body: z.string()`（passthrough 在 parseData 不生效） |
| `sections` 位置 | 页面 `building.sections` undefined | 在 **`entry.data.sections`** |
| YAML `#` 是注释符 | `color: #E65100` → null | 一律加引号 `color: "#E65100"`；生成脚本用 `yamlStr()` |
| 旧 Excel 列错位 | PCN/PEN 列实际是"年代"不是类别 | 以数据为准：`r[2]/r[3]`=年代、`r[4]/r[5]`=类别、`r[6]/r[7]`=批次、`r[8]/r[9]`=省、`r[10]/r[11]`=市、`r[12]/r[13]`=区县、`r[14]/r[15]`=lng/lat、`r[16..23]`=四段长文、`r[24]/r[25]`=标签 |
| 路线 type 缺失 | 单个路线 JSON 无 type | type 在 `old/{lang}/trail/registry.json`（按 id 查） |
| cross.json 结构不同 | 它是 `{bs:[],ds:[]}` 跨省聚合 | 不是单条路线，迁移时跳过，内容重做阶段处理 |
| 验证脚本要求 era | nature/craft 没有年代字段 → 全 low | `checkStructure` 的 required 按分站区分：只有 relics 必填 era |
| 沙箱 dev server | `npx astro dev` 卡死（Vite deps 清理被 safe-delete 拦） | 预览用 `cd dist && python -m http.server 4321`；`build.format: directory` 才是目录式 URL |
| 后台进程被回收 | 上一轮 `(python ... &)` 起的服务器下轮就没了 | 用 `run_in_background: true` 的持久后台任务（bash 工具） |
| 首页 portals 指外链 | 首页四大主题卡片指向 `https://relics.guobao.org` | 三站目前在主仓库内，改站内 `localePath`（relics/nature/craft）；sites 仍是外部子域名 |
| 生成内容混英文 | 中文段落里出现 `biodiversity`/`heritage` | 生成脚本模板字符串要写中文，逐条检查 |
| **Leaflet CSS 从未引入** | 地图页/首页地图 pane、tile、marker、控件按文档流竖排，`scrollWidth=2427`、页高约 5000px | `BaseLayout.astro` 顶部在 `global.css` 之前 import `leaflet/dist/leaflet.css` 与 `leaflet.markercluster/dist/MarkerCluster.css`；地图样式统一进 `src/styles/global.css` |
| **英文内容页元数据仍为中文** | 英文站 UI 混入中文年代、类别、馆名、批次、分布、来源、作者 | 英文 frontmatter 做可见字段本地化；`src/content/en` 可见文本 CJK 扫描为 0（仅隐藏 `craft.sources`/`nature.sources` 部分中文，及图片作者署名保留原名） |
| **Astro 数据缓存双份** | 源文件与 dev 已更新，但 `dist` 仍产出旧内容 | dev 用 `.astro/data-store.json`，build 用 `node_modules/.astro/data-store.json`；内容大改后若 `dist` 与源不一致，先删这两处缓存再 `npm run build` |

---

## 6. 内容数据模型速查

**buildings**（5469×2，全部 published）：`id name province provinceName city district category era batch tags contentStatus` + sections(desc/hist/arch/feat)
**trails**（43×2，中英对称 + 6 cross）：`id title subtitle type icon color description stopCount` + sections(desc/route)
**relics**（195×2，全部 published）：`id name era category museum province provinceName batch protection excavation tags confidence contentStatus sources` + sections(简介/历史/本体/价值)
**nature**（100×2，全部 published）：`id name nameEn scientificName category protection iucn distribution province provinceName tags confidence contentStatus sources` + sections
**craft**（300×2，全部 published）：`id name category subCategory level batch origin province provinceName inheritor tags confidence contentStatus sources` + sections(简介/历史渊源/技艺流程/文化价值)

**参照表** `data/fact-reference.json`：
- `forbiddenExportRelics.batch1_2002`（64 条）/ `batch2_2012_painting`（37 条）/ `batch3_2013`（43 条，**应为 94 条，待补**）
- `nationalParks`（5）/ `worldNaturalHeritage`（15）/ `flagshipSpecies`（15）

**AI 多维自验证（`scripts/verify-content.mjs` → `reports/content-audit.md/.json`）**：7 维度 = 结构 / 反模板 / 具体性 / 事实一致 / 双语 / 坐标 / 图片合规；判定 pass / warn / fail，`--gate` 要求 published 全部 pass。标准见 `CONTENT-STANDARD.md`。`verify-new-sites.mjs` 已退役（仅作历史记录）。

---

## 7. 待办与完成状态（2026-12-17 更新）

### 内容与图片（阶段 0–4，已完成）
- [x] 阶段 0–1：发布阻断修复、路由/导航/主题/无障碍、`CONTENT-STANDARD.md`、`verify-content.mjs` 与全套 verify 脚本
- [x] 阶段 2：图片体系 556 张（relics 157/195、nature 100/100、craft 299/300），全部免费商业许可、署名完整；194 张 fallback 显式标注“非该条目专属实拍”
- [x] 阶段 3：relics 195 / nature 100 / craft 300 全部 published pass（`verify-content --gate` 6064 条全过）
- [x] 阶段 4：buildings 5469 全量 published pass；trails 43 对中英 + 6 cross 校验 0 fail
- [x] 本地构建 13,879 页，`verify:all` 全绿；已推送里程碑 `65c22350` 到 `main` 与 `test`

### 全站 UI 审计（2026-12-17，已完成并提交推送）
| 问题 | 修复 | 验证 |
|---|---|---|
| Leaflet CSS 从未引入，地图页/首页地图布局损坏（`scrollWidth=2427`、页高 ~5000px） | `BaseLayout.astro` import Leaflet + MarkerCluster CSS；全部地图样式移入 `global.css`，flex/绝对定位/视口高度重写 | 桌面 `/map/` `sw=1440, sh=1234`，地图区 1374×914；移动 `sw=390, sh=930` |
| 地图标签/英文地图出现 `undefined`；图例、统计、弹窗未本地化 | `getCategoryLabel` 改用 `label/labelEn`；`map.ts` 增加 `mapLang`；地图数据补 `t/g/nameEn` | 中英地图图例、统计、弹窗、年代轴正常 |
| 暗/亮主题对比度不足；accent 按钮浅色下不可读 | 新增 `--accent-contrast`；调整 `--text-muted`/`--text-secondary`；cluster 44px | 主题切换持久化（`localStorage.guobao_theme`）通过；地图 cluster 44px |
| 194 张 fallback 描述 `undefined所属…` | 重写中英文描述；全部 556 条 `descriptionEn` 补齐 | `verify-images` 556/0/0 |
| 英文页面混中文（UI 模板、文物/自然/非遗/建筑/路线元数据） | 模板本地化；英文可见 frontmatter/正文全量英译；仅图片作者署名保留原名、`/en/404/` 中文首页语言链接 | dist 6938 个英文 HTML 扫描：仅 90 个文件含 CJK = 1 个语言链接 + 89 个图片作者署名 |
| 英文 404 仍为中文体验 | 根 `404.astro` 对 `/en/*` 路径 `location.replace('/en/404/')` | `/en/this-page-does-not-exist/` → `/en/404/`，title/h1 英文 |
| 画廊页初始高度 29,442px，图片全部一次性加载 | 中英画廊 `PAGE_SIZE=36` 渐进加载 + “加载更多图片 / Load more images”；筛选重置 36 | 初始 36 项 sh=4329，点击后 72 项 |
| 建筑详情位置标签重复（市=区县或区=区县，436 页） | zh/en building 详情模板对 `provinceName/city/district` 去重 | 英文 City Hall：`Hong Kong Special Administrative Region Zhongxi District` 不再重复 |

### 三级域名分站（2026-12-17，已全部上线）
- [x] 用 `scripts/build-subsites.mjs` 从 `dist/` 派生 8 个静态分站，`scripts/deploy-subsites.mjs` 创建仓库/专用 deploy key/Pages 并推送
- [x] 内容分站：`sites.guobao.org`、`relics.guobao.org`、`nature.guobao.org`、`craft.guobao.org`（分站根路径、canonical/OG/JSON-LD 改写、图片指向 `https://{theme}img.guobao.org`）
- [x] 图片分站：`relicsimg.guobao.org`（157 张）、`natureimg.guobao.org`（100 张）、`craftimg.guobao.org`（299 张）、`sitesimg.guobao.org`（0 张说明页）；卡片标题取条目 frontmatter `name`，`/data/images.json` 正常
- [x] 8 个分站域名全部实测 200；本地静态链接 0 broken；390px 移动端无横向溢出
- [x] 详见 `DEPLOYMENT.md` §1/§7（含增量更新方式与专用密钥路径）

### 仍待处理 / 已知限制
1. **生产切换 / DNS / 301 / 回滚**：`guobao.org` 仍由旧仓库 `guobaoorg/www` 提供，须用户明确确认后再动；正式切换时还需将分站生成的主站跨站链接从 `https://test.guobao.org` 改为 `https://guobao.org` 并重建推送
2. **`sitesimg.guobao.org` 无图**：manifest 暂无建筑图片，为诚实说明页；后续补图后重新生成该图片分站即可
3. **性能复测**：本轮未重跑 Lighthouse；`/map/` 一次加载全部 6064 点位、TBT 偏高（旧基线 57/92/96/100），是下一步重点优化项
4. **小触控控件**：首页/详情页 28–32px 控件通过 WCAG 24px 最低线但低于 44px 推荐值
5. **长列表**：en/zh craft 300 卡在 390px 下页高约 36k px，尚未分页；gallery 已有渐进加载
6. **英文 craft 部分正文模板化**：不属 UI 范畴，但以“出版级”标准可继续精修
7. **主仓库脚本改动**：本轮新增 `scripts/build-subsites.mjs`、`scripts/deploy-subsites.mjs`、`package.json` 的 `subsites:build/deploy`、`.gitignore` 的 `.deploy/` 已提交并推送 `main`/`test`

详见 `PROJECT-SUMMARY.md` §7/§8/§9 与 `MASTER-PLAN-v4.md` 顶部执行快照。

---

## 8. 不要做的事

- ❌ 不要把坐标写进 Markdown 或任何提交进仓库的明文文件
- ❌ 不要把 `build.format` 改回 `'file'`（URL 会变成 `.html` 结尾，所有站内链接失效）
- ❌ 不要动 `old/`、`legacy-vue/`（历史归档）
- ❌ 不要删 `.workbuddy/`（项目记忆）
- ❌ 不要把北京故宫图片当免费图源（收费+拒绝 AI/数字展示用途）
- ❌ 不要做人工核验流程 / 不要让用户来复核（用户明确说 AI 自己做）
- ❌ 不要把 `guobao.org` 主站直接影响（新东西走 `test` 分支）
- ❌ 不要未经用户确认大改设计系统/站点矩阵/命名（都已收口）

---

## 9. 关键文件在哪（一张表定位）

| 想知道… | 读这个 |
|---|---|
| 为什么有这个项目 / 站点矩阵 / 四步走 | `REFACTOR-PLAN.md` §0-§1（路线部分以 `MASTER-PLAN.md` 为准） |
| 内容分级 / 坐标方案 / 图片方案 | `REFACTOR-PLAN.md` §3 §6 §7 |
| 现行总计划与阶段 | `MASTER-PLAN.md`（唯一执行依据） |
| 内容写作与验收标准 | `CONTENT-STANDARD.md` |
| 怎么部署 / test 分支 / 新仓库 | `DEPLOYMENT.md`（v2） |
| 现状汇总（给负责人看） | `PROJECT-SUMMARY.md` |
| 上次干了啥 | `.workbuddy/memory/2026-12-16.md` |
| 内容质量审计 | `reports/content-audit.md`（自动生成） |

---

*交接完。遇到不确定的：先读 `REFACTOR-PLAN.md` 找设计依据；改坏了 `git checkout`（如果已 init）；拿不准是否该动用户线上，先问用户。*
