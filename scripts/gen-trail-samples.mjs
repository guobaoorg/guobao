// ============================================================
// 路线样本生成脚本（第一步 1.7 用）
// 从旧路线 JSON 提取 3 条代表性路线 → 中英分目录 Markdown
// ============================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// 样本路线（id）
const SAMPLE_IDS = ['xuxiake-journey', 'xiyouji', 'cross'];

function loadRegistry(lang) {
  const p = path.join(ROOT, `old/${lang}/trail/registry.json`);
  return JSON.parse(fs.readFileSync(p, 'utf-8'));
}

function loadTrailJson(lang, id) {
  const p = path.join(ROOT, `old/${lang}/trail/${id}.json`);
  if (!fs.existsSync(p)) return null;
  return JSON.parse(fs.readFileSync(p, 'utf-8'));
}

function main() {
  for (const lang of ['zh', 'en']) {
    const outDir = path.join(ROOT, `src/content/${lang}/trails`);
    fs.mkdirSync(outDir, { recursive: true });

    const registry = loadRegistry(lang);
    const regMap = new Map(registry.map((r) => [r.id, r]));

    for (const id of SAMPLE_IDS) {
      const data = loadTrailJson(lang, id);
      if (!data) {
        console.warn(`  跳过（不存在）: ${lang}/${id}`);
        continue;
      }
      const reg = regMap.get(id) || {};
      const title = lang === 'zh' ? data.title : (reg.titleEn || data.title);
      const subtitle = lang === 'zh' ? (data.subtitle || '') : (reg.subtitleEn || data.subtitle || '');
      const description = lang === 'zh' ? (data.description || '') : (reg.descriptionEn || data.description || '');
      const stopCount = data.route?.stops?.length || 0;

      // 正文：简介 + 路线（站点列表）
      let body = `## 简介\n${description}\n\n## 路线\n`;
      if (data.route?.stops) {
        for (const stop of data.route.stops) {
          body += `\n### ${stop.title || stop.n || ''}\n`;
          if (stop.content) body += `${stop.content}\n`;
        }
      }

      const md = `---
id: ${data.id}
title: "${title}"
subtitle: "${subtitle}"
type: ${reg.type || 'history'}
icon: "${data.icon || '🗺️'}"
color: "${data.color || '#B22222'}"
description: "${description.replace(/\n/g, ' ').replace(/"/g, '\\"').slice(0, 200)}"
stopCount: ${stopCount}
---

${body}`;

      fs.writeFileSync(path.join(outDir, `${data.id}.md`), md, 'utf-8');
      console.log(`  ✓ [${lang}] ${data.id} (${title}, ${stopCount} 站)`);
    }
  }
  console.log('完成！');
}

main();