// 无障碍静态审计（无需浏览器）：扫描 dist 全部 HTML 的结构化可访问性风险
// 检查项：html lang、唯一 h1、img alt、按钮可访问名称、链接可访问名称、英文页 CJK 残留（仅统计）
// 用法：node scripts/verify-a11y.mjs（需先 npm run build）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
if (!fs.existsSync(DIST)) { console.error('❌ dist/ 不存在，请先运行 npm run build'); process.exit(1); }

function walk(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const st = fs.statSync(full);
    if (st.isDirectory()) walk(full, out);
    else if (name.endsWith('.html')) out.push(full);
  }
  return out;
}

const strip = (html, tags) => {
  let s = html;
  for (const t of tags) s = s.replace(new RegExp(`<${t}\\b[\\s\\S]*?<\\/${t}>`, 'gi'), '');
  return s;
};
const textOf = (fragment) => fragment
  .replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

const files = walk(DIST);
const issues = { lang: [], h1: [], imgAlt: [], buttonName: [], linkName: [], inputLabel: [] };
let cjkEnPages = 0;
const cjkSamples = [];

for (const file of files) {
  const rel = '/' + path.relative(DIST, file).replace(/\\/g, '/').replace(/index\.html$/, '');
  const html = fs.readFileSync(file, 'utf8');
  const bodyNoScript = strip(html, ['script', 'style']);
  const isEn = rel.startsWith('/en/') || rel === '/en/';

  if (!/<html\b[^>]*\blang="[^"]+"/i.test(html)) issues.lang.push(rel);

  const h1Count = (bodyNoScript.match(/<h1\b/gi) || []).length;
  if (h1Count !== 1) issues.h1.push(`${rel} (${h1Count})`);

  for (const m of bodyNoScript.matchAll(/<img\b[^>]*>/gi)) {
    if (!/\balt\s*=\s*"[^"]*"/i.test(m[0])) issues.imgAlt.push(rel);
  }

  for (const m of bodyNoScript.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/gi)) {
    const attrs = m[1];
    const hasName = /aria-label\s*=\s*"[^"]+"/i.test(attrs) || /aria-labelledby\s*=\s*"[^"]+"/i.test(attrs) || /title\s*=\s*"[^"]+"/i.test(attrs);
    if (!hasName && !textOf(m[2])) issues.buttonName.push(rel);
  }

  // 链接可访问名称：空链接、或只含 <img> 但 img 无 alt/aria-label
  for (const m of bodyNoScript.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    const attrs = m[1];
    const inner = m[2];
    const hasAria = /aria-label\s*=\s*"[^"]+"/i.test(attrs) || /aria-labelledby\s*=\s*"[^"]+"/i.test(attrs) || /title\s*=\s*"[^"]+"/i.test(attrs);
    if (hasAria) continue;
    const text = textOf(inner);
    if (text) continue;
    // 含 img 且 alt 非空 → 有名称
    const imgAlt = [...inner.matchAll(/<img\b[^>]*\balt\s*=\s*"([^"]*)"/gi)].map((x) => x[1]).join('').trim();
    if (imgAlt) continue;
    // 纯图标链接必须有 aria-label（svg 的 aria-hidden 不算名称）
    issues.linkName.push(rel);
  }

  // 输入框缺少可访问标签：aria-label/aria-labelledby、被 <label> 包裹、或 id 被 for="" 关联
  for (const m of bodyNoScript.matchAll(/<input\b([^>]*)>/gi)) {
    const attrs = m[1];
    if (/type\s*=\s*"(hidden|submit|reset)"|type\s*=\s*"checkbox"|type\s*=\s*"radio"/i.test(attrs)) continue;
    const hasAria = /aria-label\s*=\s*"[^"]+"/i.test(attrs) || /aria-labelledby\s*=\s*"[^"]+"/i.test(attrs);
    if (hasAria) continue;
    const idx = m.index ?? 0;
    const before = bodyNoScript.slice(0, idx);
    const openLabel = before.lastIndexOf('<label');
    const closeLabel = before.lastIndexOf('</label>');
    const wrapped = openLabel > closeLabel;
    const idMatch = attrs.match(/\bid\s*=\s*"([^"]+)"/i);
    const hasFor = idMatch && new RegExp(`<label\\b[^>]*\\bfor\\s*=\\s*"${idMatch[1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`, 'i').test(bodyNoScript);
    if (!wrapped && !hasFor) issues.inputLabel.push(rel);
  }

  if (isEn) {
    const mainMatch = bodyNoScript.match(/<main\b[\s\S]*?<\/main>/i);
    let mainHtml = strip(mainMatch ? mainMatch[0] : bodyNoScript, ['nav', 'footer']);
    // 语言切换链接（指向中文页）不计入残留
    mainHtml = mainHtml.replace(/<a\b[^>]*hreflang="[^"]*"[^>]*>[\s\S]*?<\/a>/gi, ' ');
    const text = textOf(mainHtml);
    const cjk = (text.match(/[\u4e00-\u9fff]/g) || []).length;
    if (cjk > 12) {
      cjkEnPages++;
      if (cjkSamples.length < 30) cjkSamples.push({ rel, cjk, sample: text.slice(0, 120) });
    }
  }
}

const totalPages = files.length;
const report = [];
report.push('# 无障碍与英文页静态审计（verify:a11y）');
report.push('');
report.push(`生成时间：${new Date().toISOString()}`);
report.push(`扫描页面：${totalPages} 个 HTML`);
report.push('');
report.push('## 结构化可访问性');
report.push('');
report.push('| 检查项 | 问题页面数 | 示例 |');
report.push('|---|---:|---|');
for (const [k, arr] of Object.entries(issues)) {
  const uniq = [...new Set(arr)];
  report.push(`| ${k} | ${uniq.length} | ${uniq.slice(0, 5).map((x) => `\`${x}\``).join(' ') || '—'} |`);
}
report.push('');
report.push('## 英文页正文 CJK 残留（仅统计，>12 个汉字）');
report.push('');
report.push(`- 命中页面：${cjkEnPages} / ${Math.round(totalPages / 2)}（中英各半，仅扫描 /en/）`);
for (const s of cjkSamples) report.push(`- \`${s.rel}\`（${s.cjk} 字）：${s.sample}`);
report.push('');

const hardIssues = Object.entries(issues).reduce((sum, [, arr]) => sum + new Set(arr).size, 0);
report.push('## 结论');
report.push('');
report.push(hardIssues === 0 ? '✅ 结构化无障碍检查全部通过' : `⚠️ 共 ${hardIssues} 个页面存在结构化无障碍问题，详见上表`);

const reportDir = path.join(ROOT, 'reports');
fs.mkdirSync(reportDir, { recursive: true });
fs.writeFileSync(path.join(reportDir, 'a11y-audit.md'), report.join('\n'), 'utf8');
console.log(report.join('\n'));
process.exit(hardIssues === 0 ? 0 : 1);