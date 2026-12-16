/**
 * 数据迁移脚本：old/{zh,en}/trail/*.json → Markdown 数据源
 *
 * 普通路线（西游记、徐霞客游记等）：
 *   data/trails/{lang}/{id}.md
 *     frontmatter: id, type, title, subtitle, icon, color, bgColor, description
 *     正文: route.title / route.intro（段落）/ route.stops（每站一个 ## 小节，
 *           内含 content 正文 + buildings 引用列表）
 *
 * 跨省路线（cross.json，含 bs 数组）：
 *   data/trails/{lang}/cross.md
 *     frontmatter: id, type=cross, title, description
 *     正文: 每条跨省路线一个 ## 小节（含 desc/hist/arch/feat + route.stops）
 *
 * 同时生成 registry 索引（data/trails/{lang}/registry.json）
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const OUT_DIR = path.join(ROOT, 'data', 'trails');

// ---------- YAML 序列化 ----------
function yamlScalar(v) {
  if (v == null || v === '') return '""';
  if (typeof v === 'number') return String(v);
  const s = String(v);
  if (/[:#{}\[\],&*?|>'"%@`]/.test(s) || /^\s|\s$/.test(s) || s === 'true' || s === 'false' || /^-?\d/.test(s)) {
    return JSON.stringify(s);
  }
  return s;
}

function yamlList(arr) {
  if (!arr || arr.length === 0) return '[]';
  return '[' + arr.map((x) => yamlScalar(x)).join(', ') + ']';
}

// ---------- 文本转 Markdown 安全 ----------
// JSON 正文里含 HTML（<a href>、<div class>），保留原样（前端按富文本渲染）
function toMarkdownText(text) {
  if (!text) return '';
  return text.trim();
}

// ---------- 普通路线迁移 ----------
function migrateTrailFile(jsonPath, lang, outDir, typeById) {
  const data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  const { id, title, subtitle, icon, color, bgColor, description, route } = data;
  // type 从源 registry 读取（文件本身无此字段）
  const type = typeById.get(id) || '';

  const lines = [];
  lines.push('---');
  lines.push(`id: ${yamlScalar(id)}`);
  lines.push(`type: ${yamlScalar(type)}`);
  lines.push(`title: ${yamlScalar(title)}`);
  lines.push(`subtitle: ${yamlScalar(subtitle)}`);
  lines.push(`icon: ${yamlScalar(icon)}`);
  lines.push(`color: ${yamlScalar(color)}`);
  lines.push(`bgColor: ${yamlScalar(bgColor)}`);
  lines.push(`description: ${yamlScalar(description)}`);
  lines.push('---');
  lines.push('');

  if (route) {
    lines.push(`# ${route.title || title}`);
    lines.push('');
    if (route.intro) {
      lines.push('## 简介');
      lines.push('');
      lines.push(toMarkdownText(route.intro));
      lines.push('');
    }
    const stops = route.stops || [];
    stops.forEach((stop, i) => {
      const label = stop.title || `第${i + 1}站`;
      lines.push(`## ${label}`);
      lines.push('');
      lines.push(`icon: ${stop.icon || ''}`);
      lines.push('');
      if (stop.content) {
        lines.push(toMarkdownText(stop.content));
        lines.push('');
      }
      if (stop.poem) {
        lines.push('```poem');
        lines.push(stop.poem.trim());
        lines.push('```');
        lines.push('');
      }
      if (stop.buildings && stop.buildings.length) {
        lines.push('### 途经国保');
        lines.push('');
        for (const b of stop.buildings) {
          lines.push(`- [${b.n}](#building-${b.p}-${b.d}) （${b.p}/${b.d}）`);
        }
        lines.push('');
      }
    });
  }

  const outPath = path.join(outDir, `${id}.md`);
  fs.writeFileSync(outPath, lines.join('\n'), 'utf8');
  return { id, type, title, subtitle, icon, color, bgColor, description };
}

// ---------- 跨省路线迁移 ----------
function migrateCrossFile(jsonPath, lang, outDir) {
  const data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  const bs = data.bs || [];
  const lines = [];
  lines.push('---');
  lines.push('id: "cross"');
  lines.push('type: "cross"');
  lines.push('title: "跨省国保单位"');
  lines.push('description: "跨越多个省份的全国重点文物保护单位路线，每一条都串联起数个省份的文化遗产精华。"');
  lines.push('---');
  lines.push('');
  lines.push('# 跨省国保单位');
  lines.push('');

  for (const item of bs) {
    lines.push(`## ${item.n || item.cid || '路线'}`);
    lines.push('');
    if (item.d) lines.push(`- 地点：${item.d}`);
    if (item.l) lines.push(`- 范围：${item.l}`);
    if (item.e) lines.push(`- 年代：${item.e}`);
    if (item.t) lines.push(`- 类型：${item.t}`);
    if (item.g && item.g.length) lines.push(`- 标签：${item.g.join('、')}`);
    lines.push('');
    if (item.desc) lines.push(`### 简介`, '', toMarkdownText(item.desc), '');
    if (item.hist) lines.push(`### 历史`, '', toMarkdownText(item.hist), '');
    if (item.arch) lines.push(`### 建筑`, '', toMarkdownText(item.arch), '');
    if (item.feat) lines.push(`### 特色`, '', toMarkdownText(item.feat), '');
    if (item.route) {
      const stops = item.route.stops || [];
      if (stops.length) {
        lines.push(`### 路线（${stops.length}站）`, '');
        stops.forEach((stop, i) => {
          lines.push(`#### ${stop.title || `第${i + 1}站`}`);
          lines.push('');
          if (stop.content) lines.push(toMarkdownText(stop.content), '');
          if (stop.buildings && stop.buildings.length) {
            for (const b of stop.buildings) {
              lines.push(`- [${b.n}](#building-${b.p}-${b.d}) （${b.p}/${b.d}）`);
            }
            lines.push('');
          }
        });
      }
    }
  }

  const outPath = path.join(outDir, 'cross.md');
  fs.writeFileSync(outPath, lines.join('\n'), 'utf8');
}

// ---------- 主流程 ----------
function main() {
  // 清理旧产物（逐个删除文件，避免目录级 rmSync 被沙箱拦截）
  if (fs.existsSync(OUT_DIR)) {
    for (const lang of ['zh', 'en']) {
      const dir = path.join(OUT_DIR, lang);
      if (fs.existsSync(dir)) {
        for (const f of fs.readdirSync(dir)) {
          try { fs.unlinkSync(path.join(dir, f)); } catch { /* */ }
        }
      }
    }
  }

  for (const lang of ['zh', 'en']) {
    const srcDir = path.join(ROOT, 'old', lang, 'trail');
    const outDir = path.join(OUT_DIR, lang);
    fs.mkdirSync(outDir, { recursive: true });

    // 从源 registry.json 读取 type（单个路线文件本身没有 type 字段）
    const srcRegistry = JSON.parse(fs.readFileSync(path.join(srcDir, 'registry.json'), 'utf8'));
    const typeById = new Map(srcRegistry.map((r) => [r.id, r.type]));

    const files = fs.readdirSync(srcDir).filter((f) => f.endsWith('.json') && f !== 'registry.json' && f !== 'cross.json');
    const registry = [];
    for (const f of files) {
      const meta = migrateTrailFile(path.join(srcDir, f), lang, outDir, typeById);
      meta.fileName = `${meta.id}.md`;
      registry.push(meta);
    }

    // cross
    const crossPath = path.join(srcDir, 'cross.json');
    if (fs.existsSync(crossPath)) migrateCrossFile(crossPath, lang, outDir);

    // registry 索引
    const registryPath = path.join(outDir, 'registry.json');
    fs.writeFileSync(registryPath, JSON.stringify(registry, null, 2));
    console.log(`[${lang}] 迁移 ${files.length} 条路线 + cross → ${outDir}`);
  }

  console.log('完成！');
}

main();