// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  site: process.env.SITE_URL || 'https://guobao.org',
  // i18n：中文默认根路径，英文 /en/ 前缀
  i18n: {
    locales: ['zh', 'en'],
    defaultLocale: 'zh',
    // 中文不加前缀（根路径），英文加 /en/ 前缀
    routing: {
      prefixDefaultLocale: false,
    },
  },
  // 静态站点生成（SSG）
  output: 'static',
  integrations: [sitemap()],
  // 构建优化：directory 模式（URL 为干净的目录式 /relics/ /relics/xxx/，SEO 友好）
  build: {
    format: 'directory',
  },
  // 开发服务器
  devToolbar: {
    enabled: false,
  },
});