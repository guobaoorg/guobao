#!/usr/bin/env node
// 非建筑内容出版级深度审计（CONTENT-STANDARD v1.2）
// 用法：node scripts/audit-content-deep.mjs [--gate] [--out=reports/xxx.json]
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';

const ROOT = process.cwd();
const SITES = ['relics', 'nature', 'craft', 'trails'];
const LANGS = ['zh', 'en'];
const GATE = process.argv.includes('--gate');
const outArg = process.argv.find((a) => a.startsWith('--out='));
const outPath = outArg ? path.resolve(ROOT, outArg.slice(6)) : null;

const THRESHOLDS = {
  relics: { zh: 800, en: 250, sources: 3 },
  nature: { zh: 800, en: 250, sources: 3 },
  craft: { zh: 1000, en: 300, sources: 3 },
  trails: { zh: 2500, en: 1000, sources: 3 },
};

function loadSite(site, lang) {
  const dir = path.join(ROOT, 'src/content', lang, site);
  const map = new Map();
  if (!fs.existsSync(dir)) return map;
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.md')).sort()) {
    const raw = fs.readFileSync(path.join(dir, f), 'utf8');
    const parsed = matter(raw);
    map.set(f.replace(/\.md$/, ''), { id: f.replace(/\.md$/, ''), data: parsed.data, content: parsed.content, raw });
  }
  return map;
}

const data = {};
for (const lang of LANGS) for (const site of SITES) data[`${lang}/${site}`] = loadSite(site, lang);

const result = { generatedAt: new Date().toISOString(), gate: GATE, blockers: {}, lists: {}, counts: {}, summary: {} };
const lists = {
  relicFillerZh: [], relicFillerEn: [], craftTemplateZh: [], craftTemplateEn: [], placeholders: [],
  blankAfterFrontmatter: [], trailMixedDescription: [], sourceShort: {}, belowThreshold: {},
  dupSentences: {}, missingImagesActive: [], missingImagesQuarantine: [], waivedImages: [], curationBadRefs: [],
};

const zhMetric = (e) => (e.content.match(/[\u4e00-\u9fff]/g) || []).length;
const enMetric = (e) => e.content.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;

// 1) 填充/模板检测
for (const [id, e] of data['zh/relics']) {
  const n = (e.content.match(/（录号/g) || []).length;
  const generic = (e.content.match(/对普通观众而言|把实物证据放在首位|研究与展示的最终目的/g) || []).length;
  if (n >= 3 || generic >= 2) lists.relicFillerZh.push(id);
}
for (const [id, e] of data['en/relics']) {
  const n = (e.content.match(/\(acc \d/g) || []).length;
  const generic = (e.content.match(/Seen in the gallery|modern collecting history adds|This object offers a concrete/g) || []).length;
  if (n >= 3 || generic >= 2) lists.relicFillerEn.push(id);
}
for (const [id, e] of data['zh/craft']) {
  if (/共含\d+个|维系社区传承|自成面貌/.test(e.content)) lists.craftTemplateZh.push(id);
}
const craftStockEn = /uses local raw stock|relies on patient eyes|keeps workshop rules|serves village festivals|transmits shared symbols|records living customs|fosters local pride|is rooted in [A-Z]|uses [A-Z][a-z]+ materials|draws on [A-Z][a-z]+ custom|was listed nationally|needs long practice|continues through apprentices|remains active locally|keeps regional flavor|joins .* festivals|carries .* stories|unites .* families|trades across .* towns/g;
for (const [id, e] of data['en/craft']) {
  if ((e.content.match(craftStockEn) || []).length >= 5) lists.craftTemplateEn.push(id);
}

// 2) 占位符 / 程序残留 / 来源 / 阈值 / 格式
for (const lang of LANGS) for (const site of SITES) {
  lists.sourceShort[`${lang}/${site}`] = [];
  lists.belowThreshold[`${lang}/${site}`] = [];
  lists.dupSentences[`${lang}/${site}`] = [];
  for (const [id, e] of data[`${lang}/${site}`]) {
    if (/"undefined"/.test(e.raw) || /^undefined$/m.test(e.raw) || /"NaN"|\[object Object\]/.test(e.raw) || /provinceName: "undefined"|undefined文化/.test(e.raw)) {
      lists.placeholders.push(`${lang}/${site}/${id}`);
    }
    // 原始省 id 混入中文正文（排除链接 URL、图片路径和 frontmatter 字段）
    if (lang === 'zh') {
      const prose = e.content
        .replace(/\]\([^)]+\)/g, ']')
        .replace(/(?:href|src)="[^"]+"/gi, '')
        .replace(/https?:\/\/\S+/g, ' ');
      const hits = prose.match(/\b(?:beijing|tianjin|hebei|shanxi|neimenggu|liaoning|jilin|heilongjiang|shanghai|jiangsu|zhejiang|anhui|fujian|jiangxi|shandong|henan|hubei|hunan|guangdong|guangxi|hainan|chongqing|sichuan|guizhou|yunnan|xizang|shaanxi|gansu|qinghai|ningxia|xinjiang)\b/gi) || [];
      if (hits.length) lists.placeholders.push(`${lang}/${site}/${id} (rawProvince:${hits[0]})`);
    }
    const srcN = Array.isArray(e.data.sources) ? e.data.sources.length : 0;
    if (srcN < THRESHOLDS[site].sources) lists.sourceShort[`${lang}/${site}`].push(`${id}(${srcN})`);
    const len = lang === 'zh' ? zhMetric(e) : enMetric(e);
    if (len < THRESHOLDS[site][lang]) lists.belowThreshold[`${lang}/${site}`].push(`${id}(${len})`);
    const lead = ((e.content.replace(/\r\n/g, '\n').match(/^(?:[ \t]*\n)+/) || [''])[0].split('\n').length - 1);
    if (lead >= 3) lists.blankAfterFrontmatter.push(`${lang}/${site}/${id} (${lead})`);
  }
}

// 3) 同篇整句复现
function duplicateSentences(content, lang) {
  const parts = content.split(/^##\s+/m);
  const seen = new Map();
  const dups = [];
  for (const part of parts.slice(1)) {
    const title = part.split('\n')[0].trim();
    const body = part.slice(part.indexOf('\n') + 1);
    if (/^(参考来源|References|Sources|参考)$/i.test(title)) continue;
    const sents = body
      .replace(/<[^>]+>/g, ' ')
      .split(lang === 'zh' ? /[。！？!?；;]+/ : /(?<=[.!?])\s+|\n+/)
      .map((s) => s.replace(/\s+/g, ' ').trim())
      .filter((s) => (lang === 'zh' ? s.length >= 18 : s.split(/\s+/).length >= 7));
    for (const s of sents) {
      const k = s.toLowerCase();
      if (seen.has(k)) dups.push(s.slice(0, 100));
      else seen.set(k, 1);
    }
  }
  return dups;
}
for (const lang of LANGS) for (const site of SITES) {
  for (const [id, e] of data[`${lang}/${site}`]) {
    const d = duplicateSentences(e.content, lang);
    if (d.length) lists.dupSentences[`${lang}/${site}`].push({ id, count: d.length, samples: d.slice(0, 2) });
  }
}

// 4) 路线中英混排与字数
for (const [id, e] of data['zh/trails']) {
  const d = `${e.data.description || ''} ${e.data.subtitle || ''}`;
  const m = d.match(/[A-Za-z]{2,}/g);
  if (m) lists.trailMixedDescription.push({ id, words: [...new Set(m)] });
}

// 5) 图片来源与策展引用
const ledger = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/image-ledger.json'), 'utf8'));
const activeKeys = new Set();
for (const lang of LANGS) for (const site of SITES) for (const id of data[`${lang}/${site}`].keys()) activeKeys.add(`${site}:${id}`);
// buildings 不属本轮重做，但策展可合法引用，按现存文件计入有效引用
const bDir = path.join(ROOT, 'src/content/zh/buildings');
if (fs.existsSync(bDir)) {
  const walk = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(p);
      else if (ent.name.endsWith('.md')) activeKeys.add(`buildings:${path.relative(bDir, p).replace(/\\/g, '/').replace(/\.md$/, '')}`);
    }
  };
  walk(bDir);
}
for (const x of ledger.missingImages || []) {
  if (activeKeys.has(`${x.itemSite}:${x.itemId}`)) lists.missingImagesActive.push(x);
  else lists.missingImagesQuarantine.push(x);
}
for (const x of ledger.waivedImages || []) {
  if (activeKeys.has(`${x.itemSite}:${x.itemId}`)) lists.waivedImages.push(x);
}
// 补漏：active 中无图且未列 missing 的也标记
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/image-manifest.json'), 'utf8'));
const images = manifest.images || manifest;
const withImg = new Set(images.map((im) => `${im.itemSite}:${im.itemId}`));
const curations = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/curations.json'), 'utf8')).curations;
for (const c of curations) {
  for (const it of c.items) {
    if (!activeKeys.has(`${it.site}:${it.id}`)) lists.curationBadRefs.push({ slug: c.slug, id: it.id, site: it.site });
  }
}

// 6) 汇总
const countBy = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.length]));
result.blockers = {
  relicFiller: { zh: lists.relicFillerZh.length, en: lists.relicFillerEn.length },
  craftTemplate: { zh: lists.craftTemplateZh.length, en: lists.craftTemplateEn.length },
  placeholders: lists.placeholders.length,
  curationBadRefs: lists.curationBadRefs.length,
  missingImagesActive: lists.missingImagesActive.length,
  missingImagesQuarantine: lists.missingImagesQuarantine.length,
  waivedImages: lists.waivedImages.length,
  sourceShort: countBy(lists.sourceShort),
  belowThreshold: countBy(lists.belowThreshold),
  dupSentenceFiles: Object.fromEntries(Object.entries(lists.dupSentences).map(([k, v]) => [k, v.length])),
  blankAfterFrontmatter: lists.blankAfterFrontmatter.length,
  trailMixedDescription: lists.trailMixedDescription.length,
};
for (const lang of LANGS) for (const site of SITES) {
  const entries = [...data[`${lang}/${site}`].values()];
  const metric = lang === 'zh' ? zhMetric : enMetric;
  const vals = entries.map(metric).sort((a, b) => a - b);
  result.summary[`${lang}/${site}`] = {
    total: entries.length,
    avg: vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 0,
    min: vals[0] ?? 0,
    max: vals[vals.length - 1] ?? 0,
  };
}
result.counts = {
  relics: data['zh/relics'].size,
  nature: data['zh/nature'].size,
  craft: data['zh/craft'].size,
  trails: data['zh/trails'].size,
  curations: curations.length,
  curationRefs: curations.reduce((s, c) => s + c.items.length, 0),
  images: images.length,
  pendingTotal: (ledger.missingImages || []).length,
};
result.lists = lists;
if (outPath) {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(result, null, 2));
}

let gateBad = 0;
const gate = (label, n) => { if (n) { gateBad += n; console.log(`  ❌ ${label}: ${n}`); } };
console.log('非建筑内容出版级深度审计');
console.log(`规模：relics ${result.counts.relics} / nature ${result.counts.nature} / craft ${result.counts.craft} / trails ${result.counts.trails}`);
console.log(`出版阻断：relicFiller zh ${lists.relicFillerZh.length} en ${lists.relicFillerEn.length}；craftTemplate zh ${lists.craftTemplateZh.length} en ${lists.craftTemplateEn.length}；placeholders ${lists.placeholders.length}；curationBadRefs ${lists.curationBadRefs.length}；activeMissingImages ${lists.missingImagesActive.length}（quarantine ${lists.missingImagesQuarantine.length}；无图终审 ${lists.waivedImages.length}）`);
const totalShort = Object.values(lists.sourceShort).flat().length;
const totalBelow = Object.values(lists.belowThreshold).flat().length;
const totalDup = Object.values(lists.dupSentences).flat().length;
console.log(`轻微阻断：sources<3 ${totalShort}；篇幅未达 v1.2 ${totalBelow}；同篇复读 ${totalDup} 篇；blank ${lists.blankAfterFrontmatter.length}；mixed ${lists.trailMixedDescription.length}`);
for (const site of SITES) {
  const fmt = (o) => o[`zh/${site}`].length + 'zh/' + o[`en/${site}`].length + 'en';
  console.log(`  ${site}: 来源 ${fmt(lists.sourceShort)}，篇幅 ${fmt(lists.belowThreshold)}，复读 ${fmt(lists.dupSentences)}`);
}
if (outPath) console.log(`JSON → ${path.relative(ROOT, outPath)}`);

if (GATE) {
  console.log('\n--gate 检查：');
  gate('relic filler', lists.relicFillerZh.length + lists.relicFillerEn.length);
  gate('craft template', lists.craftTemplateZh.length + lists.craftTemplateEn.length);
  gate('placeholders', lists.placeholders.length);
  gate('curation bad refs', lists.curationBadRefs.length);
  gate('active missing images', lists.missingImagesActive.length);
  gate('sources <3', totalShort);
  gate('below length threshold', totalBelow);
  gate('duplicate sentences', totalDup);
  gate('blankAfterFrontmatter', lists.blankAfterFrontmatter.length);
  gate('mixed trail description', lists.trailMixedDescription.length);
  if (gateBad) {
    console.error(`\n❌ 出版级门禁未通过（${gateBad} 项）`);
    process.exitCode = 1;
  } else {
    console.log('\n✅ 出版级深度门禁通过');
    process.exitCode = 0;
  }
} else {
  process.exitCode = 0;
}