# Lighthouse 移动端基线（2026-12-16）

工具：Lighthouse 13.8.0（`npx --yes lighthouse@13.8.0`），Chrome Headless 158，移动端默认模拟，本地 `npm run preview`（`dist/` 静态站点）。  
命令模板见 `DEPLOYMENT.md`「性能基线」。目标：首页/列表/详情 Performance ≥ 85、Accessibility ≥ 95、Best Practices ≥ 95、SEO = 100；`/map/`、`/search/` 重交互页单独记录基线。

| 页面 | URL | Performance | Accessibility | Best Practices | SEO | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|---|
| 中文首页 | `/` | 96 | 96 | 100 | 100 | 1.8 s | 160 ms | 0 |
| 英文首页 | `/en/` | 93 | 96 | 100 | 100 | 1.8 s | 270 ms | 0 |
| 国保列表 | `/building/` | 100 | 95 | 100 | 100 | 0.8 s | 70 ms | 0 |
| 搜索页（重交互） | `/search/` | 95 | 95 | 100 | 100 | 0.8 s | 260 ms | 0 |
| 文物详情（示例） | `/relics/bianzhong-chime-bells-of-marquis-yi-of-zeng/` | 96 | 96 | 100 | 100 | 1.3 s | 230 ms | 0 |
| 地图页（重交互，已知基线缺口） | `/map/` | 57 | 92 | 96 | 100 | 3.5 s | 1,380 ms | 0.046 |

## 说明与后续

- 首页地图改为滚动接近视口后动态加载（`IntersectionObserver` + 等待 `load` 后空闲启动），并为地图容器预留固定高度（`55vh`，320–560px），首页 CLS 从 0.167 降到 0；首页本地构建 Performance 从 74 提升到 96（中文）/93（英文）。
- `/map/` 的 Performance 57 与 Accessibility 92 为已知重交互页基线缺口：Leaflet 首屏加载全部点位并解密完整坐标集，TBT 较高；无障碍扣分来自簇标记触控尺寸（target-size，权重 7）与暗色主题下主题标签/底栏文字对比度。后续优化方向：地图页按视口/缩放级别增量加载簇点、延迟解密坐标、加大 Leaflet 缩放控件与簇标记触控热区、暗色模式提升次级文字对比度。当前先按基线记录，避免回退。
- 详细机器可读报告在本地 `reports/lighthouse-*.json`（体积较大，不纳入 Git；需要时按命令重跑）。
