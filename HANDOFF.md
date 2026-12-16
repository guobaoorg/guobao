# HANDOFF.md · 国保地图（guobao.org）重构项目 · AI 交接文档

> 写给**接手这个项目的下一个 AI**。先读本文，再按需读 `PROJECT-SUMMARY.md`、`REFACTOR-PLAN.md`。
> 最后更新：2026-12-16。
> ⚠️ 执行计划以根目录 `MASTER-PLAN.md`（v3.0，2026-12-16）为准；本文档 §7 待办已被新计划重排（审核结论：三站 243 条内容为模板文，需重做）。

---

## 0. 一分钟上手

```bash
cd C:/Users/yuyan/Desktop/guobao
npm run build        # 全量：prebuild（坐标管线+搜索索引+CNAME）→ astro build → dist/（13150 页）
# 本地预览（沙箱/本机起不了 astro dev 时）：
cd dist && python -m http.server 4321 --bind 127.0.0.1   # 访问 http://127.0.0.1:4321/
# 校验：
node scripts/verify-migration.mjs      # 5469 迁移一致性 + id-坐标对齐
node scripts/verify-new-sites.mjs      # 三分站 AI 多维自验证（5 维度）
```

**项目一句话**：把旧站"国保地图 guobao.org"（5469 条全国重点文物保护单位）重构成 Astro 5 全静态站；主站 + relics/nature/craft 三个新分站在**同一个仓库**（路径分区），图片分站机制已定义、未上线。

**当前进度**：四步走已❸步（搭站✅ / 填旧内容✅ / 三分站试点✅）；**第四步国保重做未开始**；本地未 git init / 未部署。

---

## 1. 这个项目的「用户已确认的硬规则」（不要推翻）

| # | 规则 | 备注 |
|---|------|------|
| 1 | **Astro 5 全静态**（SSG），不用 Vue/React | 旧 Vue 代码在 `legacy-vue/`（归档不要动）；`old/` 是旧站（参考不要动） |
| 2 | **内容 = Markdown，中英分仓**：`src/content/zh/**` 与 `src/content/en/**`，同 id 互链 | 英文是**重写**不是直译 |
| 3 | **坐标不进 Markdown**；单独加密文件 `data/coordinates.enc.json` + `data/site-coordinates.enc.json`，前端运行时解密 | 用户明确强调的合规红线，见 §4 |
| 4 | **根路径中文、`/en/` 英文** | `prefixDefaultLocale: false`；`localePath(path, lang)` 处理 |
| 5 | **没有人工核验**，全部由 AI 完成，质量靠 `verify-new-sites.mjs` 的 5 维自验证 | 用户 2026-12-12 明确说"没有人工核验，全由 AI，多想点办法多维度验证" |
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
- `.gitignore` 已忽略 `data/.geo-key`、`data/coordinates.enc.json`、`data/coordinates.sample.json`；**⚠️ 还没忽略 `data/site-coordinates.enc.json`，接手后第一件事补上**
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

---

## 6. 内容数据模型速查

**buildings**（5469×2，`contentStatus: migrated`）：`id name province provinceName city district category era batch tags contentStatus` + sections(desc/hist/arch/feat)
**trails**（37×2）：`id title subtitle type icon color description stopCount` + sections(desc/route)
**relics**（144×2，published）：`id name era category museum province provinceName batch protection excavation tags confidence contentStatus sources` + sections(desc/hist/arch/feat)
**nature**（35×2，published）：`id name nameEn scientificName category protection iucn distribution province provinceName tags confidence contentStatus sources` + sections
**craft**（64×2，published）：`id name category subCategory level batch origin province provinceName inheritor tags confidence contentStatus sources` + sections

**参照表** `data/fact-reference.json`：
- `forbiddenExportRelics.batch1_2002`（64 条）/ `batch2_2012_painting`（37 条）/ `batch3_2013`（43 条，**应为 94 条，待补**）
- `nationalParks`（5）/ `worldNaturalHeritage`（15）/ `flagshipSpecies`（15）

**AI 多维自验证 5 维度**（`scripts/verify-new-sites.mjs`）：
1. 结构校验（必填字段 + 分段 ≥3）
2. 跨字段一致性（年代×类别矩阵 / 博物馆省份×坐标省份 / 物种×保护级别）
3. 知识库交叉比对（fact-reference）
4. 内容-元数据一致性（正文实体 vs frontmatter）
5. 置信度分级（high/medium/low）

---

## 7. 待办（按优先级）

### P0（接手先做，半天内）
1. **`git init` + 首次提交**（当前不是 git 仓库！），把 `data/site-coordinates.enc.json` 加进 `.gitignore`，检查 `data/.geo-key` 未被提交
2. 推 GitHub → 配 Pages（Settings→Pages→Source: GitHub Actions）→ 配 `GEO_KEY` secret → 建 `test` 分支验证 `test.guobao.org` 流程（见 `DEPLOYMENT.md` §2A）
3. 本地 `npm run build` 确认仍 13150 页 0 错误；`verify-migration.mjs` + `verify-new-sites.mjs` 全过

### P1（第四步之前 / 补齐第三站试点）
4. relics 参照表补全至 195 件（第三批缺 51 件：补 `batch3_2013` 数组 → 重跑 `gen-relics.mjs` → `verify-new-sites.mjs`）
5. craft 扩展（64 → ~300）：在 `gen-craft.mjs` 的 `CRAFTS` 数组追加
6. nature 古树名木（计划 ~50 株一级古树：加数据 + 生成）
7. 写 `scripts/fetch-images.mjs` 实际采图（台北故宫 CC BY / Wikimedia）+ `image-manifest.json` + 图片分站仓库；配合 `ImageWithAttribution.astro` 上传线
8. 修复 21 条 medium 告警里确实可修的（年代×类别矩阵补全如唐代玉器；实体提取收紧）

### P2（第四步 国保重做 —— 最大工程量）
9. 5469 条逐条出版级重做（S ~200 / A ~1500 / B ~3700 分级，见 REFACTOR-PLAN §3.4）；改造 `verify-migration` 为内容质量门
10. 三站独立子域名拆分（relics.guobao.org 等），图片分站独立仓库
11. 路线 cross.json 6 条跨省聚合迁移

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
| 为什么有这个项目 / 站点矩阵 / 四步走 | `REFACTOR-PLAN.md` §0-§1 |
| 内容分级 / 坐标方案 / 图片方案 | `REFACTOR-PLAN.md` §3 §6 §7 |
| 三分站内容怎么写 / 数据源 / 验证 | `NEW-SITES-CONTENT-PLAN.md` |
| 怎么部署 / test 分支 | `DEPLOYMENT.md`（尤其 §2A） |
| 现状汇总（给负责人看） | `PROJECT-SUMMARY.md` |
| 上次干了啥 | `.workbuddy/memory/2026-12-11.md`（含 12-12、12-13 追加） |
| 验证结果 | `reports/new-sites-verification.md` |

---

*交接完。遇到不确定的：先读 `REFACTOR-PLAN.md` 找设计依据；改坏了 `git checkout`（如果已 init）；拿不准是否该动用户线上，先问用户。*
