# UI 体积预算报告（verify:ui-budget）

生成时间：2026-12-28T03:51:15.025Z

## HTML 首包体积

| 页面 | 文件 | 原始大小 | gzip | 预算 | 结果 |
|---|---|---:|---:|---:|:---:|
| 首页（中文） | `index.html` | 29.3 KB | 6.2 KB | ≤ 250 KB | ✅ |
| 首页（英文） | `en/index.html` | 29.2 KB | 5.9 KB | ≤ 250 KB | ✅ |
| 图片台账（中文） | `image-ledger/index.html` | 94.2 KB | 15.8 KB | ≤ 150 KB | ✅ |
| 图片台账（英文） | `en/image-ledger/index.html` | 93.5 KB | 14.3 KB | ≤ 150 KB | ✅ |
| 图片画廊（中文） | `gallery/index.html` | 34.0 KB | 7.8 KB | ≤ 150 KB | ✅ |
| 图片画廊（英文） | `en/gallery/index.html` | 32.3 KB | 6.7 KB | ≤ 150 KB | ✅ |
| 探索页（中文） | `explore/index.html` | 25.7 KB | 6.2 KB | ≤ 150 KB | ✅ |
| 探索页（英文） | `en/explore/index.html` | 25.3 KB | 5.4 KB | ≤ 150 KB | ✅ |
| 省份列表（山西） | `province/shanxi/index.html` | 103.5 KB | 18.6 KB | ≤ 150 KB | ✅ |
| 搜索页（中文） | `search/index.html` | 16.9 KB | 4.0 KB | ≤ 150 KB | ✅ |
| 代表详情页（文物） | `relics/a-thousand-li-of-rivers-and-mountains/index.html` | 34.4 KB | 10.2 KB | ≤ 150 KB | ✅ |
| 代表详情页（建筑） | `building/anhui/anhui-ancient-city-han-tomb/index.html` | 29.8 KB | 7.6 KB | ≤ 150 KB | ✅ |
| 代表详情页（路线） | `trail/beijing-axis/index.html` | 36.8 KB | 11.8 KB | ≤ 150 KB | ✅ |
| 首页是否引用 Leaflet CSS | `index.html` | 未引用 | — | 未引用 | ✅ |
| 地图页是否加载 Leaflet 样式 | `map/index.html` 引用的 CSS | 已包含 Leaflet 样式 | — | 已包含 | ✅ |

## JS / CSS 资产（dist/_astro）

- JS 文件数：12，合计 gzip 386.6 KB
- CSS 文件数：4，合计 gzip 30.1 KB

| 类型 | 文件 | 原始大小 | gzip |
|---|---|---:|---:|
| JS | `globe.YxZeKLMB.js` | 1067.3 KB | 298.8 KB |
| JS | `map.fzhdyIA6.js` | 195.0 KB | 56.3 KB |
| JS | `search.worker-DYhyPIQa.js` | 28.0 KB | 10.2 KB |
| JS | `fuse.BgFfDh5q.js` | 26.3 KB | 9.5 KB |
| JS | `search.CLqo2_Fd.js` | 12.9 KB | 5.1 KB |
| JS | `config.BoCM2l8o.js` | 8.4 KB | 3.5 KB |
| JS | `HomePage.astro_astro_type_script_index_0_lang.DobIS4Ws.js` | 2.0 KB | 1.1 KB |
| JS | `preload-helper.BlTxHScW.js` | 1.1 KB | 0.6 KB |
| JS | `map.astro_astro_type_script_index_0_lang.DGnD9eYY.js` | 0.9 KB | 0.6 KB |
| JS | `map.astro_astro_type_script_index_0_lang.D_T6iYgU.js` | 0.9 KB | 0.6 KB |
| JS | `search.astro_astro_type_script_index_0_lang.CBvoJAZi.js` | 0.2 KB | 0.2 KB |
| JS | `search.astro_astro_type_script_index_0_lang.D29lWdKM.js` | 0.2 KB | 0.2 KB |
| CSS | `globe.wJOOwdpZ.css` | 69.7 KB | 9.9 KB |
| CSS | `index.uO3R9ae3.css` | 44.0 KB | 8.5 KB |
| CSS | `map.D59nULYf.css` | 23.1 KB | 8.0 KB |
| CSS | `index.Bs5TgWMC.css` | 15.0 KB | 3.7 KB |

## 关键文件检查

- ✅ 18 个关键文件/路由全部存在

## 结论

✅ 全部预算与关键文件检查通过
