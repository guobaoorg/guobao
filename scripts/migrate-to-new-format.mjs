// ============================================================
// 全量迁移脚本（第二步 2.1）：旧格式 → 新格式中英分仓
// 输入：old/data/guobao.xlsx（26 列中英混排）+ old/{lang}/trail/*.json
// 输出：src/content/{zh,en}/buildings/{省}/{slug}.md（去坐标，contentStatus: migrated）
//       src/content/{zh,en}/trails/{slug}.md
// ⚠️ id 生成逻辑与 scripts/extract-coordinates.mjs 共用 lib/slug.mjs，保证坐标对齐
// ============================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import XLSX from 'xlsx';
import { PROV_ID, slugify, dedupeSlug, n } from './lib/slug.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const XLSX_PATH = path.join(ROOT, 'old/data/guobao.xlsx');

// Excel 列索引（已核实：表头有误导，以实际数据为准）
const COL = {
  nameCN: 0, nameEN: 1,
  eraCN: 2, eraEN: 3,        // PCN/PEN 实际是年代
  catCN: 4, catEN: 5,        // TCN/TEN 实际是类别
  batchCN: 6, batchEN: 7,    // PackCN/PackEN 是批次
  provCN: 8, provEN: 9,      // PADCN/PADEN 是省
  cityCN: 10, cityEN: 11,    // MADCN/MADEN 是市
  distCN: 12, distEN: 13,    // CADCN/CADEN 是区县
  lng: 14, lat: 15,          // LON84/LAT84
  descCN: 16, descEN: 17,
  histCN: 18, histEN: 19,
  archCN: 20, archEN: 21,
  featCN: 22, featEN: 23,
  tagsCN: 24, tagsEN: 25,
};

/** YAML 安全字符串（处理特殊字符 + 引号） */
function yamlStr(v) {
  const s = String(v ?? '').replace(/\r?\n/g, ' ').replace(/"/g, '\\"');
  return `"${s}"`;
}

/** 标签数组 → YAML 行 */
function yamlTags(tags) {
  const arr = tags.filter(Boolean).map((t) => `"${t.replace(/"/g, '\\"')}"`);
  return `[${arr.join(', ')}]`;
}

/** 生成中文版 Markdown */
function buildZhMd(row, id) {
  return `---
id: ${id}
name: ${yamlStr(row[COL.nameCN])}
province: ${PROV_ID[n(row[COL.provCN])] || 'unknown'}
provinceName: ${yamlStr(row[COL.provCN])}
city: ${yamlStr(row[COL.cityCN])}
district: ${yamlStr(row[COL.distCN])}
category: ${yamlStr(row[COL.catCN])}
era: ${yamlStr(row[COL.eraCN])}
batch: ${yamlStr(row[COL.batchCN])}
tags: ${yamlTags(n(row[COL.tagsCN]).split(/[;；]/).map((s) => s.trim()))}
contentStatus: migrated
---

## 简介
${n(row[COL.descCN])}

## 历史
${n(row[COL.histCN])}

## 建筑
${n(row[COL.archCN])}

## 特色
${n(row[COL.featCN])}
`;
}

/** 生成英文版 Markdown */
function buildEnMd(row, id) {
  return `---
id: ${id}
name: ${yamlStr(row[COL.nameEN] || row[COL.nameCN])}
province: ${PROV_ID[n(row[COL.provCN])] || 'unknown'}
provinceName: ${yamlStr(row[COL.provEN])}
city: ${yamlStr(row[COL.cityEN])}
district: ${yamlStr(row[COL.distEN])}
category: ${yamlStr(row[COL.catEN])}
era: ${yamlStr(row[COL.eraEN])}
batch: ${yamlStr(row[COL.batchEN])}
tags: ${yamlTags(n(row[COL.tagsEN]).split(/[;；]/).map((s) => s.trim()))}
contentStatus: migrated
---

## Introduction
${n(row[COL.descEN])}

## History
${n(row[COL.histEN])}

## Architecture
${n(row[COL.archEN])}

## Features
${n(row[COL.featEN])}
`;
}

function main() {
  console.log('=== 全量迁移：旧格式 → 新格式中英分仓 ===');

  // 清空旧内容目录（保留目录结构）
  for (const lang of ['zh', 'en']) {
    const dir = path.join(ROOT, `src/content/${lang}/buildings`);
    if (fs.existsSync(dir)) {
      for (const f of fs.readdirSync(dir)) {
        const full = path.join(dir, f);
        if (fs.statSync(full).isDirectory()) {
          // 删除目录内文件（不用 rm -rf，逐文件删）
          for (const sub of fs.readdirSync(full)) {
            fs.unlinkSync(path.join(full, sub));
          }
          fs.rmdirSync(full);
        }
      }
    }
  }

  const wb = XLSX.readFile(XLSX_PATH);
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1 });

  let count = 0;
  let skipped = 0;
  const usedSlugs = new Map(); // 省份 → Set<slug>

  for (const row of rows.slice(1)) {
    const nameCN = n(row[COL.nameCN]);
    if (!nameCN) { skipped++; continue; }

    const provCN = n(row[COL.provCN]);
    const provId = PROV_ID[provCN] || 'unknown';

    // id 生成（与坐标提取脚本一致）+ 重名去重
    if (!usedSlugs.has(provId)) usedSlugs.set(provId, new Set());
    const baseSlug = slugify(n(row[COL.nameEN]), nameCN, provId);
    const id = dedupeSlug(baseSlug, usedSlugs.get(provId));

    // 写中文 + 英文文件
    const zhDir = path.join(ROOT, `src/content/zh/buildings/${provId}`);
    const enDir = path.join(ROOT, `src/content/en/buildings/${provId}`);
    fs.mkdirSync(zhDir, { recursive: true });
    fs.mkdirSync(enDir, { recursive: true });

    fs.writeFileSync(path.join(zhDir, `${id}.md`), buildZhMd(row, id), 'utf-8');
    fs.writeFileSync(path.join(enDir, `${id}.md`), buildEnMd(row, id), 'utf-8');
    count++;
  }

  console.log(`  迁移建筑: ${count} 条（中英各 ${count} 个文件）`);
  console.log(`  跳过空行: ${skipped}`);
  console.log(`  省份数: ${usedSlugs.size}`);
  console.log('\n=== 建筑迁移完成 ===');
}

main();