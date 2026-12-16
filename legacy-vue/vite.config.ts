import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    // 数据 API 中间件：dev 模式下实时读取 Markdown 数据源
    // (由 scripts/data-server.mjs 注入，见 vite.config 的 server 配置)
  },
  build: {
    target: 'es2020',
    rollupOptions: {
      output: {
        manualChunks: {
          leaflet: ['leaflet', 'leaflet.markercluster'],
        },
      },
    },
  },
});