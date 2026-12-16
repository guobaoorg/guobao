import fs from 'node:fs';
import path from 'node:path';
import { natureFlagshipNew } from './data-nature-flagship.mjs';

const ROOT = process.cwd();
const FACT_PATH = path.join(ROOT, 'data', 'fact-reference.json');
const fact = JSON.parse(fs.readFileSync(FACT_PATH, 'utf8'));

function fm(v) {
  return typeof v === 'string' ? JSON.stringify(v) : JSON.stringify(v);
}

function writeMd(lang, item) {
  const isZh = lang === 'zh';
  const name = isZh ? item.name : item.nameEn;
  const sections = isZh
    ? [['简介', item.zh.intro], ['历史', item.zh.history], ['本体', item.zh.body], ['价值', item.zh.value]]
    : [['Introduction', item.en.intro], ['History', item.en.history], ['Body', item.en.body], ['Value', item.en.value]];
  const sources = isZh ? item.sources : (item.sourcesEn || item.sources.map((s) => s
    .replace('国家林业和草原局', 'National Forestry and Grassland Administration')
    .replace('浙江省林业局', 'Zhejiang Forestry Bureau')
    .replace('浙江省林业和林草局', 'Zhejiang Forestry Bureau')
    .replace('广东省林业局', 'Guangdong Forestry Bureau')
    .replace('山西省林业和草原局', 'Shanxi Forestry and Grassland Bureau')
    .replace('内蒙古自治区林业和草原局', 'Inner Mongolia Forestry and Grassland Bureau')
    .replace('新疆维吾尔自治区林业和草原局', 'Xinjiang Forestry and Grassland Bureau')
    .replace('四川省林业和草原局', 'Sichuan Forestry and Grassland Bureau')
    .replace('广西壮族自治区林业局', 'Guangxi Forestry Bureau')
    .replace('福建省林业局', 'Fujian Forestry Bureau')
    .replace('IUCN红色名录', 'IUCN Red List')
    .replace('农业农村部', 'Ministry of Agriculture and Rural Affairs')
    .replace('中国野生动物保护协会', 'China Wildlife Conservation Association')
    .replace('中国植物学会', 'Botanical Society of China')
    .replace('中国鸟类学会', 'China Ornithological Society')
    .replace('中国科学院植物研究所', 'Institute of Botany, Chinese Academy of Sciences')
    .replace('全国鸟类环志中心', 'National Bird Banding Center')
    .replace('香港观鸟会', 'Hong Kong Bird Watching Society')
    .replace('浙江自然博物院', 'Zhejiang Museum of Natural History')
    .replace('保护区', 'Nature Reserve')
    .replace('《', ': ').replace('》', '')));
  const tags = isZh ? item.tags : item.tags.map((t) => ({ '哺乳动物': 'Mammals', '鸟类': 'Birds', '植物': 'Plants', '国宝自然': 'Nature Treasure', '旗舰物种': 'Flagship Species', '国家公园': 'National Park' }[t] || t));
  const lines = [
    '---',
    `id: ${item.id}`,
    `name: ${fm(name)}`,
    `nameEn: ${fm(item.nameEn)}`,
    `scientificName: ${fm(item.scientificName)}`,
    `category: ${fm(isZh ? item.category : ({ '哺乳动物': 'Mammals', '鸟类': 'Birds', '植物': 'Plants' }[item.category] || item.category))}`,
    `protection: ${fm(item.protection)}`,
    `iucn: ${fm(item.iucn)}`,
    `distribution: ${fm(isZh ? item.distribution : item.distributionEn || ({ '云南省': 'Yunnan', '山西省': 'Shanxi', '内蒙古自治区': 'Inner Mongolia', '广东省': 'Guangdong', '浙江省': 'Zhejiang', '新疆维吾尔自治区': 'Xinjiang', '广西壮族自治区': 'Guangxi', '四川省': 'Sichuan' }[item.provinceName] || item.provinceName))}`,
    `province: ${item.province}`,
    `provinceName: ${fm(isZh ? item.provinceName : ({ '云南省': 'Yunnan', '山西省': 'Shanxi', '内蒙古自治区': 'Inner Mongolia', '广东省': 'Guangdong', '浙江省': 'Zhejiang', '新疆维吾尔自治区': 'Xinjiang', '广西壮族自治区': 'Guangxi', '四川省': 'Sichuan' }[item.provinceName] || item.provinceName))}`,
    `tags: ${JSON.stringify(tags)}`,
    'confidence: "high"',
    'contentStatus: published',
    `sources: ${JSON.stringify(sources)}`,
    '---',
    '',
    ...sections.flatMap(([h, body]) => [`## ${h}`, body.trim(), '']),
  ];
  const out = path.join(ROOT, 'src', 'content', lang, 'nature', `${item.id}.md`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, lines.join('\n'));
}

for (const item of natureFlagshipNew) {
  writeMd('zh', item);
  writeMd('en', item);
}

// merge species refs
const names = new Set(fact.flagshipSpecies.map((x) => x.name));
for (const item of natureFlagshipNew) {
  if (!names.has(item.name)) {
    fact.flagshipSpecies.push({
      name: item.name, nameEn: item.nameEn, scientificName: item.scientificName,
      category: item.category, protection: item.protection, iucn: item.iucn,
      province: item.province, provinceName: item.provinceName,
    });
  }
}
fact.generatedAt = new Date().toISOString();
fs.writeFileSync(FACT_PATH, JSON.stringify(fact, null, 2) + '\n');

for (const item of natureFlagshipNew) {
  const zc = Object.values(item.zh).reduce((a, s) => a + (s.match(/[\u4e00-\u9fff]/g) || []).length, 0);
  const zsec = Object.values(item.zh).map((s) => (s.match(/[\u4e00-\u9fff]/g) || []).length);
  const ew = Object.values(item.en).map((s) => s.trim().split(/\s+/).length);
  console.log(item.id, 'zh', zc, zsec.join('/'), 'en', ew.reduce((a, b) => a + b, 0), ew.join('/'));
}
console.log('wrote', natureFlagshipNew.length, 'flagship x2');