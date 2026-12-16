/**
 * 构建脚本：从 data/guobao.xlsx 生成 MessagePack 数据分片
 *
 * 用法：node tools/build.js
 * 输出：zh/china/{province}.msgpack, en/china/{province}.msgpack
 *       zh/china/provinces.json, en/china/provinces.json
 *
 * 数据格式：纯数组 [{n, en, d, dn, cn, e, t, pb, lng, lat, mn, desc, hist, arch, feat, g}, ...]
 * d 码从 Excel 列直接生成，不依赖旧 JSON 文件
 */

const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');
const { encode } = require('@msgpack/msgpack');

const SRC_EXCEL = path.join(__dirname, '..', 'data', 'guobao.xlsx');
const ZH_DATA_DIR = path.join(__dirname, '..', 'zh', 'china');
const EN_DATA_DIR = path.join(__dirname, '..', 'en', 'china');
const ZH_PROV_JSON = path.join(ZH_DATA_DIR, 'provinces.json');
const EN_PROV_JSON = path.join(EN_DATA_DIR, 'provinces.json');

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

// ============================================================
// 辅助函数
// ============================================================

function n(s) { return (s || '').trim(); }

function parseCoord(v) {
  if (v == null || v === '') return null;
  const num = parseFloat(v);
  return isFinite(num) ? num : null;
}

function cityIdFromMADEN(madEN) {
  const first = (madEN || '').trim().split(' ')[0];
  return first.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function parseG(gStr) {
  if (!gStr || gStr === 'undefined') return [];
  return gStr.split(/[；;，,]/).map(s => s.trim()).filter(Boolean);
}

function generateDCode(provId, madEN, cadEN) {
  const MCORE = new Set(['beijing', 'tianjin', 'shanghai', 'chongqing']);
  if (MCORE.has(provId)) return `${provId}_${cityIdFromMADEN(cadEN)}`;
  return `${provId}_${cityIdFromMADEN(madEN)}`;
}

// ============================================================
// 1. 读取 Excel
// ============================================================

console.log('1. 读取 Excel...');
const wb = XLSX.readFile(SRC_EXCEL);
const sn = wb.SheetNames[0];
const rows = XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1 });
console.log(`   ${rows.length - 1} 行, ${rows[0].length} 列`);

// ============================================================
// 2. 处理数据
// ============================================================

console.log('2. 处理数据...');

// 按省份分组
const provinceGroups = {}; // { provId: { nameCN, nameEN, buildingsCN: [], buildingsEN: [] } }
const _warnedUnknownProvs = new Set();

for (let i = 1; i < rows.length; i++) {
  const r = rows[i];
  const nameCN = n(r[0]);
  if (!nameCN) continue;

  const padCN = n(r[8]);
  const padEN = n(r[9]);
  const madCN = n(r[10]);
  const madEN = n(r[11]);
  const cadCN = n(r[12]);
  const cadEN = n(r[13]);

  const provId = PROV_NAME_TO_ID[padCN];
  if (!provId) {
    if (!_warnedUnknownProvs.has(padCN)) {
      _warnedUnknownProvs.add(padCN);
      console.log(`   ⚠️  未知省份: "${padCN}", 跳过`);
    }
    continue;
  }

  if (!provinceGroups[provId]) {
    provinceGroups[provId] = { nameCN: padCN, nameEN: padEN, buildingsCN: [], buildingsEN: [] };
  }

  const dCode = generateDCode(provId, madEN, cadEN);
  const did = cityIdFromMADEN(cadEN);

  // 中文版
  provinceGroups[provId].buildingsCN.push({
    n: nameCN,
    en: n(r[1]),
    d: dCode,
    did: did,
    dn: cadCN,
    cn: madCN,
    e: n(r[2]),
    t: n(r[4]),
    pb: n(r[6]),
    lng: parseCoord(r[14]),
    lat: parseCoord(r[15]),
    mn: madCN,
    desc: n(r[16]),
    hist: n(r[18]),
    arch: n(r[20]),
    feat: n(r[22]),
    g: parseG(n(r[24])),
  });

  // 英文版
  provinceGroups[provId].buildingsEN.push({
    n: nameCN,
    en: n(r[1]),
    d: dCode,
    did: did,
    dn: cadEN,
    cn: madEN,
    e: n(r[3]),
    t: n(r[5]),
    pb: n(r[7]),
    lng: parseCoord(r[14]),
    lat: parseCoord(r[15]),
    mn: madEN,
    desc: n(r[17]),
    hist: n(r[19]),
    arch: n(r[21]),
    feat: n(r[23]),
    g: parseG(n(r[25])),
  });
}

console.log(`   省份数: ${Object.keys(provinceGroups).length}`);
let totalEntries = 0;
for (const [provId, group] of Object.entries(provinceGroups)) {
  totalEntries += group.buildingsCN.length;
  console.log(`   ${provId}: ${group.buildingsCN.length} 条`);
}
console.log(`   总条目: ${totalEntries}`);

// ============================================================
// 3. 生成输出
// ============================================================

console.log('3. 生成输出文件...');

// 创建目录
fs.mkdirSync(ZH_DATA_DIR, { recursive: true });
fs.mkdirSync(EN_DATA_DIR, { recursive: true });

const zhProvOutput = { provinces: [], protectionLabels: { taiwan: '国定古迹', hongkong: '一级历史建筑', macau: '澳门文物名录' } };
const enProvOutput = { provinces: [], protectionLabels: { taiwan: 'National Monument', hongkong: 'Grade I Historic Building', macau: 'Macau Heritage List' } };
let totalFiles = 0;

for (const [provId, group] of Object.entries(provinceGroups)) {
  // 按 d 码排序
  group.buildingsCN.sort((a, b) => a.d.localeCompare(b.d));
  group.buildingsEN.sort((a, b) => a.d.localeCompare(b.d));

  // 编码 MsgPack
  const zhMsgPack = encode(group.buildingsCN);
  const enMsgPack = encode(group.buildingsEN);

  fs.writeFileSync(path.join(ZH_DATA_DIR, `${provId}.msgpack`), Buffer.from(zhMsgPack));
  fs.writeFileSync(path.join(EN_DATA_DIR, `${provId}.msgpack`), Buffer.from(enMsgPack));

  // 省份元数据
  zhProvOutput.provinces.push({ id: provId, name: group.nameCN, count: group.buildingsCN.length });
  enProvOutput.provinces.push({ id: provId, name: group.nameEN, count: group.buildingsEN.length });

  totalFiles += 2;
  const zhJSONSize = JSON.stringify(group.buildingsCN).length;
  console.log(`   ${provId}: ${group.buildingsCN.length} 条, MsgPack ${(zhMsgPack.length/1024).toFixed(1)}KB (JSON ${(zhJSONSize/1024).toFixed(1)}KB, 节省 ${((1-zhMsgPack.length/zhJSONSize)*100).toFixed(0)}%)`);
}

// 排序
zhProvOutput.provinces.sort((a, b) => a.id.localeCompare(b.id));
enProvOutput.provinces.sort((a, b) => a.id.localeCompare(b.id));

// 写入 provinces.json
fs.writeFileSync(ZH_PROV_JSON, JSON.stringify(zhProvOutput, null, 2));
fs.writeFileSync(EN_PROV_JSON, JSON.stringify(enProvOutput, null, 2));

// ============================================================
// 4. 压缩 CSS
// ============================================================

console.log('\n4. 压缩 CSS...');
const cssPath = path.join(__dirname, '..', 'style.css');
const cssMinPath = path.join(__dirname, '..', 'style.min.css');
let css = fs.readFileSync(cssPath, 'utf8');
const originalCSSSize = Buffer.byteLength(css, 'utf8');

function minifyCSS(cssText) {
  cssText = cssText.replace(/\/\*[\s\S]*?\*\//g, '');
  let out = '';
  let depth = 0;
  let i = 0;
  const len = cssText.length;
  while (i < len) {
    const ch = cssText[i];
    if (ch === '(') { depth++; out += ch; i++; continue; }
    if (ch === ')') { depth--; out += ch; i++; continue; }
    if (ch === '\n' || ch === '\r' || ch === '\t') {
      if (depth > 0) out += ' ';
      while (i < len && (cssText[i] === ' ' || cssText[i] === '\n' || cssText[i] === '\r' || cssText[i] === '\t')) i++;
      continue;
    }
    if (ch === ' ') {
      let j = i;
      while (j < len && (cssText[j] === ' ' || cssText[j] === '\n' || cssText[j] === '\r' || cssText[j] === '\t')) j++;
      const nextCh = j < len ? cssText[j] : '';
      const prevCh = out.length > 0 ? out[out.length - 1] : '';
      const prevIsSpace = prevCh === ' ';
      if (depth === 0) {
        if (!/[{}:;,]/.test(nextCh) && !/[{}:;,]/.test(prevCh) && prevCh !== '' && nextCh !== '' && !prevIsSpace) {
          out += ' ';
        }
      } else {
        if (!prevIsSpace && prevCh !== '(' && nextCh !== ')') {
          out += ' ';
        }
      }
      i = j;
      continue;
    }
    if (ch === ';' && depth === 0) {
      let j = i + 1;
      while (j < len && (cssText[j] === ' ' || cssText[j] === '\n' || cssText[j] === '\r' || cssText[j] === '\t')) j++;
      if (j < len && cssText[j] === '}') { i = j; continue; }
    }
    out += ch;
    i++;
  }
  return out.trim();
}

css = minifyCSS(css);
fs.writeFileSync(cssMinPath, css);
const minCSSSize = Buffer.byteLength(css, 'utf8');
console.log(`   style.css: ${(originalCSSSize/1024).toFixed(1)}KB → ${(minCSSSize/1024).toFixed(1)}KB (节省 ${((1-minCSSSize/originalCSSSize)*100).toFixed(0)}%)`);

// ============================================================
// 5. 统计
// ============================================================

const totalBS = zhProvOutput.provinces.reduce((s, p) => s + p.count, 0);
const totalMsgPackSize = fs.readdirSync(ZH_DATA_DIR)
  .filter(f => f.endsWith('.msgpack'))
  .reduce((s, f) => s + fs.statSync(path.join(ZH_DATA_DIR, f)).size, 0);
const totalMsgPackSizeEN = fs.readdirSync(EN_DATA_DIR)
  .filter(f => f.endsWith('.msgpack'))
  .reduce((s, f) => s + fs.statSync(path.join(EN_DATA_DIR, f)).size, 0);

console.log(`\n=== 构建完成 ===`);
console.log(`  总条目: ${totalBS}`);
console.log(`  中文 MsgPack: ${(totalMsgPackSize/1024/1024).toFixed(1)}MB`);
console.log(`  英文 MsgPack: ${(totalMsgPackSizeEN/1024/1024).toFixed(1)}MB`);
console.log(`  输出目录: ${ZH_DATA_DIR}`);