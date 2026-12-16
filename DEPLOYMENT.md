# 部署手册（DEPLOYMENT.md）v2

> 更新日期：2026-12-16
> 配套：`MASTER-PLAN.md` v3.0 阶段 0 / 阶段 5
> 状态：阶段 0 新站通路已打通（新仓库 + Actions + Pages + Secrets 已配置，`test.guobao.org` 已上线验收）

---

## 1. 当前部署结构（两个仓库）

| 环境 | 域名 | 仓库 / 分支 | 部署方式 | 说明 |
|---|---|---|---|---|
| 生产（旧站） | `guobao.org` | `guobaoorg/www`（`main`） | Pages legacy | **线上生产站，不要动**；阶段 5 之前保持不变 |
| 新站验收 | `test.guobao.org` | `guobaoorg/guobao`（`test`） | GitHub Actions → GitHub Pages | 新站唯一在线验收环境；push 自动构建并部署 |
| 新站构建校验 | — | `guobaoorg/guobao`（`main`） | GitHub Actions（不部署） | push 仅跑校验 + 构建，确保主干可复现构建 |

**阶段 5 正式切换时**才把 `guobao.org` 切到新站：新仓库 Pages 自定义域名由 `test.guobao.org` 改为 `guobao.org`、`SITE_URL/SITE_DOMAIN` 默认值即生产、在 `main` 启用部署 job（届时同步修改 workflow 与 `CNAME`）。

---

## 2. 新仓库配置记录（`guobaoorg/guobao`，public）

- **Pages**：GitHub Actions 构建（`build_type: workflow`），自定义域名 `test.guobao.org`
- **环境分支策略**：`github-pages` 环境允许 `main` 与 `test` 分支部署（Pages 创建环境时默认只放行 `main`，已补 `test` 策略）
- **Secrets**（Actions secrets，2026-12-16 写入）：
  - `GEO_KEY`：生产（main 构建校验用）
  - `GEO_KEY_TEST`：test 部署用
  - 两者当前均与本地 `data/.geo-key`（64 位 hex）一致；密钥只存在本地与 GitHub Secrets，不进仓库
- **本地 `CNAME` 文件**：`guobao.org`（生产域名）；CI 通过 `SITE_DOMAIN` 覆盖为 `test.guobao.org` 写入 `public/CNAME`
- **DNS**：`test.guobao.org` 已由用户在 Cloudflare 配置解析到 GitHub Pages；本仓库绑定自定义域名后自动生效

---

## 3. CI/CD 流程（`.github/workflows/deploy.yml`）

```
push main / test（或 workflow_dispatch）
   ↓
job: build（ubuntu-latest，Node 22）
   ├── actions/checkout@v4
   ├── actions/setup-node@v4（npm cache）
   ├── npm ci
   ├── 注入坐标密钥：test → secrets.GEO_KEY_TEST；其他 → secrets.GEO_KEY；写入 data/.geo-key
   ├── node scripts/extract-coordinates.mjs         # 建筑 5469 坐标加密（data/coordinates.enc.json）
   ├── node scripts/extract-site-coordinates.mjs    # 三站 240 坐标加密（data/site-coordinates.enc.json）
   ├── node scripts/verify-migration.mjs            # 迁移一致性
   ├── node scripts/verify-content.mjs --gate       # 内容质量门：published 必须全部 pass
   ├── npm run build（prebuild：坐标/密钥/搜索索引/CNAME → astro build；SITE_URL/SITE_DOMAIN 按分支注入）
   └── [仅 test] configure-pages → upload-pages-artifact（dist）
   ↓
job: deploy-test（仅 test，needs build）
   └── actions/deploy-pages@v4 → test.guobao.org
```

要点：
- `npm run build` 自动触发 `prebuild`（`scripts/prebuild-geo.mjs`），不要重复写 `npm run prebuild && astro build`
- 构造 `SITE_URL`/`SITE_DOMAIN`：test 分支为 `https://test.guobao.org` / `test.guobao.org`，其他分支默认生产 `https://guobao.org` / `guobao.org`
- `data/.geo-key`、`data/coordinates.enc.json`、`data/site-coordinates.enc.json`、`public/data/`、`public/search-index.json`、`public/CNAME` 均被 `.gitignore` 忽略，CI 每次现生成
- 本地曾遇到 `github.com:443` 无法直连的环境问题：仓库保留 `origin`（https）与 `ssh-origin`（`ssh://git@ssh.github.com:443/guobaoorg/guobao.git`）；直连不通时走 `ssh-origin` 推送（临时部署密钥已登记在仓库 Deploy keys，可在完成后吊销）

---

## 4. 本地构建与校验

```powershell
cd C:\Users\yuyan\Desktop\guobao
npm run build                 # 全量构建（prebuild + astro build，约 13400+ 页，5–7 分钟）
npm run verify:migration      # 迁移一致性 + id 坐标对齐
npm run verify:content        # 全量内容审计（写 reports/content-audit.md / .json）
npm run verify:content:gate   # 质量门：published 必须全部 pass
npm run verify:trails         # 43 对中英主题路线校验
npm run verify:images         # 图片 manifest / 许可 / 文件 / 变体校验
npm run verify:routes         # 全站路由 / 内链 / hreflang / sitemap / 搜索索引（64 线程，约 5 秒）
npm run verify:seo            # 标题 / 描述去重与长度 / OG / Twitter / JSON-LD
npm run verify:all            # 以上校验串行执行
```

### 性能基线（按需运行）

```powershell
# 先在另一个终端启动本地预览（dist 静态站点）
npm run preview -- --host 127.0.0.1 --port 4321

# Lighthouse 移动端基线（不写入 package.json 依赖，使用 npx 缓存）
npx --yes lighthouse@13.8.0 http://127.0.0.1:4321/ `
  --chrome-path="C:\Program Files (x86)\Google\Chrome\Application\chrome.exe" `
  --chrome-flags="--headless=new --no-sandbox --disable-gpu" `
  --only-categories=performance,accessibility,best-practices,seo `
  --output=json --output-path=reports/lighthouse-home-zh.json --quiet
```

目标：首页/列表/详情移动端 Performance ≥ 85、Accessibility ≥ 95、Best Practices ≥ 95、SEO = 100；`/map/`、`/search/` 等重交互页单独记录基线并避免显著回退。

---

## 5. 分支与发布规则

1. 日常开发直接推 `test`（或 `main` 与 `test` 同步），在 `test.guobao.org` 验收
2. `main` 必须保持可构建、质量门通过；阶段 2–4 的内容分批先落 `test` 验收，再同步 `main`
3. **阶段 5 之前绝不修改 `guobaoorg/www` 仓库，也不改生产 `guobao.org` 的 DNS/Pages 设置**
4. 任何提交前自查：`git status` 不包含 `.geo-key`、`*.enc.json`、`public/data/`、`dist/`

---

## 6. 阶段 5 待办（正式上线相关）

- [ ] 新仓库 Pages 自定义域名改为 `guobao.org`，并启用 HTTPS 强制
- [ ] workflow 增加 main 部署 job（或在阶段 5 把 `test` 合并为发布分支策略）
- [ ] Cloudflare DNS：`guobao.org` 指向 GitHub Pages（新仓库）
- [ ] 停用/归档 `guobaoorg/www` 旧站（确认后再操作）
- [ ] 提交 sitemap 到 Google / Bing / 百度，上线后监控 404 与索引

---

## 7. 二期子域名（不阻塞上线）

| 子域名 | 说明 |
|---|---|
| `sites/relics/nature/craft.guobao.org` | 三站独立子域名拆分（当前单仓库路径分区 `/relics/` `/nature/` `/craft/`） |
| `sitesimg/relicsimg/natureimg/craftimg.guobao.org` | 独立图片仓库 + 瀑布流画廊（阶段 3 落地） |