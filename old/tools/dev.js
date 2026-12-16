/**
 * 开发服务器：读取 Excel 动态返回数据，无需构建步骤
 *
 * 用法：node tools/dev.js
 * 端口：3000
 * 数据：/zh/china/{province}.msgpack → 实时编码 MsgPack
 *       /zh/china/provinces.json    → JSON 元数据
 * 静态文件：/ → index.html, /js/..., /style.css 等
 */

const fs = require('fs');
const path = require('path');
const http = require('http');
const XLSX = require('xlsx');
const { encode } = require('@msgpack/msgpack');

const PORT = 3000;
const ROOT = path.join(__dirname, '..');
const EXCEL_PATH = path.join(ROOT, 'data', 'guobao.xlsx');

// ============================================================
// 省名 → provId 映射
// ============================================================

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
// 加载 Excel 并构建内存索引
// ============================================================

console.log('加载 Excel...');
const wb = XLSX.readFile(EXCEL_PATH);
const sn = wb.SheetNames[0];
const rows = XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1 });
const headers = rows[0];
console.log(`  ${rows.length - 1} 行, ${headers.length} 列`);

// 按省份分组
const provinceGroups = {}; // { provId: { nameCN, nameEN, buildingsCN: [], buildingsEN: [] } }
const zhProvOutput = [];   // provinces.json
const enProvOutput = [];
const zhProtectionLabels = { taiwan: '国定古迹', hongkong: '一级历史建筑', macau: '澳门文物名录' };
const enProtectionLabels = { taiwan: 'National Monument', hongkong: 'Grade I Historic Building', macau: 'Macau Heritage List' };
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
    dn: cadCN, cn: madCN,
    e: n(r[2]), t: n(r[4]), pb: n(r[6]),
    lng: parseCoord(r[14]), lat: parseCoord(r[15]), mn: madCN,
    desc: n(r[16]), hist: n(r[18]), arch: n(r[20]), feat: n(r[22]),
    g: parseG(n(r[24])),
  });

  // 英文版
  provinceGroups[provId].buildingsEN.push({
    n: nameCN,
    en: n(r[1]),
    d: dCode,
    did: did,
    dn: cadEN, cn: madEN,
    e: n(r[3]), t: n(r[5]), pb: n(r[7]),
    lng: parseCoord(r[14]), lat: parseCoord(r[15]), mn: madEN,
    desc: n(r[17]), hist: n(r[19]), arch: n(r[21]), feat: n(r[23]),
    g: parseG(n(r[25])),
  });
}

// 构建 provinces.json
for (const [provId, group] of Object.entries(provinceGroups)) {
  zhProvOutput.push({ id: provId, name: group.nameCN, count: group.buildingsCN.length });
  enProvOutput.push({ id: provId, name: group.nameEN, count: group.buildingsEN.length });
}
zhProvOutput.sort((a, b) => a.id.localeCompare(b.id));
enProvOutput.sort((a, b) => a.id.localeCompare(b.id));

const zhProvJson = JSON.stringify({ provinces: zhProvOutput, protectionLabels: zhProtectionLabels });
const enProvJson = JSON.stringify({ provinces: enProvOutput, protectionLabels: enProtectionLabels });

console.log(`  省份数: ${Object.keys(provinceGroups).length}`);
console.log(`  总条目: ${zhProvOutput.reduce((s, p) => s + p.count, 0)}`);

// ============================================================
// HTTP 服务器
// ============================================================

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.msgpack': 'application/octet-stream',
};

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = url.pathname;

  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');

  // ==================== 数据路由 ====================

  // provinces.json
  if (pathname === '/zh/china/provinces.json') {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(zhProvJson);
    return;
  }
  if (pathname === '/en/china/provinces.json') {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(enProvJson);
    return;
  }

  // 省份 MsgPack 数据
  const zhMatch = pathname.match(/^\/zh\/china\/(.+)\.msgpack$/);
  const enMatch = pathname.match(/^\/en\/china\/(.+)\.msgpack$/);
  if (zhMatch || enMatch) {
    const provId = (zhMatch || enMatch)[1];
    const isEN = !!enMatch;
    const group = provinceGroups[provId];
    if (group) {
      const data = isEN ? group.buildingsEN : group.buildingsCN;
      res.setHeader('Content-Type', 'application/octet-stream');
      res.end(Buffer.from(encode(data)));
    } else {
      res.statusCode = 404;
      res.end('Not Found');
    }
    return;
  }

  // ==================== 静态文件 ====================

  let filePath = path.join(ROOT, pathname === '/' ? 'index.html' : pathname);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(ROOT, 'index.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  const mime = MIME[ext] || 'application/octet-stream';

  try {
    const content = fs.readFileSync(filePath);
    res.setHeader('Content-Type', mime);
    res.end(content);
  } catch (e) {
    res.statusCode = 404;
    res.end('Not Found');
  }
});

server.listen(PORT, () => {
  console.log(`\n开发服务器已启动: http://localhost:${PORT}/`);
  console.log(`数据: http://localhost:${PORT}/zh/china/beijing.msgpack`);
  console.log(`按 Ctrl+C 停止\n`);
});