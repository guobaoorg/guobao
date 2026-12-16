<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRoute } from 'vue-router';
import { state, t } from '../i18n';
import { getAllTags, hasAllTagsCache, initMeta, loadProvinces, getProvinceMeta, getCacheStats } from '../services/data';
import { getTagStyle, getTagCategory, tagCategories } from '../config';

const route = useRoute();
const tags = ref<Array<{ name: string; count: number }>>([]);
const loading = ref(true);

const activeCategory = computed(() => (route.query.cat as string) || null);

const grouped = computed(() => {
  const groups: Record<string, Array<{ name: string; count: number }>> = {};
  const uncategorized: Array<{ name: string; count: number }> = [];
  for (const tag of tags.value) {
    const cat = getTagCategory(tag.name);
    if (cat) (groups[cat.id] || (groups[cat.id] = [])).push(tag);
    else uncategorized.push(tag);
  }
  const allGroups = tagCategories
    .map((c) => ({ ...c, name: state.lang === 'en' && c.nameEn ? c.nameEn : c.name, tags: groups[c.id] || [] }))
    .filter((g) => g.tags.length > 0);
  if (uncategorized.length) allGroups.push({ id: 'other', icon: '🔭', name: t('tag.other'), nameEn: 'Other', tags: uncategorized });
  return allGroups;
});

const displayGroups = computed(() => activeCategory.value ? grouped.value.filter((g) => g.id === activeCategory.value) : grouped.value);

const maxCount = computed(() => Math.max(...tags.value.map((x) => x.count), 1));
const minCount = computed(() => Math.min(...tags.value.map((x) => x.count), 0));

onMounted(async () => {
  await initMeta(state.lang);
  if (hasAllTagsCache()) {
    tags.value = getAllTags();
    loading.value = false;
    return;
  }
  const provinceIds = getProvinceMeta()?.provinces?.map((p) => p.id) || [];
  if (getCacheStats().loaded === 0) await loadProvinces(provinceIds, state.lang);
  tags.value = getAllTags() || [];
  loading.value = false;
});

function tagFontSize(count: number): string {
  if (minCount.value === maxCount.value) return '13px';
  return (12 + ((count - minCount.value) / (maxCount.value - minCount.value)) * 6) + 'px';
}
</script>

<template>
  <div class="container">
    <div class="loading" v-if="loading">
      <div class="loading__icon">🏷️</div>
      <div>{{ t('tag.loading') }}</div>
    </div>
    <template v-else>
      <div class="tag-filter">
        <router-link to="/tags" class="trail-filter-btn" :class="{ active: !activeCategory }">{{ t('trail.filterAll') }}</router-link>
        <router-link v-for="g in grouped" :key="g.id" :to="'/tags?cat=' + g.id" class="trail-filter-btn" :class="{ active: activeCategory === g.id }">
          <span>{{ g.icon }}</span> {{ g.name }}
        </router-link>
      </div>
      <div class="tag-categories">
        <div v-for="g in displayGroups" :key="g.id" class="tag-category">
          <div class="tag-category__header">
            <span class="tag-category__icon">{{ g.icon }}</span>
            <span class="tag-category__name">{{ g.name }}</span>
            <span class="tag-category__count">{{ g.tags.length }}{{ t('tag.count') }}</span>
          </div>
          <div class="tags-cloud-modern">
            <span v-for="(tag, idx) in g.tags" :key="tag.name" class="tag-modern" @click="$router.push('/tag?name=' + encodeURIComponent(tag.name))" :style="{ fontSize: tagFontSize(tag.count), background: getTagStyle(tag.name, idx, 'light').bg, color: getTagStyle(tag.name, idx, 'light').color, border: '1px solid ' + getTagStyle(tag.name, idx, 'light').color + '30' }">
              <span class="tag-modern-icon">{{ getTagStyle(tag.name, idx, 'light').icon }}</span>
              <span class="tag-modern-name">{{ tag.name }}</span>
              <span class="tag-modern-count" :style="{ background: getTagStyle(tag.name, idx, 'light').color + '20' }">{{ tag.count }}</span>
            </span>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>