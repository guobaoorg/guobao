// ============================================================
// 地图页外壳（SSR + 客户端共用）
// 抽成纯函数后由 map.astro 首屏直出，海报即首屏 LCP 元素，
// 不必等 map.ts 下载执行后再插入，显著降低移动端 LCP。
// 依赖 config.ts 纯常量，无浏览器 API。
// ============================================================
import { buildingCategories, getCategoryLabel } from './config';

export interface MapThemeDef {
  key: string; // sites/relics/nature/craft/all
  label: [string, string];
  icon: string; // sprite 图标名（不含 i- 前缀）
  color: string;
}

export const MAP_THEMES: MapThemeDef[] = [
  { key: 'all', label: ['全部', 'All'], icon: 'explore', color: '#555' },
  { key: 'sites', label: ['建筑', 'Sites'], icon: 'building', color: '#B22222' },
  { key: 'relics', label: ['文物', 'Relics'], icon: 'relic', color: '#8B4513' },
  { key: 'nature', label: ['自然', 'Nature'], icon: 'nature', color: '#2E7D32' },
  { key: 'craft', label: ['技艺', 'Craft'], icon: 'craft', color: '#6A1B9A' },
];

const iconSvg = (name: string) =>
  `<svg class="icon" aria-hidden="true"><use href="/icons/sprite.svg#i-${name}"></use></svg>`;

/** 生成地图页完整外壳；客户端已有 SSR 外壳时不再重建 */
export function renderMapShell(lang: 'zh' | 'en', compact = false, activeTheme = 'sites'): string {
  const t = (zh: string, en: string) => (lang === 'zh' ? zh : en);

  const themeButtons = MAP_THEMES.map((th) => {
    const active = th.key === activeTheme;
    return `<button type="button" class="map__theme-btn${active ? ' active' : ''}" data-theme="${th.key}" aria-pressed="${active}" style="--theme-color:${th.color};">
      <span class="map__theme-icon" aria-hidden="true">${iconSvg(th.icon)}</span>
      <span class="map__theme-label">${th.label[lang === 'zh' ? 0 : 1]}</span>
    </button>`;
  }).join('');

  const legendItems = Object.entries(buildingCategories)
    .map(([key, cat]: [string, any]) => {
      const label = getCategoryLabel(cat, lang);
      return `<button type="button" class="map__legend-item" data-cat="${key}" aria-pressed="false">
        <span class="map__legend-dot" aria-hidden="true" style="background:${cat.markerColor};"></span>
        <span class="map__legend-label">${cat.icon} ${label}</span>
      </button>`;
    })
    .join('');

  return `
    <div class="map-page${compact ? ' map-page--compact' : ''}">
      <div class="map__themes" id="mapThemes" role="group" aria-label="${t('主题图层', 'Theme layers')}">
        ${themeButtons}
        ${compact ? '' : `<button type="button" class="map__filter-toggle" id="mapFilterToggle" aria-expanded="false" aria-controls="mapTimeline mapLegend">
          ${iconSvg('filter')}<span>${t('筛选', 'Filters')}</span>
        </button>`}
      </div>
      ${compact ? '' : `
      <div class="map__timeline" id="mapTimeline" role="group" aria-label="${t('按年代筛选', 'Filter by era')}">
        <button type="button" class="era-timeline-all active" data-era="all" aria-pressed="true">${t('全部年代', 'All Eras')}</button>
        <div class="era-timeline-track" id="eraTimelineTrack"></div>
      </div>
      <div class="map__legend" id="mapLegend" role="group" aria-label="${t('类别图例', 'Category legend')}">
        <button type="button" class="map__legend-item active" data-cat="all" aria-pressed="true">
          <span class="map__legend-dot" aria-hidden="true" style="background:#666;"></span>
          <span class="map__legend-label">${t('全部分类', 'All Categories')}</span>
        </button>
        ${legendItems}
      </div>`}
      <div class="map__stats-bar" aria-live="polite">
        <div class="map__stats-inner">
          <div class="map__stat-item">
            <span class="map__stat-label" id="mapStatLabel">${t('国宝建筑', 'Heritage Sites')}</span>
            <span class="map__stat-num" id="mapStatTotal">0</span>
          </div>
        </div>
      </div>
      <div class="map__full-wrapper">
        <div id="mapFull" class="map__full" role="application" tabindex="0" aria-label="${t('国宝分布互动地图，使用方向键平移，加减键缩放', 'Interactive treasure map. Use arrow keys to pan and plus or minus keys to zoom.')}"></div>
        <img class="map__poster" src="/textures/map-poster-1280.webp" alt="" width="1280" height="620" decoding="async" fetchpriority="high" />
        <div class="map__progress-bar" id="mapProgressBar"><div class="map__progress-fill" id="mapProgressFill"></div></div>
      </div>

      <div class="sheet-backdrop" id="mapSheetBackdrop" hidden></div>
      <div class="sheet" id="mapSheet" role="dialog" aria-modal="true" aria-labelledby="mapSheetTitle" hidden>
        <div class="sheet__handle" aria-hidden="true"></div>
        <div class="sheet__head">
          <span class="map-sheet__badge" id="mapSheetBadge"></span>
          <button class="sheet__close" id="mapSheetClose" type="button" aria-label="${t('关闭', 'Close')}">${iconSvg('close')}</button>
        </div>
        <h2 class="map-sheet__title" id="mapSheetTitle"></h2>
        <p class="map-sheet__meta" id="mapSheetMeta"></p>
        <a class="map-sheet__link" id="mapSheetLink" href="#">${t('查看详情 →', 'View details →')}</a>
      </div>
    </div>`;
}