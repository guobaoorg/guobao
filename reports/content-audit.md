# 内容质量审计报告（content-audit）

> 生成时间：2026-12-16T05:43:27.547Z
> 工具：`scripts/verify-content.mjs`（CONTENT-STANDARD v1.0）
> 模式：全量基线审计（仅 relics）

## 1. 总览

| 分站 | 条目 | pass | warn | fail | published | migrated | draft | 其他状态 |
|---|---|---|---|---|---|---|---|---|
| relics | 147 | 146 | 0 | 1 | 146 | 0 | 1 | — |

## 2. 各维度命中（fail 命中次数 / warn 命中次数）

| 分站 | 结构 | 反模板 | 具体性 | 事实一致 | 双语 | 坐标 | 图片 |
|---|---|---|---|---|---|---|---|
| relics | 2 / 0 | 14 / 0 | 5 / 0 | 0 / 0 | 1 / 0 | 0 / 0 | 0 / 0 |

## 3. 失败原因统计（命中次数）

| 代码 | 含义 | relics | 合计 |
|---|---|---|---|
| banned_phrase | 命中禁用套话 | 13 | 13 |
| section_too_short | 分段字数不足 | 4 | 4 |
| zh_too_short | 中文全文字数不足 | 1 | 1 |
| facts_low | 硬事实数量不足 | 1 | 1 |
| source_generic | 来源不具体（占位词） | 1 | 1 |
| en_too_short | 英文词数不足 | 1 | 1 |
| en_has_cjk | 英文正文含中文 | 1 | 1 |

## 4. 已发布（published）门禁状态

- published 条目：**146** 条；其中 pass **146** / warn 0 / fail 0
- ✅ published 条目全部为 pass

## 5. 未启用 / 部分启用的维度

- **图片合规**：`data/image-manifest.json` 不存在（阶段 3 启用）。
- **坐标省界盒 / 正文地名一致性**：阶段 4 坐标复验接入（当前坐标维度为范围 / 覆盖 / 重复聚集）。

## 6. 明细（每站最多列出 60 条非 pass，完整数据见 content-audit.json）

### relics（非 pass 1 条）

- **mawangdui-silk-book-zhouyi**（马王堆汉墓帛书周易）[fail] FAIL: 中文全文 327 字 < 800；分段「简介」81 字 < 150；分段「历史」71 字 < 150；分段「本体」59 字 < 150；分段「价值」116 字 < 150；硬事实 3 个 < 5

