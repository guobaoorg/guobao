/* 国宝地图 Service Worker：离线兜底 + 静态资源缓存
 * 策略：
 *  - 导航请求：network-first，离线时回退到已缓存的 /offline/（英文路径回退 /en/offline/ 若有缓存）
 *  - /_astro/ 下带 hash 的 JS/CSS：cache-first（内容不可变）
 *  - 不缓存 /data/*.json、/search-index 等易变数据，避免陈旧数据
 */
const VERSION = 'guobao-v1';
const STATIC_CACHE = `${VERSION}-static`;
const PAGES_CACHE = `${VERSION}-pages`;
const OFFLINE_PAGES = ['/offline/', '/en/offline/'];
const PRECACHE_ASSETS = ['/favicon.svg', '/manifest.json'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(PAGES_CACHE)
      .then((cache) => Promise.allSettled(OFFLINE_PAGES.map((u) => cache.add(new Request(u, { cache: 'reload' })))))
      .then(() => caches.open(STATIC_CACHE))
      .then((cache) => Promise.allSettled(PRECACHE_ASSETS.map((u) => cache.add(new Request(u, { cache: 'reload' })))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch { return; }
  if (url.origin !== self.location.origin) return;

  // 易变数据与搜索索引永远走网络
  if (url.pathname.startsWith('/data/') || url.pathname.startsWith('/search-index') || url.pathname.endsWith('.json')) return;

  // 导航请求：network-first → 离线兜底页
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(PAGES_CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(async () => {
          const cache = await caches.open(PAGES_CACHE);
          const fallback = url.pathname.startsWith('/en/') ? '/en/offline/' : '/offline/';
          return (await cache.match(req)) || (await cache.match(fallback)) || (await cache.match('/offline/')) || Response.error();
        })
    );
    return;
  }

  // /_astro/ 带 hash 的静态资源：cache-first
  if (url.pathname.startsWith('/_astro/')) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        try {
          const res = await fetch(req);
          if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone()).catch(() => {});
          return res;
        } catch (err) {
          return hit || Response.error();
        }
      })
    );
  }
});