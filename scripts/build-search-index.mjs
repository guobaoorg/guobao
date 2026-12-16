// ============================================================
// 搜索索引生成脚本（第一步 1.6）
// 从内容 Markdown 提取可搜索字段 → public/search-index.json
// 只收录：中英文名、年代、类别、市/区、标签、简介前 100 字
// ============================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_PATH = path.join(ROOT, 'public/search-index.json');

/** 从正文提取指定标题的段落内容 */
function extractSection(body, title) {
  const lines = body.split(/\r?\n/);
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

function processLang(lang, sectionTitles) {
  const dir = path.join(ROOT, `src/content/${lang}/buildings`);
  if (!fs.existsSync(dir)) {
    console.warn(`  跳过（目录不存在）: ${dir}`);
    return [];
  }

  const items = [];
  const walk = (current) => {
    for (const item of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, item.name);
      if (item.isDirectory()) walk(full);
      else if (item.name.endsWith('.md')) {
        const raw = fs.readFileSync(full, 'utf-8');
        const { data, content } = matter(raw);

        // 提取简介前 100 字（中/英标题不同）
        const descTitle = lang === 'zh' ? '简介' : 'Introduction';
        const desc = extractSection(content, descTitle).slice(0, 100);

        items.push({
          id: data.id,
          name: data.name,
          province: data.province,
          provinceName: data.provinceName,
          city: data.city,
          district: data.district || '',
          category: data.category,
          era: data.era,
          batch: data.batch,
          tags: data.tags || [],
          desc,
          lang,
        });
      }
    }
  };
  walk(dir);
  return items;
}

function main() {
  console.log('=== 生成搜索索引 ===');

  const zhItems = processLang('zh', { desc: '简介' });
  const enItems = processLang('en', { desc: 'Introduction' });

  const index = {
    version: 1,
    generatedAt: new Date().toISOString(),
    count: zhItems.length + enItems.length,
    items: [...zhItems, ...enItems],
  };

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify(index), 'utf-8');

  const sizeKB = (fs.statSync(OUT_PATH).size / 1024).toFixed(1);
  console.log(`  中文条目: ${zhItems.length}`);
  console.log(`  英文条目: ${enItems.length}`);
  console.log(`  总计: ${index.count} 条 → ${OUT_PATH} (${sizeKB} KB)`);
  console.log('完成！');
}

main();