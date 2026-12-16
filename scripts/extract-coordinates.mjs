// ============================================================
// 坐标提取 + 加密脚本（第一步 1.4 / 第二步复用）
// 从旧 Excel 提取 id + lng + lat → AES-256-GCM 加密 → data/coordinates.enc.json
// ⚠️ id 生成逻辑与 migrate-to-new-format.mjs 共用 lib/slug.mjs（含重名去重），
//    保证内容文件 id 与坐标文件 id 完全一致，地图点位才能对上内容
// ============================================================
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import XLSX from 'xlsx';
import { PROV_ID, slugify, dedupeSlug, n } from './lib/slug.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const XLSX_PATH = path.join(ROOT, 'old/data/guobao.xlsx');
const OUT_PATH = path.join(ROOT, 'data/coordinates.enc.json');

/**
 * AES-256-GCM 加密
 * @param {string} plaintext
 * @param {string} keyHex 64 位十六进制密钥（32 字节）
 */
function encrypt(plaintext, keyHex) {
  const key = Buffer.from(keyHex, 'hex');
  const iv = crypto.randomBytes(12); // GCM 推荐 12 字节 IV
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  let encrypted = cipher.update(plaintext, 'utf8', 'base64');
  encrypted += cipher.final('base64');
  const authTag = cipher.getAuthTag();
  return {
    iv: iv.toString('base64'),
    data: encrypted,
    tag: authTag.toString('base64'),
  };
}

function main() {
  // 1. 读取密钥（环境变量 GEO_KEY 优先，否则本地密钥文件，都没有则生成临时密钥）
  const keyFile = path.join(ROOT, 'data/.geo-key');
  let keyHex;
  if (process.env.GEO_KEY) {
    keyHex = process.env.GEO_KEY;
  } else if (fs.existsSync(keyFile)) {
    keyHex = fs.readFileSync(keyFile, 'utf-8').trim();
  } else {
    keyHex = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(keyFile, keyHex, 'utf-8');
    console.log('⚠️  生成临时密钥 → data/.geo-key（不进 git，生产环境请用环境变量 GEO_KEY）');
  }

  // 2. 提取坐标（id 逻辑与迁移脚本一致：slugify + 重名去重）
  const wb = XLSX.readFile(XLSX_PATH);
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1 });

  const coords = [];
  const usedSlugs = new Map(); // 省份 → Set<slug>
  for (const r of rows.slice(1)) {
    const name = n(r[0]);
    if (!name) continue;
    const provCN = n(r[8]);
    const provId = PROV_ID[provCN] || 'unknown';

    if (!usedSlugs.has(provId)) usedSlugs.set(provId, new Set());
    const baseSlug = slugify(n(r[1]), name, provId);
    const id = dedupeSlug(baseSlug, usedSlugs.get(provId));

    const lng = parseFloat(r[14]);
    const lat = parseFloat(r[15]);
    if (!isFinite(lng) || !isFinite(lat)) continue;
    coords.push({ id, lng, lat });
  }

  console.log(`提取坐标 ${coords.length} 条`);

  // 3. 加密
  const plaintext = JSON.stringify(coords);
  const encrypted = encrypt(plaintext, keyHex);

  const output = {
    version: 1,
    algorithm: 'aes-256-gcm',
    count: coords.length,
    ...encrypted,
  };

  fs.writeFileSync(OUT_PATH, JSON.stringify(output, null, 2), 'utf-8');
  console.log(`加密坐标 → ${OUT_PATH}`);
  console.log(`  明文长度: ${plaintext.length} 字节`);
  console.log(`  密文长度: ${encrypted.data.length} 字节`);
  console.log('完成！');
}

main();