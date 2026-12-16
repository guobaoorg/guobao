// ==================== 数据服务层 ====================
// 对应旧版 cache.js + state.js：数据加载、缓存、聚合索引
// 数据路径：/data/{lang}/china/{province}.msgpack、/data/{lang}/trail/*.json

import { decode } from '@msgpack/msgpack';
import type { Building, ProvinceMeta, ProvincesFile, TrailMeta, TrailFile, CrossEntry, Lang } from '../types';

const CACHE_VERSION = 'v1';
const LS_PREFIX = 'guobao';

// ==================== 内存缓存（LRU） ====================
const memCache = new Map<string, any>();
const MEM_LIMIT = 500;
const loadedProvinces = new Set<string>();
const pendingLoads: Record<string, Promise<any> | undefined> = {};

function touchMem(key: string) {
  if (memCache.has(key)) {
    const val = memCache.get(key);
    memCache.delete(key);
    memCache.set(key, val);
  }
}

function cacheSet(key: string, value: any) {
  if (memCache.has(key)) memCache.delete(key);
  else if (memCache.size >= MEM_LIMIT) {
    const first = memCache.keys().next().value;
    if (first !== undefined) memCache.delete(first);
  }
  memCache.set(key, value);
}

function provinceKey(lang: Lang, provinceId: string) {
  return `province:${lang}:${provinceId}`;
}

// ==================== 底层请求 ====================
async function fetchJSON(url: string): Promise<any> {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${url}`);
    return await res.json();
  } catch {
    return null;
  }
}

async function fetchMsgPack(url: string): Promise<any> {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${url}`);
    const buf = await res.arrayBuffer();
    return decode(new Uint8Array(buf));
  } catch {
    return null;
  }
}

// ==================== 省份数据 ====================
export async function loadProvinceData(provinceId: string, lang: Lang): Promise<Building[] | null> {
  if (provinceId === 'cross' || provinceId === 'cross-province') return null;
  const memKey = provinceKey(lang, provinceId);
  if (loadedProvinces.has(memKey)) {
    const cached = memCache.get(memKey);
    if (cached) { touchMem(memKey); return cached; }
    loadedProvinces.delete(memKey);
  }
  const pending = pendingLoads[memKey];
  if (pending !== undefined) return pending;

  const dataUrl = `/data/${lang}/china/${provinceId}.msgpack`;
  const lsKey = `${LS_PREFIX}_pd_${lang}_${CACHE_VERSION}:${provinceId}`;

  // localStorage 缓存
  try {
    const cached = localStorage.getItem(lsKey);
    if (cached) {
      const { data, ts } = JSON.parse(cached);
      if (Date.now() - ts < 7 * 86400000) {
        loadedProvinces.add(memKey);
        cacheSet(memKey, data);
        return data;
      }
    }
  } catch { /* */ }

  const promise = (async () => {
    try {
      const data = await fetchMsgPack(dataUrl);
      if (data) {
        loadedProvinces.add(memKey);
        cacheSet(memKey, data);
        try { localStorage.setItem(lsKey, JSON.stringify({ data, ts: Date.now() })); } catch { /* */ }
        return data;
      }
    } finally {
      delete pendingLoads[memKey];
    }
    return null;
  })();
  pendingLoads[memKey] = promise;
  return promise;
}

export async function loadProvinces(provinceIds: string[], lang: Lang): Promise<void> {
  await Promise.all(provinceIds.map((id) => loadProvinceData(id, lang)));
}

export function getProvinceData(provinceId: string, lang: Lang): Building[] | null {
  const memKey = provinceKey(lang, provinceId);
  if (memCache.has(memKey)) { touchMem(memKey); return memCache.get(memKey); }
  return null;
}

export function getAllProvinceData(): Map<string, Building[]> {
  const result = new Map<string, Building[]>();
  for (const memKey of loadedProvinces) {
    const data = memCache.get(memKey);
    if (data) result.set(memKey.split(':').pop()!, data);
  }
  return result;
}

export function getLoadedProvinceIds(lang: Lang): Set<string> {
  const prefix = provinceKey(lang, '');
  const ids = new Set<string>();
  for (const memKey of loadedProvinces) {
    if (memKey.startsWith(prefix)) ids.add(memKey.slice(prefix.length));
  }
  return ids;
}

export function getCacheStats() {
  return { size: memCache.size, loaded: loadedProvinces.size };
}

// ==================== 元数据 ====================
let provinceMeta: ProvincesFile | null = null;
let trailRegistry: TrailMeta[] | null = null;
let metaPromise: Promise<void> | null = null;

export async function initMeta(lang: Lang): Promise<void> {
  if (metaPromise) return metaPromise;
  metaPromise = (async () => {
    const cacheKey = `${LS_PREFIX}_meta_${lang}_${CACHE_VERSION}`;
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed.provinces) provinceMeta = parsed.provinces;
        if (parsed.trail) trailRegistry = parsed.trail;
      }
    } catch { /* */ }
    try {
      const [provincesRes, trailRes] = await Promise.all([
        fetchJSON(`/data/${lang}/china/provinces.json`),
        fetchJSON(`/data/${lang}/trail/registry.json`),
      ]);
      if (provincesRes) provinceMeta = provincesRes;
      if (trailRes) trailRegistry = trailRes;
      try { localStorage.setItem(cacheKey, JSON.stringify({ provinces: provincesRes, trail: trailRes })); } catch { /* */ }
    } catch {
      if (!provinceMeta) provinceMeta = { provinces: [], protectionLabels: {} };
      if (!trailRegistry) trailRegistry = [];
    }
  })();
  return metaPromise;
}

export function getProvinceMeta(): ProvincesFile | null { return provinceMeta; }
export function getTrailRegistry(): TrailMeta[] | null { return trailRegistry; }

export function getProvinceById(provinceId: string): ProvinceMeta | null {
  return provinceMeta?.provinces?.find((p) => p.id === provinceId) || null;
}

export function getProvinceName(provinceId: string, lang: Lang): string {
  if (!provinceId) return '';
  if (provinceId === 'cross') return lang === 'en' ? 'Cross-Province' : '跨省';
  const p = getProvinceById(provinceId);
  return p ? p.name : provinceId;
}

export function getProtectionLabel(provinceId: string, lang: Lang): string {
  const defaultLabel = lang === 'en' ? 'National Protected Site' : '全国重点文物保护单位';
  return provinceMeta?.protectionLabels?.[provinceId] || defaultLabel;
}

// ==================== 路线数据 ====================
export async function loadTrailData(fileName: string, lang: Lang): Promise<TrailFile | null> {
  const key = `trail:${fileName}`;
  if (memCache.has(key)) { touchMem(key); return memCache.get(key); }
  const data = await fetchJSON(`/data/${lang}/trail/${fileName}`);
  if (data) cacheSet(key, data);
  return data;
}

// ==================== 聚合索引（对应旧 State 的索引） ====================
let allBuildingsCache: Building[] | null = null;
let buildingNameIndex: Map<string, Building> | null = null;
let buildingFullIndex: Map<string, Building> | null = null;
let buildingEnIndex: Map<string, Building> | null = null;
let searchTextIndex: Map<Building, string> | null = null;
let tagBuildingsIndex: Record<string, Building[]> | null = null;
let allTagsCache: Array<{ name: string; count: number }> | null = null;
const tagBuildingsCache: Record<string, Building[]> = {};

export function getAllBuildings(): Building[] {
  if (allBuildingsCache !== null) return allBuildingsCache;
  const all: Building[] = [];
  buildingNameIndex = new Map();
  buildingFullIndex = new Map();
  buildingEnIndex = new Map();
  searchTextIndex = new Map();
  tagBuildingsIndex = {};

  const allData = getAllProvinceData();
  for (const [provinceId, data] of allData) {
    const provinceName = getProvinceName(provinceId, 'zh');
    if (Array.isArray(data)) {
      for (const b of data) {
        b.p = provinceName;
        b.pid = provinceId;
        all.push(b);
        const key = `${provinceName}${b.dn || ''}${b.n}`;
        buildingNameIndex!.set(key, b);
        buildingFullIndex!.set(b.n, b);
        if (b.en) buildingEnIndex!.set(b.en, b);
        searchTextIndex!.set(b, [b.n, b.en, b.cn, b.dn, b.e, b.t, (b.g || []).join(' '), b.desc, b.hist, b.arch, b.feat].filter(Boolean).join('|').toLowerCase());
        if (b.g) for (const tag of b.g) {
          (tagBuildingsIndex![tag] || (tagBuildingsIndex![tag] = [])).push(b);
        }
      }
    }
  }
  if (all.length > 0) allBuildingsCache = all;
  return all;
}

export function getAllTags(): Array<{ name: string; count: number }> {
  if (allTagsCache !== null) return allTagsCache;
  const tagCount: Record<string, number> = {};
  const all = getAllBuildings();
  for (const b of all) {
    if (b.g) for (const tag of b.g) tagCount[tag] = (tagCount[tag] || 0) + 1;
  }
  const entries = Object.entries(tagCount);
  entries.sort((a, b) => b[1] - a[1]);
  allTagsCache = entries.map(([name, count]) => ({ name, count }));
  if (allTagsCache.length === 0) allTagsCache = null;
  return allTagsCache!;
}

export function hasAllTagsCache(): boolean { return !!allTagsCache; }

export function getBuildingsByTag(tag: string): Building[] {
  if (tagBuildingsCache[tag]) return tagBuildingsCache[tag];
  if (!tagBuildingsIndex) getAllBuildings();
  const result = tagBuildingsIndex![tag] || [];
  tagBuildingsCache[tag] = result;
  return result;
}

export function hasTagBuildingsCache(tag: string): boolean { return !!tagBuildingsCache[tag]; }

export function findBuildingByFullPath(fullPath: string): Building | null {
  if (!fullPath) return null;
  if (buildingNameIndex) return buildingNameIndex.get(fullPath) || null;
  getAllBuildings();
  const idx = buildingNameIndex as Map<string, Building> | null;
  return idx?.get(fullPath) || null;
}

export function resolveBuildingRef(ref: { n: string; embedded?: Partial<Building> }): Building | null {
  if (ref.embedded) return ref.embedded as Building;
  if (buildingFullIndex) {
    const found = buildingFullIndex.get(ref.n);
    if (found) return found;
    if (buildingEnIndex) return buildingEnIndex.get(ref.n) || null;
    return null;
  }
  getAllBuildings();
  const fullIdx = buildingFullIndex as Map<string, Building> | null;
  const enIdx = buildingEnIndex as Map<string, Building> | null;
  return fullIdx?.get(ref.n) || enIdx?.get(ref.n) || null;
}

export function resetDerivedCaches() {
  allBuildingsCache = null;
  allTagsCache = null;
  tagBuildingsCache && Object.keys(tagBuildingsCache).forEach((k) => delete tagBuildingsCache[k]);
  tagBuildingsIndex = null;
  buildingNameIndex = null;
  buildingFullIndex = null;
  buildingEnIndex = null;
  searchTextIndex = null;
}

export function clearData() {
  memCache.clear();
  loadedProvinces.clear();
  Object.keys(pendingLoads).forEach((k) => delete pendingLoads[k]);
}

// ==================== 搜索 ====================
const fieldToI18n: Record<string, string> = {
  n: 'search.matchName', l: 'search.matchLocation', e: 'search.matchEra',
  t: 'search.matchType', dn: 'search.matchArea', g: 'search.matchTag',
  desc: 'search.matchDesc', hist: 'search.matchHist',
  arch: 'search.matchArch', feat: 'search.matchFeat',
};

export function fuzzySearch(
  items: Building[],
  query: string,
  fields: string[],
  index?: Map<Building, string>,
): Array<Building & { matchReasons?: string[] }> {
  const lowerQuery = query.toLowerCase().trim();
  if (!lowerQuery) return [];
  const results: Array<Building & { matchReasons?: string[] }> = [];
  for (const item of items) {
    if (index) {
      const combined = index.get(item);
      if (!combined || !combined.includes(lowerQuery)) continue;
    }
    const reasons: string[] = [];
    for (const f of fields) {
      const val = (item as any)[f];
      if (!val) continue;
      let matched = false;
      if (typeof val === 'string') matched = val.toLowerCase().includes(lowerQuery);
      else if (Array.isArray(val)) {
        for (const v of val) {
          if (typeof v === 'string' && v.toLowerCase().includes(lowerQuery)) { matched = true; break; }
        }
      }
      if (matched) reasons.push(f);
    }
    if (reasons.length > 0) { (item as any).matchReasons = reasons; results.push(item); }
  }
  return results;
}

export { fieldToI18n };