#!/usr/bin/env node
/**
 * trails 主题路线独立校验（不套用 relics/nature/craft 四段文物模板）。
 * 检查：中英配对、frontmatter、简介/路线分段、站点数与正文长度、无旧链接、
 * 站内链接可解析、跨省路线至少关联 1 条真实国保建筑。
 */
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';

const ROOT = process.cwd();
function walk(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else if (e.name.endsWith('.md')) out.push(p);
  }
  return out;
}

const buildingSet = new Set(
  walk(path.join(ROOT, 'src/content/zh/buildings')).map((f) =>
    path.relative(path.join(ROOT, 'src/content/zh/buildings'), f).replace(/\\/g, '/').replace(/\.md$/, '')
  )
);
const provinceSet = new Set([...buildingSet].map((id) => id.split('/')[0]));
const trailsDir = (lang) => path.join(ROOT, `src/content/${lang}/trails`);
const trailIds = {
  zh: new Set(fs.readdirSync(trailsDir('zh')).filter((f) => f.endsWith('.md')).map((f) => f.replace(/\.md$/, ''))),
  en: new Set(fs.readdirSync(trailsDir('en')).filter((f) => f.endsWith('.md')).map((f) => f.replace(/\.md$/, ''))),
};

const fails = [];
const warns = [];
const stats = { zh: 0, en: 0, crossZh: 0, crossEn: 0 };

for (const id of trailIds.zh) if (!trailIds.en.has(id)) fails.push(`${id}: 缺少英文版`);
for (const id of trailIds.en) if (!trailIds.zh.has(id)) fails.push(`${id}: 缺少中文版`);

for (const lang of ['zh', 'en']) {
  for (const id of trailIds[lang]) {
    const file = path.join(trailsDir(lang), `${id}.md`);
    const raw = fs.readFileSync(file, 'utf8');
    const label = `${lang}/${id}`;
    if (/line truncated to \d+ chars/i.test(raw)) fails.push(`${label}: 正文含截断标记`);
    if (/\?page=/.test(raw)) fails.push(`${label}: 残留旧链接 ?page=`);
    let parsed;
    try { parsed = matter(raw); } catch (e) { fails.push(`${label}: frontmatter 解析失败 ${e.message}`); continue; }
    const d = parsed.data;
    const body = parsed.content;
    stats[lang]++;
    if (d.id !== id) fails.push(`${label}: frontmatter id=${d.id} 与文件名不一致`);
    if (!d.title || !String(d.title).trim()) fails.push(`${label}: 缺少 title`);
    if (!['game', 'novel', 'journal', 'drama', 'history', 'cross'].includes(d.type)) fails.push(`${label}: 非法 type=${d.type}`);
    if (d.type === 'cross') stats[lang === 'zh' ? 'crossZh' : 'crossEn']++;
    if (!d.description || d.description.length < (lang === 'zh' ? 35 : 60)) fails.push(`${label}: description 过短`);
    if (!d.subtitle) warns.push(`${label}: 缺少 subtitle`);

    const introRe = lang === 'zh' ? /^##\s+简介/m : /^##\s+Introduction/m;
    const routeRe = lang === 'zh' ? /^##\s+路线/m : /^##\s+Route/m;
    if (!introRe.test(body)) fails.push(`${label}: 缺少「${lang === 'zh' ? '简介' : 'Introduction'}」段`);
    if (!routeRe.test(body)) fails.push(`${label}: 缺少「${lang === 'zh' ? '路线' : 'Route'}」段`);
    const routeAt = body.search(routeRe);
    const routePart = routeAt >= 0 ? body.slice(routeAt) : body;
    const stripHead = (s) => s.replace(routeRe, '');
    const stopMatches = [...routePart.matchAll(/^###\s+(.+)$/gm)];
    const stops = stopMatches.length;
    if (stops < 3) fails.push(`${label}: 站点数 ${stops} < 3`);
    if (Number(d.stopCount) !== stops) fails.push(`${label}: stopCount=${d.stopCount} 与正文 ### 站点数 ${stops} 不一致`);

    // 拆分每站内容并检查长度
    const routeTextBody = stripHead(routePart);
    const stopChunks = routeTextBody.split(/^###\s+/m).slice(1);
    for (const chunk of stopChunks) {
      const [firstLine, ...rest] = chunk.split('\n');
      const text = rest.join('\n').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
      const minLen = lang === 'zh' ? 70 : 220;
      if (text.length < minLen) fails.push(`${label}: 站点「${firstLine.trim().slice(0, 24)}」正文过短 (${text.length} < ${minLen})`);
      if (/^站?点?\s*\d+$/.test(firstLine.trim())) fails.push(`${label}: 站点标题过于简陋`);
    }

    // 全站简介正文字数
    const introPart = routeAt >= 0 ? body.slice(0, routeAt) : body;
    const introText = stripHead(introPart).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    if (introText.length < (lang === 'zh' ? 90 : 300)) fails.push(`${label}: 简介正文过短 (${introText.length})`);

    // 链接检查
    const hrefs = [...body.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    let buildingLinks = 0;
    for (const href of hrefs) {
      let p = href;
      if (p.startsWith('https://guobao.org')) p = p.replace('https://guobao.org', '');
      if (!p.startsWith('/')) { fails.push(`${label}: 非站内/非法链接 ${href}`); continue; }
      const hasEn = p.startsWith('/en/');
      if (lang === 'en' && !hasEn && !p.startsWith('/#')) fails.push(`${label}: 英文页链接缺 /en 前缀 ${href}`);
      if (lang === 'zh' && hasEn) fails.push(`${label}: 中文页链接误带 /en 前缀 ${href}`);
      const clean = p.replace(/^\/en(?=\/)/, '').replace(/[#?].*$/, '');
      let m;
      if ((m = clean.match(/^\/building\/(.+?)\/?$/))) {
        buildingLinks++;
        if (!buildingSet.has(m[1])) fails.push(`${label}: 建筑链接不存在 ${href}`);
      } else if ((m = clean.match(/^\/trail\/(.+?)\/?$/))) {
        if (!trailIds[lang].has(m[1])) fails.push(`${label}: 路线链接不存在 ${href}`);
      } else if ((m = clean.match(/^\/province\/(.+?)\/?$/))) {
        if (!provinceSet.has(m[1])) fails.push(`${label}: 省份链接不存在 ${href}`);
      } else {
        fails.push(`${label}: 未校验的内部链接 ${href}`);
      }
    }
    if (d.type === 'cross' && buildingLinks < 1) fails.push(`${label}: 跨省路线未关联任何真实国保建筑`);
    if (buildingLinks < 1) fails.push(`${label}: 路线未关联任何真实国保建筑`);

    const openA = (body.match(/<a\s/g) || []).length;
    const closeA = (body.match(/<\/a>/g) || []).length;
    if (openA !== closeA) fails.push(`${label}: <a> 标签未闭合 (${openA}/${closeA})`);
  }
}

console.log(`verify-trails: ${trailIds.zh.size} zh / ${trailIds.en.size} en (${stats.crossZh} zh + ${stats.crossEn} en cross), ${fails.length} fail, ${warns.length} warn`);
for (const w of warns) console.log(`  WARN  ${w}`);
for (const f of fails) console.log(`  FAIL  ${f}`);
process.exit(fails.length ? 1 : 0);