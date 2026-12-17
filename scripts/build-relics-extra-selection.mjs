import fs from 'node:fs';
const PICK = {
  'boat-shaped-painted-pottery-vessel-with-net-pattern': ['File:船形彩陶壶08768.jpg'],
  'boyuan-tie': ['File:王珣行书伯远帖卷.png', '王珣'],
  'bronze-screen-components': ['File:Bronze_screen_parts_at_Nanyue_King_Museum_01.jpg'],
  'calligraphy-of-masters': ['File:黄庭坚草书诸上座帖卷.png', '黄庭坚'],
  'cao-quan-stele-rubbing': ['File:Caoquan_Bei_-_144020.jpg'],
  'court-ladies-waving-fan': ['File:周昉挥扇仕女图卷.png', '周昉'],
  'cowrie-container-with-oath-taking-scene': ['File:20260408_Bronze_Cowrie_Container.jpg'],
  'da-ke-ding': ['File:大克鼎_162524.jpg'],
  'dense-snow-on-reed-banks': ['File:梁师闵芦汀密雪图卷.png', '梁师闵'],
  'guan-kiln-vase-with-bow-string-pattern': ['File:Celadon_Vase_with_Bowstring_Patterns,_Guan_Ware,_2016-09.jpg'],
  'herding-horses-by-wei-yan': ['File:李公麟临韦偃牧放图卷.png', '李公麟'],
  'hu-gui': ['File:Hu_Gui_02.jpg'],
  'insects-and-birds': ['File:黄筌写生珍禽图卷.png', '黄筌'],
  'jade-yue-with-deity-and-beast-mask': ['File:良渚神人兽面纹玉钺,_2023-09-26_02.jpg'],
  'jun-kiln-moon-white-zun-with-flanges': ['File:Moon-white_Glazed_Zun_Vessel_with_Vertical_Ridges,_Jun_Ware,_2016-09.jpg'],
  'lacquered-plate-with-ji-zha': ['File:2026-08-01_朱然墓《漆望·吴境》珍贵漆木器特展_02.jpg'],
  'mengdian-tie': ['File:仲尼梦奠帖.jpg', '欧阳询'],
  'nestorian-stele': ['File:大秦景教流行中国碑-唐建中二年（781）-释景净撰_吕秀岩书-西安碑林第二室_2023-09-29_01.jpg'],
  'orchid-pavilion-preface-feng-chengsu-copy': ['File:LantingXu_Shenglongben.jpg', '冯承素'],
  'painted-pottery-basin-with-dancing-figures': ['File:20251026_Painted_Pottery_Basin_with_Dancing_Figures.jpg'],
  'painted-pottery-basin-with-human-face-and-fish-design': ['File:人面鱼纹形彩陶盆08737.jpg'],
  'pines-and-golden-palace': ['File:赵伯骕万松金阙图卷.png', '赵伯骕'],
  'qiang-pan-water-vessel': ['File:陕西宝鸡扶风县庄白村-史墙盘-西周-宝鸡周原博物院_01.jpg'],
  'que-tower-mural': ["File:Prince_Yide's_tomb,_towers.jpg"],
  'resting-after-the-hunt': ['File:胡瓌卓歇图卷.png', '胡瓌'],
  'shang-zilong-ding': ['File:20251026_Zi_Long_Ding_01.jpg'],
  'shurangama-sutra-essentials': ['File:王安石_行书楞严经旨要卷.jpg', '王安石'],
  'silver-belt-hook': ['File:Silver_belt_buckle_with_inlaid_gold_and_jade_animal_head,_NMC.jpg'],
  'silver-cylinder-with-tortoise': ['File:Guifu_Lunyu_Yuzhu_Jiuchoutong_-_150725095.JPG'],
  'snowy-scene-on-a-fishing-village': ['File:王诜渔村小雪图卷.png', '王诜'],
  't-shaped-silk-painting': ['File:T-shaped_Painting_on_Silk_-_Google_Art_Project.jpg'],
  'white-glazed-flask-with-green-splashes': ['File:20260408_White-Glazed_and_Green-Painted_Vase_with_Long_Neck.jpg'],
  'wooden-pearl-relary-standard': ['File:瑞光寺塔出土真珠舍利宝幢.jpg'],
  'yuan-blue-and-white-meiping-with-xiao-he-pursuing-han-xin': ['File:Xiao_He_meiping.jpg'],
  'gaoyi-tu-seven-sages': ['File:孙位_高逸图卷.jpg', '孙位'],
  'five-oxen': ['File:韩滉五牛图卷.png', '韩滉'],
  'summer-mountains-and-river-crossing': ['File:Dong Yuan. Jiangnan Summer View. 50х320см. Liaoning Provincial Museum.jpg'],
  'bronze-chariot-and-horses': ['File:2014 Qin Shihuang Bronze Chariot Horses.jpg'],
  'painted-pottery-plate-with-coiled-dragon': ['File:陶彩绘龙纹盘,_2024-06-22_01.jpg'],
  'bronze-square-hu-with-lotus-and-crane': ['File:20260520_Rectangular_Pots_with_Lotus_Petal_Cover_and_Crane_Decoration_01.jpg'],
  'jingyun-bronze-bell': ['File:景云钟-西安碑林_2023-09-29_01.jpg'],
  'lushan-kiln-black-glazed-drum-with-blue-splashes': ['File:Speckle-glazed_Waist_Drum,_Lushan_Ware,_2016-09.jpg'],
  'poems-on-tiaoxi-stream': ['File:米芾行书苕溪诗卷.png', '米芾'],
  'multi-section-jade-pendant-with-linked-rings': ['File:十六节龙凤玉挂饰，2015-04-06_01.jpg'],
  'ivory-carving-with-double-birds-and-sun': ['File:双鸟朝阳纹牙雕,_2023-09-26_01.jpg'],
  'large-bronze-ding-of-zhu-ke': ['File:铸客大鼎1.jpg'],
  'painted-pottery-two-handled-bottle-with-human-figure': ['File:仰韶文化人头形器口彩陶瓶.jpg'],
  'cai-xiang-self-written-poems': ['File:蔡襄行书自书诗卷.png', '蔡襄'],
  'poem-on-zhang-haohao': ['File:杜牧行书张好好诗卷.png', '杜牧'],
  'scholar-in-a-landscape': ['File:卫贤高士图卷.jpg', '卫贤'],
  'shanjianlu-vinaya-scroll': ['File:国诠楷书善见律卷.png', '国诠'],
  'lin-bu-self-written-poems': ['File:林逋行书自书诗卷.png', '林逋'],
  'shenxian-qiju-fa-tie': ['File:杨凝式书神仙起居法卷.png', '杨凝式'],
  'changsha-kiln-celadon-jar-with-brown-and-blue-splashes': ['File:20241025_Brown_Glazed_Porcelain_Jar_with_Two_Handles_and_Blue_Decoration,_Tang_Dynasty.jpg'],
  'jade-pendant-set-of-the-marquis-of-jin-s-wife': ['File:20250602 Jade pendants in the Shanxi Museum.jpg'],
  'silver-tin-staff-with-twelve-rings': ['File:Famen Temple Staff.png'],
  'mural-of-lou-rui-s-procession': ['File:Riders on Horseback, Northern Qi Dynasty.jpg'],
  'polo-painting-mural': ['File:Tang court playing Polo.jpg'],
  'painted-pottery-two-handled-jar-with-applied-human-figures': ['File:Neolithic pottery jar with nude figure, Majiayao Culture,Qinghai,1974.JPG'],
};
const sources = [
  'data/image-candidates-relics-rest.json',
  'data/image-candidates-relics-extra.json',
  'data/image-candidates-relics-wikipedia.json',
  'data/image-candidates-search.json',
  'data/image-candidates-commons.json',
  'data/image-candidates-commons-expanded.json',
];
const metas = new Map();
for (const f of sources) {
  const d = JSON.parse(fs.readFileSync(f, 'utf8'));
  const map = d.meta || (d.results && f.includes('search') ? d.meta : null);
  if (!map) continue;
  for (const [k, v] of Object.entries(map)) {
    const norm = k.replace(/ /g, '_').toLowerCase();
    if (!metas.has(norm)) metas.set(norm, v);
    if (!metas.has(k.toLowerCase())) metas.set(k.toLowerCase(), v);
  }
}
const wiki = JSON.parse(fs.readFileSync('data/image-candidates-wiki.json', 'utf8'));
for (const it of wiki) for (const w of it.wiki || []) if (w.meta?.title) {
  metas.set(w.meta.title.replace(/ /g, '_').toLowerCase(), w.meta);
  metas.set(w.meta.title.toLowerCase(), w.meta);
}
function findMeta(key) {
  const variants = [key, key.replace(/ /g, '_'), key.replace(/_/g, ' ')];
  for (const v of variants) {
    const m = metas.get(v.toLowerCase()) || metas.get(v.replace(/ /g, '_').toLowerCase());
    if (m) return m;
  }
  return null;
}
const allowed = /^(cc0|public domain|pd|cc by(-sa)?\s*\d(\.\d)?)$/i;
const out = [];
const bad = [];
const misc = new Map();
for (const [id, [key, override]] of Object.entries(PICK)) {
  const m = findMeta(key);
  if (!m) { bad.push([id, key, 'NO_META']); continue; }
  const license = (m.license || '').trim();
  const width = m.width || 0, height = m.height || 0;
  const artist = override || (m.artist || '').trim() || 'Unknown author (public domain artwork)';
  const mime = m.mime || '';
  if (!allowed.test(license)) { bad.push([id, key, 'LICENSE:' + license]); continue; }
  if (width < 600 || !/image\/(jpeg|png)/.test(mime)) { bad.push([id, key, `DIM:${width}x${height} ${mime}`]); continue; }
  let thumb = m.thumb || '';
  let url = m.url || '';
  if (!thumb && url) thumb = url;
  if (!m.page) { bad.push([id, key, 'NO_PAGE']); continue; }
  out.push({ site: 'relics', slug: id, title: m.title || key, meta: { title: m.title || key, mime, width, height, url, thumb, page: m.page, license, artist: artist.slice(0, 200), desc: (m.desc || '').slice(0, 300), source: m.source || m.credit || 'Wikimedia Commons' } });
}
fs.writeFileSync('data/image-selection-relics-extra.json', JSON.stringify(out, null, 1));
console.log('selected', out.length, 'bad', bad.length);
for (const b of bad) console.log('BAD', b.join(' | '));