// ============================================================
// 样本数据生成脚本（第一步 1.3 用）
// 从旧 Excel 提取 5 个代表性建筑 → 中英分目录 Markdown（无坐标）
// 坐标单独写入 data/coordinates.sample.json（供坐标管线验证）
// ============================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import XLSX from 'xlsx';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const XLSX_PATH = path.join(ROOT, 'old/data/guobao.xlsx');

// 样本目标（名称关键词）
const TARGETS = ['故宫', '布达拉宫', '都江堰', '秦始皇陵', '徐霞客故居'];

// 省份 id 映射（拼音，与旧 build.js 一致）
const PROV_ID = {
  北京市: 'beijing', 天津市: 'tianjin', 上海市: 'shanghai', 重庆市: 'chongqing',
  河北省: 'hebei', 山西省: 'shanxi', 辽宁省: 'liaoning', 吉林省: 'jilin',
  黑龙江省: 'heilongjiang', 江苏省: 'jiangsu', 浙江省: 'zhejiang', 安徽省: 'anhui',
  福建省: 'fujian', 江西省: 'jiangxi', 山东省: 'shandong', 河南省: 'henan',
  湖北省: 'hubei', 湖南省: 'hunan', 广东省: 'guangdong', 海南省: 'hainan',
  四川省: 'sichuan', 贵州省: 'guizhou', 云南省: 'yunnan', 陕西省: 'shaanxi',
  甘肃省: 'gansu', 青海省: 'qinghai', 台湾省: 'taiwan', 广西壮族自治区: 'guangxi',
  西藏自治区: 'xizang', 宁夏回族自治区: 'ningxia', 新疆维吾尔自治区: 'xinjiang',
  内蒙古自治区: 'neimenggu', 香港特别行政区: 'hongkong', 澳门特别行政区: 'macau',
};

// slug 生成：用英文名生成稳定 id（kebab-case），无英文时用省份+序号兜底
function slugify(nameEN, nameCN, provId) {
  let base = nameEN
    ? nameEN
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 50)
    : nameCN.replace(/[^\w]/g, '');
  if (!base) base = 'site';
  return `${provId}-${base}`;
}

function n(v) {
  return v == null ? '' : String(v).trim();
}

function main() {
  const wb = XLSX.readFile(XLSX_PATH);
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1 });

  const samples = [];
  for (const r of rows.slice(1)) {
    const name = n(r[0]);
    if (!TARGETS.some((t) => name.includes(t))) continue;
    const provCN = n(r[8]);
    const provId = PROV_ID[provCN] || 'unknown';
    const id = slugify(n(r[1]), name, provId);
    samples.push({
      id,
      nameCN: name,
      nameEN: n(r[1]),
      eraCN: n(r[2]), eraEN: n(r[3]),
      catCN: n(r[4]), catEN: n(r[5]),
      batchCN: n(r[6]), batchEN: n(r[7]),
      provCN, provEN: n(r[9]), provId,
      cityCN: n(r[10]), cityEN: n(r[11]),
      distCN: n(r[12]), distEN: n(r[13]),
      lng: parseFloat(r[14]), lat: parseFloat(r[15]),
      descCN: n(r[16]), descEN: n(r[17]),
      histCN: n(r[18]), histEN: n(r[19]),
      archCN: n(r[20]), archEN: n(r[21]),
      featCN: n(r[22]), featEN: n(r[23]),
      tagsCN: n(r[24]).split(/[;；]/).map((s) => s.trim()).filter(Boolean),
      tagsEN: n(r[25]).split(/[;；]/).map((s) => s.trim()).filter(Boolean),
    });
  }

  console.log(`提取样本 ${samples.length} 条`);

  // 生成中英 Markdown
  for (const s of samples) {
    // 中文版
    const zhDir = path.join(ROOT, 'src/content/zh/buildings', s.provId);
    const enDir = path.join(ROOT, 'src/content/en/buildings', s.provId);
    fs.mkdirSync(zhDir, { recursive: true });
    fs.mkdirSync(enDir, { recursive: true });

    const zhMd = `---
id: ${s.id}
name: ${s.nameCN}
province: ${s.provId}
provinceName: ${s.provCN}
city: ${s.cityCN}
district: ${s.distCN}
category: ${s.catCN}
era: ${s.eraCN}
batch: ${s.batchCN}
tags: [${s.tagsCN.join(', ')}]
contentStatus: migrated
---

## 简介
${s.descCN}

## 历史
${s.histCN}

## 建筑
${s.archCN}

## 特色
${s.featCN}
`;

    const enMd = `---
id: ${s.id}
name: ${s.nameEN}
province: ${s.provId}
provinceName: ${s.provEN}
city: ${s.cityEN}
district: ${s.distEN}
category: ${s.catEN}
era: ${s.eraEN}
batch: ${s.batchEN}
tags: [${s.tagsEN.join(', ')}]
contentStatus: migrated
---

## Introduction
${s.descEN}

## History
${s.histEN}

## Architecture
${s.archEN}

## Features
${s.featEN}
`;

    fs.writeFileSync(path.join(zhDir, `${s.id}.md`), zhMd, 'utf-8');
    fs.writeFileSync(path.join(enDir, `${s.id}.md`), enMd, 'utf-8');
    console.log(`  ✓ ${s.id} (${s.nameCN} / ${s.nameEN})`);
  }

  // 坐标单独存（供坐标管线验证，不进内容目录）
  const coordData = samples.map((s) => ({
    id: s.id,
    name: s.nameCN,
    province: s.provId,
    lng: s.lng,
    lat: s.lat,
  }));
  fs.mkdirSync(path.join(ROOT, 'data'), { recursive: true });
  fs.writeFileSync(
    path.join(ROOT, 'data/coordinates.sample.json'),
    JSON.stringify(coordData, null, 2),
    'utf-8'
  );
  console.log(`\n坐标样本 → data/coordinates.sample.json (${coordData.length} 条)`);
  console.log('完成！');
}

main();