# 国宝地图 · 海外馆藏中国国宝专项计划 v1.0

> 制定日期：2026-12-17
> 状态：已完成（2026-12-17，110 件海外馆藏上线准备就绪）
> 关系：`MASTER-PLAN-v4.md` 的增量专线，不替代现有总计划
> 配套标准：`CONTENT-STANDARD.md` v1.0、`data/image-manifest.json`、`scripts/verify-content.mjs`、`scripts/verify-images.mjs`、`DEPLOYMENT.md`
>
> **核心原则**：现有 195 件禁止出境文物保持原样；新增一条独立的「海外馆藏」文物线，文章质量、核验门槛和图片许可要求完全沿用现有出版级标准，并针对海外馆藏补充可执行的准入规则。宁缺毋滥，不用无合规图片的条目凑数。

---

## 执行结果摘要（2026-12-17）

- **收录规模**：110 件海外馆藏中国国宝（克利夫兰艺术博物馆 50 件、芝加哥艺术博物馆 50 件、大都会艺术博物馆 10 件），中英双语四段式条目 220 篇；relics 总量 305 件。
- **图片入库**：110 件均来自馆方 Open Access / CC0 资源，打印级原图 + 480/800/1600w WebP 响应式衍生图，全部登记至 `data/image-manifest.json`；`verify-images` 结果为 666 张图片 0 fail / 0 warn。
- **数据与校验**：`collectionType` / `museumId`、三大博物馆 `byId` 坐标、候选台账 `data/overseas-relic-candidates.json`（110 条，状态 `published`）、加密坐标 705 条均已完成；`verify-content --site=relics` 为 305 pass / 0 warn / 0 fail。
- **全站融合**：首页地球新增博物馆同址聚合弹窗与海外馆藏标识；`/map` 展示海外点位并支持 20 级 ESRI 卫星底图；中英文 `/relics` 新增「全部 / 国内禁出文物 / 海外馆藏」筛选、封面缩略图与海外博物馆馆址；详情页新增海外馆藏徽标、馆址与官网入口；搜索索引加入博物馆、城市、国家与「海外馆藏」关键词；`relics` 分站文案改为动态计数。
- **首页街区级卫星缩放**：3D 地球滚轮 / 双击 / 放大按钮到达最大层级后，无缝切换至 Leaflet + ESRI World Imagery 卫星图（maxZoom 20，maxNativeZoom 19），可继续放大至街区建筑、车辆级影像，并提供「返回 3D 地球」。
- **备注**：原 AIC 3 件无公开图像条目已替换为同馆有合规图像与明确纪年的 3 件（东周青铜悬钟、三彩骆驼与骑者、正德青花龙穿花纹盘），确保 110 件全部图文齐备。

---

## 1. 目标与边界

### 1.1 目标

- 在现有 `relics`（195 件禁止出境文物）之外，收录 **100–120 件海外博物馆藏中国国宝**，使文物线总量达到约 **295–315 件**。
- 所有新增文物在首页 3D 地球、`/map`、`/relics`、详情页、搜索和分站中完整融入，地标定位到**实际收藏博物馆所在城市**（例如大都会艺术博物馆 → 美国纽约）。
- 同一博物馆多件文物共用博物馆坐标，在 2D 地图与 3D 地球上以博物馆聚合卡片展示，避免坐标重叠。
- 英文站、中文站、亮色/暗色主题、桌面/移动端和分站同步完成，不分叉维护。

### 1.2 明确边界

- **不改动**现有 195 件文物正文、数据字段、禁出批次和既有页面。
- **不混类**：海外馆藏不是禁止出境文物，不标注“禁出文物”，不冒充中国国内文物定级。
- **首页保持两层筛选**：仍是「4 大主题 + 年代」，不增加第三层筛选控件；海外文物归在「文物」主题下。
- **可选后续线**：港澳台地区馆藏（如台北故宫博物院）如后续纳入，另设「两岸馆藏」入口单列，不计入海外馆藏统计；本轮不启动，需另行确认。
- **不主动切换生产域名**：本轮只部署 `test.guobao.org` 及现有分站测试环境，生产站 `guobao.org` 保持不动。

---

## 2. 内容模型与数据改造

### 2.1 `src/content/config.ts`：扩展 `relicSchema`

新增字段均向后兼容旧数据：

```ts
collectionType: z.enum(['domestic', 'overseas']).default('domestic'),
museumId: z.string().optional(), // 海外条目必填；对应博物馆登记表 id
```

调整默认值：

```ts
protection: z.string().default(''), // 原默认“一级”改为空，避免海外条目误继承国内定级
```

海外条目 frontmatter 约定（中文版示例）：

```yaml
id: night-shining-white
name: "照夜白图"
era: "唐"
category: "书画"
collectionType: overseas
museumId: met-new-york
museum: "大都会艺术博物馆"
province: ""
provinceName: ""
batch: 0
protection: ""
excavation: ""
tags: ["海外馆藏", "书画", "唐"]
confidence: high
contentStatus: published
sources: ["大都会艺术博物馆官网藏品页：...", "馆藏图录/学术出版物：..."]
```

英文版同 `id`，`collectionType: overseas`、`museumId: met-new-york` 与中文一致；`museum` 使用英文馆名，正文使用英文馆名。

规则：

- 海外条目 `province` / `provinceName` 留空，不伪造国内省份归属。
- 海外条目 `batch: 0`，`protection: ""`，`tags` 含「海外馆藏」。
- 国家、城市、博物馆中英文名统一登记在博物馆坐标表，不在每篇文章重复保存，避免中英文不一致。
- `contentStatus` 只有通过全部门禁后才可设为 `published`。

### 2.2 `data/museum-coordinates.json` 升级到 version 2

保留原有 `museums`（以中文馆名为键）以兼容现有 195 条内容，新增按稳定 id 查找的 `byId` 登记表：

```json
{
  "version": 2,
  "museums": { "中国国家博物馆": { "lng": 116.402, "lat": 39.905, "city": "北京" } },
  "byId": {
    "met-new-york": {
      "nameZh": "大都会艺术博物馆",
      "nameEn": "The Metropolitan Museum of Art",
      "cityZh": "纽约",
      "cityEn": "New York",
      "countryCode": "US",
      "countryZh": "美国",
      "countryEn": "United States",
      "lng": -73.9632,
      "lat": 40.7794,
      "officialUrl": "https://www.metmuseum.org/",
      "imagePolicy": "Open Access (CC0)"
    }
  }
}
```

要求：

- 每个海外博物馆必须有：稳定 `id`、中英文馆名、中英文城市、国家代码与中英文国名、真实博物馆经纬度、官网地址、图片授权说明。
- 坐标仍需人工依据博物馆官方地址/地图核准，保留两位以上小数；坐标只写入 JSON 和加密产物，**永远不写进 Markdown**。
- 新增 `src/utils/museums.ts`：封装 `getMuseum(id)`、本地化馆名/城市/国家读取，供列表页、详情页、地图、地球和搜索统一调用。

### 2.3 坐标提取管线

修改 `scripts/extract-site-coordinates.mjs`：

1. 读取中文文物条目时，优先按 `museumId` 在 `byId` 查找；
2. 无 `museumId` 的旧条目回退按 `museum` 在 `museums` 查找；
3. 将全部文物坐标写入并加密为 `data/site-coordinates.enc.json`（现有密钥和 AES-256-GCM 流程不变）；
4. `prebuild-geo.mjs` 会自动执行并复制到 `public/data/site-coordinates.enc.json`，前端 `decryptCoordinates` / `buildGeoIndex` 无需改协议；
5. 校验：所有 `collectionType: overseas` 条目必须有坐标，且坐标与该条目的 `museumId` 登记值一致。

### 2.4 候选台账 `data/overseas-relic-candidates.json`

新增候选台账，作为选题、核验和进度的唯一清单，示例：

```json
{
  "version": 1,
  "target": 110,
  "items": [
    {
      "id": "night-shining-white",
      "nameZh": "照夜白图",
      "nameEn": "Night-Shining White",
      "era": "唐",
      "category": "书画",
      "museumId": "met-new-york",
      "batch": 1,
      "status": "candidate",
      "officialUrl": "https://www.metmuseum.org/art/collection/search/...",
      "sources": ["..."],
      "image": {
        "sourcePage": "https://...",
        "license": "CC0",
        "author": "The Metropolitan Museum of Art",
        "subjectMatch": "direct"
      },
      "notes": ""
    }
  ]
}
```

状态流转：`candidate`（候选）→ `verified`（双源核验通过）→ `written`（中英双语通过）→ `illustrated`（合规图片接入）→ `published`（已上线）；不通过则 `rejected`，保留记录不删除。

---

## 3. 文章质量标准（与现有标准一致，并补充海外规则）

### 3.1 沿用 `CONTENT-STANDARD.md` 全部门槛

海外文物与现有 relic 同属**精选级**，不降低标准：

- 中文全文 ≥ 800 汉字，单段 ≥ 150 汉字；英文 ≥ 250 词；硬事实 ≥ 5 个且分布在至少 2 段。
- 四段结构必须完整：
  - 中文：`## 简介` / `## 历史` / `## 本体` / `## 价值`
  - 英文：`## Introduction` / `## History` / `## Body` / `## Value`
- 中英文各自独立成文，英文是重写不是逐字翻译；英文正文不出现中文字符。
- 每段必须有信息增量，禁止套话、模板化、凑字数；跨条目中文 8 字滑窗、英文 5 词滑窗重合率超过 20% 即 fail，超过 10% 警告。
- `sources` ≥ 2 条具体可查来源；同一来源组合不得跨 5 条以上重复。
- 事实不确定时留空或不写，不用「据传」当事实；来源冲突时按「博物馆官网藏品记录 → 馆藏目录/学术出版物 → 权威媒体」排序。

### 3.2 海外馆藏的四段写法

| 段落 | 必须写清 | 特别注意 |
|---|---|---|
| 简介 | 名称、年代、类别、材质、现藏博物馆与城市/国家、海外馆藏身份、基本尺寸 | 明确说明是海外馆藏，不与 195 件禁出文物混淆 |
| 历史 | 创作/制作背景、早期流传、入藏博物馆的时间与方式（有官方记录才写） | 不编造收藏家或递藏链；博物馆未公开的入藏细节写“馆方公开记录未载明”或略去 |
| 本体 | 材质、形制、尺寸、纹饰/铭文/题跋/构图等可见事实 | 英文使用国际文博通用术语；不可只复述简介 |
| 价值 | 艺术史、工艺、铭文/文献或跨文化交流上的具体意义 | 不空泛堆砌“极高价值”“文明见证”“最高成就”等禁用套话 |

### 3.3 海外条目专属规范

- 禁止写“禁止出境展览文物”“第 X 批禁出文物”或中国国内“一级文物/二级文物”等定级，除非另有权威依据且明确标注来源；默认 `protection: ""`。
- 年代字段必须能被 `src/utils/config.ts` 的 `getEarliestDynasty` 识别，确保首页年代时间轴计数正确；对于无法落入既有时间轴的年代，先在映射表中补充后再入账。
- 涉及入藏经过、争议归属或战争/殖民背景时，只陈述馆方与学术来源明确记载的事实，保持中性表述，不写无来源的指控或煽情判断。
- 官方藏品页至少作为 1 条来源；另需 1 条独立来源（馆藏图录、学术论文/专著、权威机构目录），不得两源都只是同一官网首页。
- 英文标题采用博物馆官方英文名称；中文名采用通行译名，别名可在正文首次出现时用括号注明。

### 3.4 质量门改造：`scripts/verify-content.mjs`

现有逻辑中 relic 必须命中 195 件禁出文物名录，否则 fail；坐标只允许中国范围（lng 73–136 / lat 3–54）。需做分支改造，同时保证旧 195 条行为不变：

- `relics` 配置检查所有条目：
  - `collectionType` 缺省视为 `domestic`。
  - **domestic**：保持原逻辑（必须命中 195 名录、batch 匹配、国内坐标范围、博物馆省份校验）。
  - **overseas**：
    - 跳过 195 禁出名录匹配与 `MUSEUM_PROVINCE` 校验；
    - 必填 `museumId`，且存在于 `data/museum-coordinates.json` 的 `byId`；
    - 必须 `batch === 0`，`protection` 不得是国内定级词；
    - `museum` 与登记表对应语言的馆名一致；
    - 台账 `data/overseas-relic-candidates.json` 中存在该 `id`，且状态不低于 `published`，至少 2 条具体来源、包含有效 `officialUrl`；
    - 坐标允许全球范围（lng -180–180 / lat -90–90），但必须与登记表该 `museumId` 坐标一致；
    - 篇幅、硬事实、反模板、双语、禁用套话等其余检查与其他 relic 完全相同。
- 更新 `CONTENT-STANDARD.md` 增加「海外馆藏补充规范」小节，与本章一致。
- 每次跑 `node scripts/verify-content.mjs --site=relics` 要求 **0 fail / 0 warn**；`--gate` 总门禁必须保持 0 退出码。

---

## 4. 图片标准与取图流程（与现有完全一致）

### 4.1 许可与质量门槛

沿用 `CONTENT-STANDARD.md` §8 与 `scripts/verify-images.mjs` 白名单：

- **允许**：`CC0`、`Public Domain` / `PD`、`CC BY 4.0`（及版本）、`CC BY-SA 4.0`（及版本）。
- **拒绝**：任何 `NC` / `ND` / NonCommercial / NoDerivatives 许可、未注明许可的抓图、来源不明图片、AI 冒充实拍。
- 每张图必须登记：`id`、`itemSite: "relics"`、`itemId`、`type: "museum" | "photo"`、`source`、`sourcePage`、`license`、`licenseUrl`、`author`、`attribution`、`description`、`width`、`height`、`fetchedAt`、`variants`、本地文件。
- **图片必须与该件文物直接对应**（`subjectMatch: direct`）。海外条目不得用同类器物的泛用参考图、博物馆外景或无关图片充当主图；没有合规直接图就不发布，留在候选台账标记待补图。
- 图片说明须写明器物名、年代与馆藏编号（如有）；英文页使用 `descriptionEn` 或英文说明。
- 找不到免费商用直接图时的处理：换该馆另一件合规藏品 / 找可商用的公有领域二维作品扫描/馆方开放资源 / 暂缓该条目；不降低许可标准，不压低画质。

### 4.2 图片入库流程

每张图使用现有脚本入库并验证：

```bash
node scripts/ingest-image.mjs --site=relics --item=<relic-id> --id=<image-id> \
  --url=<原图URL> --license="CC0" --license-url="<许可URL>" \
  --author="<作者/机构>" --source="<来源名称>" --source-page="<来源页URL>" \
  --description="<中文说明>" --name="<英文文件名>" --type=museum

node scripts/optimize-images.mjs
node scripts/verify-images.mjs
```

- `ingest-image.mjs` 自动生成 480/800/1600w 响应式 WebP，写入 `public/images/relics/<item-id>/` 与 `data/image-manifest.json`。
- `verify-images` 必须为 `0 fail / 0 warn`；`sha256` 去重避免同一图片重复挂到不同条目。
- 海外条目发布目标：**每条至少 1 张直接对应且许可合规的图片**；整个 relic 图片覆盖率继续提升，不靠无关图凑覆盖率。
- 详情页沿用 `ItemGallery.astro`，自动显示作者、许可、来源页与响应式尺寸；需确认英文页图片说明和署名完整。

### 4.3 各馆图片授权预判

| 博物馆/机构 | 图片策略（以官方页面逐件核实为准） | 执行建议 |
|---|---|---|
| 大都会艺术博物馆（Met） | Open Access，部分 CC0 | 第一批主力，优先通过其 Collection API 拿开放图像 |
| 克利夫兰艺术博物馆 | Open Access，CC0 | 第一批主力，API 与授权清晰 |
| 芝加哥艺术博物馆 | Open Access，CC0 | 第一批主力，逐件确认对象图与 license |
| 大英博物馆 | 官网常见 CC BY-NC-SA 4.0 | NC 不可商用；只有公有领域二维作品扫描或明确 CC0/CC BY 图才收录 |
| 大英图书馆 | 敦煌写本等大量 Public Domain | 第一批来源页确认 PDM/PD 标记后入库 |
| 吉美国立亚洲艺术博物馆 | 授权逐件不同 | 逐件核验，不满足白名单则替换或暂缓 |
| 波士顿美术馆 / 费城艺术博物馆 / 史密森尼 NMAA / 纳尔逊-阿特金斯 / ROM | 开放资源与限制资源混杂 | 先做授权筛查表，只对白名单图片入库 |
| 东京/京都国立博物馆、韩国国立中央博物馆及欧洲馆 | 多为机构版权限制 | 先核验；可商用图片少时不强行凑数 |

---

## 5. 入选标准与分批收录计划

### 5.1 入选底线（全部满足才进入 `verified`）

1. 文物为中国文化体系内产生、且现藏于海外公共博物馆的可移动文物；来源地与文化归属有馆方/学术依据。
2. 属于该馆公开承认的重要馆藏（官网重点藏品页、馆藏图录、专题研究或权威展览），不是随机普通藏品。
3. 至少有 **2 个独立可查来源**，其中 1 个必须是博物馆官网对应藏品页，另 1 个为馆藏目录、学术论文/专著或权威机构资料。
4. 基本信息（名称、年代、材质、尺寸、入藏信息）能逐项核实；无法核实的字段不写。
5. 至少有 1 张直接对应文物的合规可商用图片。
6. 年代可映射到现有年代时间轴（或先补充映射配置）。
7. 不是已有国内 195 件条目的重复；同一文物只保留一个稳定 `id`。

### 5.2 分批计划

| 阶段 | 范围与重点馆 | 目标数量 | 说明 |
|---|---|---:|---|
| **第 0 步 · 试点** | 大都会艺术博物馆、克利夫兰艺术博物馆、芝加哥艺术博物馆各 1 件 | 3 件 | 跑通 schema → 中英正文 → 图片 → 坐标 → 列表/详情/地球/地图 → 校验 → 部署全链路 |
| **第一批** | 大都会艺术博物馆 12；克利夫兰艺术博物馆 9；芝加哥艺术博物馆 9 | 30 件 | 优先这三家开放 API + CC0 图片，授权最清晰；达标后扩量 |
| **第二批** | 大英博物馆 10；大英图书馆 5；吉美 5；波士顿美术馆 5；费城艺术博物馆 4；史密森尼 NMAA 4；纳尔逊-阿特金斯 3；皇家安大略博物馆 2；哈佛/普林斯顿 2 | 40 件 | 逐馆做图片授权筛查；大英博物馆要避开 NC 图片，只用 PD/CC0/CC BY 素材 |
| **第三批** | 东京国立博物馆 6；京都国立博物馆 4；奈良相关机构 4；韩国国立中央博物馆 4；柏林亚洲艺术博物馆 4；苏黎世里特贝格博物馆 4；莱顿国立民族学博物馆 2；其他欧洲馆 2–6 | 30–40 件 | 图片授权限制较多的馆，宁可少收也不降低标准 |
| **合计** | 约 20+ 家博物馆 | **100–120 件** | 计数器以 `published` 为准，不以候选台账条数为准 |

候选方向（均须逐件核验后才入账）：

- 大都会艺术博物馆：韩干《照夜白图》、传董源《溪岸图》、屈鼎《夏山图》、柉禁青铜器组、易县辽三彩罗汉、商周青铜礼器与宋元书画。
- 克利夫兰艺术博物馆 / 芝加哥艺术博物馆：商周青铜礼器、玉器、宋元书画、陶瓷、佛教造像等馆藏重点。
- 大英博物馆：顾恺之《女史箴图》（传）、大维德花瓶、敦煌绢画、唐三彩等。
- 大英图书馆：敦煌《金刚经》、敦煌藏经洞写本。
- 吉美国立亚洲艺术博物馆 / 波士顿美术馆 / 费城艺术博物馆：敦煌绢画与佛教艺术；宋徽宗摹《捣练图》；昭陵六骏中的飒露紫、拳毛騧。
- 史密森尼国立亚洲艺术馆 / 纳尔逊-阿特金斯 / 皇家安大略博物馆：商周青铜、玉器、中国书画、佛教雕塑、辽三彩罗汉。
- 第三批各馆：唐宋工艺、佛教艺术、中国书画、陶瓷与青铜等馆藏精品，以官网重点藏品列表为依据。

### 5.3 每轮推进节奏

- 每轮 8–10 件（中英各 8–10 篇），按台账顺序推进；完成一轮即跑该站校验并记录，不堆积大量未验证草稿。
- 每完成一个批次做一次完整构建与页面验收；试点和每批首个条目必须完成桌面/移动端与中英文抽检。
- 每个批次完成后同步更新本计划顶部进度和 `HANDOFF.md` / `PROJECT-SUMMARY.md` 的统计（不额外写过程报告）。

---

## 6. 网站融合方案

### 6.1 首页 3D 地球（`src/components/HomePage.astro`、`src/islands/globe.ts`）

- `homeMapData.relics` 增加：`collectionType`、`museumId`、本地化的 `museumName`、`cityName`、`countryName`、`locationText`（如“美国纽约 · 大都会艺术博物馆”）。
- 文物主题总数自动包含海外馆藏（`getCollection('relics-*')` 返回全部条目）；年代计数由 `globe.ts` 按全部文物重算，保持现有逻辑。
- **不新增主页筛选层级**；海外点位自然出现在球面美、英、法、日等实际博物馆坐标上，用户旋转地球即可看到。
- 点位拾取与弹窗升级：
  - 单件文物：沿用现有弹窗，增加“馆藏地：美国纽约 · 大都会艺术博物馆”，文物类海外条目显示「海外馆藏」徽标（区别于「禁止出境」）。
  - 同一 `museumId` 多件文物：点击后按博物馆聚合，弹窗标题显示博物馆名 + “N 件”，正文显示可点击的文物列表（每项跳转对应详情页），避免同一坐标点位互相遮挡。
  - 弹窗 DOM、键盘关闭、移动端布局和 `prefers-reduced-motion` 行为保持现有约束。
- 初始视角仍对准中国（经度 104、纬度 35），重置视角行为不变；拖拽地球即可看全球海外馆藏。

### 6.2 文物列表页（`src/pages/relics/index.astro`、`src/pages/en/relics/index.astro`）

- 更新页头副标题，不再只写“禁止出国（境）展览文物”，改为同时涵盖禁出文物与海外馆藏（中英文同步）。
- 新增三个筛选按钮（客户端切换，SSR 仍输出全部卡片，SEO 可抓取）：
  - `全部 (195 + N)`
  - `禁出文物 (195)`
  - `海外馆藏 (N)`
- 卡片展示：
  - 禁出条目：保留“禁出文物 · 第 X 批”徽标。
  - 海外条目：显示「海外馆藏」徽标 + 国家/城市（从博物馆登记表读取），博物馆行显示中/英文馆名。
- 类别统计芯片随当前筛选动态计数；无障碍支持 `aria-pressed`、键盘操作；移动端横向滚动不溢出。
- 列表页文案与 `<title>` / description 相应调整，避免“只有 195 件”的过时表述。

### 6.3 文物详情页（`src/pages/relics/[...id].astro`、`src/pages/en/relics/[...id].astro`）

- 头部元信息：
  - `collectionType === 'overseas'` 时显示「海外馆藏」标签；
  - 藏地行显示「现藏：美国 · 纽约 · 大都会艺术博物馆」（英文：`Collection: The Metropolitan Museum of Art, New York, United States`），由 `museumId` 查登记表本地化生成；
  - `batch` 为 0 时不显示禁出标签；`protection` 为空时不显示保护级别标签。
- 四段正文、图片画廊、参考来源保持现有结构；`sources` 在页脚完整展示，供读者回查馆方页面与学术来源。
- 面包屑与返回列表链接保持 `/relics`（英文 `/en/relics`）；语言切换继续通过 `localePath` 互链。
- 同名文物 SEO 标题去重逻辑沿用现有“名称 · 馆名”规则；`verify-seo` 通过。

### 6.4 地图页（`src/pages/map.astro`、`src/islands/map.ts`、`src/pages/en/map.astro`）

- 文物点位使用加密坐标解密后的全球坐标，新增海外点位自动进入 `relics` 图层。
- 文物主题下新增快捷筛选「海外馆藏」（可与类别/年代筛选配合）；筛选为海外馆藏时地图 `fitBounds` 到所有可见海外博物馆范围；切回全部/禁出时回到中国范围 `[[18, 73.5], [54, 135.5]]`。
- 同馆多件：依赖 `leaflet.markercluster` 聚合（保持 `spiderfyOnMaxZoom`），点击聚合可展开单件标记；弹窗显示文物名、年代、馆名、城市/国家与「海外馆藏」标签，并保留详情页链接。
- 保持 ESRI World Imagery 底图、zoom 控件、移动端布局与暗色主题样式。

### 6.5 搜索与统计

- `scripts/build-search-index.mjs`：relics 条目索引增加 `countryName`、`city`、`museumId`、`collectionType`，中文可搜“大都会”“纽约”，英文可搜“Metropolitan”“New York”。
- `src/islands/search.ts`：结果元信息在有馆藏地时展示城市/国家；保持中英文路由（`/relics/...`、`/en/relics/...`）正确。
- `HomePage.astro` 主题计数、`build-search-index`、列表页统计、sitemap 自动随内容集合更新；`verify:routes`、`verify:seo` 验证无死链与重复标题/描述。

### 6.6 分站与文案（`scripts/build-subsites.mjs`）

- `build-subsites.mjs` 中硬编码的“195 nationally treasured relics”改为按当前已发布总数动态生成（中文“195 件禁出文物与 N 件海外馆藏”），并同步更新 `relics.guobao.org` 首页文案、meta description 和 `relicsimg.guobao.org` 说明。
- `relicsimg.guobao.org` 自动从 `data/image-manifest.json` 读取新增 relic 图片，生成画廊卡片、署名与许可信息；本批新增图片必须全部出现在图片站且来源信息完整。
- `sites/nature/craft` 分站与 `sitesimg` 不改动；只重构建并推送 `relics`、`relicsimg` 两个分站，仍通过增量提交保留各自 `.git`。

---

## 7. 实施顺序与验证门

### 7.1 阶段 0 · 管线准备（不新增内容）

1. 修改 `src/content/config.ts`（`relicSchema` 新字段与默认值）。
2. 升级 `data/museum-coordinates.json` v2；新增 `src/utils/museums.ts`。
3. 修改 `scripts/extract-site-coordinates.mjs`（`museumId` 优先 + 旧数据回退）。
4. 修改 `scripts/verify-content.mjs`（海外分支、坐标全球范围校验、台账/登记表一致性；旧 195 条回归必须保持 0 fail 0 warn）。
5. 新建 `data/overseas-relic-candidates.json` 空台账模板。
6. 更新 `CONTENT-STANDARD.md` 海外馆藏补充规范。
7. 回归：`node scripts/verify-content.mjs --site=relics`、`node scripts/verify-images.mjs`、`npm run build`，确认现有 195 条页面与统计不受影响。

### 7.2 阶段 1 · 试点 3 件并打通全链路

1. 从 Met、Cleveland、AIC 各选 1 件授权和来源最清晰的文物，建入台账并逐项核验。
2. 写中英四段正文（严格按精选级标准），登记图片并入库。
3. 补全对应博物馆 `byId` 坐标与名称；运行 `extract-site-coordinates`。
4. 更新 `HomePage.astro` / `globe.ts`、中英文 `relics` 列表与详情页、`map.ts`、搜索索引。
5. 运行单站校验与完整构建，在本地 `dist` 预览中文/英文、桌面/移动端、亮色/暗色，确认地球与地图实际落点与博物馆聚合弹窗。
6. 部署到 `test.guobao.org` 与 `relics.guobao.org`、`relicsimg.guobao.org` 抽检，确认全链路可用后再扩量。

### 7.3 阶段 2 · 第一批 30 件

- 每轮 8–10 件按试点流程推进；每轮完成后执行：
  - `node scripts/extract-site-coordinates.mjs`
  - `node scripts/verify-content.mjs --site=relics`
  - `node scripts/verify-images.mjs`
- 达到 30 件后执行全量门与部署验收，更新台账状态和统计。

### 7.4 阶段 3 · 第二批 40 件

- 先对拟收录博物馆做图片授权筛查表，剔除无法使用合规图片的候选，再开始写正文。
- 每轮 8–10 件；达到 40 件后完整构建并部署测试环境；中英抽检重点覆盖大英博物馆、大英图书馆、波士顿美术馆、费城艺术博物馆条目。

### 7.5 阶段 4 · 第三批 30–40 件与收尾

- 按授权可用性排序推进，优先日本、韩国、德国、瑞士、荷兰馆藏中开放资源清晰的条目；不达标候选保留 `rejected` 或 `candidate`，不为凑 100 件降格发布。
- 全量验收后更新 `MASTER-PLAN-v4.md` / `HANDOFF.md` / `PROJECT-SUMMARY.md` 状态，并保留本计划作为专项记录。

### 7.6 全量验证命令与门槛

```bash
node scripts/extract-site-coordinates.mjs
node scripts/optimize-images.mjs
node scripts/verify-content.mjs --site=relics     # 0 fail / 0 warn
node scripts/verify-content.mjs --gate           # 退出码 0
node scripts/verify-images.mjs                    # 0 fail / 0 warn
npm run build                                     # 全量静态构建（prebuild 自动加密坐标 + 搜索索引）
npm run verify:routes
npm run verify:seo
npm run verify:all
```

- 页面总数应增加 `2 × 新增条目数`（中英详情页）；sitemap、搜索索引、列表统计同步增长。
- 抽检验收范围：`/` 与 `/en/` 地球（文物主题、年代筛选、海外点位、博物馆聚合弹窗）、`/relics` 与 `/en/relics` 三个筛选、海外文物详情页（中英/亮暗/390px 移动端/1440px 桌面）、`/map` 海外筛选与聚合展开、搜索结果、`relics.guobao.org`、`relicsimg.guobao.org`。
- 测试部署沿用现有流程：主仓库提交后推送 `main` 与 `main:test`；`relics` / `relicsimg` 用 `build-subsites.mjs` 重建后按既有 SSH key 增量提交推送；不触碰生产站。

---

## 8. 风险与处理

| 风险 | 影响 | 处理 |
|---|---|---|
| 大英博物馆等机构图片为 NC/ND 或版权受限 | 无法合法使用官网图 | 优先选公有领域二维作品扫描/明确 CC0/CC BY 图源；不满足就换条目或暂缓，绝不绕过白名单 |
| 部分馆藏题名/断代/作者有争议 | 文章事实风险 | 明确标注“传/attributed to/馆方定名”，以官网与学术来源一致口径写，冲突处并列说明或省略 |
| 入藏与流转背景敏感或资料缺失 | 误导与事实错误 | 仅写馆方可查记录；未知不写；中性客观表述，不编造流失经过 |
| 坐标落点错误或误把国家/城市写进 Markdown | 地图错误、维护分叉 | 坐标只存登记表与加密文件；`museumId` 单点关联；`verify-content` 校验坐标一致 |
| 同馆多件点位于 2D/3D 重叠 | 无法点击或只看到一件 | 3D 按 `museumId` 聚合弹窗列表；2D 使用 markercluster + spiderfy；卡片可直达各详情 |
| 现有 195 条被 schema/校验改动误伤 | 回归破坏 | 旧数据默认 `domestic` + 名称回退；每阶段先跑旧站全量回归，确认 195 条 pass |
| 一次全量构建耗时较长 | 迭代效率 | 每轮只跑单项校验，里程碑/批次结束再全量 build；不每轮打包 |
| 分站文案仍写死 195 | 信息不一致 | `build-subsites.mjs` 改为动态计数并更新文案，部署前检查生成的 HTML |

---

## 9. 本计划确定的执行口径

- 新增 **海外馆藏** 独立线，先做 **第一批 30 件**（Met 12 / Cleveland 9 / AIC 9），试点 3 件跑通全链路后扩量，最终 **100–120 件**。
- 文章门槛、反模板、双语、来源数量与 **现有 CONTENT-STANDARD 完全一致**；海外条目仅补充 `collectionType`、`museumId`、`batch: 0`、无国内定级、来源需含官方藏品页等专属规则。
- 图片白名单与许可要求 **与现有完全一致**：CC0 / PD / CC BY / CC BY-SA，拒绝 NC / ND；必须直接对应文物，必须登记署名与来源，没有合规图就不发布。
- 地图与地球按实际博物馆坐标落点；同一博物馆多件聚合展示；首页只保留“4 主题 + 年代”两层筛选。
- 完成定义：`verify-content` relic 0 fail 0 warn、`verify-images` 0 fail 0 warn、`verify:routes` / `verify:seo` 通过、`npm run build` 成功、测试站与 `relics` / `relicsimg` 分站线上验收通过。