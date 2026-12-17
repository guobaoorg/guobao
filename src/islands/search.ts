// ============================================================
// 搜索岛屿（原生 TS，无框架）
// Fuse.js 客户端模糊搜索 + 匹配原因展示
// 数据源：构建期生成的静态搜索索引 public/search-index.json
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

interface SearchIndex {
  version: number;
  count: number;
  items: SearchItem[];
}

let fuse: Fuse<SearchItem> | null = null;
let allItems: SearchItem[] = [];
let currentLang: 'zh' | 'en' = 'zh';

const el: Record<string, HTMLElement | null> = {};

/** 初始化搜索岛屿 */
export async function initSearchIsland(
  container: HTMLElement,
  options: { indexUrl?: string; lang?: 'zh' | 'en' } = {}
) {
  const { indexUrl = '/search-index.json', lang = 'zh' } = options;
  currentLang = lang;

  // 1. 渲染 UI 骨架
  container.innerHTML = renderSearchShell(lang);
  cacheDOM(container);

  // 2. 加载索引
  try {
    const res = await fetch(indexUrl);
    const index: SearchIndex = await res.json();
    // 只保留当前语言的条目
    allItems = index.items.filter((i) => i.lang === lang);
    initFuse();
  } catch (err) {
    console.error('搜索索引加载失败:', err);
  }

  // 3. 绑定事件
  bindEvents(container);

  // 4. 支持 ?q= 预填充（类别入口等场景）
  const params = new URLSearchParams(window.location.search);
  const initialQuery = (params.get('q') || '').trim();
  if (initialQuery && el.input) {
    el.input.value = initialQuery;
    doSearch(initialQuery);
  }
}

function renderSearchShell(lang: 'zh' | 'en'): string {
  const placeholder = lang === 'zh' ? '搜索文物、年代、类别、标签…' : 'Search relics, eras, categories, tags…';
  const hint = lang === 'zh' ? '输入关键词开始搜索' : 'Type to start searching';
  return `
    <div class="search-page">
      <div class="search-box">
        <input
          type="text"
          id="searchInput"
          class="search-input"
          placeholder="${placeholder}"
          autocomplete="off"
        />
        <span class="search-icon">🔍</span>
      </div>
      <div class="search-meta" id="searchMeta"></div>
      <div class="search-results" id="searchResults">
        <div class="search-hint">${hint}</div>
      </div>
    </div>`;
}

function cacheDOM(container: HTMLElement) {
  el.input = container.querySelector('#searchInput');
  el.meta = container.querySelector('#searchMeta');
  el.results = container.querySelector('#searchResults');
}

function initFuse() {
  fuse = new Fuse(allItems, {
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
}

function bindEvents(container: HTMLElement) {
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  el.input?.addEventListener('input', () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => doSearch(el.input!.value.trim()), 200);
  });
}

/** 计算匹配原因（基于 Fuse matches） */
function getMatchReasons(item: SearchItem, matches: any[] | undefined, lang: 'zh' | 'en'): string[] {
  const reasons: string[] = [];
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
  if (matches) {
    const matchedKeys = new Set(matches.map((m) => m.key));
    for (const key of matchedKeys) {
      const label = labelMap[key];
      if (label) reasons.push(lang === 'zh' ? label[0] : label[1]);
    }
  }
  return reasons;
}

function doSearch(query: string) {
  if (!fuse || !el.results) return;

  if (!query) {
    el.results.innerHTML = `<div class="search-hint">${currentLang === 'zh' ? '输入关键词开始搜索' : 'Type to start searching'}</div>`;
    if (el.meta) el.meta.textContent = '';
    return;
  }

  const results = fuse.search(query);
  const displayCount = Math.min(results.length, 50);

  if (el.meta) {
    el.meta.textContent =
      currentLang === 'zh'
        ? `找到 ${results.length} 条结果${results.length > 50 ? '（显示前 50 条）' : ''}`
        : `Found ${results.length} results${results.length > 50 ? ' (showing top 50)' : ''}`;
  }

  if (results.length === 0) {
    el.results.innerHTML = `<div class="search-empty">${currentLang === 'zh' ? '未找到匹配结果' : 'No results found'}</div>`;
    return;
  }

  el.results.innerHTML = results
    .slice(0, 50)
    .map((r) => {
      const item = r.item;
      const reasons = getMatchReasons(item, r.matches, currentLang);
      const baseRoute = item.route || `/building/${item.province}/${item.id}`;
      const detailUrl = baseRoute;
      const metaBits: string[] = [];
      if (item.era) metaBits.push(`📅 ${item.era}`);
      if (item.provinceName || item.city) metaBits.push(`📍 ${item.provinceName} ${item.city}`.trim());
    if (item.collectionType === 'overseas' && item.museum) metaBits.push(`🏛️ ${item.museum}${item.country ? ` · ${item.country}` : ''}`);
      if (reasons.length) metaBits.push(`匹配：${reasons.join('、')}`);
      return `
        <a href="${detailUrl}" class="search-result-item">
          <div class="search-result-header">
            <strong class="search-result-name">${item.name}</strong>
            <span class="search-result-category">${item.category}</span>
          </div>
          <div class="search-result-meta">
            ${metaBits.map((b) => `<span>${b}</span>`).join('')}
          </div>
          <p class="search-result-desc">${item.desc.slice(0, 80)}${item.desc.length > 80 ? '…' : ''}</p>
        </a>`;
    })
    .join('');
}