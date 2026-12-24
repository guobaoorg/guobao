# Lighthouse 复测报告（2026-12-24 · M4）

工具：Lighthouse 13.8.0（本地 `node .deploy/ui/run-lighthouse.mjs`），Headless Chrome，`dist/` 静态构建产物（本地 gzip 静态服务，14,351 页；等价生产静态托管）。
移动端为 Lighthouse 默认移动模拟（Slow 4G + 4× CPU 降速）；桌面端 `--preset=desktop`。

## 对比基线（2026-12-16 移动端）

| 页面 | 2026-12-16 基线（P/A） | 2026-12-24 移动端（P/A/BP/SEO） | 目标 |
|---|---|---|---|
| `/` | 96 / 96 | 100 / 100 / 100 / 100 | P≥90 A≥98 BP/SEO 100 |
| `/en/` | 93 / 96 | 100 / 100 / 100 / 100 | P≥90 A≥98 BP/SEO 100 |
| `/building/` | 100 / 95 | 100 / 100 / 100 / 100 | P≥90 A≥98 BP/SEO 100 |
| `/relics/bianzhong-chime-bells-of-marquis-yi-of-zeng/` | 96 / 96 | 100 / 100 / 100 / 100 | P≥90 A≥98 BP/SEO 100 |
| `/search/` | 95 / 95 | 100 / 100 / 100 / 100 | P≥80 A≥95 |
| `/map/` | 57 / 92 | 100 / 100 / 96 / 100 | P≥80 A≥95 BP/SEO 100* |
| `/gallery/` | — | 100 / 100 / 100 / 100 | P≥90 A≥98 BP/SEO 100 |
| `/image-ledger/` | — | 100 / 100 / 100 / 100 | P≥90 A≥98 BP/SEO 100 |

## 移动端明细

| 页面 | URL | Performance | Accessibility | Best Practices | SEO | LCP | TBT | CLS |
|---|---|---|---:|---:|---:|---:|---|---|---|
| home-zh | `/` | 100 | 100 | 100 | 100 | 1.3 s | 0 ms | 0 |
| home-en | `/en/` | 100 | 100 | 100 | 100 | 1.2 s | 0 ms | 0 |
| building-list | `/building/` | 100 | 100 | 100 | 100 | 0.8 s | 0 ms | 0 |
| relic-detail | `/relics/bianzhong-chime-bells-of-marquis-yi-of-zeng/` | 100 | 100 | 100 | 100 | 1.4 s | 50 ms | 0 |
| search | `/search/` | 100 | 100 | 100 | 100 | 1.2 s | 0 ms | 0.004 |
| map | `/map/` | 100 | 100 | 96 | 100 | 1.7 s | 10 ms | 0 |
| gallery | `/gallery/` | 100 | 100 | 100 | 100 | 1.9 s | 0 ms | 0 |
| image-ledger | `/image-ledger/` | 100 | 100 | 100 | 100 | 0.9 s | 50 ms | 0 |

## 桌面端明细

| 页面 | URL | Performance | Accessibility | Best Practices | SEO | LCP | TBT | CLS |
|---|---|---|---:|---:|---:|---:|---|---|---|
| home-zh | `/` | 100 | 100 | 100 | 100 | 0.2 s | 0 ms | 0 |
| home-en | `/en/` | 100 | 100 | 100 | 100 | 0.2 s | 0 ms | 0 |
| building-list | `/building/` | 100 | 100 | 100 | 100 | 0.2 s | 0 ms | 0 |
| relic-detail | `/relics/bianzhong-chime-bells-of-marquis-yi-of-zeng/` | 100 | 100 | 100 | 100 | 0.4 s | 0 ms | 0 |
| search | `/search/` | 100 | 100 | 100 | 100 | 0.3 s | 0 ms | 0.002 |
| map | `/map/` | 100 | 100 | 100 | 100 | 0.4 s | 0 ms | 0.017 |
| gallery | `/gallery/` | 98 | 100 | 100 | 100 | 1.1 s | 0 ms | 0 |
| image-ledger | `/image-ledger/` | 99 | 100 | 100 | 100 | 0.8 s | 0 ms | 0 |

> 说明：
> - 上表 2026-12-16 为历史参考；2026-12-24 在 `907f5226` 上重采的 M0 移动端基线为：首页 P70（TBT 1,700ms）、列表 P100、文物详情 P100、搜索 P95、地图 P57（LCP 5.6s / TBT 1,070ms / A96）；详见 `reports/ui-baseline-2026-12-24.md`。
> - `*` `/map/` 移动端 Best Practices 96 的唯一未通过审计是 `image-size-responsive`：失败项全部来自第三方 Esri 底图瓦片（`server.arcgisonline.com` 的 `World_Imagery` / `World_Boundaries_and_Places`，256×256 瓦片在 DPR 下被要求 384×384），非本站可控资产；同页桌面端 BP 100。其余 15 次运行 BP/SEO 均为 100。
> - 预算硬指标复核：移动端 LCP 最大 1.9s（`/gallery/`），`/map/` 1.7s（≤3.0s）；桌面端 LCP 最大 1.1s；全部运行 CLS ≤ 0.017（≤0.05）；A11y 全部 100。

> 机器可读原始报告：`reports/lighthouse-2026-12-24-*.json`（本地生成，不入 Git）。
