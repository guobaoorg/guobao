// ============================================================
// 搜索岛屿（原生 TS，无框架）
// - Web Worker 后台加载分片索引 + Fuse 搜索，主线程只负责渲染（不阻塞 UI）
// - 支持站点筛选、键盘上下选择、匹配高亮、最近搜索、热门搜索、加载更多
// - URL 同步 ?q=&site=；Worker 不可用时自动回退到主线程 + 整包索引
// ============================================================
import type FuseType from 'fuse.js';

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

interface ResultRow {
  item: SearchItem;
  matches?: Array<{ key?: string; indices: Array<[number, number]> }>;
}

const SITE_KEYS = ['all', 'buildings', 'relics', 'nature', 'craft', 'trails'] as const;
const HOT_ZH = ['故宫', '长城', '西湖', '石窟', '青铜', '大熊猫', '青花', '园林'];
const HOT_EN = ['Great Wall', 'Forbidden City', 'Bronze', 'Grottoes', 'Panda', 'Porcelain', 'Garden', 'Silk'];

const el: Record<string, HTMLElement | null> = {};
let currentLang: 'zh' | 'en' = 'zh';
let worker: Worker | null = null;
let workerReady = false;
let workerFailed = false;
let fallbackFuse: FuseType<SearchItem> | null = null;
let fallbackItems: SearchItem[] = [];
let requestId = 0;
let lastAppliedId = 0;
let searchTimer: ReturnType<typeof setTimeout> | null = null;

const state = {
  q: '',
  site: 'all' as string,
  limit: 30,
  total: 0,
  rows: [] as ResultRow[],
  activeIndex: -1,
  counts: {} as Record<string, number>,
};

const t = (zh: string, en: string) => (currentLang === 'zh' ? zh : en);

function escapeHtml(s: string): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function siteLabel(site: string): string {
  const map: Record<string, [string, string]> = {
    all: ['全部', 'All'],
    buildings: ['国保建筑', 'Sites'],
    relics: ['国宝文物', 'Relics'],
    nature: ['国宝自然', 'Nature'],
    craft: ['国宝技艺', 'Craft'],
    trails: ['主题路线', 'Trails'],
  };
  const v = map[site] || [site, site];
  return currentLang === 'zh' ? v[0] : v[1];
}

/** 初始化搜索岛屿 */
export async function initSearchIsland(
  container: HTMLElement,
  options: { indexUrl?: string; lang?: 'zh' | 'en' } = {}
) {
  const { indexUrl = '/search-index.json', lang = 'zh' } = options;
  currentLang = lang;

  container.innerHTML = renderSearchShell(lang);
  cacheDOM(container);
  bindEvents(container);

  const params = new URLSearchParams(window.location.search);
  const initialQ = (params.get('q') || '').trim();
  const initialSite = params.get('site') || 'all';
  if ((SITE_KEYS as readonly string[]).includes(initialSite)) state.site = initialSite;
  syncSiteChips();
  if (el.input) (el.input as HTMLInputElement).value = initialQ;
  state.q = initialQ;
  updateClearButton();

  if (initialQ) setMeta(t('正在加载索引…', 'Loading index…'));
  else renderIdle();

  // 启动 Worker 加载分片索引
  try {
    worker = new Worker(new URL('./search.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (ev: MessageEvent) => handleWorkerMessage(ev.data, indexUrl);
    worker.onerror = () => {
      workerFailed = true;
      initFallback(indexUrl);
    };
    worker.postMessage({ type: 'init', lang, base: '/search-index' });
  } catch (e) {
    workerFailed = true;
    initFallback(indexUrl);
  }
}

function renderSearchShell(lang: 'zh' | 'en'): string {
  const placeholder = lang === 'zh' ? '搜索古建、文物、自然、非遗、路线…' : 'Search sites, relics, nature, craft, trails…';
  const chips = SITE_KEYS.map((site) => {
    const active = site === 'all';
    return `<button type="button" class="chip${active ? ' is-active' : ''}" data-site="${site}" aria-pressed="${active}">
      <span>${siteLabel(site)}</span><span class="search-chip__count" data-count="${site}"></span>
    </button>`;
  }).join('');
  return `
    <div class="search-page">
      <form class="search-form" role="search" id="searchForm">
        <label class="sr-only" for="searchInput">${lang === 'zh' ? '搜索国宝内容' : 'Search Guobao content'}</label>
        <div class="search-box">
          <svg class="icon search-box__icon" aria-hidden="true"><use href="/icons/sprite.svg#i-search"></use></svg>
          <input
            type="search"
            id="searchInput"
            class="search-input"
            placeholder="${placeholder}"
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            enterkeyhint="search"
            role="combobox"
            aria-expanded="false"
            aria-controls="searchResults"
            aria-autocomplete="list"
          />
          <button type="button" id="searchClear" class="search-clear" aria-label="${lang === 'zh' ? '清除搜索' : 'Clear search'}" hidden>
            <svg class="icon" aria-hidden="true"><use href="/icons/sprite.svg#i-close"></use></svg>
          </button>
        </div>
      </form>
      <div class="search-chips" id="searchChips" role="group" aria-label="${lang === 'zh' ? '按栏目筛选' : 'Filter by section'}">${chips}</div>
      <p class="search-meta" id="searchMeta" role="status" aria-live="polite"></p>
      <div class="search-results" id="searchResults" role="region" aria-label="${lang === 'zh' ? '搜索结果' : 'Search results'}"></div>
      <button type="button" id="searchMore" class="list-more" hidden>${lang === 'zh' ? '加载更多结果' : 'Load more results'}</button>
    </div>`;
}

function cacheDOM(container: HTMLElement) {
  el.input = container.querySelector('#searchInput');
  el.clear = container.querySelector('#searchClear');
  el.chips = container.querySelector('#searchChips');
  el.meta = container.querySelector('#searchMeta');
  el.results = container.querySelector('#searchResults');
  el.more = container.querySelector('#searchMore');
  el.form = container.querySelector('#searchForm');
}

function bindEvents(container: HTMLElement) {
  el.input?.addEventListener('input', () => {
    state.q = (el.input as HTMLInputElement).value.trim();
    updateClearButton();
    if (searchTimer) clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.limit = 30;
      state.activeIndex = -1;
      runSearch();
    }, 150);
  });

  el.form?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (state.activeIndex >= 0) {
      const link = el.results?.querySelector<HTMLAnchorElement>(`#search-opt-${state.activeIndex}`);
      if (link) { saveRecent(state.q); window.location.href = link.href; return; }
    }
    if (searchTimer) clearTimeout(searchTimer);
    state.limit = 30;
    runSearch();
  });

  el.clear?.addEventListener('click', () => {
    if (el.input) {
      (el.input as HTMLInputElement).value = '';
      el.input.focus();
    }
    state.q = '';
    state.rows = [];
    state.total = 0;
    state.activeIndex = -1;
    updateClearButton();
    syncUrl();
    renderIdle();
    setMeta('');
  });

  el.chips?.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-site]');
    if (!btn) return;
    state.site = btn.dataset.site || 'all';
    state.limit = 30;
    state.activeIndex = -1;
    syncSiteChips();
    syncUrl();
    runSearch();
  });

  el.results?.addEventListener('click', (e) => {
    const link = (e.target as HTMLElement).closest<HTMLAnchorElement>('.search-result-item');
    if (link && state.q) saveRecent(state.q);
  });

  el.more?.addEventListener('click', () => {
    state.limit += 30;
    runSearch();
  });

  el.input?.addEventListener('keydown', (e) => {
    const key = (e as KeyboardEvent).key;
    if (key === 'ArrowDown') {
      if (!state.rows.length) return;
      e.preventDefault();
      state.activeIndex = Math.min(state.activeIndex + 1, state.rows.length - 1);
      updateActiveOption();
    } else if (key === 'ArrowUp') {
      if (!state.rows.length) return;
      e.preventDefault();
      state.activeIndex = Math.max(state.activeIndex - 1, -1);
      updateActiveOption();
    } else if (key === 'Escape') {
      if ((el.input as HTMLInputElement).value) {
        e.preventDefault();
        el.clear?.click();
      }
    }
  });
}

function updateClearButton() {
  if (!el.clear) return;
  el.clear.hidden = !((el.input as HTMLInputElement | null)?.value || '');
}

function syncSiteChips() {
  el.chips?.querySelectorAll<HTMLButtonElement>('[data-site]').forEach((btn) => {
    const active = btn.dataset.site === state.site;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
}

function setMeta(text: string) {
  if (el.meta) el.meta.textContent = text;
}

function handleWorkerMessage(msg: any, indexUrl: string) {
  if (!msg) return;
  if (msg.type === 'ready') {
    workerReady = true;
    state.counts = msg.counts || {};
    updateChipCounts();
    if (state.q) runSearch();
    else setMeta('');
  } else if (msg.type === 'error') {
    workerFailed = true;
    initFallback(indexUrl);
  } else if (msg.type === 'results') {
    if (msg.id !== requestId) return;
    lastAppliedId = msg.id;
    applyResults(msg.q, msg.site, msg.total, msg.items || []);
  }
}

function updateChipCounts() {
  el.chips?.querySelectorAll<HTMLElement>('[data-count]').forEach((node) => {
    const site = node.dataset.count || '';
    if (site === 'all') {
      const total = Object.values(state.counts).reduce((a, b) => a + (Number(b) || 0), 0);
      node.textContent = total ? total.toLocaleString() : '';
    } else {
      const c = Number(state.counts[site] || 0);
      node.textContent = c ? c.toLocaleString() : '';
    }
  });
}

async function initFallback(indexUrl: string) {
  if (workerReady || fallbackFuse) return;
  try {
    worker?.terminate();
    worker = null;
    const [{ default: Fuse }, res] = await Promise.all([import('fuse.js'), fetch(indexUrl)]);
    if (!res.ok) throw new Error(`index ${res.status}`);
    const index = await res.json();
    fallbackItems = (index.items || []).filter((i: SearchItem) => i.lang === currentLang);
    fallbackFuse = new Fuse(fallbackItems, {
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
    });
    state.counts = {};
    if (state.q) runSearch();
    else setMeta('');
  } catch (err) {
    console.error('搜索索引加载失败:', err);
    setMeta(t('搜索索引加载失败，请刷新页面重试。', 'Failed to load search index. Please refresh.'));
  }
}

function runSearch() {
  const q = state.q;
  syncUrl();
  if (!q) {
    state.rows = [];
    state.total = 0;
    renderIdle();
    setMeta('');
    el.input?.setAttribute('aria-expanded', 'false');
    return;
  }

  if (worker && !workerFailed) {
    if (!workerReady) {
      // 索引仍在加载：先记住查询，ready 后自动补跑
      requestId++;
      setMeta(t('正在加载索引…', 'Loading index…'));
      return;
    }
    requestId++;
    worker.postMessage({ type: 'query', id: requestId, q, site: state.site, limit: state.limit });
    return;
  }

  if (fallbackFuse) {
    const pool = state.site === 'all' ? fallbackItems : fallbackItems.filter((i) => i.site === state.site);
    const fuse = state.site === 'all'
      ? fallbackFuse
      : new (fallbackFuse.constructor as any)(pool, (fallbackFuse as any).options) as FuseType<SearchItem>;
    const results = fuse.search(q) as any[];
    const rows: ResultRow[] = results.slice(0, state.limit).map((r) => ({
      item: r.item,
      matches: (r.matches || []).map((m: any) => ({ key: m.key, indices: (m.indices || []).slice(0, 4) })),
    }));
    applyResults(q, state.site, results.length, rows);
  } else if (workerFailed) {
    setMeta(t('搜索索引加载失败，请刷新页面重试。', 'Failed to load search index. Please refresh.'));
  }
}

function applyResults(q: string, site: string, total: number, rows: ResultRow[]) {
  if (q !== state.q || site !== state.site) return;
  state.rows = rows;
  state.total = total;
  state.activeIndex = -1;
  // listbox 只在有可选项时启用；空态/热门搜索用 region，避免 aria-required-children 违规
  el.results?.setAttribute('role', total > 0 ? 'listbox' : 'region');
  el.input?.setAttribute('aria-expanded', String(total > 0));

  if (total === 0) {
    setMeta(t('未找到匹配结果', 'No results found'));
    el.results!.innerHTML = `
      <div class="search-empty">
        <p>${t('没有找到与“', 'No results for “')}<strong>${escapeHtml(q)}</strong>${t('”相关的内容', '”')}</p>
        <p class="search-empty__hint">${t('试试更短的关键词，或浏览下面的热门搜索：', 'Try a shorter keyword or one of these popular searches:')}</p>
        <div class="search-suggest">${hotTerms().map((w) => `<button type="button" class="chip" data-hot="${escapeHtml(w)}">${escapeHtml(w)}</button>`).join('')}</div>
      </div>`;
    if (el.more) el.more.hidden = true;
    bindSuggestionClicks();
    return;
  }

  setMeta(
    currentLang === 'zh'
      ? `找到 ${total.toLocaleString()} 条结果${total > rows.length ? `（已显示 ${rows.length} 条）` : ''}`
      : `Found ${total.toLocaleString()} results${total > rows.length ? ` (showing ${rows.length})` : ''}`
  );

  el.results!.innerHTML = rows.map((row, i) => renderRow(row, i)).join('');
  if (el.more) el.more.hidden = total <= rows.length;
  const moreText = el.more?.querySelector('span');
  if (moreText) moreText.textContent = String(Math.min(total - rows.length, 30));
}

function renderRow(row: ResultRow, index: number): string {
  const item = row.item;
  const matches = row.matches || [];
  const reasons = getMatchReasons(matches);
  const nameIndices = matches.filter((m) => m.key === 'name').flatMap((m) => m.indices);
  const nameHtml = highlight(item.name, nameIndices);
  const baseRoute = item.route || `/building/${item.province}/${item.id}`;
  const metaBits: string[] = [];
  if (item.era) metaBits.push(escapeHtml(item.era));
  if (item.provinceName || item.city) metaBits.push(escapeHtml(`${item.provinceName} ${item.city}`.trim()));
  if (item.collectionType === 'overseas' && item.museum) metaBits.push(escapeHtml(`${item.museum}${item.country ? ` · ${item.country}` : ''}`));
  if (reasons.length) metaBits.push(escapeHtml(`${t('匹配', 'Matched')}：${reasons.join(currentLang === 'zh' ? '、' : ', ')}`));
  const desc = (item.desc || '').slice(0, 90);
  return `
    <a href="${escapeHtml(baseRoute)}" id="search-opt-${index}" role="option" aria-selected="false" class="search-result-item" data-index="${index}">
      <div class="search-result-header">
        <strong class="search-result-name">${nameHtml}</strong>
        ${item.category ? `<span class="search-result-category">${escapeHtml(item.category)}</span>` : ''}
        <span class="search-result-site">${escapeHtml(siteLabel(siteKeyOf(item.site)))}</span>
      </div>
      <div class="search-result-meta">${metaBits.map((b) => `<span>${b}</span>`).join('')}</div>
      ${desc ? `<p class="search-result-desc">${escapeHtml(desc)}${(item.desc || '').length > 90 ? '…' : ''}</p>` : ''}
    </a>`;
}

function siteKeyOf(site?: string): string {
  if (site === 'buildings') return 'buildings';
  return site || 'buildings';
}

function getMatchReasons(matches: Array<{ key?: string }>): string[] {
  const labelMap: Record<string, [string, string]> = {
    name: ['名称', 'Name'],
    tags: ['标签', 'Tags'],
    category: ['类别', 'Category'],
    era: ['年代', 'Era'],
    city: ['城市', 'City'],
    provinceName: ['省份', 'Province'],
    district: ['区县', 'District'],
    museumText: ['博物馆', 'Museum'],
    museum: ['博物馆', 'Museum'],
    country: ['国家', 'Country'],
    desc: ['简介', 'Description'],
  };
  const seen = new Set<string>();
  const out: string[] = [];
  for (const m of matches) {
    const key = m.key || '';
    if (!key || seen.has(key)) continue;
    seen.add(key);
    const label = labelMap[key];
    if (label) out.push(currentLang === 'zh' ? label[0] : label[1]);
  }
  return out;
}

/** 安全高亮：对指定区间加 <mark>，其余内容全部转义 */
function highlight(text: string, indices: Array<[number, number]>): string {
  if (!text) return '';
  if (!indices || !indices.length) return escapeHtml(text);
  const max = text.length - 1;
  const ranges = indices
    .map(([a, b]) => [Math.max(0, a), Math.min(max, b)] as [number, number])
    .filter(([a, b]) => a <= b)
    .sort((x, y) => x[0] - y[0]);
  const merged: Array<[number, number]> = [];
  for (const r of ranges) {
    const last = merged[merged.length - 1];
    if (last && r[0] <= last[1] + 1) last[1] = Math.max(last[1], r[1]);
    else merged.push([...r] as [number, number]);
  }
  let out = '';
  let cursor = 0;
  for (const [a, b] of merged) {
    if (a > cursor) out += escapeHtml(text.slice(cursor, a));
    out += `<mark>${escapeHtml(text.slice(a, b + 1))}</mark>`;
    cursor = b + 1;
  }
  if (cursor < text.length) out += escapeHtml(text.slice(cursor));
  return out;
}

function updateActiveOption() {
  el.results?.querySelectorAll<HTMLElement>('.search-result-item').forEach((node, i) => {
    const active = i === state.activeIndex;
    node.classList.toggle('is-active', active);
    node.setAttribute('aria-selected', String(active));
    if (active) node.scrollIntoView({ block: 'nearest' });
  });
  if (el.input) {
    if (state.activeIndex >= 0) el.input.setAttribute('aria-activedescendant', `search-opt-${state.activeIndex}`);
    else el.input.removeAttribute('aria-activedescendant');
  }
}

function hotTerms(): string[] {
  return currentLang === 'zh' ? HOT_ZH : HOT_EN;
}

function renderIdle() {
  if (!el.results) return;
  const recent = loadRecent();
  const recentHtml = recent.length
    ? `<div class="search-idle__group">
        <div class="search-idle__head">
          <h2 class="search-idle__title">${t('最近搜索', 'Recent searches')}</h2>
          <button type="button" class="search-idle__clear" id="searchRecentClear">${t('清除', 'Clear')}</button>
        </div>
        <div class="search-suggest">${recent.map((w) => `<button type="button" class="chip" data-hot="${escapeHtml(w)}">${escapeHtml(w)}</button>`).join('')}</div>
      </div>`
    : '';
  const hot = hotTerms();
  el.results.innerHTML = `
    <div class="search-idle">
      ${recentHtml}
      <div class="search-idle__group">
        <h2 class="search-idle__title">${t('热门搜索', 'Popular searches')}</h2>
        <div class="search-suggest">${hot.map((w) => `<button type="button" class="chip" data-hot="${escapeHtml(w)}">${escapeHtml(w)}</button>`).join('')}</div>
      </div>
      <div class="search-idle__group">
        <h2 class="search-idle__title">${t('按主题浏览', 'Browse by theme')}</h2>
        <div class="search-idle__links">
          <a class="chip" href="${currentLang === 'zh' ? '/building/' : '/en/building/'}">${t('国保建筑', 'Heritage Sites')}</a>
          <a class="chip" href="${currentLang === 'zh' ? '/relics/' : '/en/relics/'}">${t('国宝文物', 'Relics')}</a>
          <a class="chip" href="${currentLang === 'zh' ? '/nature/' : '/en/nature/'}">${t('国宝自然', 'Nature')}</a>
          <a class="chip" href="${currentLang === 'zh' ? '/craft/' : '/en/craft/'}">${t('国宝技艺', 'Craft')}</a>
          <a class="chip" href="${currentLang === 'zh' ? '/trail/' : '/en/trail/'}">${t('主题路线', 'Trails')}</a>
        </div>
      </div>
    </div>`;
  el.results.setAttribute('role', 'region');
  el.input?.setAttribute('aria-expanded', 'false');
  bindSuggestionClicks();
}

function bindSuggestionClicks() {
  el.results?.querySelectorAll<HTMLButtonElement>('[data-hot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const word = btn.dataset.hot || '';
      if (el.input) {
        (el.input as HTMLInputElement).value = word;
        el.input.focus();
      }
      state.q = word;
      state.limit = 30;
      updateClearButton();
      runSearch();
    });
  });
  const clearBtn = el.results?.querySelector<HTMLButtonElement>('#searchRecentClear');
  clearBtn?.addEventListener('click', () => {
    try { localStorage.removeItem(recentKey()); } catch {}
    renderIdle();
  });
}

function recentKey() {
  return `guobao_search_recent_${currentLang}`;
}

function loadRecent(): string[] {
  try {
    const raw = localStorage.getItem(recentKey());
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr.filter((x) => typeof x === 'string').slice(0, 8) : [];
  } catch {
    return [];
  }
}

function saveRecent(q: string) {
  const word = q.trim();
  if (!word) return;
  try {
    const list = loadRecent().filter((x) => x !== word);
    list.unshift(word);
    localStorage.setItem(recentKey(), JSON.stringify(list.slice(0, 8)));
  } catch {}
}

function syncUrl() {
  try {
    const url = new URL(location.href);
    if (state.q) url.searchParams.set('q', state.q);
    else url.searchParams.delete('q');
    if (state.site !== 'all') url.searchParams.set('site', state.site);
    else url.searchParams.delete('site');
    history.replaceState(null, '', url.toString());
  } catch {}
}