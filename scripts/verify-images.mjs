#!/usr/bin/env node
/**
 * 图片合规校验：许可白名单 / 署名 / 来源 / 本地文件 / 尺寸 / 重复 hash / 条目关联 / 响应式文件。
 * 许可规则：CC0、Public Domain、CC BY（含 SA）；拒绝 NC / ND。
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = process.cwd();
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/image-manifest.json'), 'utf8'));
const images = manifest.images || [];
const ALLOWED = /^(cc0|public domain|pd|cc by(-sa)?\s*\d(\.\d)?)$/i;
const errors = [];
const warnings = [];
const hashes = new Map();

const contentDirs = {
  craft: 'src/content/zh/craft',
  relics: 'src/content/zh/relics',
  nature: 'src/content/zh/nature',
  buildings: 'src/content/zh/buildings',
  building: 'src/content/zh/buildings',
};

function itemExists(site, id) {
  const dir = contentDirs[site];
  if (!dir) return false;
  if (site === 'buildings' || site === 'building') {
    return fs.existsSync(path.join(ROOT, dir, `${id}.md`));
  }
  return fs.existsSync(path.join(ROOT, dir, `${id}.md`));
}

for (const img of images) {
  const label = img.id || '(no-id)';
  if (!img.id) errors.push(`${label}: 缺少 id`);
  if (!img.itemSite || !img.itemId) errors.push(`${label}: 缺少 itemSite/itemId 关联`);
  else if (!itemExists(img.itemSite, img.itemId)) errors.push(`${label}: 对应条目不存在 ${img.itemSite}/${img.itemId}`);
  const lic = (img.license || '').trim();
  if (!ALLOWED.test(lic)) errors.push(`${label}: 许可不在白名单（${lic || '空'}）`);
  if (/\b(nc|nd)\b|noncommercial|noderiv/i.test(lic)) errors.push(`${label}: 禁止 NC/ND 许可（${lic}）`);
  if (!img.author || !img.author.trim()) errors.push(`${label}: 缺少作者`);
  if (!img.attribution || !img.attribution.trim()) errors.push(`${label}: 缺少署名文本`);
  if (!img.sourcePage || !/^https?:\/\//.test(img.sourcePage)) errors.push(`${label}: 缺少有效来源页`);
  if (!img.description || !img.description.trim()) warnings.push(`${label}: 缺少图片说明`);
  if (img.type === 'ai') {
    if (!img.aiLabel) errors.push(`${label}: AI 示意图缺少显式标注`);
  } else if (img.type && img.type !== 'photo' && img.type !== 'museum') {
    warnings.push(`${label}: 未知图片类型 ${img.type}`);
  }
  const abs = path.join(ROOT, img.localPath || '');
  if (!img.localPath || !fs.existsSync(abs)) {
    errors.push(`${label}: 本地文件不存在 ${img.localPath}`);
    continue;
  }
  const size = fs.statSync(abs).size;
  if (size < 8 * 1024) errors.push(`${label}: 文件过小 ${size}B`);
  const hash = crypto.createHash('sha256').update(fs.readFileSync(abs)).digest('hex');
  if (hashes.has(hash)) errors.push(`${label}: 与 ${hashes.get(hash)} 重复（hash）`);
  hashes.set(hash, label);
  if (!img.width || !img.height) errors.push(`${label}: 缺少宽高`);
  if (!Array.isArray(img.variants) || !img.variants.length) {
    errors.push(`${label}: 缺少响应式 WebP，请运行 node scripts/optimize-images.mjs`);
  } else {
    for (const v of img.variants) {
      if (!v.width || !v.path) errors.push(`${label}: 变体字段缺失`);
      else if (!fs.existsSync(path.join(ROOT, v.path))) errors.push(`${label}: 变体不存在 ${v.path}`);
      else if (img.width && v.width > img.width * 1.02) errors.push(`${label}: 变体宽于原图 ${v.width}>${img.width}`);
    }
  }
}

const ok = errors.length === 0;
console.log(`verify-images: ${images.length} images, ${errors.length} fail, ${warnings.length} warn`);
for (const w of warnings) console.log(`  WARN  ${w}`);
for (const e of errors) console.log(`  FAIL  ${e}`);
if (images.length === 0) console.log('  (no images yet)');
process.exit(ok ? 0 : 1);