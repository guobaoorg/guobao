// ============================================================
// 迁移校验脚本（第二步 2.3）
// 校验：① 条目数一致 ② 字段抽查 ③ id-坐标对齐 ④ 中英互链完整
// 输出校验报告
// ============================================================
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import XLSX from 'xlsx';
import { PROV_ID, slugify, dedupeSlug, n } from './lib/slug.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** 解密坐标文件 */
function decryptCoords(keyHex) {
  const enc = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/coordinates.enc.json'), 'utf-8'));
  const key = Buffer.from(keyHex, 'hex');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(enc.iv, 'base64'));
  decipher.setAuthTag(Buffer.from(enc.tag, 'base64'));
  let dec = decipher.update(enc.data, 'base64', 'utf8');
  dec += decipher.final('utf8');
  return JSON.parse(dec);
}

/** 读取某语言所有建筑的 id 集合 */
function collectIds(lang) {
  const dir = path.join(ROOT, `src/content/${lang}/buildings`);
  const ids = new Set();
  const walk = (current) => {
    for (const item of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, item.name);
      if (item.isDirectory()) walk(full);
      else if (item.name.endsWith('.md')) ids.add(item.name.replace(/\.md$/, ''));
    }
  };
  walk(dir);
  return ids;
}

function main() {
  console.log('=== 迁移校验（第二步 2.3）===\n');
  const report = { pass: [], fail: [], warn: [] };

  // ① 条目数一致
  const zhIds = collectIds('zh');
  const enIds = collectIds('en');
  console.log(`① 条目数：中文 ${zhIds.size} | 英文 ${enIds.size}`);
  if (zhIds.size === 5469 && enIds.size === 5469) {
    report.pass.push(`条目数一致（5469×2）`);
  } else {
    report.fail.push(`条目数不符：中文 ${zhIds.size}，英文 ${enIds.size}（期望 5469）`);
  }

  // ④ 中英互链完整（id 集合一致）
  const onlyZh = [...zhIds].filter((id) => !enIds.has(id));
  const onlyEn = [...enIds].filter((id) => !zhIds.has(id));
  if (onlyZh.length === 0 && onlyEn.length === 0) {
    report.pass.push(`中英 id 互链完整（无单语缺失）`);
  } else {
    report.fail.push(`中英 id 不对齐：仅中文 ${onlyZh.length} 个，仅英文 ${onlyEn.length} 个`);
    if (onlyZh.length) report.fail.push(`  仅中文样例: ${onlyZh.slice(0, 5).join(', ')}`);
  }

  // ③ id-坐标对齐（核心校验）
  const keyHex = fs.readFileSync(path.join(ROOT, 'data/.geo-key'), 'utf-8').trim();
  const coords = decryptCoords(keyHex);
  const coordIds = new Set(coords.map((c) => c.id));
  console.log(`③ 坐标对齐：内容 id ${zhIds.size} 个 | 坐标 id ${coordIds.size} 个`);

  const missingCoord = [...zhIds].filter((id) => !coordIds.has(id));
  const orphanCoord = [...coordIds].filter((id) => !zhIds.has(id));

  if (missingCoord.length === 0 && orphanCoord.length === 0) {
    report.pass.push(`id-坐标完全对齐（${zhIds.size} 条内容 ↔ ${coordIds.size} 条坐标，无缺失无孤儿）`);
  } else {
    if (missingCoord.length) {
      report.fail.push(`内容 id 无坐标：${missingCoord.length} 个`);
      report.fail.push(`  样例: ${missingCoord.slice(0, 5).join(', ')}`);
    }
    if (orphanCoord.length) {
      report.warn.push(`坐标 id 无内容：${orphanCoord.length} 个（可能是无坐标条目被跳过）`);
      report.warn.push(`  样例: ${orphanCoord.slice(0, 5).join(', ')}`);
    }
  }

  // ② 字段抽查（随机抽 20 条，对比 Excel 原始数据）
  console.log(`② 字段抽查（随机 20 条对比 Excel）...`);
  const wb = XLSX.readFile(path.join(ROOT, 'old/data/guobao.xlsx'));
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1 });

  // 重建 Excel 的 id → row 映射（用同样逻辑）
  const excelMap = new Map();
  const usedSlugs = new Map();
  for (const r of rows.slice(1)) {
    const name = n(r[0]);
    if (!name) continue;
    const provId = PROV_ID[n(r[8])] || 'unknown';
    if (!usedSlugs.has(provId)) usedSlugs.set(provId, new Set());
    const id = dedupeSlug(slugify(n(r[1]), name, provId), usedSlugs.get(provId));
    excelMap.set(id, r);
  }

  // 随机抽 20 个 id
  const sampleIds = [...zhIds].sort(() => Math.random() - 0.5).slice(0, 20);
  let fieldOk = 0, fieldBad = 0;
  for (const id of sampleIds) {
    const row = excelMap.get(id);
    if (!row) { fieldBad++; continue; }
    // 读中文 Markdown
    const provId = PROV_ID[n(row[8])] || 'unknown';
    const mdPath = path.join(ROOT, `src/content/zh/buildings/${provId}/${id}.md`);
    if (!fs.existsSync(mdPath)) { fieldBad++; continue; }
    const { data } = matter(fs.readFileSync(mdPath, 'utf-8'));
    // 抽查名称/年代/类别（Excel 空值表示原表缺项，由内容层补全，不作为不符）
    const expName = n(row[0]), expEra = n(row[2]), expCat = n(row[4]);
    const nameOk = !expName || data.name === expName;
    const eraOk = !expEra || data.era === expEra;
    const catOk = !expCat || data.category === expCat;
    if (nameOk && eraOk && catOk) fieldOk++;
    else { fieldBad++; report.fail.push(`字段不符 ${id}: name=${data.name}(期望${expName || '空'}) era=${data.era}(期望${expEra || '空'}) cat=${data.category}(期望${expCat || '空'})`); }
  }
  if (fieldBad === 0) {
    report.pass.push(`字段抽查通过（20 条名称/年代/类别全对）`);
  } else {
    report.fail.push(`字段抽查：${fieldOk} 通过，${fieldBad} 不符`);
  }

  // 输出报告
  console.log('\n========== 校验报告 ==========');
  console.log(`✅ 通过 ${report.pass.length} 项：`);
  report.pass.forEach((p) => console.log(`   ${p}`));
  if (report.warn.length) {
    console.log(`\n⚠️  警告 ${report.warn.length} 项：`);
    report.warn.forEach((w) => console.log(`   ${w}`));
  }
  if (report.fail.length) {
    console.log(`\n❌ 失败 ${report.fail.length} 项：`);
    report.fail.forEach((f) => console.log(`   ${f}`));
  }

  const allPass = report.fail.length === 0;
  console.log(`\n结论：${allPass ? '✅ 迁移校验通过' : '❌ 存在失败项，需排查'}`);
  process.exit(allPass ? 0 : 1);
}

main();