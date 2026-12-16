#!/usr/bin/env node
/**
 * 图片响应式转码：为 manifest 中每张已入库图片生成 480 / 800 / 1600w WebP（不超过原图宽度，不放大）。
 * 用法：node scripts/optimize-images.mjs [--force]
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';

const ROOT = process.cwd();
const MANIFEST = path.join(ROOT, 'data/image-manifest.json');
const force = process.argv.includes('--force');
const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
const images = manifest.images || [];
let changed = false;

for (const img of images) {
  const abs = path.join(ROOT, img.localPath);
  if (!fs.existsSync(abs)) {
    console.error(`MISSING ${img.localPath}`);
    process.exitCode = 1;
    continue;
  }
  const meta = await sharp(abs).metadata();
  const ow = meta.width || img.width;
  const oh = meta.height || img.height;
  img.width = ow;
  img.height = oh;
  const targets = [...new Set([480, 800, 1600].map((w) => Math.min(w, ow)))].sort((a, b) => a - b);
  const dir = path.dirname(abs);
  const base = path.basename(abs, path.extname(abs));
  const variants = [];
  for (const w of targets) {
    const out = path.join(dir, `${base}-w${w}.webp`);
    const rel = path.relative(ROOT, out).replace(/\\/g, '/');
    if (force || !fs.existsSync(out) || fs.statSync(out).mtimeMs < fs.statSync(abs).mtimeMs) {
      await sharp(abs).resize({ width: w, withoutEnlargement: true }).webp({ quality: 82 }).toFile(out);
    }
    variants.push({ width: w, path: rel });
  }
  img.variants = variants;
  img.sha256 = crypto.createHash('sha256').update(fs.readFileSync(abs)).digest('hex').slice(0, 16);
  changed = true;
  console.log(`${img.id}: ${ow}x${oh} -> ${variants.map((v) => v.width).join('/')}w`);
}

manifest.generatedAt = new Date().toISOString().slice(0, 10);
fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
console.log(`optimized ${images.length} images${changed ? '' : ''}`);