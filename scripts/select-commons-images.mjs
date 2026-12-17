import fs from 'node:fs';
const ROOT = process.cwd();
const allowed = /^(cc0|public domain|pd|cc by(-sa)?\s*\d(\.\d)?)$/i;
const okMeta = (x) => x && allowed.test(x.license || '') && x.width >= 600 && /image\/(jpeg|png)/.test(x.mime || '') && (x.artist || '').trim().length >= 2;
const stop = new Set(['the','of','and','in','with','a','an','on','for','at','by','from','dynasty','china','chinese','ancient','site','temple','national','heritage']);
const toks = (s) => (String(s).toLowerCase().match(/[a-z0-9]+/g) || []).filter(x => x.length > 1 && !stop.has(x));
function score(item, title, desc = '') {
  const t = `${title} ${desc}`.toLowerCase();
  if (/[\u4e00-\u9fff]/.test(item.zh)) {
    const chunks = []; for (let i = 0; i < item.zh.length - 1; i++) if (/[\u4e00-\u9fff]{2}/.test(item.zh.slice(i, i + 2))) chunks.push(item.zh.slice(i, i + 2));
    return new Set(chunks).size ? [...new Set(chunks)].filter(c => t.includes(c)).length : 0;
  }
  const ts = toks(item.en);
  const hit = [...new Set(ts)].filter(x => t.includes(x)).length;
  return ts.length ? hit / ts.length : 0;
}
const wiki = JSON.parse(fs.readFileSync('data/image-candidates-wiki.json', 'utf8'));
const searches = [
  JSON.parse(fs.readFileSync('data/image-candidates-search.json', 'utf8')),
  JSON.parse(fs.readFileSync('data/image-candidates-commons.json', 'utf8')),
  JSON.parse(fs.readFileSync('data/image-candidates-commons-expanded.json', 'utf8')),
];
const manifest = JSON.parse(fs.readFileSync('data/image-manifest.json', 'utf8'));
const existing = new Set(manifest.images.map(x => `${x.itemSite}/${x.itemId}`));
const usedFiles = new Set(manifest.images.map(x => (x.sourcePage || '').toLowerCase()));
const items = [];
for (const site of ['relics', 'nature', 'craft']) {
  for (const fn of fs.readdirSync(`src/content/zh/${site}`)) if (fn.endsWith('.md')) {
    const slug = fn.slice(0, -3);
    const w = wiki.find(x => x.site === site && x.slug === slug);
    items.push({ site, slug, en: w?.en, zh: w?.zh });
  }
}
const selections = [];
const missing = [];
for (const it of items) {
  const key = `${it.site}/${it.slug}`;
  if (existing.has(key)) continue;
  const cands = [];
  const w = wiki.find(x => x.site === it.site && x.slug === it.slug);
  for (const ww of w?.wiki || []) {
    if (okMeta(ww.meta)) cands.push({ meta: ww.meta, src: 'wikipedia', score: 980 + (ww.meta.width > 1200 ? 10 : 0), title: ww.meta.title });
  }
  for (const srcData of searches) {
    if (srcData === searches[0]) {
      for (const ww of (srcData.results[key] || [])) {
        const files = [ww.file ? ('File:' + ww.file) : null, ...(ww.images || [])].filter(Boolean);
        for (const f of files) {
          const m = srcData.meta[f]; if (!okMeta(m)) continue;
          const sc = score(it, m.title, m.desc || '');
          if (sc >= 0.5) cands.push({ meta: m, src: 'wikipedia-search', score: 800 + sc * 100, title: f });
        }
      }
    } else {
      for (const f of (srcData.results[key] || [])) {
        const m = srcData.meta[f]; if (!okMeta(m)) continue;
        const sc = score(it, m.title, m.desc || '');
        if ((!/[\\u4e00-\\u9fff]/.test(it.zh) && sc >= (srcData === searches[1] ? 0.78 : 0.85)) || (/[\\u4e00-\\u9fff]/.test(it.zh) && sc >= (srcData === searches[1] ? 3 : 4))) cands.push({ meta: m, src: srcData === searches[1] ? 'commons-search' : 'commons-expanded', score: 500 + sc * 100, title: f });
      }
    }
  }
  cands.sort((a, b) => b.score - a.score || (b.meta.width * b.meta.height) - (a.meta.width * a.meta.height));
  const pick = cands.find(c => !usedFiles.has((c.meta.page || c.meta.title || '').toLowerCase()) && (c.meta.width / c.meta.height >= 0.45 && c.meta.width / c.meta.height <= 2.8));
  if (pick) { usedFiles.add((pick.meta.page || pick.meta.title || '').toLowerCase()); selections.push({ ...it, ...pick, top: cands.slice(0,3).map(c => ({ title: c.title, score: c.score, license: c.meta.license })) }); }
  else missing.push(it);
}
fs.writeFileSync('data/image-selection.json', JSON.stringify(selections, null, 1));
fs.writeFileSync('data/image-missing-2.json', JSON.stringify(missing, null, 1));
console.log('selected', selections.length, 'missing', missing.length, 'coverage', selections.length + manifest.images.length, '/ 595');
const by = {}; for (const s of selections) by[s.src] = (by[s.src] || 0) + 1; console.log(by);
for (const s of selections.slice(0, 25)) console.log(`${s.site}/${s.slug} => ${s.title} | ${s.meta.license} | score ${s.score}`);
