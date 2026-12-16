# 内容质量审计报告（content-audit）

> 生成时间：2026-12-16T06:22:15.569Z
> 工具：`scripts/verify-content.mjs`（CONTENT-STANDARD v1.0）
> 模式：全量基线审计（仅 nature）

## 1. 总览

| 分站 | 条目 | pass | warn | fail | published | migrated | draft | 其他状态 |
|---|---|---|---|---|---|---|---|---|
| nature | 35 | 17 | 0 | 18 | 17 | 0 | 18 | — |

## 2. 各维度命中（fail 命中次数 / warn 命中次数）

| 分站 | 结构 | 反模板 | 具体性 | 事实一致 | 双语 | 坐标 | 图片 |
|---|---|---|---|---|---|---|---|
| nature | 104 / 0 | 91 / 0 | 103 / 0 | 0 / 0 | 18 / 0 | 0 / 0 | 0 / 0 |

## 3. 失败原因统计（命中次数）

| 代码 | 含义 | nature | 合计 |
|---|---|---|---|
| section_too_short | 分段字数不足 | 72 | 72 |
| missing_field | 缺必填字段 | 68 | 68 |
| zh_too_short | 中文全文字数不足 | 18 | 18 |
| facts_low | 硬事实数量不足 | 18 | 18 |
| banned_phrase | 命中禁用套话 | 18 | 18 |
| en_too_short | 英文词数不足 | 18 | 18 |
| en_has_cjk | 英文正文含中文 | 18 | 18 |
| source_generic | 来源不具体（占位词） | 17 | 17 |
| sources_reused | sources 组合批量复用 | 17 | 17 |
| template_similarity_zh | 中文跨条目重合率过高 | 17 | 17 |
| opening_reused | 段落开头句跨条目复用 | 17 | 17 |
| facts_sections_low | 含硬事实段落数不足 | 13 | 13 |
| template_similarity_en | 英文跨条目重合率过高 | 5 | 5 |

## 4. 已发布（published）门禁状态

- published 条目：**17** 条；其中 pass **17** / warn 0 / fail 0
- ✅ published 条目全部为 pass

## 5. 未启用 / 部分启用的维度

- **图片合规**：`data/image-manifest.json` 不存在（阶段 3 启用）。
- **坐标省界盒 / 正文地名一致性**：阶段 4 坐标复验接入（当前坐标维度为范围 / 覆盖 / 重复聚集）。

## 6. 明细（每站最多列出 60 条非 pass，完整数据见 content-audit.json）

### nature（非 pass 18 条）

- **giant-panda-national-park**（大熊猫国家公园）[fail] FAIL: 缺字段 scientificName；缺字段 protection；中文全文 279 字 < 800；分段「简介」59 字 < 150；分段「历史」77 字 < 150；分段「本体」79 字 < 150
- **golden-camellia**（金花茶）[fail] FAIL: 中文全文 362 字 < 800；分段「简介」71 字 < 150；分段「历史」103 字 < 150；分段「本体」83 字 < 150；分段「价值」105 字 < 150；硬事实 1 个 < 5
- **hainan-tropical-rainforest-national-park**（海南热带雨林国家公园）[fail] FAIL: 缺字段 scientificName；缺字段 protection；中文全文 297 字 < 800；分段「简介」62 字 < 150；分段「历史」83 字 < 150；分段「本体」82 字 < 150
- **hoh-xil**（青海可可西里）[fail] FAIL: 缺字段 scientificName；缺字段 protection；中文全文 254 字 < 800；分段「简介」54 字 < 150；分段「历史」60 字 < 150；分段「本体」78 字 < 150
- **huanglong-scenic-area**（黄龙风景名胜区）[fail] FAIL: 缺字段 scientificName；缺字段 protection；中文全文 259 字 < 800；分段「简介」55 字 < 150；分段「历史」61 字 < 150；分段「本体」79 字 < 150
- **jiuzhaigou-valley**（九寨沟风景名胜区）[fail] FAIL: 缺字段 scientificName；缺字段 protection；中文全文 264 字 < 800；分段「简介」56 字 < 150；分段「历史」62 字 < 150；分段「本体」80 字 < 150
- **mount-qomolangma**（西藏珠穆朗玛）[fail] FAIL: 缺字段 scientificName；缺字段 protection；中文全文 256 字 < 800；分段「简介」56 字 < 150；分段「历史」60 字 < 150；分段「本体」78 字 < 150
- **mount-sanqing**（江西三清山）[fail] FAIL: 缺字段 scientificName；缺字段 protection；中文全文 249 字 < 800；分段「简介」53 字 < 150；分段「历史」59 字 < 150；分段「本体」77 字 < 150
- **northeast-china-tiger-and-leopard-national-park**（东北虎豹国家公园）[fail] FAIL: 缺字段 scientificName；缺字段 protection；中文全文 285 字 < 800；分段「简介」60 字 < 150；分段「历史」79 字 < 150；分段「本体」80 字 < 150
- **sanjiangyuan-national-park**（三江源国家公园）[fail] FAIL: 缺字段 scientificName；缺字段 protection；中文全文 279 字 < 800；分段「简介」59 字 < 150；分段「历史」77 字 < 150；分段「本体」79 字 < 150
- **shennongjia**（湖北神农架）[fail] FAIL: 缺字段 scientificName；缺字段 protection；中文全文 249 字 < 800；分段「简介」53 字 < 150；分段「历史」59 字 < 150；分段「本体」77 字 < 150
- **sichuan-giant-panda-sanctuaries**（卧龙大熊猫栖息地）[fail] FAIL: 缺字段 scientificName；缺字段 protection；中文全文 264 字 < 800；分段「简介」56 字 < 150；分段「历史」62 字 < 150；分段「本体」80 字 < 150
- **south-china-karst**（中国南方喀斯特）[fail] FAIL: 缺字段 scientificName；缺字段 protection；中文全文 259 字 < 800；分段「简介」55 字 < 150；分段「历史」61 字 < 150；分段「本体」79 字 < 150
- **stone-forest**（云南石林）[fail] FAIL: 缺字段 scientificName；缺字段 protection；中文全文 244 字 < 800；分段「简介」52 字 < 150；分段「历史」58 字 < 150；分段「本体」76 字 < 150
- **three-parallel-rivers**（三江并流保护区）[fail] FAIL: 缺字段 scientificName；缺字段 protection；中文全文 259 字 < 800；分段「简介」55 字 < 150；分段「历史」61 字 < 150；分段「本体」79 字 < 150
- **wulingyuan**（武陵源风景名胜区）[fail] FAIL: 缺字段 scientificName；缺字段 protection；中文全文 264 字 < 800；分段「简介」56 字 < 150；分段「历史」62 字 < 150；分段「本体」80 字 < 150
- **wuyi-mountain-national-park**（武夷山国家公园）[fail] FAIL: 缺字段 scientificName；缺字段 protection；中文全文 279 字 < 800；分段「简介」59 字 < 150；分段「历史」77 字 < 150；分段「本体」79 字 < 150
- **yuntai-mountain**（河南云台山）[fail] FAIL: 缺字段 scientificName；缺字段 protection；中文全文 249 字 < 800；分段「简介」53 字 < 150；分段「历史」59 字 < 150；分段「本体」77 字 < 150

