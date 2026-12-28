# 非国保内容第二轮独立复核报告（2026-12-28）

## 结论：复核不通过，暂停上线

按用户要求对本地非国保内容（relics / nature / craft / trails，不含 5,469 条国保建筑）做独立复核，并核对全部位置信息。**自动门禁全部通过，但人工语义复核发现批量内容质量缺陷和位置坐标错误，当前不具备上线条件。**

本次未执行 git commit、未推送 `test`、未部署、未改动生产 `guobao.org`。

---

## 一、自动门禁（通过，但漏检语义缺陷）

- `npm run verify:all` exit 0：`verify-content --gate`、`verify-trails`、`verify-images`、`verify-routes`、`verify-seo`、`verify-a11y`、`verify-ui-budget`、`audit-content-deep --gate` 全部通过。
- 上述门禁只检查长度、结构、模板黑名单词、重复句、坐标范围等，未能识别“机械同义词替换”“原始元数据直拼”“整段模板复读”这几类问题，因此门禁通过不能作为出版级结论。

## 二、内容语义复核发现（阻断）

### 2.1 relics：克利夫兰 110 条 CMA 中英文为机器拼接稿（110/110 命中）

- 110 条本轮所谓“重写”的 `cma-*` 条目中，**110 条**正文含 `年代记为`、`尺寸为…`、`材质与工艺记为`、`入藏来源为`、`递藏记录：`、`展览记录：` 等原始博物馆字段直拼句式；另有 7 条较早的 CMA 条目同样命中。
- 正文存在明显机翻/拼接痕迹，不是独立成文的出版级文本：
  - `src/content/zh/relics/cma-103701.md`：“阴刻唐草文皿是宋代瓷器，刻唐草文皿现藏克利夫兰艺术博物馆”“尺寸为整体: 1.2×9.2cm… 直径 of base: 7cm…”“材质与工艺记为…”。
  - `src/content/zh/relics/cma-145907.md`：“萱蝶图是元代书画，萱蝶现藏克利夫兰艺术博物馆”“这只鸟是用浅色墨水描绘的”“张大千张大千[1899-1983]”，英文对应稿同样为馆方元数据直译。
  - `src/content/zh/relics/cma-148813.md`：“绿色象牙色波浪中多节多节的木筏”；`cma-159146`：“隋唐早期早期镜子”；`cma-136668`：“安国安国”。
- 结论：110 条 CMA 中英文（220 篇）需重新改写；其余 305 条 relics 抽查正常。

### 2.2 nature：40 条古树名木中英文均为模板复读；10 条物种中文有机换词痕迹

- **全部 40 条 `古树名木`** 中英文正文为机械模板：条目名在约千字正文中出现 13–23 次，四段反复排列“位于…属…树龄约…高约…胸围约…与…古建相映/定期查看树体”等句。
  - `src/content/zh/nature/huangdi-hand-cypress.md`：“轩辕庙的黄帝手植柏长势良好，轩辕庙古建与黄帝手植柏相映。黄帝手植柏与轩辕庙古建相映，轩辕庙管护黄帝手植柏。……”
  - 英文对应模板：“Huangdi Hand-Planted Cypress stands at Xuanyuan Temple… where Xuanyuan Temple cares for it… Xuanyuan Temple records it… Xuanyuan Temple monitors it…”。`jietai-julong-pine`、`jinci-zhou-cypress`、`tanzhesi-emperor-ginkgo` 等全部同类。
  - 生成脚本 `scripts/expand-nature-trees.mjs` 还用 `冠幅 = 树高 × 1.15` 推算并写入正文，属于无来源的推算数据，需一并重写。
- 10 条物种中文被机械替换为“该动物/该鸟类/该植物”等：`giant-panda`（18 处“该动物”）、`green-peafowl`（9 处）、`black-faced-spoonbill`、`asian-elephant`、`baishanzu-fir`、`black-necked-crane`、`chinese-crested-tern`、`chinese-sturgeon`、`chinese-white-dolphin`、`yunnan-snub-nosed-monkey`；对应英文稿大多正常，属中文单边退化。
- `yuelu-mountain-ginkgo` 正文出现“岳麓山麓山寺古银杏……麓山麓山”等重复字；`trails/yongjie-wujian.md` 有“福建福建土楼”重复字。
- 其余世界自然遗产 15 条、国家公园 5 条及物种类抽查文本通顺。

### 2.3 craft：至少 85 条中文被机械代词替换，语句破损

- 自动化扫描 300 条 craft 中文，**84 条**命中机械代词（`该剧种/该乐种/该技艺/该曲种/该拳术/该舞/这一史诗/这一节日` 等），其中 63 条命中 ≥10 次、29 条 ≥50 次；另 `spring-festival` 命中 29 处“这一民俗”。
- 典型破损：
  - `yue-opera`：“该剧种以女子该剧种为主体”“嵊州该剧种博物馆、浙江小百花该剧种团、上海该剧种院、杭州该剧种院”“该剧种电影”；
  - `sichuan-opera`：“四川省该剧种院、成都市该剧种研究院、重庆市该剧种院”；
  - `huaer`：“该乐种分河州该乐种和洮岷该乐种两大系统”“莲花山该乐种会、松鸣岩该乐种会等该乐种会”“该乐种歌手称‘该乐种把式’”；
  - `epic-of-jangar`：“宝木巴国之首领这一史诗与洪古尔”“说唱艺人称‘这一史诗奇’”“这一史诗史诗”“这一史诗工作领导小组办公室”；
  - `spring-festival`：“这一民俗期间”“这一民俗习俗”“2024年12月4日，‘这一民俗——中国人庆祝传统新年的社会实践’入选……”。
- 29 条重度条目：`yue-opera`、`cantonese-opera`、`huaer`、`huai-opera`、`pingju-opera`、`xiang-opera`、`peking-opera`、`lu-opera`、`sichuan-opera`、`yu-opera`、`pu-opera`、`xi-opera`、`huangmei-opera`、`jin-opera`、`tibetan-opera`、`teochew-opera`、`han-opera`、`qinqiang-opera`、`kunqu-opera`、`hui-opera`、`xiang-embroidery`、`shu-embroidery`、`hebei-bangzi-opera`、`shangdang-bangzi`、`north-road-bangzi`、`jiading-bamboo-carving`、`henan-quju`、`quanzhou-marionette`、`tangshan-shadow-puppetry`。

### 2.4 trails

- 49 组中英路线通过 `verify-trails`；抽查 `beijing-axis` 等正文通顺，仅 `yongjie-wujian` 有 1 处“福建福建”重复字需修。

## 三、位置信息复核发现（阻断）

解密 `data/site-coordinates.enc.json` 后逐条比对来源字段：

### 3.1 relics（可接受）

- 415 条均指向收藏博物馆：`cleveland-museum` 160、`aic-chicago` 50、`met-new-york` 10、国内 62 家博物馆/机构 195。馆名与坐标登记表逐条对应，无错馆、无越界、无缺失。少数考古研究所为城市中心近似点，属可接受的范围定位。

### 3.2 nature（错误）

- 100 条全部使用“代表省份中心”单一坐标（例如四川全部落在成都、浙江全部落在杭州、河南全部落在郑州）。
- 其中 **60 条**为具体地点条目却未使用实际坐标：
  - 40 条古树名木：如黄帝手植柏实际在延安市黄陵县轩辕庙，却被标在西安；黄山迎客松实际在黄山风景区玉屏楼，却被标在合肥；曲阜孔庙、太原晋祠、北京潭柘寺等均被标到省会/首府。
  - 15 条世界自然遗产、5 条国家公园：均只标到省会，未落在遗产地/公园范围。
- 40 条物种条目用省会近似分布区，精度不足；应改为各物种核心栖息地/典型分布区的代表点或在文案中明确“示意位置”。

### 3.3 craft（错误）

- 300 条中 **226 条**的坐标等于所属省份中心；其中 **152 条** `origin` 明确写了具体市/县（不是全省概念）却仍被钉在省会。例如：
  - `shandong-qinshu`（origin 山东菏泽）→ 117.001,36.676（济南），菏泽实际约 115.48,35.23；
  - `bai-raosanling`（云南大理）→ 102.712,25.041（昆明），大理实际约 100.23,25.59；
  - `huangdi-mausoleum-ceremony`（陕西黄陵）→ 108.948,34.263（西安），黄陵实际约 109.26,35.59；
  - 曲阜、平遥、黄陵、大理、菏泽等大量地级市/县级 origin 均被映射到省会（少数已手工列出的地名如景德镇、龙泉、泉州则正确）。
- 原因：`scripts/extract-site-coordinates.mjs` 的 `CRAFT_ORIGIN_HINT` 仅手工列出约 50 个地名，其余全部回退 `PROVINCE_CENTER`；`origin` 字符串多为“省+市/县”，永远匹配不到有限字典。
- 结论：craft 需建立逐条 origin → 坐标登记表（300 条），不能用省份中心兜底。

### 3.4 trails

- 路线正文没有独立经纬度字段，站点引用由 `verify-trails` 校验；无需坐标修正。

## 四、处理建议（需重做后才能上线）

1. **relics**：重写 110 条 CMA 中英文（禁止原始馆藏字段直拼、机翻句），同步复核另外 50 条旧 CMA；修正 6 处叠词。
2. **nature**：重写 40 条古树名木中英文，删除 `冠幅=树高×1.15` 推算值；修复 10 条物种中文的“该动物/该鸟类”替换；修正重复字。
3. **craft**：以底稿事实为据重写 85 条受损中文（禁止把条目名机械替换为“该剧种/该乐种/这一史诗”后交稿），并对全部 300 条做一次人工通读抽检。
4. **位置**：新建逐条位置登记（craft 300 条市/县级坐标；nature 60 条具体地点精确坐标 + 40 条物种代表点），改进 `extract-site-coordinates.mjs`，新增“origin 与坐标一致性”校验，杜绝省会兜底。
5. 以上完成后重跑 `npm run verify:all`、语义质量扫描、构建与三端抽检，再 commit/push `test` 并做线上复核；生产 `guobao.org` 仍未切换。

---

*本报告基于 2026-12-28 本地工作区复核，不改变任何内容文件。*