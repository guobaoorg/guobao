// ============================================================
// 三个新分站坐标提取脚本（第三步 3.6）
// relics：藏地博物馆坐标 | nature：分布区/精确位置 | craft：发源地
// 复用主站加密管线（AES-256-GCM + 前端拆分密钥），输出 data/site-coordinates.enc.json
// ============================================================
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { NATURE_COORDS, CRAFT_ORIGIN_COORDS, CRAFT_ID_COORDS } from './site-coordinate-overrides.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MUSEUM_DATA = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/museum-coordinates.json'), 'utf-8'));
const MUSEUM_COORDS = MUSEUM_DATA.museums;
const MUSEUM_BY_ID = MUSEUM_DATA.byId || {};

// nature 分布区中心坐标（省份 → approximate 中心）
const PROVINCE_CENTER = {
  beijing: [116.407, 39.904], tianjin: [117.201, 39.085], shanghai: [121.475, 31.230],
  chongqing: [106.551, 29.563], hebei: [114.502, 38.045], shanxi: [112.549, 37.857],
  liaoning: [123.429, 41.796], jilin: [125.324, 43.887], heilongjiang: [126.642, 45.757],
  jiangsu: [118.767, 32.042], zhejiang: [120.155, 30.274], anhui: [117.283, 31.861],
  fujian: [119.306, 26.075], jiangxi: [115.892, 28.676], shandong: [117.001, 36.676],
  henan: [113.665, 34.758], hubei: [114.299, 30.584], hunan: [112.982, 28.194],
  guangdong: [113.281, 23.125], hainan: [110.349, 20.017], sichuan: [104.066, 30.573],
  guizhou: [106.630, 26.648], yunnan: [102.712, 25.041], shaanxi: [108.948, 34.263],
  gansu: [103.826, 36.057], qinghai: [101.778, 36.623], guangxi: [108.320, 22.824],
  xizang: [91.132, 29.660], ningxia: [106.278, 38.468], xinjiang: [87.617, 43.793],
  neimenggu: [111.671, 40.818],
};

// craft 发源地坐标（origin 文本 → approximate，用省份中心兜底）
const CRAFT_ORIGIN_HINT = {
  '北京': [116.407, 39.904], '江苏南京': [118.796, 32.060], '江苏苏州': [120.619, 31.317],
  '浙江龙泉': [119.141, 28.074], '安徽泾县': [118.415, 30.688], '全国': [116.407, 39.904],
  '浙江龙泉': [119.141, 28.074], '河南禹州': [113.488, 34.140], '四川成都': [104.066, 30.573],
  '江苏扬州': [119.421, 32.393], '山东潍坊': [119.162, 36.707], '江苏宜兴': [119.823, 31.358],
  '江苏无锡': [120.302, 31.575], '天津': [117.201, 39.085], '广东佛山': [113.122, 23.029],
  '广东潮州': [116.622, 23.657], '浙江青田': [120.290, 28.140], '福建福州': [119.306, 26.075],
  '福建莆田': [119.008, 25.431], '安徽黄山': [118.337, 29.715], '广东肇庆': [112.472, 23.052],
  '浙江湖州': [120.109, 30.870], '浙江杭州': [120.155, 30.274], '贵州仁怀': [106.401, 27.792],
  '浙江绍兴': [120.580, 30.030], '云南': [102.712, 25.041], '江西景德镇': [117.184, 29.293],
  '福建德化': [118.241, 25.490], '湖南醴陵': [113.505, 27.648], '河南洛阳': [112.448, 34.620],
  '河北衡水': [115.684, 37.738], '河北唐山': [118.180, 39.630], '福建泉州': [118.589, 24.909],
  '四川': [104.066, 30.573], '江苏昆山': [120.958, 31.385], '安徽安庆': [117.044, 30.531],
  '河南': [113.665, 34.758], '广东': [113.281, 23.125], '上海': [121.475, 31.230],
  '贵州侗族': [109.180, 26.085], '内蒙古': [111.671, 40.818], '新疆': [87.617, 43.793],
  '西藏': [91.132, 29.660], '青海': [101.778, 36.623], '甘肃': [103.826, 36.057],
  '新疆蒙古自治州': [87.308, 44.014], '新疆柯尔克孜': [76.173, 39.715],
  '江苏昆山': [120.958, 31.385],
};

/** AES-256-GCM 加密（复用主站逻辑） */
function encrypt(plaintext, keyHex) {
  const key = Buffer.from(keyHex, 'hex');
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  let encrypted = cipher.update(plaintext, 'utf8', 'base64');
  encrypted += cipher.final('base64');
  const authTag = cipher.getAuthTag();
  return { iv: iv.toString('base64'), data: encrypted, tag: authTag.toString('base64') };
}

/** 读取某站某语言内容 */
function readSite(site, lang) {
  const dir = path.join(ROOT, `src/content/${lang}/${site}`);
  if (!fs.existsSync(dir)) return [];
  const items = [];
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.md')) continue;
    const { data } = matter(fs.readFileSync(path.join(dir, f), 'utf-8'));
    items.push(data);
  }
  return items;
}

function main() {
  console.log('=== 三个新分站坐标提取 ===');

  const keyFile = path.join(ROOT, 'data/.geo-key');
  if (!fs.existsSync(keyFile)) {
    console.error('❌ 密钥文件不存在，先运行 extract-coordinates.mjs');
    process.exit(1);
  }
  const keyHex = fs.readFileSync(keyFile, 'utf-8').trim();

  const allCoords = [];

  // relics：藏地博物馆坐标
  const relics = readSite('relics', 'zh');
  let relicsOk = 0;
  for (const r of relics) {
    const museum = r.museum;
    const coord = (r.museumId && MUSEUM_BY_ID[r.museumId]) || MUSEUM_COORDS[museum];
    if (coord && r.id) {
      allCoords.push({ site: 'relics', id: r.id, lng: coord.lng, lat: coord.lat });
      relicsOk++;
    } else if (r.id) {
      console.warn(`  relics 缺坐标：${r.id} (${r.museumId || museum || '未填写馆名'})`);
    }
  }
  console.log(`  relics: ${relicsOk}/${relics.length} 条有博物馆坐标`);

  // nature：逐条登记坐标（古树/遗产/国家公园为实际地点，物种为核心栖息地代表点）
  const nature = readSite('nature', 'zh');
  let natureOk = 0;
  let natureExact = 0;
  for (const n of nature) {
    const exact = NATURE_COORDS[n.id];
    const coord = exact || PROVINCE_CENTER[n.province];
    if (coord && n.id) {
      allCoords.push({ site: 'nature', id: n.id, lng: coord[0], lat: coord[1] });
      natureOk++;
      if (exact) natureExact++;
      else console.warn(`  nature 退回省会中心：${n.id} (${n.province})`);
    } else if (n.id) {
      console.warn(`  nature 缺坐标：${n.id} (${n.province || '未填写省份'})`);
    }
  }
  console.log(`  nature: ${natureOk}/${nature.length} 条有坐标（逐条登记 ${natureExact} 条）`);

  // craft：逐条发源地坐标（origin 精确表 + 全国性 id 覆盖，省份中心仅作最后兜底）
  const craft = readSite('craft', 'zh');
  let craftOk = 0;
  let craftExact = 0;
  for (const c of craft) {
    const exact = CRAFT_ID_COORDS[c.id] || CRAFT_ORIGIN_COORDS[String(c.origin || '').trim()];
    let coord = exact || PROVINCE_CENTER[c.province];
    if (!coord) {
      // 兼容旧行为：origin 包含表内关键词时回退匹配（仅为容错）
      for (const [hint, xy] of Object.entries(CRAFT_ORIGIN_COORDS)) {
        if (c.origin && c.origin.includes(hint)) { coord = xy; break; }
      }
    }
    if (coord && c.id) {
      allCoords.push({ site: 'craft', id: c.id, lng: coord[0], lat: coord[1] });
      craftOk++;
      if (exact) craftExact++;
      else console.warn(`  craft 退回省会中心：${c.id} (${c.origin || '未填写 origin'})`);
    }
  }
  console.log(`  craft: ${craftOk}/${craft.length} 条有坐标（逐项登记 ${craftExact} 条）`);

  // 加密输出
  const plaintext = JSON.stringify(allCoords);
  const encrypted = encrypt(plaintext, keyHex);
  const output = {
    version: 1,
    algorithm: 'aes-256-gcm',
    count: allCoords.length,
    ...encrypted,
  };
  fs.writeFileSync(path.join(ROOT, 'data/site-coordinates.enc.json'), JSON.stringify(output, null, 2), 'utf-8');
  console.log(`\n加密坐标 → data/site-coordinates.enc.json（${allCoords.length} 条）`);
  console.log('完成！');
}

main();