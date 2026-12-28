# 非国保内容深度审查报告（2026-12-28）

## 结论

**审查不通过，暂不启动 5,469 条全国重点文物保护单位重做项目。**

原有 `verify-content --gate` 全绿存在盲区：它只做跨条目/句级相似度检查，没有检测单篇内高频复读和固定模板，因此以下 290 条已发布内容此前全部显示 pass：

- **110 条克利夫兰艺术博物馆海外文物（`cma-*`，中英双语）**：模板填充 + 录号在正文反复插入，属阻断级。
- **180 条非遗条目（`craft`，中英双语）**：整篇机械造句模板，属阻断级。
- 另有 2 处字面量 `undefined`（`caicha-opera`）、13 个策展专题坏引用、36 条缺图等。

审查数据：`reports/nonbuilding-audit-2026-12-28.json`；复现脚本：`node scripts/audit-content-deep.mjs`（异常时退出码 1）。

## 审查范围

| 站点 | 条数 | 状态 |
|---|---:|---|
| relics（国内 195 + 海外 220） | 415 zh / 415 en | 305 条可用，110 条 `cma-*` 坏 |
| nature | 100 zh / 100 en | 通过（已修 6 篇重复句式） |
| craft | 300 zh / 300 en | 120 条可用，180 条模板坏 |
| trails | 49 zh / 49 en | 结构与链接通过；新增 6 条偏短 |
| 策展专题 | 6 个 / 57 条引用 | 13 个坏引用 |
| 图片台账 | 780 张合规图 | 0 fail；36 条 `pending-review` 缺图 |

## 阻断问题（P0）

### 1. 110 条海外文物 `cma-*` 中英文均为垃圾文本

- 中文：每句重复插入 `（录号一九六四点二一三点一，藏号1964.213.1）` 一类括号，大量「对普通观众而言，最直观的入口是轮廓与色泽」「把实物证据放在首位」等空泛占位句，不写具体器物。`cma-140229.md` 单篇录号出现 29 次。
- 英文：`(acc 1964-213-1)` 反复插入并拆碎尺寸与年代，如 `Dish with Bird on Fruit Tree Branch (accession 1964 (acc 1964-213-1). 213.1)`；`cma-130497` 出现 `pond of undefined space`。
- 同批 160 条 `cma-*` 中仅 50 条为高质量重写；另 195 条国内 + 50 条 AIC + 10 条 MET 共 305 条质量良好。
- 有利条件：Cleveland Open Access API 对 110 条覆盖率已核实（description 110、provenance 109、exhibitions 110、citations 101、measurements 109），具备依据真实馆藏档案重写的资料基础。
- 坏条目分布：瓷器 38、书画 36、青铜器 21、玉器 6、竹木器 6、金银器 2、漆器 1；清 33、明 19、南宋 9、元 9 等。

### 2. 180 条非遗 craft 中英文均为机械模板

- 中文固定句拼装：「共含N个环节」「维系社区传承」「自成面貌」「开展实践」「日常礼俗」「以…见长」「核心流程」「关键环节」等；`anhua-qianliang-tea.md` 中同一句「千两茶以箬叶棕片包裹踩压成圆柱…」出现 19 次、产地「湖南益阳」出现 29 次；大量病句如「在湖南省的清代传统中自成面貌」。72 个文件正文混入原始省 id（如 `jiangxi`）。
- 英文逐句短模板：`qianliang of anhua is rooted in Hunan. qianliang of anhua uses Hunan materials...`；`mid-autumn-festival.md` 因 slug 拆词生成 `-autumn style of mid has Beijing memories`；`weiqi.md` 生成 `(weiqi) of go mixes old and new`。
- `caicha-opera.md` 含 `provinceName: "undefined"`、`undefined文化和旅游厅`。
- 分布：传统技艺 50、民俗 32、传统戏剧 28、传统美术 18、传统体育/游艺与杂技 16、传统舞蹈 14、传统音乐 13、曲艺 6、传统医药 2、民间文学 1；第一批 126、第二批 51、第三批 3。
- 仅 120 条为可用人工文本（如 `beijing-jade-carving.md`、`cantonese-opera.md`），但其中 `longquan-celadon` 仍有跨段重复句。

### 3. 策展专题 13 个坏引用

- `overseas-museums`：`cma-103701`、`cma-112308`、`cma-120822`、`cma-130084`（4）
- `five-kilns`：`cizhou-kiln`、`jian-ware`（2）
- `tea-culture`：`wuyi-rock-tea`、`chaozhou-gongfu-tea`、`anhua-qianliang-tea`、`fuding-white-tea`、`mengding-tea`、`junshan-yinzhen-tea`、`xinyang-maojian-tea`（7）

### 4. 缺图 36 条（`pending-review`）

- relics 35 条、craft 1 条（`zhoushan-luogu`）；原因均为未找到同时满足「直接对应 + 免费商用许可可核验」的图片。不影响文本但影响页面完整度。

## 次要问题（P1）

- **跨段整句复现**：英文 relics 33 篇（`aic-11690`、`aic-13954`、`aic-34075`、`aic-35376`、`aic-42879`、`aic-62536` 等）、中文 relics 3 篇、中文 craft 7 篇（6 篇在坏集合内，另 1 篇 `longquan-celadon`）、英文 trails 1 篇（`xixiangji`）；nature 已清零。
- **新增 6 条中文路线偏短**（目标 2,500 汉字，当前门禁允许通过）：`five-kilns` 2,293、`grotto-art-corridor` 2,305、`beijing-axis` 1,941、`jiangnan-gardens` 1,911、`silk-road` 1,796、`huizhou-villages` 1,542。
- `CONTENT-UPGRADE-PLAN.md` 进度表仍声称阶段 0–6 完成，与实际 290 条坏内容矛盾，应一并更正。

## 本轮已完成的本地修复（未提交）

1. 6 条新增中文路线：修复链接锚文本后重复主语、`five-kilns` 混入英文 `regional` 错词及南宋官窑句子；确认 `zhejiang-jiaotanxia-and-laohu-cave-kiln-site` 链接正确。
2. 6 条新增英文路线：39 处字面量 `undefined` 段落全部替换为英文实用提示（beijing-axis 7、five-kilns 7、grotto-art-corridor 8、huizhou-villages 5、jiangnan-gardens 6、silk-road 6）；重跑 `verify-content --site=trails`、`verify-trails` 均 0 fail。
3. 6 篇中文 nature 去除高频「该物种/这种动物」重复并精修；`chinese-sturgeon` 来源修正为「长江渔业资源管理委员会」。
4. `aic-11690` 坐姿术语修正：结跏趺坐 → 善跏趺坐（倚坐）/端坐。
5. 189 个文物文件清理 frontmatter 后多余空行；当前审计 `blankAfterFrontmatter` 为 0。
6. 新增永久审计脚本 `scripts/audit-content-deep.mjs`，已输出 JSON 报告；`verify-content --gate` 原门禁仍为全绿，但不能作为内容合格依据。

## 建议整改路径

1. **P0-A（最快恢复可用内容）**：将 290 条坏条目暂时隔离出已发布集合（或直接下架为 draft），保留 305 条 relics + 120 条 craft + 100 条 nature + 49 条 trails；同步清理 13 个策展坏引用。这是让站点先达到「可对外、可验收」的最小动作。
2. **P0-B（海外文物）**：按 Cleveland API 原文重写 110 条 `cma-*` 中英双语；优先完成，可按瓷器/书画/青铜分 3 批，写完后跑 `audit-content-deep` 确认填充模板归零。
3. **P0-C（非遗）**：180 条模板文重写成本高、公开资料不均衡。**建议优先保留已合格的 120 条精品，不再回补这 180 条**；若确需恢复 300 条规模，再按类别分 6 批（每批 30 条）依 `CONTENT-STANDARD` 重写并逐条核来源。
4. **P1 收尾**：补充 36 条缺图或明确标注暂无图；清理剩余重复句；6 条新中文路线扩至 2,500 汉字；更正 `CONTENT-UPGRADE-PLAN.md` 进度表；把 `audit-content-deep.mjs` 纳入发布前门禁，避免同类问题再次被相似度门禁放过。
5. **国保项目启动条件**：`audit-content-deep` 阻断项全部归零且 `verify:all` / build 通过后，再启动 5,469 条全国重点文物保护单位重做。当前不满足，建议先执行 P0-A 并由你确认「180 条非遗：隔离保留 120 条」还是「全部重写」。