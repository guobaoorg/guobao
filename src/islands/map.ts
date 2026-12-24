// ============================================================
// 地图岛屿（原生 TS，无框架）
// - 多主题图层切换（sites / relics / nature / craft / all）
// - 性能优先：按主题懒加载；坐标按文件分两批解密（建筑一份、三站一份）；
//   默认只加载 sites 一个主题，其余主题在首次切换时加载
// - 移动端：筛选面板折叠、点位详情底部抽屉；支持 /map/?theme=&id= 深链
// ============================================================
import L from 'leaflet';
import 'leaflet.markercluster';
import { decryptCoordinates, buildGeoIndex, type GeoPoint } from '../utils/geo-decrypt';
import { buildingCategories, getBuildingCategory, getEarliestDynasty, eras as allEras, eraColors, getEraName, getCategoryLabel } from '../utils/config';
import { MAP_THEMES as THEMES, renderMapShell } from '../utils/map-shell';

interface MapMarkerEntry {
  marker: any;
  theme: string;
  categoryKey: string;
  eraId: string | null;
  point: GeoPoint;
  item: any;
  color: string;
  icon: string;
  popupHtml: string;
  detailUrl: string;
}

let map: any = null;
let markerCluster: any = null;
let mapMarkers: MapMarkerEntry[] = [];
let activeEraFilter = 'all';
let activeCategoryFilter = 'all';
let activeTheme = 'sites';
let mapLang: 'zh' | 'en' = 'zh';
let compactMode = false;

let themeItems: Record<string, any[]> = { sites: [], relics: [], nature: [], craft: [] };
const loadedThemes = new Set<string>();
const loadingThemes = new Map<string, Promise<void>>();

let geoIndexPromise: Promise<Map<string, GeoPoint> | null> | null = null;
let siteCoordPromise: Promise<Map<string, GeoPoint> | null> | null = null;
let encUrlGlobal = '/data/coordinates.enc.json';
let siteCoordUrlGlobal = '/data/site-coordinates.enc.json';

const el: Record<string, HTMLElement | null> = {};
const visibleEras = allEras.filter((e: any) => e.timeline !== false);

const isSmallScreen = () => window.matchMedia && window.matchMedia('(max-width: 639px)').matches;

const iconSvg = (name: string) =>
  `<svg class="icon" aria-hidden="true"><use href="/icons/sprite.svg#i-${name}"></use></svg>`;

/** 初始化地图岛屿 */
export async function initMapIsland(container: HTMLElement, options: {
  encUrl?: string;
  siteCoordUrl?: string;
  buildings?: any[];
  relics?: any[];
  nature?: any[];
  craft?: any[];
  lang?: 'zh' | 'en';
  compact?: boolean;
} = {}) {
  const {
    encUrl = '/data/coordinates.enc.json',
    siteCoordUrl = '/data/site-coordinates.enc.json',
    buildings = [], relics = [], nature = [], craft = [],
    lang = 'zh', compact = false,
  } = options;

  mapLang = lang;
  compactMode = compact;
  encUrlGlobal = encUrl;
  siteCoordUrlGlobal = siteCoordUrl;
  themeItems = { sites: buildings, relics, nature, craft };
  loadedThemes.clear();
  loadingThemes.clear();
  mapMarkers = [];
  geoIndexPromise = null;
  siteCoordPromise = null;

  // 深链参数：?theme=relics&id=xxx
  let params: URLSearchParams;
  try { params = new URLSearchParams(location.search); } catch { params = new URLSearchParams(); }
  const paramTheme = params.get('theme') || '';
  const deepLinkId = params.get('id') || '';
  const initialTheme = THEMES.some((t) => t.key === paramTheme && t.key !== 'all') ? paramTheme : 'sites';
  activeTheme = initialTheme;
  activeEraFilter = 'all';
  activeCategoryFilter = 'all';

  // SSR 已输出完整外壳（含海报）时直接接管，避免重建 DOM 触发二次绘制与 LCP 推迟
  if (!container.querySelector('.map-page')) {
    container.innerHTML = renderMapShell(lang, compact, initialTheme);
  }
  cacheDOM(container);
  bindEvents(container);
  initMap();
  syncThemeButtons(initialTheme);

  // 首批：只解密建筑坐标 + 只加载当前主题（默认 sites）
  await loadThemePoints('sites');
  if (initialTheme !== 'sites') {
    await setActiveTheme(initialTheme, { updateUrl: false });
  } else {
    renderTimeline();
    updateMapLabel();
    updateStatsVisible(mapMarkers.filter((e) => passesFilters(e.theme, e.categoryKey, e.eraId)).length);
  }

  if (deepLinkId) {
    requestAnimationFrame(() => {
      setTimeout(() => focusById(deepLinkId), 60);
    });
  }
}

function cacheDOM(container: HTMLElement) {
  el.root = container.querySelector('.map-page');
  el.themes = container.querySelector('#mapThemes');
  el.timeline = container.querySelector('#mapTimeline');
  el.legend = container.querySelector('#mapLegend');
  el.mapFull = container.querySelector('#mapFull');
  el.statTotal = container.querySelector('#mapStatTotal');
  el.statLabel = container.querySelector('#mapStatLabel');
  el.eraTrack = container.querySelector('#eraTimelineTrack');
  el.progressFill = container.querySelector('#mapProgressFill');
  el.filterToggle = container.querySelector('#mapFilterToggle');
  el.sheet = container.querySelector('#mapSheet');
  el.sheetBackdrop = container.querySelector('#mapSheetBackdrop');
  el.sheetClose = container.querySelector('#mapSheetClose');
  el.sheetBadge = container.querySelector('#mapSheetBadge');
  el.sheetTitle = container.querySelector('#mapSheetTitle');
  el.sheetMeta = container.querySelector('#mapSheetMeta');
  el.sheetLink = container.querySelector('#mapSheetLink');
}

function bindEvents(container: HTMLElement) {
  // 主题图层切换
  el.themes?.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const btn = target.closest('.map__theme-btn') as HTMLElement | null;
    if (!btn) return;
    const theme = btn.dataset.theme || 'sites';
    syncThemeButtons(theme);
    setActiveTheme(theme);
  });

  // 朝代时间轴
  el.timeline?.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const allBtn = target.closest('.era-timeline-all');
    const block = target.closest('.era-timeline-block');
    if (allBtn) { setEraFilter('all'); return; }
    if (!block || block.classList.contains('empty')) return;
    const eraId = (block as HTMLElement).dataset.era;
    if (eraId) setEraFilter(eraId);
  });

  // 类别图例
  el.legend?.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const item = target.closest('.map__legend-item') as HTMLElement | null;
    if (!item) return;
    el.legend!.querySelectorAll('.map__legend-item').forEach((n) => { n.classList.remove('active'); n.setAttribute('aria-pressed', 'false'); });
    item.classList.add('active');
    item.setAttribute('aria-pressed', 'true');
    setCategoryFilter(item.dataset.cat || 'all');
  });

  // 移动端筛选面板开关
  el.filterToggle?.addEventListener('click', () => {
    const root = el.root;
    if (!root) return;
    const open = !root.classList.contains('filters-open');
    root.classList.toggle('filters-open', open);
    el.filterToggle!.setAttribute('aria-expanded', String(open));
  });

  // 点位详情底部抽屉
  const closeSheet = () => {
    if (!el.sheet || !el.sheetBackdrop) return;
    el.sheet.classList.remove('is-open');
    el.sheetBackdrop.style.opacity = '0';
    const hide = () => {
      el.sheet!.hidden = true;
      el.sheetBackdrop!.hidden = true;
    };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) hide();
    else setTimeout(hide, 220);
    document.body.style.overflow = '';
  };
  el.sheetClose?.addEventListener('click', closeSheet);
  el.sheetBackdrop?.addEventListener('click', closeSheet);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && el.sheet && !el.sheet.hidden) closeSheet();
  });
}

function syncThemeButtons(theme: string) {
  el.themes?.querySelectorAll<HTMLElement>('.map__theme-btn').forEach((n) => {
    const active = n.dataset.theme === theme;
    n.classList.toggle('active', active);
    n.setAttribute('aria-pressed', String(active));
  });
}

function initMap() {
  if (!el.mapFull) return;
  // 轻量卫星海报先于瓦片渲染（降低慢网 LCP）；首批瓦片加载完成后淡出，露出可交互地图。
  const imageryLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    maxZoom: 20,
    maxNativeZoom: 19,
    attribution: 'Imagery © Esri — Source: Esri, Maxar, Earthstar Geographics',
  });
  map = L.map(el.mapFull, {
    center: [35.5, 105.0],
    zoom: 5,
    minZoom: 3,
    maxZoom: 20,
    preferCanvas: true,
    zoomControl: true,
    layers: [
      imageryLayer,
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 20,
        maxNativeZoom: 18,
        attribution: '',
      }),
    ],
  });
  let posterCleared = false;
  const clearPoster = () => {
    if (posterCleared) return;
    posterCleared = true;
    el.root?.classList.add('is-map-ready');
  };
  imageryLayer.once('load', clearPoster);
  window.setTimeout(clearPoster, 4500);
  map.fitBounds([[18.0, 73.5], [54.0, 135.5]], { padding: [12, 12] });
  // 缩放控件移出左上角 Logo/缩放默认位置，保证 44px 热区可点且不与主题条重叠
  map.zoomControl?.setPosition?.('bottomright');

  markerCluster = (L as any).markerClusterGroup({
    maxClusterRadius: 50,
    spiderfyOnMaxZoom: true,
    showCoverageOnHover: false,
    zoomToBoundsOnClick: true,
    chunkedLoading: true,
    chunkInterval: 120,
    chunkDelay: 40,
    removeOutsideVisibleBounds: true,
    iconCreateFunction: (cluster: any) => {
      const count = cluster.getChildCount();
      let size = 'small';
      if (count >= 100) size = 'large';
      else if (count >= 20) size = 'medium';
      return L.divIcon({
        html: `<div class="map__cluster map__cluster--${size}"><span>${count}</span></div>`,
        className: 'map__cluster-container',
        iconSize: L.point(44, 44),
      });
    },
  });
  map.addLayer(markerCluster);
}

function ensureCoordIndex(kind: 'sites' | 'other'): Promise<Map<string, GeoPoint> | null> {
  if (kind === 'sites') {
    if (!geoIndexPromise) {
      geoIndexPromise = decryptCoordinates(encUrlGlobal)
        .then((points) => buildGeoIndex(points))
        .catch((err) => { console.error('sites 坐标解密失败:', err); return null; });
    }
    return geoIndexPromise;
  }
  if (!siteCoordPromise) {
    siteCoordPromise = decryptCoordinates(siteCoordUrlGlobal)
      .then((points) => buildGeoIndex(points))
      .catch((err) => { console.warn('三站坐标解密失败:', err); return null; });
  }
  return siteCoordPromise;
}

/** 判断点位是否通过当前筛选（主题 + 类别 + 年代） */
function passesFilters(theme: string, categoryKey: string, eraId: string | null): boolean {
  const themeOk = activeTheme === 'all' || theme === activeTheme;
  const catOk = activeCategoryFilter === 'all' || categoryKey === activeCategoryFilter;
  const eraOk = activeEraFilter === 'all' || (eraId !== null && eraId === activeEraFilter);
  return themeOk && catOk && eraOk;
}

/** 按需加载某主题的点位（每个主题只构建一次 marker） */
function loadThemePoints(theme: string): Promise<void> {
  if (loadedThemes.has(theme)) return Promise.resolve();
  const pending = loadingThemes.get(theme);
  if (pending) return pending;

  const task = (async () => {
    if (!markerCluster) return;
    const items = themeItems[theme] || [];
    if (!items.length) { loadedThemes.add(theme); return; }
    const coordIndex = await ensureCoordIndex(theme === 'sites' ? 'sites' : 'other');
    if (!coordIndex) { loadedThemes.add(theme); return; }

    // 分批创建 marker 并让出主线程（每批 250 个），避免一次性构建 5,469 个点位阻塞数秒（移动端 TBT 关键项）。
    const MARKER_BATCH = 250;
    for (let start = 0; start < items.length; start += MARKER_BATCH) {
      const slice = items.slice(start, start + MARKER_BATCH);
      const batch: any[] = [];
      for (const item of slice) {
        const point = coordIndex.get(item.id);
        if (!point || !isFinite(point.lat) || !isFinite(point.lng)) continue;
        const entry = createMarkerEntry(item, point, theme);
        mapMarkers.push(entry);
        if (passesFilters(entry.theme, entry.categoryKey, entry.eraId)) batch.push(entry.marker);
      }
      if (batch.length) markerCluster.addLayers(batch);
      if (start + MARKER_BATCH < items.length) {
        await new Promise<void>((resolve) => setTimeout(resolve, 0));
      }
    }
    loadedThemes.add(theme);
  })().finally(() => loadingThemes.delete(theme));

  loadingThemes.set(theme, task);
  return task;
}

function createMarkerEntry(item: any, point: GeoPoint, theme: string): MapMarkerEntry {
  const themeDef = THEMES.find((t) => t.key === theme) || THEMES[1];
  const displayName = mapLang === 'en' && item.nameEn ? item.nameEn : item.name;

  let icon = themeDef.icon;
  let color = themeDef.color;
  let size = 20;
  if (theme === 'sites') {
    const cat = getBuildingCategory(item);
    icon = cat.icon;
    color = cat.markerColor;
    size = cat.size || 20;
  }

  const markerIcon = L.divIcon({
    html: `<div class="map__marker" style="background:${color};width:${size}px;height:${size}px;" title="${escapeAttr(displayName)}"><span>${icon}</span></div>`,
    className: 'map__marker-container',
    iconSize: [size + 4, size + 4],
    iconAnchor: [(size + 4) / 2, (size + 4) / 2],
  });

  const marker = L.marker([point.lat, point.lng], { icon: markerIcon });
  marker.bindTooltip(displayName, { direction: 'top', offset: L.point(0, -size / 2 - 4), className: 'route-map__tooltip' });

  const detailUrl = getDetailUrl(item, theme, mapLang);
  const detailLabel = mapLang === 'en' ? 'View details →' : '查看详情 →';
  const eraText = item.era || item.category || '';
  const extra = theme === 'relics' && item.collectionType === 'overseas'
    ? `<div class="map__popup-overseas">${mapLang === 'en' ? 'Overseas collection' : '海外馆藏'}${item.museum ? ` · ${item.museum}` : ''}</div>`
    : '';
  const popupHtml = `<div class="map__popup"><div class="map__popup-header" style="border-left:3px solid ${color};padding-left:8px;"><strong>${icon} ${escapeHtml(displayName)}</strong></div><div class="map__popup-body"><div class="map__popup-info"><span class="map__popup-era">${escapeHtml(eraText)}</span>${extra}</div>${detailUrl ? `<a href="${detailUrl}" class="map__popup-link">${detailLabel}</a>` : ''}</div></div>`;

  const eraId = theme === 'sites' ? getEarliestDynasty(item.era) : null;
  const categoryKey = theme === 'sites' ? getBuildingCategory(item).key : theme;

  const entry: MapMarkerEntry = { marker, theme, categoryKey, eraId, point, item, color, icon, popupHtml, detailUrl };

  marker.on('click', () => openDetail(entry));
  return entry;
}

function escapeHtml(s: string): string {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function escapeAttr(s: string): string {
  return escapeHtml(s).replace(/'/g, '&#39;');
}

function openDetail(entry: MapMarkerEntry) {
  if (isSmallScreen()) {
    openSheet(entry);
    return;
  }
  if (!entry.marker.getPopup()) {
    entry.marker.bindPopup(entry.popupHtml, { maxWidth: 280, className: 'map__popup-container' });
  }
  entry.marker.openPopup();
}

function openSheet(entry: MapMarkerEntry) {
  if (!el.sheet || !el.sheetBackdrop) return;
  const themeDef = THEMES.find((t) => t.key === entry.theme) || THEMES[0];
  const name = mapLang === 'en' && entry.item.nameEn ? entry.item.nameEn : entry.item.name;
  if (el.sheetBadge) el.sheetBadge.innerHTML = `${iconSvg(themeDef.icon)} ${escapeHtml(themeDef.label[mapLang === 'en' ? 1 : 0])}`;
  if (el.sheetTitle) el.sheetTitle.textContent = name;
  if (el.sheetMeta) {
    const bits: string[] = [];
    const era = entry.item.era || entry.item.category;
    if (era) bits.push(era);
    if (entry.theme === 'sites' && entry.item.provinceName) bits.push(entry.item.provinceName);
    if (entry.theme === 'relics') {
      if (entry.item.museum) bits.push(entry.item.museum);
      if (entry.item.collectionType === 'overseas') bits.push(mapLang === 'en' ? 'Overseas collection' : '海外馆藏');
    }
    if (entry.theme === 'nature' && entry.item.provinceName) bits.push(entry.item.provinceName);
    if (entry.theme === 'craft' && entry.item.provinceName) bits.push(entry.item.provinceName);
    el.sheetMeta.textContent = bits.join(' · ');
  }
  if (el.sheetLink) {
    el.sheetLink.hidden = !entry.detailUrl;
    (el.sheetLink as HTMLAnchorElement).href = entry.detailUrl || '#';
    el.sheetLink.textContent = mapLang === 'en' ? 'View details →' : '查看详情 →';
  }
  el.sheet.hidden = false;
  el.sheetBackdrop.hidden = false;
  requestAnimationFrame(() => {
    el.sheet!.classList.add('is-open');
    el.sheetBackdrop!.style.opacity = '1';
  });
  document.body.style.overflow = 'hidden';
  el.sheetClose?.focus();
}

function getDetailUrl(item: any, theme: string, lang: 'zh' | 'en'): string {
  const prefix = lang === 'en' ? '/en' : '';
  if (theme === 'sites') return `${prefix}/building/${item.province}/${item.id}/`;
  if (theme === 'relics') return `${prefix}/relics/${item.id}/`;
  if (theme === 'nature') return `${prefix}/nature/${item.id}/`;
  if (theme === 'craft') return `${prefix}/craft/${item.id}/`;
  return '';
}

function refreshMarkers() {
  if (!markerCluster) return;
  markerCluster.clearLayers();
  const toAdd: any[] = [];
  for (const entry of mapMarkers) {
    if (passesFilters(entry.theme, entry.categoryKey, entry.eraId)) toAdd.push(entry.marker);
  }
  // 分批加入，避免手机单帧建上千个 DOM 节点
  if (toAdd.length) markerCluster.addLayers(toAdd);
  updateStatsVisible(toAdd.length);
}

async function setActiveTheme(theme: string, opts: { updateUrl?: boolean } = {}) {
  if (!THEMES.some((t) => t.key === theme)) theme = 'sites';
  activeTheme = theme;
  activeCategoryFilter = 'all';
  activeEraFilter = 'all';
  if (el.legend) {
    el.legend.querySelectorAll('.map__legend-item').forEach((n) => { n.classList.remove('active'); n.setAttribute('aria-pressed', 'false'); });
    const allLegend = el.legend.querySelector('.map__legend-item[data-cat="all"]');
    if (allLegend) { allLegend.classList.add('active'); allLegend.setAttribute('aria-pressed', 'true'); }
  }
  if (el.timeline) {
    el.timeline.querySelectorAll('.era-timeline-block, .era-timeline-all').forEach((n) => { n.classList.remove('active'); n.setAttribute('aria-pressed', 'false'); });
    const allEra = el.timeline.querySelector('.era-timeline-all');
    if (allEra) { allEra.classList.add('active'); allEra.setAttribute('aria-pressed', 'true'); }
  }

  showBusy(true);
  try {
    if (theme === 'all') {
      await loadThemePoints('sites');
      for (const key of ['relics', 'nature', 'craft']) await loadThemePoints(key);
    } else {
      await loadThemePoints(theme);
    }
  } finally {
    showBusy(false);
  }

  refreshMarkers();
  renderTimeline();
  updateMapLabel();
  if (opts.updateUrl !== false) syncUrl(theme);
}

function showBusy(busy: boolean) {
  if (!el.progressFill) return;
  el.progressFill.style.opacity = busy ? '1' : '0';
  el.progressFill.style.width = busy ? '55%' : '100%';
  if (!busy) setTimeout(() => { if (el.progressFill) el.progressFill.style.width = '0'; }, 350);
}

function setCategoryFilter(categoryKey: string) {
  activeCategoryFilter = categoryKey;
  refreshMarkers();
  updateMapLabel();
}

function setEraFilter(eraId: string) {
  activeEraFilter = eraId;
  refreshMarkers();
  if (el.timeline) {
    el.timeline.querySelectorAll('.era-timeline-block, .era-timeline-all').forEach((n) => {
      n.classList.remove('active');
      n.setAttribute('aria-pressed', 'false');
    });
    const target = el.timeline.querySelector(eraId === 'all' ? '.era-timeline-all' : `[data-era="${eraId}"]`);
    if (target) {
      target.classList.add('active');
      target.setAttribute('aria-pressed', 'true');
    }
  }
  updateMapLabel();
}

function syncUrl(theme: string) {
  try {
    const url = new URL(location.href);
    if (theme === 'sites') url.searchParams.delete('theme');
    else url.searchParams.set('theme', theme);
    url.searchParams.delete('id');
    history.replaceState(null, '', url.toString());
  } catch {}
}

/** 深链：?id=xxx 定位到点位并打开详情 */
function focusById(id: string) {
  if (!map || !id) return;
  const matches = mapMarkers.filter((e) => String(e.item.id) === id && (activeTheme === 'all' || e.theme === activeTheme));
  const target = matches[0] || mapMarkers.find((e) => String(e.item.id) === id);
  if (!target) return;
  map.setView([target.point.lat, target.point.lng], 12, { animate: false });
  setTimeout(() => openDetail(target), 250);
}

function updateMapLabel() {
  if (!el.statLabel) return;
  const themeDef = THEMES.find((t) => t.key === activeTheme) || THEMES[0];
  const themeName = themeDef.label[mapLang === 'en' ? 1 : 0];
  const cat = activeCategoryFilter !== 'all' ? buildingCategories[activeCategoryFilter] : null;
  const catName = cat
    ? getCategoryLabel(cat, mapLang)
    : (activeCategoryFilter !== 'all' ? activeCategoryFilter : (mapLang === 'en' ? 'All categories' : '全部分类'));
  el.statLabel.textContent = activeTheme === 'sites' ? `${themeName} · ${catName}` : themeName;
}

function updateStatsVisible(visible: number) {
  if (el.statTotal) el.statTotal.textContent = String(visible);
}

function renderTimeline() {
  if (!el.eraTrack) return;
  const dynastyCounts: Record<string, number> = {};
  for (const { eraId } of mapMarkers) {
    if (eraId) dynastyCounts[eraId] = (dynastyCounts[eraId] || 0) + 1;
  }
  el.eraTrack.innerHTML = visibleEras
    .map((e: any) => {
      const count = dynastyCounts[e.id] || 0;
      const color = eraColors[e.id] || '#888';
      const emptyClass = count === 0 ? ' empty' : '';
      return `<button type="button" class="era-timeline-block${emptyClass}" data-era="${e.id}" aria-pressed="false" ${count === 0 ? 'disabled' : ''} style="--era-color:${color};">
        <span class="era-timeline-name">${getEraName(e, mapLang)}</span>
        <span class="era-timeline-count">${count}</span>
      </button>`;
    })
    .join('');
}