<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { state, t } from '../i18n';
import { getTrailRegistry } from '../services/data';
import { getTrailTypeLabel, darkenHexBg } from '../config';

const route = useRoute();
const registry = computed(() => getTrailRegistry() || []);
const typeFilter = computed(() => (route.query.type as string) || null);
const filtered = computed(() => typeFilter.value ? registry.value.filter((tr) => tr.type === typeFilter.value) : registry.value);
const isDark = computed(() => document.documentElement.getAttribute('data-theme') === 'dark');
</script>

<template>
  <div class="container">
    <p style="color: var(--text-secondary); margin-bottom: 0.5rem;">{{ t('trail.description') }}</p>
    <div style="display: flex; gap: 0.5rem; margin-bottom: 0.75rem; flex-wrap: wrap;">
      <router-link to="/trail" class="trail-filter-btn" :class="{ active: !typeFilter }">{{ t('trail.filterAll') }}</router-link>
      <router-link v-for="type in ['game', 'novel', 'journal', 'drama', 'history', 'cross']" :key="type" :to="'/trail?type=' + type" class="trail-filter-btn" :class="{ active: typeFilter === type }">{{ getTrailTypeLabel(type, state.lang) }}</router-link>
    </div>
    <div class="topics-grid">
      <div v-for="trail in filtered" :key="trail.id" class="topic-card" @click="$router.push('/trail/' + trail.id)" :style="{ borderLeftColor: trail.color }">
        <div class="topic-card-icon" :style="{ background: isDark ? darkenHexBg(trail.bgColor) : (trail.bgColor || '#f0f0f0'), color: trail.color || '#666' }">{{ trail.icon }}</div>
        <div class="topic-card-content">
          <div class="topic-card-title">{{ trail.title }}</div>
          <div class="topic-card-subtitle">{{ getTrailTypeLabel(trail.type, state.lang) }} · {{ trail.subtitle }}</div>
          <div class="topic-card-desc">{{ trail.description }}</div>
        </div>
      </div>
    </div>
  </div>
</template>