<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRoute } from 'vue-router';
import { state, t } from '../i18n';
import { loadProvinceData, getProvinceName, getAllBuildings, getProtectionLabel } from '../services/data';
import { getProvinceStyle } from '../config';
import { getDisplayName, getLocationString, truncateText, generateProtectionBadge } from '../utils';
import type { Building } from '../types';

const route = useRoute();
const building = ref<Building | null>(null);
const loading = ref(true);

const pid = computed(() => (route.query.pid as string) || (route.query.d as string)?.split('_')[0] || '');
const buildingD = computed(() => (route.query.d as string) || '');
const buildingN = computed(() => (route.query.n as string)?.replace(/_/g, ' ') || '');

const provinceStyle = computed(() => building.value ? getProvinceStyle(building.value.pid || '', 'light') : getProvinceStyle('', 'light'));

onMounted(async () => {
  if (!pid.value) { loading.value = false; return; }
  const data = await loadProvinceData(pid.value, state.lang);
  if (Array.isArray(data)) {
    let found: Building | null = null;
    if (buildingD.value) {
      found = data.find((b) => b.d === buildingD.value && (b.en === buildingN.value || b.n === buildingN.value)) || null;
    }
    if (!found) {
      found = data.find((b) => b.en === buildingN.value || b.n === buildingN.value) || null;
    }
    if (!found) {
      // 旧格式兼容：全路径匹配
      const all = getAllBuildings();
      found = all.find((b) => buildingN.value.endsWith(b.n) && b.n.length >= 2) || null;
    }
    building.value = found;
  }
  loading.value = false;
});

const relatedBuildings = computed(() => {
  if (!building.value) return [];
  const all = getAllBuildings();
  if (all.length < 2) return [];
  const district = building.value.d;
  const name = building.value.n;
  const same = all.filter((b) => b.n !== name && b.d === district);
  if (same.length <= 4) return same;
  // 随机取 4 个
  const shuffled = [...same];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, 4);
});

const enSearchKeyword = computed(() => {
  if (!building.value) return '';
  const b = building.value;
  const parts = [b.p, b.dn].filter(Boolean).join(' ');
  return encodeURIComponent(parts + ' ' + (b.en || b.n));
});

const cnSearchKeyword = computed(() => {
  if (!building.value) return '';
  const b = building.value;
  const parts = [b.p, b.cn, b.dn].filter(Boolean).join('');
  return encodeURIComponent(parts + b.n);
});
</script>

<template>
  <div class="container">
    <div class="loading" v-if="loading">
      <div class="loading__icon">🔄</div>
      <div>{{ t('common.loading') }}</div>
    </div>
    <div class="empty-state" v-else-if="!building">
      <div class="empty-state-icon">🏛️</div>
      <div class="empty-state-title">{{ t('building.notFound') }}</div>
    </div>
    <template v-else>
      <article class="building-detail">
        <header class="building-detail-header" :style="{ borderLeftColor: provinceStyle.color }">
          <div class="building-detail-icon" :style="{ background: provinceStyle.bgColor, color: provinceStyle.color }">🏛️</div>
          <div class="building-detail-title-wrapper">
            <h2 class="building-detail-title">{{ getDisplayName(building) }}</h2>
            <p class="building-detail-location">
              <span>📍</span> {{ getLocationString(building) }}
              <span class="map-links-inline">
                <template v-if="state.lang === 'en'">
                  <a :href="'https://www.google.com/maps/search/' + enSearchKeyword" target="_blank" class="map-link-inline">🌐</a>
                  <a :href="'https://www.bing.com/maps?q=' + enSearchKeyword" target="_blank" class="map-link-inline">🗺️</a>
                </template>
                <template v-else>
                  <a :href="'https://ditu.amap.com/search?query=' + cnSearchKeyword" target="_blank" class="map-link-inline">🗺️</a>
                  <a :href="'https://www.bing.com/maps?q=' + cnSearchKeyword" target="_blank" class="map-link-inline">🔍</a>
                </template>
              </span>
            </p>
          </div>
        </header>
        <div class="building-detail-sections">
          <div class="building-detail-section">
            <h3><span class="section-icon">📋</span> {{ t('building.basicInfo') }}</h3>
            <div class="info-grid">
              <div class="info-item"><span class="info-label">{{ t('building.eraLabel') }}</span><span class="info-value">{{ building.e }}</span></div>
              <div class="info-item"><span class="info-label">{{ t('building.typeLabel') }}</span><span class="info-value">{{ building.t }}</span></div>
              <div class="info-item"><span class="info-label">{{ t('building.districtLabel') }}</span><span class="info-value">{{ building.p }} {{ building.dn }}</span></div>
              <div class="info-item"><span class="info-label">{{ t('building.levelLabel') }}</span><span class="info-value">{{ building.pid === 'hongkong' ? t('building.badgeHongkong') : building.pid === 'macau' ? t('building.badgeMacau') : building.pid === 'taiwan' ? t('building.badgeTaiwan') : t('building.badgeNational') }}</span></div>
              <div class="info-item"><span class="info-label">{{ t('building.batchLabel') }}</span><span class="info-value">{{ building.pb }}</span></div>
              <div class="info-item heritage" v-if="(building.g || []).includes('世界遗产') || (building.g || []).includes('World Heritage')"><span class="info-label">{{ t('building.worldHeritage') }}</span><span class="info-value">🌍</span></div>
            </div>
          </div>
          <div class="building-detail-section"><h3><span class="section-icon">✨</span> {{ t('building.sectionDesc') }}</h3><p class="detail-paragraph">{{ building.desc }}</p></div>
          <div class="building-detail-section"><h3><span class="section-icon">📜</span> {{ t('building.sectionHistory') }}</h3><p class="detail-paragraph">{{ building.hist }}</p></div>
          <div class="building-detail-section"><h3><span class="section-icon">🏗️</span> {{ t('building.sectionArch') }}</h3><p class="detail-paragraph">{{ building.arch }}</p></div>
          <div class="building-detail-section"><h3><span class="section-icon">💎</span> {{ t('building.sectionFeature') }}</h3><p class="detail-paragraph">{{ building.feat }}</p></div>
          <div class="building-detail-section" v-if="(building.g || []).length">
            <h3><span class="section-icon">🏷️</span> {{ t('building.tags') }}</h3>
            <div class="building-detail-tags">
              <span v-for="(tag, idx) in building.g" :key="tag" class="building-detail-tag" @click="$router.push('/tag?name=' + encodeURIComponent(tag))">{{ tag }}</span>
            </div>
            <p class="building-detail-disclaimer">{{ t('building.disclaimer') }}</p>
          </div>
        </div>
      </article>
      <section class="related-buildings-section" v-if="relatedBuildings.length">
        <h2 class="section-title"><span class="section-icon">📝</span> {{ t('building.related') }}</h2>
        <div class="building-grid">
          <div v-for="b in relatedBuildings" :key="b.n + b.d" class="building-card" @click="$router.push('/building?d=' + b.d + '&n=' + encodeURIComponent((b.en || b.n).replace(/\s+/g, '_')))" :style="{ borderLeftColor: getProvinceStyle(b.pid || '', 'light').color }">
            <div class="building-card-header" :style="{ background: getProvinceStyle(b.pid || '', 'light').bgColor }">
              <div class="building-card-header-left">
                <div class="building-card__province-icon" :style="{ color: getProvinceStyle(b.pid || '', 'light').color }">{{ getProvinceStyle(b.pid || '', 'light').icon }}</div>
                <div class="building-card__district">{{ b.dn }}</div>
              </div>
            </div>
            <div class="building-card__body">
              <h3 class="building-title">{{ getDisplayName(b) }}</h3>
              <div class="building-meta"><span>📅 {{ b.e }}</span></div>
              <p class="building-desc">{{ truncateText(b.desc, 60) }}</p>
            </div>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>