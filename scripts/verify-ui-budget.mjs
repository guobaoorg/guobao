// 全站体积预算与体验门禁检查：HTML 首包、JS/CSS 体积、非地图页不加载 Leaflet、新路由与数据文件存在
// 用法：node scripts/verify-ui-budget.mjs（需先 npm run build）
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const KB = 1024;

if (!fs.existsSync(DIST)) {
  console.error('❌ dist/ 不存在，请先运行 npm run build');
  process.exit(1);
}

const rows = [];
const failures = [];

function gzipSize(buf) {
  try { return zlib.gzipSync(buf, { level: 6 }).length; } catch { return 0; }
}
function statFile(rel) {
  const full = path.join(DIST, rel);
  if (!fs.existsSync(full)) return null;
  const buf = fs.readFileSync(full);
  return { rel, raw: buf.length, gzip: gzipSize(buf), buf };
}
function checkHtml(label, rel, maxKB) {
  const st = statFile(rel);
  if (!st) {
    rows.push(`| ${label} | \`${rel}\` | 缺失 | — | ≤ ${maxKB} KB | ❌ |`);
    failures.push(`${rel} 缺失`);
    return null;
  }
  const kb = st.raw / KB;
  const ok = kb <= maxKB;
  if (!ok) failures.push(`${rel} ${kb.toFixed(1)}KB 超出预算 ${maxKB}KB`);
  rows.push(`| ${label} | \`${rel}\` | ${kb.toFixed(1)} KB | ${(st.gzip / KB).toFixed(1)} KB | ≤ ${maxKB} KB | ${ok ? '✅' : '❌'} |`);
  return st;
}

// ---- 1. HTML 预算 ----
checkHtml('首页（中文）', 'index.html', 250);
checkHtml('首页（英文）', 'en/index.html', 250);
const ledgerZh = checkHtml('图片台账（中文）', 'image-ledger/index.html', 150);
checkHtml('图片台账（英文）', 'en/image-ledger/index.html', 150);
checkHtml('图片画廊（中文）', 'gallery/index.html', 150);
checkHtml('图片画廊（英文）', 'en/gallery/index.html', 150);
checkHtml('探索页（中文）', 'explore/index.html', 150);
checkHtml('探索页（英文）', 'en/explore/index.html', 150);
checkHtml('省份列表（山西）', 'province/shanxi/index.html', 150);
checkHtml('搜索页（中文）', 'search/index.html', 150);

function firstMatch(dir, re) {
  if (!fs.existsSync(dir)) return null;
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const st = fs.statSync(full);
    if (st.isDirectory()) {
      const found = firstMatch(full, re);
      if (found) return found;
    } else if (re.test(name)) return full;
  }
  return null;
}
function checkFirstHtml(label, dir, maxKB) {
  const found = firstMatch(path.join(DIST, dir), /^index\.html$/);
  if (!found) {
    rows.push(`| ${label} | — | 缺失 | — | ≤ ${maxKB} KB | ❌ |`);
    failures.push(`${dir} 下未找到 HTML`);
    return;
  }
  const rel = path.relative(DIST, found).replace(/\\/g, '/');
  checkHtml(label, rel, maxKB);
}
checkFirstHtml('代表详情页（文物）', 'relics', 150);
checkFirstHtml('代表详情页（建筑）', 'building', 150);
checkFirstHtml('代表详情页（路线）', 'trail', 150);

// ---- 2. JS / CSS 资产体积 ----
const assetsDir = path.join(DIST, '_astro');
const jsFiles = [];
const cssFiles = [];
if (fs.existsSync(assetsDir)) {
  for (const name of fs.readdirSync(assetsDir)) {
    const full = path.join(assetsDir, name);
    if (!fs.statSync(full).isFile()) continue;
    const buf = fs.readFileSync(full);
    const item = { name, raw: buf.length, gzip: gzipSize(buf) };
    if (name.endsWith('.js')) jsFiles.push(item);
    else if (name.endsWith('.css')) cssFiles.push(item);
  }
}
jsFiles.sort((a, b) => b.raw - a.raw);
cssFiles.sort((a, b) => b.raw - a.raw);
const totalJsGzip = jsFiles.reduce((s, f) => s + f.gzip, 0);
const totalCssGzip = cssFiles.reduce((s, f) => s + f.gzip, 0);

// ---- 3. 非地图页不加载 Leaflet CSS（BaseLayout 不再全局引入） ----
const home = statFile('index.html');
if (home) {
  const text = home.buf.toString('utf8');
  const hasLeaflet = /leaflet[^"')\s]*\.css/i.test(text);
  rows.push(`| 首页是否引用 Leaflet CSS | \`index.html\` | ${hasLeaflet ? '引用了' : '未引用'} | — | 未引用 | ${hasLeaflet ? '❌' : '✅'} |`);
  if (hasLeaflet) failures.push('首页 HTML 仍引用 leaflet CSS');
}
const mapHtml = statFile('map/index.html');
if (mapHtml) {
  const text = mapHtml.buf.toString('utf8');
  const hrefs = [...text.matchAll(/href="([^"]+\.css)"/g)].map((m) => m[1]);
  const hasLeaflet = hrefs.some((href) => {
    const f = path.join(DIST, href.replace(/^\//, ''));
    return fs.existsSync(f) && fs.readFileSync(f, 'utf8').includes('.leaflet-pane');
  });
  rows.push(`| 地图页是否加载 Leaflet 样式 | \`map/index.html\` 引用的 CSS | ${hasLeaflet ? '已包含 Leaflet 样式' : '未包含'} | — | 已包含 | ${hasLeaflet ? '✅' : '❌'} |`);
  if (!hasLeaflet) failures.push('地图页未加载 Leaflet 样式（marker/popup 将错位）');
}

// ---- 4. 关键数据文件与路由存在 ----
const mustExist = [
  'data/home-zh.json', 'data/home-en.json', 'data/gallery-zh.json', 'data/gallery-en.json',
  'data/map-zh.json', 'data/map-en.json', 'data/image-ledger.json', 'data/coordinates.enc.json',
  'search-index/meta.json', 'search-index.json', 'sw.js', 'icons/sprite.svg', 'favicon.svg', 'manifest.json',
  'explore/index.html', 'en/explore/index.html', 'offline/index.html', 'en/offline/index.html',
];
const missing = mustExist.filter((rel) => !fs.existsSync(path.join(DIST, rel)));
if (missing.length) failures.push(`缺少关键文件：${missing.join(', ')}`);

// ---- 5. 报告 ----
const lines = [];
lines.push('# UI 体积预算报告（verify:ui-budget）');
lines.push('');
lines.push(`生成时间：${new Date().toISOString()}`);
lines.push('');
lines.push('## HTML 首包体积');
lines.push('');
lines.push('| 页面 | 文件 | 原始大小 | gzip | 预算 | 结果 |');
lines.push('|---|---|---:|---:|---:|:---:|');
lines.push(...rows);
lines.push('');
lines.push('## JS / CSS 资产（dist/_astro）');
lines.push('');
lines.push(`- JS 文件数：${jsFiles.length}，合计 gzip ${(totalJsGzip / KB).toFixed(1)} KB`);
lines.push(`- CSS 文件数：${cssFiles.length}，合计 gzip ${(totalCssGzip / KB).toFixed(1)} KB`);
lines.push('');
lines.push('| 类型 | 文件 | 原始大小 | gzip |');
lines.push('|---|---|---:|---:|');
for (const f of jsFiles.slice(0, 12)) lines.push(`| JS | \`${f.name}\` | ${(f.raw / KB).toFixed(1)} KB | ${(f.gzip / KB).toFixed(1)} KB |`);
for (const f of cssFiles.slice(0, 8)) lines.push(`| CSS | \`${f.name}\` | ${(f.raw / KB).toFixed(1)} KB | ${(f.gzip / KB).toFixed(1)} KB |`);
lines.push('');
lines.push('## 关键文件检查');
lines.push('');
lines.push(missing.length ? `- ❌ 缺失：${missing.join(', ')}` : `- ✅ ${mustExist.length} 个关键文件/路由全部存在`);
lines.push('');
lines.push('## 结论');
lines.push('');
if (failures.length) {
  lines.push(`❌ 未通过 ${failures.length} 项：`);
  for (const f of failures) lines.push(`- ${f}`);
} else {
  lines.push('✅ 全部预算与关键文件检查通过');
}
lines.push('');

const reportDir = path.join(ROOT, 'reports');
fs.mkdirSync(reportDir, { recursive: true });
fs.writeFileSync(path.join(reportDir, 'ui-budget.md'), lines.join('\n'), 'utf8');
console.log(lines.join('\n'));

if (failures.length) process.exit(1);
process.exit(0);