// ============================================================
// 首页交互式卫星地球（MapLibre GL JS · Globe projection + Esri World Imagery）
// - 单张 WebGL 画布，从全球视角连续缩放到 20 级街区卫星影像，无视图切换/跳变
// - 四主题 + 年代两层筛选，点位来自加密坐标文件（运行时解密）
// - 支持拖拽旋转、滚轮/双指连续缩放、悬停提示、点击详情卡与自动缓慢旋转
// ============================================================
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { decryptCoordinates, buildGeoIndex } from '../utils/geo-decrypt';
import { eras, getEarliestDynasty } from '../utils/config';

type ThemeKey = 'sites' | 'relics' | 'nature' | 'craft';
type Lang = 'zh' | 'en';

interface GlobeItem {
  id: string;
  name: string;
  nameEn?: string;
  era?: string;
  category?: string;
  province?: string;
  provinceName?: string;
  museum?: string;
  museumId?: string;
  collectionType?: string;
  city?: string;
  cityEn?: string;
  country?: string;
  countryEn?: string;
  distribution?: string;
  origin?: string;
  href: string;
}

export interface GlobeData {
  sites: GlobeItem[];
  relics: GlobeItem[];
  nature: GlobeItem[];
  craft: GlobeItem[];
}

interface ThemeMeta {
  key: ThemeKey;
  labelZh: string;
  labelEn: string;
  color: string;
  size: number;
  opacity: number;
}

interface PointEntry {
  item: GlobeItem;
  lng: number;
  lat: number;
  eraIdx: number;
}

interface ThemeState {
  sourceId: string;
  haloId: string;
  dotId: string;
  entries: PointEntry[];
  counts: Map<string, number>;
  total: number;
}

const THEMES: Record<ThemeKey, ThemeMeta> = {
  sites: { key: 'sites', labelZh: '国宝建筑', labelEn: 'Heritage Sites', color: '#ff7a59', size: 0.0115, opacity: 0.95 },
  relics: { key: 'relics', labelZh: '国宝文物', labelEn: 'Artifacts', color: '#f2c66d', size: 0.018, opacity: 0.95 },
  nature: { key: 'nature', labelZh: '国宝自然', labelEn: 'Nature', color: '#5ee28f', size: 0.022, opacity: 0.95 },
  craft: { key: 'craft', labelZh: '国宝技艺', labelEn: 'Craft', color: '#b69cff', size: 0.019, opacity: 0.95 },
};

const THEME_KEYS: ThemeKey[] = ['sites', 'relics', 'nature', 'craft'];
const VISIBLE_ERAS = eras.filter((e: any) => e.timeline !== false);
const ERA_INDEX = new Map<string, number>(VISIBLE_ERAS.map((e: any, i: number) => [e.id, i]));
const ERA_NAME = new Map<string, { zh: string; en: string }>(VISIBLE_ERAS.map((e: any) => [e.id, { zh: e.name, en: e.nameEn || e.name }]));
const INITIAL_LON = 104;
const INITIAL_LAT = 35;
const ESRI_TILES = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const ESRI_ATTRIBUTION = 'Imagery © Esri — World Imagery · Source: Esri, Maxar, Earthstar Geographics';
// 同一地点（约 5 km 内）合并展示；与旧版球面弦长阈值 0.0008 rad 对齐
const SAME_PLACE_DEG = (0.0008 * 180) / Math.PI;

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}

function escapeHtml(s: string): string {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function wrapLon(lon: number): number {
  let v = lon;
  while (v > 180) v -= 360;
  while (v < -180) v += 360;
  return v;
}

export async function initGlobe(root: HTMLElement, data: GlobeData) {
  const lang: Lang = root.dataset.lang === 'en' ? 'en' : 'zh';
  const stage = root.querySelector<HTMLElement>('#globeStage');
  const loadingEl = root.querySelector<HTMLElement>('#globeLoading');
  const fallbackEl = root.querySelector<HTMLElement>('#globeFallback');
  const tooltip = root.querySelector<HTMLElement>('#globeTooltip');
  const popover = root.querySelector<HTMLElement>('#globePopover');
  if (!stage) return;

  const showFallback = () => {
    loadingEl?.classList.add('is-hidden');
    root.classList.add('globe-app--fallback');
    if (fallbackEl) fallbackEl.hidden = false;
  };

  // ---------- UI 状态 ----------
  let activeTheme: ThemeKey = 'sites';
  let activeEra = 'all';
  let pausedByPopover = false;

  const themeButtons = Array.from(root.querySelectorAll<HTMLButtonElement>('.globe-theme'));
  const eraRail = root.querySelector<HTMLElement>('#globeEraRail');
  const eraSelected = root.querySelector<HTMLElement>('#globeEraSelected');
  const eraHint = root.querySelector<HTMLElement>('#globeEraHint');
  const eraReset = root.querySelector<HTMLButtonElement>('#globeEraReset');
  const eraPrev = root.querySelector<HTMLButtonElement>('#globeEraPrev');
  const eraNext = root.querySelector<HTMLButtonElement>('#globeEraNext');
  const popoverClose = root.querySelector<HTMLButtonElement>('#globePopoverClose');

  const states: Partial<Record<ThemeKey, ThemeState>> = {};

  const unitText = () => (lang === 'zh' ? '处' : 'items');
  const themeLabel = (key: ThemeKey) => (lang === 'zh' ? THEMES[key].labelZh : THEMES[key].labelEn);
  const eraLabel = (id: string) => {
    if (id === 'all') return lang === 'zh' ? '全部年代' : 'All eras';
    if (ERA_NAME.has(id)) return ERA_NAME.get(id)![lang];
    const found = VISIBLE_ERAS.find((e: any) => e.id === id);
    return found ? (lang === 'zh' ? found.name : found.nameEn) : id;
  };

  // ---------- 读取坐标并生成四主题点位 ----------
  let geoIndex = new Map<string, { id: string; lng: number; lat: number }>();
  let siteIndex = new Map<string, { id: string; lng: number; lat: number }>();
  try {
    const [a, b] = await Promise.all([
      decryptCoordinates('/data/coordinates.enc.json').catch((e) => { console.warn('建筑坐标解密失败', e); return []; }),
      decryptCoordinates('/data/site-coordinates.enc.json').catch((e) => { console.warn('三站坐标解密失败', e); return []; }),
    ]);
    geoIndex = buildGeoIndex(a);
    siteIndex = buildGeoIndex(b);
  } catch (err) {
    console.warn('坐标数据加载失败', err);
  }

  const featureSources: Record<string, any> = {};
  let totalPointsPlaced = 0;

  for (const key of THEME_KEYS) {
    const items = data[key] || [];
    const meta = THEMES[key];
    const entries: PointEntry[] = [];
    const features: any[] = [];
    const counts = new Map<string, number>();

    for (const item of items) {
      const coord = key === 'sites' ? geoIndex.get(item.id) : siteIndex.get(item.id);
      if (!coord || !isFinite(coord.lat) || !isFinite(coord.lng)) continue;
      let eraIdx = -1;
      let eraId: string | null = null;
      if (key === 'sites' || key === 'relics') {
        eraId = getEarliestDynasty(item.era);
        if (eraId && ERA_INDEX.has(eraId)) {
          eraIdx = ERA_INDEX.get(eraId)!;
          counts.set(eraId, (counts.get(eraId) || 0) + 1);
        }
      }
      const entry: PointEntry = { item, lng: coord.lng, lat: coord.lat, eraIdx };
      const idx = entries.length;
      entries.push(entry);
      features.push({
        type: 'Feature',
        properties: { idx, eraIdx },
        geometry: { type: 'Point', coordinates: [coord.lng, coord.lat] },
      });
    }

    const sourceId = `globe-${key}`;
    featureSources[sourceId] = {
      type: 'geojson',
      data: { type: 'FeatureCollection', features },
      tolerance: 0,
    };
    states[key] = {
      sourceId,
      haloId: `globe-${key}-halo`,
      dotId: `globe-${key}-dot`,
      entries,
      counts,
      total: entries.length,
    };
    totalPointsPlaced += entries.length;
  }
  if (totalPointsPlaced === 0) {
    // 坐标尚未解密成功时仍展示地球，但给出提示而不是空白
    console.warn('首页地球未找到可展示点位');
  }

  // ---------- 初始化 MapLibre 地球 ----------
  const mapContainer = document.createElement('div');
  mapContainer.className = 'globe-map';
  stage.appendChild(mapContainer);

  const mapStyle: any = {
    version: 8,
    projection: { type: 'globe' },
    sources: {
      'esri-imagery': {
        type: 'raster',
        tiles: [ESRI_TILES],
        tileSize: 256,
        minzoom: 0,
        maxzoom: 19,
        attribution: ESRI_ATTRIBUTION,
      },
      ...featureSources,
    },
    layers: [
      {
        id: 'globe-background',
        type: 'background',
        paint: { 'background-color': '#03060d' },
      },
      {
        id: 'esri-imagery',
        type: 'raster',
        source: 'esri-imagery',
        paint: {
          'raster-fade-duration': 140,
          'raster-resampling': 'linear',
          'raster-opacity': 1,
        },
      },
      ...THEME_KEYS.flatMap((key) => {
        const meta = THEMES[key];
        const st = states[key]!;
        const base = 2.5 + meta.size * 62;
        return [
          {
            id: st.haloId,
            type: 'circle',
            source: st.sourceId,
            layout: { visibility: key === activeTheme ? 'visible' : 'none' },
            paint: {
              'circle-color': meta.color,
              'circle-radius': ['interpolate', ['linear'], ['zoom'], 0, base * 2.35, 8, base * 2.0, 18, base * 1.85],
              'circle-blur': 1,
              'circle-opacity': 0.34,
            },
          },
          {
            id: st.dotId,
            type: 'circle',
            source: st.sourceId,
            layout: { visibility: key === activeTheme ? 'visible' : 'none' },
            paint: {
              'circle-color': meta.color,
              'circle-radius': ['interpolate', ['linear'], ['zoom'], 0, base, 8, base * 1.12, 18, base * 1.08],
              'circle-opacity': 0.96,
              'circle-stroke-color': '#fff4df',
              'circle-stroke-width': 0.65,
              'circle-stroke-opacity': 0.55,
            },
          },
        ];
      }),
    ],
    sky: {
      'sky-color': '#03060d',
      'sky-horizon-blend': 0.6,
      'horizon-color': '#5d8fff',
      'horizon-fog-blend': 0.5,
      'fog-color': '#03060d',
      'fog-ground-blend': 0.5,
      'atmosphere-blend': 1,
    },
  };

  let map: any;
  try {
    // MapLibre 6.x 默认按 import.meta.url 推断 worker 路径，Vite 分包后该路径不可用；
    // 显式指向 public/vendor 下随 prebuild 同步的独立 worker 文件。
    if (typeof (maplibregl as any).setWorkerUrl === 'function') {
      (maplibregl as any).setWorkerUrl('/vendor/maplibre-gl-worker.js');
    }
    map = new maplibregl.Map({
      container: mapContainer,
      center: [INITIAL_LON, INITIAL_LAT],
      zoom: 2.2,
      minZoom: 0,
      maxZoom: 20,
      style: mapStyle,
      attributionControl: false,
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      maxPitch: 0,
      fadeDuration: 140,
      // 让 globe 投影的初始惯性/缩放更顺滑
      dragPan: true,
      scrollZoom: true,
      doubleClickZoom: true,
      touchZoomRotate: true,
      keyboard: true,
    });
  } catch (err) {
    console.error('卫星地球初始化失败', err);
    showFallback();
    return;
  }

  if (import.meta.env.DEV) (window as any).__globeMap = map;

  // 默认滚轮速率（1/450）过于迟缓，从全球放大到街区需要数十次滚轮；
  // 调至 1/160，每档滚轮约 0.6–0.75 级，既连续顺滑又容易一路放大到街区级。
  try { map.scrollZoom.setWheelZoomRate(1 / 160); } catch {}

  map.on('error', (e: any) => {
    // 单个瓦片失败不应触发降级；只记录便于排查
    const msg = e?.error?.message || '';
    if (msg && !/Failed to fetch|AJAXError|tile/i.test(msg)) console.warn('地图事件错误', msg);
  });

  const canvas = map.getCanvas();
  canvas.setAttribute('aria-label', lang === 'zh'
    ? '国宝地图卫星地球，可拖动旋转、滚轮连续缩放至街区卫星影像'
    : 'Guobao Map satellite globe. Drag to rotate and scroll to zoom continuously to street-level imagery.');
  canvas.setAttribute('role', 'application');
  canvas.tabIndex = 0;

  // ---------- 视图缩放与自适应 ----------
  let mapLoaded = false;
  let fitZoom = 2.2;
  let globeRadiusZoom1 = 145.42;
  let lastInteraction = performance.now();
  let dragMoved = false;
  const prefersReduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  let autoRotate = !prefersReduced;

  const measureRadiusAtZoom1 = () => {
    const prevCenter = map.getCenter();
    const prevZoom = map.getZoom();
    map.jumpTo({ center: [0, 0], zoom: 1, bearing: 0, pitch: 0 });
    const p0 = map.project([0, 0]);
    const p1 = map.project([90, 0]);
    const r = Math.abs(p1.x - p0.x);
    map.jumpTo({ center: prevCenter, zoom: prevZoom, bearing: 0, pitch: 0 });
    return r > 10 ? r : 145.42;
  };

  const calcFitZoom = () => {
    const w = stage.clientWidth || window.innerWidth;
    const h = stage.clientHeight || window.innerHeight;
    const desiredR = 0.44 * Math.min(w, h);
    return 1 + Math.log2(Math.max(0.5, desiredR / globeRadiusZoom1));
  };

  const minAllowedZoom = () => Math.max(0, fitZoom - 0.9);

  // ---------- 主题 / 年代 UI ----------
  const getActiveState = () => states[activeTheme];

  const browseEl = root.querySelector<HTMLAnchorElement>('#globeBrowse');
  const browseMap: Record<string, string> = (() => {
    try { return JSON.parse(root.dataset.browse || '{}'); } catch { return {}; }
  })();

  const updateThemeButtons = () => {
    themeButtons.forEach((btn) => {
      const isActive = btn.dataset.theme === activeTheme;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
    });
    if (browseEl && browseMap[activeTheme]) browseEl.href = browseMap[activeTheme];
  };

  const updateEraUI = () => {
    const st = getActiveState();
    if (!st) return;
    const eraDisabled = activeTheme === 'nature' || activeTheme === 'craft';
    const total = st.total;
    const activeCount = activeEra === 'all' ? total : (st.counts.get(activeEra) || 0);

    if (eraSelected) {
      eraSelected.textContent = eraDisabled
        ? `${themeLabel(activeTheme)} · ${total.toLocaleString()} ${unitText()}`
        : `${eraLabel(activeEra)} · ${activeCount.toLocaleString()} ${unitText()}`;
    }
    if (eraHint) {
      eraHint.textContent = eraDisabled
        ? (lang === 'zh' ? '该主题按分布地展示，不设年代筛选' : 'Shown by location; no era filter for this theme')
        : (lang === 'zh' ? '拖动旋转 · 滚轮连续缩放至街区 · 点击光点查看详情' : 'Drag to rotate · Scroll to zoom into streets · Click a point');
    }
    if (eraRail) {
      const chips = Array.from(eraRail.querySelectorAll<HTMLButtonElement>('.globe-era__chip'));
      for (const chip of chips) {
        const eraId = chip.dataset.era || 'all';
        chip.classList.toggle('is-active', eraId === activeEra);
        chip.setAttribute('aria-pressed', String(eraId === activeEra));
        chip.disabled = eraDisabled && eraId !== 'all';
        chip.classList.toggle('is-disabled', eraDisabled && eraId !== 'all');
        const countEl = chip.querySelector<HTMLElement>('[data-era-count]');
        if (countEl) {
          const count = eraId === 'all' ? total : (st.counts.get(eraId) || 0);
          countEl.textContent = String(count);
          countEl.hidden = eraDisabled && eraId !== 'all';
        }
      }
    }
    if (eraReset) {
      eraReset.disabled = activeEra === 'all';
      eraReset.style.opacity = activeEra === 'all' ? '0.45' : '1';
    }
  };

  const applyEraFilter = () => {
    const st = getActiveState();
    if (!st) return;
    const eraDisabled = activeTheme === 'nature' || activeTheme === 'craft';
    if (eraDisabled) activeEra = 'all';
    const idx = activeEra === 'all' || eraDisabled ? -1 : (ERA_INDEX.get(activeEra) ?? -1);
    if (mapLoaded) {
      const filter = idx >= 0 ? ['==', ['get', 'eraIdx'], idx] : null;
      try {
        map.setFilter(st.dotId, filter);
        map.setFilter(st.haloId, filter);
      } catch (err) {
        console.warn('更新年代筛选失败', err);
      }
    }
    updateEraUI();
  };

  const applyThemeVisibility = () => {
    if (!mapLoaded) return;
    for (const k of THEME_KEYS) {
      const st = states[k];
      if (!st) continue;
      const vis = k === activeTheme ? 'visible' : 'none';
      try {
        map.setLayoutProperty(st.dotId, 'visibility', vis);
        map.setLayoutProperty(st.haloId, 'visibility', vis);
      } catch {}
    }
  };

  const closePopover = () => {
    pausedByPopover = false;
    if (!popover) return;
    popover.classList.remove('is-open');
    popover.setAttribute('aria-hidden', 'true');
  };

  const setTheme = (key: ThemeKey) => {
    if (!THEMES[key] || key === activeTheme) return;
    activeTheme = key;
    activeEra = 'all';
    applyThemeVisibility();
    closePopover();
    hideTooltip();
    lastInteraction = performance.now();
    updateThemeButtons();
    applyEraFilter();
  };

  themeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.theme as ThemeKey;
      if (key) setTheme(key);
    });
  });

  eraRail?.addEventListener('click', (e) => {
    const chip = (e.target as HTMLElement).closest<HTMLButtonElement>('.globe-era__chip');
    if (!chip || chip.disabled) return;
    const eraId = chip.dataset.era || 'all';
    activeEra = eraId;
    lastInteraction = performance.now();
    applyEraFilter();
    chip.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  });

  eraReset?.addEventListener('click', () => {
    activeEra = 'all';
    lastInteraction = performance.now();
    applyEraFilter();
    const allChip = eraRail?.querySelector<HTMLElement>('.globe-era__chip[data-era="all"]');
    allChip?.scrollIntoView({ inline: 'start', block: 'nearest', behavior: 'smooth' });
  });

  eraPrev?.addEventListener('click', () => eraRail?.scrollBy({ left: -320, behavior: 'smooth' }));
  eraNext?.addEventListener('click', () => eraRail?.scrollBy({ left: 320, behavior: 'smooth' }));
  eraRail?.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      e.preventDefault();
      eraRail.scrollLeft += e.deltaY;
    }
  }, { passive: false });

  // ---------- 悬停 / 弹窗 ----------
  const popoverTitle = popover?.querySelector<HTMLElement>('#globePopoverTitle');
  const popoverSubtitle = popover?.querySelector<HTMLElement>('#globePopoverSubtitle');
  const popoverBadge = popover?.querySelector<HTMLElement>('#globePopoverBadge');
  const popoverMeta = popover?.querySelector<HTMLElement>('#globePopoverMeta');
  const popoverLink = popover?.querySelector<HTMLAnchorElement>('#globePopoverLink');

  const hideTooltip = () => {
    tooltip?.classList.remove('is-visible');
    if (canvas) canvas.style.cursor = '';
  };

  const isSamePlace = (a: PointEntry, b: PointEntry) => {
    const dLat = Math.abs(a.lat - b.lat);
    let dLng = Math.abs(a.lng - b.lng);
    if (dLng > 180) dLng = 360 - dLng;
    const cosLat = Math.cos(((a.lat + b.lat) * 0.5 * Math.PI) / 180);
    return Math.hypot(dLat, dLng * Math.max(0.05, cosLat)) < SAME_PLACE_DEG;
  };

  const openPopover = (entry: PointEntry, themeKey: ThemeKey) => {
    if (!popover) return;
    const st = states[themeKey];
    const eraDisabled = themeKey === 'nature' || themeKey === 'craft';
    const activeIdx = activeEra === 'all' || eraDisabled ? -1 : (ERA_INDEX.get(activeEra) ?? -1);
    const group = (st?.entries || []).filter((e) => {
      if (activeIdx >= 0 && e.eraIdx !== activeIdx) return false;
      return isSamePlace(e, entry);
    });
    const grouped = group.length > 1;
    const item = entry.item;
    const meta = THEMES[themeKey];
    const primary = lang === 'en' ? (item.nameEn || item.name) : item.name;
    const secondary = lang === 'en' ? item.name : (item.nameEn || '');
    if (popoverBadge) {
      const overseas = item.collectionType === 'overseas';
      const badgeLabel = themeKey === 'relics' && overseas
        ? (lang === 'zh' ? '国宝文物 · 海外馆藏' : 'Artifacts · Overseas Collection')
        : themeLabel(themeKey);
      popoverBadge.textContent = `${meta.key === 'sites' ? '🏛️' : meta.key === 'relics' ? '🏺' : meta.key === 'nature' ? '🌿' : '🎭'} ${badgeLabel}`;
      popoverBadge.style.color = meta.color;
      popoverBadge.style.borderColor = `${meta.color}55`;
      popoverBadge.style.background = `${meta.color}18`;
    }
    if (grouped) {
      const place = item.museum || (lang === 'en' ? (item.cityEn || item.city) : item.city) || primary;
      if (popoverTitle) popoverTitle.textContent = place;
      if (popoverSubtitle) {
        popoverSubtitle.textContent = lang === 'zh'
          ? `同址收藏 ${group.length} 件 · ${(meta.key === 'relics' && item.collectionType === 'overseas') ? (item.city || '') : (item.provinceName || '')}`.trim()
          : `${group.length} items at this location${item.city ? ` · ${item.cityEn || item.city}` : ''}`;
        popoverSubtitle.hidden = false;
      }
    } else {
      if (popoverTitle) popoverTitle.textContent = primary;
      if (popoverSubtitle) {
        popoverSubtitle.textContent = secondary && secondary !== primary ? secondary : '';
        popoverSubtitle.hidden = !secondary || secondary === primary;
      }
    }
    if (popoverMeta) {
      if (grouped) {
        popoverMeta.innerHTML = '';
        popoverMeta.hidden = true;
      } else {
        popoverMeta.hidden = false;
        const rows: [string, string][] = [];
        const eraText = item.era || '';
        if (eraText) rows.push([lang === 'zh' ? '年代' : 'Era', eraText]);
        if (item.category) rows.push([lang === 'zh' ? '类别' : 'Category', item.category]);
        if (item.provinceName) rows.push([lang === 'zh' ? '省份' : 'Province', item.provinceName]);
        if (item.museum) rows.push([lang === 'zh' ? '收藏' : 'Collection', item.museum]);
        const city = lang === 'en' ? (item.cityEn || item.city || '') : (item.city || '');
        const country = lang === 'en' ? (item.countryEn || item.country || '') : (item.country || '');
        if (item.collectionType === 'overseas' && (city || country)) {
          rows.push([lang === 'zh' ? '馆址' : 'Location', [city, country].filter(Boolean).join(' · ')]);
        }
        if (item.distribution) rows.push([lang === 'zh' ? '分布' : 'Range', item.distribution]);
        if (item.origin) rows.push([lang === 'zh' ? '发源地' : 'Origin', item.origin]);
        popoverMeta.innerHTML = rows
          .map(([k, v]) => `<div class="globe-popover__row"><dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd></div>`)
          .join('');
      }
    }
    let listEl = popover.querySelector<HTMLElement>('#globePopoverList');
    if (!listEl) {
      listEl = document.createElement('div');
      listEl.id = 'globePopoverList';
      listEl.className = 'globe-popover__list';
      popover.insertBefore(listEl, popoverLink || null);
    }
    if (grouped) {
      listEl.hidden = false;
      const sorted = [...group].sort((a, b) => {
        const an = lang === 'en' ? (a.item.nameEn || a.item.name) : a.item.name;
        const bn = lang === 'en' ? (b.item.nameEn || b.item.name) : b.item.name;
        return an.localeCompare(bn, lang === 'zh' ? 'zh-Hans-CN' : 'en');
      });
      listEl.innerHTML = sorted.map((e) => {
        const nm = lang === 'en' ? (e.item.nameEn || e.item.name) : e.item.name;
        const bits = [e.item.era, e.item.category].filter(Boolean).join(' · ');
        return `<a class="globe-popover__item" href="${escapeHtml(e.item.href)}"><span class="globe-popover__item-name">${escapeHtml(nm)}</span><span class="globe-popover__item-meta">${escapeHtml(bits)}</span></a>`;
      }).join('');
    } else {
      listEl.hidden = true;
      listEl.innerHTML = '';
    }
    if (popoverLink) {
      popoverLink.hidden = grouped;
      popoverLink.href = item.href;
      popoverLink.textContent = lang === 'zh' ? '查看详情 →' : 'View details →';
    }
    popover.classList.add('is-open');
    popover.setAttribute('aria-hidden', 'false');
    pausedByPopover = true;
    hideTooltip();
  };
  popoverClose?.addEventListener('click', closePopover);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closePopover();
  });

  // ---------- 交互：悬停 / 点击拾取 ----------
  let hoverRaf = 0;
  let hoverPoint = { x: 0, y: 0 };

  const queryHit = (px: number, py: number): PointEntry | null => {
    if (!mapLoaded) return null;
    const st = getActiveState();
    if (!st) return null;
    try {
      const feats = map.queryRenderedFeatures([[px - 8, py - 8], [px + 8, py + 8]], { layers: [st.dotId] });
      if (!feats || !feats.length) return null;
      const idx = Number(feats[0].properties?.idx);
      if (!Number.isFinite(idx)) return null;
      return st.entries[idx] || null;
    } catch {
      return null;
    }
  };

  const updateHover = () => {
    hoverRaf = 0;
    if (dragMoved || !mapLoaded) return;
    const entry = queryHit(hoverPoint.x, hoverPoint.y);
    if (!entry) {
      hideTooltip();
      return;
    }
    if (tooltip) {
      const title = lang === 'en' ? (entry.item.nameEn || entry.item.name) : entry.item.name;
      tooltip.textContent = title;
      const rootRect = root.getBoundingClientRect();
      const stageRect = stage.getBoundingClientRect();
      const fx = ((hoverPoint.x + stageRect.left - rootRect.left) / rootRect.width) * 100;
      const fy = ((hoverPoint.y + stageRect.top - rootRect.top) / rootRect.height) * 100;
      tooltip.style.left = `${fx}%`;
      tooltip.style.top = `${fy}%`;
      tooltip.classList.add('is-visible');
    }
    canvas.style.cursor = 'pointer';
  };

  map.on('mousemove', (e: any) => {
    if (dragMoved) return;
    hoverPoint = { x: e.point.x, y: e.point.y };
    if (!hoverRaf) hoverRaf = requestAnimationFrame(updateHover);
  });
  canvas.addEventListener('mouseleave', () => hideTooltip());

  map.on('click', (e: any) => {
    if (dragMoved || !mapLoaded) return;
    markInteraction();
    const entry = queryHit(e.point.x, e.point.y);
    if (entry) openPopover(entry, activeTheme);
    else closePopover();
  });

  // ---------- 交互：缩放 / 拖拽 / 自动旋转 ----------
  const markInteraction = () => {
    lastInteraction = performance.now();
  };

  map.on('dragstart', () => {
    dragMoved = true;
    markInteraction();
    hideTooltip();
  });
  map.on('dragend', () => {
    markInteraction();
    setTimeout(() => { dragMoved = false; }, 80);
  });
  map.on('zoomstart', () => {
    markInteraction();
    hideTooltip();
  });
  map.on('zoom', () => {
    markInteraction();
  });
  map.on('touchstart', () => markInteraction());
  stage.addEventListener('wheel', markInteraction, { passive: true });

  // 滚轮/双指由 MapLibre 原生连续缩放处理；从全球到 20 级街区均在同一个视图内完成

  const dblClickZoom = () => markInteraction();
  map.on('dblclick', dblClickZoom);

  const zoomBy = (factor: number) => {
    if (!mapLoaded) return;
    markInteraction();
    hideTooltip();
    const nextZoom = clamp(map.getZoom() + Math.log2(1 / factor), minAllowedZoom(), map.getMaxZoom());
    map.easeTo({ zoom: nextZoom, duration: prefersReduced ? 0 : 260, essential: true });
  };
  root.querySelector<HTMLButtonElement>('#globeZoomIn')?.addEventListener('click', () => zoomBy(0.8));
  root.querySelector<HTMLButtonElement>('#globeZoomOut')?.addEventListener('click', () => zoomBy(1.25));

  const resetView = () => {
    if (!mapLoaded) return;
    closePopover();
    markInteraction();
    map.flyTo({
      center: [INITIAL_LON, INITIAL_LAT],
      zoom: fitZoom,
      bearing: 0,
      pitch: 0,
      duration: prefersReduced ? 0 : 900,
      essential: true,
    });
  };
  root.querySelector<HTMLButtonElement>('#globeReset')?.addEventListener('click', resetView);

  const rotateBtn = root.querySelector<HTMLButtonElement>('#globeRotate');
  const syncRotateBtn = () => {
    if (!rotateBtn) return;
    rotateBtn.classList.toggle('is-off', !autoRotate);
    rotateBtn.setAttribute('aria-pressed', String(autoRotate));
    rotateBtn.setAttribute('aria-label', autoRotate
      ? (lang === 'zh' ? '暂停自动旋转' : 'Pause auto-rotation')
      : (lang === 'zh' ? '开始自动旋转' : 'Start auto-rotation'));
    rotateBtn.textContent = autoRotate ? '❚❚' : '▶';
  };
  syncRotateBtn();
  rotateBtn?.addEventListener('click', () => {
    autoRotate = !autoRotate;
    if (autoRotate) lastInteraction = performance.now() - 4000;
    syncRotateBtn();
  });

  // ---------- 渲染循环：仅负责空闲时缓慢旋转，缩放与瓦片由 MapLibre 连续渲染 ----------
  let lastTime = performance.now();
  let disposed = false;
  const animate = (now: number) => {
    if (disposed) return;
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    if (!mapLoaded) return;

    const idle = now - lastInteraction > 2800;
    if (
      autoRotate &&
      !pausedByPopover &&
      !document.hidden &&
      idle &&
      !dragMoved &&
      !map.isMoving() &&
      map.getZoom() <= fitZoom + 0.9
    ) {
      const c = map.getCenter();
      const zoomFactor = Math.max(0.35, Math.pow(2, map.getZoom() - fitZoom));
      const nextLon = wrapLon(c.lng + (dt * 1.5) / zoomFactor);
      map.jumpTo({ center: [nextLon, c.lat] });
    }
  };

  // ---------- 自适应：窗口变化时保持当前相对缩放级别 ----------
  let resizeRaf = 0;
  const onResize = () => {
    if (!mapLoaded) return;
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = 0;
      const prevFit = fitZoom;
      const prevOffset = map.getZoom() - prevFit;
      const center = map.getCenter();
      map.resize();
      fitZoom = calcFitZoom();
      map.setMinZoom(minAllowedZoom());
      const nextZoom = clamp(fitZoom + prevOffset, minAllowedZoom(), map.getMaxZoom());
      map.jumpTo({ center, zoom: nextZoom });
    });
  };
  window.addEventListener('resize', onResize);
  if (typeof ResizeObserver !== 'undefined') {
    let lastW = stage.clientWidth;
    let lastH = stage.clientHeight;
    const ro = new ResizeObserver(() => {
      if (stage.clientWidth === lastW && stage.clientHeight === lastH) return;
      lastW = stage.clientWidth;
      lastH = stage.clientHeight;
      onResize();
    });
    ro.observe(stage);
  }

  document.addEventListener('visibilitychange', () => {
    lastTime = performance.now();
    if (!document.hidden) lastInteraction = performance.now();
  });

  // 首次 UI 状态（地图 style 加载前也保持一致）
  updateThemeButtons();
  updateEraUI();

  let fallbackTimer: number | undefined;
  map.on('load', () => {
    if (fallbackTimer) window.clearTimeout(fallbackTimer);
    globeRadiusZoom1 = measureRadiusAtZoom1();
    fitZoom = calcFitZoom();
    map.jumpTo({ center: [INITIAL_LON, INITIAL_LAT], zoom: fitZoom, bearing: 0, pitch: 0 });
    map.setMinZoom(minAllowedZoom());
    mapLoaded = true;
    applyThemeVisibility();
    applyEraFilter();
    updateThemeButtons();
    updateEraUI();
    lastInteraction = performance.now();
    setTimeout(() => loadingEl?.classList.add('is-hidden'), 180);
    requestAnimationFrame(animate);
  });

  // 若 WebGL / 样式初始化异常缓慢，超时后回退到普通卫星地图页
  fallbackTimer = window.setTimeout(() => {
    if (!mapLoaded) {
      console.error('卫星地球加载超时');
      try { map.remove(); } catch {}
      showFallback();
    }
  }, 15000);
}

export function initGlobeFallback(root: HTMLElement) {
  root.classList.add('globe-app--fallback');
  const loading = root.querySelector<HTMLElement>('#globeLoading');
  loading?.classList.add('is-hidden');
  const fallback = root.querySelector<HTMLElement>('#globeFallback');
  if (fallback) fallback.hidden = false;
}