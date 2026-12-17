# 内容质量审计报告（content-audit）

> 生成时间：2026-12-17T02:19:29.137Z
> 工具：`scripts/verify-content.mjs`（CONTENT-STANDARD v1.0）
> 模式：CI 门禁 --gate

## 1. 总览

| 分站 | 条目 | pass | warn | fail | published | migrated | draft | 其他状态 |
|---|---|---|---|---|---|---|---|---|
| relics | 195 | 195 | 0 | 0 | 195 | 0 | 0 | — |
| nature | 100 | 100 | 0 | 0 | 100 | 0 | 0 | — |
| craft | 300 | 300 | 0 | 0 | 300 | 0 | 0 | — |
| buildings | 5469 | 5469 | 0 | 0 | 5469 | 0 | 0 | — |
| trails | 43 | 0 | 0 | 43 | 0 | 0 | 0 | n/a:43 |

## 2. 各维度命中（fail 命中次数 / warn 命中次数）

| 分站 | 结构 | 反模板 | 具体性 | 事实一致 | 双语 | 坐标 | 图片 |
|---|---|---|---|---|---|---|---|
| relics | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| nature | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| craft | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| buildings | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| trails | 129 / 0 | 2 / 0 | 0 / 0 | 0 / 0 | 43 / 0 | 0 / 0 | 0 / 0 |

## 3. 失败原因统计（命中次数）

| 代码 | 含义 | relics | nature | craft | buildings | trails | 合计 |
|---|---|---|---|---|---|---|---|
| missing_section | 缺分段 | — | — | — | — | 86 | 86 |
| en_too_short | 英文词数不足 | — | — | — | — | 43 | 43 |
| en_has_cjk | 英文正文含中文 | — | — | — | — | 43 | 43 |
| banned_phrase | 命中禁用套话 | — | — | — | — | 2 | 2 |

## 4. 已发布（published）门禁状态

- published 条目：**6064** 条；其中 pass **6064** / warn 0 / fail 0
- ✅ 门禁通过

## 5. 未启用 / 部分启用的维度

- **坐标省界盒 / 正文地名一致性**：阶段 4 坐标复验接入（当前坐标维度为范围 / 覆盖 / 重复聚集）。

## 6. 明细（每站最多列出 60 条非 pass，完整数据见 content-audit.json）

### relics（非 pass 0 条）


### nature（非 pass 0 条）


### craft（非 pass 0 条）


### buildings（非 pass 0 条）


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

