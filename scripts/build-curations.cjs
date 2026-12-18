const fs = require('fs');
const matter = require('gray-matter');
const ledger = require('../data/image-ledger.json');
const img = new Map(ledger.images.map((x) => [`${x.itemSite}:${x.itemId}`, x]));

function meta(site, id) {
  const rel = (lang) => {
    try { return matter(fs.readFileSync(`src/content/${lang}/${site}/${id}.md`, 'utf8')).data; } catch { return {}; }
  };
  return { zh: rel('zh'), en: rel('en') };
}
function item(site, id, noteZh, noteEn) {
  const m = meta(site, id);
  const im = img.get(`${site}:${id}`);
  const pathZh = site === 'trails' ? `/trail/${id}/` : site === 'buildings' ? `/building/${id}/` : `/${site}/${id}/`;
  const pathEn = site === 'trails' ? `/en/trail/${id}/` : site === 'buildings' ? `/en/building/${id}/` : `/en/${site}/${id}/`;
  const ov = m.zh.collectionType === 'overseas';
  return {
    site, id,
    nameZh: m.zh.name || m.zh.title || id,
    nameEn: m.en.name || m.en.title || m.zh.name || id,
    pathZh, pathEn,
    noteZh: noteZh || m.zh.era || m.zh.provinceName || '',
    noteEn: noteEn || m.en.era || m.zh.era || m.zh.provinceName || '',
    image: im?.publicUrl || '',
    imageAltZh: im?.descriptionZh || m.zh.name || id,
    imageAltEn: im?.descriptionEn || m.en.name || m.zh.name || id,
    overseas: ov,
  };
}
const overseasPool = ledger.images.filter((x) => x.itemSite === 'relics' && /海外/.test(x.itemCategoryZh || '')).slice(0, 6);
// fallback: choose known overseas ids from frontmatter
const overseasIds = [];
for (const f of fs.readdirSync('src/content/zh/relics')) {
  const d = matter(fs.readFileSync('src/content/zh/relics/' + f, 'utf8')).data;
  if (d.collectionType === 'overseas' && d.contentStatus === 'published') overseasIds.push(d);
}
const byMuseum = new Map();
for (const d of overseasIds) { const arr = byMuseum.get(d.museumId) || []; arr.push(d); byMuseum.set(d.museumId, arr); }
// 每个博物馆优先挑选不同门类，保证专题的器物谱系广度
const pickedByMuseum = new Map();
for (const [mid, arr] of byMuseum.entries()) {
  const byCat = new Map();
  for (const d of arr) { const k = d.category || '其他'; const a = byCat.get(k) || []; a.push(d); byCat.set(k, a); }
  const out = [];
  let round = 0;
  while (out.length < 4) {
    let added = false;
    for (const a of byCat.values()) { if (a[round]) { out.push(a[round]); added = true; if (out.length >= 4) break; } }
    if (!added) break; round++;
  }
  pickedByMuseum.set(mid, out);
}
const maxPerMuseum = Math.min(4, Math.max(...[...pickedByMuseum.values()].map((a) => a.length)));
const overseasPick = [];
for (let round = 0; round < maxPerMuseum; round++) {
  for (const mid of ['aic-chicago', 'cleveland-museum', 'met-new-york']) {
    const d = pickedByMuseum.get(mid)?.[round];
    if (d) overseasPick.push(d);
  }
}
const chosenOverseas = overseasPick.slice(0, 12).map((d) => item('relics', d.id));

const curations = [
  {
    slug: 'overseas-museums', order: 1,
    titleZh: '海外馆藏：世界博物馆里的中国国宝', titleEn: 'Overseas Collections: Chinese Treasures in World Museums',
    kickerZh: '策展专题 01', kickerEn: 'CURATED 01',
    leadZh: '从芝加哥到克利夫兰，从纽约到更远的地方，一批中国文物在海外博物馆中被收藏、研究与展示。它们与故土的遗址、技艺和文献共同构成理解中国文明的另一条路径。本专题以馆藏地为节点，把地图上的坐标与文物的来历重新连接起来。',
    leadEn: 'From Chicago to Cleveland and New York, Chinese works of art preserved in overseas museums form another route into Chinese civilisation. This curatorial feature reconnects museum locations on the map with the histories of the objects themselves.',
    items: chosenOverseas,
    trailIds: [],
    mapQuery: 'museum',
  },
  {
    slug: 'five-kilns', order: 2,
    titleZh: '宋代五大名窑与名窑谱系', titleEn: 'The Five Great Kilns and the Song Ceramic World',
    kickerZh: '策展专题 02', kickerEn: 'CURATED 02',
    leadZh: '汝、官、哥、钧、定，明代文献所归纳的“五大名窑”成为宋代瓷器审美的代名词。然而宋瓷的真正版图远比五窑广阔：耀州、磁州、龙泉、景德镇等窑场以各自的面貌回应着同一个时代的饮茶、陈设与贸易需求。本专题从传世器与烧制技艺两个维度，呈现宋瓷的层次与谱系。',
    leadEn: 'Ru, Guan, Ge, Jun and Ding — the “five great kilns” named in Ming texts — have come to stand for Song ceramic taste. This feature pairs surviving vessels with living craft traditions to show a wider ceramic landscape that also included Yaozhou, Cizhou, Longquan and Jingdezhen.',
    items: [
      item('relics', 'ru-kiln-sky-blue-zun-with-bow-string-pattern'), item('relics', 'cma-1957-40'), item('relics', 'guan-kiln-vase-with-bow-string-pattern'),
      item('relics', 'guan-kiln-zun-with-tubular-handles'), item('relics', 'jun-kiln-moon-white-zun-with-flanges'), item('relics', 'ding-kiln-white-glazed-dragon-head-bottle'),
      item('relics', 'yaozhou-kiln-celadon-ewer-with-overhead-handle'), item('craft', 'cizhou-kiln'), item('craft', 'yaozhou-kiln-porcelain'), item('craft', 'longquan-celadon'), item('craft', 'jian-ware'),
    ],
    trailIds: ['five-kilns'],
  },
  {
    slug: 'jiangnan-gardens', order: 3,
    titleZh: '江南园林：咫尺山林的营造智慧', titleEn: 'Jiangnan Gardens: Landscapes within Arm’s Reach',
    kickerZh: '策展专题 03', kickerEn: 'CURATED 03',
    leadZh: '苏州、扬州、无锡、上海与岭南的园林，以叠山、理水、建筑与花木在有限用地中经营出无限意境。它们既是文人生活方式的物化，也是中国空间美学的集大成者。本专题沿着“城市山林”的线索，串联江南与北方皇家园林，并延伸至“江南园林”主题路线。',
    leadEn: 'Gardens in Suzhou, Yangzhou, Wuxi, Shanghai and Lingnan shape infinite scenery from bounded ground through rockery, water, architecture and planting. This feature traces the ideal of “mountains and forests in the city”, connecting Jiangnan gardens with imperial gardens to the north.',
    items: [
      item('buildings', 'jiangsu/jiangsu-zhuozheng-garden'), item('buildings', 'jiangsu/jiangsu-liuyuan-garden'), item('buildings', 'jiangsu/jiangsu-wangshi-garden'),
      item('buildings', 'jiangsu/jiangsu-canglang-pavilion'), item('buildings', 'jiangsu/jiangsu-shi-zi-lin'), item('buildings', 'jiangsu/jiangsu-jichang-garden'),
      item('buildings', 'guangdong/guangdong-qinghui-garden'), item('buildings', 'shanghai/shanghai-yu-garden'), item('buildings', 'beijing/beijing-summer-palace'), item('buildings', 'hebei/hebei-chengde-summer-resort'),
    ],
    trailIds: ['jiangnan-gardens'],
  },
  {
    slug: 'grottoes', order: 4,
    titleZh: '石窟艺术走廊：从河西到中原的崖壁史诗', titleEn: 'Grotto Art Corridor: Rock-Cut Epics from Hexi to the Central Plains',
    kickerZh: '策展专题 04', kickerEn: 'CURATED 04',
    leadZh: '沿着丝绸之路东传的佛教艺术，在河西走廊与中原山崖上留下了莫高窟、麦积山、炳灵寺、天梯山、榆林窟、云冈与龙门等石窟群。壁画、彩塑与造像在崖壁上层层累积，记录了北朝至唐宋的信仰、技术与审美变迁。',
    leadEn: 'Buddhist art travelling along the Silk Roads left cave-temple complexes across the Hexi Corridor and the Central Plains — Mogao, Maijishan, Bingling, Tiantishan, Yulin, Yungang and Longmen. Murals, painted sculpture and rock-cut images record religious life and artistic change from the Northern dynasties to the Tang and Song.',
    items: [
      item('buildings', 'gansu/gansu-mogao-grottoes'), item('buildings', 'gansu/gansu-maijishan-grottoes'), item('buildings', 'gansu/gansu-bingling-temple-grottoes'),
      item('buildings', 'gansu/gansu-tianti-mountain-grottoes'), item('buildings', 'gansu/gansu-yulin-cave'), item('buildings', 'shanxi/shanxi-yungang-grottoes'), item('buildings', 'henan/henan-longmen-grottoes'),
    ],
    trailIds: ['grotto-art-corridor'],
  },
  {
    slug: 'tea-culture', order: 5,
    titleZh: '茶文化：一片树叶的技艺与道路', titleEn: 'Tea Culture: The Craft and Routes of a Leaf',
    kickerZh: '策展专题 05', kickerEn: 'CURATED 05',
    leadZh: '从采收、萎凋、杀青、揉捻到焙火与拼配，不同茶类在数百年间发展出各自严密的工序；而茶马古道又将产区、运输与边疆生活联结为一张流动的网络。本专题把国家级非遗制茶技艺与“茶马古道”路线放在一起阅读。',
    leadEn: 'From picking and withering to firing, rolling and blending, each tea type developed its own rigorous steps; the ancient tea-horse road then linked producing regions, transport and life on the frontier. This feature reads national intangible-heritage tea-making skills alongside the tea-horse caravan route.',
    items: [
      item('craft', 'longjing-tea-processing'), item('craft', 'wuyi-rock-tea'), item('craft', 'pu-er-tea-processing'), item('craft', 'chaozhou-gongfu-tea'),
      item('craft', 'anhua-qianliang-tea'), item('craft', 'fuding-white-tea'), item('craft', 'mengding-tea'), item('craft', 'junshan-yinzhen-tea'),
      item('craft', 'xinyang-maojian-tea'), item('craft', 'yixing-black-tea'),
    ],
    trailIds: ['teahorse'],
  },
  {
    slug: 'silk-road', order: 6,
    titleZh: '丝绸之路：跨越绿洲与海洋的文明网络', titleEn: 'The Silk Roads: Networks across Oases and Seas',
    kickerZh: '策展专题 06', kickerEn: 'CURATED 06',
    leadZh: '丝绸之路不是一条固定的道路，而是穿越沙漠、绿洲、草原与海洋的交通与交流网络。石窟、佛塔、三彩胡俑与西行求法记构成这条网络的物质与文本证据；沿着河西走廊一路西行，可以看到不同文明在驿站、关隘与寺院中彼此照面。',
    leadEn: 'The Silk Roads were not a single road but a shifting network of routes across deserts, oases, steppes and seas. Grottoes, pagodas, sancai figures and pilgrimage records provide material and textual evidence; travelling west along the Hexi Corridor reveals where civilisations met at stations, passes and monasteries.',
    items: [
      item('relics', 'tri-colour-glazed-camel-with-musicians-2'), item('relics', 'tri-colour-glazed-camel-with-musicians'), item('relics', 'aic-32532'),
      item('relics', 'met-53957'), item('buildings', 'gansu/gansu-mogao-grottoes'), item('buildings', 'gansu/gansu-maijishan-grottoes'), item('buildings', 'gansu/gansu-yulin-cave'),
    ],
    trailIds: ['silk-road', 'grotto-art-corridor', 'datang-xiyuji', 'xuxiake-journey'],
  },
].sort((a, b) => a.order - b.order);

fs.writeFileSync('src/data/curations.json', JSON.stringify({ version: '1.0', curations }, null, 1));
console.log('curations', curations.map((c) => `${c.slug}:${c.items.length}`).join(', '));
console.log('items sample', curations[0].items.slice(0, 2).map((x) => x.nameZh));