// ============================================================
// 搜索索引生成脚本
// 从内容 Markdown 提取可搜索字段 → public/search-index.json
// 覆盖：buildings / relics / nature / craft / trails
// 只收录：中英文名、年代、类别、市/区、标签、简介前 120 字、站内路由
// ============================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_PATH = path.join(ROOT, 'public/search-index.json');
const MUSEUMS_PATH = path.join(ROOT, 'data/museum-coordinates.json');
const MUSEUM_BY_ID = (() => {
  try { return JSON.parse(fs.readFileSync(MUSEUMS_PATH, 'utf8')).byId || {}; } catch { return {}; }
})();
// 英文搜索索引：部分海外文物 category 仍是中文类别名，索引层转为英文（与 src/utils/relic-category.ts 保持一致）
const RELIC_CATEGORY_EN = {
  瓷器: 'Porcelain', 书画: 'Painting & Calligraphy', 青铜器: 'Bronze', 玉器: 'Jade',
  竹木器: 'Bamboo, Wood & Lacquer', 金银器: 'Gold & Silver', 漆器: 'Lacquerware',
};
const relicCategoryEn = (c) => RELIC_CATEGORY_EN[c] || c;

/** 从正文提取指定标题的段落内容 */
function extractSection(body, title) {
  const lines = (body || '').split(/\r?\n/);
  let capturing = false;
  const buffer = [];
  for (const line of lines) {
    const m = line.match(/^##\s+(.+)$/);
    if (m) {
      if (capturing) break;
      if (m[1].trim() === title) {
        capturing = true;
        continue;
      }
      continue;
    }
    if (capturing) buffer.push(line);
  }
  return buffer.join('\n').trim();
}

function walkFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, item.name);
    if (item.isDirectory()) out.push(...walkFiles(full));
    else if (item.name.endsWith('.md')) out.push(full);
  }
  return out;
}

function buildItem(site, lang, file, data, content) {
  const descTitle = lang === 'zh' ? '简介' : 'Introduction';
  let name = data.name || data.nameEn || data.title || '';
  if (site === 'trails') name = data.title || data.name || '';
  let desc = '';
  if (site === 'trails') desc = (data.description || extractSection(content, descTitle)).slice(0, 120);
  else desc = (extractSection(content, descTitle) || data.description || '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').slice(0, 120);
  desc = desc.replace(/\s+/g, ' ').trim();

  const rel = path.relative(path.join(ROOT, `src/content/${lang}/${site}`), file).replace(/\\/g, '/').replace(/\.md$/, '');
  let route = '';
  if (site === 'buildings') route = `/building/${rel}`;
  else if (site === 'relics') route = `/relics/${data.id || rel}`;
  else if (site === 'nature') route = `/nature/${data.id || rel}`;
  else if (site === 'craft') route = `/craft/${data.id || rel}`;
  else if (site === 'trails') route = `/trail/${data.id || rel}`;
  if (lang === 'en') route = `/en${route}`;

  const museum = data.collectionType === 'overseas' ? (MUSEUM_BY_ID[data.museumId] || null) : null;
  const museumText = data.collectionType === 'overseas'
    ? [data.museum, museum?.nameZh, museum?.nameEn, museum?.cityZh, museum?.cityEn, museum?.countryZh, museum?.countryEn, '海外馆藏', 'Overseas collection'].filter(Boolean).join(' ')
    : '';
  return {
    id: data.id || rel,
    site,
    route,
    name,
    province: data.province || '',
    provinceName: data.provinceName || '',
    city: data.city || museum?.cityZh || museum?.cityEn || '',
    district: data.district || '',
    category: (lang === 'en' && site === 'relics' ? relicCategoryEn(data.category || '') : data.category) || data.type || (site === 'trails' ? '路线' : ''),
    era: data.era || data.dynasty || data.batch || data.protection || '',
    batch: data.batch || '',
    collectionType: data.collectionType || 'domestic',
    museum: data.museum || '',
    museumId: data.museumId || '',
    country: museum?.countryZh || museum?.countryEn || '',
    museumText: museumText,
    tags: data.tags || [],
    desc,
    lang,
  };
}

function processLang(lang) {
  const items = [];
  for (const site of ['buildings', 'relics', 'nature', 'craft', 'trails']) {
    const dir = path.join(ROOT, `src/content/${lang}/${site}`);
    for (const file of walkFiles(dir)) {
      const raw = fs.readFileSync(file, 'utf-8');
      const { data, content } = matter(raw);
      if (data.contentStatus && data.contentStatus !== 'published' && data.contentStatus !== 'migrated') continue;
      items.push(buildItem(site, lang, file, data, content));
    }
  }
  return items;
}

function main() {
  console.log('=== 生成搜索索引 ===');
  const zhItems = processLang('zh');
  const enItems = processLang('en');
  const allItems = [...zhItems, ...enItems];
  const index = {
    version: 2,
    generatedAt: new Date().toISOString(),
    count: allItems.length,
    items: allItems,
  };
  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify(index), 'utf-8');

  // ---- 分片索引：搜索页按当前语言 + 站点按需加载（页面不再拉 8.9MB 整包） ----
  const SHARD_DIR = path.join(ROOT, 'public/search-index');
  fs.rmSync(SHARD_DIR, { recursive: true, force: true });
  fs.mkdirSync(SHARD_DIR, { recursive: true });
  const siteKeys = ['buildings', 'relics', 'nature', 'craft', 'trails'];
  const meta = { version: 3, generatedAt: index.generatedAt, count: allItems.length, shards: {} };
  for (const lang of ['zh', 'en']) {
    const langItems = lang === 'zh' ? zhItems : enItems;
    meta.shards[lang] = {};
    const langDir = path.join(SHARD_DIR, lang);
    fs.mkdirSync(langDir, { recursive: true });
    for (const site of siteKeys) {
      const items = langItems.filter((i) => i.site === site);
      meta.shards[lang][site] = items.length;
      fs.writeFileSync(path.join(langDir, `${site}.json`), JSON.stringify({ site, lang, count: items.length, items }), 'utf-8');
    }
  }
  fs.writeFileSync(path.join(SHARD_DIR, 'meta.json'), JSON.stringify(meta), 'utf-8');

  const sizeKB = (fs.statSync(OUT_PATH).size / 1024).toFixed(1);
  console.log(`  中文条目: ${zhItems.length}`);
  console.log(`  英文条目: ${enItems.length}`);
  console.log(`  总计: ${index.count} 条 → ${OUT_PATH} (${sizeKB} KB)`);
  console.log(`  分片索引 → ${SHARD_DIR}（${Object.entries(meta.shards.zh).map(([k, v]) => `${k}:${v}`).join(' ')}）`);
  console.log('完成！');
}

main();