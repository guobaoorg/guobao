<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRoute } from 'vue-router';
import { state, t } from '../i18n';
import { getProvinceById, getProvinceName, loadProvinceData, getProtectionLabel } from '../services/data';
import { getProvinceStyle, MCITIES } from '../config';
import { getDisplayName, getEraSummary, getTagSummary, truncateText } from '../utils';
import type { Building } from '../types';

const route = useRoute();
const provinceId = computed(() => route.params.id as string);
const province = computed(() => getProvinceById(provinceId.value));
const provinceStyle = computed(() => getProvinceStyle(provinceId.value, 'light'));
const buildings = ref<Building[]>([]);
const loading = ref(true);

const isMCore = computed(() => MCITIES.has(provinceId.value));

const cityGroups = computed(() => {
  const groups: Record<string, { buildings: Building[]; cityCode: string; cityName: string; countyCount: number }> = {};
  const countySets: Record<string, Set<string>> = {};
  for (const b of buildings.value) {
    if (!b.d) continue;
    const groupKey = isMCore.value ? b.did : b.d;
    if (!groups[groupKey]) {
      groups[groupKey] = { buildings: [], cityCode: groupKey, cityName: groupKey, countyCount: 0 };
      countySets[groupKey] = new Set();
    }
    groups[groupKey].buildings.push(b);
    countySets[groupKey].add(b.dn);
  }
  for (const cc of Object.keys(groups)) {
    groups[cc].cityName = isMCore.value ? groups[cc].buildings[0]?.dn : (groups[cc].buildings[0]?.cn || cc);
    groups[cc].countyCount = isMCore.value ? 1 : countySets[cc].size;
  }
  return Object.values(groups).sort((a, b) => b.buildings.length - a.buildings.length);
});

onMounted(async () => {
  const data = await loadProvinceData(provinceId.value, state.lang);
  buildings.value = (data || []).map((b) => {
    b.p = b.p || getProvinceName(provinceId.value, state.lang);
    b.pid = b.pid || provinceId.value;
    return b;
  });
  loading.value = false;
});
</script>

<template>
  <div class="container">
    <div class="loading" v-if="loading">
      <div class="loading__icon">{{ provinceStyle.icon }}</div>
      <div>{{ t('province.loading').replace('{name}', province?.name || '') }}</div>
    </div>
    <template v-else-if="province && province.count > 0">
      <div class="province-header" :style="{ background: 'linear-gradient(135deg, ' + provinceStyle.bgColor + ' 0%, var(--bg-card) 100%)', border: '1px solid ' + provinceStyle.color + '25' }">
        <div class="province-header-icon" :style="{ background: provinceStyle.color }">{{ provinceStyle.icon }}</div>
        <div class="province-header-info">
          <h2 class="section-title" style="margin: 0;">{{ province.name }}</h2>
          <p style="color: var(--text-secondary); margin: 0.5rem 0 0 0;">
            {{ t('province.total') }} <strong :style="{ color: provinceStyle.color }">{{ province.count }}</strong> {{ t('province.countUnit') }}{{ getProtectionLabel(provinceId, state.lang) }}，{{ t('province.distributed') }} {{ cityGroups.length }} {{ isMCore ? t('province.districts') : t('province.cities') }}
          </p>
        </div>
      </div>
      <div class="district-grid-cards">
        <div v-for="group in cityGroups" :key="group.cityCode" class="district-grid-card" :style="{ borderTopColor: provinceStyle.color }" @click="isMCore ? $router.push('/city/' + provinceId + '?did=' + group.cityCode) : $router.push('/city/' + group.cityCode)">
          <div class="district-grid-card-header">
            <span class="district-grid-card-name">{{ group.cityName }}</span>
            <span v-if="group.buildings.some(b => (b.g || []).includes('世界遗产'))">🌍</span>
          </div>
          <div class="district-grid-card-count">{{ group.buildings.length }} {{ t('province.countUnit') }}{{ getProtectionLabel(provinceId, state.lang) }}<template v-if="!isMCore && group.countyCount > 1"> · {{ group.countyCount }} {{ t('province.districts') }}</template></div>
          <div class="district-grid-card-eras" v-if="getEraSummary(group.buildings)">{{ getEraSummary(group.buildings) }}</div>
          <div class="district-grid-card-examples">
            <div v-for="b in group.buildings.slice(0, 7)" :key="b.n">🏛️ {{ getDisplayName(b) }}</div>
          </div>
          <div class="district-grid-card-tags">
            <span v-for="(tag, idx) in getTagSummary(group.buildings)" :key="tag" class="district-grid-tag" :style="{ background: 'transparent' }">{{ tag }}</span>
          </div>
        </div>
      </div>
    </template>
    <div class="empty-state" v-else>
      <div class="empty-state-icon">📋</div>
      <div class="empty-state-title">{{ t('common.noData') }}</div>
      <p>{{ t('province.dataOrganizing') }}</p>
    </div>
  </div>
</template>