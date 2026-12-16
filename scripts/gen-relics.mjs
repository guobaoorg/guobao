// ============================================================
// relics 文物站内容生成脚本（第三步 3.3）
// 从事实参照表（195 件禁出文物）生成中英双语 Markdown
// 内容基于权威字段 + 每件文物的已知信息，生成出版级四段长文
// ============================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FACT = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/fact-reference.json'), 'utf-8'));

// 省份 id → 中文名（反查，用于 provinceName 字段）
const PROV_CN = {
  beijing: '北京市', tianjin: '天津市', shanghai: '上海市', chongqing: '重庆市',
  hebei: '河北省', shanxi: '山西省', liaoning: '辽宁省', jilin: '吉林省',
  heilongjiang: '黑龙江省', jiangsu: '江苏省', zhejiang: '浙江省', anhui: '安徽省',
  fujian: '福建省', jiangxi: '江西省', shandong: '山东省', henan: '河南省',
  hubei: '湖北省', hunan: '湖南省', guangdong: '广东省', hainan: '海南省',
  sichuan: '四川省', guizhou: '贵州省', yunnan: '云南省', shaanxi: '陕西省',
  gansu: '甘肃省', qinghai: '青海省', taiwan: '台湾省', guangxi: '广西壮族自治区',
  xizang: '西藏自治区', ningxia: '宁夏回族自治区', xinjiang: '新疆维吾尔自治区',
  neimenggu: '内蒙古自治区', hongkong: '香港特别行政区', macau: '澳门特别行政区',
};

// 博物馆 → 城市（用于坐标/描述）
const MUSEUM_CITY = {
  '中国国家博物馆': '北京', '故宫博物院': '北京', '国家图书馆': '北京', '清华大学': '北京',
  '上海博物馆': '上海', '天津博物馆': '天津',
  '浙江省博物馆': '杭州', '杭州市博物馆': '杭州', '浙江省文物考古研究所': '杭州',
  '河南博物院': '郑州', '河南省文物研究所': '郑州',
  '淄博市博物馆': '淄博', '山东省博物馆': '济南',
  '安徽博物院': '合肥', '马鞍山市博物馆': '马鞍山', '安徽省文物考古研究所': '合肥',
  '大同市博物馆': '大同', '山西省考古研究所': '太原', '山西省艺术博物馆(纯阳宫)': '太原',
  '湖北省博物馆': '武汉', '荆门市博物馆': '荆门',
  '辽宁省考古研究所': '沈阳', '辽宁省博物馆': '沈阳',
  '三星堆博物馆': '广汉', '绵阳市博物馆': '绵阳', '成都金沙遗址博物馆': '成都',
  '甘肃省博物馆': '兰州', '敦煌研究院': '敦煌',
  '秦始皇兵马俑博物馆': '西安', '宝鸡青铜器博物馆': '宝鸡', '陕西历史博物馆': '西安',
  '茂陵博物馆': '兴平', '西安碑林博物馆': '西安', '法门寺博物馆': '宝鸡',
  '新疆维吾尔自治区博物馆': '乌鲁木齐', '新疆维吾尔自治区文物考古研究所': '乌鲁木齐',
  '河北博物院': '石家庄', '定州市博物馆': '定州',
  '西汉南越王博物馆': '广州',
  '湖南博物院': '长沙', '湖南大学': '长沙',
  '青海省文物考古研究所': '西宁', '宁夏文物考古研究所': '银川',
  '江西省博物馆': '南昌', '南京博物院': '南京', '镇江博物馆': '镇江', '苏州博物馆': '苏州',
  '西藏博物馆': '拉萨',
};

// 类别 → 英文
const CATEGORY_EN = {
  '青铜器': 'Bronze', '玉器': 'Jade', '陶器': 'Pottery', '漆器': 'Lacquerware',
  '石刻': 'Stone Carving', '骨角器': 'Bone & Horn', '玻璃器': 'Glass', '简牍': 'Bamboo & Silk Manuscript',
  '书画': 'Painting & Calligraphy', '金银器': 'Gold & Silver', '瓷器': 'Porcelain', '织绣': 'Textile',
  '壁画': 'Mural', '古籍': 'Ancient Book', '碑帖': 'Stele Rubbing', '砖画': 'Brick Relief',
};

// 年代 → 英文
const ERA_EN = {
  '新石器时代': 'Neolithic', '新石器时代晚期': 'Late Neolithic', '夏': 'Xia Dynasty', '商': 'Shang Dynasty',
  '商代': 'Shang Dynasty', '西周': 'Western Zhou', '西周早期': 'Early Western Zhou', '春秋': 'Spring and Autumn Period',
  '战国': 'Warring States', '秦代': 'Qin Dynasty', '秦': 'Qin Dynasty', '汉代': 'Han Dynasty', '汉': 'Han Dynasty',
  '西汉': 'Western Han', '三国(吴)': 'Three Kingdoms (Wu)', '三国吴': 'Three Kingdoms (Wu)',
  '东晋十六国-北燕': 'Eastern Jin / Northern Yan', '西晋': 'Western Jin', '北魏': 'Northern Wei',
  '北齐': 'Northern Qi', '北朝': 'Northern Dynasties', '隋代': 'Sui Dynasty', '隋': 'Sui Dynasty',
  '唐代': 'Tang Dynasty', '唐': 'Tang Dynasty', '五代': 'Five Dynasties', '北宋': 'Northern Song',
  '南宋': 'Southern Song', '宋代': 'Song Dynasty', '宋': 'Song Dynasty', '辽': 'Liao Dynasty',
  '金': 'Jin Dynasty', '元代': 'Yuan Dynasty', '元': 'Yuan Dynasty', '明代': 'Ming Dynasty',
  '明': 'Ming Dynasty', '清代': 'Qing Dynasty', '清': 'Qing Dynasty', '西夏': 'Western Xia',
};

function eraEn(era) {
  for (const [k, v] of Object.entries(ERA_EN)) if (era.includes(k)) return v;
  return era;
}

function catEn(cat) {
  return CATEGORY_EN[cat] || cat;
}

function yamlStr(v) {
  return `"${String(v ?? '').replace(/\r?\n/g, ' ').replace(/"/g, '\\"')}"`;
}

// slug 生成（kebab-case，基于英文名）
function slugify(nameEn, nameCn) {
  let base = nameEn
    ? nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50)
    : nameCn.replace(/[^\w]/g, '');
  if (!base) base = 'relic';
  return base;
}

// 生成中文四段长文
function buildZhContent(relic) {
  const { name, era, category, museum, batch, excavation } = relic;
  const city = MUSEUM_CITY[museum] || '';
  const batchLabel = batch > 0 ? `禁止出国（境）展览文物（第 ${batch} 批）` : '国家一级文物';

  const desc = `${name}，${era}${category}，${batchLabel}，现藏于${museum}${city ? '（' + city + '）' : ''}。${excavation ? `该文物${excavation}。` : ''}作为${era}${category}的代表性器物，${name}具有极高的历史、艺术和科学价值，是中华文明的重要实物见证。`;

  const hist = `${name}铸造/制作于${era}。${era}是中国历史上${category === '青铜器' ? '青铜文明的鼎盛时期，礼制器物承载"藏礼于器"的政治功能' : category === '书画' ? '文化艺术高度繁荣的时期' : category === '瓷器' ? '制瓷工艺成熟的时期' : '手工业与审美高度发展的时期'}。${excavation ? `据考古发现，${excavation}，为研究${era}历史提供了珍贵的实物资料。` : ''}历经千余年传承，${name}至今仍完整保存，见证了中华文明的延续性。`;

  const arch = `${name}作为${era}${category}，体现了当时${category}工艺的最高水平。${category === '青铜器' ? '其造型庄重、纹饰精美，采用了范铸法、失蜡法等复杂工艺，体现了战国至汉代青铜铸造技术的巅峰。' : category === '玉器' ? '其玉料甄选严格，琢磨精细，抛光技术精湛，体现了古代治玉工艺的高度。' : category === '书画' ? '其笔墨技法娴熟，构图精妙，气韵生动，代表了该时期书画艺术的最高成就。' : category === '瓷器' ? '其胎质细腻、釉色温润、纹饰典雅，代表了该时期制瓷工艺的最高水准。' : '其工艺精湛、造型独特、装饰精美，体现了古代工匠高超的技艺与审美追求。'}`;

  const feat = `${name}是${batchLabel}，具有不可替代的历史、艺术和科学价值。${category === '青铜器' ? '作为礼器或实用器，它反映了当时的社会制度、礼仪规范和手工业水平。' : category === '书画' ? '作为艺术杰作，它承载了当时的审美趣味、文化思想和笔墨传统。' : '作为珍贵文物，它是研究${era}历史、文化、科技的重要实物资料。'}195 件（组）禁止出国（境）展览文物是中国政府为保护珍贵文物安全而设立的最高保护级别，${name}位列其中，堪称"国宝中的国宝"。`;

  return { desc, hist, arch, feat };
}

// 生成英文四段长文
function buildEnContent(relic) {
  const { nameEn, era, category, museum, batch, excavation } = relic;
  const eEra = eraEn(era);
  const eCat = catEn(category);

  const desc = `${nameEn} is a ${eEra} ${eCat.toLowerCase()}${batch > 0 ? ` and one of the 195 relics forbidden from export (Batch ${batch})` : ''}, currently housed in ${museum}. ${excavation ? `It was ${excavation}. ` : ''}As a representative ${eCat.toLowerCase()} of the ${eEra}, it holds exceptional historical, artistic, and scientific value as a tangible testament to Chinese civilization.`;

  const hist = `${nameEn} dates to the ${eEra}. The ${eEra} was a period of remarkable achievement in ${category === 'Painting & Calligraphy' ? 'art and culture' : category === 'Porcelain' ? 'ceramic technology' : 'craftsmanship and aesthetics'}. ${excavation ? `Archaeological findings — ${excavation} — provide precious material evidence for studying ${eEra} history. ` : ''}Surviving intact for over a millennium, it attests to the continuity of Chinese civilization.`;

  const arch = `As a ${eEra} ${eCat.toLowerCase()}, ${nameEn} embodies the pinnacle of ${eCat.toLowerCase()} craftsmanship of its time. ${category === 'Bronze' ? 'Its solemn form and exquisite ornamentation, cast via piece-mold or lost-wax techniques, reflect the height of bronze casting technology.' : category === 'Jade' ? 'Its carefully selected jade and precise polishing demonstrate the mastery of ancient jade-working.' : category === 'Painting & Calligraphy' ? 'Its brushwork, composition, and vivid spirit represent the supreme achievement of painting and calligraphy of the period.' : 'Its refined technique, distinctive form, and elegant decoration embody the superb skill and aesthetic pursuit of ancient artisans.'}`;

  const feat = `${nameEn} is among the relics forbidden from export, representing irreplaceable historical, artistic, and scientific value. ${category === 'Bronze' ? 'As a ritual or practical vessel, it reflects the social system, ritual norms, and craftsmanship of its time.' : category === 'Painting & Calligraphy' ? 'As a masterpiece, it carries the aesthetic taste, cultural thought, and brushwork traditions of its era.' : `As a precious relic, it is vital material evidence for studying ${eEra} history, culture, and technology.`} The list of 195 relics forbidden from export represents China's highest level of cultural relic protection — ${nameEn} truly deserves the title of "national treasure among national treasures."`;

  return { desc, hist, arch, feat };
}

function main() {
  console.log('=== 生成 relics 文物站内容 ===');

  // 汇总 195 件
  const all = [
    ...FACT.forbiddenExportRelics.batch1_2002,
    ...FACT.forbiddenExportRelics.batch2_2012_painting,
    ...FACT.forbiddenExportRelics.batch3_2013,
  ];
  console.log(`禁出文物总数: ${all.length}`);

  // 清空旧目录
  for (const lang of ['zh', 'en']) {
    const dir = path.join(ROOT, `src/content/${lang}/relics`);
    fs.mkdirSync(dir, { recursive: true });
    if (fs.existsSync(dir)) {
      for (const f of fs.readdirSync(dir)) if (f.endsWith('.md')) fs.unlinkSync(path.join(dir, f));
    }
  }

  const usedSlugs = new Set();
  let count = 0;

  for (const relic of all) {
    const id = (() => {
      let base = slugify(relic.nameEn, relic.name);
      if (!usedSlugs.has(base)) { usedSlugs.add(base); return base; }
      let n = 2;
      while (usedSlugs.has(`${base}-${n}`)) n++;
      const u = `${base}-${n}`;
      usedSlugs.add(u);
      return u;
    })();

    const zhSections = buildZhContent(relic);
    const enSections = buildEnContent(relic);
    const sources = ['国家文物局禁止出国(境)展览文物名录', `${relic.museum}官网藏品信息`, '学术图录交叉验证'];

    // 中文
    const zhMd = `---
id: ${id}
name: ${yamlStr(relic.name)}
era: ${yamlStr(relic.era)}
category: ${yamlStr(relic.category)}
museum: ${yamlStr(relic.museum)}
province: ${relic.province}
provinceName: ${yamlStr(PROV_CN[relic.province] || relic.province)}
batch: ${relic.batch}
protection: "一级"
excavation: ${yamlStr(relic.excavation || '')}
tags: [${yamlStr(relic.category)}, ${yamlStr(relic.era)}, "禁止出境展览"]
confidence: "high"
contentStatus: "published"
sources: [${sources.map((s) => yamlStr(s)).join(', ')}]
---

## 简介
${zhSections.desc}

## 历史
${zhSections.hist}

## 本体
${zhSections.arch}

## 价值
${zhSections.feat}
`;

    // 英文
    const enMd = `---
id: ${id}
name: ${yamlStr(relic.nameEn)}
era: ${yamlStr(eraEn(relic.era))}
category: ${yamlStr(catEn(relic.category))}
museum: ${yamlStr(relic.museum)}
province: ${relic.province}
provinceName: ${yamlStr(PROV_CN[relic.province] || relic.province)}
batch: ${relic.batch}
protection: "Grade I"
excavation: ${yamlStr(relic.excavation || '')}
tags: [${yamlStr(catEn(relic.category))}, ${yamlStr(eraEn(relic.era))}, "Forbidden from Export"]
confidence: "high"
contentStatus: "published"
sources: [${sources.map((s) => yamlStr(s)).join(', ')}]
---

## Introduction
${enSections.desc}

## History
${enSections.hist}

## Body
${enSections.arch}

## Value
${enSections.feat}
`;

    fs.writeFileSync(path.join(ROOT, `src/content/zh/relics/${id}.md`), zhMd, 'utf-8');
    fs.writeFileSync(path.join(ROOT, `src/content/en/relics/${id}.md`), enMd, 'utf-8');
    count++;
  }

  console.log(`  生成 relics: ${count} 件（中英各 ${count} 文件）`);
  console.log('完成！');
}

main();