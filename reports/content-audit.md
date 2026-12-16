# 内容质量审计报告（content-audit）

> 生成时间：2026-12-16T09:22:17.989Z
> 工具：`scripts/verify-content.mjs`（CONTENT-STANDARD v1.0）
> 模式：全量基线审计（仅 craft）

## 1. 总览

| 分站 | 条目 | pass | warn | fail | published | migrated | draft | 其他状态 |
|---|---|---|---|---|---|---|---|---|
| craft | 100 | 92 | 8 | 0 | 100 | 0 | 0 | — |

## 2. 各维度命中（fail 命中次数 / warn 命中次数）

| 分站 | 结构 | 反模板 | 具体性 | 事实一致 | 双语 | 坐标 | 图片 |
|---|---|---|---|---|---|---|---|
| craft | 0 / 0 | 0 / 13 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |

## 3. 失败原因统计（命中次数）

| 代码 | 含义 | craft | 合计 |
|---|---|---|---|

## 4. 已发布（published）门禁状态

- published 条目：**100** 条；其中 pass **92** / warn 8 / fail 0
- ⚠️ 若开启 --gate 将阻断构建：以下 published 条目未达 pass：

  - craft/henan-quju（warn）
  - craft/huai-opera（warn）
  - craft/jin-opera（warn）
  - craft/lu-opera（warn）
  - craft/north-road-bangzi（warn）
  - craft/pu-opera（warn）
  - craft/shangdang-bangzi（warn）
  - craft/xi-opera（warn）

## 5. 未启用 / 部分启用的维度

- **坐标省界盒 / 正文地名一致性**：阶段 4 坐标复验接入（当前坐标维度为范围 / 覆盖 / 重复聚集）。

## 6. 明细（每站最多列出 60 条非 pass，完整数据见 content-audit.json）

### craft（非 pass 8 条）

- **henan-quju**（河南曲剧）[warn]  | WARN: 中文跨条目 8 字重合率 10.3%（≥ 10% 提醒）；英文跨条目 5 词重合率 15.0%（≥ 10% 提醒）
- **huai-opera**（淮剧）[warn]  | WARN: 中文跨条目 8 字重合率 11.5%（≥ 10% 提醒）；英文跨条目 5 词重合率 14.5%（≥ 10% 提醒）
- **jin-opera**（晋剧）[warn]  | WARN: 英文跨条目 5 词重合率 14.3%（≥ 10% 提醒）
- **lu-opera**（吕剧）[warn]  | WARN: 中文跨条目 8 字重合率 10.2%（≥ 10% 提醒）；英文跨条目 5 词重合率 12.2%（≥ 10% 提醒）
- **north-road-bangzi**（北路梆子）[warn]  | WARN: 中文跨条目 8 字重合率 10.4%（≥ 10% 提醒）；英文跨条目 5 词重合率 16.8%（≥ 10% 提醒）
- **pu-opera**（蒲剧）[warn]  | WARN: 英文跨条目 5 词重合率 12.2%（≥ 10% 提醒）
- **shangdang-bangzi**（上党梆子）[warn]  | WARN: 中文跨条目 8 字重合率 10.4%（≥ 10% 提醒）；英文跨条目 5 词重合率 16.5%（≥ 10% 提醒）
- **xi-opera**（锡剧）[warn]  | WARN: 英文跨条目 5 词重合率 12.8%（≥ 10% 提醒）

