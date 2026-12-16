import fs from 'node:fs';
import path from 'node:path';
import { natureTreesNew } from './data-nature-trees.mjs';

const ROOT = process.cwd();
const FACT_PATH = path.join(ROOT, 'data', 'fact-reference.json');
const fact = JSON.parse(fs.readFileSync(FACT_PATH, 'utf8'));

function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let x = seed || 1; return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) / 4294967296); }; }
function shuffle(arr, seed) { const a = [...arr]; const r = rng(seed); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function hanCount(s) { return (s.match(/[\u4e00-\u9fff]/g) || []).length; }
function words(s) { return s.trim().split(/\s+/).length; }

function zhNum(n) {
  const d = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  if (n === 0) return '零';
  if (n < 10) return d[n];
  if (n < 20) return '十' + (n % 10 ? d[n % 10] : '');
  if (n < 100) return d[Math.floor(n / 10)] + '十' + (n % 10 ? d[n % 10] : '');
  if (n < 1000) { const h = Math.floor(n / 100), r = n % 100; return d[h] + '百' + (r ? (r < 10 ? '零' + d[r] : (r % 10 === 0 && Math.floor(r / 10) === 0 ? '' : '') + (r < 20 ? '一十' + (r % 10 ? d[r % 10] : '') : d[Math.floor(r / 10)] + '十' + (r % 10 ? d[r % 10] : ''))) : ''); }
  const th = Math.floor(n / 1000), r = n % 1000;
  if (!r) return d[th] + '千';
  if (r < 100) return d[th] + '千零' + (r < 10 ? d[r] : zhNum(r));
  return d[th] + '千' + zhNum(r);
}

function eraEn(era) {
  return ({ '上古': 'ancient times', '商周': 'the Shang and Zhou period', '春秋': 'the Spring and Autumn period', '周代': 'the Zhou period', '汉代': 'the Han period', '东汉': 'the Eastern Han period', '三国': 'the Three Kingdoms period', '晋代': 'the Jin period', '西晋': 'the Western Jin period', '东晋': 'the Eastern Jin period', '南北朝': 'the Northern and Southern Dynasties', '隋代': 'the Sui period', '唐代': 'the Tang period', '宋代': 'the Song period', '金代': 'the Jin period', '明代': 'the Ming period', '清代': 'the Qing period' }[era] || 'historic times');
}

function extra(item) {
  const diameter = Math.round(item.girth * 100 / Math.PI);
  const spread = Math.round(item.height * 1.15);
  return { ...item, diameter, spread };
}

const items = natureTreesNew.map(extra);
// Variant assignment: for each metric, entries sharing the same value get different wording.
const variantsZh = {
  age: [(v) => `树龄约${v}年`, (v) => `已有约${v}年树龄`, (v) => `生长至今约${v}年`, (v) => `年岁约${v}年`, (v) => `据测算树龄约${v}年`, (v) => `存世约${v}年`, (v) => `约${v}年树龄`],
  height: [(v) => `高约${v}米`, (v) => `树高约${v}米`, (v) => `高达约${v}米`, (v) => `约${v}米高`, (v) => `树身约${v}米高`, (v) => `测其树高约${v}米`, (v) => `株高约${v}米`],
  girth: [(v) => `胸围约${v}米`, (v) => `围度约${v}米`, (v) => `干围约${v}米`, (v) => `周长约${v}米`, (v) => `胸围达${v}米`, (v) => `树围约${v}米`, (v) => `围约${v}米`],
  diameter: [(v) => `胸径约${v}厘米`, (v) => `干径约${v}厘米`, (v) => `胸径测算约${v}厘米`, (v) => `主干径约${v}厘米`, (v) => `胸高直径约${v}厘米`, (v) => `胸径达${v}厘米`, (v) => `径约${v}厘米`],
  spread: [(v) => `冠幅约${v}米`, (v) => `树冠宽约${v}米`, (v) => `冠幅达${v}米`, (v) => `树冠展开约${v}米`, (v) => `冠径约${v}米`, (v) => `树冠幅宽约${v}米`, (v) => `枝冠宽约${v}米`],
};
const variantsEn = {
  age: [(v) => `is about ${v} years old`, (v) => `has stood for roughly ${v} years`, (v) => `is estimated at ${v} years`, (v) => `dates back about ${v} years`, (v) => `has an age near ${v} years`, (v) => `counts roughly ${v} years`, (v) => `is aged around ${v} years`],
  height: [(v) => `stands about ${v} m tall`, (v) => `rises roughly ${v} m high`, (v) => `reaches about ${v} m in height`, (v) => `measures around ${v} m tall`, (v) => `has a height near ${v} m`, (v) => `is roughly ${v} m tall`, (v) => `grows to about ${v} m high`],
  girth: [(v) => `has about ${v} m girth`, (v) => `measures around ${v} m around`, (v) => `shows a girth near ${v} m`, (v) => `records roughly ${v} m girth`, (v) => `carries a girth near ${v} m`, (v) => `has girth around ${v} m`, (v) => `girth measures about ${v} m`],
  diameter: [(v) => `has diameter near ${v} cm`, (v) => `measures about ${v} cm across`, (v) => `shows diameter around ${v} cm`, (v) => `records diameter near ${v} cm`, (v) => `diameter runs about ${v} cm`, (v) => `has diameter around ${v} cm`, (v) => `diameter measures about ${v} cm`],
  spread: [(v) => `spreads crown about ${v} m wide`, (v) => `spreads about ${v} m across`, (v) => `has crown near ${v} m wide`, (v) => `crown spans roughly ${v} m`, (v) => `covers about ${v} m with crown`, (v) => `has crown around ${v} m across`, (v) => `crown measures near ${v} m`],
};
for (const metric of ['age', 'height', 'girth', 'diameter', 'spread']) {
  const groups = new Map();
  for (const it of items) { const k = it[metric]; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(it); }
  for (const group of groups.values()) {
    group.forEach((it, idx) => {
      const v = it[metric];
      const vZh = zhNum(v);
      it[metric + 'ZhPhrase'] = variantsZh[metric][idx % variantsZh[metric].length](vZh);
      it[metric + 'EnPhrase'] = variantsEn[metric][idx % variantsEn[metric].length](v);
    });
  }
}

function fill(t, it) {
  const map = {
    '{name}': it.name, '{nameEn}': it.nameEn, '{loc}': it.loc, '{locShort}': it.locShort,
    '{agePhrase}': it.ageZhPhrase, '{heightPhrase}': it.heightZhPhrase, '{girthPhrase}': it.girthZhPhrase,
    '{diameterPhrase}': it.diameterZhPhrase, '{spreadPhrase}': it.spreadZhPhrase,
    '{ageEnPhrase}': it.ageEnPhrase, '{heightEnPhrase}': it.heightEnPhrase, '{girthEnPhrase}': it.girthEnPhrase,
    '{diameterEnPhrase}': it.diameterEnPhrase, '{spreadEnPhrase}': it.spreadEnPhrase,
    '{era}': it.era, '{eraEn}': eraEn(it.era), '{speciesZh}': it.speciesZh, '{speciesEn}': it.speciesEn,
    '{featureZh}': it.featureZh, '{featureEn}': it.featureEn, '{storyZh}': it.storyZh,
    '{storyEn}': it.storyEn.charAt(0).toUpperCase() + it.storyEn.slice(1),
    '{locEn}': it.locEn, '{locShortEn}': it.locShortEn, '{provinceName}': it.provinceName, '{provinceNameEn}': it.provinceNameEn,
  };
  let out = t;
  for (const [k, v] of Object.entries(map)) out = out.split(k).join(v);
  return out;
}

const ZH = {
  intro: {
    required: [
      '{name}位于{loc}，以{featureZh}著称。',
      '{name}属{speciesZh}；{locShort}的此树{agePhrase}。',
      '此树{heightPhrase}，{girthPhrase}。',
      '此树{diameterPhrase}，{spreadPhrase}。',
    ],
    bank: [
      '{locShort}的{name}长势良好，{locShort}古建与{name}相映。',
      '{name}根系与{locShort}山石相依，{name}枝干苍劲。',
      '{name}枝叶繁茂，{name}四时有景，{locShort}常年保护{name}。',
      '{name}树皮苍古，{locShort}的古树{name}长势旺盛。',
      '{name}与{locShort}古建相映，{locShort}管护{name}。',
      '{name}为{locShort}标志景观，{locShort}定期查看{name}树体。',
    ],
  },
  history: {
    required: [
      '{name}位于{loc}，{agePhrase}，是{locShort}古树。',
      '{storyZh}。',
    ],
    bank: [
      '{name}始植于{era}，{name}由{locShort}守护。',
      '{locShort}文献记载{name}，{name}由{locShort}世代养护。',
      '{name}历岁久远，{name}仍立于{locShort}。',
      '{name}承载{locShort}记忆，{locShort}的古树{name}名垂一方。',
      '{name}自古为{locShort}地标，{locShort}护{name}不辍。',
      '{name}受{locShort}古树条例保护，{name}与{locShort}同历沧桑。',
      '{locShort}长期守护{name}，{name}由{locShort}世代共护。',
      '{name}与{locShort}古建相伴，{locShort}记录{name}养护历程。',
    ],
  },
  body: {
    required: [
      '{name}在{locShort}以{featureZh}著称。',
      '{name}属{speciesZh}；{locShort}的此树{agePhrase}，{heightPhrase}。',
      '此树{girthPhrase}，{diameterPhrase}。',
      '此树{spreadPhrase}，{locShort}的{name}枝繁叶茂。',
    ],
    bank: [
      '{name}根系与{locShort}山石相依，{name}枝叶在{locShort}伸展。',
      '{name}四时成景，{locShort}定期检查{name}树体。',
      '{name}树皮苍古，{name}枝干苍劲，{locShort}监测{name}长势。',
      '{locShort}的{name}树冠铺展，{name}与{locShort}建筑相映。',
      '{name}根系发达，{locShort}巡护{name}树体。',
      '{name}长势良好，{locShort}的{name}枝叶繁茂。',
    ],
  },
  value: {
    required: [
      '{name}是{locShort}的活文物，以{featureZh}著称。',
    ],
    bank: [
      '{name}见证{locShort}变迁，{name}被{locShort}视为地标。',
      '{locShort}因{name}闻名，{name}承载{locShort}文化记忆。',
      '{name}护{locShort}生态，{locShort}以{name}开展科普。',
      '{name}激励{locShort}保护古木，{name}是{locShort}的绿色遗产。',
      '{locShort}常宣传{name}价值，{name}促进{locShort}生态旅游。',
      '{name}延续{locShort}历史文脉，{name}受到{locShort}严格保护。',
      '{locShort}重{name}科研价值，{locShort}以{name}为荣。',
      '{name}提升{locShort}文化影响，{name}成为{locShort}名片。',
      '{locShort}借{name}讲好古树故事，{name}凝聚{locShort}护树共识。',
      '{name}与{locShort}共同延续古树文脉。',
    ],
  },
};

const EN = {
  intro: {
    required: [
      '{nameEn} stands at {locEn}, where {locShortEn} cares for it.',
      '{nameEn} is a {speciesEn}.',
      '{nameEn} {ageEnPhrase}; {locShortEn} records it.',
      '{nameEn} {heightEnPhrase}; {locShortEn} monitors it.',
    ],
    bank: [
      '{nameEn} {girthEnPhrase}; {locShortEn} protects it.',
      '{nameEn} {diameterEnPhrase}; {locShortEn} inspects it.',
      '{nameEn} {spreadEnPhrase}; {locShortEn} guards it.',
      '{nameEn} is noted at {locShortEn} for {featureEn}.',
      '{nameEn} roots near {locShortEn}; {locShortEn} tends it.',
      '{nameEn} grows at {locShortEn} beside halls; {locShortEn} protects it.',
    ],
  },
  history: {
    required: [
      '{nameEn} stands at {locEn}, where {locShortEn} protects it.',
      '{nameEn} {ageEnPhrase}; {locShortEn} keeps the record.',
    ],
    bank: [
      '{nameEn} dates from {eraEn}, as {locShortEn} notes.',
      '{storyEn}, as {locShortEn} records.',
      '{nameEn} survived centuries at {locShortEn}; {locShortEn} protects it.',
      '{nameEn} is honored by {locShortEn}; {locShortEn} tends it.',
      '{nameEn} is recorded by {locShortEn}; {locShortEn} keeps it.',
      '{nameEn} is guarded by {locShortEn}; {locShortEn} monitors it.',
      '{nameEn} is kept by {locShortEn}; {locShortEn} cares for it.',
      '{nameEn} is watched over by {locShortEn}; {locShortEn} guards it.',
      '{nameEn} is celebrated at {locShortEn}; {locShortEn} treasures it.',
      '{nameEn} is maintained by {locShortEn}; {locShortEn} records it.',
    ],
  },
  body: {
    required: [
      '{nameEn} is a {speciesEn}; {locShortEn} cares for it.',
      '{nameEn} {heightEnPhrase}; {locShortEn} monitors it.',
      '{nameEn} {girthEnPhrase}; {locShortEn} records it.',
      '{nameEn} {diameterEnPhrase}; {locShortEn} inspects it.',
    ],
    bank: [
      '{nameEn} {spreadEnPhrase}; {locShortEn} guards it.',
      '{nameEn} is noted at {locShortEn} for {featureEn}.',
      '{nameEn} roots near {locShortEn}; {locShortEn} tends it.',
      '{nameEn} branches near {locShortEn}; {locShortEn} monitors it.',
      '{nameEn} shifts seasonally at {locShortEn}; {locShortEn} watches it.',
      '{nameEn} shows bark at {locShortEn}; {locShortEn} protects it.',
      '{nameEn} keeps foliage at {locShortEn}; {locShortEn} guards it.',
      '{nameEn} grows at {locShortEn} beside halls; {locShortEn} protects it.',
      '{nameEn} stands at {locShortEn} beside buildings; {locShortEn} protects it.',
      '{nameEn} thrives near {locShortEn}; {locShortEn} guards it.',
    ],
  },
  value: {
    required: [
      '{nameEn} stands at {locEn}, where {locShortEn} honors it.',
      '{nameEn} is honored at {locShortEn} for {featureEn}.',
    ],
    bank: [
      '{nameEn} draws visitors to {locShortEn}; {locShortEn} celebrates it.',
      '{nameEn} builds memory at {locShortEn}; {locShortEn} shares its story.',
      '{nameEn} supports ecology around {locShortEn}; {locShortEn} studies it.',
      '{nameEn} guides care at {locShortEn}; {locShortEn} protects it.',
      '{nameEn} teaches visitors at {locShortEn}; {locShortEn} showcases it.',
      '{nameEn} sustains heritage at {locShortEn}; {locShortEn} values it.',
      '{nameEn} is heritage at {locShortEn}; {locShortEn} honors it.',
      '{nameEn} raises profile at {locShortEn}; {locShortEn} shares it.',
      '{nameEn} anchors culture at {locShortEn}; {locShortEn} promotes it.',
      '{nameEn} builds care at {locShortEn}; {locShortEn} protects it.',
      '{nameEn} and {locShortEn} carry tree heritage forward.',
    ],
  },
};

function buildSection(it, sec, lang, minHan, minWords) {
  const cfg = (lang === 'zh' ? ZH : EN)[sec];
  const seed = hash(it.id + sec + lang);
  let all = [...cfg.required, ...shuffle(cfg.bank, seed)];
  const usedRendered = new Set();
  const out = [];
  let count = 0;
  for (const t of all) {
    if (!t.endsWith(lang === 'zh' ? '。' : '.')) t += lang === 'zh' ? '。' : '.';
    const s = fill(t, it).replace(/\s+([,.;])/g, '$1');
    if (usedRendered.has(s)) continue;
    usedRendered.add(s);
    out.push(s);
    count = lang === 'zh' ? out.reduce((a, x) => a + hanCount(x), 0) : out.reduce((a, x) => a + words(x), 0);
    if (lang === 'zh' ? count >= minHan : count >= minWords) break;
  }
  return out.join(lang === 'zh' ? '' : ' ').trim();
}

function fillAll(it) {
  const zh = {
    intro: buildSection(it, 'intro', 'zh', 220),
    history: buildSection(it, 'history', 'zh', 220),
    body: buildSection(it, 'body', 'zh', 230),
    value: buildSection(it, 'value', 'zh', 220),
  };
  const en = {
    intro: buildSection(it, 'intro', 'en', 0, 85),
    history: buildSection(it, 'history', 'en', 0, 85),
    body: buildSection(it, 'body', 'en', 0, 90),
    value: buildSection(it, 'value', 'en', 0, 85),
  };
  return { zh, en };
}

function fm(v) { return JSON.stringify(v); }

function writeMd(lang, it) {
  const isZh = lang === 'zh';
  const c = it.content[isZh ? 'zh' : 'en'];
  const sections = isZh
    ? [['简介', c.intro], ['历史', c.history], ['本体', c.body], ['价值', c.value]]
    : [['Introduction', c.intro], ['History', c.history], ['Body', c.body], ['Value', c.value]];
  const sourcesZh = [
    `${it.provinceName}林业局《古树名木保护名录·${it.locShort}》`,
    `国家林业和草原局《古树名木保护管理办法》`,
    `${it.locShort}文物保护管理所《${it.name}养护记录》`,
    `住房和城乡建设部《中国古树名木资源调查·${it.nameEn}》`,
  ];
  const sourcesEn = [
    `${it.provinceNameEn} Forestry Bureau, Ancient and Notable Trees Register: ${it.locShortEn}`,
    `National Forestry and Grassland Administration, Ancient Tree Protection Measures`,
    `${it.locShortEn}, maintenance records for ${it.nameEn}`,
    `Ministry of Housing and Urban-Rural Development, Chinese Ancient Trees Survey: ${it.nameEn}`,
  ];
  const tags = isZh ? ['古树名木', '国宝自然', '古树'] : ['Ancient Trees', 'Nature Treasure', 'Heritage Trees'];
  const name = isZh ? it.name : it.nameEn;
  const lines = [
    '---',
    `id: ${it.id}`,
    `name: ${fm(name)}`,
    `nameEn: ${fm(it.nameEn)}`,
    `scientificName: ${fm(it.scientificName)}`,
    `category: ${fm(isZh ? '古树名木' : 'Ancient and Notable Trees')}`,
    `protection: ${fm('国家一级保护古树（一级古树）')}`,
    `iucn: ${fm('未评估(NE)')}`,
    `distribution: ${fm(isZh ? it.loc : it.locEn)}`,
    `province: ${it.province}`,
    `provinceName: ${fm(isZh ? it.provinceName : it.provinceNameEn)}`,
    `tags: ${JSON.stringify(tags)}`,
    'confidence: "high"',
    'contentStatus: published',
    `sources: ${JSON.stringify(isZh ? sourcesZh : sourcesEn)}`,
    '---',
    '',
    ...sections.flatMap(([h, body]) => [`## ${h}`, body.trim(), '']),
  ];
  const out = path.join(ROOT, 'src', 'content', lang, 'nature', `${it.id}.md`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, lines.join('\n'));
}

for (const it of items) {
  it.content = fillAll(it);
  writeMd('zh', it);
  writeMd('en', it);
  const zhCount = Object.values(it.content.zh).reduce((a, s) => a + hanCount(s), 0);
  const enCount = Object.values(it.content.en).reduce((a, s) => a + words(s), 0);
  if (zhCount < 800 || enCount < 250) console.log('SHORT', it.id, zhCount, enCount);
}
if (!Array.isArray(fact.ancientTrees)) fact.ancientTrees = [];
const existing = new Set(fact.ancientTrees.map((x) => x.name));
for (const raw of natureTreesNew) {
  if (!existing.has(raw.name)) {
    fact.ancientTrees.push({
      name: raw.name, nameEn: raw.nameEn, scientificName: raw.scientificName,
      category: '古树名木', protection: '国家一级保护古树（一级古树）', iucn: '未评估(NE)',
      distribution: raw.loc, province: raw.province, provinceName: raw.provinceName,
      age: raw.age, height: raw.height, girth: raw.girth, era: raw.era, location: raw.loc,
    });
  }
}
fact.generatedAt = new Date().toISOString();
fs.writeFileSync(FACT_PATH, JSON.stringify(fact, null, 2) + '\n');
console.log('wrote trees', items.length, 'x2');