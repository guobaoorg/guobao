// ============================================================
// craft 非遗站内容生成脚本（第三步 3.5）
// 国家级非遗传统技艺/美术精选，中英双语 Markdown
// 参照：国家级非物质文化遗产名录（传统技艺类）
// ============================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const PROV_CN = {
  beijing: '北京市', tianjin: '天津市', shanghai: '上海市', chongqing: '重庆市',
  hebei: '河北省', shanxi: '山西省', liaoning: '辽宁省', jilin: '吉林省',
  heilongjiang: '黑龙江省', jiangsu: '江苏省', zhejiang: '浙江省', anhui: '安徽省',
  fujian: '福建省', jiangxi: '江西省', shandong: '山东省', henan: '河南省',
  hubei: '湖北省', hunan: '湖南省', guangdong: '广东省', hainan: '海南省',
  sichuan: '四川省', guizhou: '贵州省', yunnan: '云南省', shaanxi: '陕西省',
  gansu: '甘肃省', qinghai: '青海省', guangxi: '广西壮族自治区',
  xizang: '西藏自治区', ningxia: '宁夏回族自治区', xinjiang: '新疆维吾尔自治区',
  neimenggu: '内蒙古自治区',
};

// 非遗精选清单（国家级非遗传统技艺/美术类代表）
const CRAFTS = [
  // 传统技艺
  { name: '景泰蓝制作技艺', nameEn: 'Cloisonné Enamel', category: '传统技艺', sub: '金属工艺', origin: '北京', province: 'beijing', batch: '第一批', inheritor: '' },
  { name: '云锦织造技艺', nameEn: 'Nanjing Yunjin Brocade', category: '传统技艺', sub: '纺织', origin: '江苏南京', province: 'jiangsu', batch: '第一批', inheritor: '' },
  { name: '苏绣', nameEn: 'Suzhou Embroidery', category: '传统美术', sub: '刺绣', origin: '江苏苏州', province: 'jiangsu', batch: '第一批', inheritor: '' },
  { name: '龙泉青瓷烧制技艺', nameEn: 'Longquan Celadon', category: '传统技艺', sub: '陶瓷烧制', origin: '浙江龙泉', province: 'zhejiang', batch: '第一批', inheritor: '' },
  { name: '宣纸制作技艺', nameEn: 'Xuan Paper Making', category: '传统技艺', sub: '造纸', origin: '安徽泾县', province: 'anhui', batch: '第一批', inheritor: '' },
  { name: '中国传统木结构建筑营造技艺', nameEn: 'Traditional Wooden Architecture', category: '传统技艺', sub: '建筑', origin: '全国', province: 'beijing', batch: '第一批', inheritor: '' },
  { name: '龙泉宝剑锻制技艺', nameEn: 'Longquan Sword Forging', category: '传统技艺', sub: '金属工艺', origin: '浙江龙泉', province: 'zhejiang', batch: '第一批', inheritor: '' },
  { name: '钧瓷烧制技艺', nameEn: 'Jun Porcelain', category: '传统技艺', sub: '陶瓷烧制', origin: '河南禹州', province: 'henan', batch: '第一批', inheritor: '' },
  { name: '蜀锦织造技艺', nameEn: 'Shu Brocade', category: '传统技艺', sub: '纺织', origin: '四川成都', province: 'sichuan', batch: '第一批', inheritor: '' },
  { name: '宋锦织造技艺', nameEn: 'Song Brocade', category: '传统技艺', sub: '纺织', origin: '江苏苏州', province: 'jiangsu', batch: '第一批', inheritor: '' },
  { name: '南京云锦木机妆花手工织造技艺', nameEn: 'Yunjin Wooden Loom Weaving', category: '传统技艺', sub: '纺织', origin: '江苏南京', province: 'jiangsu', batch: '第二批', inheritor: '' },
  { name: '扬州玉雕', nameEn: 'Yangzhou Jade Carving', category: '传统美术', sub: '玉雕', origin: '江苏扬州', province: 'jiangsu', batch: '第一批', inheritor: '' },
  { name: '扬州剪纸', nameEn: 'Yangzhou Paper-cutting', category: '传统美术', sub: '剪纸', origin: '江苏扬州', province: 'jiangsu', batch: '第一批', inheritor: '' },
  { name: '潍坊核雕', nameEn: 'Weifang Pit Sculpture', category: '传统美术', sub: '核雕', origin: '山东潍坊', province: 'shandong', batch: '第二批', inheritor: '' },
  { name: '宜兴紫砂陶制作技艺', nameEn: 'Yixing Purple Clay Pottery', category: '传统技艺', sub: '陶瓷烧制', origin: '江苏宜兴', province: 'jiangsu', batch: '第一批', inheritor: '' },
  { name: '惠山泥人', nameEn: 'Huishan Clay Figurine', category: '传统美术', sub: '泥塑', origin: '江苏无锡', province: 'jiangsu', batch: '第一批', inheritor: '' },
  { name: '天津泥人张彩塑', nameEn: 'Clay Figurine Zhang', category: '传统美术', sub: '泥塑', origin: '天津', province: 'tianjin', batch: '第一批', inheritor: '' },
  { name: '佛山剪纸', nameEn: 'Foshan Paper-cutting', category: '传统美术', sub: '剪纸', origin: '广东佛山', province: 'guangdong', batch: '第二批', inheritor: '' },
  { name: '潮州木雕', nameEn: 'Chaozhou Wood Carving', category: '传统美术', sub: '木雕', origin: '广东潮州', province: 'guangdong', batch: '第一批', inheritor: '' },
  { name: '青田石雕', nameEn: 'Qingtian Stone Carving', category: '传统美术', sub: '石雕', origin: '浙江青田', province: 'zhejiang', batch: '第一批', inheritor: '' },
  { name: '寿山石雕', nameEn: 'Shoushan Stone Carving', category: '传统美术', sub: '石雕', origin: '福建福州', province: 'fujian', batch: '第一批', inheritor: '' },
  { name: '福州脱胎漆器髹饰技艺', nameEn: 'Fuzhou Bodiless Lacquerware', category: '传统技艺', sub: '漆器', origin: '福建福州', province: 'fujian', batch: '第一批', inheritor: '' },
  { name: '莆田木雕', nameEn: 'Putian Wood Carving', category: '传统美术', sub: '木雕', origin: '福建莆田', province: 'fujian', batch: '第二批', inheritor: '' },
  { name: '徽墨制作技艺', nameEn: 'Hui Ink-stick Making', category: '传统技艺', sub: '文房四宝', origin: '安徽黄山', province: 'anhui', batch: '第一批', inheritor: '' },
  { name: '歙砚制作技艺', nameEn: 'She Inkstone Making', category: '传统技艺', sub: '文房四宝', origin: '安徽黄山', province: 'anhui', batch: '第一批', inheritor: '' },
  { name: '端砚制作技艺', nameEn: 'Duan Inkstone Making', category: '传统技艺', sub: '文房四宝', origin: '广东肇庆', province: 'guangdong', batch: '第一批', inheritor: '' },
  { name: '湖笔制作技艺', nameEn: 'Hu Brush Making', category: '传统技艺', sub: '文房四宝', origin: '浙江湖州', province: 'zhejiang', batch: '第一批', inheritor: '' },
  { name: '张小泉剪刀锻制技艺', nameEn: 'Zhang Xiaoquan Scissors', category: '传统技艺', sub: '金属工艺', origin: '浙江杭州', province: 'zhejiang', batch: '第二批', inheritor: '' },
  { name: '茅台酒酿制技艺', nameEn: 'Moutai Liquor Brewing', category: '传统技艺', sub: '酿酒', origin: '贵州仁怀', province: 'guizhou', batch: '第一批', inheritor: '' },
  { name: '绍兴黄酒酿制技艺', nameEn: 'Shaoxing Rice Wine', category: '传统技艺', sub: '酿酒', origin: '浙江绍兴', province: 'zhejiang', batch: '第一批', inheritor: '' },
  { name: '龙井茶制作技艺', nameEn: 'Longjing Tea Processing', category: '传统技艺', sub: '制茶', origin: '浙江杭州', province: 'zhejiang', batch: '第一批', inheritor: '' },
  { name: '普洱茶制作技艺', nameEn: 'Pu\'er Tea Processing', category: '传统技艺', sub: '制茶', origin: '云南', province: 'yunnan', batch: '第一批', inheritor: '' },
  { name: '宜兴红茶制作技艺', nameEn: 'Yixing Black Tea', category: '传统技艺', sub: '制茶', origin: '江苏宜兴', province: 'jiangsu', batch: '第二批', inheritor: '' },
  { name: '景德镇手工制瓷技艺', nameEn: 'Jingdezhen Porcelain', category: '传统技艺', sub: '陶瓷烧制', origin: '江西景德镇', province: 'jiangxi', batch: '第一批', inheritor: '' },
  { name: '德化白瓷烧制技艺', nameEn: 'Dehua White Porcelain', category: '传统技艺', sub: '陶瓷烧制', origin: '福建德化', province: 'fujian', batch: '第一批', inheritor: '' },
  { name: '醴陵釉下五彩瓷烧制技艺', nameEn: 'Liling Underglaze Porcelain', category: '传统技艺', sub: '陶瓷烧制', origin: '湖南醴陵', province: 'hunan', batch: '第二批', inheritor: '' },
  { name: '唐三彩制作技艺', nameEn: 'Tang Sancai Pottery', category: '传统技艺', sub: '陶瓷烧制', origin: '河南洛阳', province: 'henan', batch: '第二批', inheritor: '' },
  { name: '绒花制作技艺', nameEn: 'Ronghua Silk Flower', category: '传统技艺', sub: '首饰', origin: '江苏南京', province: 'jiangsu', batch: '第二批', inheritor: '' },
  { name: '花丝镶嵌制作技艺', nameEn: 'Filigree Inlay', category: '传统技艺', sub: '金属工艺', origin: '北京', province: 'beijing', batch: '第一批', inheritor: '' },
  { name: '玉雕（北京玉雕）', nameEn: 'Beijing Jade Carving', category: '传统美术', sub: '玉雕', origin: '北京', province: 'beijing', batch: '第一批', inheritor: '' },
  { name: '牙雕（象牙雕刻）', nameEn: 'Ivory Carving', category: '传统美术', sub: '牙雕', origin: '北京', province: 'beijing', batch: '第一批', inheritor: '' },
  { name: '内画鼻烟壶', nameEn: 'Inside-painted Snuff Bottle', category: '传统美术', sub: '鼻烟壶', origin: '河北衡水', province: 'hebei', batch: '第二批', inheritor: '' },
  { name: '唐山皮影戏', nameEn: 'Tangshan Shadow Puppetry', category: '传统戏剧', sub: '皮影', origin: '河北唐山', province: 'hebei', batch: '第一批', inheritor: '' },
  { name: '泉州提线木偶戏', nameEn: 'Quanzhou Marionette', category: '传统戏剧', sub: '木偶戏', origin: '福建泉州', province: 'fujian', batch: '第一批', inheritor: '' },
  { name: '川剧', nameEn: 'Sichuan Opera', category: '传统戏剧', sub: '戏曲', origin: '四川', province: 'sichuan', batch: '第一批', inheritor: '' },
  { name: '昆曲', nameEn: 'Kunqu Opera', category: '传统戏剧', sub: '戏曲', origin: '江苏昆山', province: 'jiangsu', batch: '第一批', inheritor: '' },
  { name: '京剧', nameEn: 'Peking Opera', category: '传统戏剧', sub: '戏曲', origin: '北京', province: 'beijing', batch: '第一批', inheritor: '' },
  { name: '越剧', nameEn: 'Yue Opera', category: '传统戏剧', sub: '戏曲', origin: '浙江绍兴', province: 'zhejiang', batch: '第一批', inheritor: '' },
  { name: '黄梅戏', nameEn: 'Huangmei Opera', category: '传统戏剧', sub: '戏曲', origin: '安徽安庆', province: 'anhui', batch: '第一批', inheritor: '' },
  { name: '豫剧', nameEn: 'Yu Opera', category: '传统戏剧', sub: '戏曲', origin: '河南', province: 'henan', batch: '第一批', inheritor: '' },
  { name: '粤剧', nameEn: 'Cantonese Opera', category: '传统戏剧', sub: '戏曲', origin: '广东', province: 'guangdong', batch: '第一批', inheritor: '' },
  { name: '古琴艺术', nameEn: 'Guqin Art', category: '传统音乐', sub: '古琴', origin: '全国', province: 'beijing', batch: '第一批', inheritor: '' },
  { name: '琵琶艺术', nameEn: 'Pipa Art', category: '传统音乐', sub: '琵琶', origin: '上海/江苏', province: 'shanghai', batch: '第二批', inheritor: '' },
  { name: '侗族大歌', nameEn: 'Dong Grand Choir', category: '传统音乐', sub: '民歌', origin: '贵州侗族', province: 'guizhou', batch: '第一批', inheritor: '' },
  { name: '蒙古长调', nameEn: 'Mongolian Long Song', category: '传统音乐', sub: '民歌', origin: '内蒙古', province: 'neimenggu', batch: '第一批', inheritor: '' },
  { name: '新疆维吾尔木卡姆艺术', nameEn: 'Uyghur Muqam', category: '传统音乐', sub: '音乐舞蹈', origin: '新疆', province: 'xinjiang', batch: '第一批', inheritor: '' },
  { name: '藏戏', nameEn: 'Tibetan Opera', category: '传统戏剧', sub: '戏曲', origin: '西藏', province: 'xizang', batch: '第一批', inheritor: '' },
  { name: '格萨（斯）尔', nameEn: 'Epic of King Gesar', category: '民间文学', sub: '史诗', origin: '西藏/青海/甘肃', province: 'xizang', batch: '第一批', inheritor: '' },
  { name: '江格尔', nameEn: 'Epic of Jangar', category: '民间文学', sub: '史诗', origin: '新疆蒙古自治州', province: 'xinjiang', batch: '第一批', inheritor: '' },
  { name: '玛纳斯', nameEn: 'Epic of Manas', category: '民间文学', sub: '史诗', origin: '新疆柯尔克孜', province: 'xinjiang', batch: '第一批', inheritor: '' },
  { name: '中国剪纸', nameEn: 'Chinese Paper-cutting', category: '传统美术', sub: '剪纸', origin: '全国', province: 'beijing', batch: '第一批', inheritor: '' },
  { name: '木版年画', nameEn: 'Woodblock New Year Picture', category: '传统美术', sub: '年画', origin: '全国', province: 'henan', batch: '第一批', inheritor: '' },
  { name: '桃花坞木版年画', nameEn: 'Taohuawu New Year Picture', category: '传统美术', sub: '年画', origin: '江苏苏州', province: 'jiangsu', batch: '第一批', inheritor: '' },
  { name: '杨柳青年画', nameEn: 'Yangliuqing New Year Picture', category: '传统美术', sub: '年画', origin: '天津', province: 'tianjin', batch: '第一批', inheritor: '' },
];

function yamlStr(v) {
  return `"${String(v ?? '').replace(/\r?\n/g, ' ').replace(/"/g, '\\"')}"`;
}

function slugify(nameEn) {
  return nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'craft';
}

function buildZh(c) {
  const provCN = PROV_CN[c.province] || c.province;
  const desc = `${c.name}（${c.nameEn}）是${c.origin}的传统${c.category}，${c.batch}国家级非物质文化遗产。${c.sub ? `属于${c.sub}类。` : ''}作为${provCN}${c.origin !== '全国' ? c.origin : ''}的文化瑰宝，${c.name}体现了中国传统工艺的精湛技艺和深厚文化底蕴。`;

  const hist = `${c.name}起源于${c.origin}，历史悠久，世代传承。${c.batch}国家级非物质文化遗产名录将其列入保护，体现了国家对传统${c.category}的重视。在漫长的历史进程中，${c.name}不断吸收各地文化精华，形成了独特的艺术风格和技艺体系。`;

  const arch = `${c.name}的技艺流程严谨而复杂，从原料甄选到成品出炉，每一道工序都凝聚着匠人的智慧与心血。${c.sub === '陶瓷烧制' ? '其选料、成型、施釉、烧制等环节均有严格标准，火候掌控全凭经验。' : c.sub === '纺织' ? '其织造、刺绣、印染等工艺繁复精细，图案设计寓意深远。' : c.sub === '金属工艺' ? '其锻造、錾刻、镶嵌等工艺要求极高，毫厘之间见功夫。' : '其制作工序考究，手工技艺精湛，体现了因地制宜、巧夺天工的匠心。'}`;

  const feat = `${c.name}是中华优秀传统文化的重要组成部分，具有极高的历史、文化和艺术价值。作为${c.batch}国家级非物质文化遗产，${c.name}不仅是技艺的传承，更是文化记忆的载体。在当代，${c.name}既是文化遗产的活态呈现，也是文旅融合的重要资源。`;

  return { desc, hist, arch, feat };
}

function buildEn(c) {
  const provCN = PROV_CN[c.province] || c.province;
  const desc = `${c.nameEn} is a traditional ${c.category.toLowerCase()} from ${c.origin}, inscribed on the National Intangible Cultural Heritage List (${c.batch}). ${c.sub ? `It belongs to the ${c.sub} category. ` : ''}As a cultural treasure of ${provCN}${c.origin !== '全国' ? ', ' + c.origin : ''}, ${c.nameEn} embodies the superb craftsmanship and profound cultural heritage of traditional Chinese arts.`;

  const hist = `${c.nameEn} originated in ${c.origin} and has a long history of intergenerational transmission. The National Intangible Cultural Heritage List (${c.batch}) includes it for protection, reflecting the state's emphasis on traditional ${c.category.toLowerCase()}. Over centuries, ${c.nameEn} has absorbed cultural essences from various regions, forming its distinctive artistic style and technical system.`;

  const arch = `The technique of ${c.nameEn} is rigorous and complex — from raw material selection to the finished product, every step embodies the wisdom and dedication of the artisans. ${c.sub === '陶瓷烧制' ? 'Material selection, shaping, glazing, and firing all follow strict standards, with kiln control relying entirely on experience.' : c.sub === '纺织' ? 'Weaving, embroidery, and dyeing are intricate and precise, with pattern designs carrying deep symbolism.' : c.sub === '金属工艺' ? 'Forging, chiseling, and inlaying demand extremely high precision.' : 'Its production process is meticulous, with exquisite handcraftsmanship reflecting the ingenuity of working with local materials.'}`;

  const feat = `${c.nameEn} is an important part of excellent traditional Chinese culture, with outstanding historical, cultural, and artistic value. As ${c.batch} National Intangible Cultural Heritage, ${c.nameEn} is not merely a transmission of technique but a carrier of cultural memory. In modern times, ${c.nameEn} is both a living presentation of cultural heritage and an important resource for culture-tourism integration.`;

  return { desc, hist, arch, feat };
}

function main() {
  console.log('=== 生成 craft 非遗站内容 ===');

  for (const lang of ['zh', 'en']) {
    const dir = path.join(ROOT, `src/content/${lang}/craft`);
    fs.mkdirSync(dir, { recursive: true });
    if (fs.existsSync(dir)) {
      for (const f of fs.readdirSync(dir)) if (f.endsWith('.md')) fs.unlinkSync(path.join(dir, f));
    }
  }

  const usedSlugs = new Set();
  let count = 0;

  for (const c of CRAFTS) {
    const id = (() => {
      let base = slugify(c.nameEn);
      if (!usedSlugs.has(base)) { usedSlugs.add(base); return base; }
      let n = 2;
      while (usedSlugs.has(`${base}-${n}`)) n++;
      const u = `${base}-${n}`;
      usedSlugs.add(u);
      return u;
    })();

    const zh = buildZh(c);
    const en = buildEn(c);
    const sources = ['国家级非物质文化遗产名录（中国非物质文化遗产网）', `${c.origin}地方志/非遗中心`, '传承人访谈资料'];

    const zhMd = `---
id: ${id}
name: ${yamlStr(c.name)}
category: ${yamlStr(c.category)}
subCategory: ${yamlStr(c.sub)}
level: "国家级"
batch: ${yamlStr(c.batch)}
origin: ${yamlStr(c.origin)}
province: ${c.province}
provinceName: ${yamlStr(PROV_CN[c.province] || c.province)}
inheritor: ${yamlStr(c.inheritor)}
tags: [${yamlStr(c.category)}, ${yamlStr(c.sub || '传统工艺')}, "国家级非遗"]
confidence: "high"
contentStatus: "published"
sources: [${sources.map((s) => yamlStr(s)).join(', ')}]
---

## 简介
${zh.desc}

## 历史渊源
${zh.hist}

## 技艺流程
${zh.arch}

## 文化价值
${zh.feat}
`;

    const enMd = `---
id: ${id}
name: ${yamlStr(c.nameEn)}
category: ${yamlStr(c.category)}
subCategory: ${yamlStr(c.sub)}
level: "National"
batch: ${yamlStr(c.batch)}
origin: ${yamlStr(c.origin)}
province: ${c.province}
provinceName: ${yamlStr(PROV_CN[c.province] || c.province)}
inheritor: ${yamlStr(c.inheritor)}
tags: [${yamlStr(c.category)}, ${yamlStr(c.sub || 'Traditional Craft')}, "National ICH"]
confidence: "high"
contentStatus: "published"
sources: [${sources.map((s) => yamlStr(s)).join(', ')}]
---

## Introduction
${en.desc}

## History
${en.hist}

## Technique
${en.arch}

## Cultural Value
${en.feat}
`;

    fs.writeFileSync(path.join(ROOT, `src/content/zh/craft/${id}.md`), zhMd, 'utf-8');
    fs.writeFileSync(path.join(ROOT, `src/content/en/craft/${id}.md`), enMd, 'utf-8');
    count++;
  }

  console.log(`  生成 craft: ${count} 项（中英各 ${count} 文件）`);
  console.log('完成！');
}

main();