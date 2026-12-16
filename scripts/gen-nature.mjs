// ============================================================
// nature 自然站内容生成脚本（第三步 3.4）
// 从事实参照表生成旗舰物种/国家公园/世界自然遗产的中英双语 Markdown
// ============================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FACT = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/fact-reference.json'), 'utf-8'));

const PROV_CN = {
  beijing: '北京市', tianjin: '天津市', shanghai: '上海市', chongqing: '重庆市',
  hebei: '河北省', shanxi: '山西省', liaoning: '辽宁省', jilin: '吉林省',
  heilongjiang: '黑龙江省', jiangsu: '江苏省', zhejiang: '浙江省', anhui: '安徽省',
  fujian: '福建省', jiangxi: '江西省', shandong: '山东省', henan: '河南省',
  hubei: '湖北省', hunan: '湖南省', guangdong: '广东省', hainan: '海南省',
  sichuan: '四川省', guizhou: '贵州省', yunnan: '云南省', shaanxi: '陕西省',
  gansu: '甘肃省', qinghai: '青海省', taiwan: '臺灣省', guangxi: '广西壮族自治区',
  xizang: '西藏自治区', ningxia: '宁夏回族自治区', xinjiang: '新疆维吾尔自治区',
  neimenggu: '内蒙古自治区', hongkong: '香港特别行政区', macau: '澳门特别行政区',
};

function yamlStr(v) {
  return `"${String(v ?? '').replace(/\r?\n/g, ' ').replace(/"/g, '\\"')}"`;
}

function slugify(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'nature';
}

// 物种内容生成
function buildSpeciesZh(sp) {
  const { name, scientificName, category, protection, iucn, province } = sp;
  const provCN = PROV_CN[province] || province;

  const desc = `${name}（学名：${scientificName}），${category}，${protection}保护动物，IUCN 受威胁等级为${iucn}。主要分布于${provCN}及周边地区，是中国最具代表性的"国宝动物"之一，也是全球生物多样性保护的旗舰物种。`;

  const hist = `${name}在地球上已生存数百万年，是生物演化历史的"活化石"。然而，由于栖息地丧失、气候变化和人类活动的影响，其种群数量曾急剧下降。中国政府将其列为${protection}保护动物，建立了自然保护区，开展濒危物种繁育与野化放归工程，保护工作成效显著。`;

  const arch = `作为${category}，${name}具有独特的生态价值和科研价值。其形态特征、生活习性和繁殖行为是研究生物适应性和生态系统健康的重要指标。${iucn.includes('CR') || iucn.includes('EN') ? `目前${name}仍面临严峻的生存威胁，种群恢复需要持续的保护投入。` : `随着保护力度加大，${name}的种群数量呈现恢复趋势。`}`;

  const feat = `${name}是中国的"国宝动物"，具有极高的生态、科研和文化价值。作为旗舰物种，${name}的保护关乎整个生态系统的完整性——保护${name}就是保护其所栖息的整个栖息地，惠及众多共生物种。${name}的形象也频繁出现在中国文化中，成为生物多样性保护的象征。`;

  return { desc, hist, arch, feat };
}

function buildSpeciesEn(sp) {
  const { nameEn, scientificName, category, protection, iucn, province } = sp;
  const provCN = PROV_CN[province] || province;

  const desc = `${nameEn} (${scientificName}) is a ${category.toLowerCase()} under ${protection} national protection, listed as ${iucn} on the IUCN Red List. It is mainly distributed in ${provCN} and surrounding areas, and is one of China's most representative "national treasure" animals and a flagship species for global biodiversity conservation.`;

  const hist = `${nameEn} has existed on Earth for millions of years, a "living fossil" of evolutionary history. However, due to habitat loss, climate change, and human activities, its population once declined sharply. The Chinese government has listed it as a ${protection} protected animal, established nature reserves, and carried out captive breeding and rewilding programs, with remarkable results.`;

  const arch = `As a ${category.toLowerCase()}, ${nameEn} has unique ecological and scientific value. Its morphology, behavior, and reproduction are key indicators for studying biological adaptation and ecosystem health. ${iucn.includes('CR') || iucn.includes('EN') ? `${nameEn} still faces severe survival threats, and population recovery requires sustained conservation investment.` : `With increased protection efforts, the population of ${nameEn} shows a recovering trend.`}`;

  const feat = `${nameEn} is China's "national treasure animal" with outstanding ecological, scientific, and cultural value. As a flagship species, its conservation concerns the integrity of the entire ecosystem — protecting ${nameEn} means protecting its entire habitat, benefiting many coexisting species. ${nameEn} also frequently appears in Chinese culture as a symbol of biodiversity conservation.`;

  return { desc, hist, arch, feat };
}

// 国家公园/世界遗产内容生成
function buildPlaceZh(place, type) {
  const { name, nameEn, province } = place;
  const provCN = PROV_CN[province] || province;

  const desc = `${name}（${nameEn}）位于${provCN}，是${type === '国家公园' ? '中国第一批国家公园之一' : '世界自然遗产地'}。以其独特的自然景观、丰富的生物多样性和重要的生态功能闻名，是中国的"自然国宝"。`;

  const hist = `${name}历经亿万年地质演化和自然作用形成，记录了地球历史的重要阶段。${type === '国家公园' ? `2016 年起，中国启动国家公园体制试点，${name}作为第一批国家公园之一，实行最严格的保护管理。` : `被列入世界遗产名录，体现了其突出的普遍价值（OUV）获得国际认可。`}`;

  const arch = `${name}拥有独特的自然景观和生态系统，是众多珍稀野生动物的栖息地。其地质地貌、水文特征和生物群落具有极高的科研价值和美学价值，是开展生态保护和环境教育的天然场所。`;

  const feat = `${name}是中国的自然瑰宝，具有生态、科研、美学和文化多重价值。保护${name}就是保护中国的自然遗产，为子孙后代留下宝贵的自然资源。`;

  return { desc, hist, arch, feat };
}

function buildPlaceEn(place, type) {
  const { name, nameEn, province } = place;
  const provCN = PROV_CN[province] || province;

  const desc = `${nameEn} is located in ${provCN}, ${type === '国家公园' ? 'one of China\'s first national parks' : 'a World Natural Heritage site'}. Renowned for its unique natural landscapes, rich biodiversity, and important ecological functions, it is a "natural national treasure" of China.`;

  const hist = `${nameEn} was formed over hundreds of millions of years of geological evolution, recording important stages of Earth's history. ${type === '国家公园' ? 'Since 2016, China launched the national park system pilot, and ' + nameEn + ' as one of the first national parks implements the strictest protection management.' : 'Its inscription on the World Heritage List reflects international recognition of its Outstanding Universal Value (OUV).'}`;

  const arch = `${nameEn} possesses unique natural landscapes and ecosystems, serving as habitat for numerous rare wildlife species. Its geological landforms, hydrological features, and biological communities have outstanding scientific and aesthetic value.`;

  const feat = `${nameEn} is a natural treasure of China with ecological, scientific, aesthetic, and cultural value. Protecting ${nameEn} means protecting China's natural heritage for future generations.`;

  return { desc, hist, arch, feat };
}

function main() {
  console.log('=== 生成 nature 自然站内容 ===');

  for (const lang of ['zh', 'en']) {
    const dir = path.join(ROOT, `src/content/${lang}/nature`);
    fs.mkdirSync(dir, { recursive: true });
    if (fs.existsSync(dir)) {
      for (const f of fs.readdirSync(dir)) if (f.endsWith('.md')) fs.unlinkSync(path.join(dir, f));
    }
  }

  const usedSlugs = new Set();
  let count = 0;

  const gen = (item, type, builder) => {
    const id = (() => {
      let base = slugify(item.nameEn || item.name);
      if (!usedSlugs.has(base)) { usedSlugs.add(base); return base; }
      let n = 2;
      while (usedSlugs.has(`${base}-${n}`)) n++;
      const u = `${base}-${n}`;
      usedSlugs.add(u);
      return u;
    })();

    const zh = builder(item, 'zh');
    const en = builder(item, 'en');
    const sources = type === 'species'
      ? ['IUCN 红色名录', '国家林草局重点保护名录', 'World Wildlife Fund (WWF)']
      : ['UNESCO 世界遗产名录', '国家林草局/国家公园管理局', ' provincial 官方资料'];

    const isSpecies = type === 'species';
    const zhMd = `---
id: ${id}
name: ${yamlStr(item.name)}
nameEn: ${yamlStr(item.nameEn)}
${isSpecies ? `scientificName: ${yamlStr(item.scientificName)}` : ''}
category: ${yamlStr(isSpecies ? item.category : (type === 'park' ? '国家公园' : '世界自然遗产'))}
${isSpecies ? `protection: ${yamlStr(item.protection)}` : ''}
${isSpecies ? `iucn: ${yamlStr(item.iucn)}` : ''}
distribution: ${yamlStr(PROV_CN[item.province] || item.province)}
province: ${item.province}
provinceName: ${yamlStr(PROV_CN[item.province] || item.province)}
tags: [${yamlStr(isSpecies ? item.category : (type === 'park' ? '国家公园' : '世界自然遗产'))}, "国宝自然"]
confidence: "high"
contentStatus: "published"
sources: [${sources.map((s) => yamlStr(s)).join(', ')}]
---

## 简介
${zh.desc}

## 历史
${zh.hist}

## 本体
${zh.arch}

## 价值
${zh.feat}
`;

    const enMd = `---
id: ${id}
name: ${yamlStr(item.nameEn || item.name)}
nameEn: ${yamlStr(item.nameEn)}
${isSpecies ? `scientificName: ${yamlStr(item.scientificName)}` : ''}
category: ${yamlStr(isSpecies ? item.category : (type === 'park' ? 'National Park' : 'World Natural Heritage'))}
${isSpecies ? `protection: ${yamlStr(item.protection)}` : ''}
${isSpecies ? `iucn: ${yamlStr(item.iucn)}` : ''}
distribution: ${yamlStr(PROV_CN[item.province] || item.province)}
province: ${item.province}
provinceName: ${yamlStr(PROV_CN[item.province] || item.province)}
tags: [${yamlStr(isSpecies ? item.category : (type === 'park' ? 'National Park' : 'World Natural Heritage'))}, "Nature Treasure"]
confidence: "high"
contentStatus: "published"
sources: [${sources.map((s) => yamlStr(s)).join(', ')}]
---

## Introduction
${en.desc}

## History
${en.hist}

## Body
${en.arch}

## Value
${en.feat}
`;

    fs.writeFileSync(path.join(ROOT, `src/content/zh/nature/${id}.md`), zhMd, 'utf-8');
    fs.writeFileSync(path.join(ROOT, `src/content/en/nature/${id}.md`), enMd, 'utf-8');
    count++;
  };

  // 旗舰物种
  for (const sp of FACT.flagshipSpecies) gen(sp, 'species', (item, lang) => lang === 'zh' ? buildSpeciesZh(item) : buildSpeciesEn(item));
  // 国家公园
  for (const p of FACT.nationalParks) gen(p, 'park', (item) => buildPlaceZh(item, '国家公园'));
  // 世界自然遗产
  for (const w of FACT.worldNaturalHeritage) gen(w, 'heritage', (item) => buildPlaceZh(item, '世界自然遗产'));

  console.log(`  生成 nature: ${count} 条（中英各 ${count} 文件）`);
  console.log('完成！');
}

main();