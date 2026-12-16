# 部署与子域名规划

> 配套文档：`REFACTOR-PLAN.md`（v2.0）§9 部署方案
> 本文档说明 GitHub Pages 部署结构、子域名 DNS 配置、CI/CD 流程。

---

## 1. 部署总览

| 站点 | 域名 | 仓库 | 说明 |
|------|------|------|------|
| 主站（聚合门户） | `guobao.org` | 本仓库（main） | 首页/地图/搜索/路线/省份/城市/详情/标签/索引 |
| 建筑站 | `sites.guobao.org` | 二期（内容就绪后拆出） | 国保单位/世遗/考古遗址 |
| 文物站 | `relics.guobao.org` | 二期 | 可移动文物 |
| 自然站 | `nature.guobao.org` | 二期 | 动物/古树/国家公园 |
| 非遗站 | `craft.guobao.org` | 二期 | 传统技艺 |
| 建筑图片站 | `sitesimg.guobao.org` | 独立仓库 | 瀑布流画廊 + 图床 |
| 文物图片站 | `relicsimg.guobao.org` | 独立仓库 | 同上 |
| 自然图片站 | `natureimg.guobao.org` | 独立仓库 | 同上 |
| 非遗图片站 | `craftimg.guobao.org` | 独立仓库 | 同上 |
| 开源内容仓 | — | `china-historical-heritage-zh` / `-en` | Markdown 内容（中英分版） |

**一期部署范围**：主站 `guobao.org` + 图片分站机制（占位）。其余分站内容就绪后再拆。

---

## 2. GitHub Pages 配置（主站）

### 2.1 启用 Pages

1. 仓库 **Settings → Pages**
2. **Build and deployment** → Source 选 **GitHub Actions**（不用 branch 部署，用 Actions 工作流）
3. 推送代码到 `main` 分支后，`.github/workflows/deploy.yml` 自动构建部署

### 2.2 自定义域名

1. 仓库已有 `CNAME` 文件（内容 `guobao.org`）
2. DNS 配置（域名服务商处）：
   - `guobao.org` → A 记录指向 GitHub Pages IP（`185.199.108.153` 等 4 个），或 CNAME 指向 `<username>.github.io`
   - 推荐用 A 记录（4 个 IP：`185.199.108.153` / `185.199.109.153` / `185.199.110.153` / `185.199.111.153`）
3. GitHub Pages 设置里填写自定义域名 `guobao.org`，勾选 **Enforce HTTPS**

### 2.3 坐标密钥（CI）

- 坐标加密数据**不进仓库**（`.gitignore` 已忽略 `data/.geo-key`、`data/coordinates.enc.json`）
- CI 构建时从 **GitHub Secrets** 注入 `GEO_KEY`（64 位 hex）
- 配置：仓库 **Settings → Secrets and variables → Actions → New repository secret** → Name: `GEO_KEY`，Value: 64 位 hex 密钥
- 本地构建：`data/.geo-key` 文件存在则用之，否则生成临时密钥（仅演示）

---

## 2A. test 测试版部署（不影响主站）

**需求**：新做的分站/首页要先测试，不能影响主站 `guobao.org` 的访问。用 `test` 前缀做测试版。

### 方案：分支隔离（推荐）

GitHub Pages 单个站点只能绑一个域名，因此 test 测试版用**独立测试环境**：

| 分支 | 部署目标 | 域名 | 用途 |
|------|---------|------|------|
| `main` | 生产环境 | `guobao.org` | 主站（正式） |
| `test` | 测试环境 | `test.guobao.org` | 测试版（验证新功能） |

`.github/workflows/deploy.yml` 已按分支区分：
- push 到 `main` → `deploy-prod` job → 生产环境
- push 到 `test` → `deploy-test` job → 测试环境

### 配置步骤

1. **创建 test 分支**：
   ```bash
   git checkout -b test
   git push -u origin test
   ```

2. **DNS 配置**（域名服务商处）：
   - `test.guobao.org` → CNAME 指向测试环境域名（或 A 记录指向 GitHub Pages IP）

3. **测试环境域名绑定**：
   - 若用**同一个 GitHub 仓库的两个 Pages 环境**：在仓库 Settings → Pages 配置两个 environment（github-pages / github-pages-test），各自绑域名
   - 若用**独立测试仓库**（更彻底的隔离）：新建 `guobao-test` 仓库，push test 分支代码，该仓库 Pages 绑 `test.guobao.org`

4. **坐标密钥**：测试环境用 `GEO_KEY_TEST` secret（与生产 `GEO_KEY` 隔离），或共用 `GEO_KEY`

### 验证流程

```
本地开发 → push 到 test 分支 → 自动部署到 test.guobao.org
         → 在 test.guobao.org 验证新功能（首页地图/三站/新内容）
         → 验证通过 → merge test 到 main → 自动部署到 guobao.org（主站）
```

### 注意事项

- **test 分支的改动不影响主站**，直到 merge 到 main
- test 环境可与主站并行访问，用 test.guobao.org 验证
- 若测试环境域名 DNS 未生效，可先用 GitHub 默认域名 `<repo>.github.io` 访问测试版
- 三站（relics/nature/craft）目前在主仓库内路径分区（/relics/ 等），test 版同样可访问；二期拆独立子域名时，test 版对应 `test-relics.guobao.org` 等

---

## 3. 子域名配置（二期）

每个分站是**独立的 GitHub 仓库 + 独立 GitHub Pages 站点**，通过 CNAME 指向各自子域名。

### 3.1 DNS 配置

在域名服务商处为每个子域名加 CNAME 记录：

| 子域名 | CNAME 指向 |
|--------|-----------|
| `sites.guobao.org` | `<username>.github.io`（建筑站仓库） |
| `relics.guobao.org` | `<username>.github.io`（文物站仓库） |
| `nature.guobao.org` | `<username>.github.io`（自然站仓库） |
| `craft.guobao.org` | `<username>.github.io`（非遗站仓库） |
| `sitesimg.guobao.org` | `<username>.github.io`（建筑图片站仓库） |
| `relicsimg.guobao.org` | `<username>.github.io`（文物图片站仓库） |
| `natureimg.guobao.org` | `<username>.github.io`（自然图片站仓库） |
| `craftimg.guobao.org` | `<username>.github.io`（非遗图片站仓库） |

### 3.2 每个分站仓库结构

- 各自独立仓库，含 `CNAME` 文件（子域名）
- 各自 `.github/workflows/deploy.yml`（可复用主站模板）
- 图片站仓库：存图片 + 瀑布流画廊页，构建为静态站

### 3.3 图片站要点

- 图片站是**独立仓库**（控主仓库体积）
- 主站/各分站通过绝对 URL 引用：`https://{主题}img.guobao.org/xxx.webp`
- 图片清单 `image-manifest.json` 随图片站维护（署名信息一并输出）
- **诚实提醒**：GitHub Pages 不是真 CDN，跨站"加速"效果有限；真要加速需套 CDN 或对象存储（后续可选）

---

## 4. CI/CD 流程

```
push 到 main
   ↓
GitHub Actions (deploy.yml)
   ├── checkout
   ├── setup Node 22 + npm cache
   ├── npm ci
   ├── 注入 GEO_KEY secret → data/.geo-key
   ├── npm run build（prebuild: 坐标提取+加密+密钥注入+搜索索引 → astro build）
   ├── upload dist/ artifact
   └── deploy to GitHub Pages
   ↓
https://guobao.org 更新
```

**注意**：
- `npm run build` 已包含 `prebuild`（坐标管线 + 搜索索引）
- 坐标密钥片段文件（`src/utils/geo-parts/*.ts`）进仓库，但每段经变换、单看无意义
- 加密坐标数据 `data/coordinates.enc.json` 不进仓库，CI 构建时生成

---

## 5. 本地构建验证

```bash
# 完整构建（含坐标管线 + 搜索索引）
npm run build

# 仅开发（不含 prebuild，坐标/索引需已存在）
npm run dev

# 单独跑坐标管线
npm run geo:extract && npm run geo:inject

# 单独生成搜索索引
node scripts/build-search-index.mjs
```

---

## 6. 待办（部署相关）

- [ ] 初始化 git 仓库（`git init` + 首次提交）
- [ ] 推送到 GitHub（需用户提供仓库地址/权限）
- [ ] 配置 GitHub Pages（Source: GitHub Actions）
- [ ] 配置 DNS（guobao.org → GitHub Pages IP）
- [ ] 配置 `GEO_KEY` secret（生产密钥）
- [ ] 二期：各分站仓库 + 图片站仓库创建