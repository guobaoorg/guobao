// ============================================================
// 构建产物路由 / 内链 / 双语元信息 / 搜索索引 / sitemap 守卫
// 用法：node scripts/verify-routes.mjs
// ============================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

// Windows 上顺序小文件读取受 I/O 延迟限制，自动以更大线程池重入
if (!process.env.UV_THREADPOOL_SIZE) {
  const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), ...process.argv.slice(2)], {
    stdio: 'inherit',
    env: { ...process.env, UV_THREADPOOL_SIZE: '64' },
  });
  process.exit(r.status ?? 1);
}

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const SITE_ORIGIN = (process.env.SITE_URL || 'https://guobao.org').replace(/\/$/, '');

if (!fs.existsSync(DIST)) {
  console.error('❌ dist 不存在，请先运行 npm run build');
  process.exit(1);
}

function walk(dir, out = []) {
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, item.name);
    if (item.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

function routeFromFile(file) {
  let rel = path.relative(DIST, file).replace(/\\/g, '/');
  if (rel === 'index.html') return '/';
  if (rel.endsWith('/index.html')) return '/' + rel.slice(0, -'index.html'.length);
  return '/' + rel;
}

function fileFromRoute(route) {
  const clean = decodeURIComponent(route.split('#')[0].split('?')[0]);
  if (clean.endsWith('/')) return path.join(DIST, clean, 'index.html');
  const direct = path.join(DIST, clean);
  if (fs.existsSync(direct) && fs.statSync(direct).isFile()) return direct;
  return path.join(DIST, clean, 'index.html');
}

const allFiles = walk(DIST);
const htmlFiles = allFiles.filter((f) => f.endsWith('.html'));
const routeSet = new Set(htmlFiles.map(routeFromFile));
const assetSet = new Set(allFiles.map((f) => '/' + path.relative(DIST, f).replace(/\\/g, '/')));

const errors = [];
const warnings = [];

function existsRouteOrAsset(pathname) {
  const normalized = pathname.endsWith('/') || /\.[a-z0-9]+$/i.test(pathname) ? pathname : pathname + '/';
  if (routeSet.has(normalized)) return true;
  if (assetSet.has(pathname)) return true;
  if (assetSet.has(normalized.replace(/\/$/, ''))) return true;
  return false;
}

let linkCount = 0;
let metaChecked = 0;
let processed = 0;

async function checkPage(file) {
  const route = routeFromFile(file);
  const html = await fs.promises.readFile(file, 'utf8');
  processed++;
  if (processed % 1000 === 0 || processed === 1) console.log(`progress ${processed}/${htmlFiles.length} ${route}`);
  const noScript = html.replace(/<script[\s\S]*?<\/script>/gi, '');
  const is404 = route === '/404.html' || route === '/404/' || route === '/en/404/';

  // 1. 禁止残留旧英文路由或旧子域名外链
  for (const m of html.matchAll(/href="([^"]+)"/g)) {
    const href = m[1];
    if (/^https?:\/\/(?:sites|relics|nature|craft)\.guobao\.org(?:\/|$)/i.test(href)) {
      errors.push(`${route}: 仍指向旧子域名 ${href}`);
    }
    if (/^\/(?:building|relics|nature|craft|trail|city|province|tag)\/en\//.test(href)) {
      errors.push(`${route}: 残留旧式英文路径 ${href}`);
    }
  }

  // 2. 站内链接存在性
  for (const m of noScript.matchAll(/<a\b[^>]*\bhref="([^"]+)"/gi)) {
    const raw = m[1].replace(/&amp;/g, '&');
    if (!raw || raw.startsWith('#') || raw.startsWith('mailto:') || raw.startsWith('tel:') || raw.startsWith('javascript:')) continue;
    if (/^https?:\/\//i.test(raw)) continue;
    if (raw.startsWith('?')) {
      errors.push(`${route}: 旧式查询链接 ${raw}`);
      continue;
    }
    if (!raw.startsWith('/')) continue;
    linkCount++;
    const pathname = raw.split('#')[0].split('?')[0];
    if (!existsRouteOrAsset(pathname)) errors.push(`${route}: 死链 ${raw}`);
  }

  // 3. canonical / hreflang 自洽性
  if (!is404) {
    metaChecked++;
    const canonical = (noScript.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
    if (!canonical) {
      errors.push(`${route}: 缺少 canonical`);
    } else if (canonical.startsWith(SITE_ORIGIN)) {
      const cpath = canonical.slice(SITE_ORIGIN.length) || '/';
      if (cpath !== route) errors.push(`${route}: canonical 指向 ${cpath}`);
      if (!existsRouteOrAsset(cpath)) errors.push(`${route}: canonical 页面不存在 ${cpath}`);
    }
    const alternates = [...noScript.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)];
    const enAlt = alternates.find((x) => x[1] === 'en');
    const zhAlt = alternates.find((x) => x[1] === 'zh-CN');
    const isTagPage = route.startsWith('/tag/') || route.startsWith('/en/tag/');
    if (!isTagPage && (!enAlt || !zhAlt)) errors.push(`${route}: 缺少 zh-CN / en hreflang`);
    for (const [, lang, href] of alternates) {
      if (!href.startsWith(SITE_ORIGIN)) continue;
      const p = href.slice(SITE_ORIGIN.length) || '/';
      if (!existsRouteOrAsset(p)) errors.push(`${route}: hreflang ${lang} 页面不存在 ${p}`);
    }
    const isEn = route.startsWith('/en/');
    if (isEn && route.includes('/en/en/')) errors.push(`${route}: 双重 /en/`);
  } else {
    if (!/<meta name="robots" content="[^"]*noindex/i.test(html)) errors.push(`${route}: 404 缺少 noindex`);
    if (/rel="canonical"/.test(noScript)) errors.push(`${route}: 404 不应输出 canonical`);
  }
}

const QUEUE = htmlFiles.slice();
const CONCURRENCY = 32;
await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
  while (QUEUE.length) {
    const file = QUEUE.pop();
    await checkPage(file);
  }
}));

// 4. 搜索索引 route 对齐
const searchPath = path.join(DIST, 'search-index.json');
if (fs.existsSync(searchPath)) {
  const index = JSON.parse(fs.readFileSync(searchPath, 'utf8'));
  let searchErrors = 0;
  for (const item of index.items || []) {
    const route = String(item.route || '');
    if (!route.startsWith('/')) { errors.push(`search-index ${item.lang}/${item.id}: route 无效 ${route}`); searchErrors++; continue; }
    if (item.lang === 'en' && !route.startsWith('/en/')) { errors.push(`search-index en/${item.id}: 未带 /en 前缀 ${route}`); searchErrors++; }
    if (item.lang === 'zh' && route.startsWith('/en/')) { errors.push(`search-index zh/${item.id}: 误带 /en 前缀 ${route}`); searchErrors++; }
    if (!existsRouteOrAsset(route)) { errors.push(`search-index ${item.lang}/${item.id}: 目标页不存在 ${route}`); searchErrors++; }
    if (searchErrors > 40) break;
  }
  console.log(`搜索索引检查：${(index.items || []).length} 条`);
} else {
  errors.push('缺少 dist/search-index.json');
}

// 5. sitemap 对齐
const sitemapFile = path.join(DIST, 'sitemap-0.xml');
if (fs.existsSync(sitemapFile)) {
  const xml = fs.readFileSync(sitemapFile, 'utf8');
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  let smErrors = 0;
  for (const loc of locs) {
    if (!loc.startsWith(SITE_ORIGIN)) continue;
    const p = loc.slice(SITE_ORIGIN.length) || '/';
    if (!existsRouteOrAsset(p)) {
      errors.push(`sitemap 指向不存在页面 ${p}`);
      if (++smErrors > 20) break;
    }
    if (/^\/(?:building|relics|nature|craft|trail|city|province|tag)\/en\//.test(p)) errors.push(`sitemap 残留旧英文路径 ${p}`);
  }
  console.log(`sitemap 检查：${locs.length} 条`);
} else {
  errors.push('缺少 dist/sitemap-0.xml');
}

// 6. 关键路由必须存在
const required = [
  '/', '/en/', '/building/', '/en/building/', '/relics/', '/en/relics/', '/nature/', '/en/nature/',
  '/craft/', '/en/craft/', '/trail/', '/en/trail/', '/map/', '/en/map/', '/search/', '/en/search/',
  '/gallery/', '/en/gallery/', '/categories/', '/en/categories/', '/eras/', '/en/eras/',
  '/explore/', '/en/explore/', '/offline/', '/en/offline/',
  '/404.html', '/en/404/',
];
for (const r of required) {
  if (!existsRouteOrAsset(r)) errors.push(`缺少关键路由 ${r}`);
}

console.log(`HTML 页面：${htmlFiles.length}；检查站内链接：${linkCount}；元信息页：${metaChecked}`);
if (warnings.length) console.log(`警告 ${warnings.length} 条`);
if (errors.length) {
  console.error(`\n❌ 路由守卫失败：${errors.length} 个问题`);
  const limit = Number(process.env.VERIFY_ROUTES_LIMIT || 80);
  for (const e of errors.slice(0, limit)) console.error(' - ' + e);
  if (errors.length > limit) console.error(` … 其余 ${errors.length - limit} 条省略`);
  process.exit(1);
}
console.log('✅ 路由 / 内链 / 双语元信息 / 搜索索引 / sitemap 全部通过');