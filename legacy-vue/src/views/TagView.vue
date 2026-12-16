<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRoute } from 'vue-router';
import { state, t } from '../i18n';
import { getBuildingsByTag, hasTagBuildingsCache, initMeta, loadProvinces, getProvinceMeta, getCacheStats } from '../services/data';
import { getTagStyle, getProvinceStyle } from '../config';
import { getDisplayName, truncateText } from '../utils';
import type { Building } from '../types';

const route = useRoute();
const tag = computed(() => decodeURIComponent((route.query.name as string) || ''));
const buildings = ref<Building[]>([]);
const loading = ref(true);

const tagStyle = computed(() => getTagStyle(tag.value, 0, 'light'));

onMounted(async () => {
  await initMeta(state.lang);
  if (!hasTagBuildingsCache(tag.value)) {
    const provinceIds = getProvinceMeta()?.provinces?.map((p) => p.id) || [];
    if (getCacheStats().loaded === 0) await loadProvinces(provinceIds, state.lang);
  }
  buildings.value = getBuildingsByTag(tag.value);
  loading.value = false;
});
</script>

<template>
  <div class="container">
    <div class="loading" v-if="loading">
      <div class="loading__icon">🔄</div>
      <div>{{ t('tag.loadingBuildings') }}</div>
    </div>
    <template v-else>
      <div class="tag-header" :style="{ background: tagStyle.bg, border: '1px solid ' + tagStyle.color + '30', display: 'flex', alignItems: 'center', gap: '0.75rem', borderRadius: 'var(--radius)', padding: '0.75rem', marginBottom: '0.75rem' }">
        <div :style="{ background: tagStyle.color, width: '3rem', height: '3rem', borderRadius: 'var(--radius)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', color: '#fff', flexShrink: 0 }">{{ tagStyle.icon }}</div>
        <div>
          <h2 class="section-title" style="margin: 0;">{{ t('tag.label') }}{{ tag }}</h2>
          <p style="color: var(--text-secondary); margin: 0.25rem 0 0 0;">{{ t('tag.found') }} <strong :style="{ color: tagStyle.color }">{{ buildings.length }}</strong> {{ t('tag.relatedBuildings') }}</p>
        </div>
      </div>
      <div class="building-grid" v-if="buildings.length">
        <div v-for="b in buildings" :key="b.n + b.d" class="building-card" @click="$router.push('/building?d=' + b.d + '&n=' + encodeURIComponent((b.en || b.n).replace(/\s+/g, '_')))" :style="{ borderLeftColor: getProvinceStyle(b.pid || '', 'light').color }">
          <div class="building-card-header" :style="{ background: getProvinceStyle(b.pid || '', 'light').bgColor }">
            <div class="building-card-header-left">
              <div class="building-card__province-icon" :style="{ color: getProvinceStyle(b.pid || '', 'light').color }">{{ getProvinceStyle(b.pid || '', 'light').icon }}</div>
              <div class="building-card__district">{{ b.dn }}</div>
            </div>
          </div>
          <div class="building-card__body">
            <h3 class="building-title">{{ getDisplayName(b) }}</h3>
            <div class="building-meta"><span>📅 {{ b.e }}</span><span>{{ truncateText(b.t, 12) }}</span></div>
            <p class="building-desc">{{ truncateText(b.desc, 60) }}</p>
          </div>
        </div>
      </div>
      <div class="empty-state" v-else>
        <div class="empty-state-icon">🏷️</div>
        <div class="empty-state-title">{{ t('tag.noBuildings') }}</div>
      </div>
    </template>
  </div>
</template>