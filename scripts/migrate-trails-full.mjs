// ============================================================
// 全量路线迁移脚本（第二步 2.1）：旧路线 JSON → 新格式 Markdown
// 输入：old/{lang}/trail/*.json（普通路线，不含 registry/cross）
// 输出：src/content/{zh,en}/trails/{id}.md
// 说明：cross.json 是跨省聚合结构（{bs:[...]}），第二步暂跳过，内容重做阶段处理
// ============================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function yamlStr(v) {
  const s = String(v ?? '').replace(/\r?\n/g, ' ').replace(/"/g, '\\"');
  return `"${s}"`;
}

function loadRegistry(lang) {
  const p = path.join(ROOT, `old/${lang}/trail/registry.json`);
  return JSON.parse(fs.readFileSync(p, 'utf-8'));
}

function main() {
  console.log('=== 全量路线迁移 ===');

  // 清空旧路线目录
  for (const lang of ['zh', 'en']) {
    const dir = path.join(ROOT, `src/content/${lang}/trails`);
    if (fs.existsSync(dir)) {
      for (const f of fs.readdirSync(dir)) {
        if (f.endsWith('.md')) fs.unlinkSync(path.join(dir, f));
      }
    }
  }

  let total = 0;
  for (const lang of ['zh', 'en']) {
    const outDir = path.join(ROOT, `src/content/${lang}/trails`);
    fs.mkdirSync(outDir, { recursive: true });

    const registry = loadRegistry(lang);
    const regMap = new Map(registry.map((r) => [r.id, r]));

    const srcDir = path.join(ROOT, `old/${lang}/trail`);
    const files = fs.readdirSync(srcDir).filter(
      (f) => f.endsWith('.json') && f !== 'registry.json' && f !== 'cross.json'
    );

    let count = 0;
    for (const f of files) {
      const data = JSON.parse(fs.readFileSync(path.join(srcDir, f), 'utf-8'));
      const reg = regMap.get(data.id) || {};

      const title = lang === 'zh' ? data.title : reg.titleEn || data.title;
      const subtitle = lang === 'zh' ? data.subtitle || '' : reg.subtitleEn || data.subtitle || '';
      const description = lang === 'zh' ? data.description || '' : reg.descriptionEn || data.description || '';
      const stopCount = data.route?.stops?.length || 0;

      // 正文：简介 + 路线站点
      let body = `## 简介\n${description}\n\n## 路线\n`;
      if (data.route?.stops) {
        for (const stop of data.route.stops) {
          body += `\n### ${stop.title || stop.n || ''}\n`;
          if (stop.content) body += `${stop.content}\n`;
        }
      }

      const md = `---
id: ${data.id}
title: ${yamlStr(title)}
subtitle: ${yamlStr(subtitle)}
type: ${reg.type || 'history'}
icon: "${data.icon || '🗺️'}"
color: "${data.color || '#B22222'}"
description: ${yamlStr(description.slice(0, 200))}
stopCount: ${stopCount}
---

${body}`;

      fs.writeFileSync(path.join(outDir, `${data.id}.md`), md, 'utf-8');
      count++;
    }

    console.log(`  [${lang}] 迁移路线 ${count} 条`);
    total += count;
  }

  console.log(`\n=== 路线迁移完成（共 ${total / 2} 条路线 × 2 语言 = ${total} 文件）===`);
  console.log('注：cross.json（跨省聚合）第二步暂跳过，内容重做阶段处理');
}

main();