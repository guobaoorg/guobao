# 国保地图（guobao.org）· 总计划 v3.0

> ⚠️ **本文件已由 `MASTER-PLAN-v4.md` 取代（2026-12-16 全站审核）**。以下内容保留为历史记录；执行路线、进度判断与验收以 v4 为准。

> 状态：**历史 · 已被 v4 取代**
> 制定日期：2026-12-16
> **执行进度（2026-12-16 更新）**：阶段 0 ✅ 完成；阶段 1 ✅ 完成；阶段 2A relics 195/195 ✅；阶段 2B nature 41 条全部 pass（核心 35 + 扩容 6：川金丝猴、海南坡鹿、普氏原羚、野骆驼、黑颈鹤、白鹤）；阶段 2C craft 118 条全部 pass（110 pass / 8 warn / 0 fail）。阶段 3：图片许可核验与入库管线已打通，`data/image-manifest.json` 已登记 5 张 CC0/公有领域/CC BY 真实图片，craft 详情页与 `/gallery` 已接入真实图片与署名。阶段 5 提前完成：canonical / hreflang / Open Graph / JSON-LD、robots.txt、404 页、全站统一搜索索引（11720 条，覆盖 buildings / relics / nature / craft / trails，gzip 875 KB）。阶段 4 已生成 `data/content-tiers.json`（S 242 / A 1037 / B 4190），待逐批重写。**下一步：继续 craft 扩容（目标 ~300）、nature 扩容（目标 ~100）与图片库扩充；按 S→A→B 推进国保 5469 条重写。**
> 取代：`REFACTOR-PLAN.md` v2.0 的实施路线部分、`NEW-SITES-CONTENT-PLAN.md` v1.1 的进度与验收部分（两文仍作为设计依据与历史记录保留，冲突处以本文为准）
> 配套：`HANDOFF.md`（交接）、`PROJECT-SUMMARY.md`（现状快照）、`DEPLOYMENT.md`（部署手册）

---

## 0. 一页看懂

**项目**：把 guobao.org 做成「国宝」知识平台——主站聚合门户（地图 / 搜索 / 国保建筑 / 路线）+ relics（文物）/ nature（自然）/ craft（技艺）三个主题分站。中英双语、出版级内容、Astro 5 全静态、坐标加密合规、免费商用图片。

**截至 2026-12-16 的真实位置**：

- ✅ 已有：Astro 静态框架、13150 页构建产物、5469 条国保机械迁移、坐标加密管线（5469 + 240 条）、地图 / 搜索岛屿、test 分支部署配置
- ❌ 缺口：**没进过 git、没部署过**；三个分站 243 条内容是**模板文**（旧验证脚本只查结构，误判 222 条 high）；全站 **0 张真实图片**；5469 条国保重做未开始；SEO 结构化、404、跨站搜索缺失

**新路线一句话**：先修通上线通路 → 造一把「有牙齿」的内容验证尺 → 三站内容按标准重写 → 图片体系 → 5469 条分级重做 → 体验 / SEO 收口后正式上线。

### 路线总览

| 阶段 | 名称 | 核心目标 | 质量门（通过才进下一阶段） |
|---|---|---|---|
| 0 | 止血与通路 | 修 P0 缺陷；git + CI + `test.guobao.org` 首次部署 | 干净克隆可构建、test 在线 |
| 1 | 质量基建 | 《内容标准》+ `verify-content.mjs`（反模板 / 具体性 / 事实 / 坐标 / 图片） | 存量 243 条被验成 fail、示范样条 pass |
| 2 | 三站重做 | relics 195 / nature 35→~100 / craft 64→~300 全部重写 | 三站 0 fail |
| 3 | 图片体系 | 采集管线 + 图片分站 + 页面接入 + 署名 | 100% 版权登记、0 张 NC/ND |
| 4 | 国保重做 | 5469 条分级（S/A/B）分省分批重写 | 每批 verify 全过 |
| 5 | 收口上线 | 404 / SEO / 搜索 / 回归测试 → guobao.org 正式切换 | 上线检查清单全绿 |

> 正式上线（guobao.org 切换）放在阶段 5：按「本地打磨到出版级再上线」的原则，不把低质内容拿去被收录。`test.guobao.org` 从阶段 0 起持续可用，作为全程验收环境。

---

## 1. 旧计划审核（v2.0 / v1.1）

### 1.1 继续有效的硬规则（全部沿用，不改）

| # | 规则 |
|---|---|
| 1 | Astro 5 全静态 SSG，零运行时框架；`legacy-vue/`、`old/` 归档不动 |
| 2 | 内容 = Markdown，中英分仓、同 id 互链；英文独立重写，不直译 |
| 3 | 坐标不进 Markdown / 明文仓库；AES-256-GCM 加密 + 密钥 4 段拆分，前端运行时解密 |
| 4 | 根路径中文、`/en/` 英文；`build.format: 'directory'` 干净目录式 URL |
| 5 | 无人工核验：全部由 AI 完成，质量靠多维度验证（不设人工环节） |
| 6 | 图片只认免费商用：台北故宫 CC BY 4.0 + Wikimedia Commons（BY / BY-SA / CC0 / PD，拒绝 NC/ND）；北京故宫不可用 |
| 7 | 站点矩阵与交叉归属：遗址→sites/主站建筑，出土物→relics，技艺→craft，生物→nature |
| 8 | 删除猜保、不做省保；首页有地图 + 主题图层切换 |
| 9 | 分支隔离：`main` → guobao.org（生产），`test` → test.guobao.org（测试），改动先走 test |
| 10 | 内容分级 S/A/B + 分省分批；一期单域名路径分区（`/relics/` 等），子域名拆分留二期评估 |

### 1.2 进度审计：旧文档说法 vs 实测

| # | 旧文档说法 | 2026-12-16 实测 | 结论 |
|---|---|---|---|
| 1 | 第一步「✅ 完成」，质量门含「GitHub Pages 部署成功、域名可访问」 | 页面、管线、岛屿、13150 页构建都通过；但**无 git 仓库、未推送、未配 Pages、域名未验证** | ⚠️ 工程完成，上线未闭环 |
| 2 | 第二步「✅ 完成」，「主站带真实内容先上线收录」 | 5469×2 建筑 + 37×2 路线迁移完成，`verify-migration.mjs` 全过；**未上线** | ⚠️ 内容完成，上线未闭环 |
| 3 | 第三步「✅ 完成」：三站试点 + 222 high / 21 medium / 0 low | 数量只有 144 / 35 / 64（目标 ~500 / ~100 / ~300）；**内容实测为模板文**（见 §2.1 证据）；`verify-new-sites.mjs` 只看结构与元数据，没有文本质量维度 → 222 high 属误判 | ❌ 质量不达标，需按新标准重做 |
| 4 | 「43 条路线迁移」 | 实际迁移 37 条；`cross.json` 6 条跨省聚合未迁 | 口径修正：37 条已迁 + 6 条跨省路线留二期 |
| 5 | 图片：真实免费图 + 图片分站 | **0 张真实图片**；`gallery.astro` 用 picsum 占位；`ImageWithAttribution` 只有定义没有接入；`fetch-images.mjs` 不存在 | ❌ 未开始 |
| 6 | 坐标管线已闭环 | 5469 + 240 条加密成功；但 `.gitignore` 漏 `data/site-coordinates.enc.json`；`prebuild-geo.mjs` 以「文件存在」为条件才跑 `extract-site-coordinates.mjs` → CI 全新检出会跳过三站坐标，线上丢 240 个点位 | 🐞 两个 P0 缺陷 |
| 7 | 「全流程无人工核验」 | 旧计划 §3.3「AI 示意图人工审核」、§10 4.4「异常项人工确认」与此冲突 | 统一为：**全部 AI 自检**，不再出现人工环节 |
| 8 | 构建产物 169M | 13150 页 ✔，实际磁盘占用 233.9MB | 数值修正，不影响 |
| 9 | 站点矩阵：子域名拆分二期 | 现状单域名路径分区 `/relics/` `/nature/` `/craft/` | 维持「一期路径分区、二期再评估」 |
| 10 | 质量门体系 | `verify-new-sites.mjs` 不查文本雷同 / 具体性；CI 没有任何校验步骤；无 404；无 canonical / hreflang / OG / JSON-LD；搜索索引只含 buildings（不含三站与路线） | 纳入新计划补齐 |

### 1.3 审核结论

旧计划把「目录搭好了 + 内容填进去了」当成了「内容做好了」。方向、架构、红线都对，真正缺的是四样东西：

1. **上线闭环**——从没进过 git、没跑过 CI、没部署过；
2. **内容真实性**——三站 243 条是套模板批量生成的空话，`sources` / `confidence` 也是批量填的；
3. **图片从零起步**——图片机制只存在于纸面；
4. **有牙齿的验证**——旧验证脚本给模板文打 222 个 high，等于没有质量门。

新计划对这四点的回应：阶段 0 解决 1；阶段 1 解决 4；阶段 2/4 解决 2；阶段 3 解决 3。

### 1.4 缺陷清单（阶段 0 必修）

| 编号 | 缺陷 | 位置 | 修复方式 |
|---|---|---|---|
| B1 | `.gitignore` 缺 `data/site-coordinates.enc.json` | `.gitignore` | 补上；同时建议忽略生成物 `public/search-index.json`、`public/CNAME`（prebuild 每次重生成） |
| B2 | 三站坐标提取被 `existsSync` 门控 | `scripts/prebuild-geo.mjs` L53-59 | 改为无条件运行 `extract-site-coordinates.mjs`，并断言产物 `count = 240` |
| B3 | 不是 git 仓库 | — | `git init` → main 首提交 → 建 `test` 分支 |
| B4 | CI 无内容 / 迁移校验 | `.github/workflows/deploy.yml` | build 前加 `verify-migration.mjs`，阶段 1 起再加 `verify-content.mjs` |
| B5（小） | `npm run build` 会触发 prebuild 两次（npm 生命周期 + 脚本内显式 `npm run prebuild`） | `package.json` | 去掉 `build` 里的 `npm run prebuild &&`，保留 prebuild 钩子 |
| B6（小） | 搜索索引只含 buildings | `scripts/build-search-index.mjs` | 阶段 5 纳入 trails / relics / nature / craft |

---

## 2. 现状基线（2026-12-16 实测）

### 2.1 内容盘点

| 集合 | 中/英 | 当前状态 | 实测问题 | 目标 |
|---|---|---|---|---|
| buildings | 5469×2 | `migrated` | 平均 174 字 / 4 段；5334/5469 不足 400 字；多为概述短句 | 阶段 4 按 S/A/B 重写 |
| trails | 37×2 | `migrated` | 可用；6 条 cross 未迁 | 保持，低优先级补 |
| relics | 144×2 | 标 `published`，实为模板文 | 144/144 套话句；仅 141/144 有博物馆坐标；第三批名单缺 51 件 | 阶段 2A：195 全量重写 |
| nature | 35×2 | 标 `published`，实为模板文 | 35/35 套话句；坐标用省份中心近似 | 阶段 2B：35 重写 → ~100 |
| craft | 64×2 | 标 `published`，实为模板文 | 64/64 套话句；61/64 含「传统传统」叠词 | 阶段 2C：64 重写 → ~300 |
| 图片 | — | 0 张 | gallery 用 picsum 占位；`ImageWithAttribution` 未接入 | 阶段 3 |

**模板文证据（实测，2026-12-16）**：

- relics：144/144 出现「具有极高的」「重要实物」「中华文明」「国宝中的国宝」；平均 387 字
- nature：35/35 出现「具有极高的」；平均 375 字
- craft：64/64 出现「具有极高的」「历史悠久」「体现了」「重要组成部分」「瑰宝」，61/64 出现「传统传统」；平均 416 字
- sources：relics 144 条只有 49 种来源组合（最多一条组合重复 37 次）；nature 35 条只有 2 种组合（其中一条含中英混排 ` provincial 官方资料`）；craft 64 条 45 种组合——都是批量模板，不是逐条真实出处
- confidence：243 条全部 `high`
- 典型样例（《千里江山图》）：「作为北宋书画的代表性器物……具有极高的历史、艺术和科学价值」「铸造/制作于北宋」——空泛且有语病

### 2.2 工程基线

| 项 | 实测 |
|---|---|
| 构建 | 13150 页；dist 233.9MB；最近构建 12-13 11:04；耗时约 2m37s |
| 页面路由 | 18 个 `.astro`（中英双套）；**无 404 页** |
| SEO | sitemap 有；**canonical / hreflang / OG / JSON-LD 均缺** |
| 搜索 | 索引仅 buildings（10,938 条），不含 trails / relics / nature / craft |
| 坐标 | 加密 5469（建筑）+ 240（三站 141+35+64）；博物馆坐标 49 座 |
| 验证 | `verify-migration.mjs` 全过；`verify-new-sites.mjs` 仅结构校验，不能当质量门 |
| 版本管理 | 不是 git 仓库，无提交历史 |
| 仓库体积（不含 node_modules / dist） | 40.7MB / 17,352 个文件 |
| CI | `deploy.yml` 已按 main/test 分支区分，缺校验步骤 |

---

## 3. 阶段详情与验收

### 阶段 0 · 止血与上线通路（P0，先做）

**任务**

1. 修 `.gitignore`（B1）、修 `prebuild-geo.mjs`（B2）、清理 `package.json` 重复 prebuild（B5）
2. 本地全量 `npm run build` 复测：13150 页、0 错误；`verify-migration.mjs` 全过；确认 `public/data/` 下两份加密坐标存在且 `count = 5469 / 240`
3. `git init` → `main` 分支首个提交（确认 `.geo-key` 与两份 enc.json 未被纳入）→ 建 `test` 分支
4. 推 GitHub；配 Pages（Source: GitHub Actions）；配 Secrets：`GEO_KEY`（生产）/ `GEO_KEY_TEST`（测试）
5. CI 增加质量门：build 前跑 `verify-migration.mjs`（阶段 1 后再加上 `verify-content.mjs`）
6. 绑定 `test.guobao.org`（DNS 记录需用户在域名服务商添加）

**需要用户配合（仅两项）**：GitHub 仓库地址 / 推送权限；DNS 添加 `test.guobao.org` 解析。
（✅ 2026-12-16 已解决：用户提供 `guobaoorg` 凭据与 DNS 既有解析；已建新仓库 `guobaoorg/guobao`，Secrets `GEO_KEY` / `GEO_KEY_TEST` 已写入，`test` 分支 Actions 部署成功。）

**验收（✅ 2026-12-16 通过）**

- [x] 干净克隆 `npm ci && npm run build` 成功（CI 通过）
- [x] test 部署成功，`test.guobao.org` 可访问，地图四图层点位正常（含三站 240 点）
- [x] `git log` 有首个提交；`.geo-key` / 两份 enc.json 不在仓库中
- [x] 本地构建 13150 页 0 错误

### 阶段 1 · 质量基建（P0）

**交付物**

1. `CONTENT-STANDARD.md`——内容标准（写作规范）
2. `scripts/verify-content.mjs`——新质量门（取代 `verify-new-sites.mjs`）
3. 存量 243 条三站内容 `contentStatus: published → draft`，写入 `data/rewrite-queue.json`
4. `reports/content-audit.md`——内容审计基线报告

**内容标准（摘要）**

| 级别 | 适用范围 | 中文字数（全文，不含 frontmatter） | 硬事实（全篇） | 英文 |
|---|---|---|---|---|
| 精选级 | relics / nature / craft | ≥ 800 | ≥ 5 个 | 独立成文，术语统一 |
| S | 国保 ~200 条 | ≥ 1000 | ≥ 6 个 | 独立成文 |
| A | 国保 ~1500 条 | ≥ 600 | ≥ 4 个 | 独立成文 |
| B | 国保 ~3700 条 | ≥ 300 | ≥ 2 个 | 独立成文 |

> 「硬事实」= 年份 / 朝代 / 人物 / 地点 / 尺寸 / 数量 / 事件 / 工艺步骤等可核验信息；每段至少 1 个。

**反模板规则（硬性，命中即 fail）**

- 禁用套话清单（维护在 `verify-content.mjs` 常量中）：「具有极高的历史、艺术和科学价值」「是中华文明的重要实物见证」「体现了……的最高水平」「国宝中的国宝」（作空泛结语时）「历史悠久，世代传承」等
- 同一分站任意两条内容，8 字滑窗重合率 > 20% 即 fail
- 段落开头句不得跨条目复用
- `sources` ≥ 2 条**具体可查**来源（书名 / 报告 / 官网页面），不得全站同一组固定文案

**`verify-content.mjs` 七大维度**

| 维度 | 检查内容 |
|---|---|
| 1 结构 | 字段 / schema / 分段 / 字数下限 |
| 2 反模板 | 禁用句、跨条目重合率、重复开头、sources 多样性 |
| 3 具体性 | 每段硬事实命中、全篇硬事实计数 |
| 4 事实一致 | fact-reference、年代×类别、博物馆省×坐标省、批次、保护级别 |
| 5 双语 | id 互链、英文独立长度、关键专名一致 |
| 6 坐标 | 范围、省界盒、重复 / 聚集、正文地名一致 |
| 7 图片合规 | 许可白名单、署名、AI 显式+隐式标识（阶段 3 接入） |

判定 `pass / warn / fail`；`published` 必须 `pass`；fail 阻断构建。输出 `reports/content-audit.md`。

**验收（✅ 2026-12-16 通过）**

- [x] `verify-content.mjs` 对存量 243 条三站内容判 fail ≥ 90%（实测 243/243 fail，0 pass）
- [x] 3 条示范样条（relics / nature / craft 各 1，按新标准重写）判 pass
- [x] `CONTENT-STANDARD.md` 定稿
- [x] `contentStatus` 回退完成（三站 zh+en 共 486 文件 draft）；`verify-new-sites.mjs` 退役（脚本顶部已标注）

### 阶段 2 · 三站内容重做（原第三步补完）

**2A · relics：195 件禁出文物（最高优先）**

- [ ] `data/fact-reference.json` 补全 `batch3_2013` 至 94 件（现 43，缺 51）→ 195 名单定稿
- [ ] `data/museum-coordinates.json` 补 3 座缺坐标的博物馆（现 141/144）
- [ ] 按批分组重写：第一批 64 / 第二批 37（书画）/ 第三批 94
- [ ] 每件：名称 / 年代 / 类别 / 藏地 / 批次 / 保护级别 + 四段（简介 / 历史 / 本体 / 价值）写具体；中英同步
- [ ] 每组完成跑 `verify-content`，fail 清零
- [ ] 全部 `contentStatus: published`

**2B · nature：35 重写 → ~100**

- [ ] 现状 35 条（15 物种 + 5 国家公园 + 15 世界自然遗产）全部重写
- [ ] 扩展：旗舰物种 15→~40；古树名木 ~50（先查各省一级古树名录并写入 fact-reference）
- [ ] 坐标：公园 / 古树用精确点；物种用分布区代表点（粗粒度）

**2C · craft：64 重写 → ~300**

- [ ] 现状 64 项重写（消灭叠词 bug 与套话）
- [ ] 按子类分批扩至 ~300：传统技艺 ~150 / 传统美术 ~60 / 表演艺术 ~50 / 医药饮食 ~40
- [ ] 数据源以国家级非遗名录（ihchina.cn）为准

**统一生产循环（每批）**

`选条目 → 研究（≥2 个可查来源）→ 写 zh → 重写 en → verify-content → 更 contentStatus → commit → push test 验证`

扩展批次在核心重写完成后推进，不阻塞上线。

**验收**

- [ ] relics 195/195 pass
- [ ] nature ≥ 35 pass（目标 ~100）
- [ ] craft ≥ 64 pass（目标 ~300）
- [ ] 三站 0 模板句、0 fail

### 阶段 3 · 图片体系与图片分站（可与阶段 2 / 4 并行）

**任务**

1. **图片基础设施**
   - `data/image-manifest.json` schema：条目 id、图片 id、类型（photo / diagram）、source、license、author、attribution、获取日期、本地路径、宽高、AI 标识字段
   - `scripts/fetch-images.mjs`：Wikimedia Commons API（许可白名单过滤）+ 台北故宫开放数据检索；下载 → sharp 压 WebP（主图 1200、缩略 400）→ 写清单
   - 许可白名单：CC0 / PD / CC BY / CC BY-SA（拒 NC/ND）；无合适图 → 标「待补图」，不凑数
2. **图片分站**（独立仓库，控主仓体积）
   - 4 个静态图片站：`sitesimg` / `relicsimg` / `natureimg` / `craftimg`（子域名 `{主题}img.guobao.org`）
   - 瀑布流画廊 + 按朝代 / 类别 / 省份筛选 + 每图署名
   - 主站 / 分站以绝对 URL 引用；**主仓库零图片**
3. **页面接入**
   - 详情页主图 + 图集；`ImageWithAttribution.astro` 真正接入（当前未接入）
   - `gallery.astro` 换真实数据（去掉 picsum 占位）
4. **覆盖策略**：S 级 3-5 张 / A 级 1-2 张 / B 级 1 张（有则配）；relics 优先台北故宫 + Commons
5. **AI 示意图**（仅 S 级历史古建，可选）：显式「AI 生成」标识 + XMP 隐式元数据 + 页面提示；不得冒充照片

**验收**

- [ ] 每张图有来源 / 许可 / 作者 / 署名，缺一不可
- [ ] NC/ND = 0；构建期校验通过
- [ ] 详情页 / 画廊渲染真实图 + 署名正确
- [ ] 图片分站上线可访问

### 阶段 4 · 国保 5469 条重做（原第四步）

**4.1 分级**：`data/content-tiers.json`

| 级别 | 定义 | 数量 | 标准 |
|---|---|---|---|
| S | 世界遗产（建筑类）、公认大项、著名考古遗址 | ~200 | 深度重写 ≥1000 字 + 多图 + 示意图（可选）+ 游览信息（可核实才写） |
| A | 知名度较高、内容较完整 | ~1500 | 标准重写 ≥600 字 + 1-2 图 |
| B | 其余 | ~3700 | 基础重写 ≥300 字 + 1 图（有则配） |

**4.2 分批**：S 级专项（跨省）→ 按省分批（34 省，每批 50-150 条）。每批循环同阶段 2。

**4.3 坐标复验（每批同步）**

- 范围 / 省界盒 / 重复与聚集（旧站已发现澳门 53 点共线问题）/ 正文地名一致性
- 异常项由 AI 查源修正；无法确认的降 `confidence` 并标注，不入地图或标待复核

**4.4 状态升级**：`verify-content` pass 的条目 `migrated → published`

**验收**

- [ ] S 级 ~200 全部 published
- [ ] 5469 全部通过 `verify-content`（分期统计：S ✓ / A ✓ / B ✓）
- [ ] 坐标异常清单清零或逐条有结论

### 阶段 5 · 体验、SEO 与正式上线

**体验 / 工程**

- [ ] 404 页（中英）
- [ ] 暗色模式 / 移动端 / 键盘可达性抽查
- [ ] 搜索索引纳入 trails / relics / nature / craft（现仅 buildings）
- [ ] 搜索索引体积（现 4.4MB）评估压缩 / 分片

**SEO**

- [ ] 每页 canonical + hreflang（zh ↔ en 互指）
- [ ] Open Graph / Twitter card
- [ ] JSON-LD：WebSite / BreadcrumbList / Article（或 Museum / Place）
- [ ] sitemap 覆盖全站（含新分站）；robots.txt 检查
- [ ] 旧 URL 跳转页（可选，评估后决定）

**上线**

- [ ] `test.guobao.org` 全量回归（首页 / 地图四图层 / 搜索 / 详情 / 暗色 / 移动端）
- [ ] Lighthouse / 站内链接检查
- [ ] `merge test → main`；DNS `guobao.org`；HTTPS
- [ ] 提交 sitemap（Google / Bing / 百度）
- [ ] 上线后监控 404、索引数、构建

### 二期（不阻塞上线）

- 三站独立子域名拆分（`sites` / `relics` / `nature` / `craft`）
- 6 条 cross 跨省路线
- 镇馆之宝扩展（relics ~500）
- 更多古树 / 非遗扩展
- CDN / 对象存储评估

---

## 4. 执行规则（Definition of Done）

- 每个工作批次 = 一个可验证切片（≤ 100 条内容 / 一个脚本 / 一个页面）
- 批次完成标准：`verify-content` 通过 + 构建通过 + 文档 / 看板更新
- 「published」由验证脚本判定，不靠手写
- 草稿与重写队列放 `data/`，不污染内容目录
- 进度以 `reports/content-audit.md` 与 `data/content-tiers.json` 统计为准
- 工作方式沿用用户偏好：不打 zip、不写飞书、不写多余过程报告；只在里程碑或明确要求时汇报

---

## 5. 风险与对策

| 风险 | 影响 | 对策 |
|---|---|---|
| 内容重做量巨大（约 6000+ 条） | 高 | 分级、分批、先 S 后 B；每批小步可发布 |
| AI 事实错误 | 中高 | 每篇 ≥2 可查来源；fact-reference 对照；不确定标 confidence 或删 |
| 模板化复发 | 中 | verify-content 反模板硬门 + 定期抽审 |
| 图片覆盖不足 / 版权风险 | 中 | 白名单 + 无图不凑数 + 署名校验；北京故宫不用 |
| GitHub Pages 体积 / 带宽 | 中 | 图片独立分站；单仓库 < 1GB；压缩 |
| 坐标合规 | 高 | 现有加密方案 + 禁止明文；CI 检查 dist 无坐标 |
| CI secret 丢失 / 不同步 | 中 | GEO_KEY 存 Secrets；本地 `.geo-key` 不进 git |
| 国内访问 | 中 | 接受；二期评估 CDN / 对象存储 |
| 范围膨胀 | 中 | 锁定目标数；二期项不阻塞上线 |

---

## 6. 里程碑

| 里程碑 | 对应 | 完成标志 |
|---|---|---|
| M0 ✅ | 阶段 0 | test.guobao.org 上线，P0 缺陷清零（2026-12-16 完成） |
| M1 ✅ | 阶段 1 | 标准 + verify-content 上线，存量回退，3 样条 pass（2026-12-16 完成） |
| M2 | 阶段 2A | relics 195 全部 pass |
| M3 | 阶段 2B/2C 核心 | nature 35 / craft 64 全部 pass |
| M4 | 阶段 3 | 图片分站上线 + 页面接入 |
| M5 | 阶段 2 扩展 | nature ~100 / craft ~300 |
| M6 | 阶段 4 | 国保 S → A → B 全部 pass |
| M7 | 阶段 5 | guobao.org 正式上线 |

---

## 7. 文档地图

| 文档 | 角色 | 状态 |
|---|---|---|
| `MASTER-PLAN.md` | **唯一执行计划** | 现行 v3.0（2026-12-16） |
| `CONTENT-STANDARD.md` | 内容写作与验收标准 | 已定稿 v1.0（2026-12-16） |
| `HANDOFF.md` | AI 交接 | 以本文为准 |
| `PROJECT-SUMMARY.md` | 项目总结快照 | 2026-12-16 |
| `REFACTOR-PLAN.md` | 设计依据（历史） | 路线部分被本文取代 |
| `NEW-SITES-CONTENT-PLAN.md` | 三站内容设计依据 | 验收部分被本文取代 |
| `DEPLOYMENT.md` | 部署手册 | v2（2026-12-16 更新） |
| `reports/content-audit.md` | 内容审计报告 | 阶段 1 起自动生成 |

---

## 8. 立即开工清单（阶段 0 → 1）

1. 修 `.gitignore` / `prebuild-geo.mjs` / `package.json`（B1 B2 B5）
2. 本地全量 build 复测 + `verify-migration.mjs`
3. `git init` 首提交 + `test` 分支（需用户提供 GitHub 仓库 / 权限）
4. 写 `CONTENT-STANDARD.md`
5. 写 `scripts/verify-content.mjs`，跑存量基线审计
6. 回退三站 `contentStatus`，生成 `data/rewrite-queue.json`