#!/usr/bin/env node
/**
 * 单张已核验图片入库：下载/读取 → 校验许可 → 落盘原图 → 生成响应式 WebP → 更新 manifest。
 * 用法：
 *   node scripts/ingest-image.mjs --site=craft --item=longquan-celadon --id=... --file=本地路径或 --url=下载地址 \
 *     --license="CC0" --license-url="..." --author="..." --source="Wikimedia Commons" --source-page="..." \
 *     --description="..." --name="..." [--type=photo|museum|ai] [--batch-id=...]
 * 本脚本不臆造元数据：缺少许可证/作者/来源页/说明会直接失败。
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';

const ROOT = process.cwd();
const MANIFEST = path.join(ROOT, 'data/image-manifest.json');
const args = {};
for (const a of process.argv.slice(2)) {
  const m = a.match(/^--([^=]+)=(.*)$/);
  if (m) args[m[1]] = m[2];
}
const ALLOWED = /^(cc0|public domain|pd|cc by(-sa)?\s*\d(\.\d)?)$/i;

function fail(msg) {
  console.error(`ingest-image: ${msg}`);
  process.exit(1);
}

for (const k of ['site', 'item', 'id', 'license', 'author', 'source', 'source-page', 'description']) {
  if (!args[k]) fail(`缺少必填参数 --${k}`);
}
if (!['craft', 'relics', 'nature', 'buildings'].includes(args.site)) fail(`未知 site: ${args.site}`);
if (!ALLOWED.test(args.license) || /\b(nc|nd)\b/i.test(args.license)) fail(`许可不在白名单: ${args.license}`);
if (!args.file && !args.url) fail('必须提供 --file 或 --url');

const itemRel = args.site === 'buildings' ? args.item : `${args.item}`;
if (!fs.existsSync(path.join(ROOT, `src/content/zh/${args.site}`, `${itemRel}.md`))) {
  fail(`对应条目不存在: src/content/zh/${args.site}/${itemRel}.md`);
}

const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
manifest.images = manifest.images || [];
if (manifest.images.some((im) => im.id === args.id)) fail(`图片 id 已存在: ${args.id}`);

const dir = path.join(ROOT, 'public/images', args.site, args.item);
fs.mkdirSync(dir, { recursive: true });

let buffer;
if (args.file) {
  const abs = path.isAbsolute(args.file) ? args.file : path.join(ROOT, args.file);
  if (!fs.existsSync(abs)) fail(`本地文件不存在: ${abs}`);
  buffer = fs.readFileSync(abs);
} else {
  const res = await fetch(args.url, { headers: { 'user-agent': 'guobao.org image ingestion/1.0' }, redirect: 'follow' });
  if (!res.ok) fail(`下载失败 ${res.status}: ${args.url}`);
  buffer = Buffer.from(await res.arrayBuffer());
}
if (buffer.length < 8 * 1024) fail('图片文件过小，疑似失败');

const img = sharp(buffer);
const meta = await img.metadata();
if (!meta.width || !meta.height || meta.width < 300) fail(`图片尺寸不合格: ${meta.width}x${meta.height}`);
let ext = (meta.format || '').toLowerCase();
if (ext === 'jpeg') ext = 'jpg';
if (!['jpg', 'png', 'webp'].includes(ext)) fail(`不支持的图片格式: ${meta.format}`);
const localRel = `public/images/${args.site}/${args.item}/${args.id}.${ext}`;
const absOut = path.join(ROOT, localRel);
fs.writeFileSync(absOut, buffer);

const targets = [...new Set([480, 800, 1600].map((w) => Math.min(w, meta.width)))].sort((a, b) => a - b);
const base = args.id;
const variants = [];
for (const w of targets) {
  const out = path.join(dir, `${base}-w${w}.webp`);
  await sharp(buffer).resize({ width: w, withoutEnlargement: true }).webp({ quality: 82 }).toFile(out);
  variants.push({ width: w, path: path.relative(ROOT, out).replace(/\\/g, '/') });
}

const license = args.license.trim();
const record = {
  id: args.id,
  itemSite: args.site,
  itemId: args.item,
  type: args.type || 'photo',
  name: args.name || args.description,
  source: args.source,
  sourcePage: args['source-page'],
  url: args.url || '',
  localPath: localRel,
  license,
  licenseUrl: args['license-url'] || '',
  author: args.author,
  attribution: args.attribution || `${args.author} / ${args.source} (${license})`,
  description: args.description,
  width: meta.width,
  height: meta.height,
  sha256: crypto.createHash('sha256').update(buffer).digest('hex').slice(0, 16),
  variants,
  fetchedAt: new Date().toISOString().slice(0, 10),
};
if (args.type === 'ai') record.aiLabel = true;
manifest.images.push(record);
fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
console.log(`ingested ${record.id} (${meta.width}x${meta.height}) -> ${localRel}; variants: ${targets.join('/')}w`);