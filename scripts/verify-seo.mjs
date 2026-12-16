// ============================================================
// SEO / 结构化数据 / 分享元信息守卫
// 用法：node scripts/verify-seo.mjs
// 检查：标题缺失与长度、描述缺失与长度、跨页标题/描述重复、
//       canonical/OG/Twitter、Article/BreadcrumbList JSON-LD 合法性
// ============================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

if (!process.env.UV_THREADPOOL_SIZE) {
  const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), ...process.argv.slice(2)], {
    stdio: 'inherit',
    env: { ...process.env, UV_THREADPOOL_SIZE: '64' },
  });
  process.exit(r.status ?? 1);
}

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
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
function decode(s = '') {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#x27;/g, "'");
}
function len(s = '') {
  return [...s].length;
}

const htmlFiles = walk(DIST).filter((f) => f.endsWith('.html'));
const errors = [];
const warnings = [];
const titleMap = new Map();
const descMap = new Map();
let checked = 0;
let details = 0;

async function checkPage(file) {
  const route = routeFromFile(file);
  const html = await fs.promises.readFile(file, 'utf8');
  const is404 = route === '/404.html' || route === '/404/' || route === '/en/404/';
  const noindex = /<meta name="robots" content="[^"]*noindex/i.test(html);
  const title = decode((html.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '').trim();
  const desc = decode((html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '').trim();
  checked++;

  if (!title) errors.push(`${route}: 缺少 <title>`);
  if (!desc) errors.push(`${route}: 缺少 meta description`);

  if (!is404 && !noindex) {
    if (!titleMap.has(title)) titleMap.set(title, []);
    titleMap.get(title).push(route);
    if (!descMap.has(desc)) descMap.set(desc, []);
    descMap.get(desc).push(route);

    const tLen = len(title);
    const dLen = len(desc);
    if (tLen > 70) warnings.push(`${route}: 标题过长 ${tLen} 字符`);
    if (dLen > 170) warnings.push(`${route}: 描述过长 ${dLen} 字符`);
    if (dLen < 30) warnings.push(`${route}: 描述过短 ${dLen} 字符`);

    // OG / Twitter
    for (const prop of ['og:title', 'og:description', 'og:image', 'og:url', 'og:type', 'og:locale']) {
      if (!html.includes(`property="${prop}"`)) errors.push(`${route}: 缺少 ${prop}`);
    }
    for (const name of ['twitter:card', 'twitter:image']) {
      if (!html.includes(`name="${name}"`)) errors.push(`${route}: 缺少 ${name}`);
    }
    if (!html.includes('property="og:image:width"') || !html.includes('property="og:image:height"')) {
      errors.push(`${route}: 缺少 og:image 尺寸`);
    }
    if (!html.includes('property="og:url"')) errors.push(`${route}: 缺少 og:url`);
  }

  // JSON-LD 解析与语义校验（noindex 页面不输出结构化数据）
  if (noindex) return;
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  if (!blocks.length) {
    errors.push(`${route}: 缺少 JSON-LD`);
  } else {
    for (const [, raw] of blocks) {
      let data;
      try {
        data = JSON.parse(raw);
      } catch (e) {
        errors.push(`${route}: JSON-LD 非法 JSON (${e.message})`);
        continue;
      }
      if (data['@context'] !== 'https://schema.org') errors.push(`${route}: JSON-LD @context 异常`);
      const nodes = Array.isArray(data['@graph']) ? data['@graph'] : [data];
      const types = nodes.map((n) => n['@type']);
      if (!types.includes('WebSite')) errors.push(`${route}: JSON-LD 缺少 WebSite`);
      const detailSection = route.match(/^\/(?:en\/)?(building|relics|nature|craft|trail)\/[^/]+\/(?:[^/]+\/)?(?:index\.html)?$/);
      const isDetail = detailSection && (detailSection[1] === 'building'
        ? route.replace(/^\/en/, '').split('/').filter(Boolean).length >= 3
        : route.replace(/^\/en/, '').split('/').filter(Boolean).length >= 2)
        && !route.replace(/^\/en/, '').match(/^\/(building|relics|nature|craft|trail)\/$/);
      if (isDetail && !noindex) {
        details++;
        if (!types.includes('Article')) errors.push(`${route}: 详情页缺少 Article JSON-LD`);
        if (!types.includes('BreadcrumbList')) errors.push(`${route}: 详情页缺少 BreadcrumbList JSON-LD`);
        const bc = nodes.find((n) => n['@type'] === 'BreadcrumbList');
        if (bc && (!Array.isArray(bc.itemListElement) || bc.itemListElement.length < 3)) {
          errors.push(`${route}: BreadcrumbList 层级不足`);
        }
      }
    }
  }
}

const QUEUE = htmlFiles.slice();
await Promise.all(Array.from({ length: 32 }, async () => {
  while (QUEUE.length) await checkPage(QUEUE.pop());
}));

// 跨页重复检测
for (const [key, routes] of titleMap) {
  if (routes.length > 1) {
    warnings.push(`标题重复（${routes.length} 页）：${key} → ${routes.slice(0, 4).join(', ')}${routes.length > 4 ? ' …' : ''}`);
  }
}
for (const [key, routes] of descMap) {
  if (routes.length > 1) {
    warnings.push(`描述重复（${routes.length} 页）：${key.slice(0, 48)}… → ${routes.slice(0, 4).join(', ')}${routes.length > 4 ? ' …' : ''}`);
  }
}

console.log(`SEO 检查：${checked} 个 HTML，详情页 ${details} 个，标题重复组 ${[...titleMap.values()].filter((r) => r.length > 1).length}，描述重复组 ${[...descMap.values()].filter((r) => r.length > 1).length}`);
const warnCats = {};
for (const w of warnings) {
  const key = w.includes('标题过长') ? '标题过长' : w.includes('描述过长') ? '描述过长' : w.includes('描述过短') ? '描述过短' : w.includes('标题重复') ? '标题重复' : w.includes('描述重复') ? '描述重复' : '其他';
  warnCats[key] = (warnCats[key] || 0) + 1;
}
if (warnings.length) console.log('警告分类：' + Object.entries(warnCats).map(([k, v]) => `${k} ${v}`).join(' / '));
if (warnings.length) {
  console.log(`\n⚠️ 警告 ${warnings.length} 条：`);
  for (const w of warnings.slice(0, 40)) console.log(' - ' + w);
  if (warnings.length > 40) console.log(` … 其余 ${warnings.length - 40} 条省略`);
}
if (errors.length) {
  console.error(`\n❌ SEO / 结构化数据失败：${errors.length} 个问题`);
  for (const e of errors.slice(0, 60)) console.error(' - ' + e);
  if (errors.length > 60) console.error(` … 其余 ${errors.length - 60} 条省略`);
  process.exit(1);
}
console.log('✅ 标题 / 描述 / OG / Twitter / JSON-LD 结构检查通过');