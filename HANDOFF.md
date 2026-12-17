# HANDOFF.md · 国保地图（guobao.org）重构项目 · AI 交接文档

> 写给**接手这个项目的下一个 AI**。先读本文，再按需读 `PROJECT-SUMMARY.md`、`REFACTOR-PLAN.md`。
> 最后更新：2026-12-17（阶段 0–4 全部完成；阶段 5 本地全量构建与验收全绿，生产切换待确认）
> 唯一执行计划：`MASTER-PLAN-v4.md`（v4.0，2026-12-16）。`MASTER-PLAN.md` v3.0 仅作历史文档。
> 剩余事项：阶段 5 的**生产切换 / DNS / 301 / 回滚预案**，须获得用户明确确认后再执行；本地内容、图片与全量验收均已完成。

---

## 0. 一分钟上手

```powershell
cd C:\Users\yuyan\Desktop\guobao
npm run build              # prebuild-geo → astro build → dist/（约 13400+ 页）
npm run preview            # 本地预览 dist（http://localhost:4321）
npm run verify:all         # 迁移 + 质量门 + trails + images + routes + SEO 全套校验
```

**项目一句话**：把旧站“国保地图 guobao.org”（5469 条全国重点文物保护单位）重构成 Astro 5 全静态站；主站 + relics/nature/craft 三个分站在同一仓库（路径分区），中文根路径、英文 `/en/` 对称路由。

**当前进度（2026-12-17）**：
- 阶段 0 ✅ 发布阻断修复：英文路由/导航收口、`/building` 列表、404、主题跟随系统与无障碍、移动菜单焦点管理、CI 质量门、sitemap/robots/manifest。
- 阶段 1 ✅ 内容与体验基线：trails 43 对中英/6 条跨省校验 0 错；SEO 检查器（标题/描述/OG/Twitter/JSON-LD，13,879 页 0 错误 0 警告）；无障碍、搜索、sitemap、路由检查均全绿。
- 阶段 2 ✅ 图片体系：manifest **556 张**（relics 157/195≈80.5%、nature 100/100、craft 299/300≈99.7%，整体 556/595≈93.4%），`verify-images` 556 images / 0 fail / 0 warn；全部许可白名单合规、署名/来源完整；relics 157 张全部为条目直接对应图，nature/craft 中 194 张同类门类参考图已在描述中显式标注“非该条目专属实拍”。
- 阶段 3 ✅ 内容扩容与质量门：relics 195、nature 100、craft 300、buildings 5469 全部 published pass；`verify-content --gate` 6064 条全 pass、0 warn / 0 fail；`scripts/verify-migration.mjs` 已修复 Excel 空期望值误报。
- 阶段 4 ✅ 国保建筑 5469/5469 published pass（去模板化重写通过质量门）。
- 阶段 5 🔄 本地全量回归通过：全新 `npm run build` 生成 **13,879 页**；`npm run verify:all` exit 0（迁移 4 项、质量门 6064、trails 43、图片 556、路由/内链 292,028、SEO 13,879、标题/描述重复组 0）。**生产 `guobao.org` 仍由旧仓库 `guobaoorg/www` 提供，DNS/生产切换、301 与回滚预案尚未执行，勿动，须用户明确确认。**
- 未提交改动仍较多（src/content 批量重写、新图片、脚本与文档）；本轮完成后将统一提交推送 `main` 与 `test`。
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

---

## 6. 内容数据模型速查

**buildings**（5469×2，`contentStatus: migrated`）：`id name province provinceName city district category era batch tags contentStatus` + sections(desc/hist/arch/feat)
**trails**（37×2）：`id title subtitle type icon color description stopCount` + sections(desc/route)
**relics**（144×2，除示范样条 `bianzhong-chime-bells-of-marquis-yi-of-zeng` 为 published 外均为 draft）：`id name era category museum province provinceName batch protection excavation tags confidence contentStatus sources` + sections(简介/历史/本体/价值)
**nature**（35×2，除示范样条 `giant-panda` 为 published 外均为 draft）：`id name nameEn scientificName category protection iucn distribution province provinceName tags confidence contentStatus sources` + sections
**craft**（64×2，除示范样条 `longquan-celadon` 为 published 外均为 draft）：`id name category subCategory level batch origin province provinceName inheritor tags confidence contentStatus sources` + sections(简介/历史渊源/技艺流程/文化价值)

**参照表** `data/fact-reference.json`：
- `forbiddenExportRelics.batch1_2002`（64 条）/ `batch2_2012_painting`（37 条）/ `batch3_2013`（43 条，**应为 94 条，待补**）
- `nationalParks`（5）/ `worldNaturalHeritage`（15）/ `flagshipSpecies`（15）

**AI 多维自验证（`scripts/verify-content.mjs` → `reports/content-audit.md/.json`）**：7 维度 = 结构 / 反模板 / 具体性 / 事实一致 / 双语 / 坐标 / 图片合规；判定 pass / warn / fail，`--gate` 要求 published 全部 pass。标准见 `CONTENT-STANDARD.md`。`verify-new-sites.mjs` 已退役（仅作历史记录）。

---

## 7. 待办（按 `MASTER-PLAN.md` 阶段推进，2026-12-16 更新）

### 已完成（阶段 0 / 阶段 1）
- [x] `.gitignore` / `prebuild-geo.mjs` / `package.json` 修复；本地构建 13150 页
- [x] `git init` + 首提交 + 推送 `guobaoorg/guobao`；Pages + Secrets + `test.guobao.org` 上线
- [x] `CONTENT-STANDARD.md`、`scripts/verify-content.mjs`、`reports/content-audit.*`
- [x] 三站 243 条 `contentStatus` 回退 `draft`，生成 `data/rewrite-queue.json`
- [x] 3 条示范样条重写并通过 `verify-content --gate`

### 下一步（阶段 2A · relics 195 件，最高优先）
1. `data/fact-reference.json` 补全 `batch3_2013` 至 94 件（现 43，缺 51）
2. `data/museum-coordinates.json` 补 3 座缺坐标的博物馆（现 141/144）
3. 按 `data/rewrite-queue.json` 分批重写 relics 144 条 + 新增 51 条；每批 `verify-content` fail 清零
4. 之后：阶段 2B nature（35 重写 → ~100）、2C craft（64 重写 → ~300）

### 后续阶段（详见 `MASTER-PLAN.md`）
5. 阶段 3 图片体系（采集管线 + 图片分站 + 版权清单 + 页面接入）
6. 阶段 4 国保 5469 条 S/A/B 分级重做
7. 阶段 5 体验/SEO/404/搜索收口 → `guobao.org` 正式切换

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
