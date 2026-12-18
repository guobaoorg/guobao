#!/usr/bin/env node
// ============================================================
// 内容质量门 —— CONTENT-STANDARD.md v1.0 的自动化验收器
//
// 七个维度：
//   1 structure   结构：字段 / 分段 / 字数 / 状态
//   2 template    反模板：禁用套话 / 跨条目重合率 / 开头句复用 / sources 模板化
//   3 specificity 具体性：硬事实数量、含硬事实段落数
//   4 fact        事实一致：fact-reference 名录、年代×类别、博物馆省份
//   5 bilingual   双语：中英配对、英文长度、英文正文无中文
//   6 coord       坐标：范围 / 覆盖 / 重复聚集（解密后校验）
//   7 image       图片合规（data/image-manifest.json 存在时生效）
//
// 用法：
//   node scripts/verify-content.mjs            # 全量审计并写 reports/content-audit.md / .json
//   node scripts/verify-content.mjs --gate     # CI 门禁：published 条目必须全部 pass，否则退出 1
//   node scripts/verify-content.mjs --site=relics
// ============================================================
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const GATE = args.includes('--gate');
const AUDIT_ONLY = args.includes('--audit-only');
const SITE_FILTER = (args.find((a) => a.startsWith('--site=')) || '').split('=')[1] || null;

// ============================================================
// 配置
// ============================================================

const SITES = ['relics', 'nature', 'craft', 'buildings', 'trails'];

const SITE_CONFIG = {
  relics: {
    zh: ['简介', '历史', '本体', '价值'],
    en: ['Introduction', 'History', 'Body', 'Value'],
    required: ['id', 'name', 'era', 'category', 'museum', 'province', 'batch'],
    statusEnum: ['draft', 'verified', 'illustrated', 'published'],
    curated: true,
  },
  nature: {
    zh: ['简介', '历史', '本体', '价值'],
    en: ['Introduction', 'History', 'Body', 'Value'],
    required: ['id', 'name', 'nameEn', 'scientificName', 'category', 'protection', 'distribution', 'province'],
    statusEnum: ['draft', 'verified', 'illustrated', 'published'],
    curated: true,
  },
  craft: {
    zh: ['简介', '历史渊源', '技艺流程', '文化价值'],
    en: ['Introduction', 'History', 'Technique', 'Cultural Value'],
    required: ['id', 'name', 'category', 'level', 'batch', 'origin', 'province'],
    statusEnum: ['draft', 'verified', 'illustrated', 'published'],
    curated: true,
  },
  buildings: {
    zh: ['简介', '历史', '建筑', '特色'],
    en: ['Introduction', 'History', 'Architecture', 'Features'],
    required: ['id', 'name', 'province', 'city', 'category', 'era', 'batch'],
    statusEnum: ['draft', 'migrated', 'published'],
    curated: false,
  },
  trails: {
    zh: ['简介', '路线'],
    en: ['Introduction', 'Route'],
    required: ['id', 'title'],
    statusEnum: null,
    curated: false,
  },
};

// 篇幅与具体性门槛（CONTENT-STANDARD §2 / v1.1）
const THRESHOLDS = {
  // 国内文物与自然 100 条为存量高质量文本，按“保留正文、编辑精修”原则沿用 800 字基线
  curated: { minZh: 800, minSectionZh: 150, minEnWords: 250, minFacts: 5, minSectionsWithFacts: 2 },
  craft: { minZh: 1000, minSectionZh: 180, minEnWords: 300, minFacts: 6, minSectionsWithFacts: 2 },
  S: { minZh: 1000, minSectionZh: 200, minEnWords: 350, minFacts: 6, minSectionsWithFacts: 2 },
  A: { minZh: 600, minSectionZh: 120, minEnWords: 200, minFacts: 4, minSectionsWithFacts: 2 },
  B: { minZh: 300, minSectionZh: 60, minEnWords: 100, minFacts: 2, minSectionsWithFacts: 1 },
  trails: { minZh: 1000, minSectionZh: 80, minEnWords: 300, minFacts: 6, minSectionsWithFacts: 1 },
};

// 编辑质量（v1.1）：按黄金集校准后的阈值
const EDITORIAL = {
  titleFail: 0.45,
  titleWarn: 0.35,
  templateFail: 0.15,
  templateWarn: 0.08,
  nearDupFail: 0.2,
  nearDupWarn: 0.1,
};
const EDITORIAL_SITES = new Set(['relics', 'nature', 'craft', 'trails']);

const TEMPLATE_FAIL_RATIO = 0.2; // 跨条目重合率 fail 阈值
const TEMPLATE_WARN_RATIO = 0.1;

// 禁用套话（中文）
const BANNED_ZH = [
  { label: '套话「具有极高的…价值」', re: /具有极高的[^。；，]{0,12}价值/ },
  { label: '套话「中华文明的重要…见证」', re: /是中华文明的重要(?:实物)?见证/ },
  { label: '套话「最高水平/最高成就」', re: /(?:体现了?|代表了?)[^。]{0,18}最高(?:水平|成就)/ },
  { label: '套话「国宝中的国宝」', re: /国宝中的国宝/ },
  { label: '套话「历史悠久，世代传承」', re: /历史悠久[，,]?\s*世代传承/ },
  { label: '套话「是中华…的重要组成部分/瑰宝」', re: /是中华(?:民族|文明)的重要(?:组成部分|瑰宝)/ },
  { label: '叠词笔误「传统传统」', re: /传统传统/ },
  { label: '套话「承载了当时的审美趣味」', re: /承载了当时的[^。]{0,10}(?:审美|文化)/ },
  { label: '套话「是研究…的重要实物」', re: /是研究[^。]{0,24}的重要(?:实物|资料|依据)/ },
  { label: '套话「具有独特的…价值/风格」', re: /具有独特的?(?:艺术|历史|文化|科学|审美)(?:价值|风格)/ },
];

// 禁用套话（英文）
const BANNED_EN = [
  { label: 'cliché "exceptional historical/artistic value"', re: /holds?\s+exceptional\s+(?:historical|artistic|scientific)[^.]{0,60}value/i },
  { label: 'cliché "tangible testament to Chinese civilization"', re: /tangible\s+(?:testament|evidence)\s+to\s+Chinese\s+civilization/i },
  { label: 'cliché "embodies the pinnacle"', re: /embod(?:y|ies)\s+the\s+pinnacle/i },
  { label: 'cliché "national treasure among national treasures"', re: /national\s+treasure\s+among\s+national\s+treasures/i },
  { label: 'cliché "highest level of cultural relic protection"', re: /highest\s+level\s+of\s+cultural\s+relic\s+protection/i },
  { label: 'cliché "remarkable achievement in craftsmanship"', re: /period\s+of\s+remarkable\s+achievement\s+in\s+craftsmanship/i },
  { label: 'cliché "supreme skill and aesthetic pursuit"', re: /supreme\s+skill\s+and\s+aesthetic\s+pursuit/i },
  { label: 'cliché "vital material evidence for studying"', re: /vital\s+material\s+evidence\s+for\s+studying/i },
  { label: 'cliché "continuity of Chinese civilization"', re: /continuity\s+of\s+Chinese\s+civilization/i },
];

// 占位 / 不具体来源
const BANNED_SOURCE_RE = /交叉验证|访谈资料|地方志|provincial|官方资料|综合资料|相关资料|学术图录$/i;

// 年代 × 类别合理性矩阵（仅告警，不阻断）
const ERA_CATEGORY_RULES = [
  { eraKeywords: ['战国', '春秋', '西周', '商', '夏'], allowedCategories: ['青铜器', '玉器', '陶器', '漆器', '石刻', '骨角器', '象牙器', '玻璃器', '简牍', '书画', '金银器', '古籍'] },
  { eraKeywords: ['唐'], allowedCategories: ['青铜器', '金银器', '书画', '石刻', '壁画', '瓷器', '陶器', '织绣', '漆器', '古籍', '碑帖', '玉器'] },
  { eraKeywords: ['宋', '辽', '金'], allowedCategories: ['瓷器', '书画', '金银器', '石刻', '织绣', '古籍', '碑帖', '漆器'] },
  { eraKeywords: ['明', '清'], allowedCategories: ['瓷器', '书画', '金银器', '漆器', '织绣', '古籍', '碑帖', '玉器', '石刻', '竹木器', '象牙器'] },
  { eraKeywords: ['新石器'], allowedCategories: ['陶器', '玉器', '骨角器', '石刻', '漆器'] },
];

// 博物馆 → 省份（relics 坐标省份校验）
const MUSEUM_PROVINCE = {
  '中国国家博物馆': 'beijing', '故宫博物院': 'beijing', '国家图书馆': 'beijing', '清华大学': 'beijing',
  '上海博物馆': 'shanghai', '天津博物馆': 'tianjin',
  '浙江省博物馆': 'zhejiang', '杭州市博物馆': 'zhejiang', '浙江省文物考古研究所': 'zhejiang',
  '河南博物院': 'henan', '河南省文物研究所': 'henan',
  '淄博市博物馆': 'shandong', '山东省博物馆': 'shandong',
  '安徽博物院': 'anhui', '马鞍山市博物馆': 'anhui', '安徽省文物考古研究所': 'anhui',
  '大同市博物馆': 'shanxi', '山西省考古研究所': 'shanxi', '山西省艺术博物馆(纯阳宫)': 'shanxi',
  '湖北省博物馆': 'hubei', '荆门市博物馆': 'hubei',
  '辽宁省考古研究所': 'liaoning', '辽宁省博物馆': 'liaoning',
  '三星堆博物馆': 'sichuan', '绵阳市博物馆': 'sichuan', '成都金沙遗址博物馆': 'sichuan',
  '甘肃省博物馆': 'gansu', '敦煌研究院': 'gansu',
  '秦始皇兵马俑博物馆': 'shaanxi', '宝鸡青铜器博物馆': 'shaanxi', '陕西历史博物馆': 'shaanxi',
  '茂陵博物馆': 'shaanxi', '西安碑林博物馆': 'shaanxi', '法门寺博物馆': 'shaanxi',
  '新疆维吾尔自治区博物馆': 'xinjiang', '新疆维吾尔自治区文物考古研究所': 'xinjiang',
  '河北博物院': 'hebei', '定州市博物馆': 'hebei',
  '西汉南越王博物馆': 'guangdong',
  '湖南博物院': 'hunan', '湖南大学': 'hunan',
  '青海省文物考古研究所': 'qinghai', '宁夏文物考古研究所': 'ningxia',
  '江西省博物馆': 'jiangxi', '南京博物院': 'jiangsu', '镇江博物馆': 'jiangsu', '苏州博物馆': 'jiangsu',
  '西藏博物馆': 'xizang',
};

const FACT_REF = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/fact-reference.json'), 'utf-8'));
const RELIC_REF_ALL = [
  ...FACT_REF.forbiddenExportRelics.batch1_2002,
  ...FACT_REF.forbiddenExportRelics.batch2_2012_painting,
  ...FACT_REF.forbiddenExportRelics.batch3_2013,
];
const NATURE_REF_ALL = [...FACT_REF.nationalParks, ...FACT_REF.worldNaturalHeritage, ...FACT_REF.flagshipSpecies, ...(FACT_REF.ancientTrees || [])];

// 海外馆藏博物馆登记表与候选台账
const MUSEUM_DATA = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/museum-coordinates.json'), 'utf-8'));
const MUSEUM_BY_ID = MUSEUM_DATA.byId || {};
let OVERSEAS_LEDGER = {};
try {
  const ledger = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/overseas-relic-candidates.json'), 'utf-8'));
  for (const it of ledger.items || []) OVERSEAS_LEDGER[it.id] = it;
} catch {
  OVERSEAS_LEDGER = {};
}

// 分级（阶段 4 生成；当前不存在时 buildings 一律按 B 级）
let CONTENT_TIERS = {};
try {
  CONTENT_TIERS = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/content-tiers.json'), 'utf-8')).tiers || {};
} catch {
  CONTENT_TIERS = {};
}
function buildingTier(id) {
  for (const t of ['S', 'A', 'B']) if ((CONTENT_TIERS[t] || []).includes(id)) return t;
  return 'B';
}

// ============================================================
// 读内容 / 解析工具
// ============================================================

function readSite(site, lang) {
  const dir = path.join(ROOT, `src/content/${lang}/${site}`);
  const map = new Map();
  if (!fs.existsSync(dir)) return map;
  const walk = (cur) => {
    for (const it of fs.readdirSync(cur, { withFileTypes: true })) {
      const full = path.join(cur, it.name);
      if (it.isDirectory()) walk(full);
      else if (it.name.endsWith('.md')) {
        const slug = it.name.replace(/\.md$/, '');
        const raw = fs.readFileSync(full, 'utf-8');
        const { data, content } = matter(raw);
        const id = data.id || slug;
        map.set(id, { id, slug, data, body: content, filePath: full });
      }
    }
  };
  walk(dir);
  return map;
}

function parseSections(body) {
  const sections = {};
  let cur = null;
  let buf = [];
  for (const line of body.split(/\r?\n/)) {
    const m = line.match(/^##\s+(.+?)\s*$/);
    if (m) {
      if (cur !== null) sections[cur] = buf.join('\n').trim();
      cur = m[1].trim();
      buf = [];
    } else if (cur !== null) buf.push(line);
  }
  if (cur !== null) sections[cur] = buf.join('\n').trim();
  return sections;
}

const countHan = (t) => (t.match(/[\u4e00-\u9fff]/g) || []).length;
const countWords = (t) => t.trim().split(/\s+/).filter(Boolean).length;
const countCjk = (t) => (t.match(/[\u4e00-\u9fff]/g) || []).length;

function countHardFacts(text) {
  const digits = text.match(/\d+(?:\.\d+)?/g) || [];
  const cnNums = text.match(/[一二三四五六七八九十百千万两]+(?:年|件|米|厘米|毫米|公斤|千克|克|吨|平方米|平方公里|座|处|次|批|卷|册|幅|尊|位|只|头|株|层|间|根|块|片|条|岁)/g) || [];
  return digits.length + cnNums.length;
}

// ---------- 字/词 n-gram 模板相似度 ----------

function shinglesZh(text) {
  const s = text.replace(/[^\u4e00-\u9fff]/g, '');
  const set = new Set();
  if (s.length < 8) {
    if (s) set.add(s);
    return set;
  }
  for (let i = 0; i + 8 <= s.length; i++) set.add(s.slice(i, i + 8));
  return set;
}
function shinglesEn(text) {
  const words = text.toLowerCase().match(/[a-z0-9]+(?:'[a-z]+)?/g) || [];
  const set = new Set();
  if (words.length < 5) {
    if (words.length) set.add(words.join(' '));
    return set;
  }
  for (let i = 0; i + 5 <= words.length; i++) set.add(words.slice(i, i + 5).join(' '));
  return set;
}

/**
 * 计算某站点某语言的跨条目重合率
 * @returns Map<id, {ratio:number, n:number}>
 */
function buildTemplateStats(entriesByLang, lang) {
  const entries = [...entriesByLang.entries()];
  const shingleOf = new Map();
  const freq = new Map();
  for (const [id, item] of entries) {
    const set = lang === 'zh' ? shinglesZh(item.body) : shinglesEn(item.body);
    shingleOf.set(id, set);
    for (const s of set) freq.set(s, (freq.get(s) || 0) + 1);
  }
  const threshold = Math.max(4, Math.ceil(entries.length * 0.05));
  const out = new Map();
  for (const [id, set] of shingleOf) {
    let common = 0;
    for (const s of set) if ((freq.get(s) || 0) >= threshold) common++;
    out.set(id, { ratio: set.size ? common / set.size : 0, size: set.size, threshold });
  }
  return out;
}

/** 段落开头句跨条目复用检测：返回 Map<id, 命中的复用开头[]> */
function buildOpeningStats(entries, siteCfg) {
  const keyToIds = new Map();
  const entryKeys = new Map();
  for (const [id, item] of entries) {
    if (item.data.contentStatus === 'migrated' || item.data.contentStatus === undefined) {
      // 只对已重写/待发布内容做开头句复用（migrated 旧内容在“反模板”维度已由其他规则覆盖）
    }
    const sections = parseSections(item.body);
    const keys = [];
    for (const title of siteCfg.zh) {
      const txt = (sections[title] || '').trim();
      if (!txt) continue;
      const first = txt.split(/[。！？\n]/)[0].replace(/[《》“”"「」]/g, '').trim();
      if (first.length < 10) continue;
      let norm = first.replace(new RegExp(escapeRe(String(item.data.name || '')), 'g'), 'NAME');
      if (norm.length < 10) continue;
      const key = norm.slice(0, 24);
      keys.push(key);
      if (!keyToIds.has(key)) keyToIds.set(key, new Set());
      keyToIds.get(key).add(id);
    }
    entryKeys.set(id, keys);
  }
  const out = new Map();
  for (const [id, keys] of entryKeys) {
    const reused = keys.filter((k) => (keyToIds.get(k) || new Set()).size >= 3);
    if (reused.length) out.set(id, reused);
  }
  return out;
}
function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// ---------- 编辑质量 v1.1：条目名复述 / 长句模板 / 近义重复 ----------

function editorialTerm(item, lang) {
  const d = item.data;
  if (lang === 'zh') return String(d.name || d.title || '').trim();
  return String(d.nameEn || d.name || d.title || '').trim();
}

function splitSentences(text, lang) {
  const clean = String(text || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/^#{1,6}\s.*$/gm, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const raw = lang === 'zh'
    ? clean.split(/[。！？!?；;]+/)
    : clean.split(/(?<=[.!?])\s+/);
  return raw
    .map((s) => s.trim())
    .filter((s) => (lang === 'zh' ? s.length >= 10 : countWords(s) >= 5));
}

function gramsOf(text, lang, n) {
  if (lang === 'zh') {
    const s = text.replace(/[^\u4e00-\u9fff]/g, '');
    const set = new Set();
    for (let i = 0; i + n <= s.length; i++) set.add(s.slice(i, i + n));
    return set;
  }
  const w = text.toLowerCase().match(/[a-z0-9]+(?:'[a-z]+)?/g) || [];
  const set = new Set();
  for (let i = 0; i + n <= w.length; i++) set.add(w.slice(i, i + n).join(' '));
  return set;
}

function jaccard(a, b) {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter);
}

function buildEditorialStats(entriesByLang, lang) {
  const entries = [...entriesByLang.entries()];
  const sentOf = new Map();
  const normToEntries = new Map();
  for (const [id, item] of entries) {
    const term = editorialTerm(item, lang);
    const sents = splitSentences(item.body, lang);
    sentOf.set(id, { term, sents });
    const norms = new Set();
    for (const s of sents) {
      if (!term) continue;
      let norm = lang === 'zh'
        ? s.split(term).join('{X}')
        : s.replace(new RegExp(escapeRe(term), 'gi'), '{X}');
      norm = norm.replace(/\s+/g, ' ').trim().toLowerCase();
      const okLen = lang === 'zh' ? norm.length >= 12 : countWords(norm) >= 6;
      if (okLen && norm !== '{x}') norms.add(norm);
    }
    for (const n of norms) {
      if (!normToEntries.has(n)) normToEntries.set(n, new Set());
      normToEntries.get(n).add(id);
    }
  }
  const out = new Map();
  for (const [id, { term, sents }] of sentOf) {
    const termRe = term ? new RegExp(escapeRe(term), 'gi') : null;
    const titleHits = term ? sents.filter((s) => lang === 'zh' ? s.includes(term) : termRe.test(s)).length : 0;
    let tplHits = 0;
    for (const s of sents) {
      if (!term) continue;
      let norm = lang === 'zh'
        ? s.split(term).join('{X}')
        : s.replace(new RegExp(escapeRe(term), 'gi'), '{X}');
      norm = norm.replace(/\s+/g, ' ').trim().toLowerCase();
      const okLen = lang === 'zh' ? norm.length >= 12 : countWords(norm) >= 6;
      if (okLen && (normToEntries.get(norm)?.size || 0) >= 3) tplHits++;
    }
    const feats = sents.map((s) => gramsOf(s, lang, lang === 'zh' ? 3 : 3));
    let dupHits = 0;
    const dupIdx = new Set();
    for (let i = 0; i < feats.length; i++) {
      for (let j = i + 1; j < feats.length; j++) {
        if (dupHits >= sents.length) break;
        if (feats[i].size < 3 || feats[j].size < 3) continue;
        if (jaccard(feats[i], feats[j]) >= 0.82) {
          if (!dupIdx.has(j)) { dupIdx.add(j); dupHits++; }
        }
      }
    }
    out.set(id, {
      titleRep: sents.length ? titleHits / sents.length : 0,
      templateRep: sents.length ? tplHits / sents.length : 0,
      nearDup: sents.length ? dupHits / sents.length : 0,
      sentences: sents.length,
    });
  }
  return out;
}

function buildOpeningStatsLang(entries, titles, lang) {
  const keyToIds = new Map();
  const entryKeys = new Map();
  for (const [id, item] of entries) {
    const term = editorialTerm(item, lang);
    const sections = parseSections(item.body);
    const keys = [];
    for (const title of titles) {
      const txt = (sections[title] || '').trim();
      if (!txt) continue;
      const first = txt.split(lang === 'zh' ? /[。！？\n]/ : /(?<=[.!?])\s+|\n/)[0].replace(/[《》“”"「」]/g, '').trim();
      if ((lang === 'zh' ? first.length : countWords(first)) < (lang === 'zh' ? 10 : 5)) continue;
      let norm = term ? first.replace(new RegExp(escapeRe(term), lang === 'zh' ? 'g' : 'gi'), 'NAME').trim() : first.trim();
      if ((lang === 'zh' ? norm.length : countWords(norm)) < (lang === 'zh' ? 10 : 5)) continue;
      const key = norm.slice(0, lang === 'zh' ? 120 : 320).toLowerCase();
      keys.push(key);
      if (!keyToIds.has(key)) keyToIds.set(key, new Set());
      keyToIds.get(key).add(id);
    }
    entryKeys.set(id, keys);
  }
  const out = new Map();
  for (const [id, keys] of entryKeys) {
    const reused = keys.filter((k) => (keyToIds.get(k) || new Set()).size >= 3);
    if (reused.length) out.set(id, reused);
  }
  return out;
}

// ---------- 坐标（解密） ----------

function loadCoordinates() {
  const keyFile = path.join(ROOT, 'data/.geo-key');
  const result = { available: false, buildings: new Map(), sites: new Map(), note: '' };
  if (!fs.existsSync(keyFile)) {
    result.note = 'data/.geo-key 不存在，跳过坐标维度';
    return result;
  }
  const keyHex = fs.readFileSync(keyFile, 'utf-8').trim();
  function decrypt(file) {
    const enc = JSON.parse(fs.readFileSync(file, 'utf-8'));
    const key = Buffer.from(keyHex, 'hex');
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(enc.iv, 'base64'));
    decipher.setAuthTag(Buffer.from(enc.tag, 'base64'));
    let dec = decipher.update(enc.data, 'base64', 'utf8');
    dec += decipher.final('utf8');
    return JSON.parse(dec);
  }
  try {
    const bFile = path.join(ROOT, 'data/coordinates.enc.json');
    if (fs.existsSync(bFile)) for (const c of decrypt(bFile)) result.buildings.set(c.id, c);
    const sFile = path.join(ROOT, 'data/site-coordinates.enc.json');
    if (fs.existsSync(sFile)) {
      for (const c of decrypt(sFile)) {
        if (!result.sites.has(c.site)) result.sites.set(c.site, new Map());
        result.sites.get(c.site).set(c.id, c);
      }
    }
    result.available = true;
  } catch (e) {
    result.note = `坐标解密失败：${e.message}`;
  }
  return result;
}

// ---------- 图片清单 ----------

function loadImageManifest() {
  const p = path.join(ROOT, 'data/image-manifest.json');
  if (!fs.existsSync(p)) return null;
  try {
    const j = JSON.parse(fs.readFileSync(p, 'utf-8'));
    return Array.isArray(j.images) ? j.images : null;
  } catch {
    return null;
  }
}

// ============================================================
// 检查函数
// ============================================================

function issue(level, dim, code, message) {
  return { level, dim, code, message };
}

function checkStructureAndSpecificity(site, item, lang, cfg, thresholds) {
  const issues = [];
  const d = item.data;
  const sections = parseSections(item.body);
  const expected = cfg[lang];
  const sectionTexts = expected.map((t) => sections[t] || '');
  const full = sectionTexts.join('\n');

  // 字段必填
  const isOverseasRelic = site === 'relics' && d.collectionType === 'overseas';
  for (const f of cfg.required) {
    if (isOverseasRelic && f === 'province') continue;
    const v = d[f];
    if (v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0)) {
      issues.push(issue('fail', 'structure', 'missing_field', `缺字段 ${f}`));
    }
  }
  if (d.id && `slug` in item && d.id !== item.slug) {
    issues.push(issue('fail', 'structure', 'id_mismatch', `id 与文件名不一致（data.id=${d.id}, 文件名=${item.slug}）`));
  }
  if (cfg.statusEnum && d.contentStatus && !cfg.statusEnum.includes(d.contentStatus)) {
    issues.push(issue('fail', 'structure', 'bad_status', `contentStatus 非法：${d.contentStatus}`));
  }
  // 分段齐全
  for (const title of expected) {
    if (!sections[title] || !sections[title].trim()) {
      issues.push(issue('fail', 'structure', 'missing_section', `缺分段「${title}」`));
    }
  }

  if (lang === 'zh') {
    const han = countHan(full);
    if (han < thresholds.minZh) {
      issues.push(issue('fail', 'structure', 'zh_too_short', `中文全文 ${han} 字 < ${thresholds.minZh}`));
    }
    for (const title of expected) {
      const txt = sections[title] || '';
      const n = countHan(txt);
      if (txt.trim() && n < thresholds.minSectionZh) {
        issues.push(issue('fail', 'specificity', 'section_too_short', `分段「${title}」${n} 字 < ${thresholds.minSectionZh}`));
      }
    }
    const facts = countHardFacts(full);
    if (facts < thresholds.minFacts) {
      issues.push(issue('fail', 'specificity', 'facts_low', `硬事实 ${facts} 个 < ${thresholds.minFacts}`));
    }
    const secWithFacts = expected.filter((t) => countHardFacts(sections[t] || '') > 0).length;
    if (secWithFacts < thresholds.minSectionsWithFacts) {
      issues.push(issue('fail', 'specificity', 'facts_sections_low', `含硬事实的段落 ${secWithFacts} 段 < ${thresholds.minSectionsWithFacts}`));
    }
  } else {
    const words = countWords(full);
    if (words < thresholds.minEnWords) {
      issues.push(issue('fail', 'structure', 'en_too_short', `英文 ${words} 词 < ${thresholds.minEnWords}`));
    }
    if (countCjk(item.body) > 0) {
      issues.push(issue('fail', 'bilingual', 'en_has_cjk', `英文正文含中文字符 ${countCjk(item.body)} 个`));
    }
  }

  return { issues, sections };
}

function checkBanned(site, item, lang) {
  const issues = [];
  const list = lang === 'zh' ? BANNED_ZH : BANNED_EN;
  const text = item.body;
  for (const b of list) {
    if (b.re.test(text)) issues.push(issue('fail', 'template', 'banned_phrase', b.label));
  }
  return issues;
}

function checkSources(site, item, lang, comboCount) {
  const issues = [];
  const d = item.data;
  const sources = Array.isArray(d.sources) ? d.sources : [];
  const minSources = site === 'trails' ? 2 : 2;
  if (sources.length < minSources) {
    issues.push(issue('fail', 'template', 'sources_few', `sources 少于 ${minSources} 条（当前 ${sources.length}）`));
  }
  for (const s of sources) {
    if (String(s).trim().length < 4) issues.push(issue('fail', 'template', 'source_short', `来源过短：${s}`));
    if (BANNED_SOURCE_RE.test(String(s))) issues.push(issue('fail', 'template', 'source_generic', `来源不具体：${s}`));
  }
  if (sources.length >= 2) {
    const key = JSON.stringify(sources);
    const n = comboCount.get(key) || 0;
    if (n >= 5) issues.push(issue('fail', 'template', 'sources_reused', `sources 组合与另外 ${n - 1} 条完全相同（模板化来源）`));
  }
  return issues;
}

function checkFactConsistency(site, item, lang) {
  const issues = [];
  if (lang !== 'zh') return issues;
  const d = item.data;
  const name = String(d.name || '');

  if (site === 'relics' && d.collectionType === 'overseas') {
    // 海外馆藏：不走 195 件禁出文物名录
    const museum = MUSEUM_BY_ID[d.museumId];
    if (!d.museumId || !museum) {
      issues.push(issue('fail', 'fact', 'museum_registry_missing', `海外馆藏 museumId 不在博物馆登记表：${d.museumId || '空'}`));
    } else {
      if (d.museum && d.museum !== museum.nameZh) {
        issues.push(issue('warn', 'fact', 'museum_mismatch', `中文馆名与登记表不一致："${d.museum}" vs "${museum.nameZh}"`));
      }
    }
    if (Number(d.batch) !== 0) {
      issues.push(issue('fail', 'fact', 'overseas_batch', `海外馆藏 batch 必须为 0（当前 ${d.batch}）`));
    }
    if (d.protection) {
      issues.push(issue('fail', 'fact', 'overseas_protection', `海外馆藏不应填写国内保护级别：${d.protection}`));
    }
    if (d.province || d.provinceName) {
      issues.push(issue('warn', 'fact', 'overseas_province', '海外馆藏不应填写国内省份'));
    }
    if (Object.keys(OVERSEAS_LEDGER).length && !OVERSEAS_LEDGER[d.id]) {
      issues.push(issue('fail', 'fact', 'overseas_not_in_ledger', '海外馆藏条目不在候选台账 data/overseas-relic-candidates.json 中'));
    }
  } else if (site === 'relics') {
    const ref = RELIC_REF_ALL.find((r) => r.name === name || name.includes(r.name) || r.name.includes(name));
    if (!ref) {
      issues.push(issue('fail', 'fact', 'not_in_reference', '不在 195 件禁出文物名录中（名称未匹配）'));
    } else {
      if (d.batch !== undefined && Number(d.batch) !== Number(ref.batch)) {
        issues.push(issue('fail', 'fact', 'batch_mismatch', `禁出批次不符：内容第 ${d.batch} 批 vs 名录第 ${ref.batch} 批`));
      }
      const loose = (a, b) => {
        const x = String(a || '').split('(')[0].replace(/代/g, '').trim();
        const y = String(b || '').split('(')[0].replace(/代/g, '').trim();
        return !x || !y || x.includes(y) || y.includes(x);
      };
      if (!loose(d.era, ref.era)) issues.push(issue('warn', 'fact', 'era_mismatch', `年代与名录不符：内容"${d.era}" vs 名录"${ref.era}"`));
      if (d.category && ref.category && d.category !== ref.category) {
        issues.push(issue('warn', 'fact', 'category_mismatch', `类别与名录不符：内容"${d.category}" vs 名录"${ref.category}"`));
      }
      if (d.museum && ref.museum && d.museum !== ref.museum) {
        issues.push(issue('warn', 'fact', 'museum_mismatch', `藏地与名录不符：内容"${d.museum}" vs 名录"${ref.museum}"`));
      }
      if (d.province && ref.province && d.province !== ref.province) {
        issues.push(issue('warn', 'fact', 'province_mismatch', `省份与名录不符：内容"${d.province}" vs 名录"${ref.province}"`));
      }
    }
    // 博物馆 province
    if (d.museum && d.province && MUSEUM_PROVINCE[d.museum] && MUSEUM_PROVINCE[d.museum] !== d.province) {
      issues.push(issue('warn', 'fact', 'museum_province', `博物馆省份不一致：museum="${d.museum}"(应在${MUSEUM_PROVINCE[d.museum]}) province="${d.province}"`));
    }
    // 年代×类别矩阵
    const era = String(d.era || '');
    const category = String(d.category || '');
    for (const rule of ERA_CATEGORY_RULES) {
      if (rule.eraKeywords.some((kw) => era.includes(kw))) {
        if (!rule.allowedCategories.includes(category)) {
          issues.push(issue('warn', 'fact', 'era_category', `年代×类别可疑：era="${era}" category="${category}"`));
        }
        break;
      }
    }
  }

  if (site === 'nature') {
    const ref = NATURE_REF_ALL.find((r) => r.name === name || name.includes(r.name) || r.name.includes(name));
    if (!ref) {
      issues.push(issue('fail', 'fact', 'not_in_reference', '不在参照表（物种/公园/遗产）中'));
    } else {
      if (d.province && ref.province && d.province !== ref.province) {
        issues.push(issue('warn', 'fact', 'province_mismatch', `省份与参照表不符：内容"${d.province}" vs 参照"${ref.province}"`));
      }
      if (ref.scientificName && d.scientificName && ref.scientificName !== d.scientificName) {
        issues.push(issue('warn', 'fact', 'sci_name_mismatch', `学名与参照表不符：内容"${d.scientificName}" vs 参照"${ref.scientificName}"`));
      }
    }
    if (d.protection) {
      const ok = ['国家一级', '国家二级', '国家级'].some((lv) => String(d.protection).includes(lv)) || String(d.protection).includes('IUCN') || String(d.protection).includes('世界');
      if (!ok) issues.push(issue('warn', 'fact', 'protection_odd', `保护级别可疑：protection="${d.protection}"`));
    }
  }

  return issues;
}

// ============================================================
// 主流程
// ============================================================

const coords = loadCoordinates();
const imageManifest = loadImageManifest();

const allResults = [];
const siteSummaries = {};

for (const site of SITES) {
  if (SITE_FILTER && SITE_FILTER !== site) continue;
  const cfg = SITE_CONFIG[site];
  const zh = readSite(site, 'zh');
  const en = readSite(site, 'en');

  // 模板统计（含 trails；v1.1）
  const tplZh = buildTemplateStats(zh, 'zh');
  const tplEn = buildTemplateStats(en, 'en');
  const openingZh = buildOpeningStatsLang(zh, cfg.zh, 'zh');
  const openingEn = buildOpeningStatsLang(en, cfg.en, 'en');
  const editorialZh = EDITORIAL_SITES.has(site) ? buildEditorialStats(zh, 'zh') : new Map();
  const editorialEn = EDITORIAL_SITES.has(site) ? buildEditorialStats(en, 'en') : new Map();

  // sources 组合统计（按分站，全量）
  const comboCount = new Map();
  for (const m of [zh, en]) {
    for (const item of m.values()) {
      if (Array.isArray(item.data.sources) && item.data.sources.length) {
        const k = JSON.stringify(item.data.sources);
        comboCount.set(k, (comboCount.get(k) || 0) + 1);
      }
    }
  }

  // buildings 坐标重复组
  // 旧站回退到县级/市级中心的聚合坐标（源数据未拆分点位，保留原值、待测绘复核），
  // 已在阶段 4 人工核对为同县/同城多点共用，不按“批量复制”异常阻断发布。
  const KNOWN_COORD_CLUSTERS = new Set([
    '106.5652,29.5556', '114.5829,39.8399', '112.7834,34.7283',
    '118.4101,29.8636', '121.2568,38.8508', '109.5815,34.9569',
    '112.8718,36.1225', '119.4554,29.2115', '113.4822,34.1421',
  ]);
  let dupGroups = new Map();
  if (site === 'buildings' && coords.available) {
    for (const c of coords.buildings.values()) {
      const k = `${c.lng.toFixed(4)},${c.lat.toFixed(4)}`;
      dupGroups.set(k, (dupGroups.get(k) || 0) + 1);
    }
  }

  const ids = new Set([...zh.keys(), ...en.keys()]);
  const stat = { total: 0, pass: 0, warn: 0, fail: 0, byStatus: {}, dimFail: {}, dimWarn: {}, reasonCount: {} };

  for (const id of ids) {
    const z = zh.get(id);
    const e = en.get(id);
    const issues = [];
    let tierKey = site === 'trails' ? 'trails' : site === 'craft' ? 'craft' : cfg.curated ? 'curated' : buildingTier(id);
    const th = THRESHOLDS[tierKey] || THRESHOLDS.B;
    let fetchedSectionsZh = null;
    const editorialScores = {
      zh: editorialZh.get(id) || null,
      en: editorialEn.get(id) || null,
      openingReusedZh: openingZh.get(id)?.length || 0,
      openingReusedEn: openingEn.get(id)?.length || 0,
    };

    if (!z) issues.push(issue('fail', 'bilingual', 'zh_missing', '缺少中文条目'));
    if (!e) issues.push(issue('fail', 'bilingual', 'en_missing', '缺少英文条目'));

    if (z) {
      const r = checkStructureAndSpecificity(site, z, 'zh', cfg, th);
      issues.push(...r.issues);
      fetchedSectionsZh = r.sections;
      issues.push(...checkBanned(site, z, 'zh'));
      issues.push(...checkSources(site, z, 'zh', comboCount));
      issues.push(...checkFactConsistency(site, z, 'zh'));

      const stat2 = tplZh.get(id);
      if (stat2) {
        const pct = (stat2.ratio * 100).toFixed(1);
        if (stat2.ratio >= TEMPLATE_FAIL_RATIO) {
          issues.push(issue('fail', 'template', 'template_similarity_zh', `中文跨条目 8 字重合率 ${pct}%（≥ ${TEMPLATE_FAIL_RATIO * 100}%）`));
        } else if (stat2.ratio >= TEMPLATE_WARN_RATIO) {
          issues.push(issue('warn', 'template', 'template_similarity_zh', `中文跨条目 8 字重合率 ${pct}%（≥ ${TEMPLATE_WARN_RATIO * 100}% 提醒）`));
        }
      }
      // v1.1 编辑质量门只覆盖已升级四站（relics/nature/craft/trails）；国保建筑既有正文留待最后专项处理
      if (EDITORIAL_SITES.has(site) && openingZh.get(id)) {
        issues.push(issue('fail', 'template', 'opening_reused', `段落开头句跨条目复用（${openingZh.get(id).length} 处）`));
      }
      if (EDITORIAL_SITES.has(site) && editorialZh.get(id)) {
        const ed = editorialZh.get(id);
        const tp = (ed.titleRep * 100).toFixed(1);
        if (ed.titleRep > EDITORIAL.titleFail) issues.push(issue('fail', 'editorial', 'title_repetition', `条目名复述率 ${tp}%（> ${EDITORIAL.titleFail * 100}%）`));
        else if (ed.titleRep > EDITORIAL.titleWarn) issues.push(issue('warn', 'editorial', 'title_repetition', `条目名复述率 ${tp}%（> ${EDITORIAL.titleWarn * 100}% 提醒）`));
        const sp = (ed.templateRep * 100).toFixed(1);
        if (ed.templateRep > EDITORIAL.templateFail) issues.push(issue('fail', 'editorial', 'template_sentence', `跨条目模板长句占比 ${sp}%（> ${EDITORIAL.templateFail * 100}%）`));
        else if (ed.templateRep > EDITORIAL.templateWarn) issues.push(issue('warn', 'editorial', 'template_sentence', `跨条目模板长句占比 ${sp}%（> ${EDITORIAL.templateWarn * 100}% 提醒）`));
        const dp = (ed.nearDup * 100).toFixed(1);
        if (ed.nearDup > EDITORIAL.nearDupFail) issues.push(issue('fail', 'editorial', 'near_duplicate', `同篇近义重复句占比 ${dp}%（> ${EDITORIAL.nearDupFail * 100}%）`));
        else if (ed.nearDup > EDITORIAL.nearDupWarn) issues.push(issue('warn', 'editorial', 'near_duplicate', `同篇近义重复句占比 ${dp}%（> ${EDITORIAL.nearDupWarn * 100}% 提醒）`));
      }
    }

    if (e) {
      const r = checkStructureAndSpecificity(site, e, 'en', cfg, th);
      issues.push(...r.issues);
      issues.push(...checkBanned(site, e, 'en'));
      const stat2 = tplEn.get(id);
      if (stat2) {
        const pct = (stat2.ratio * 100).toFixed(1);
        if (stat2.ratio >= TEMPLATE_FAIL_RATIO) {
          issues.push(issue('fail', 'template', 'template_similarity_en', `英文跨条目 5 词重合率 ${pct}%（≥ ${TEMPLATE_FAIL_RATIO * 100}%）`));
        } else if (stat2.ratio >= TEMPLATE_WARN_RATIO) {
          issues.push(issue('warn', 'template', 'template_similarity_en', `英文跨条目 5 词重合率 ${pct}%（≥ ${TEMPLATE_WARN_RATIO * 100}% 提醒）`));
        }
      }
      if (EDITORIAL_SITES.has(site) && openingEn.get(id)) {
        issues.push(issue('fail', 'template', 'opening_reused_en', `英文段落开头句跨条目复用（${openingEn.get(id).length} 处）`));
      }
      if (EDITORIAL_SITES.has(site) && editorialEn.get(id)) {
        const ed = editorialEn.get(id);
        const tp = (ed.titleRep * 100).toFixed(1);
        if (ed.titleRep > EDITORIAL.titleFail) issues.push(issue('fail', 'editorial', 'title_repetition_en', `英文条目名复述率 ${tp}%（> ${EDITORIAL.titleFail * 100}%）`));
        else if (ed.titleRep > EDITORIAL.titleWarn) issues.push(issue('warn', 'editorial', 'title_repetition_en', `英文条目名复述率 ${tp}%（> ${EDITORIAL.titleWarn * 100}% 提醒）`));
        const sp = (ed.templateRep * 100).toFixed(1);
        if (ed.templateRep > EDITORIAL.templateFail) issues.push(issue('fail', 'editorial', 'template_sentence_en', `英文跨条目模板长句占比 ${sp}%（> ${EDITORIAL.templateFail * 100}%）`));
        else if (ed.templateRep > EDITORIAL.templateWarn) issues.push(issue('warn', 'editorial', 'template_sentence_en', `英文跨条目模板长句占比 ${sp}%（> ${EDITORIAL.templateWarn * 100}% 提醒）`));
        const dp = (ed.nearDup * 100).toFixed(1);
        if (ed.nearDup > EDITORIAL.nearDupFail) issues.push(issue('fail', 'editorial', 'near_duplicate_en', `英文近义重复句占比 ${dp}%（> ${EDITORIAL.nearDupFail * 100}%）`));
        else if (ed.nearDup > EDITORIAL.nearDupWarn) issues.push(issue('warn', 'editorial', 'near_duplicate_en', `英文近义重复句占比 ${dp}%（> ${EDITORIAL.nearDupWarn * 100}% 提醒）`));
      }
    }

    // contentStatus 一致性
    if (z && e && z.data.contentStatus && e.data.contentStatus && z.data.contentStatus !== e.data.contentStatus) {
      issues.push(issue('warn', 'bilingual', 'status_mismatch', `中英 contentStatus 不一致：zh=${z.data.contentStatus} en=${e.data.contentStatus}`));
    }
    const status = (z && z.data.contentStatus) || (e && e.data.contentStatus) || (site === 'trails' ? 'n/a' : 'unknown');
    const confidence = (z && z.data.confidence) || (e && e.data.confidence);
    if (status === 'published' && cfg.statusEnum && cfg.statusEnum.includes('published') && confidence && confidence !== 'high') {
      issues.push(issue('warn', 'structure', 'confidence_not_high', `published 但 confidence=${confidence}`));
    }

    // 坐标检查（relics/nature/craft/buildings）
    if (coords.available && ['buildings', 'relics', 'nature', 'craft'].includes(site)) {
      let c = null;
      if (site === 'buildings') c = coords.buildings.get(id);
      else if (coords.sites.has(site)) c = coords.sites.get(site).get(id);
      if (!c) {
        if (status === 'published') issues.push(issue('fail', 'coord', 'coord_missing', 'published 条目缺少坐标'));
      } else {
        const zEntry = z;
        const isOverseas = site === 'relics' && zEntry && zEntry.data.collectionType === 'overseas';
        if (isOverseas) {
          if (!(c.lng >= -180 && c.lng <= 180 && c.lat >= -90 && c.lat <= 90)) {
            issues.push(issue('fail', 'coord', 'coord_range', `海外坐标越界：(${c.lng}, ${c.lat})`));
          }
          const mus = MUSEUM_BY_ID[zEntry.data.museumId];
          if (mus && (Math.abs(mus.lng - c.lng) > 0.0005 || Math.abs(mus.lat - c.lat) > 0.0005)) {
            issues.push(issue('fail', 'coord', 'coord_museum_mismatch', '坐标与博物馆登记表不一致'));
          }
        } else if (!(c.lng >= 73 && c.lng <= 136 && c.lat >= 3 && c.lat <= 54)) {
          issues.push(issue('fail', 'coord', 'coord_range', `坐标越界：(${c.lng}, ${c.lat})`));
        }
        if (site === 'buildings') {
          const k = `${c.lng.toFixed(4)},${c.lat.toFixed(4)}`;
          const n = dupGroups.get(k) || 0;
          if (n >= 5 && !KNOWN_COORD_CLUSTERS.has(k)) issues.push(issue('warn', 'coord', 'coord_duplicate', `与另外 ${n - 1} 条坐标完全相同（${k}）`));
        }
      }
    }

    // 图片合规（manifest 存在时）
    if (imageManifest) {
      const imgs = imageManifest.filter((im) => im.itemSite === site && im.itemId === id);
      for (const im of imgs) {
        const lic = String(im.license || '');
        if (/NC|ND/i.test(lic.replace(/CC\s*BY(-NC|-ND)?/i, (m) => m)) && /NC|ND/i.test(lic)) {
          // 许可证字符串里出现 NC / ND 一律拒绝（白名单在下面再校验）
          if (/\bNC\b|\bND\b|-NC|-ND/i.test(lic)) issues.push(issue('fail', 'image', 'license_forbidden', `图片许可含 NC/ND：${lic}`));
        }
        if (!/^(CC0|PD|Public Domain|CC[ -]BY(?:[ -]SA)?(?:[ -]\d\.\d)?)/i.test(lic)) {
          issues.push(issue('fail', 'image', 'license_unknown', `图片许可不在白名单：${lic}`));
        }
        if (!im.attribution && !im.author) issues.push(issue('fail', 'image', 'no_attribution', '图片缺署名/作者'));
        if ((im.type === 'diagram' || im.source === 'ai-generated') && !(im.aiLabel && im.aiLabel.explicit && im.aiLabel.implicitMetadata)) {
          issues.push(issue('fail', 'image', 'ai_label_missing', 'AI 示意图缺显式/隐式标识'));
        }
      }
    }

    // 判定
    const hasFail = issues.some((i) => i.level === 'fail');
    const hasWarn = issues.some((i) => i.level === 'warn');
    const verdict = hasFail ? 'fail' : hasWarn ? 'warn' : 'pass';

    const name = (z && z.data.name) || (e && (e.data.name || e.data.title)) || id;
    stat.total++;
    stat[verdict]++;
    stat.byStatus[status] = (stat.byStatus[status] || 0) + 1;
    for (const i of issues) {
      if (i.level === 'fail') {
        stat.dimFail[i.dim] = (stat.dimFail[i.dim] || 0) + 1;
        stat.reasonCount[i.code] = (stat.reasonCount[i.code] || 0) + 1;
      } else {
        stat.dimWarn[i.dim] = (stat.dimWarn[i.dim] || 0) + 1;
      }
    }

    allResults.push({ site, id, name, status, verdict, tier: tierKey, issues, scores: editorialScores });
  }

  siteSummaries[site] = stat;
  const s = stat;
  console.log(
    `[${site}] ${cfg.curated ? '精选级' : 'buildings'} | 条目 ${s.total} | pass ${s.pass} warn ${s.warn} fail ${s.fail} | status ${JSON.stringify(s.byStatus)}`
  );
}

// ---------- 报告 ----------

const now = new Date().toISOString();
const reasonLabel = {
  missing_field: '缺必填字段',
  id_mismatch: 'id 与文件名不一致',
  bad_status: 'contentStatus 非法',
  missing_section: '缺分段',
  zh_too_short: '中文全文字数不足',
  section_too_short: '分段字数不足',
  en_too_short: '英文词数不足',
  en_has_cjk: '英文正文含中文',
  facts_low: '硬事实数量不足',
  facts_sections_low: '含硬事实段落数不足',
  banned_phrase: '命中禁用套话',
  template_similarity_zh: '中文跨条目重合率过高',
  template_similarity_en: '英文跨条目重合率过高',
  opening_reused: '段落开头句跨条目复用',
  opening_reused_en: '英文段落开头句跨条目复用',
  title_repetition: '条目名复述率过高',
  title_repetition_en: '英文条目名复述率过高',
  template_sentence: '跨条目模板长句占比过高',
  template_sentence_en: '英文跨条目模板长句占比过高',
  near_duplicate: '同篇近义重复句过多',
  near_duplicate_en: '英文同篇近义重复句过多',
  sources_few: 'sources 少于 2 条',
  source_short: '来源过短',
  source_generic: '来源不具体（占位词）',
  sources_reused: 'sources 组合批量复用',
  not_in_reference: '不在事实参照表',
  batch_mismatch: '禁出批次不符',
  era_mismatch: '年代与名录不符',
  category_mismatch: '类别与名录不符',
  museum_mismatch: '藏地与名录不符',
  province_mismatch: '省份与参照表不符',
  museum_province: '博物馆省份不一致',
  museum_registry_missing: '海外馆藏博物馆未登记',
  overseas_batch: '海外馆藏禁出批次非0',
  overseas_protection: '海外馆藏误填国内保护级别',
  overseas_province: '海外馆藏误填国内省份',
  overseas_not_in_ledger: '海外馆藏不在候选台账',
  coord_museum_mismatch: '坐标与博物馆登记表不一致',
  era_category: '年代×类别可疑',
  sci_name_mismatch: '学名与参照表不符',
  protection_odd: '保护级别可疑',
  coord_missing: 'published 缺坐标',
  coord_range: '坐标越界',
  coord_duplicate: '坐标重复聚集',
  license_forbidden: '图片许可含 NC/ND',
  license_unknown: '图片许可不在白名单',
  no_attribution: '图片缺署名',
  ai_label_missing: 'AI 示意图缺标识',
  zh_missing: '缺中文条目',
  en_missing: '缺英文条目',
  status_mismatch: '中英状态不一致',
  confidence_not_high: 'published 但置信度非 high',
};

const siteOrder = SITES.filter((s) => siteSummaries[s]);
const dims = [
  ['structure', '结构'],
  ['template', '反模板'],
  ['editorial', '编辑质量'],
  ['specificity', '具体性'],
  ['fact', '事实一致'],
  ['bilingual', '双语'],
  ['coord', '坐标'],
  ['image', '图片'],
];

let md = `# 内容质量审计报告（content-audit）\n\n`;
md += `> 生成时间：${now}\n> 工具：\`scripts/verify-content.mjs\`（CONTENT-STANDARD v1.1）\n> 模式：${GATE ? 'CI 门禁 --gate' : AUDIT_ONLY ? '仅审计 --audit-only' : '全量基线审计'}${SITE_FILTER ? `（仅 ${SITE_FILTER}）` : ''}\n\n`;

md += `## 1. 总览\n\n`;
md += `| 分站 | 条目 | pass | warn | fail | published | migrated | draft | 其他状态 |\n|---|---|---|---|---|---|---|---|---|\n`;
for (const s of siteOrder) {
  const st = siteSummaries[s];
  const other = Object.entries(st.byStatus)
    .filter(([k]) => !['published', 'migrated', 'draft'].includes(k))
    .map(([k, v]) => `${k}:${v}`)
    .join(' ') || '—';
  md += `| ${s} | ${st.total} | ${st.pass} | ${st.warn} | ${st.fail} | ${st.byStatus.published || 0} | ${st.byStatus.migrated || 0} | ${st.byStatus.draft || 0} | ${other} |\n`;
}

md += `\n## 2. 各维度命中（fail 命中次数 / warn 命中次数）\n\n`;
md += `| 分站 | ${dims.map(([, n]) => n).join(' | ')} |\n|---|${dims.map(() => '---').join('|')}|\n`;
for (const s of siteOrder) {
  const st = siteSummaries[s];
  md += `| ${s} | ${dims.map(([k]) => `${st.dimFail[k] || 0} / ${st.dimWarn[k] || 0}`).join(' | ')} |\n`;
}

md += `\n## 3. 失败原因统计（命中次数）\n\n`;
md += `| 代码 | 含义 | ${siteOrder.join(' | ')} | 合计 |\n|---|---|${siteOrder.map(() => '---').join('|')}|---|\n`;
const allCodes = new Set();
for (const s of siteOrder) for (const c of Object.keys(siteSummaries[s].reasonCount)) allCodes.add(c);
const codeRows = [...allCodes]
  .map((c) => {
    let total = 0;
    const cells = siteOrder.map((s) => {
      const n = siteSummaries[s].reasonCount[c] || 0;
      total += n;
      return n || '—';
    });
    return { c, total, cells };
  })
  .sort((a, b) => b.total - a.total);
for (const r of codeRows) {
  md += `| ${r.c} | ${reasonLabel[r.c] || r.c} | ${r.cells.join(' | ')} | ${r.total} |\n`;
}

md += `\n## 4. 已发布（published）门禁状态\n\n`;
const publishedAll = allResults.filter((r) => r.status === 'published');
const publishedBad = publishedAll.filter((r) => r.verdict !== 'pass');
md += `- published 条目：**${publishedAll.length}** 条；其中 pass **${publishedAll.filter((r) => r.verdict === 'pass').length}** / warn ${publishedAll.filter((r) => r.verdict === 'warn').length} / fail ${publishedAll.filter((r) => r.verdict === 'fail').length}\n`;
if (publishedBad.length) {
  md += `- ${GATE ? '❌ 门禁未通过' : '⚠️ 若开启 --gate 将阻断构建'}：以下 published 条目未达 pass：\n\n`;
  md += publishedBad.slice(0, 80).map((r) => `  - ${r.site}/${r.id}（${r.verdict}）`).join('\n') + (publishedBad.length > 80 ? `\n  - …共 ${publishedBad.length} 条` : '') + '\n';
} else {
  md += `- ${GATE ? '✅ 门禁通过' : '✅ published 条目全部为 pass'}\n`;
}

md += `\n## 5. 未启用 / 部分启用的维度\n\n`;
if (!imageManifest) md += `- **图片合规**：\`data/image-manifest.json\` 不存在（阶段 3 启用）。\n`;
if (!coords.available) md += `- **坐标**：${coords.note}\n`;
md += `- **坐标省界盒 / 正文地名一致性**：阶段 4 坐标复验接入（当前坐标维度为范围 / 覆盖 / 重复聚集）。\n`;

md += `\n## 6. 明细（每站最多列出 60 条非 pass，完整数据见 content-audit.json）\n\n`;
for (const s of siteOrder) {
  const bad = allResults.filter((r) => r.site === s && r.verdict !== 'pass');
  md += `### ${s}（非 pass ${bad.length} 条）\n\n`;
  for (const r of bad.slice(0, 60)) {
    const fails = r.issues.filter((i) => i.level === 'fail').map((i) => i.message);
    const warns = r.issues.filter((i) => i.level === 'warn').map((i) => i.message);
    md += `- **${r.id}**（${r.name}）[${r.verdict}] ${fails.length ? 'FAIL: ' + [...new Set(fails)].slice(0, 6).join('；') : ''}${warns.length ? ' | WARN: ' + [...new Set(warns)].slice(0, 4).join('；') : ''}\n`;
  }
  if (bad.length > 60) md += `- …（其余 ${bad.length - 60} 条见 JSON）\n`;
  md += '\n';
}

const reportMdPath = path.join(ROOT, 'reports/content-audit.md');
const reportJsonPath = path.join(ROOT, 'reports/content-audit.json');
fs.mkdirSync(path.dirname(reportMdPath), { recursive: true });
fs.writeFileSync(reportMdPath, md, 'utf-8');
fs.writeFileSync(
  reportJsonPath,
  JSON.stringify({ generatedAt: now, gate: GATE, summary: siteSummaries, results: allResults }, null, 1),
  'utf-8'
);

console.log(`\n报告 → ${path.relative(ROOT, reportMdPath)} / .json`);

// 门禁
const gateBadCount = publishedAll.filter((r) => r.verdict !== 'pass').length;
if (GATE) {
  if (gateBadCount > 0) {
    console.error(`\n❌ 质量门未通过：${gateBadCount} 条 published 条目不是 pass（共 ${publishedAll.length} 条 published）`);
    process.exit(1);
  }
  console.log(`\n✅ 质量门通过：${publishedAll.length} 条 published 条目全部 pass`);
}