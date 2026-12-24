# M0 基线冻结报告（2026-12-24）

本报告在 `SITE-OPTIMIZATION-PLAN.md` 实施前冻结，基于当时 `main` 代码基线 **`907f5226`**（未夹带任何后续改动），与计划 §1.1 的盘点数据逐项对齐。

## 1. 采集方式与环境

| 项 | 值 |
|---|---|
| 代码基线 | `907f5226`（`git worktree add --detach .deploy/ui-baseline-wt 907f5226`） |
| 构建 | `.deploy/ui-baseline-wt` 内 `npm run build`：**14,347 页**，退出码 0 |
| 预览 | 构建产物 `dist/` 经本地 gzip 静态服务托管（`127.0.0.1:4330`），等价 `astro preview` |
| Lighthouse | 13.8.0，Headless Chrome；移动端为默认 Slow 4G + 4× CPU 模拟，桌面端 `--preset=desktop` |
| 截图 | Puppeteer（Chrome headless），light 模式，`deviceScaleFactor=1`，输出 PNG |
| 采集脚本 | `.deploy/ui/capture-baseline.mjs`、`.deploy/ui/run-lighthouse-baseline.mjs`（均本地运行，不入库） |
| 原始数据 | `.deploy/ui/lighthouse-baseline-results.json`、`reports/lighthouse-baseline-2026-12-24-*.json`（本地，被 `.gitignore` 忽略） |

## 2. 与计划 §1.1 对齐的盘点实测

| 维度 | 计划 §1.1 记载 | 本次 907f5226 实测 | 对齐 |
|---|---|---|---|
| 页面 / 内容 | 14,347 页；published 6,284；trails 49；双语 Markdown 12,666 | 构建 **14,347 页**；content gate 统计 published：古籍/文物 415、自然 100、技艺 300 等与计划一致 | ✅ |
| 中文首页 HTML | ~1,501KB（内联全量 `homeMapData`） | `dist/index.html` = 1,536,829 B（**1,501KB**） | ✅ |
| 英文首页 HTML | ~1,727KB | `dist/en/index.html` = 1,768,829 B（**1,727KB**） | ✅ |
| 图片台账 HTML | 中/英 ~1,771KB / 1,768KB | `dist/image-ledger/index.html` = 1,813,770 B（**1,771KB**） | ✅ |
| 画廊 HTML | 中 465KB / 英 430KB | `dist/gallery/index.html` = 476,060 B（**465KB**） | ✅ |
| 搜索索引 | `public/search-index.json` 8.95MB（gzip ≈896KB） | 8.54MiB（**8.95MB** 十进制），客户端整包 fetch | ✅ |
| 首页地球 JS | `globe.*.js` 1,067KB（另有 worker 512KB、globe CSS 70KB） | `globe.DaqYmSaK.js` = **1,067KB** | ✅ |

## 3. Lighthouse 基线（907f5226）

### 3.1 移动端（Slow 4G + 4× CPU）

| 页面 | URL | Performance | Accessibility | Best Practices | SEO | FCP | LCP | TBT | CLS |
|---|---|---:|---:|---:|---:|---|---|---|---|
| 首页 | `/` | **70** | 100 | 100 | 100 | 2.0s | 2.0s | **1,700ms** | 0 |
| 列表（古建） | `/building/` | 100 | 100 | 100 | 100 | 0.8s | 0.8s | 50ms | 0 |
| 文物详情 | `/relics/bianzhong-chime-bells-of-marquis-yi-of-zeng/` | 100 | 100 | 100 | 100 | 0.9s | 1.3s | 0ms | 0 |
| 搜索 | `/search/` | 95 | 100 | 100 | 100 | 0.8s | 0.8s | 260ms | 0 |
| 地图 | `/map/` | **57** | **96** | **96** | 100 | 0.8s | **5.6s** | **1,070ms** | 0.014 |

### 3.2 桌面端（`--preset=desktop`）

| 页面 | URL | Performance | Accessibility | Best Practices | SEO | FCP | LCP | TBT | CLS |
|---|---|---:|---:|---:|---:|---|---|---|---|
| 首页 | `/` | **79** | 100 | 100 | 100 | 0.4s | 0.4s | **460ms** | 0 |
| 列表（古建） | `/building/` | 100 | 100 | 100 | 100 | 0.2s | 0.2s | 0ms | 0 |
| 文物详情 | `/relics/bianzhong-chime-bells-of-marquis-yi-of-zeng/` | 100 | 100 | 100 | 100 | 0.2s | 0.3s | 0ms | 0 |
| 搜索 | `/search/` | 97 | 100 | 100 | 100 | 0.3s | 1.3s | 0ms | 0 |
| 地图 | `/map/` | **65** | 100 | 100 | 100 | 0.2s | 1.8s | **730ms** | **0.068** |

### 3.3 与计划 §1.1 的对照结论

- **首页**：§1.1 的 12-16 移动端数据（96/93）采自旧 Three.js 地球版本；12-18 切换 MapLibre 后真实基线为移动 **P70 / TBT 1,700ms**、桌面 **P79 / TBT 460ms**（首屏即初始化 1MB `globe.*.js` 并在主线程跑 MapLibre），且首页 HTML 达 1.5MB/1.7MB。这正是 WP-03 要解决的 P0 问题，数据与诊断方向一致。
- **地图页**：移动 **P57 / LCP 5.6s / TBT 1,070ms / A96 / BP96**，与 §1.1 的「地图页 57（TBT 1,380ms，A11y 92）」同档（差异来自 Lighthouse/axe 版本与采集时刻）；桌面同样 P65、CLS 0.068，说明长任务与布局抖动在三端均存在。
- **列表 / 详情 / 搜索**：移动与桌面均 95–100 分，作为回归下限（改造后不得低于该水平，且 A11y 需由 95–96 提升到 ≥98）。
- **新增监测面**：`/gallery/` 与 `/image-ledger/` 未进入旧基线，但二者基线 HTML 为 465KB / 1,771KB，M4 复测一并纳入（8 页 × 移动/桌面 = 16 次）。

## 4. 三端视口截图清单（`.deploy/ui-baseline/`）

共 **25 张 PNG**（约 10.3MB），5 类模板 × 5 视口，light 模式，文件命名为 `<模板>-<宽>x<高>.png`：

- 模板：`home`（`/`）、`building-list`（`/building/`）、`relic-detail`（`/relics/bianzhong-chime-bells-of-marquis-yi-of-zeng/`）、`search`（`/search/`）、`map`（`/map/`）
- 视口：`375x667`（手机小屏）、`390x844`（手机主流）、`768x1024`（平板竖屏）、`1024x1366`（平板横屏/大平板）、`1440x900`（桌面）

截图反映的基线问题（用于 M1–M3 回归对照）：
- 顶栏按钮 28×32px、地球控件 33–36px（触控热区不足 44px）；手机底栏 7 项且标签 10px；
- 首页 375×667 下地球占满首屏、年代面板贴底并被底部标签条挤压；地图页 390×844 筛选条横向溢出（图例/年代条需横滑）；
- 列表、详情页在 768/1024 下沿用单一 768px 断点，缺少平板双栏与桌面宽屏留白层级。

## 5. 冻结结论

- 基线代码 `907f5226` 与 14,347 页产物未作任何修改；本报告数据全部来自该提交的独立 worktree 构建。
- M1–M4 的验收一律以本报告为对照：首屏/列表/详情/聚合 Perf ≥90（中英首页同）、`/map/` `/search/` Perf ≥80、A11y 全页 ≥98 且地图 ≥95、BP/SEO 100（地图移动端第三方瓦片审计例外另行说明）、LCP 首页/列表 ≤2.5/2.0s 且重交互 ≤3.0s、CLS ≤0.05。