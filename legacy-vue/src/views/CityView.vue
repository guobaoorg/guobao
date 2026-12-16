<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRoute } from 'vue-router';
import { state, t } from '../i18n';
import { getProvinceById, getProvinceName, loadProvinceData, getProtectionLabel } from '../services/data';
import { getProvinceStyle } from '../config';
import { getDisplayName, truncateText } from '../utils';
import type { Building } from '../types';

const route = useRoute();
const cityCode = computed(() => route.params.code as string);
const provinceId = computed(() => cityCode.value.split('_')[0]);
const districtId = computed(() => (route.query.did as string) || null);
const buildings = ref<Building[]>([]);
const loading = ref(true);

const province = computed(() => getProvinceById(provinceId.value));
const provinceStyle = computed(() => getProvinceStyle(provinceId.value, 'light'));
const provinceName = computed(() => getProvinceName(provinceId.value, state.lang));
const cityName = computed(() => districtId.value ? (buildings.value[0]?.dn || districtId.value) : (buildings.value[0]?.cn || cityCode.value.split('_')[1] || cityCode.value));

onMounted(async () => {
  const data = await loadProvinceData(provinceId.value, state.lang);
  if (Array.isArray(data)) {
    const filterFn = districtId.value ? (b: Building) => b.did === districtId.value : (b: Building) => b.d === cityCode.value;
    buildings.value = data.filter(filterFn).map((b) => {
      b.p = b.p || provinceName.value;
      b.pid = b.pid || provinceId.value;
      return b;
    });
  }
  loading.value = false;
});
</script>

<template>
  <div class="container">
    <div class="loading" v-if="loading">
      <div class="loading__icon">📍</div>
      <div>{{ t('common.loading') }}</div>
    </div>
    <div class="empty-state" v-else-if="!cityCode">
      <div class="empty-state-icon">📍</div>
      <div class="empty-state-title">{{ t('city.notSpecified') }}</div>
    </div>
    <div class="empty-state" v-else-if="buildings.length === 0">
      <div class="empty-state-icon">📍</div>
      <div class="empty-state-title">{{ t('city.noData') }}</div>
    </div>
    <template v-else>
      <div class="province-header" :style="{ background: 'linear-gradient(135deg, ' + provinceStyle.bgColor + ' 0%, var(--bg-card) 100%)', border: '1px solid ' + provinceStyle.color + '25' }">
        <div class="province-header-icon" :style="{ background: provinceStyle.color }">📍</div>
        <div class="province-header-info">
          <h2 class="section-title" style="margin: 0;">{{ province?.name }}{{ cityName ? ' - ' + cityName : '' }}</h2>
          <p style="color: var(--text-secondary); margin: 0.5rem 0 0 0;">
            {{ t('city.total') }} <strong :style="{ color: provinceStyle.color }">{{ buildings.length }}</strong> {{ t('city.countUnit') }}{{ getProtectionLabel(provinceId, state.lang) }}
          </p>
        </div>
      </div>
      <div class="building-grid">
        <div v-for="b in buildings" :key="b.n + b.d" class="building-card" @click="$router.push('/building?d=' + b.d + '&n=' + encodeURIComponent((b.en || b.n).replace(/\s+/g, '_')))" :style="{ borderLeftColor: provinceStyle.color }">
          <div class="building-card-header" :style="{ background: provinceStyle.bgColor }">
            <div class="building-card-header-left">
              <div class="building-card__province-icon" :style="{ color: provinceStyle.color }">{{ provinceStyle.icon }}</div>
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
    </template>
  </div>
</template>