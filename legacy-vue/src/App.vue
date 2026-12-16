<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import { useRoute } from 'vue-router';
import { state, t, setLang } from './i18n';
import { initMeta, getProvinceMeta } from './services/data';

const route = useRoute();

// 主题
const theme = ref<'light' | 'dark'>('light');
const toggleTheme = () => {
  theme.value = theme.value === 'light' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', theme.value);
  try { localStorage.setItem('theme', theme.value); } catch { /* */ }
};

// 移动端菜单
const menuOpen = ref(false);
const toggleMenu = () => { menuOpen.value = !menuOpen.value; };
const closeMenu = () => { menuOpen.value = false; };

// 导航高亮
const currentNav = computed(() => {
  const path = route.path;
  if (path.startsWith('/trail')) return 'trail';
  if (path.startsWith('/province')) return 'provinces';
  if (path.startsWith('/tag')) return 'tags';
  if (path.startsWith('/quiz')) return 'quiz';
  if (path.startsWith('/search')) return 'search';
  return 'map';
});

// 面包屑（由子页面通过 provide/inject 或 route meta 提供，这里简化处理）
const breadcrumbs = computed(() => {
  const name = route.name as string;
  if (!name || name === 'map') return [];
  const map: Record<string, string> = {
    trail: '👣 ' + t('trail.title'),
    'trail-detail': '👣 ' + t('trail.title'),
    provinces: '🏞️ ' + t('province.title'),
    province: '🏞️ ' + t('province.title'),
    city: '🏞️ ' + t('province.title'),
    building: '🏛️ ' + t('building.title'),
    tags: '🏷️ ' + t('tag.title'),
    tag: '🏷️ ' + t('tag.title'),
    search: '🔍 ' + t('search.title'),
    quiz: '🗝️ ' + t('quiz.title'),
  };
  return [{ name: '🏠 ' + t('breadcrumb.home'), href: '/map' }, { name: map[name] || name, href: '' }];
});

// 反馈弹窗
const feedbackOpen = ref(false);
const feedbackForm = ref<HTMLFormElement | null>(null);
const feedbackSuccess = ref(false);
const submitting = ref(false);

const openFeedback = () => { feedbackOpen.value = true; feedbackSuccess.value = false; submitting.value = false; };
const closeFeedback = () => { feedbackOpen.value = false; };

const submitFeedback = async () => {
  if (!feedbackForm.value) return;
  submitting.value = true;
  try {
    const formData = new FormData(feedbackForm.value);
    await fetch('https://silentforms.com/api/submit', { method: 'POST', body: formData, mode: 'no-cors' });
    feedbackSuccess.value = true;
    setTimeout(closeFeedback, 1500);
  } catch {
    alert(t('building.feedbackError'));
  } finally {
    submitting.value = false;
  }
};

// ESC 关闭反馈弹窗
const onKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && feedbackOpen.value) closeFeedback();
};

// 初始化
onMounted(() => {
  try {
    const saved = localStorage.getItem('theme');
    if (saved === 'dark' || saved === 'light') theme.value = saved;
  } catch { /* */ }
  document.documentElement.setAttribute('data-theme', theme.value);
  initMeta(state.lang);
  document.addEventListener('keydown', onKeydown);
});

onUnmounted(() => {
  document.removeEventListener('keydown', onKeydown);
});

// 语言切换
const toggleLang = () => {
  setLang(state.lang === 'en' ? 'zh' : 'en');
  // 重新加载元数据（语言相关）
  initMeta(state.lang);
  window.location.reload();
};

watch(() => route.path, () => { closeMenu(); });
</script>

<template>
  <header class="site-header">
    <div class="header__inner">
      <router-link to="/map" class="site-logo" @click="closeMenu">
        <span class="site-logo__icon" aria-hidden="true">🐲</span>
        <span class="site-logo__text">{{ t('meta.logoText') }}</span>
      </router-link>
      <nav class="nav-menu" :class="{ active: menuOpen }" aria-label="主导航">
        <router-link to="/map" class="nav-menu__link" :class="{ active: currentNav === 'map' }">🗺️ {{ t('nav.map') }}</router-link>
        <router-link to="/trail" class="nav-menu__link" :class="{ active: currentNav === 'trail' }">👣 {{ t('nav.trail') }}</router-link>
        <router-link to="/provinces" class="nav-menu__link" :class="{ active: currentNav === 'provinces' }">🏞️ {{ t('nav.provinces') }}</router-link>
        <router-link to="/tags" class="nav-menu__link" :class="{ active: currentNav === 'tags' }">🏷️ {{ t('nav.tags') }}</router-link>
        <router-link to="/quiz" class="nav-menu__link" :class="{ active: currentNav === 'quiz' }">🗝️ {{ t('nav.quiz') }}</router-link>
        <router-link to="/search" class="nav-menu__link" :class="{ active: currentNav === 'search' }">🔍 {{ t('nav.search') }}</router-link>
      </nav>
      <div class="nav-backdrop" :class="{ active: menuOpen }" @click="closeMenu"></div>
      <div class="header__actions">
        <button class="lang-toggle" :aria-label="t('meta.langAria')" @click="toggleLang">{{ t('meta.langLabel') }}</button>
        <button class="theme-toggle" aria-label="切换主题" @click="toggleTheme">🌓</button>
        <button class="nav-toggle" aria-label="展开菜单" @click="toggleMenu">☰</button>
      </div>
    </div>
  </header>

  <nav class="breadcrumb" aria-label="面包屑导航" v-if="breadcrumbs.length">
    <div class="breadcrumb__inner">
      <ol>
        <li v-for="(item, i) in breadcrumbs" :key="i" :class="{ active: i === breadcrumbs.length - 1 }">
          <router-link v-if="item.href && i < breadcrumbs.length - 1" :to="item.href">{{ item.name }}</router-link>
          <span v-else>{{ item.name }}</span>
        </li>
      </ol>
    </div>
  </nav>

  <main id="mainContent">
    <router-view v-slot="{ Component }">
      <keep-alive :include="['MapView']">
        <component :is="Component" />
      </keep-alive>
    </router-view>
  </main>

  <footer class="site-footer">
    <div class="site-footer__inner">
      <p>©{{ new Date().getFullYear() }} {{ t('meta.footerText').replace('{year}', '') }}</p>
    </div>
  </footer>

  <!-- 移动端底部导航 -->
  <nav class="mobile-tab-bar" aria-label="底部导航">
    <div class="mobile-tab-bar__inner">
      <router-link to="/map" class="mobile-tab-bar__item" :class="{ active: currentNav === 'map' }">
        <span class="mobile-tab-bar__icon">🗺️</span>
        <span class="mobile-tab-bar__label">{{ t('nav.map') }}</span>
      </router-link>
      <router-link to="/trail" class="mobile-tab-bar__item" :class="{ active: currentNav === 'trail' }">
        <span class="mobile-tab-bar__icon">👣</span>
        <span class="mobile-tab-bar__label">{{ t('nav.trail') }}</span>
      </router-link>
      <router-link to="/provinces" class="mobile-tab-bar__item" :class="{ active: currentNav === 'provinces' }">
        <span class="mobile-tab-bar__icon">🏞️</span>
        <span class="mobile-tab-bar__label">{{ t('nav.provinces') }}</span>
      </router-link>
      <router-link to="/tags" class="mobile-tab-bar__item" :class="{ active: currentNav === 'tags' }">
        <span class="mobile-tab-bar__icon">🏷️</span>
        <span class="mobile-tab-bar__label">{{ t('nav.tags') }}</span>
      </router-link>
      <router-link to="/quiz" class="mobile-tab-bar__item" :class="{ active: currentNav === 'quiz' }">
        <span class="mobile-tab-bar__icon">🗝️</span>
        <span class="mobile-tab-bar__label">{{ t('nav.quiz') }}</span>
      </router-link>
      <router-link to="/search" class="mobile-tab-bar__item" :class="{ active: currentNav === 'search' }">
        <span class="mobile-tab-bar__icon">🔍</span>
        <span class="mobile-tab-bar__label">{{ t('nav.search') }}</span>
      </router-link>
    </div>
  </nav>

  <!-- 反馈弹窗 -->
  <div class="feedback-modal" :class="{ active: feedbackOpen }" role="dialog" aria-label="反馈表单" v-if="feedbackOpen">
    <div class="feedback-modal__overlay" @click="closeFeedback"></div>
    <div class="feedback-modal__content">
      <button class="feedback-modal__close" aria-label="关闭" @click="closeFeedback">&times;</button>
      <h2 class="feedback-modal__title">{{ t('building.feedbackTitle') }}</h2>
      <form ref="feedbackForm" class="feedback-form" @submit.prevent="submitFeedback" v-if="!feedbackSuccess">
        <input type="text" name="honeypot" style="display:none">
        <div class="feedback-form__group">
          <label for="feedbackName">{{ t('building.feedbackName') }}</label>
          <input type="text" id="feedbackName" name="name">
        </div>
        <div class="feedback-form__group">
          <label for="feedbackEmail">{{ t('building.feedbackEmail') }}</label>
          <input type="email" id="feedbackEmail" name="email">
        </div>
        <div class="feedback-form__group">
          <label for="feedbackMessage">{{ t('building.feedbackMessage') }} <span class="required">*</span></label>
          <textarea id="feedbackMessage" name="message" rows="4" required></textarea>
        </div>
        <button type="submit" class="feedback-form__submit" :disabled="submitting">
          {{ submitting ? t('common.submitting') : t('building.feedbackSubmit') }}
        </button>
      </form>
      <div class="feedback-form__success" v-else>{{ t('building.feedbackThanks') }}</div>
    </div>
  </div>
</template>

<style>
/* 反馈弹窗样式（全局） */
.feedback-modal { position: fixed; inset: 0; z-index: 2000; display: none; }
.feedback-modal.active { display: block; }
.feedback-modal__overlay { position: absolute; inset: 0; background: rgba(0,0,0,.4); }
.feedback-modal__content {
  position: relative; max-width: 420px; margin: 10vh auto 0; background: var(--bg-card);
  border-radius: var(--radius-lg); padding: 1.25rem; box-shadow: var(--shadow-lg);
}
.feedback-modal__close {
  position: absolute; top: 0.5rem; right: 0.75rem; border: none; background: none;
  font-size: 1.5rem; color: var(--text-muted); cursor: pointer;
}
.feedback-modal__title { font-size: 1.125rem; font-weight: 700; margin: 0 0 0.75rem; }
.feedback-form__group { margin-bottom: 0.75rem; }
.feedback-form__group label { display: block; font-size: 0.8125rem; color: var(--text-secondary); margin-bottom: 0.25rem; }
.feedback-form__group input, .feedback-form__group textarea {
  width: 100%; padding: 0.5rem 0.625rem; border: 1px solid var(--border-color);
  border-radius: var(--radius-sm); background: var(--bg-input); color: var(--text-primary); font-size: 0.875rem;
}
.feedback-form__group input:focus, .feedback-form__group textarea:focus { outline: none; border-color: var(--accent-color); }
.required { color: var(--accent-color); }
.feedback-form__submit {
  width: 100%; padding: 0.625rem; border: none; border-radius: var(--radius-sm);
  background: var(--accent-color); color: #fff; font-size: 0.875rem; font-weight: 600; cursor: pointer;
}
.feedback-form__submit:hover { background: var(--accent-hover); }
.feedback-form__success { text-align: center; padding: 1.5rem 0; font-size: 1rem; color: #27ae60; font-weight: 600; }
</style>