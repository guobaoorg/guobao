#!/usr/bin/env node
// ============================================================
// 构建 8 个三级域名分站（4 个内容分站 + 4 个图片分站）
// 从已生成的 dist/ 派生，不重新跑 Astro：
//   sites.guobao.org     <- dist/building + dist/en/building
//   relics.guobao.org    <- dist/relics + dist/en/relics
//   nature.guobao.org    <- dist/nature + dist/en/nature
//   craft.guobao.org     <- dist/craft + dist/en/craft
//   {theme}img.guobao.org <- manifest 图片瀑布流 + 对应主题图片文件
//
// 分站内部链接规则：
//   - 本分站对应 section 的链接去掉 section 前缀，成为分站根路径
//   - 其他站内链接指向主站（默认 https://test.guobao.org）
//   - 图片文件不复制进内容分站，统一指向 {theme}img.guobao.org
// 输出目录：.deploy/subsites/<repo>/
// ============================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const OUT_ROOT = path.join(ROOT, '.deploy', 'subsites');
const MAIN_ORIGIN = (process.env.SUBSITE_MAIN_ORIGIN || 'https://test.guobao.org').replace(/\/$/, '');

// 动态统计文物条目（国内禁出 + 海外馆藏）
const relicCounts = (() => {
  const dir = path.join(ROOT, 'src/content/zh/relics');
  let total = 0, overseas = 0;
  if (fs.existsSync(dir)) {
    for (const f of fs.readdirSync(dir)) {
      if (!f.endsWith('.md')) continue;
      const txt = fs.readFileSync(path.join(dir, f), 'utf8');
      total++;
      if (/^collectionType:\s*["']?overseas/m.test(txt)) overseas++;
    }
  }
  return { total, overseas, domestic: total - overseas };
})();

const CONTENT_SITES = [
  {
    key: 'sites',
    prefix: 'building',
    host: 'sites.guobao.org',
    label: '国保建筑',
    labelEn: 'Heritage Sites',
    desc: '全国重点文物保护单位 5,469 处：古建筑、古遗址、古墓葬、石窟寺及石刻、近现代重要史迹与代表性建筑。',
    descEn: '5,469 Major Historical and Cultural Sites Protected at the National Level across China.',
  },
  {
    key: 'relics',
    prefix: 'relics',
    host: 'relics.guobao.org',
    label: '国宝文物',
    labelEn: 'National Treasures',
    desc: `${relicCounts.total} 件馆藏文物：国内禁出文物 ${relicCounts.domestic} 件 + 海外博物馆馆藏 ${relicCounts.overseas} 件，涵盖青铜、陶瓷、书画、玉器、织绣等。`,
    descEn: `${relicCounts.total} treasures — ${relicCounts.domestic} domestic relics restricted from export and ${relicCounts.overseas} Chinese masterpieces in museums worldwide, spanning bronzes, ceramics, painting, jade and textiles.`,
  },
  {
    key: 'nature',
    prefix: 'nature',
    host: 'nature.guobao.org',
    label: '国宝自然',
    labelEn: 'Natural Heritage',
    desc: '100 种旗舰物种与珍稀古树：国家公园、世界自然遗产与一级保护动植物。',
    descEn: '100 flagship species and ancient trees of China — national parks, World Natural Heritage and first-class protected wildlife.',
  },
  {
    key: 'craft',
    prefix: 'craft',
    host: 'craft.guobao.org',
    label: '国宝技艺',
    labelEn: 'Living Heritage',
    desc: '300 项国家级非物质文化遗产：传统技艺、表演艺术、乐器、茶酒与节庆民俗。',
    descEn: '300 national intangible cultural heritage traditions — crafts, performing arts, music, tea and festival culture.',
  },
];

const IMAGE_SITES = [
  { key: 'sitesimg', theme: 'sites', host: 'sitesimg.guobao.org', label: '建筑影像', labelEn: 'Heritage Site Images' },
  { key: 'relicsimg', theme: 'relics', host: 'relicsimg.guobao.org', label: '文物影像', labelEn: 'Relic Images' },
  { key: 'natureimg', theme: 'nature', host: 'natureimg.guobao.org', label: '自然影像', labelEn: 'Nature Images' },
  { key: 'craftimg', theme: 'craft', host: 'craftimg.guobao.org', label: '非遗影像', labelEn: 'Craft Images' },
];

function rmrf(p) {
  fs.rmSync(p, { recursive: true, force: true });
}
// 清空输出目录但保留 .git（用于增量重推到已部署仓库，避免重复上传大文件）
function prepareOut(out) {
  const gitTmp = `${out}.git-tmp`;
  const gitDir = path.join(out, '.git');
  let hadGit = false;
  if (fs.existsSync(gitDir)) {
    rmrf(gitTmp);
    fs.renameSync(gitDir, gitTmp);
    hadGit = true;
  }
  rmrf(out);
  ensure(out);
  if (hadGit) fs.renameSync(gitTmp, gitDir);
}
function ensure(p) {
  fs.mkdirSync(p, { recursive: true });
}
function write(p, content) {
  ensure(path.dirname(p));
  fs.writeFileSync(p, content);
}
function copyDir(src, dest) {
  if (!fs.existsSync(src)) return;
  ensure(dest);
  for (const ent of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, ent.name);
    const d = path.join(dest, ent.name);
    if (ent.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}
function walkFiles(dir, base = dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walkFiles(p, base, out);
    else out.push(path.relative(base, p).replace(/\\/g, '/'));
  }
  return out;
}
function escHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
function escXml(s) {
  return escHtml(s).replace(/'/g, '&apos;');
}

// ---------- content subsites ----------

function rewriteHtml(html, cfg) {
  const { prefix, host } = cfg;
  const pZh = `/${prefix}`;
  const pEn = `/en/${prefix}`;

  function localPath(pathname) {
    if (pathname === pZh || pathname === `${pZh}/`) return '/';
    if (pathname.startsWith(`${pZh}/`)) {
      const rest = pathname.slice(pZh.length);
      return rest === '/' ? '/' : rest;
    }
    if (pathname === pEn || pathname === `${pEn}/`) return '/en/';
    if (pathname.startsWith(`${pEn}/`)) {
      const rest = pathname.slice(pEn.length);
      return `/en${rest === '/' ? '/' : rest}`;
    }
    return null;
  }

  function mapGuobaoAbs(rawPath) {
    const raw = rawPath || '/';
    const m = raw.match(/^([^?#]*)(.*)$/);
    const pathname = m[1] || '/';
    const suffix = m[2] || '';
    const lp = localPath(pathname);
    if (lp !== null) return `https://${host}${lp}${suffix}`;
    if (pathname.startsWith('/images/')) {
      const mm = pathname.match(/^\/images\/([^/]+)\//);
      if (mm) return `https://${mm[1]}img.guobao.org${pathname}${suffix}`;
      return `https://${host}${pathname}${suffix}`;
    }
    if (
      pathname.startsWith('/og/') ||
      pathname.startsWith('/_astro/') ||
      pathname === '/manifest.json' ||
      pathname === '/robots.txt'
    ) {
      return `https://${host}${pathname}${suffix}`;
    }
    return MAIN_ORIGIN + pathname + suffix;
  }

  // 1) 主站绝对 URL（guobao.org / test.guobao.org）→ 分站或主站
  html = html.replace(/https:\/\/(?:www\.)?guobao\.org(\/[^"'\s<>)]*)?/g, (_m, p) => mapGuobaoAbs(p || '/'));
  // 本地 dist 若是按 test 域名构建也兼容
  html = html.replace(/https:\/\/test\.guobao\.org(\/[^"'\s<>)]*)?/g, (_m, p) => mapGuobaoAbs(p || '/'));

  // 2) 图片一律走对应主题图片分站
  html = html.replace(/\/images\/(relics|nature|craft|sites)\//g, (_m, t) => `https://${t}img.guobao.org/images/${t}/`);

  // 3) 根相对链接：本 section 本地化；静态资源保留；其余指向主站
  html = html.replace(/\b(href|action|src)="(\/[^"]*)"/g, (full, attr, val) => {
    if (val.startsWith('//')) return full;
    const m = val.match(/^([^?#]*)(.*)$/);
    const pathname = m[1] || '/';
    const suffix = m[2] || '';
    const lp = localPath(pathname);
    if (lp !== null) return `${attr}="${lp}${suffix}"`;
    if (
      pathname.startsWith('/_astro/') ||
      pathname.startsWith('/og/') ||
      pathname === '/manifest.json' ||
      pathname === '/robots.txt'
    ) {
      return full;
    }
    return `${attr}="${MAIN_ORIGIN}${pathname}${suffix}"`;
  });

  return html;
}

function makeManifest(cfg) {
  let src;
  try {
    src = JSON.parse(fs.readFileSync(path.join(DIST, 'manifest.json'), 'utf8'));
  } catch {
    src = {};
  }
  return {
    ...src,
    name: `国宝地图 · ${cfg.label}`,
    short_name: cfg.label,
    description: `${cfg.desc} ${cfg.descEn}`,
    start_url: '/',
    scope: '/',
  };
}

function makeSitemap(host, pagePaths) {
  const urls = [...new Set(pagePaths)]
    .sort()
    .map((p) => `  <url><loc>https://${host}${escXml(p)}</loc></url>`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

function make404(cfg) {
  const { host, label, labelEn } = cfg;
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>页面未找到 · ${escHtml(label)} · 国宝地图</title>
<meta name="robots" content="noindex">
<style>
  :root { color-scheme: light dark; --bg:#FAF8F3; --card:#FDFCFA; --text:#2D2416; --muted:#756855; --accent:#B22222; --border:#E5E0D5; }
  @media (prefers-color-scheme: dark) { :root { --bg:#16120C; --card:#211C15; --text:#F5EFE6; --muted:#8b949e; --accent:#E05252; --border:#332C22; } }
  body { margin:0; min-height:100vh; display:grid; place-items:center; background:var(--bg); color:var(--text); font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif; padding:1.5rem; }
  main { max-width:560px; text-align:center; background:var(--card); border:1px solid var(--border); border-radius:16px; padding:2.5rem 2rem; }
  .code { font-size:4rem; font-weight:800; color:var(--accent); line-height:1; margin-bottom:.75rem; }
  h1 { font-size:1.5rem; margin:.25rem 0 .5rem; }
  p { color:var(--muted); line-height:1.7; margin:.35rem 0 1.25rem; }
  .actions { display:flex; flex-wrap:wrap; gap:.75rem; justify-content:center; }
  a.btn { padding:.65rem 1.1rem; border-radius:999px; text-decoration:none; background:var(--accent); color:#fff; font-weight:600; font-size:.9rem; }
  a.btn.ghost { background:transparent; color:var(--text); border:1px solid var(--border); }
  @media (prefers-color-scheme: dark) { a.btn { color:#16120C; } }
</style>
</head>
<body>
<main>
  <div class="code">404</div>
  <h1>这个页面不在这座分站上</h1>
  <p>Page not found on ${escHtml(labelEn)}.<br>你可以回到${escHtml(label)}首页，或前往国宝地图主站继续浏览。</p>
  <div class="actions">
    <a class="btn" href="https://${escHtml(host)}/">${escHtml(label)}首页</a>
    <a class="btn ghost" href="${escHtml(MAIN_ORIGIN)}/">前往国宝地图主站</a>
  </div>
</main>
</body>
</html>
`;
}

function buildContentSite(cfg) {
  const out = path.join(OUT_ROOT, cfg.key);
  prepareOut(out);
  ensure(out);
  const sectionZh = path.join(DIST, cfg.prefix);
  const sectionEn = path.join(DIST, 'en', cfg.prefix);
  if (!fs.existsSync(sectionZh)) throw new Error(`缺少 dist/${cfg.prefix}`);

  copyDir(path.join(DIST, '_astro'), path.join(out, '_astro'));
  copyDir(path.join(DIST, 'og'), path.join(out, 'og'));

  const pageUrls = [];
  let htmlCount = 0;

  function processSection(srcDir, destDir, relPrefix) {
    const files = walkFiles(srcDir);
    for (const rel of files) {
      const src = path.join(srcDir, rel);
      const dest = path.join(destDir, rel);
      ensure(path.dirname(dest));
      if (rel.endsWith('.html')) {
        htmlCount++;
        let html = fs.readFileSync(src, 'utf8');
        html = rewriteHtml(html, cfg);
        if (html.includes('https://guobao.org') || html.includes('https://www.guobao.org')) {
          throw new Error(`rewrite 残留 guobao.org：${cfg.key}/${rel}`);
        }
        fs.writeFileSync(dest, html);
        const dir = path.posix.dirname(rel);
        const urlPath = rel === 'index.html' ? (relPrefix ? `/${relPrefix}/` : '/') : `/${dir === '.' ? '' : dir + '/'}`;
        pageUrls.push(urlPath);
      } else {
        fs.copyFileSync(src, dest);
      }
    }
  }
  processSection(sectionZh, out, '');
  processSection(sectionEn, path.join(out, 'en'), 'en');

  write(path.join(out, 'manifest.json'), JSON.stringify(makeManifest(cfg), null, 2) + '\n');
  write(path.join(out, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: https://${cfg.host}/sitemap.xml\n`);
  write(path.join(out, 'sitemap.xml'), makeSitemap(cfg.host, pageUrls));
  write(path.join(out, '404.html'), make404(cfg));
  write(path.join(out, 'CNAME'), cfg.host + '\n');
  write(path.join(out, '.nojekyll'), '');
  return { key: cfg.key, host: cfg.host, pages: htmlCount, urls: pageUrls.length };
}

// ---------- image subsites ----------

function pickDisplayVariant(im) {
  const variants = (im.variants || []).slice().sort((a, b) => (a.width || 0) - (b.width || 0));
  if (!variants.length) return null;
  const max800 = variants.filter((v) => (v.width || Infinity) <= 800);
  if (max800.length) return max800[max800.length - 1];
  return variants[0];
}
function publicImageUrl(p) {
  return '/' + String(p).replace(/^\/+/, '').replace(/^public\//, '');
}

const IMG_CSS = `
:root { color-scheme: light; --bg:#FAF8F3; --card:#FDFCFA; --text:#2D2416; --muted:#756855; --accent:#B22222; --accent-soft:#FDE8E8; --border:#E5E0D5; --chip:#F1ECE2; }
html[data-theme="dark"] { color-scheme: dark; --bg:#16120C; --card:#211C15; --text:#F5EFE6; --muted:#94a3b8; --accent:#F08A7E; --accent-soft:#3a211f; --border:#332C22; --chip:#2a241c; }
* { box-sizing:border-box; }
html { scroll-behavior:smooth; }
body { margin:0; background:var(--bg); color:var(--text); font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif; line-height:1.6; }
a { color:var(--accent); }
.skip { position:absolute; left:-999px; top:0; background:var(--accent); color:#fff; padding:.5rem .9rem; border-radius:0 0 8px 0; z-index:100; }
.skip:focus { left:0; }
.site-header { position:sticky; top:0; z-index:50; background:color-mix(in srgb, var(--bg) 92%, transparent); backdrop-filter:blur(12px); border-bottom:1px solid var(--border); }
.header-inner { max-width:1440px; margin:0 auto; padding:.65rem 1.25rem; display:flex; align-items:center; gap:.75rem; flex-wrap:wrap; }
.brand { display:flex; align-items:center; gap:.45rem; font-weight:800; font-size:1.02rem; color:var(--text); text-decoration:none; margin-right:auto; }
.brand span.ico { font-size:1.2rem; }
.brand small { font-weight:500; color:var(--muted); font-size:.76rem; margin-left:.25rem; }
.header-nav { display:flex; gap:.25rem; flex-wrap:wrap; align-items:center; }
.header-nav a { color:var(--muted); text-decoration:none; font-size:.82rem; padding:.35rem .6rem; border-radius:999px; white-space:nowrap; }
.header-nav a:hover { color:var(--text); background:var(--chip); }
.header-nav a.current { background:var(--accent-soft); color:var(--accent); font-weight:700; }
.theme-btn { border:1px solid var(--border); background:var(--card); color:var(--text); width:36px; height:36px; border-radius:50%; cursor:pointer; font-size:1rem; }
.hero { max-width:1440px; margin:0 auto; padding:2.25rem 1.25rem 1rem; }
.hero .eyebrow { display:inline-block; font-size:.72rem; letter-spacing:.08em; text-transform:uppercase; font-weight:700; color:var(--accent); background:var(--accent-soft); padding:.25rem .65rem; border-radius:999px; margin-bottom:.6rem; }
.hero h1 { font-size:clamp(1.7rem,3.6vw,2.6rem); line-height:1.2; margin:.1rem 0 .35rem; letter-spacing:-.01em; }
.hero .en { color:var(--muted); font-size:1rem; margin:0 0 .6rem; }
.hero .desc { color:var(--muted); max-width:820px; font-size:.92rem; margin:0; }
.hero .note { margin-top:.7rem; font-size:.78rem; color:var(--muted); }
.toolbar { max-width:1440px; margin:1rem auto 0; padding:0 1.25rem; display:flex; gap:.75rem; align-items:center; flex-wrap:wrap; }
.search-wrap { flex:1; min-width:220px; position:relative; }
.search-wrap input { width:100%; padding:.65rem 1rem .65rem 2.25rem; border-radius:999px; border:1px solid var(--border); background:var(--card); color:var(--text); font-size:.9rem; outline:none; }
.search-wrap input:focus { border-color:var(--accent); box-shadow:0 0 0 3px color-mix(in srgb, var(--accent) 18%, transparent); }
.search-wrap::before { content:"🔍"; position:absolute; left:.8rem; top:50%; transform:translateY(-50%); font-size:.85rem; opacity:.75; }
.count { font-size:.82rem; color:var(--muted); white-space:nowrap; }
.gallery { max-width:1440px; margin:1.25rem auto 0; padding:0 1.25rem 3rem; columns:4 250px; column-gap:1rem; }
.card { break-inside:avoid; margin:0 0 1rem; background:var(--card); border:1px solid var(--border); border-radius:14px; overflow:hidden; box-shadow:0 1px 2px rgba(0,0,0,.03); }
.card[hidden] { display:none; }
.card__media { display:block; background:var(--chip); line-height:0; }
.card__media img { display:block; width:100%; height:auto; }
.card__body { padding:.75rem .85rem .8rem; }
.card__badge { display:inline-block; font-size:.66rem; font-weight:700; color:#8b5a00; background:#fef3e2; border:1px solid #f0d9b5; padding:.1rem .45rem; border-radius:999px; margin-bottom:.35rem; }
html[data-theme="dark"] .card__badge { color:#f2c879; background:#33260d; border-color:#5a451a; }
.card__title { font-size:.92rem; font-weight:700; margin:0 0 .15rem; line-height:1.45; }
.card__title-en { font-size:.76rem; color:var(--muted); margin:0 0 .45rem; line-height:1.4; }
.card__caption { font-size:.72rem; color:var(--muted); margin:0 0 .45rem; line-height:1.5; }
.card__meta { font-size:.72rem; color:var(--muted); margin:0 0 .5rem; line-height:1.5; word-break:break-word; }
.card__meta a { color:var(--muted); text-decoration:underline; text-underline-offset:2px; }
.card__links { display:flex; flex-wrap:wrap; gap:.35rem .75rem; font-size:.76rem; }
.card__links a { text-decoration:none; font-weight:600; }
.card__links a:hover { text-decoration:underline; }
details { margin-top:.55rem; font-size:.72rem; color:var(--muted); }
details summary { cursor:pointer; user-select:none; }
.variants { display:flex; flex-wrap:wrap; gap:.35rem; margin-top:.4rem; }
.variants a { border:1px solid var(--border); border-radius:999px; padding:.15rem .5rem; text-decoration:none; font-size:.68rem; color:var(--text); background:var(--bg); }
.empty-state { max-width:760px; margin:2rem auto 4rem; padding:2rem 1.5rem; background:var(--card); border:1px solid var(--border); border-radius:16px; text-align:center; }
.empty-state .big { font-size:2.4rem; margin-bottom:.5rem; }
.empty-state h2 { margin:.2rem 0 .6rem; font-size:1.2rem; }
.empty-state p { color:var(--muted); font-size:.9rem; margin:.4rem auto; max-width:560px; }
.empty-state .actions { display:flex; gap:.6rem; justify-content:center; flex-wrap:wrap; margin-top:1rem; }
.btn { display:inline-block; padding:.55rem 1rem; border-radius:999px; font-size:.85rem; font-weight:700; text-decoration:none; background:var(--accent); color:#fff; }
html[data-theme="dark"] .btn { color:#16120C; }
.btn.ghost { background:transparent; color:var(--text); border:1px solid var(--border); }
footer { border-top:1px solid var(--border); padding:1.5rem 1.25rem 2.2rem; color:var(--muted); font-size:.78rem; text-align:center; }
footer a { color:var(--muted); }
@media (max-width:720px) { .header-inner { padding:.55rem .9rem; } .header-nav a { padding:.3rem .45rem; font-size:.78rem; } .gallery { columns:2 150px; column-gap:.7rem; padding:0 .9rem 2.4rem; } .card { margin-bottom:.7rem; border-radius:11px; } .hero { padding:1.5rem .9rem .5rem; } .toolbar { padding:0 .9rem; } }
@media (max-width:420px) { .gallery { columns:1; } }
`;

const THEME_INIT = `(function(){try{var s=localStorage.getItem('guobao_theme');var d=s?s==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.setAttribute('data-theme',d?'dark':'light');}catch(e){}})();`;

function imageSubsiteNav(currentKey) {
  return [
    ['https://test.guobao.org/', '主站', 'Home'],
    ['https://sites.guobao.org/', '古建', 'Sites'],
    ['https://relics.guobao.org/', '文物', 'Relics'],
    ['https://nature.guobao.org/', '自然', 'Nature'],
    ['https://craft.guobao.org/', '非遗', 'Craft'],
    ['https://relicsimg.guobao.org/', '文物影像', 'Relic Images'],
    ['https://natureimg.guobao.org/', '自然影像', 'Nature Images'],
    ['https://craftimg.guobao.org/', '非遗影像', 'Craft Images'],
    ['https://sitesimg.guobao.org/', '建筑影像', 'Site Images'],
  ]
    .map(([href, zh, en]) => `<a href="${href}"${href.includes(`//${currentKey}.`)?' class="current" aria-current="page"':''}>${zh}</a>`)
    .join('');
}

function imageSiteShell({ key, host, title, description, body, extraScript = '' }) {
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escHtml(title)}</title>
<meta name="description" content="${escHtml(description)}">
<link rel="canonical" href="https://${escHtml(host)}/">
<meta property="og:title" content="${escHtml(title)}">
<meta property="og:description" content="${escHtml(description)}">
<meta property="og:type" content="website">
<meta property="og:url" content="https://${escHtml(host)}/">
<meta property="og:site_name" content="国宝地图">
<meta name="theme-color" content="#B22222">
<style>${IMG_CSS}</style>
<script>${THEME_INIT}</script>
</head>
<body>
<a class="skip" href="#mainContent">跳到主要内容</a>
<header class="site-header">
  <div class="header-inner">
    <a class="brand" href="https://${escHtml(host)}/"><span class="ico">🖼️</span>国保影像<small>Guobao Images</small></a>
    <nav class="header-nav" aria-label="影像分站导航">${imageSubsiteNav(key)}</nav>
    <button class="theme-btn" id="themeToggle" type="button" aria-label="切换明暗主题">🌓</button>
  </div>
</header>
${body}
<footer>
  图片版权归原作者所有，均按各图标注的许可协议（CC BY / CC BY-SA / 公有领域等）使用；署名与原始来源见每张图片卡片。<br>
  <a href="https://test.guobao.org/gallery/">国宝地图总画廊</a> · <a href="https://test.guobao.org/">国宝地图主站</a> · <a href="https://test.guobao.org/map/">全国国宝地图</a>
</footer>
<script>
(function(){var b=document.getElementById('themeToggle');if(b){b.addEventListener('click',function(){var d=document.documentElement.getAttribute('data-theme')==='dark'?'light':'dark';document.documentElement.setAttribute('data-theme',d);try{localStorage.setItem('guobao_theme',d);}catch(e){}});}})();
${extraScript}
</script>
</body>
</html>
`;
}

function getItemTitle(theme, itemId, lang) {
  try {
    const p = path.join(ROOT, 'src', 'content', lang, theme, `${itemId}.md`);
    const fm = matter(fs.readFileSync(p, 'utf8')).data || {};
    return String(fm.name || fm.title || '').trim();
  } catch {
    return '';
  }
}
function cleanCaption(raw, itemName, itemNameEn) {
  let d = String(raw || '').trim();
  if (!d) return '';
  if (/同类题材参考图|Category reference image/i.test(d)) return '';
  if (/^与「/.test(d)) return '';
  d = d.replace(/\.(jpe?g|png|webp)$/i, '').trim();
  if (!d || d === itemName || (itemNameEn && d === itemNameEn)) return '';
  return d;
}

function buildImageSite(cfg, allImages) {
  const out = path.join(OUT_ROOT, cfg.key);
  prepareOut(out);
  ensure(out);
  const { key, theme, host, label, labelEn } = cfg;

  const images = allImages.filter((im) => (im.itemSite || '') === theme);
  const srcImgDir = path.join(DIST, 'images', theme);
  let fileCount = 0;
  if (fs.existsSync(srcImgDir)) {
    copyDir(srcImgDir, path.join(out, 'images', theme));
    fileCount = walkFiles(path.join(out, 'images', theme)).length;
  }

  let body = '';
  if (images.length) {
    const cards = images
      .map((im) => {
        const variant = pickDisplayVariant(im);
        const src = variant ? publicImageUrl(variant.path) : publicImageUrl(im.localPath);
        const w = variant?.width || im.width || 800;
        const h = variant && im.width ? Math.round((im.height || 600) * variant.width / im.width) : im.height || 600;
        const zhRaw = im.description || im.name || im.id;
        const enRaw = im.descriptionEn || '';
        const itemZh = getItemTitle(theme, im.itemId, 'zh') || zhRaw;
        const itemEn = getItemTitle(theme, im.itemId, 'en') || enRaw;
        const capZh = cleanCaption(zhRaw, itemZh, itemEn);
        const capEn = cleanCaption(enRaw, itemZh, itemEn);
        const isRef = /同类题材参考图|Category reference image/i.test(zhRaw + ' ' + enRaw);
        const detailZh = `https://${theme}.guobao.org/${im.itemId}/`;
        const detailEn = `https://${theme}.guobao.org/en/${im.itemId}/`;
        const searchText = `${itemZh} ${itemEn} ${capZh} ${capEn} ${im.author || ''} ${im.license || ''} ${im.itemId || ''}`.toLowerCase();
        const variants = (im.variants || [])
          .slice()
          .sort((a, b) => (a.width || 0) - (b.width || 0))
          .map((v) => `<a href="${escHtml(publicImageUrl(v.path))}" download target="_blank" rel="noopener">${v.width}w WebP</a>`)
          .join('');
        const orig = im.localPath
          ? `<a href="${escHtml(publicImageUrl(im.localPath))}" download target="_blank" rel="noopener">原图 ${escHtml(im.width || '')}×${escHtml(im.height || '')}</a>`
          : '';
        return `<article class="card" data-search="${escHtml(searchText)}">
  <a class="card__media" href="${escHtml(detailZh)}" aria-label="${escHtml(itemZh)}">
    <img src="${escHtml(src)}" alt="${escHtml(itemZh + (itemEn ? ' — ' + itemEn : ''))}" width="${w}" height="${h}" loading="lazy" decoding="async">
  </a>
  <div class="card__body">
    ${isRef ? '<span class="card__badge">同类题材参考图 · Reference image</span>' : ''}
    <h2 class="card__title">${escHtml(itemZh)}</h2>
    ${itemEn && itemEn !== itemZh ? `<p class="card__title-en">${escHtml(itemEn)}</p>` : ''}
    ${capZh || capEn ? `<p class="card__caption">${escHtml([capZh, capEn && capEn !== capZh ? capEn : ''].filter(Boolean).join(' · '))}</p>` : ''}
    <p class="card__meta">${escHtml(im.author || 'Unknown')} · <a href="${escHtml(im.licenseUrl || '#')}" target="_blank" rel="noopener license">${escHtml(im.license || '')}</a>${im.source ? ` · ${escHtml(im.source)}` : ''}</p>
    <div class="card__links">
      <a href="${escHtml(detailZh)}">查看中文条目 →</a>
      <a href="${escHtml(detailEn)}">English entry →</a>
      ${im.sourcePage ? `<a href="${escHtml(im.sourcePage)}" target="_blank" rel="noopener">原始来源 ↗</a>` : ''}
    </div>
    <details>
      <summary>下载 · Download</summary>
      <div class="variants">${variants}${orig}</div>
    </details>
  </div>
</article>`;
      })
      .join('\n');

    body = `<main id="mainContent">
  <section class="hero">
    <span class="eyebrow">Guobao Images · ${escHtml(labelEn)}</span>
    <h1>${escHtml(label)}</h1>
    <p class="en">${escHtml(labelEn)}</p>
    <p class="desc">收录 ${images.length} 张已核验可免费商用的图片：全部标注作者、许可协议与原始来源页，并提供多尺寸 WebP 下载。点击图片可前往对应的国宝地图分站条目。</p>
    <p class="note">图片均为免费商用许可（CC BY / CC BY-SA / CC0 / Public Domain）；标注“同类题材参考图”者为该门类参考影像，非该条目专属实拍。</p>
  </section>
  <div class="toolbar">
    <div class="search-wrap"><label for="imgSearch" class="sr-only" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">搜索图片</label><input id="imgSearch" type="search" placeholder="搜索图片、条目、作者或许可…" autocomplete="off"></div>
    <span class="count" id="imgCount">共 ${images.length} 张</span>
  </div>
  <section class="gallery" id="imgGallery" aria-label="${escHtml(label)}列表">
${cards}
  </section>
  <div class="empty-state" id="imgEmpty" hidden>
    <div class="big">🔍</div>
    <h2>没有找到匹配的图片</h2>
    <p>换个关键词试试，或清空搜索查看全部 ${images.length} 张图片。</p>
  </div>
</main>`;
  } else {
    body = `<main id="mainContent">
  <section class="hero">
    <span class="eyebrow">Guobao Images · ${escHtml(labelEn)}</span>
    <h1>${escHtml(label)}</h1>
    <p class="en">${escHtml(labelEn)}</p>
    <p class="desc">国保建筑影像分站已就绪。建筑影像采集与版权核验正在进行，首批可免费商用的建筑图片上线后将在此以瀑布流展示，并逐张标注作者、许可与来源。</p>
  </section>
  <div class="empty-state">
    <div class="big">🏛️</div>
    <h2>建筑影像正在整理中</h2>
    <p>当前可前往国保建筑分站浏览 5,469 处全国重点文物保护单位，或到主站画廊查看已上线的 556 张文物、自然与非遗图片。</p>
    <div class="actions">
      <a class="btn" href="https://sites.guobao.org/">前往国保建筑分站</a>
      <a class="btn ghost" href="https://test.guobao.org/gallery/">查看主站画廊</a>
    </div>
  </div>
</main>`;
  }

  const description = images.length
    ? `${label}（${labelEn}）：${images.length} 张国宝地图已核验免费商用图片，附作者、许可与来源。`
    : `国保建筑影像分站（${labelEn}）：建筑影像采集中，可前往国保建筑分站浏览。`;
  const extraScript = images.length
    ? `(function(){var q=document.getElementById('imgSearch'),cards=Array.prototype.slice.call(document.querySelectorAll('.card')),count=document.getElementById('imgCount'),empty=document.getElementById('imgEmpty');if(!q)return;q.addEventListener('input',function(){var s=q.value.trim().toLowerCase(),n=0;cards.forEach(function(c){var hit=!s||(c.getAttribute('data-search')||'').indexOf(s)!==-1;c.hidden=!hit;if(hit)n++;});count.textContent='共 '+n+' 张';if(empty)empty.hidden=n!==0;});})();`
    : '';
  write(path.join(out, 'index.html'), imageSiteShell({ key, host, title: `${label} · ${labelEn} · 国宝地图影像分站`, description, body, extraScript }));
  write(path.join(out, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: https://${host}/sitemap.xml\n`);
  write(path.join(out, 'sitemap.xml'), makeSitemap(host, ['/']));
  write(path.join(out, 'CNAME'), host + '\n');
  write(path.join(out, '.nojekyll'), '');

  // 供复核与第三方使用的公开图片元数据（只保留该主题）
  const publicMeta = images.map((im) => {
    const itemZh = getItemTitle(theme, im.itemId, 'zh') || im.description || im.id;
    const itemEn = getItemTitle(theme, im.itemId, 'en') || im.descriptionEn || '';
    return {
      id: im.id,
      itemId: im.itemId,
      title: itemZh,
      titleEn: itemEn,
      description: cleanCaption(im.description, itemZh, itemEn),
      descriptionEn: cleanCaption(im.descriptionEn, itemZh, itemEn),
      author: im.author,
      license: im.license,
      licenseUrl: im.licenseUrl,
      source: im.source,
      sourcePage: im.sourcePage,
      width: im.width,
      height: im.height,
      files: [...(im.variants || []).map((v) => ({ width: v.width, url: publicImageUrl(v.path) })), ...(im.localPath ? [{ width: im.width, url: publicImageUrl(im.localPath) }] : [])],
    };
  });
  write(path.join(out, 'data', 'images.json'), JSON.stringify({ site: host, theme, generatedAt: new Date().toISOString(), count: images.length, images: publicMeta }, null, 2) + '\n');
  write(
    path.join(out, '404.html'),
    `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>页面未找到 · ${escHtml(label)}</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#FAF8F3;color:#2D2416;font-family:system-ui,-apple-system,"PingFang SC",sans-serif;padding:1.5rem}main{max-width:520px;text-align:center;background:#FDFCFA;border:1px solid #E5E0D5;border-radius:16px;padding:2.5rem 2rem}.code{font-size:4rem;font-weight:800;color:#B22222;line-height:1}h1{font-size:1.4rem;margin:.4rem 0 .6rem}p{color:#756855;line-height:1.7}a{display:inline-block;margin-top:.6rem;padding:.6rem 1.1rem;border-radius:999px;background:#B22222;color:#fff;text-decoration:none;font-weight:700;font-size:.9rem}</style></head><body><main><div class="code">404</div><h1>这个页面不在这座影像分站上</h1><p>回到${escHtml(label)}首页继续浏览。</p><a href="https://${escHtml(host)}/">返回${escHtml(label)}首页</a></main></body></html>\n`
  );

  return { key, host, images: images.length, files: fileCount };
}

// ---------- main ----------

function main() {
  if (!fs.existsSync(DIST)) {
    console.error('缺少 dist/，请先运行 npm run build');
    process.exit(1);
  }
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'image-manifest.json'), 'utf8'));
  const allImages = manifest.images || [];
  fs.mkdirSync(OUT_ROOT, { recursive: true });
  const report = [];
  const only = process.argv.slice(2).filter((a) => !a.startsWith('-'));

  for (const cfg of CONTENT_SITES) {
    if (only.length && !only.includes(cfg.key)) continue;
    const r = buildContentSite(cfg);
    report.push({ type: 'content', ...r });
    console.log(`✓ ${r.host}  pages=${r.pages}`);
  }
  for (const cfg of IMAGE_SITES) {
    if (only.length && !only.includes(cfg.key)) continue;
    const r = buildImageSite(cfg, allImages);
    report.push({ type: 'image', ...r });
    console.log(`✓ ${r.host}  images=${r.images} files=${r.files}`);
  }
  fs.writeFileSync(path.join(OUT_ROOT, 'build-report.json'), JSON.stringify({ generatedAt: new Date().toISOString(), mainOrigin: MAIN_ORIGIN, sites: report }, null, 2) + '\n');
  console.log(`\n8 个分站已生成到 .deploy/subsites/（主站跨站链接指向 ${MAIN_ORIGIN}）`);
}

main();