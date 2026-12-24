/// <reference lib="webworker" />
// ============================================================
// 搜索 Web Worker：加载当前语言的分片索引并在后台构建 Fuse
// 主线程只负责输入与渲染，不阻塞 UI
// ============================================================
import Fuse from 'fuse.js';

interface SearchItem {
  id: string;
  site?: string;
  route?: string;
  name: string;
  province: string;
  provinceName: string;
  city: string;
  district: string;
  category: string;
  era: string;
  batch: string;
  collectionType?: string;
  museum?: string;
  museumId?: string;
  country?: string;
  museumText?: string;
  tags: string[];
  desc: string;
  lang: 'zh' | 'en';
}

const FUSE_OPTIONS = {
  keys: [
    { name: 'name', weight: 3 },
    { name: 'tags', weight: 2 },
    { name: 'category', weight: 2 },
    { name: 'era', weight: 1.5 },
    { name: 'city', weight: 1 },
    { name: 'provinceName', weight: 1 },
    { name: 'district', weight: 1 },
    { name: 'museumText', weight: 1.5 },
    { name: 'museum', weight: 1.5 },
    { name: 'country', weight: 1 },
    { name: 'desc', weight: 0.5 },
  ],
  threshold: 0.35,
  includeMatches: true,
  ignoreLocation: true,
  minMatchCharLength: 1,
};

let fuse: Fuse<SearchItem> | null = null;
let allItems: SearchItem[] = [];
const siteFuses = new Map<string, Fuse<SearchItem>>();
let ready = false;
const pending: Array<{ id: number; q: string; site: string; limit: number }> = [];
const ctx = self as unknown as DedicatedWorkerGlobalScope;

ctx.onmessage = async (event: MessageEvent) => {
  const msg = event.data;
  if (!msg || typeof msg !== 'object') return;

  if (msg.type === 'init') {
    const lang = msg.lang === 'en' ? 'en' : 'zh';
    const base = msg.base || '/search-index';
    try {
      const metaRes = await fetch(`${base}/meta.json`);
      if (!metaRes.ok) throw new Error(`meta ${metaRes.status}`);
      const meta = await metaRes.json();
      const shardCounts: Record<string, number> = meta.shards?.[lang] || {};
      const names = Object.keys(shardCounts);
      const shards = await Promise.all(
        names.map(async (site) => {
          const res = await fetch(`${base}/${lang}/${site}.json`);
          if (!res.ok) throw new Error(`${site} ${res.status}`);
          const json = await res.json();
          return Array.isArray(json.items) ? json.items : [];
        })
      );
      allItems = shards.flat();
      fuse = new Fuse(allItems, FUSE_OPTIONS);
      siteFuses.clear();
      for (const site of names) {
        const pool = allItems.filter((i) => i.site === site);
        siteFuses.set(site, new Fuse(pool, FUSE_OPTIONS));
      }
      ready = true;
      ctx.postMessage({ type: 'ready', count: allItems.length, counts: shardCounts });
      for (const p of pending.splice(0)) runQuery(p);
    } catch (err: any) {
      ctx.postMessage({ type: 'error', message: String(err?.message || err) });
    }
    return;
  }

  if (msg.type === 'query') {
    const query = { id: msg.id, q: String(msg.q || ''), site: String(msg.site || 'all'), limit: Number(msg.limit) || 30 };
    if (!ready) {
      pending.push(query);
      return;
    }
    runQuery(query);
  }
};

function runQuery({ id, q, site, limit }: { id: number; q: string; site: string; limit: number }) {
  if (!fuse || !q) {
    ctx.postMessage({ type: 'results', id, q, total: 0, items: [] });
    return;
  }
  const f = site !== 'all' ? (siteFuses.get(site) || null) : fuse;
  if (!f) {
    ctx.postMessage({ type: 'results', id, q, total: 0, items: [] });
    return;
  }
  const results = f.search(q);
  const items = results.slice(0, limit).map((r) => ({
    item: r.item,
    matches: (r.matches || []).map((m) => ({
      key: m.key,
      indices: (m.indices || []).slice(0, 4).map(([a, b]) => [a, b]),
    })),
  }));
  ctx.postMessage({ type: 'results', id, q, site, total: results.length, items });
}