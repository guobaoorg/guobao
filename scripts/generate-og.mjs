#!/usr/bin/env node
/**
 * 生成品牌与栏目默认分享图（1200×630 PNG）。不伪造文物照片，仅使用文字与几何色块。
 * 输出：public/og/og-default.png, og-building.png, og-relics.png, og-nature.png, og-craft.png
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const OUT = path.join(ROOT, 'public/og');
fs.mkdirSync(OUT, { recursive: true });

const cards = [
  { file: 'og-default.png', accent: '#9B1B1B', kicker: 'GUOBAO.ORG', title: '国宝地图', sub: '国保建筑 · 国宝文物 · 国宝自然 · 国宝技艺' },
  { file: 'og-building.png', accent: '#8C4A2F', kicker: 'GUOBAO.ORG · HERITAGE SITES', title: '国保建筑', sub: '5469 处全国重点文物保护单位' },
  { file: 'og-relics.png', accent: '#A67C00', kicker: 'GUOBAO.ORG · NATIONAL TREASURES', title: '国宝文物', sub: '305 件馆藏文物 · 195 件禁止出境 · 110 件海外馆藏' },
  { file: 'og-nature.png', accent: '#2E6B4F', kicker: 'GUOBAO.ORG · NATURAL HERITAGE', title: '国宝自然', sub: '旗舰物种 · 国家公园 · 世界遗产 · 古树名木' },
  { file: 'og-craft.png', accent: '#6A3D9A', kicker: 'GUOBAO.ORG · INTANGIBLE HERITAGE', title: '国宝技艺', sub: '国家级非物质文化遗产' },
];

function svg({ accent, kicker, title, sub }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#FBF7EF"/>
        <stop offset="1" stop-color="#EFE4D2"/>
      </linearGradient>
      <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
        <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#9B1B1B" stroke-opacity="0.05" stroke-width="1"/>
      </pattern>
    </defs>
    <rect width="1200" height="630" fill="url(#bg)"/>
    <rect width="1200" height="630" fill="url(#grid)"/>
    <rect x="0" y="0" width="26" height="630" fill="${accent}"/>
    <rect x="88" y="86" width="72" height="72" rx="14" fill="${accent}"/>
    <text x="124" y="139" text-anchor="middle" font-size="44" fill="#FFFFFF" font-family="Microsoft YaHei, SimHei, sans-serif">宝</text>
    <text x="186" y="115" font-size="20" letter-spacing="4" fill="${accent}" font-weight="700" font-family="Arial, Helvetica, sans-serif">${kicker}</text>
    <text x="186" y="150" font-size="22" fill="#6B5B4B" font-family="Microsoft YaHei, SimHei, sans-serif">中国文化遗产数字地图</text>
    <text x="86" y="342" font-size="108" font-weight="800" fill="#1E1A16" font-family="Microsoft YaHei, SimHei, sans-serif">${title}</text>
    <line x1="90" y1="392" x2="1110" y2="392" stroke="${accent}" stroke-width="3" stroke-opacity="0.65"/>
    <text x="90" y="458" font-size="32" fill="#4A3F35" font-family="Microsoft YaHei, SimHei, sans-serif">${sub}</text>
    <text x="90" y="558" font-size="24" fill="#7A6858" font-family="Georgia, 'Times New Roman', serif">Stories of Chinese cultural &amp; natural heritage</text>
    <text x="1110" y="558" text-anchor="end" font-size="24" font-weight="700" fill="${accent}" font-family="Arial, Helvetica, sans-serif">guobao.org</text>
    <circle cx="1062" cy="138" r="62" fill="none" stroke="${accent}" stroke-width="2" stroke-opacity="0.35"/>
    <circle cx="1062" cy="138" r="44" fill="none" stroke="${accent}" stroke-width="1.5" stroke-opacity="0.3"/>
  </svg>`;
}

for (const c of cards) {
  const out = path.join(OUT, c.file);
  await sharp(Buffer.from(svg(c))).png({ compressionLevel: 9 }).toFile(out);
  console.log(`${c.file} ${fs.statSync(out).size} bytes`);
}
const manifest = cards.map((c) => ({ file: `/og/${c.file}`, accent: c.accent, title: c.title }));
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');