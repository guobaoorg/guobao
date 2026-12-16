<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick, computed } from 'vue';
import L from 'leaflet';
import 'leaflet.markercluster';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import { state, t } from '../i18n';
import { getProvinceMeta, getProvinceName, loadProvinceData, getCacheStats } from '../services/data';
import { eras, eraColors, getEraById, getEraName, buildingCategories, getCategoryLabel, getBuildingCategory, TILE_URLS } from '../config';
import { getDisplayName, truncateText, generateBuildingUrl } from '../utils';
import type { Building } from '../types';

defineOptions({ name: 'MapView' });

const mapEl = ref<HTMLDivElement | null>(null);
let map: L.Map | null = null;
let markerCluster: any = null;
const mapMarkers: Array<{ marker: L.Marker; categoryKey: string; eraId: string | null }> = [];

const activeEraFilter = ref('all');
const activeCategoryFilter = ref('all');
const statTotal = ref(0);
const statProvinces = ref(0);
const statLoaded = ref(0);
const progressPct = ref(0);
const loadingDone = ref(false);
const eraCounts = ref<Record<string, number>>({});
const eraTrack = ref<HTMLDivElement | null>(null);

const visibleEras = computed(() => eras.filter((e) => e.timeline !== false));

// 时间轴弹性宽度
const timelineFlex = computed(() => visibleEras.value.map((e) => {
  if (!isFinite(e.yearMin)) return 14;
  const rawSpan = Math.max(1, e.yearMax - e.yearMin);
  const exponent = e.yearMax < -1000 ? 0.18 : 0.32;
  return Math.max(3, Math.min(14, Math.pow(rawSpan, exponent)));
}));

const statLabel = computed(() => {
  const ae = activeEraFilter.value;
  const ac = activeCategoryFilter.value;
  const eraName = ae !== 'all' ? (() => { const e = getEraById(ae); return e ? getEraName(e, state.lang) : ae; })() : t('map.allEras');
  const catName = ac !== 'all' ? (getCategoryLabel(buildingCategories[ac], state.lang) || ac) : t('map.allCategories');
  return eraName + ' · ' + catName;
});

function passesFilters(categoryKey: string, eraId: string | null): boolean {
  return (activeCategoryFilter.value === 'all' || categoryKey === activeCategoryFilter.value) &&
         (activeEraFilter.value === 'all' || (eraId !== null && eraId === activeEraFilter.value));
}

function initMap() {
  if (!mapEl.value) return;
  map = L.map(mapEl.value, { zoomControl: true, attributionControl: false });
  const sat = L.tileLayer(TILE_URLS.SAT, { maxZoom: 18, minZoom: 3 });
  const labels = L.tileLayer(TILE_URLS.LABELS, { maxZoom: 14, minZoom: 3, opacity: 0.5 });
  L.layerGroup([sat, labels]).addTo(map);
  map.setView([35.5, 105.0], 5);

  markerCluster = (L as any).markerClusterGroup({
    maxClusterRadius: 50, spiderfyOnMaxZoom: true, showCoverageOnHover: false, zoomToBoundsOnClick: true,
    iconCreateFunction: (cluster: any) => {
      const count = cluster.getChildCount();
      let size = 'small';
      if (count >= 100) size = 'large';
      else if (count >= 20) size = 'medium';
      return L.divIcon({
        html: `<div class="map__cluster map__cluster--${size}"><span>${count}</span></div>`,
        className: 'map__cluster-container', iconSize: L.point(40, 40),
      });
    },
  });
  map.addLayer(markerCluster);
}

function createMapMarker(building: Building): L.Marker {
  const category = getBuildingCategory(building);
  const size = category.size || 20;
  const wh = category.isWorldHeritage;
  const mc = category.markerColor;
  const icon = L.divIcon({
    html: `<div class="map__marker${wh ? ' map__marker--world' : ''}" style="background:${mc};width:${size}px;height:${size}px;" title="${building.n}"><span>${category.icon}</span></div>`,
    className: 'map__marker-container', iconSize: [size + 4, size + 4], iconAnchor: [(size + 4) / 2, (size + 4) / 2],
  });
  const marker = L.marker([building.lat!, building.lng!], { icon });
  marker.bindTooltip(getDisplayName(building), { direction: 'top', offset: L.point(0, -size / 2 - 4), className: 'route-map__tooltip' });
  marker.bindPopup(`
    <div class="map__popup">
      <div class="map__popup-header" style="border-left:3px solid ${mc};padding-left:8px;"><strong>${category.icon} ${getDisplayName(building)}</strong></div>
      <div class="map__popup-body">
        <div class="map__popup-info"><span>📅 ${building.e}</span><span>📍 ${building.dn}</span></div>
        <p class="map__popup-desc">${truncateText(building.desc, 80)}</p>
        <a href="${generateBuildingUrl(building)}" target="_blank" class="map__popup-link">${t('common.viewDetail')}</a>
      </div>
    </div>`, { maxWidth: 280, className: 'map__popup-container' });
  (marker as any)._categoryKey = category.key;
  (marker as any)._building = building;
  return marker;
}

function refreshMarkers() {
  if (!markerCluster) return;
  markerCluster.clearLayers();
  let visible = 0;
  const provSet = new Set<string>();
  for (const { marker, categoryKey, eraId } of mapMarkers) {
    if (passesFilters(categoryKey, eraId)) {
      markerCluster.addLayer(marker);
      visible++;
      if ((marker as any)._building?.pid) provSet.add((marker as any)._building.pid);
    }
  }
  statTotal.value = visible;
  statProvinces.value = provSet.size || getProvinceMeta()?.provinces?.length || 0;
}

function setEraFilter(eraId: string) {
  activeEraFilter.value = eraId;
  refreshMarkers();
}

function setCategoryFilter(cat: string) {
  activeCategoryFilter.value = cat;
  refreshMarkers();
}

function renderTimeline() {
  if (!eraTrack.value) return;
  eraTrack.value.innerHTML = visibleEras.value.map((e, idx) => {
    const count = eraCounts.value[e.id] || 0;
    const color = eraColors[e.id] || '#888';
    const flexVal = timelineFlex.value[idx];
    const emptyClass = (Object.keys(eraCounts.value).length > 0 && count === 0) ? ' empty' : '';
    return `<div class="era-timeline-block${emptyClass}" data-era="${e.id}" style="flex:${flexVal};background:${color};" title="${getEraName(e, state.lang)}${Object.keys(eraCounts.value).length > 0 ? `（${count}${state.lang === 'en' ? ' sites' : '处'}）` : ''}"><span class="era-timeline-label">${getEraName(e, state.lang)}</span></div>`;
  }).join('');
}

let loadGeneration = 0;

async function loadMapDataAsync() {
  const gen = ++loadGeneration;
  mapMarkers.length = 0;
  const addedNames = new Set<string>();
  let totalBuildings = 0;
  const dynastyCounts: Record<string, number> = {};
  const loadedProvinces = new Set<string>();
  const maxConcurrency = 6;

  const meta = getProvinceMeta();
  const allProvinceIds = [...(meta?.provinces?.map((p) => p.id) || []), 'cross'];

  const processProvince = async (id: string, data: Building[] | null) => {
    if (!Array.isArray(data) || !markerCluster || loadGeneration !== gen) return;
    loadedProvinces.add(id);
    const batchContainer: L.Marker[] = [];
    const chunkSize = 200;

    for (let start = 0; start < data.length; start += chunkSize) {
      if (loadGeneration !== gen || !markerCluster) return;
      const end = Math.min(start + chunkSize, data.length);
      for (let i = start; i < end && i < data.length; i++) {
        const b = data[i];
        const key = `${id}_${b.d}_${b.dn}_${b.n}`;
        if (addedNames.has(key) || b.lat == null || b.lng == null || !isFinite(b.lat) || !isFinite(b.lng)) continue;
        addedNames.add(key);
        b.p = getProvinceName(id, state.lang);
        b.pid = id;
        const marker = createMapMarker(b);
        const era = getEarliestDynasty(b.e);
        mapMarkers.push({ marker, categoryKey: (marker as any)._categoryKey, eraId: era });
        if (passesFilters((marker as any)._categoryKey, era)) {
          batchContainer.push(marker);
        }
        totalBuildings++;
        if (era) dynastyCounts[era] = (dynastyCounts[era] || 0) + 1;
      }
      if (start + chunkSize < data.length) await new Promise((r) => setTimeout(r, 0));
    }

    if (batchContainer.length > 0 && markerCluster && loadGeneration === gen) {
      markerCluster.addLayers(batchContainer);
    }

    const batchLoaded = loadedProvinces.size;
    progressPct.value = Math.round((batchLoaded / allProvinceIds.length) * 100);
    if (loadGeneration !== gen) return;
    statLoaded.value = batchLoaded;
    statTotal.value = totalBuildings;
  };

  const queue = [...allProvinceIds];
  const workers = Array.from({ length: maxConcurrency }, () => (async () => {
    while (queue.length > 0 && markerCluster && loadGeneration === gen) {
      const id = queue.shift()!;
      try {
        const data = await loadProvinceData(id, state.lang);
        if (loadGeneration === gen) await processProvince(id, data);
      } catch { /* */ }
    }
  })());
  await Promise.allSettled(workers);

  if (loadGeneration !== gen) return;
  progressPct.value = 100;
  loadingDone.value = true;
  eraCounts.value = dynastyCounts;
  renderTimeline();
}

// 朝代判定（复用 config 逻辑）
import { getEarliestDynasty } from '../config';

onMounted(async () => {
  await nextTick();
  initMap();
  renderTimeline();
  loadMapDataAsync();
});

onUnmounted(() => {
  if (map) { map.remove(); map = null; markerCluster = null; }
});
</script>

<template>
  <div class="container">
    <div class="map-page">
      <div class="map__timeline">
        <div class="era-timeline-all" :class="{ active: activeEraFilter === 'all' }" @click="setEraFilter('all')">{{ t('map.allEras') }}</div>
        <div class="era-timeline-track" ref="eraTrack"></div>
      </div>
      <div class="map__legend">
        <div class="map__legend-item" :class="{ active: activeCategoryFilter === 'all' }" @click="setCategoryFilter('all')">
          <span class="map__legend-dot" style="background:#666;"></span>
          <span>{{ t('map.allCategories') }}</span>
        </div>
        <div v-for="[key, cat] in Object.entries(buildingCategories)" :key="key" class="map__legend-item" :class="{ active: activeCategoryFilter === key }" @click="setCategoryFilter(key)">
          <span class="map__legend-dot" :style="{ background: cat.markerColor }"></span>
          <span>{{ cat.icon }} {{ getCategoryLabel(cat, state.lang) }}</span>
        </div>
      </div>
      <div class="map__stats-bar">
        <div class="map__stats-inner">
          <div class="map__stat-item">
            <span class="map__stat-label">{{ statLabel }}</span>
            <span class="map__stat-num">{{ statTotal }}</span>
          </div>
          <span class="map__stat-sep">·</span>
          <div class="map__stat-item">
            <span class="map__stat-label">{{ t('map.cover') }}</span>
            <span class="map__stat-num">{{ statProvinces }}</span>
            <span class="map__stat-label">{{ t('map.provinceShort') }}</span>
          </div>
          <span class="map__stat-sep" v-if="!loadingDone">·</span>
          <div class="map__stat-item" v-if="!loadingDone">
            <span class="map__stat-num">{{ statLoaded }}</span>
            <span class="map__stat-sep">/</span>
            <span class="map__stat-num">{{ getProvinceMeta()?.provinces?.length || 0 }}</span>
            <span>{{ t('map.statLoaded') }}</span>
          </div>
        </div>
        <span class="map__stats-tip">{{ t('map.tip') }}</span>
      </div>
      <div class="map__full-wrapper">
        <div ref="mapEl" class="map__full"></div>
        <div class="map__progress-bar" v-if="!loadingDone">
          <div class="map__progress-fill" :style="{ width: progressPct + '%' }"></div>
        </div>
      </div>
    </div>
  </div>
</template>