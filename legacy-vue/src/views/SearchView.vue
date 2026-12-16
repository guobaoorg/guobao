<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { state, t } from '../i18n';
import { getAllBuildings, fuzzySearch, fieldToI18n, initMeta, getProvinceMeta, loadProvinces, getCacheStats } from '../services/data';
import { getDisplayName, truncateText, generateBuildingUrl } from '../utils';
import { getProvinceStyle } from '../config';
import type { Building } from '../types';

const query = ref('');
const results = ref<Array<Building & { matchReasons?: string[] }>>([]);
const searched = ref(false);
let debounce: ReturnType<typeof setTimeout> | null = null;

onMounted(async () => {
  await initMeta(state.lang);
  // 后台预加载省份数据
  const provinceIds = getProvinceMeta()?.provinces?.map((p) => p.id) || [];
  if (getCacheStats().loaded === 0) {
    loadProvinces(provinceIds, state.lang).then(() => {
      if (query.value.trim()) runSearch(query.value.trim());
    });
  }
});

function runSearch(q: string) {
  if (!q) { results.value = []; searched.value = false; return; }
  results.value = fuzzySearch(getAllBuildings(), q, ['n', 'en', 'cn', 'e', 't', 'dn', 'g', 'desc', 'hist', 'arch', 'feat']);
  searched.value = true;
}

function onInput() {
  if (debounce) clearTimeout(debounce);
  debounce = setTimeout(() => runSearch(query.value.trim()), 200);
}

function matchReasonLabel(reason: string): string {
  return t(fieldToI18n[reason] || reason);
}
</script>

<template>
  <div class="container">
    <div class="search-page">
      <div class="search__input-wrapper">
        <input type="text" class="search__input" :placeholder="t('search.placeholder')" v-model="query" @input="onInput" autocomplete="off" autofocus>
        <button class="search__clear" v-if="query" @click="query = ''; results = []; searched = false;">×</button>
      </div>
      <div class="search-page-results">
        <div class="search__hint" v-if="!searched && !query"><p>{{ t('search.hint') }}</p></div>
        <div class="search__empty" v-else-if="searched && results.length === 0">
          <div class="search__empty-icon">🔍</div>
          <div class="search__empty-title">{{ t('search.noResults') }}</div>
          <p>{{ t('search.tryOther') }}</p>
        </div>
        <template v-else-if="searched">
          <div class="search__results-count">{{ t('search.found') }} <strong>{{ results.length }}</strong> {{ t('search.relatedBuildings') }} <span class="search__query-text">"{{ query }}"</span></div>
          <div class="building-grid">
            <div v-for="b in results" :key="b.n + b.d" class="building-card" @click="$router.push(generateBuildingUrl(b).replace(/^\//, ''))" :style="{ borderLeftColor: getProvinceStyle(b.pid || '', 'light').color }">
              <div class="building-card-header" :style="{ background: getProvinceStyle(b.pid || '', 'light').bgColor }">
                <div class="building-card-header-left">
                  <div class="building-card__province-icon" :style="{ color: getProvinceStyle(b.pid || '', 'light').color }">{{ getProvinceStyle(b.pid || '', 'light').icon }}</div>
                  <div class="building-card__district">{{ b.dn }}</div>
                </div>
              </div>
              <div class="building-card__body">
                <h3 class="building-title">{{ getDisplayName(b) }}</h3>
                <div class="building-card__match-reasons" v-if="b.matchReasons?.length">
                  <span class="building-card__match-reason" v-for="r in b.matchReasons" :key="r">{{ matchReasonLabel(r) }}</span>
                </div>
                <div class="building-meta"><span>📅 {{ b.e }}</span><span>{{ truncateText(b.t, 12) }}</span></div>
                <p class="building-desc">{{ truncateText(b.desc, 60) }}</p>
              </div>
            </div>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>