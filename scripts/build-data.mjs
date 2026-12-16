/**
 * 数据构建脚本：data/buildings/*.md + data/trails/*.md → public/data/*
 *
 * 输出：
 *   public/data/{lang}/china/{province}.msgpack   省份数据分片（msgpack）
 *   public/data/{lang}/china/provinces.json       省份索引
 *   public/data/{lang}/trail/{id}.json            路线数据（JSON）
 *   public/data/{lang}/trail/registry.json        路线索引
 *
 * 用法：node scripts/build-data.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { encode } from '@msgpack/msgpack';
import { parseFrontmatter, splitSections, loadProvinceBuildings, loadProvinceIndex } from './lib/parse-markdown.mjs';

const require = createRequire(import.meta.url);
const XLSX = require('xlsx');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const BUILDINGS_DIR = path.join(ROOT, 'data', 'buildings');
const TRAILS_DIR = path.join(ROOT, 'data', 'trails');
const OUT_DIR = path.join(ROOT, 'public', 'data');

// 省名映射（用于 provinces.json 的中英文名）
const PROV_NAME_TO_ID = {
  '北京市': 'beijing', '天津市': 'tianjin', '河北省': 'hebei', '山西省': 'shanxi',
  '内蒙古自治区': 'neimenggu', '辽宁省': 'liaoning', '吉林省': 'jilin',
  '黑龙江省': 'heilongjiang', '上海市': 'shanghai', '江苏省': 'jiangsu',
  '浙江省': 'zhejiang', '安徽省': 'anhui', '福建省': 'fujian', '江西省': 'jiangxi',
  '山东省': 'shandong', '河南省': 'henan', '湖北省': 'hubei', '湖南省': 'hunan',
  '广东省': 'guangdong', '广西壮族自治区': 'guangxi', '海南省': 'hainan',
  '重庆市': 'chongqing', '四川省': 'sichuan', '贵州省': 'guizhou', '云南省': 'yunnan',
  '西藏自治区': 'xizang', '陕西省': 'shaanxi', '甘肃省': 'gansu', '青海省': 'qinghai',
  '宁夏回族自治区': 'ningxia', '新疆维吾尔自治区': 'xinjiang',
  '台湾省': 'taiwan', '香港特别行政区': 'hongkong', '澳门特别行政区': 'macau',
};

// ==================== 主流程 ====================
function main() {
  console.log('1. 扫描 Markdown 数据源...');

  // 从 Excel 补充省份中英文名（Markdown 中只有单条记录里的省名，索引需要完整映射）
  const provNames = {}; // provId -> {cn, en}
  try {
    const wb = XLSX.readFile(path.join(ROOT, 'old', 'data', 'guobao.xlsx'));
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1 });
    for (let i = 1; i < rows.length; i++) {
      const cn = String(rows[i][8] || '').trim();
      const en = String(rows[i][9] || '').trim();
      const id = PROV_NAME_TO_ID[cn];
      if (id && !provNames[id]) provNames[id] = { cn, en };
    }
  } catch (e) {
    console.warn('   警告: 无法从 Excel 读取省名映射，使用内置兜底', e.message);
  }

  const provinces = loadProvinceIndex(BUILDINGS_DIR);
  console.log(`   省份数: ${provinces.length}, 总条目: ${provinces.reduce((s, p) => s + p.count, 0)}`);

  // ==================== 生成省份数据分片 ====================
  console.log('2. 生成省份数据分片...');
  for (const lang of ['zh', 'en']) {
    const outChinaDir = path.join(OUT_DIR, lang, 'china');
    fs.mkdirSync(outChinaDir, { recursive: true });

    const provOut = { provinces: [], protectionLabels: {} };
    let total = 0;

    for (const p of provinces) {
      const { zh, en } = loadProvinceBuildings(BUILDINGS_DIR, p.id);
      const data = lang === 'en' ? en : zh;
      const msgpack = encode(data);
      fs.writeFileSync(path.join(outChinaDir, `${p.id}.msgpack`), Buffer.from(msgpack));

      const names = provNames[p.id] || { cn: p.id, en: p.id };
      provOut.provinces.push({ id: p.id, name: lang === 'en' ? names.en : names.cn, count: p.count });
      total += data.length;
    }

    // 排序 + 保护级别标签
    provOut.provinces.sort((a, b) => a.id.localeCompare(b.id));
    provOut.protectionLabels = lang === 'en'
      ? { taiwan: 'National Monument', hongkong: 'Grade I Historic Building', macau: 'Macau Heritage List' }
      : { taiwan: '国定古迹', hongkong: '一级历史建筑', macau: '澳门文物名录' };

    fs.writeFileSync(path.join(outChinaDir, 'provinces.json'), JSON.stringify(provOut, null, 2));
    console.log(`   [${lang}] ${provinces.length} 省, ${total} 条`);
  }

  // ==================== 生成路线数据 ====================
  console.log('3. 生成路线数据...');
  for (const lang of ['zh', 'en']) {
    const outTrailDir = path.join(OUT_DIR, lang, 'trail');
    fs.mkdirSync(outTrailDir, { recursive: true });

    const registry = [];
    const mdFiles = fs.readdirSync(path.join(TRAILS_DIR, lang)).filter((f) => f.endsWith('.md'));

    for (const file of mdFiles) {
      const id = path.basename(file, '.md');
      const text = fs.readFileSync(path.join(TRAILS_DIR, lang, file), 'utf8');

      if (id === 'cross') {
        // 跨省路线：解析为 { bs: [...], ds: [] }
        const crossData = parseCrossMarkdown(text);
        fs.writeFileSync(path.join(outTrailDir, 'cross.json'), JSON.stringify(crossData));
        registry.push({
          id: 'cross', type: 'cross', title: '跨省国保单位', subtitle: '',
          icon: '🏛️', color: '#16a085', bgColor: '#e8f6f3',
          description: '跨越多个省份的全国重点文物保护单位路线', fileName: 'cross.json',
        });
        continue;
      }

      const { meta, body } = parseFrontmatter(text);
      const trail = parseTrailMarkdown(meta, body);
      fs.writeFileSync(path.join(outTrailDir, `${id}.json`), JSON.stringify(trail));
      registry.push({
        id: trail.id, type: trail.type, title: trail.title, subtitle: trail.subtitle,
        icon: trail.icon, color: trail.color, bgColor: trail.bgColor,
        description: trail.description, fileName: `${id}.json`,
      });
    }

    fs.writeFileSync(path.join(outTrailDir, 'registry.json'), JSON.stringify(registry, null, 2));
    console.log(`   [${lang}] ${registry.length} 条路线`);
  }

  console.log('完成！产物位于 public/data/');
}

// ==================== 路线 Markdown 解析 ====================
function parseTrailMarkdown(meta, body) {
  const sections = splitSections(body);
  const route = { title: meta.title || '', intro: '', stops: [] };

  // 第一个无标题段或"简介"段作为 intro
  let stopSections = [];
  for (const sec of sections) {
    if (sec.title === '简介') { route.intro = sec.content; continue; }
    if (sec.title) stopSections.push(sec);
    else if (sec.content && !route.intro) route.intro = sec.content;
  }

  // 每个 ## 站 → TrailStop
  for (const sec of stopSections) {
    const stop = { title: sec.title, icon: '', content: '', buildings: [] };
    const lines = sec.content.split(/\r?\n/);
    const contentLines = [];
    let inBuildingList = false;

    for (const line of lines) {
      const iconMatch = line.match(/^icon:\s*(.*)$/);
      if (iconMatch) { stop.icon = iconMatch[1].trim(); continue; }
      if (line.startsWith('### 途经国保')) { inBuildingList = true; continue; }
      if (inBuildingList) {
        const bm = line.match(/^-\s*\[([^\]]+)\]\([^)]*\)\s*（([^/]+)\/([^）]+)）/);
        if (bm) { stop.buildings.push({ n: bm[1].trim(), p: bm[2].trim(), d: bm[3].trim() }); }
        continue;
      }
      if (line.startsWith('```poem')) {
        // 诗歌块
        const poemLines = [];
        let i = lines.indexOf(line) + 1;
        while (i < lines.length && !lines[i].startsWith('```')) { poemLines.push(lines[i]); i++; }
        stop.poem = poemLines.join('\n').trim();
        // 跳过已处理的行
        continue;
      }
      contentLines.push(line);
    }
    stop.content = contentLines.join('\n').trim();
    route.stops.push(stop);
  }

  return {
    id: meta.id || '',
    type: meta.type || '',
    title: meta.title || '',
    subtitle: meta.subtitle || '',
    icon: meta.icon || '',
    color: meta.color || '',
    bgColor: meta.bgColor || '',
    description: meta.description || '',
    route,
  };
}

// ==================== 跨省路线解析 ====================
function parseCrossMarkdown(text) {
  const { meta, body } = parseFrontmatter(text);
  const sections = splitSections(body);
  const bs = [];

  // 每个 ## 是一条跨省路线
  for (const sec of sections) {
    if (!sec.title || sec.title.startsWith('跨省')) continue;
    const entry = {
      cid: sec.title, n: sec.title, d: 'cross', l: '', e: '', t: '', g: [],
      desc: '', hist: '', arch: '', feat: '', pb: '', wh: false, why: '', sec: [],
      lat: null, lng: null, route: { title: sec.title, intro: '', stops: [] },
    };

    const lines = sec.content.split(/\r?\n/);
    let currentMode = 'meta'; // meta | section | stop
    let currentSub = '';
    const subContent = {};
    let currentStop = null;

    for (let li = 0; li < lines.length; li++) {
      const line = lines[li];
      const subMatch = line.match(/^###\s+(.+)$/);
      if (subMatch) {
        currentSub = subMatch[1].trim();
        currentMode = 'section';
        subContent[currentSub] = [];
        currentStop = null;
        continue;
      }
      const sub4Match = line.match(/^####\s+(.+)$/);
      if (sub4Match) {
        // 新站点
        currentStop = { title: sub4Match[1].trim(), icon: '', content: '', buildings: [] };
        entry.route.stops.push(currentStop);
        currentMode = 'stop';
        currentSub = '__stop__';
        subContent['__stop__'] = [];
        continue;
      }
      // 元信息行（- 地点：xxx）
      const metaMatch = line.match(/^-\s*([^：]+)：(.+)$/);
      if (metaMatch && currentMode === 'meta') {
        const [, k, v] = metaMatch;
        if (k === '范围') entry.l = v.trim();
        else if (k === '年代') entry.e = v.trim();
        else if (k === '类型') entry.t = v.trim();
        else if (k === '标签') entry.g = v.split('、').map((s) => s.trim()).filter(Boolean);
        else if (k === '地点') entry.d = v.trim();
        continue;
      }
      // 站点内的建筑引用
      if (currentMode === 'stop' && currentStop) {
        const bm = line.match(/^-\s*\[([^\]]+)\]\([^)]*\)\s*（([^/]+)\/([^）]+)）/);
        if (bm) { currentStop.buildings.push({ n: bm[1].trim(), p: bm[2].trim(), d: bm[3].trim() }); continue; }
      }
      // 普通内容行
      if (currentSub && subContent[currentSub]) subContent[currentSub].push(line);
    }

    // 提取各子节内容
    if (subContent['简介']) entry.desc = subContent['简介'].join('\n').trim();
    if (subContent['历史']) entry.hist = subContent['历史'].join('\n').trim();
    if (subContent['建筑']) entry.arch = subContent['建筑'].join('\n').trim();
    if (subContent['特色']) entry.feat = subContent['特色'].join('\n').trim();

    // 站点内容：每个 stop 的 content 在解析时已按行收集到 subContent['__stop__']，
    // 但多个 stop 会互相覆盖。改为：重新扫描，按 stop 边界切分。
    // （上面循环中 currentStop 已记录，但内容行统一进了 subContent['__stop__']，
    //  这里需要按 stop 重新归集——通过行号边界）
    // 简化处理：重新解析一遍，按 #### 边界分配内容行
    const stopContents = [];
    let curStopIdx = -1;
    let curStopLines = [];
    for (let li = 0; li < lines.length; li++) {
      const line = lines[li];
      if (line.match(/^####\s+/)) {
        if (curStopIdx >= 0) stopContents.push(curStopLines.join('\n').trim());
        curStopIdx++;
        curStopLines = [];
        continue;
      }
      if (curStopIdx >= 0) {
        // 跳过建筑引用行（已在解析时处理）
        if (line.match(/^-\s*\[/)) continue;
        curStopLines.push(line);
      }
    }
    if (curStopIdx >= 0) stopContents.push(curStopLines.join('\n').trim());
    entry.route.stops.forEach((stop, i) => {
      if (stopContents[i] !== undefined) stop.content = stopContents[i];
    });

    bs.push(entry);
  }

  return { bs, ds: [] };
}

main();