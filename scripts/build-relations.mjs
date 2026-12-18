import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';

const ROOT = process.cwd();
const siteDirs = { relics: 'relics', nature: 'nature', craft: 'craft', trails: 'trails' };
const items = [];
for (const site of Object.keys(siteDirs)) {
  const zhDir = path.join(ROOT, 'src/content/zh', site);
  for (const f of fs.readdirSync(zhDir).filter((x) => x.endsWith('.md'))) {
    const id = f.replace(/\.md$/, '');
    const zh = matter(fs.readFileSync(path.join(zhDir, f), 'utf8')).data;
    let en = {};
    try { en = matter(fs.readFileSync(path.join(ROOT, 'src/content/en', site, f), 'utf8')).data; } catch {}
    items.push({
      site, id,
      nameZh: zh.name || zh.title || id,
      nameEn: en.name || en.title || zh.nameEn || zh.name || id,
      zh, en,
      pathZh: site === 'trails' ? `/trail/${id}/` : `/${site}/${id}/`,
      pathEn: site === 'trails' ? `/en/trail/${id}/` : `/en/${site}/${id}/`,
    });
  }
}
const tokenize = (x) => new Set(String(x || '').toLowerCase().match(/[\u4e00-\u9fff]{2,}|[a-z]{4,}/g) || []);
const jac = (a, b) => { if (!a.size || !b.size) return 0; let i = 0; for (const x of a) if (b.has(x)) i++; return i / (a.size + b.size - i); };
const relations = {};
for (const site of Object.keys(siteDirs)) {
  const group = items.filter((x) => x.site === site);
  for (const a of group) {
    const scored = [];
    for (const b of group) {
      if (a.id === b.id) continue;
      let score = 0; const reasonsZh = []; const reasonsEn = [];
      if (site === 'relics') {
        if (a.zh.museumId && a.zh.museumId === b.zh.museumId) { score += 5; reasonsZh.push('同馆典藏'); reasonsEn.push('same museum'); }
        if (a.zh.collectionType === b.zh.collectionType) score += 0.5;
        if (a.zh.category && a.zh.category === b.zh.category) { score += 3; reasonsZh.push('同类文物'); reasonsEn.push('same category'); }
        if (a.zh.era && a.zh.era === b.zh.era) { score += 2; reasonsZh.push('同一年代'); reasonsEn.push('same period'); }
        if (a.zh.provinceName && a.zh.provinceName === b.zh.provinceName) { score += 1.2; if (!reasonsZh.length) { reasonsZh.push('同地域'); reasonsEn.push('same region'); } }
        const ta = tokenize(a.zh.tags?.join(' ') + ' ' + a.zh.name), tb = tokenize(b.zh.tags?.join(' ') + ' ' + b.zh.name);
        score += jac(ta, tb) * 2;
      } else if (site === 'nature') {
        if (a.zh.category && a.zh.category === b.zh.category) { score += 4; reasonsZh.push('同类自然遗产'); reasonsEn.push('same category'); }
        if (a.zh.provinceName && a.zh.provinceName === b.zh.provinceName) { score += 2; reasonsZh.push('同省分布'); reasonsEn.push('same province'); }
        if (a.zh.protection && a.zh.protection === b.zh.protection) score += 1;
      } else if (site === 'craft') {
        if (a.zh.category && a.zh.category === b.zh.category) { score += 3; reasonsZh.push('同类非遗'); reasonsEn.push('same category'); }
        if (a.zh.subCategory && a.zh.subCategory === b.zh.subCategory) score += 1;
        if (a.zh.province && a.zh.province === b.zh.province) { score += 2; reasonsZh.push('同省非遗'); reasonsEn.push('same province'); }
        if (a.zh.level && a.zh.level === b.zh.level) score += 0.5;
      } else if (site === 'trails') {
        if (a.zh.type && a.zh.type === b.zh.type) { score += 2; reasonsZh.push('同类型路线'); reasonsEn.push('same route type'); }
        score += jac(tokenize(a.zh.title + ' ' + a.zh.description), tokenize(b.zh.title + ' ' + b.zh.description)) * 3;
      }
      if (score > 0.6) scored.push({ b, score, reasonZh: reasonsZh.slice(0, 2).join(' · ') || '主题相关', reasonEn: reasonsEn.slice(0, 2).join(' · ') || 'related theme' });
    }
    scored.sort((x, y) => y.score - x.score || x.b.id.localeCompare(y.b.id));
    relations[`${site}:${a.id}`] = scored.slice(0, 5).map(({ b, reasonZh, reasonEn }) => ({
      site: b.site, id: b.id, nameZh: b.nameZh, nameEn: b.nameEn, pathZh: b.pathZh, pathEn: b.pathEn, reasonZh, reasonEn,
    }));
  }
}
fs.writeFileSync(path.join(ROOT, 'data/relations.json'), JSON.stringify({ version: '1.0', generatedAt: new Date().toISOString(), note: '策展关系表：由同馆藏、同类别、同时代、同地域等策展规则生成，可人工覆盖。', relations }, null, 1));
console.log('relations', Object.keys(relations).length, 'sample', relations['relics:cma-1938-9']);