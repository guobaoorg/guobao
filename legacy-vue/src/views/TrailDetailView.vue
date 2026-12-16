<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRoute } from 'vue-router';
import { state, t } from '../i18n';
import { getTrailRegistry, loadTrailData, loadProvinces, resolveBuildingRef, getProvinceName } from '../services/data';
import { getProvinceStyle, getTrailTypeLabel } from '../config';
import { splitText, generateBuildingUrl } from '../utils';
import type { TrailFile, TrailStop, Building } from '../types';

const route = useRoute();
const trailId = computed(() => route.params.id as string);
const trail = ref<TrailFile | null>(null);
const meta = ref<any>(null);
const loading = ref(true);
const stopFilter = ref<number | 'all'>('all');

const registryEntry = computed(() => getTrailRegistry()?.find((tr) => tr.id === trailId.value));

const stops = computed(() => trail.value?.route?.stops || []);
const displayStops = computed(() => stopFilter.value === 'all' ? stops.value : stops.value.slice(stopFilter.value, stopFilter.value + 1));

onMounted(async () => {
  meta.value = registryEntry.value;
  if (!meta.value) { loading.value = false; return; }
  const data = await loadTrailData(meta.value.fileName, state.lang);
  if (!data) { loading.value = false; return; }

  if (meta.value.type === 'cross' && (data as any).bs) {
    const entry = (data as any).bs.find((b: any) => b.cid === trailId.value);
    if (!entry || !entry.route) { loading.value = false; return; }
    trail.value = { route: entry.route } as any;
  } else {
    trail.value = data as TrailFile;
  }

  // 预加载途经省份数据
  const ids = new Set<string>();
  stops.value.forEach((s) => s.buildings?.forEach((b) => { if (b?.p) ids.add(b.p); }));
  if (ids.size > 0) await loadProvinces([...ids], state.lang);

  loading.value = false;
});

function resolveStopBuildings(stop: TrailStop): Building[] {
  const result: Building[] = [];
  for (const ref of (stop.buildings || [])) {
    const b = resolveBuildingRef(ref);
    if (b) result.push(b);
  }
  return result;
}

function stopLabel(title: string): string {
  return title.replace(/第[^站]+站[：··\s]*/, '');
}
</script>

<template>
  <div class="container">
    <div class="loading" v-if="loading">
      <div class="loading__icon">🔄</div>
      <div>{{ t('common.loading') }}</div>
    </div>
    <div class="empty-state" v-else-if="!trail || !meta">
      <div class="empty-state-icon">👣</div>
      <div class="empty-state-title">{{ t('trail.notFound') }}</div>
    </div>
    <template v-else>
      <div class="topic-detail-header" :style="{ background: 'linear-gradient(135deg, ' + meta.bgColor + ' 0%, var(--bg-card) 100%)', border: '1px solid ' + meta.color + '25' }">
        <div class="topic-detail-icon" :style="{ background: meta.color }">{{ meta.icon }}</div>
        <div class="topic-detail-info">
          <h1 class="topic-detail-title">{{ trail.route?.title || meta.title }}</h1>
          <p class="topic-detail-subtitle">{{ meta.subtitle }}</p>
        </div>
      </div>
      <div class="topic-intro" v-if="trail.route?.intro" v-html="splitText(trail.route.intro)"></div>

      <div class="route-toc" v-if="stops.length">
        <div class="route-toc__bar">
          <span class="route-toc__head">📋 {{ meta.title }}{{ t('trail.toc') }}</span>
          <a href="#" class="route-toc__item route-toc__item--all" @click.prevent="stopFilter = 'all'">
            <span class="route-toc__num" :style="{ background: meta.color }">{{ t('trail.all') }}</span>{{ t('trail.viewAll') }}
          </a>
        </div>
        <div class="route-toc__list">
          <a v-for="(stop, i) in stops" :key="i" href="#" class="route-toc__item" @click.prevent="stopFilter = i">
            <span class="route-toc__num" :style="{ background: meta.color }">{{ i + 1 }}</span> {{ stopLabel(stop.title) }}
          </a>
        </div>
      </div>

      <div class="route-stops">
        <div v-for="(stop, index) in displayStops" :key="index" class="route-stop">
          <div class="route-stop__head" :style="{ borderLeft: '3px solid ' + meta.color }">
            <span class="route-stop__icon">{{ stop.icon }}</span>
            <h3 class="route-stop__title">{{ stopFilter === 'all' ? index + 1 : stopFilter + 1 }} {{ stopLabel(stop.title) }}</h3>
          </div>
          <div class="route-stop__body">
            <div class="route-stop__poem" v-if="stop.poem"><pre>{{ stop.poem }}</pre></div>
            <div class="route-stop__content" v-html="splitText(stop.content)"></div>
            <div class="route-stop-buildings" v-if="resolveStopBuildings(stop).length">
              <div class="building-grid" style="margin-top: 0.5rem;">
                <div v-for="b in resolveStopBuildings(stop)" :key="b.n + b.d" class="building-card" @click="$router.push('/building?d=' + b.d + '&n=' + encodeURIComponent((b.en || b.n).replace(/\s+/g, '_')))" :style="{ borderLeftColor: getProvinceStyle(b.pid || '', 'light').color }">
                  <div class="building-card-header" :style="{ background: getProvinceStyle(b.pid || '', 'light').bgColor }">
                    <div class="building-card-header-left">
                      <div class="building-card__province-icon" :style="{ color: getProvinceStyle(b.pid || '', 'light').color }">{{ getProvinceStyle(b.pid || '', 'light').icon }}</div>
                      <div class="building-card__district">{{ b.dn }}</div>
                    </div>
                  </div>
                  <div class="building-card__body">
                    <h3 class="building-title">{{ b.n }}</h3>
                    <div class="building-meta"><span>📅 {{ b.e }}</span></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <p class="building-detail-disclaimer">{{ t('building.disclaimer') }}</p>
    </template>
  </div>
</template>