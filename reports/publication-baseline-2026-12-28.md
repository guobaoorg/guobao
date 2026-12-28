# 国宝地图 · 非国保内容出版级基线报告（2026-12-28）

- 计划依据：`NONBUILDING-PUBLICATION-PLAN.md` v1.0
- 基线审计：`reports/nonbuilding-audit-2026-12-28.md` / `.json`
- 正式标准：`CONTENT-STANDARD.md` v1.2
- 范围：全站除 5,469 条全国重点文物保护单位（buildings）以外的全部内容（relics、nature、craft、trails、策展专题、图片台账、三端呈现）

## 一、基线规模与缺口

| 模块 | 规模 | 基线可用 | 基线阻断问题 |
|---|---:|---:|---|
| relics 文物 | 415 条（国内 195 + 海外 220），中英双语 | 305 | 110 条克利夫兰 `cma-*` 中英文均为模板填充与录号灌水；33 篇英文、3 篇中文跨段重复；中英文各 9/12 篇来源不足 3 条 |
| nature 自然 | 100 条，中英双语 | 100（基础通过） | 需按新标准全量复核事实、来源与编辑质量 |
| craft 非遗 | 300 条，中英双语 | 120 | 180 条中英文均为机械模板；`caicha-opera` 含 `undefined`；`longquan-celadon` 有重复句；`zhoushan-luogu` 缺图 |
| trails 路线 | 49 组，中英双语 | 49（结构通过） | 6 条新增路线偏短；49 条来源仅 2 条；`xixiangji` 英文有重复句 |
| 策展专题 | 6 个专题 / 57 个条目引用 / 8 个路线引用 | — | 13 个坏引用（`overseas-museums` 4、`five-kilns` 2、`tea-culture` 7）；部分图片 alt 混入韩文 |
| 图片台账 | 780 张合规图 | 780（0 fail / 0 warn） | 36 条 `pending-review` 缺图（relics 35、craft 1）未闭环 |

## 二、坏内容隔离清单

- 隔离文件：`.deploy/quarantine-290.json`
  - `cmaIds`：110 条（`cma-*` 模板/灌水文物，中英同坏）
  - `craftIds`：180 条（机械造句模板非遗，中英同坏）
  - `removedRefs`：已移除的 13 个策展坏引用
- 隔离处理：坏条目先退出 published 列表、搜索、策展与站点地图，保留原文件与备份；修复并通过门禁后逐批放回。
- 数量核对：110 + 180 = 290 条；其中 `cma-*` 160 条中另 50 条为已达标重写稿，不在隔离清单内。

## 三、新版出版级门禁口径

`npm run verify:all` 现串联以下强制检查，任一失败即阻断：

1. `scripts/verify-content.mjs --gate`：字数、单段长度、硬事实、来源≥3、模板相似度、开头复用、条目名复述率、整句复读、禁用套话、来源质量。
2. `scripts/audit-content-deep.mjs --gate`：relic 填充句（中英）、craft 模板句（中英）、程序占位符（`undefined`/`NaN`/原始省 id/录号残留）、策展坏引用、active 缺图、来源不足、篇幅未达、同篇整句复读、frontmatter 空行、路线中英混排。
3. `scripts/verify-trails.mjs`、`verify-images.mjs`、`verify-routes.mjs`、`verify-seo.mjs`、`verify-a11y.mjs`、`verify-ui-budget.mjs`：路线、图片、内链、SEO、无障碍与三端体积预算。

阈值摘要：

- relics 中文 ≥800 字、英文 ≥250 词、每段 ≥150 字、硬事实 ≥5、来源 ≥3；
- craft 中文 ≥1,000 字、英文 ≥300 词、每段 ≥180 字、硬事实 ≥6、来源 ≥3；
- trails 中文 ≥2,500 字、英文 ≥1,000 词、来源 ≥3；
- 同篇整句复读 = 0；同站模板句比例 warn/fail 阈值按 `verify-content` 执行，warn 不放行；正文禁止录号、程序残留与原始省 id。

## 四、收口路径与放回规则

1. M0：立标准、升级门禁、隔离 290 条坏内容、清除 13 个策展坏引用。
2. M1：按克利夫兰馆藏原始字段与事实底稿重写 110 条 `cma-*` 中英文；中英文均以馆藏 description、technique、measurements、provenance、exhibitions、inscriptions 为事实依据，禁模板、禁录号灌水、禁编造。
3. M2：重写 180 条模板 craft 中英文，并终审其余 120 条 craft；所有条目补足来源与事实。
4. M3：补齐 nature 100 条与 trails 49 组的事实、来源与篇幅终审；6 条偏短路线扩写至门槛。
5. M4：修复策展引用与图片台账，36 条缺图逐条补合规图或完成无图终审并记录。
6. M5：三端（375px / 768px / 1440px）中英文内容页实测与截图归档；`verify:all`、`astro check`、`build` 全通过后，才放回全部条目并交付最终验收报告。

## 五、基线结论

2026-12-28 基线审查不通过：290 条坏内容、13 个策展坏引用、36 条未闭环缺图，不能启动 5,469 条国保建筑重做。后续所有修复与放回均以本基线为对照，并以 `reports/publication-audit-2026-12-28.json` 与 `reports/PUBLICATION-ACCEPTANCE-2026-12-28.md` 的最终结果为准。