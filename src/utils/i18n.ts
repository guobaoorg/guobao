// ============================================================
// 国宝地图 · 双语 i18n（Astro 版，框架无关）
// 从旧站 i18n.js 移植，导航项适配新分站体系
// ============================================================

export type Lang = 'zh' | 'en';

export const strings = {
  zh: {
    // 站点名称
    site: {
      name: '国宝地图',
      nameEn: 'Guobao Map',
      slogan: '开图寻往迹，揽胜阅千秋',
    },
    // 主导航（适配新分站体系）
    nav: {
      home: '首页',
      map: '地图',
      sites: '古建',
      relics: '文物',
      nature: '自然',
      craft: '非遗',
      search: '搜索',
      provinces: '省份',
      trail: '足迹',
      tags: '标签',
    },
    // 分站入口卡片
    portals: {
      sites: '国宝建筑',
      sitesDesc: '全国重点文物保护单位、世界遗产、考古遗址',
      relics: '国宝文物',
      relicsDesc: '禁止出境文物、博物馆镇馆之宝、可移动文物精粹',
      nature: '国宝自然',
      natureDesc: '大熊猫、古树名木、国家公园、世界自然遗产',
      craft: '国宝技艺',
      craftDesc: '传统技艺、表演艺术、非遗精粹',
    },
    breadcrumb: {
      home: '🏠 首页',
    },
    common: {
      loading: '正在加载...',
      loadingIcon: '🔄',
      noData: '暂无数据',
      pageNotFound: '页面未找到',
      viewDetail: '查看详情 →',
      learnMore: '了解更多 ↗',
      langSwitch: 'English',
      themeToggle: '切换主题',
      menuToggle: '展开菜单',
    },
    footer: {
      copyright: '©{year} 国宝地图 guobao.org',
      slogan: '开图寻往迹，揽胜阅千秋',
    },
    meta: {
      pageTitle: '国宝地图：全国重点文物保护单位查询与文化遗产地图 guobao.org',
      description:
        '国宝地图（guobao.org）收录全国34个省级行政区5000+处全国重点文物保护单位，涵盖国宝建筑、国宝文物、国宝自然、国宝技艺四大主题，探索中国文化遗产的数字化平台。',
    },
  },
  en: {
    site: {
      name: 'Guobao Map',
      nameEn: 'Guobao Map',
      slogan: 'Trace the past, behold a thousand autumns',
    },
    nav: {
      home: 'Home',
      map: 'Map',
      sites: 'Sites',
      relics: 'Relics',
      nature: 'Nature',
      craft: 'Craft',
      search: 'Search',
      provinces: 'Provinces',
      trail: 'Trails',
      tags: 'Tags',
    },
    portals: {
      sites: 'Heritage Sites',
      sitesDesc: 'National key cultural heritage sites, World Heritage, archaeological ruins',
      relics: 'Artifacts',
      relicsDesc: 'Relics forbidden from export, museum masterpieces, movable heritage',
      nature: 'Nature',
      natureDesc: 'Giant pandas, ancient trees, national parks, World Natural Heritage',
      craft: 'Craft',
      craftDesc: 'Traditional crafts, performing arts, intangible cultural heritage',
    },
    breadcrumb: {
      home: '🏠 Home',
    },
    common: {
      loading: 'Loading...',
      loadingIcon: '🔄',
      noData: 'No data',
      pageNotFound: 'Page Not Found',
      viewDetail: 'View Details →',
      learnMore: 'Learn More ↗',
      langSwitch: '中文',
      themeToggle: 'Toggle theme',
      menuToggle: 'Open menu',
    },
    footer: {
      copyright: '©{year} Guobao Map guobao.org',
      slogan: "Trace the past, behold a thousand autumns",
    },
    meta: {
      pageTitle: 'Guobao Map - National Cultural Heritage Sites of China',
      description:
        'Guobao Map features 5000+ National Key Cultural Heritage Sites across China, covering heritage sites, artifacts, nature and traditional crafts. Explore China\'s cultural heritage digitally.',
    },
  },
} as const;

/**
 * 取词：t('nav.home') 或 t('nav.home', 'en')
 * 支持点路径，缺词时回退到 key 本身
 */
export function t(key: string, lang: Lang = 'zh'): string {
  const parts = key.split('.');
  let obj: any = (strings as any)[lang] || (strings as any).zh;
  for (const p of parts) {
    if (obj == null || typeof obj !== 'object' || !(p in obj)) return key;
    obj = obj[p];
  }
  return typeof obj === 'string' ? obj : key;
}

/** 语言检测：URL /en/ 前缀 → en，否则 zh */
export function detectLangFromPath(pathname: string): Lang {
  return pathname.startsWith('/en') || pathname === '/en' ? 'en' : 'zh';
}

/** 从 Astro URL 对象提取语言（供页面使用） */
export function getLangFromUrl(url: URL): Lang {
  return detectLangFromPath(url.pathname);
}

/** 取词函数（绑定语言，供页面使用）：tr('nav.home') */
export function useTranslations(lang: Lang) {
  return function t(key: string): string {
    return stringsTranslate(key, lang);
  };
}

function stringsTranslate(key: string, lang: Lang): string {
  const parts = key.split('.');
  let obj: any = (strings as any)[lang] || (strings as any).zh;
  for (const p of parts) {
    if (obj == null || typeof obj !== 'object' || !(p in obj)) return key;
    obj = obj[p];
  }
  return typeof obj === 'string' ? obj : key;
}

/** 构建当前语言下的链接（自动处理 /en/ 前缀） */
export function localePath(path: string, lang: Lang): string {
  if (lang === 'en') {
    // 英文加 /en 前缀
    return path === '/' ? '/en' : `/en${path === '' ? '' : path}`;
  }
  // 中文默认根路径
  return path === '' ? '/' : path;
}