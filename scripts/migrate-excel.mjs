/**
 * 数据迁移脚本：old/data/guobao.xlsx → Markdown 数据源
 *
 * 将 5469 条国保单位记录按省拆分为独立 Markdown 文件：
 *   data/buildings/{province-id}/{slug}.md
 *
 * frontmatter（YAML）存结构化字段：
 *   name, nameEn, province, provinceEn, city, cityEn, district, districtEn,
 *   category, categoryEn, era, eraEn, batch, batchEn,
 *   lng, lat, tags, tagsEn
 * 正文存长文（4 段）：
 *   ## 简介 / ## 历史 / ## 建筑 / ## 特色
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const XLSX = require('xlsx');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const SRC_XLSX = path.join(ROOT, 'old', 'data', 'guobao.xlsx');
const OUT_DIR = path.join(ROOT, 'data', 'buildings');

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

const n = (s) => (s == null ? '' : String(s).trim());

// ---------- YAML 序列化 ----------
// frontmatter 中仅存简单标量与字符串数组，手写序列化可控且无依赖
function yamlScalar(v) {
  if (v == null || v === '') return '""';
  if (typeof v === 'number') return String(v);
  const s = String(v);
  // 需要引号的情况：空串、含特殊字符、以特殊字符开头
  if (/[:#{}\[\],&*?|>'"%@`]/.test(s) || /^\s|\s$/.test(s) || s === 'true' || s === 'false' || /^-?\d/.test(s)) {
    return JSON.stringify(s); // JSON 字符串与 YAML 双引号字符串兼容
  }
  return s;
}

function yamlList(arr) {
  if (!arr || arr.length === 0) return '[]';
  return '[' + arr.map((x) => yamlScalar(x)).join(', ') + ']';
}

// ---------- 文件名生成 ----------
// 中文名称 → ASCII slug（用省ID + 名称做唯一键；保留原中文便于人读）
function slugify(name, provId) {
  // 去掉常见后缀噪声，压缩空白
  const cleaned = name.replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, '-');
  // 中文保留（文件名支持 UTF-8），确保唯一
  return `${provId}__${cleaned}`;
}

// ---------- 主流程 ----------
function main() {
  console.log('1. 读取 Excel...');
  const wb = XLSX.readFile(SRC_XLSX);
  const sn = wb.SheetNames[0];
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1 });
  console.log(`   ${rows.length - 1} 行, ${rows[0].length} 列`);

  // 输出目录准备（先清空）
  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const provCounts = {};   // provId -> count
  const provNames = {};    // provId -> {cn, en}
  const usedSlugs = {};    // `${provId}__${slug}` -> count（查重）
  const stats = { total: 0, skipped: 0, unknownProv: 0, noCoord: 0 };

  console.log('2. 生成 Markdown...');
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const nameCN = n(r[0]);
    if (!nameCN) { stats.skipped++; continue; }
    stats.total++;

    const nameEN = n(r[1]);
    // 注意：Excel 表头标注为 PCN/PEN（类别），但实际数据 r[2]/r[3] 是"年代"，
    // r[4]/r[5] 才是"类别"（31 个固定类别值）。以数据实际值为准（与旧 build.js 一致）。
    const eraCN = n(r[2]);
    const eraEN = n(r[3]);
    const catCN = n(r[4]);
    const catEN = n(r[5]);
    const batchCN = n(r[6]);
    const batchEN = n(r[7]);
    const padCN = n(r[8]);
    const padEN = n(r[9]);
    const madCN = n(r[10]);
    const madEN = n(r[11]);
    const cadCN = n(r[12]);
    const cadEN = n(r[13]);
    const lng = n(r[14]);
    const lat = n(r[15]);
    const descCN = n(r[16]);
    const descEN = n(r[17]);
    const histCN = n(r[18]);
    const histEN = n(r[19]);
    const archCN = n(r[20]);
    const archEN = n(r[21]);
    const featCN = n(r[22]);
    const featEN = n(r[23]);
    const gCN = n(r[24]);
    const gEN = n(r[25]);

    const provId = PROV_NAME_TO_ID[padCN];
    if (!provId) {
      stats.unknownProv++;
      continue;
    }

    // 坐标：无效置空
    const lngNum = lng === '' || !isFinite(parseFloat(lng)) ? null : parseFloat(lng);
    const latNum = lat === '' || !isFinite(parseFloat(lat)) ? null : parseFloat(lat);
    if (lngNum == null || latNum == null) stats.noCoord++;

    // 标签：中文优先，英文兜底
    const tagsCN = gCN ? gCN.split(/[；;，,]/).map((s) => s.trim()).filter(Boolean) : [];
    const tagsEN = gEN ? gEN.split(/[；;，,]/).map((s) => s.trim()).filter(Boolean) : [];

    // slug 唯一性
    let slug = slugify(nameCN, provId);
    const key = `${provId}__${slug}`;
    if (usedSlugs[key]) {
      usedSlugs[key]++;
      slug = `${slug}-${usedSlugs[key]}`;
    } else {
      usedSlugs[key] = 1;
    }

    // 省份目录
    const provDir = path.join(OUT_DIR, provId);
    fs.mkdirSync(provDir, { recursive: true });

    // frontmatter
    const fm = [
      '---',
      `name: ${yamlScalar(nameCN)}`,
      `nameEn: ${yamlScalar(nameEN)}`,
      `province: ${provId}`,
      `provinceName: ${yamlScalar(padCN)}`,
      `provinceNameEn: ${yamlScalar(padEN)}`,
      `city: ${yamlScalar(madCN)}`,
      `cityEn: ${yamlScalar(madEN)}`,
      `district: ${yamlScalar(cadCN)}`,
      `districtEn: ${yamlScalar(cadEN)}`,
      `category: ${yamlScalar(catCN)}`,
      `categoryEn: ${yamlScalar(catEN)}`,
      `era: ${yamlScalar(eraCN)}`,
      `eraEn: ${yamlScalar(eraEN)}`,
      `batch: ${yamlScalar(batchCN)}`,
      `batchEn: ${yamlScalar(batchEN)}`,
      `lng: ${lngNum == null ? 'null' : lngNum}`,
      `lat: ${latNum == null ? 'null' : latNum}`,
      `tags: ${yamlList(tagsCN)}`,
      `tagsEn: ${yamlList(tagsEN)}`,
      '---',
    ].join('\n');

    // 正文：4 段长文
    const body = [
      '',
      `## 简介`,
      '',
      descCN || '（暂无）',
      '',
      `## 历史`,
      '',
      histCN || '（暂无）',
      '',
      `## 建筑`,
      '',
      archCN || '（暂无）',
      '',
      `## 特色`,
      '',
      featCN || '（暂无）',
      '',
    ].join('\n');

    // 英文版正文（保留在文件内，以英文标题区分；构建时按需提取）
    const bodyEN = [
      '',
      `<!-- EN -->`,
      `## Description`,
      '',
      descEN || '(No description)',
      '',
      `## History`,
      '',
      histEN || '(No history)',
      '',
      `## Architecture`,
      '',
      archEN || '(No architecture)',
      '',
      `## Features`,
      '',
      featEN || '(No features)',
      '',
    ].join('\n');

    const file = path.join(provDir, `${slug}.md`);
    fs.writeFileSync(file, fm + '\n' + body + bodyEN, 'utf8');

    provCounts[provId] = (provCounts[provId] || 0) + 1;
    provNames[provId] = { cn: padCN, en: padEN };
  }

  // 省份索引（构建时生成完整 provinces.json，这里先写一份原始计数供核对）
  const index = {
    generatedAt: new Date().toISOString(),
    total: Object.values(provCounts).reduce((a, b) => a + b, 0),
    provinces: Object.entries(provCounts)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([id, count]) => ({ id, name: provNames[id]?.cn || id, nameEn: provNames[id]?.en || id, count })),
  };
  fs.writeFileSync(path.join(ROOT, 'data', 'buildings-index.json'), JSON.stringify(index, null, 2));

  console.log('');
  console.log('3. 完成！');
  console.log(`   总条目: ${stats.total}`);
  console.log(`   省份数: ${Object.keys(provCounts).length}`);
  console.log(`   无坐标条目: ${stats.noCoord}`);
  console.log(`   未知省份跳过: ${stats.unknownProv}`);
  console.log(`   空行跳过: ${stats.skipped}`);
  console.log('');
  console.log('   各省条目:');
  for (const [id, count] of Object.entries(provCounts).sort((a, b) => b[1] - a[1])) {
    console.log(`     ${id.padEnd(12)} ${count}`);
  }
}

main();