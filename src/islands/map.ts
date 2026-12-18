// ============================================================
// 地图岛屿（原生 TS，无框架）
// 效果 1:1 对齐旧站 map.js + 新增多主题图层切换（sites/relics/nature/craft）
// 数据来源：加密坐标文件（运行时解密）+ 内容数据（多主题）
// ============================================================
import L from 'leaflet';
import 'leaflet.markercluster';
import { decryptCoordinates, buildGeoIndex, type GeoPoint } from '../utils/geo-decrypt';
import { buildingCategories, getBuildingCategory, getEarliestDynasty, eras as allEras, eraColors, getEraName, getEraById, getCategoryLabel } from '../utils/config';

declare const L: any;

// 主题定义（图层切换用）
interface ThemeDef {
  key: string; // sites/relics/nature/craft/all
  label: [string, string]; // [中文, 英文]
  icon: string;
  color: string;
}

const THEMES: ThemeDef[] = [
  { key: 'all', label: ['全部', 'All'], icon: '🌏', color: '#666' },
  { key: 'sites', label: ['建筑', 'Sites'], icon: '🏛️', color: '#B22222' },
  { key: 'relics', label: ['文物', 'Relics'], icon: '🏺', color: '#8B4513' },
  { key: 'nature', label: ['自然', 'Nature'], icon: '🌿', color: '#2E7D32' },
  { key: 'craft', label: ['技艺', 'Craft'], icon: '🎭', color: '#6A1B9A' },
];

interface MapMarkerEntry {
  marker: any;
  theme: string; // 所属主题
  categoryKey: string;
  eraId: string | null;
  point: GeoPoint;
  item: any;
}

let map: any = null;
let markerCluster: any = null;
let mapMarkers: MapMarkerEntry[] = [];
let activeEraFilter = 'all';
let activeCategoryFilter = 'all';
let activeTheme = 'all'; // 当前主题图层
let mapLang: 'zh' | 'en' = 'zh'; // 当前岛屿语言（用于图例、统计标签、弹窗）
let geoIndex: Map<string, GeoPoint> | null = null;
let siteCoordIndex: Map<string, GeoPoint> | null = null; // 三站坐标索引

const el: Record<string, HTMLElement | null> = {};
const visibleEras = allEras.filter((e: any) => e.timeline !== false);

/** 初始化地图岛屿 */
export async function initMapIsland(container: HTMLElement, options: {
  encUrl?: string;
  siteCoordUrl?: string; // 三站坐标加密文件
  buildings?: any[]; // sites 建筑数据
  relics?: any[]; // relics 文物数据
  nature?: any[]; // nature 自然数据
  craft?: any[]; // craft 非遗数据
  lang?: 'zh' | 'en';
  compact?: boolean; // 紧凑模式（首页嵌入用，隐藏部分 UI）
} = {}) {
  const {
    encUrl = '/data/coordinates.enc.json',
    siteCoordUrl = '/data/site-coordinates.enc.json',
    buildings = [], relics = [], nature = [], craft = [],
    lang = 'zh', compact = false,
  } = options;

  mapLang = lang;
  container.innerHTML = renderMapShell(lang, compact);
  cacheDOM(container);
  bindEvents(container);
  initMap();

  // 解密坐标（sites 用 coordinates.enc.json，三站用 site-coordinates.enc.json）
  try {
    const points = await decryptCoordinates(encUrl);
    geoIndex = buildGeoIndex(points);
  } catch (err) {
    console.error('sites 坐标解密失败:', err);
  }
  try {
    const sitePoints = await decryptCoordinates(siteCoordUrl);
    siteCoordIndex = buildGeoIndex(sitePoints);
  } catch (err) {
    console.warn('三站坐标解密失败（可能文件不存在）:', err);
  }

  // 加载各主题点位
  loadThemePoints('sites', buildings, geoIndex, lang);
  loadThemePoints('relics', relics, siteCoordIndex, lang);
  loadThemePoints('nature', nature, siteCoordIndex, lang);
  loadThemePoints('craft', craft, siteCoordIndex, lang);

  renderTimeline();
  updateStats();
}

function renderMapShell(lang: 'zh' | 'en', compact: boolean): string {
  const t = (zh: string, en: string) => (lang === 'zh' ? zh : en);

  // 主题图层切换按钮
  const themeButtons = THEMES.map((th) => {
    const active = th.key === 'all' ? ' active' : '';
    return `<button type="button" class="map__theme-btn${active}" data-theme="${th.key}" aria-pressed="${th.key === 'all'}" style="--theme-color:${th.color};">
      <span class="map__theme-icon" aria-hidden="true">${th.icon}</span>
      <span class="map__theme-label">${th.label[lang === 'zh' ? 0 : 1]}</span>
    </button>`;
  }).join('');

  // 类别图例（仅 sites 建筑有细分类别）
  const legendItems = Object.entries(buildingCategories)
    .map(([key, cat]: [string, any]) => {
      const label = getCategoryLabel(cat, lang);
      return `<button type="button" class="map__legend-item" data-cat="${key}" aria-pressed="false">
        <span class="map__legend-dot" aria-hidden="true" style="background:${cat.markerColor};"></span>
        <span class="map__legend-label">${cat.icon} ${label}</span>
      </button>`;
    })
    .join('');

  return `
    <div class="map-page${compact ? ' map-page--compact' : ''}">
      <div class="map__themes" id="mapThemes">
        ${themeButtons}
      </div>
      ${compact ? '' : `
      <div class="map__timeline" id="mapTimeline">
        <div class="era-timeline-all active" data-era="all">${t('全部年代', 'All Eras')}</div>
        <div class="era-timeline-track" id="eraTimelineTrack"></div>
      </div>
      <div class="map__legend" id="mapLegend" role="group" aria-label="${t('类别图例', 'Category legend')}">
        <button type="button" class="map__legend-item active" data-cat="all" aria-pressed="true">
          <span class="map__legend-dot" aria-hidden="true" style="background:#666;"></span>
          <span class="map__legend-label">${t('全部分类', 'All Categories')}</span>
        </button>
        ${legendItems}
      </div>`}
      <div class="map__stats-bar" aria-live="polite">
        <div class="map__stats-inner">
          <div class="map__stat-item">
            <span class="map__stat-label" id="mapStatLabel">${t('全部主题', 'All Themes')}</span>
            <span class="map__stat-num" id="mapStatTotal">0</span>
          </div>
        </div>
      </div>
      <div class="map__full-wrapper">
        <div id="mapFull" class="map__full" role="application" tabindex="0" aria-label="${t('国宝分布互动地图，使用方向键平移，加减键缩放', 'Interactive treasure map. Use arrow keys to pan and plus or minus keys to zoom.')}"></div>
        <div class="map__progress-bar" id="mapProgressBar"><div class="map__progress-fill" id="mapProgressFill"></div></div>
      </div>
    </div>`;
}

function cacheDOM(container: HTMLElement) {
  el.themes = container.querySelector('#mapThemes');
  el.timeline = container.querySelector('#mapTimeline');
  el.legend = container.querySelector('#mapLegend');
  el.mapFull = container.querySelector('#mapFull');
  el.statTotal = container.querySelector('#mapStatTotal');
  el.statLabel = container.querySelector('#mapStatLabel');
  el.eraTrack = container.querySelector('#eraTimelineTrack');
  el.progressFill = container.querySelector('#mapProgressFill');
}

function bindEvents(container: HTMLElement) {
  // 主题图层切换
  el.themes?.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const btn = target.closest('.map__theme-btn') as HTMLElement | null;
    if (!btn) return;
    el.themes!.querySelectorAll('.map__theme-btn').forEach((n) => { n.classList.remove('active'); n.setAttribute('aria-pressed', 'false'); });
    btn.classList.add('active');
    btn.setAttribute('aria-pressed', 'true');
    setActiveTheme(btn.dataset.theme || 'all');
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
}

function initMap() {
  if (!el.mapFull) return;
  map = L.map(el.mapFull, {
    center: [35.5, 105.0],
    zoom: 5,
    minZoom: 3,
    maxZoom: 20,
    layers: [
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 20,
        maxNativeZoom: 19,
        attribution: 'Imagery © Esri — Source: Esri, Maxar, Earthstar Geographics',
      }),
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 20,
        maxNativeZoom: 18,
        attribution: '',
      }),
    ],
  });
  // 初始视野覆盖整个中国范围，确保首页顶部一眼看全国
  map.fitBounds([[18.0, 73.5], [54.0, 135.5]], { padding: [12, 12] });

  markerCluster = (L as any).markerClusterGroup({
    maxClusterRadius: 50,
    spiderfyOnMaxZoom: true,
    showCoverageOnHover: false,
    zoomToBoundsOnClick: true,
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

/** 判断点位是否通过当前筛选（主题 + 类别 + 年代） */
function passesFilters(theme: string, categoryKey: string, eraId: string | null): boolean {
  const themeOk = activeTheme === 'all' || theme === activeTheme;
  const catOk = activeCategoryFilter === 'all' || categoryKey === activeCategoryFilter;
  const eraOk = activeEraFilter === 'all' || (eraId && eraId === activeEraFilter);
  return themeOk && catOk && eraOk;
}

/** 加载某主题的点位 */
function loadThemePoints(theme: string, items: any[], coordIndex: Map<string, GeoPoint> | null, lang: 'zh' | 'en') {
  if (!markerCluster || !coordIndex) return;

  for (const item of items) {
    const point = coordIndex.get(item.id);
    if (!point || !isFinite(point.lat) || !isFinite(point.lng)) continue;

    const marker = createMarker(item, point, theme, lang);
    const eraId = theme === 'sites' ? getEarliestDynasty(item.era) : null;
    const categoryKey = theme === 'sites' ? (marker._categoryKey || 'other') : theme;

    mapMarkers.push({ marker, theme, categoryKey, eraId, point, item });

    if (passesFilters(theme, categoryKey, eraId)) {
      markerCluster.addLayer(marker);
    }
  }
}

function createMarker(item: any, point: GeoPoint, theme: string, lang: 'zh' | 'en') {
  const themeDef = THEMES.find((t) => t.key === theme) || THEMES[0];
  const displayName = lang === 'en' && item.nameEn ? item.nameEn : item.name;

  // sites 用建筑类别图标/颜色，其他主题用主题色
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
    html: `<div class="map__marker" style="background:${color};width:${size}px;height:${size}px;" title="${displayName}"><span>${icon}</span></div>`,
    className: 'map__marker-container',
    iconSize: [size + 4, size + 4],
    iconAnchor: [(size + 4) / 2, (size + 4) / 2],
  });

  const marker = L.marker([point.lat, point.lng], { icon: markerIcon });
  marker.bindTooltip(displayName, { direction: 'top', offset: L.point(0, -size / 2 - 4), className: 'route-map__tooltip' });

  const detailUrl = getDetailUrl(item, theme, lang);
  const detailLabel = mapLang === 'en' ? 'View details →' : '查看详情 →';
  const eraText = item.era || item.category || '';
  const extra = theme === 'relics' && item.collectionType === 'overseas'
    ? `<div class="map__popup-overseas">${mapLang === 'en' ? 'Overseas collection' : '海外馆藏'}${item.museum ? ` · ${item.museum}` : ''}</div>`
    : '';
  marker.bindPopup(
    `<div class="map__popup"><div class="map__popup-header" style="border-left:3px solid ${color};padding-left:8px;"><strong>${icon} ${displayName}</strong></div><div class="map__popup-body"><div class="map__popup-info"><span class="map__popup-era">${eraText}</span>${extra}</div>${detailUrl ? `<a href="${detailUrl}" target="_blank" class="map__popup-link">${detailLabel}</a>` : ''}</div></div>`,
    { maxWidth: 280, className: 'map__popup-container' }
  );

  marker._categoryKey = theme === 'sites' ? getBuildingCategory(item).key : theme;
  marker._theme = theme;
  return marker;
}

function getDetailUrl(item: any, theme: string, lang: 'zh' | 'en'): string {
  const prefix = lang === 'en' ? '/en' : '';
  if (theme === 'sites') return `${prefix}/building/${item.province}/${item.id}`;
  if (theme === 'relics') return `${prefix}/relics/${item.id}`;
  if (theme === 'nature') return `${prefix}/nature/${item.id}`;
  if (theme === 'craft') return `${prefix}/craft/${item.id}`;
  return '';
}

function refreshMarkers() {
  if (!markerCluster) return;
  markerCluster.clearLayers();
  let visible = 0;
  for (const { marker, theme, categoryKey, eraId } of mapMarkers) {
    if (passesFilters(theme, categoryKey, eraId)) {
      markerCluster.addLayer(marker);
      visible++;
    }
  }
  updateStatsVisible(visible);
}

function setActiveTheme(theme: string) {
  activeTheme = theme;
  // 切换主题时重置类别/年代筛选为 all（避免跨主题误过滤）
  if (theme !== 'all') {
    activeCategoryFilter = 'all';
    if (el.legend) el.legend.querySelectorAll('.map__legend-item').forEach((n) => n.classList.remove('active'));
    const allLegend = el.legend?.querySelector('.map__legend-item[data-cat="all"]');
    if (allLegend) allLegend.classList.add('active');
  }
  refreshMarkers();
  updateMapLabel();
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
    el.timeline.querySelectorAll('.era-timeline-block, .era-timeline-all').forEach((n) => n.classList.remove('active'));
    const target = el.timeline.querySelector(eraId === 'all' ? '.era-timeline-all' : `[data-era="${eraId}"]`);
    if (target) target.classList.add('active');
  }
  updateMapLabel();
}

function updateMapLabel() {
  if (!el.statLabel) return;
  const themeDef = THEMES.find((t) => t.key === activeTheme) || THEMES[0];
  const themeName = themeDef.label[mapLang === 'en' ? 1 : 0];
  const cat = activeCategoryFilter !== 'all' ? buildingCategories[activeCategoryFilter] : null;
  const catName = cat
    ? getCategoryLabel(cat, mapLang)
    : (activeCategoryFilter !== 'all' ? activeCategoryFilter : (mapLang === 'en' ? 'All categories' : '全部分类'));
  el.statLabel.textContent = `${themeName} · ${catName}`;
}

function updateStats() {
  let visible = 0;
  for (const { theme, categoryKey, eraId } of mapMarkers) {
    if (passesFilters(theme, categoryKey, eraId)) visible++;
  }
  updateStatsVisible(visible);
}

function updateStatsVisible(visible: number) {
  if (el.statTotal) el.statTotal.textContent = String(visible);
  if (el.progressFill) {
    el.progressFill.style.width = '100%';
    el.progressFill.style.opacity = '0';
  }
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
      return `<div class="era-timeline-block${emptyClass}" data-era="${e.id}" style="--era-color:${color};">
        <span class="era-timeline-name">${getEraName(e, mapLang)}</span>
        <span class="era-timeline-count">${count}</span>
      </div>`;
    })
    .join('');
}