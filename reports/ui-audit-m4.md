# M4 UI 冒烟 + axe 无障碍审计报告

- 生成时间：2026-12-24T13:45:50.588Z
- 扫描：52 次 axe（13 类模板 × 中/英 × 亮/暗），21 张三端截图，6 条关键流程
- axe serious/critical 违规：**0**；moderate/minor 违规：**0**

## 关键流程冒烟

| 流程 | 结果 | 细节 |
|---|---|---|
| 首页：主题切换 + 地球画布 | ✅ | theme dark->light, canvas=true |
| 搜索：输入关键词 → 结果 → 方向键 → Enter | ✅ | results=30, activeAfterArrow=true, navigated=/building/beijing/beijing-the-palace-museum |
| 地图：渲染 + 主题切换 | ✅ | leafletPane=true, markers=13, themeBtns=0 |
| 详情页：灯箱 / 字号 / 目录 | ✅ | lightbox[no-image], fontVar=1.1875rem, tocLinks=4, tocCurrent=0 |
| 列表页（山西）：筛选 + 计数 | ✅ | initialRows=40, afterFilter="显示 40 / 168 处（共 535 处）", visible=40 |
| PWA：注册 SW + 离线页 | ✅ | sw=pending, offlineH1="当前离线 · You're offline" |

## axe 扫描汇总（按模板）

| 模板 | 页面 | 亮/暗 | serious+critical | 其他 | 规则 |
|---|---|---|---:|---:|---|
| home | zh / | 亮 | 0 | 0 | — |
| home | zh / | 暗 | 0 | 0 | — |
| home | en /en/ | 亮 | 0 | 0 | — |
| home | en /en/ | 暗 | 0 | 0 | — |
| building-list | zh /building/ | 亮 | 0 | 0 | — |
| building-list | zh /building/ | 暗 | 0 | 0 | — |
| building-list | en /en/building/ | 亮 | 0 | 0 | — |
| building-list | en /en/building/ | 暗 | 0 | 0 | — |
| province | zh /province/shanxi/ | 亮 | 0 | 0 | — |
| province | zh /province/shanxi/ | 暗 | 0 | 0 | — |
| province | en /en/province/shanxi/ | 亮 | 0 | 0 | — |
| province | en /en/province/shanxi/ | 暗 | 0 | 0 | — |
| building-detail | zh /building/shanxi/shanxi-ancestor-monk-s-pagoda/ | 亮 | 0 | 0 | — |
| building-detail | zh /building/shanxi/shanxi-ancestor-monk-s-pagoda/ | 暗 | 0 | 0 | — |
| building-detail | en /en/building/shanxi/shanxi-ancestor-monk-s-pagoda/ | 亮 | 0 | 0 | — |
| building-detail | en /en/building/shanxi/shanxi-ancestor-monk-s-pagoda/ | 暗 | 0 | 0 | — |
| relic-detail | zh /relics/blue-and-white-underglaze-red-porcelain-granary/ | 亮 | 0 | 0 | — |
| relic-detail | zh /relics/blue-and-white-underglaze-red-porcelain-granary/ | 暗 | 0 | 0 | — |
| relic-detail | en /en/relics/blue-and-white-underglaze-red-porcelain-granary/ | 亮 | 0 | 0 | — |
| relic-detail | en /en/relics/blue-and-white-underglaze-red-porcelain-granary/ | 暗 | 0 | 0 | — |
| trail-detail | zh /trail/beijing-axis/ | 亮 | 0 | 0 | — |
| trail-detail | zh /trail/beijing-axis/ | 暗 | 0 | 0 | — |
| trail-detail | en /en/trail/beijing-axis/ | 亮 | 0 | 0 | — |
| trail-detail | en /en/trail/beijing-axis/ | 暗 | 0 | 0 | — |
| search | zh /search/ | 亮 | 0 | 0 | — |
| search | zh /search/ | 暗 | 0 | 0 | — |
| search | en /en/search/ | 亮 | 0 | 0 | — |
| search | en /en/search/ | 暗 | 0 | 0 | — |
| map | zh /map/ | 亮 | 0 | 0 | — |
| map | zh /map/ | 暗 | 0 | 0 | — |
| map | en /en/map/ | 亮 | 0 | 0 | — |
| map | en /en/map/ | 暗 | 0 | 0 | — |
| gallery | zh /gallery/ | 亮 | 0 | 0 | — |
| gallery | zh /gallery/ | 暗 | 0 | 0 | — |
| gallery | en /en/gallery/ | 亮 | 0 | 0 | — |
| gallery | en /en/gallery/ | 暗 | 0 | 0 | — |
| image-ledger | zh /image-ledger/ | 亮 | 0 | 0 | — |
| image-ledger | zh /image-ledger/ | 暗 | 0 | 0 | — |
| image-ledger | en /en/image-ledger/ | 亮 | 0 | 0 | — |
| image-ledger | en /en/image-ledger/ | 暗 | 0 | 0 | — |
| explore | zh /explore/ | 亮 | 0 | 0 | — |
| explore | zh /explore/ | 暗 | 0 | 0 | — |
| explore | en /en/explore/ | 亮 | 0 | 0 | — |
| explore | en /en/explore/ | 暗 | 0 | 0 | — |
| curation | zh /curation/ | 亮 | 0 | 0 | — |
| curation | zh /curation/ | 暗 | 0 | 0 | — |
| curation | en /en/curation/ | 亮 | 0 | 0 | — |
| curation | en /en/curation/ | 暗 | 0 | 0 | — |
| eras | zh /eras/ | 亮 | 0 | 0 | — |
| eras | zh /eras/ | 暗 | 0 | 0 | — |
| eras | en /en/eras/ | 亮 | 0 | 0 | — |
| eras | en /en/eras/ | 暗 | 0 | 0 | — |

## 截图

- `.deploy/ui-shots/M4/home-mobile.png`
- `.deploy/ui-shots/M4/building-list-mobile.png`
- `.deploy/ui-shots/M4/relic-detail-mobile.png`
- `.deploy/ui-shots/M4/search-mobile.png`
- `.deploy/ui-shots/M4/map-mobile.png`
- `.deploy/ui-shots/M4/explore-mobile.png`
- `.deploy/ui-shots/M4/home-dark-mobile.png`
- `.deploy/ui-shots/M4/home-tablet.png`
- `.deploy/ui-shots/M4/building-list-tablet.png`
- `.deploy/ui-shots/M4/relic-detail-tablet.png`
- `.deploy/ui-shots/M4/search-tablet.png`
- `.deploy/ui-shots/M4/map-tablet.png`
- `.deploy/ui-shots/M4/explore-tablet.png`
- `.deploy/ui-shots/M4/home-dark-tablet.png`
- `.deploy/ui-shots/M4/home-desktop.png`
- `.deploy/ui-shots/M4/building-list-desktop.png`
- `.deploy/ui-shots/M4/relic-detail-desktop.png`
- `.deploy/ui-shots/M4/search-desktop.png`
- `.deploy/ui-shots/M4/map-desktop.png`
- `.deploy/ui-shots/M4/explore-desktop.png`
- `.deploy/ui-shots/M4/home-dark-desktop.png`

## 控制台错误（前 30 条）

- 无
