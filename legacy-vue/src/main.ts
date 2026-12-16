import { createApp } from 'vue';
import { createRouter, createWebHistory } from 'vue-router';
import App from './App.vue';
import { setupI18n } from './i18n';

// 路由：保持旧版 ?page= 语义，使用 history 模式 + 查询参数兼容
const routes = [
  { path: '/', redirect: '/map' },
  { path: '/map', component: () => import('./views/MapView.vue') },
  { path: '/trail', component: () => import('./views/TrailView.vue') },
  { path: '/trail/:id', component: () => import('./views/TrailDetailView.vue') },
  { path: '/provinces', component: () => import('./views/ProvincesView.vue') },
  { path: '/province/:id', component: () => import('./views/ProvinceView.vue') },
  { path: '/city/:code', component: () => import('./views/CityView.vue') },
  { path: '/building', component: () => import('./views/BuildingView.vue') },
  { path: '/tags', component: () => import('./views/TagsView.vue') },
  { path: '/tag', component: () => import('./views/TagView.vue') },
  { path: '/search', component: () => import('./views/SearchView.vue') },
  { path: '/quiz', component: () => import('./views/QuizView.vue') },
  { path: '/:pathMatch(.*)*', component: () => import('./views/NotFoundView.vue') },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
});

const app = createApp(App);
setupI18n(app);
app.use(router);
app.mount('#app');