<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { state, t } from '../i18n';
import { getProvinceMeta, loadTrailData } from '../services/data';
import { REGIONS, getProvinceStyle } from '../config';
import type { TrailMeta } from '../types';

const provinces = computed(() => getProvinceMeta()?.provinces || []);
const crossRoutes = ref<any[]>([]);

onMounted(async () => {
  const crossRaw: any = await loadTrailData('cross.json', state.lang);
  crossRoutes.value = (crossRaw?.bs || []).filter((b: any) => b.route && b.cid);
});
</script>

<template>
  <div class="container">
    <div v-for="region in REGIONS" :key="region.name" class="region-group">
      <h3 class="region-title">{{ state.lang === 'en' ? region.nameEn : region.name }}</h3>
      <div class="province-grid">
        <div v-for="province in region.provinces.map(id => provinces.find(p => p.id === id)).filter(Boolean)" :key="(province as any).id" class="province-card" :class="{ 'no-data': (province as any).count === 0 }" @click="$router.push('/province/' + (province as any).id)" :style="{ borderLeftColor: getProvinceStyle((province as any).id, 'light').color }">
          <div class="province-icon" :style="{ background: getProvinceStyle((province as any).id, 'light').bgColor, color: getProvinceStyle((province as any).id, 'light').color }">{{ getProvinceStyle((province as any).id, 'light').icon }}</div>
          <div class="province-info">
            <div class="province-name">{{ (province as any).name }}</div>
            <div class="province-count">{{ (province as any).count > 0 ? (province as any).count + t('province.count') : t('province.noData') }}</div>
          </div>
        </div>
      </div>
    </div>
    <div style="margin-top: 1rem; padding-top: 0.75rem; border-top: 1px solid var(--border-light);" v-if="crossRoutes.length">
      <h3 class="section-title" style="font-size: 1rem;"><span class="section-icon">🗺️</span> {{ t('province.crossTitle') }}</h3>
      <p style="color: var(--text-secondary); font-size: .8125rem; margin: .25rem 0 .75rem 0;">{{ t('province.crossDesc') }}</p>
      <div class="province-grid">
        <div v-for="b in crossRoutes" :key="b.cid" class="province-card" @click="$router.push('/trail/' + b.cid)" :style="{ borderLeftColor: getProvinceStyle('cross', 'light').color }">
          <div class="province-icon" :style="{ background: getProvinceStyle('cross', 'light').bgColor, color: getProvinceStyle('cross', 'light').color }">{{ getProvinceStyle('cross', 'light').icon }}</div>
          <div class="province-info">
            <div class="province-name">{{ b.n }}</div>
            <div class="province-count">{{ b.route?.stops?.length || 0 }}{{ t('trail.stops') }}</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>