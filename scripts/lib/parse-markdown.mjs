/**
 * Markdown 解析工具：解析 frontmatter + 正文分段
 * 供构建脚本（build-data.mjs）和 dev 服务器复用
 */

import fs from 'node:fs';
import path from 'node:path';

/**
 * 解析 YAML frontmatter（轻量实现：支持标量、字符串数组、内联数组）
 */
export function parseFrontmatter(text) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return { meta: {}, body: text };

  const raw = match[1];
  const body = text.slice(match[0].length);
  const meta = {};

  for (const line of raw.split(/\r?\n/)) {
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    let val = line.slice(idx + 1).trim();
    if (!key) continue;

    // 内联数组 [a, b, c]
    if (val.startsWith('[') && val.endsWith(']')) {
      const inner = val.slice(1, -1).trim();
      meta[key] = inner === '' ? [] : inner.split(',').map((s) => parseScalar(s.trim()));
      continue;
    }
    // 空数组
    if (val === '[]') { meta[key] = []; continue; }
    meta[key] = parseScalar(val);
  }

  return { meta, body };
}

function parseScalar(s) {
  if (s === '' || s === 'null' || s === '~') return null;
  if (s === 'true') return true;
  if (s === 'false') return false;
  // 数字
  if (/^-?\d+(\.\d+)?$/.test(s)) return parseFloat(s);
  // JSON 双引号字符串
  if (s.startsWith('"') && s.endsWith('"')) {
    try { return JSON.parse(s); } catch { return s.slice(1, -1); }
  }
  return s;
}

/**
 * 将正文按 ## 标题分段
 * 返回 [{ title, content }]，title 为 '' 表示无标题内容
 */
export function splitSections(body) {
  // 先按 <!-- EN --> 标记切分中文/英文部分，中文部分不含 EN 标记
  const enIdx = body.indexOf('<!-- EN -->');
  const zhBody = enIdx === -1 ? body : body.slice(0, enIdx);
  const enBody = enIdx === -1 ? '' : body.slice(enIdx + '<!-- EN -->'.length);

  const sections = [];

  const pushSections = (text) => {
    const lines = text.split(/\r?\n/);
    let current = { title: '', lines: [] };
    for (const line of lines) {
      const m = line.match(/^##\s+(.+)$/);
      if (m) {
        if (current.lines.length || current.title) sections.push(current);
        current = { title: m[1].trim(), lines: [] };
      } else {
        current.lines.push(line);
      }
    }
    if (current.lines.length || current.title) sections.push(current);
  };

  pushSections(zhBody);
  // 英文部分单独解析（避免 EN 标记混入中文段）
  if (enBody.trim()) {
    const enSections = [];
    const lines = enBody.split(/\r?\n/);
    let current = { title: '', lines: [] };
    for (const line of lines) {
      const m = line.match(/^##\s+(.+)$/);
      if (m) {
        if (current.lines.length || current.title) enSections.push(current);
        current = { title: m[1].trim(), lines: [] };
      } else {
        current.lines.push(line);
      }
    }
    if (current.lines.length || current.title) enSections.push(current);
    sections.push(...enSections);
  }

  return sections.map((s) => ({ title: s.title, content: s.lines.join('\n').trim() }));
}

/**
 * 读取 buildings 目录下某省的全部 Markdown 文件，解析为 Building 对象（中/英两套）
 */
export function loadProvinceBuildings(buildingsDir, provinceId) {
  const dir = path.join(buildingsDir, provinceId);
  if (!fs.existsSync(dir)) return { zh: [], en: [] };

  const zh = [];
  const en = [];
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.md'));

  for (const file of files) {
    const text = fs.readFileSync(path.join(dir, file), 'utf8');
    const { meta, body } = parseFrontmatter(text);
    const sections = splitSections(body);

    // 提取中文正文（## 简介/历史/建筑/特色）与英文正文（<!-- EN --> 之后）
    const zhMap = {};
    const enMap = {};
    let inEN = false;
    for (const sec of sections) {
      if (sec.title === 'Description') inEN = true;
      if (!inEN) {
        if (sec.title === '简介') zhMap.desc = sec.content;
        else if (sec.title === '历史') zhMap.hist = sec.content;
        else if (sec.title === '建筑') zhMap.arch = sec.content;
        else if (sec.title === '特色') zhMap.feat = sec.content;
      } else {
        if (sec.title === 'Description') enMap.desc = sec.content;
        else if (sec.title === 'History') enMap.hist = sec.content;
        else if (sec.title === 'Architecture') enMap.arch = sec.content;
        else if (sec.title === 'Features') enMap.feat = sec.content;
      }
    }

    // 城市码推导（与旧 build.js 一致）
    // 直辖市（MCORE）的 d 码用区县英文名，普通省用市英文名
    const madEN = String(meta.cityEn || meta.city || '');
    const cadEN = String(meta.districtEn || meta.district || '');
    const cityFirst = (s) => String(s || '').trim().split(' ')[0].toLowerCase().replace(/[^a-z0-9]/g, '');
    const MCORE = new Set(['beijing', 'tianjin', 'shanghai', 'chongqing']);
    const d = MCORE.has(provinceId) ? `${provinceId}_${cityFirst(cadEN)}` : `${provinceId}_${cityFirst(madEN)}`;
    const did = cityFirst(cadEN);

    const base = {
      n: meta.name || '',
      en: meta.nameEn || '',
      d,
      did,
      pb: meta.batch || '',
      lng: meta.lng ?? null,
      lat: meta.lat ?? null,
      pid: provinceId,
    };

    zh.push({
      ...base,
      dn: meta.district || '',
      cn: meta.city || '',
      e: meta.era || '',
      t: meta.category || '',
      mn: meta.city || '',
      desc: zhMap.desc || '',
      hist: zhMap.hist || '',
      arch: zhMap.arch || '',
      feat: zhMap.feat || '',
      g: Array.isArray(meta.tags) ? meta.tags : [],
    });

    en.push({
      ...base,
      dn: meta.districtEn || meta.district || '',
      cn: meta.cityEn || meta.city || '',
      e: meta.eraEn || meta.era || '',
      t: meta.categoryEn || meta.category || '',
      mn: meta.cityEn || meta.city || '',
      desc: enMap.desc || '',
      hist: enMap.hist || '',
      arch: enMap.arch || '',
      feat: enMap.feat || '',
      g: Array.isArray(meta.tagsEn) && meta.tagsEn.length ? meta.tagsEn : (Array.isArray(meta.tags) ? meta.tags : []),
    });
  }

  // 按城市码排序（与旧版一致）
  zh.sort((a, b) => a.d.localeCompare(b.d));
  en.sort((a, b) => a.d.localeCompare(b.d));
  return { zh, en };
}

/**
 * 解析省份索引（从 buildings-index.json 或重新统计）
 */
export function loadProvinceIndex(buildingsDir) {
  const provinces = [];
  const dirs = fs.readdirSync(buildingsDir).filter((d) => fs.statSync(path.join(buildingsDir, d)).isDirectory());
  for (const id of dirs) {
    const files = fs.readdirSync(path.join(buildingsDir, id)).filter((f) => f.endsWith('.md'));
    provinces.push({ id, count: files.length });
  }
  return provinces.sort((a, b) => a.id.localeCompare(b.id));
}