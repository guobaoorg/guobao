# 内容质量审计报告（content-audit）

> 生成时间：2026-12-16T14:22:23.033Z
> 工具：`scripts/verify-content.mjs`（CONTENT-STANDARD v1.0）
> 模式：CI 门禁 --gate

## 1. 总览

| 分站 | 条目 | pass | warn | fail | published | migrated | draft | 其他状态 |
|---|---|---|---|---|---|---|---|---|
| relics | 195 | 195 | 0 | 0 | 195 | 0 | 0 | — |
| nature | 50 | 50 | 0 | 0 | 50 | 0 | 0 | — |
| craft | 121 | 121 | 0 | 0 | 121 | 0 | 0 | — |
| buildings | 5469 | 1 | 0 | 5468 | 1 | 5468 | 0 | — |
| trails | 43 | 0 | 0 | 43 | 0 | 0 | 0 | n/a:43 |

## 2. 各维度命中（fail 命中次数 / warn 命中次数）

| 分站 | 结构 | 反模板 | 具体性 | 事实一致 | 双语 | 坐标 | 图片 |
|---|---|---|---|---|---|---|---|
| relics | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| nature | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| craft | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| buildings | 10135 / 0 | 9390 / 153 | 24920 / 0 | 0 / 0 | 0 / 0 | 0 / 56 | 0 / 0 |
| trails | 129 / 0 | 2 / 0 | 0 / 0 | 0 / 0 | 43 / 0 | 0 / 0 | 0 / 0 |

## 3. 失败原因统计（命中次数）

| 代码 | 含义 | relics | nature | craft | buildings | trails | 合计 |
|---|---|---|---|---|---|---|---|
| section_too_short | 分段字数不足 | — | — | — | 19690 | — | 19690 |
| sources_few | sources 少于 2 条 | — | — | — | 5468 | — | 5468 |
| zh_too_short | 中文全文字数不足 | — | — | — | 5339 | — | 5339 |
| en_too_short | 英文词数不足 | — | — | — | 4556 | 43 | 4599 |
| facts_low | 硬事实数量不足 | — | — | — | 3209 | — | 3209 |
| template_similarity_en | 英文跨条目重合率过高 | — | — | — | 3135 | — | 3135 |
| facts_sections_low | 含硬事实段落数不足 | — | — | — | 2021 | — | 2021 |
| banned_phrase | 命中禁用套话 | — | — | — | 597 | 2 | 599 |
| missing_field | 缺必填字段 | — | — | — | 240 | — | 240 |
| opening_reused | 段落开头句跨条目复用 | — | — | — | 190 | — | 190 |
| missing_section | 缺分段 | — | — | — | — | 86 | 86 |
| en_has_cjk | 英文正文含中文 | — | — | — | — | 43 | 43 |

## 4. 已发布（published）门禁状态

- published 条目：**367** 条；其中 pass **367** / warn 0 / fail 0
- ✅ 门禁通过

## 5. 未启用 / 部分启用的维度

- **坐标省界盒 / 正文地名一致性**：阶段 4 坐标复验接入（当前坐标维度为范围 / 覆盖 / 重复聚集）。

## 6. 明细（每站最多列出 60 条非 pass，完整数据见 content-audit.json）

### relics（非 pass 0 条）


### nature（非 pass 0 条）


### craft（非 pass 0 条）


### buildings（非 pass 5468 条）

- **anhui-ancient-city-han-tomb**（古城汉墓）[fail] FAIL: 中文全文 80 字 < 300；分段「简介」13 字 < 60；分段「历史」32 字 < 60；分段「建筑」15 字 < 60；分段「特色」20 字 < 60；硬事实 0 个 < 2
- **anhui-anhui-provincial-museum-exhibition-building**（安徽省博物馆陈列展览大楼）[fail] FAIL: 中文全文 124 字 < 300；分段「简介」38 字 < 60；分段「历史」39 字 < 60；分段「建筑」30 字 < 60；分段「特色」17 字 < 60；sources 少于 2 条（当前 0）
- **anhui-anqing-catholic-church**（安庆天主堂）[fail] FAIL: 中文全文 83 字 < 300；分段「简介」21 字 < 60；分段「历史」23 字 < 60；分段「建筑」20 字 < 60；分段「特色」19 字 < 60；硬事实 0 个 < 2
- **anhui-anqing-nanguan-mosque**（安庆南关清真寺）[fail] FAIL: 中文全文 102 字 < 300；分段「简介」26 字 < 60；分段「历史」29 字 < 60；分段「建筑」25 字 < 60；分段「特色」22 字 < 60；硬事实 0 个 < 2
- **anhui-anti-japanese-martyrs-cemeteries-in-yezhai**（野寨抗日阵亡将士公墓）[fail] FAIL: 中文全文 97 字 < 300；分段「简介」31 字 < 60；分段「历史」33 字 < 60；分段「建筑」18 字 < 60；分段「特色」15 字 < 60；sources 少于 2 条（当前 0）
- **anhui-ba-weizu-s-mansion**（巴慰祖宅）[fail] FAIL: 中文全文 65 字 < 300；分段「简介」21 字 < 60；分段「历史」19 字 < 60；分段「建筑」11 字 < 60；分段「特色」14 字 < 60；sources 少于 2 条（当前 0） | WARN: 与另外 5 条坐标完全相同（118.4101,29.8636）
- **anhui-baiya-village**（白崖寨）[fail] FAIL: 中文全文 104 字 < 600；分段「简介」30 字 < 120；分段「历史」34 字 < 120；分段「建筑」22 字 < 120；分段「特色」18 字 < 120；硬事实 1 个 < 4
- **anhui-bao-clan-ancestral-hall-in-shexian-county**（歙县鲍氏宗祠）[fail] FAIL: 中文全文 56 字 < 300；分段「简介」16 字 < 60；分段「历史」14 字 < 60；分段「建筑」16 字 < 60；分段「特色」10 字 < 60；硬事实 0 个 < 2 | WARN: 与另外 5 条坐标完全相同（118.4101,29.8636）
- **anhui-bei-an-corridor-bridge**（北岸廊桥）[fail] FAIL: 中文全文 64 字 < 300；分段「简介」16 字 < 60；分段「历史」17 字 < 60；分段「建筑」17 字 < 60；分段「特色」14 字 < 60；硬事实 0 个 < 2
- **anhui-bei-an-wu-clan-ancestral-hall**（北岸吴氏宗祠）[fail] FAIL: 中文全文 60 字 < 300；分段「简介」18 字 < 60；分段「历史」18 字 < 60；分段「建筑」12 字 < 60；分段「特色」12 字 < 60；硬事实 0 个 < 2
- **anhui-bozhou-ancient-tunnel**（亳州古地道）[fail] FAIL: 中文全文 90 字 < 600；分段「简介」19 字 < 120；分段「历史」33 字 < 120；分段「建筑」19 字 < 120；分段「特色」19 字 < 120；硬事实 0 个 < 4
- **anhui-bozhou-xuege-pagoda**（亳州薛阁塔）[fail] FAIL: 中文全文 63 字 < 300；分段「简介」16 字 < 60；分段「历史」20 字 < 60；分段「建筑」15 字 < 60；分段「特色」12 字 < 60；硬事实 1 个 < 2
- **anhui-cao-family-tomb-group**（曹氏家族墓群）[fail] FAIL: 中文全文 90 字 < 600；分段「简介」20 字 < 120；分段「历史」31 字 < 120；分段「建筑」18 字 < 120；分段「特色」21 字 < 120；硬事实 0 个 < 4
- **anhui-chaji-ancient-architecture-complex**（查济古建筑群）[fail] FAIL: 中文全文 88 字 < 600；分段「简介」30 字 < 120；分段「历史」23 字 < 120；分段「建筑」22 字 < 120；分段「特色」13 字 < 120；硬事实 0 个 < 4
- **anhui-changqing-temple-pagoda**（长庆寺塔）[fail] FAIL: 中文全文 67 字 < 300；分段「简介」15 字 < 60；分段「历史」20 字 < 60；分段「建筑」18 字 < 60；分段「特色」14 字 < 60；硬事实 1 个 < 2 | WARN: 英文跨条目 5 词重合率 19.4%（≥ 10% 提醒）
- **anhui-changxi-the-taihu-lake-temple**（昌溪太湖祠）[fail] FAIL: 中文全文 68 字 < 300；分段「简介」17 字 < 60；分段「历史」23 字 < 60；分段「建筑」16 字 < 60；分段「特色」12 字 < 60；硬事实 0 个 < 2
- **anhui-changxi-zhou-clan-ancestral-hall**（昌溪周氏宗祠）[fail] FAIL: 中文全文 53 字 < 300；分段「简介」17 字 < 60；分段「历史」13 字 < 60；分段「建筑」10 字 < 60；分段「特色」13 字 < 60；硬事实 0 个 < 2
- **anhui-chen-duxiu-s-tomb**（陈独秀墓）[fail] FAIL: 中文全文 111 字 < 300；分段「简介」25 字 < 60；分段「历史」44 字 < 60；分段「建筑」15 字 < 60；分段「特色」27 字 < 60；sources 少于 2 条（当前 0）
- **anhui-cheng-s-three-mansions**（程氏三宅）[fail] FAIL: 中文全文 97 字 < 600；分段「简介」28 字 < 120；分段「历史」24 字 < 120；分段「建筑」22 字 < 120；分段「特色」23 字 < 120；硬事实 0 个 < 4
- **anhui-chengkan-village-ancient-architecture-complex**（呈坎村古建筑群）[fail] FAIL: 中文全文 102 字 < 600；分段「简介」28 字 < 120；分段「历史」25 字 < 120；分段「建筑」27 字 < 120；分段「特色」22 字 < 120；硬事实 0 个 < 4
- **anhui-chenshan-site**（陈山遗址）[fail] FAIL: 中文全文 89 字 < 600；分段「简介」23 字 < 120；分段「历史」20 字 < 120；分段「建筑」23 字 < 120；分段「特色」23 字 < 120；硬事实 3 个 < 4
- **anhui-chi-river-taiping-bridge**（池河太平桥）[fail] FAIL: 中文全文 70 字 < 300；分段「简介」19 字 < 60；分段「历史」21 字 < 60；分段「建筑」15 字 < 60；分段「特色」15 字 < 60；硬事实 0 个 < 2
- **anhui-choushu-memorial-archway-group**（稠墅牌坊群）[fail] FAIL: 中文全文 61 字 < 300；分段「简介」17 字 < 60；分段「历史」21 字 < 60；分段「建筑」10 字 < 60；分段「特色」13 字 < 60；硬事实 1 个 < 2
- **anhui-chuzhou-wuliang-hall**（滁州无梁殿）[fail] FAIL: 中文全文 71 字 < 300；分段「简介」19 字 < 60；分段「历史」17 字 < 60；分段「建筑」21 字 < 60；分段「特色」14 字 < 60；硬事实 1 个 < 2
- **anhui-confucius-temple-in-shouxian-county**（寿县孔庙）[fail] FAIL: 中文全文 88 字 < 300；分段「简介」19 字 < 60；分段「历史」29 字 < 60；分段「建筑」22 字 < 60；分段「特色」18 字 < 60；硬事实 0 个 < 2
- **anhui-dagongshan-fenghuangshan-copper-mine-site**（大工山－凤凰山铜矿遗址）[fail] FAIL: 中文全文 125 字 < 600；分段「简介」31 字 < 120；分段「历史」40 字 < 120；分段「建筑」30 字 < 120；分段「特色」24 字 < 120；硬事实 0 个 < 4
- **anhui-dai-anlan-s-former-residence**（戴安澜故居）[fail] FAIL: 中文全文 93 字 < 300；分段「简介」18 字 < 60；分段「历史」40 字 < 60；分段「建筑」15 字 < 60；分段「特色」20 字 < 60；sources 少于 2 条（当前 0）
- **anhui-dongyang-dongwu-tomb**（洞阳东吴墓）[fail] FAIL: 中文全文 84 字 < 300；分段「简介」17 字 < 60；分段「历史」31 字 < 60；分段「建筑」17 字 < 60；分段「特色」19 字 < 60；硬事实 0 个 < 2
- **anhui-engraved-drama-stage**（花戏楼）[fail] FAIL: 中文全文 119 字 < 600；分段「简介」23 字 < 120；分段「历史」34 字 < 120；分段「建筑」39 字 < 120；分段「特色」23 字 < 120；硬事实 0 个 < 4
- **anhui-evidence-site-of-the-japanese-invasion-of-huainan**（侵华日军淮南罪证遗址）[fail] FAIL: 中文全文 141 字 < 300；分段「简介」49 字 < 60；分段「历史」38 字 < 60；分段「建筑」24 字 < 60；分段「特色」30 字 < 60；sources 少于 2 条（当前 0）
- **anhui-fanchang-kiln-site**（繁昌窑遗址）[fail] FAIL: 中文全文 119 字 < 600；分段「简介」32 字 < 120；分段「历史」37 字 < 120；分段「建筑」29 字 < 120；分段「特色」21 字 < 120；硬事实 0 个 < 4
- **anhui-fayun-temple-pagoda**（法云寺塔）[fail] FAIL: 中文全文 58 字 < 300；分段「简介」12 字 < 60；分段「历史」18 字 < 60；分段「建筑」11 字 < 60；分段「特色」17 字 < 60；硬事实 0 个 < 2
- **anhui-feng-yuxiang-s-former-residence**（冯玉祥旧居）[fail] FAIL: 中文全文 127 字 < 300；分段「简介」24 字 < 60；分段「历史」48 字 < 60；分段「建筑」32 字 < 60；分段「特色」23 字 < 60；sources 少于 2 条（当前 0）
- **anhui-fengtang-shaobei**（丰塘（芍陂））[fail] FAIL: 中文全文 120 字 < 600；分段「简介」36 字 < 120；分段「历史」42 字 < 120；分段「建筑」25 字 < 120；分段「特色」17 字 < 120；sources 少于 2 条（当前 0）
- **anhui-former-residence-of-cheng-dawei**（程大位故居）[fail] FAIL: 中文全文 84 字 < 300；分段「简介」23 字 < 60；分段「历史」25 字 < 60；分段「建筑」16 字 < 60；分段「特色」20 字 < 60；sources 少于 2 条（当前 0）
- **anhui-former-site-of-banta-defense-battle**（半塔保卫战旧址）[fail] FAIL: 中文全文 89 字 < 300；分段「简介」27 字 < 60；分段「历史」38 字 < 60；分段「建筑」12 字 < 60；分段「特色」12 字 < 60；sources 少于 2 条（当前 0）
- **anhui-former-site-of-huaiyuan-church-building**（怀远教会建筑旧址）[fail] FAIL: 中文全文 102 字 < 300；分段「简介」27 字 < 60；分段「历史」34 字 < 60；分段「建筑」21 字 < 60；分段「特色」20 字 < 60；硬事实 0 个 < 2
- **anhui-former-site-of-old-wuhu-customs**（老芜湖海关旧址）[fail] FAIL: 中文全文 104 字 < 300；分段「简介」27 字 < 60；分段「历史」27 字 < 60；分段「建筑」31 字 < 60；分段「特色」19 字 < 60；套话「是研究…的重要实物」
- **anhui-former-site-of-st-james-s-high-school**（圣雅各中学旧址）[fail] FAIL: 中文全文 82 字 < 300；分段「简介」19 字 < 60；分段「历史」26 字 < 60；分段「建筑」22 字 < 60；分段「特色」15 字 < 60；硬事实 0 个 < 2
- **anhui-former-site-of-the-british-consulate-general-in-wu**（英驻芜领事署旧址）[fail] FAIL: 中文全文 119 字 < 300；分段「简介」26 字 < 60；分段「历史」39 字 < 60；分段「建筑」33 字 < 60；分段「特色」21 字 < 60；硬事实 1 个 < 2
- **anhui-former-site-of-the-general-front-committee-of-the--2**（渡江战役总前委旧址）[fail] FAIL: 中文全文 151 字 < 600；分段「简介」35 字 < 120；分段「历史」45 字 < 120；分段「建筑」46 字 < 120；分段「特色」25 字 < 120；sources 少于 2 条（当前 0）
- **anhui-former-site-of-the-general-front-committee-of-the-**（淮海战役总前委和华东野战军指挥部旧址）[fail] FAIL: 中文全文 88 字 < 300；分段「简介」26 字 < 60；分段「历史」30 字 < 60；分段「建筑」18 字 < 60；分段「特色」14 字 < 60；sources 少于 2 条（当前 0）
- **anhui-former-site-of-the-headquarters-of-the-communist-p**（中共皖浙赣省委驻地旧址）[fail] FAIL: 中文全文 98 字 < 300；分段「简介」29 字 < 60；分段「历史」27 字 < 60；分段「建筑」22 字 < 60；分段「特色」20 字 < 60；sources 少于 2 条（当前 0）
- **anhui-former-site-of-the-red-28th-army-reconstruction-co**（红28军重建会议旧址）[fail] FAIL: 中文全文 70 字 < 300；分段「简介」25 字 < 60；分段「历史」28 字 < 60；分段「建筑」7 字 < 60；分段「特色」10 字 < 60；sources 少于 2 条（当前 0）
- **anhui-former-site-of-the-red-mansion-and-jingfu-academy-**（安徽大学红楼及敬敷书院旧址）[fail] FAIL: 中文全文 118 字 < 300；分段「简介」33 字 < 60；分段「历史」42 字 < 60；分段「建筑」24 字 < 60；分段「特色」19 字 < 60；sources 少于 2 条（当前 0）
- **anhui-former-site-of-wuhu-neisi-senior-industrial-vocati**（芜湖内思高级工业职业学校旧址）[fail] FAIL: 中文全文 100 字 < 300；分段「简介」24 字 < 60；分段「历史」37 字 < 60；分段「建筑」22 字 < 60；分段「特色」17 字 < 60；硬事实 0 个 < 2
- **anhui-former-site-of-xiaogang-village**（小岗村旧址）[fail] FAIL: 中文全文 107 字 < 300；分段「简介」39 字 < 60；分段「历史」37 字 < 60；分段「建筑」17 字 < 60；分段「特色」14 字 < 60；sources 少于 2 条（当前 0）
- **anhui-former-site-of-yansi-new-fourth-army-headquarters**（岩寺新四军军部旧址）[fail] FAIL: 中文全文 90 字 < 300；分段「简介」28 字 < 60；分段「历史」31 字 < 60；分段「建筑」17 字 < 60；分段「特色」14 字 < 60；sources 少于 2 条（当前 0）
- **anhui-foziling-reservoir-multi-arch-dam**（佛子岭水库连拱坝）[fail] FAIL: 中文全文 108 字 < 300；分段「简介」31 字 < 60；分段「历史」31 字 < 60；分段「建筑」23 字 < 60；分段「特色」23 字 < 60；套话「具有极高的…价值」
- **anhui-fushan-cliff-carvings**（浮山摩崖石刻）[fail] FAIL: 中文全文 97 字 < 300；分段「简介」23 字 < 60；分段「历史」34 字 < 60；分段「建筑」20 字 < 60；分段「特色」20 字 < 60；套话「是研究…的重要实物」
- **anhui-gaixia-site**（垓下遗址）[fail] FAIL: 中文全文 99 字 < 300；分段「简介」27 字 < 60；分段「历史」28 字 < 60；分段「建筑」24 字 < 60；分段「特色」20 字 < 60；硬事实 1 个 < 2
- **anhui-guangjiao-temple-twin-towers**（广教寺双塔）[fail] FAIL: 中文全文 91 字 < 600；分段「简介」27 字 < 120；分段「历史」25 字 < 120；分段「建筑」20 字 < 120；分段「特色」19 字 < 120；sources 少于 2 条（当前 0）
- **anhui-guichi-baiya-mountain-pagoda**（贵池百牙山塔）[fail] FAIL: 中文全文 52 字 < 300；分段「简介」17 字 < 60；分段「历史」15 字 < 60；分段「建筑」11 字 < 60；分段「特色」9 字 < 60；硬事实 1 个 < 2
- **anhui-guichi-qingxi-pagoda**（贵池清溪塔）[fail] FAIL: 中文全文 55 字 < 300；分段「简介」14 字 < 60；分段「历史」18 字 < 60；分段「建筑」11 字 < 60；分段「特色」12 字 < 60；硬事实 1 个 < 2
- **anhui-gujing-gongjiu-brewing-site**（古井贡酒酿造遗址）[fail] FAIL: 中文全文 96 字 < 300；分段「简介」27 字 < 60；分段「历史」32 字 < 60；分段「建筑」16 字 < 60；分段「特色」21 字 < 60；硬事实 1 个 < 2
- **anhui-guliushan-city-site**（牯牛山城址）[fail] FAIL: 中文全文 94 字 < 300；分段「简介」22 字 < 60；分段「历史」33 字 < 60；分段「建筑」22 字 < 60；分段「特色」17 字 < 60；硬事实 0 个 < 2
- **anhui-guohe-first-bridge**（涡河一桥）[fail] FAIL: 中文全文 89 字 < 300；分段「简介」19 字 < 60；分段「历史」30 字 < 60；分段「建筑」24 字 < 60；分段「特色」16 字 < 60；硬事实 1 个 < 2 | WARN: 英文跨条目 5 词重合率 16.3%（≥ 10% 提醒）
- **anhui-gutai-temple-site**（古台寺遗址）[fail] FAIL: 中文全文 61 字 < 300；分段「简介」22 字 < 60；分段「历史」12 字 < 60；分段「建筑」9 字 < 60；分段「特色」18 字 < 60；硬事实 0 个 < 2
- **anhui-han-dynasty-king-s-tomb-cemetery-in-lu-an**（六安汉代王陵墓地）[fail] FAIL: 中文全文 99 字 < 300；分段「简介」21 字 < 60；分段「历史」36 字 < 60；分段「建筑」23 字 < 60；分段「特色」19 字 < 60；硬事实 0 个 < 2
- **anhui-hefei-caowei-new-city-site**（合肥曹魏新城遗址）[fail] FAIL: 中文全文 124 字 < 300；分段「简介」29 字 < 60；分段「历史」39 字 < 60；分段「建筑」33 字 < 60；分段「特色」23 字 < 60；硬事实 0 个 < 2
- …（其余 5408 条见 JSON）

### trails（非 pass 43 条）

- **benghuai-xingqiong**（Honkai: Star Rail）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 41 个
- **canal**（Grand Canal）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 4 个
- **changan-zhi**（Chang'an Gazetteer）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 20 个
- **changshengdian**（The Palace of Eternal Youth）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 4 个
- **datang-xiyuji**（Great Tang Records on the Western Regions）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 4 个
- **dijing-jingwulue**（A Brief Account of the Scenery of the Imperial Capital）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 29 个
- **dongjing-meng-hua-lu**（Dreams of Splendor of the Eastern Capital）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 4 个
- **fengshen-yanyi**（The Investiture of the Gods）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 15 个
- **greatwall**（Great Wall）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 4 个
- **hongloumeng**（Dream of the Red Chamber）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 10 个
- **luoyang-qielanji**（A Record of Buddhist Monasteries in Luoyang）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 4 个
- **marco-polo**（The Travels of Marco Polo）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 49 个
- **mudanting**（The Peony Pavilion）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 6 个
- **nishuihan**（Justice）[fail] FAIL: 套话「最高水平/最高成就」；缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 54 个
- **qigreatwall**（Great Wall Site of Qi State）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 4 个
- **railway**（Middle East Railway Architecture Complex）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 4 个
- **rulin-waishi**（The Scholars）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 13 个
- **rushuji**（Record of Entering Shu）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 4 个
- **sanguo-yanyi**（Romance of the Three Kingdoms）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 6 个
- **sanguozhi**（Records of the Three Kingdoms）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 4 个
- **sanyan-erpai**（Three Words, Two Strikes）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 5 个
- **shiji**（Records of the Grand Historian）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 6 个；cliché "continuity of Chinese civilization"
- **shuihuzhuan**（Water Margin）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 12 个
- **shuijingzhu**（Commentary on the Water Classic）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 4 个
- **shuoyue-quanzhuan**（The Complete Story of Yue Fei）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 21 个
- **suitang-yanyi**（Romance of the Sui and Tang Dynasties）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 4 个
- **taohuashan**（The Peach Blossom Fan）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 7 个
- **teahorse**（Tea-Horse Ancient Road）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 4 个
- **wuchuanlu**（Record of a Boat Trip to Wu）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 6 个
- **wukong**（Black Myth: Wukong）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 7 个
- **wulin-jiushi**（Past Events of Wulin）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 4 个
- **xianjian**（The Legend of Sword and Fairy Series）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 65 个
- **xixiangji**（The Story of the Western Wing）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 8 个
- **xiyouji**（Journey to the West）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 4 个
- **xuxiake-journey**（The Travel Diaries of Xu Xiake）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 4 个
- **yanyun-shiliusheng**（Where Winds Meet）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 18 个
- **yongjie-wujian**（Naraka: Bladepoint）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 60 个
- **yuanshen**（Genshin Impact）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 25 个
- **zhanguoce**（Strategies of the Warring States）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 4 个
- **zhaoshi-guer**（The Orphan of Zhao）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 4 个
- **zhidao**（Qin Zhidao Site）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 4 个
- **zizhi-tongjian**（Comprehensive Mirror for Aid in Government）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 4 个
- **zuozhuan**（Zuo's Commentary on the Spring and Autumn Annals）[fail] FAIL: 缺分段「Introduction」；缺分段「Route」；英文 0 词 < 100；英文正文含中文字符 4 个

