# 部署手册（DEPLOYMENT.md）v4

> 更新日期：2026-12-28
> 状态：主站 `test.guobao.org` + 8 个三级域名分站（4 内容分站 + 4 图片分站）已全部上线；本轮非国保出版级内容已通过 `test` 分支部署验证（`be1e400d` → Actions run `52221626367`，build 与 deploy-test 均 success；主站关键页、sitemap 14,350 条与 8 个分站线上复核 200），生产 `guobao.org` 未切换
 
---

## 1. 当前部署结构（9 个站点）

| 环境 | 域名 | 仓库 / 分支 | 部署方式 | 说明 |
|---|---|---|---|---|
| 生产（旧站） | `guobao.org` | `guobaoorg/www`（`main`） | Pages legacy | **线上生产站，不要动**；正式切换前保持不变 |
| 主站验收 | `test.guobao.org` | `guobaoorg/guobao`（`test`） | GitHub Actions → GitHub Pages | 完整门户 + 全路径页面，push 自动构建部署 |
| 主站构建校验 | — | `guobaoorg/guobao`（`main`） | GitHub Actions（不部署） | push 仅跑校验 + 构建 |
| 建筑分站 | `sites.guobao.org` | `guobaoorg/sites`（`main`） | Pages legacy（静态产物） | 国保建筑（5469 条，中英） |
| 文物分站 | `relics.guobao.org` | `guobaoorg/relics`（`main`） | Pages legacy（静态产物） | 国宝文物（415 条：国内 195 + 海外 220，中英） |
| 自然分站 | `nature.guobao.org` | `guobaoorg/nature`（`main`） | Pages legacy（静态产物） | 自然遗产/物种（100 条，中英） |
| 非遗分站 | `craft.guobao.org` | `guobaoorg/craft`（`main`） | Pages legacy（静态产物） | 非物质文化遗产（300 条，中英） |
| 建筑图片站 | `sitesimg.guobao.org` | `guobaoorg/sitesimg`（`main`） | Pages legacy（静态产物） | 暂无建筑图片，说明页（0 张） |
| 文物图片站 | `relicsimg.guobao.org` | `guobaoorg/relicsimg`（`main`） | Pages legacy（静态产物） | 381 张瀑布流图库 |
| 自然图片站 | `natureimg.guobao.org` | `guobaoorg/natureimg`（`main`） | Pages legacy（静态产物） | 100 张瀑布流图库 |
| 非遗图片站 | `craftimg.guobao.org` | `guobaoorg/craftimg`（`main`） | Pages legacy（静态产物） | 299 张瀑布流图库 |

分站由 `scripts/build-subsites.mjs` 从主站 `dist/` 与 `data/image-manifest.json` 派生到 `.deploy/subsites/<repo>/`：
- 内容分站去掉本分区路径前缀（`/relics/id/` → `/id/`，`/en/relics/id/` → `/en/id/`），跨站链接指向 `https://test.guobao.org`，canonical/hreflang/OG/JSON-LD 中本分站 URL 改写为对应三级域名，图片 URL 指向 `https://{theme}img.guobao.org/images/{theme}/...`；
- 图片分站读取 `data/image-manifest.json`，卡片标题取对应条目中英 frontmatter `name`，保留署名/许可/来源链接、多尺寸 WebP 与原图下载，并提供 `/data/images.json` 数据文件；
- 每个分站生成 `manifest.json`、`robots.txt`、`sitemap.xml`、`404.html`、`CNAME`、`.nojekyll`。

**所有分站均绑定到 Cloudflare 代理的 GitHub Pages**；生产 `guobao.org` 仍由 `guobaoorg/www` 提供、未改动。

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
   ├── node scripts/audit-content-deep.mjs --gate   # 出版级深度审计门禁（阻断项必须全 0）
   ├── npm run build（prebuild：坐标/密钥/搜索索引/图片台账/CNAME → astro build；SITE_URL/SITE_DOMAIN 按分支注入）
   ├── node scripts/verify-routes.mjs / verify-seo.mjs（对 dist 构建产物校验）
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
npm run build                 # 全量构建（prebuild + astro build，约 14,351 页，5–8 分钟）
npm run verify:migration      # 迁移一致性 + id 坐标对齐
npm run verify:content        # 全量内容审计（写 reports/content-audit.md / .json）
npm run verify:content:gate   # 质量门：published 必须全部 pass
node scripts/audit-content-deep.mjs --gate   # 出版级深度审计门禁（阻断项必须全 0）
npm run verify:trails         # 49 对中英主题路线校验
npm run verify:images         # 图片 manifest / 许可 / 文件 / 变体校验（含 780 张图台账）
npm run verify:routes         # 全站路由 / 内链 / hreflang / sitemap / 搜索索引（64 线程，约 5 秒）
npm run verify:seo            # 标题 / 描述去重与长度 / OG / Twitter / JSON-LD
npm run verify:a11y           # 无障碍静态审计
npm run verify:budget         # JS/CSS 体积预算
npm run verify:all            # 以上校验串行执行（含 audit-content-deep --gate）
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

## 7. 三级域名分站（已上线，2026-12-17）

详见 §1 表格。维护流程：

```powershell
cd C:\Users\yuyan\Desktop\guobao
npm run build                          # 先构建主站 dist/
npm run subsites:build                 # 全量生成 8 个分站到 .deploy/subsites/
node scripts/build-subsites.mjs relicsimg natureimg craftimg sitesimg   # 也可只重建指定分站（保留 .git）
npm run subsites:deploy                # 首次创建仓库/密钥/Pages（幂等，已存在会跳过）
```

- **部署脚本**：`scripts/deploy-subsites.mjs` 读取 `C:\Users\yuyan\Desktop\gh_api_env\guobao.org.env`（不写入仓库），创建/复用 8 个公开仓库；每个分站仓库在 `C:\Users\yuyan\Desktop\gh_api_env\subsites_deploy\<repo>_ed25519(.pub)` 有专用 SSH deploy key（登记在各仓库 Deploy keys；共享 key 不可复用到其他仓库）。
- **增量更新**：首次部署后，`.deploy/subsites/<repo>/.git` 保留历史；重新生成后只需在该目录内 `git add -A && git commit && git push ssh-origin main`（SSH 命令用对应专用 key，模板见 `deploy-subsites.mjs` 的 `gitPush`）。请勿对图片分站频繁 force push，避免重复上传 600MB+ 图片。
- **主站跨站链接**：分站生成时默认指向 `https://test.guobao.org`，可用 `SUBSITE_MAIN_ORIGIN` 覆盖；正式切换生产时需同步改写。
- **已检**：8 个分站全部域名 200；内容分站本地引用 0 broken；图片分站 `/data/images.json` 与抽样图片 200；390px 移动端无横向溢出。
- **已知限制**：`sitesimg.guobao.org` 无建筑图片，为 0 图说明页；GitHub Pages `https_enforced` 暂为 False（HTTPS 由 Cloudflare 代理提供）；Cloudflare 可能缓存旧图片 404，带 `?v=` 可刷新缓存。