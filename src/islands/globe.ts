// ============================================================
// 首页 3D 卫星地球（Three.js + Esri World Imagery）
// - 全屏可旋转地球，空闲自动缓慢转动；支持拖拽、滚轮/双指缩放
// - 四主题 + 年代两层筛选，点位来自加密坐标文件（运行时解密）
// - 光点使用自定义 Shader 绘制，支持悬停提示与点击详情卡
// ============================================================
import * as THREE from 'three';
import { decryptCoordinates, buildGeoIndex } from '../utils/geo-decrypt';
import { eras, eraColors, getEarliestDynasty } from '../utils/config';

type ThemeKey = 'sites' | 'relics' | 'nature' | 'craft';
type Lang = 'zh' | 'en';

interface GlobeItem {
  id: string;
  name: string;
  nameEn?: string;
  era?: string;
  category?: string;
  province?: string;
  provinceName?: string;
  museum?: string;
  museumId?: string;
  collectionType?: string;
  city?: string;
  cityEn?: string;
  country?: string;
  countryEn?: string;
  distribution?: string;
  origin?: string;
  href: string;
}

export interface GlobeData {
  sites: GlobeItem[];
  relics: GlobeItem[];
  nature: GlobeItem[];
  craft: GlobeItem[];
}

interface ThemeMeta {
  key: ThemeKey;
  labelZh: string;
  labelEn: string;
  color: string;
  size: number;
  opacity: number;
}

interface PointEntry {
  item: GlobeItem;
  vector: THREE.Vector3;
  eraIdx: number;
}

interface ThemeState {
  points: THREE.Points;
  material: THREE.ShaderMaterial;
  entries: PointEntry[];
  counts: Map<string, number>;
  total: number;
}

const THEMES: Record<ThemeKey, ThemeMeta> = {
  sites: { key: 'sites', labelZh: '国宝建筑', labelEn: 'Heritage Sites', color: '#ff7a59', size: 0.0115, opacity: 0.95 },
  relics: { key: 'relics', labelZh: '国宝文物', labelEn: 'Artifacts', color: '#f2c66d', size: 0.018, opacity: 0.95 },
  nature: { key: 'nature', labelZh: '国宝自然', labelEn: 'Nature', color: '#5ee28f', size: 0.022, opacity: 0.95 },
  craft: { key: 'craft', labelZh: '国宝技艺', labelEn: 'Craft', color: '#b69cff', size: 0.019, opacity: 0.95 },
};

const THEME_KEYS: ThemeKey[] = ['sites', 'relics', 'nature', 'craft'];
const VISIBLE_ERAS = eras.filter((e: any) => e.timeline !== false);
const ERA_INDEX = new Map<string, number>(VISIBLE_ERAS.map((e: any, i: number) => [e.id, i]));
const ERA_NAME = new Map<string, { zh: string; en: string }>(VISIBLE_ERAS.map((e: any) => [e.id, { zh: e.name, en: e.nameEn || e.name }]));
const EARTH_RADIUS = 1;
const POINT_RADIUS = 1.012;
const INITIAL_LON = 104;
const INITIAL_LAT = 35;

function latLonToVector3(lat: number, lon: number, radius = EARTH_RADIUS): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

function spinForLongitude(lon: number): number {
  const p = latLonToVector3(0, lon, 1);
  return Math.atan2(-p.x, p.z);
}

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}

function escapeHtml(s: string): string {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export async function initGlobe(root: HTMLElement, data: GlobeData) {
  const lang: Lang = root.dataset.lang === 'en' ? 'en' : 'zh';
  const stage = root.querySelector<HTMLElement>('#globeStage');
  const loadingEl = root.querySelector<HTMLElement>('#globeLoading');
  const fallbackEl = root.querySelector<HTMLElement>('#globeFallback');
  const tooltip = root.querySelector<HTMLElement>('#globeTooltip');
  const popover = root.querySelector<HTMLElement>('#globePopover');
  if (!stage) return;

  const showFallback = () => {
    loadingEl?.classList.add('is-hidden');
    root.classList.add('globe-app--fallback');
    if (fallbackEl) fallbackEl.hidden = false;
  };

  // ---------- UI 状态 ----------
  let activeTheme: ThemeKey = 'sites';
  let activeEra = 'all';
  let pausedByPopover = false;

  const themeButtons = Array.from(root.querySelectorAll<HTMLButtonElement>('.globe-theme'));
  const eraRail = root.querySelector<HTMLElement>('#globeEraRail');
  const eraSelected = root.querySelector<HTMLElement>('#globeEraSelected');
  const eraHint = root.querySelector<HTMLElement>('#globeEraHint');
  const eraReset = root.querySelector<HTMLButtonElement>('#globeEraReset');
  const eraPrev = root.querySelector<HTMLButtonElement>('#globeEraPrev');
  const eraNext = root.querySelector<HTMLButtonElement>('#globeEraNext');
  const popoverClose = root.querySelector<HTMLButtonElement>('#globePopoverClose');

  const states: Partial<Record<ThemeKey, ThemeState>> = {};

  const unitText = () => (lang === 'zh' ? '处' : 'items');
  const themeLabel = (key: ThemeKey) => (lang === 'zh' ? THEMES[key].labelZh : THEMES[key].labelEn);
  const eraLabel = (id: string) => {
    if (id === 'all') return lang === 'zh' ? '全部年代' : 'All eras';
    if (ERA_NAME.has(id)) return ERA_NAME.get(id)![lang];
    const found = VISIBLE_ERAS.find((e: any) => e.id === id);
    return found ? (lang === 'zh' ? found.name : found.nameEn) : id;
  };

  // ---------- 初始化 WebGL ----------
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch (err) {
    console.error('WebGL 初始化失败', err);
    showFallback();
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x03060d, 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.domElement.className = 'globe-canvas';
  stage.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 300);
  camera.position.set(0, 0, 4);

  // 星空背景
  const makeStars = (count: number, radiusMin: number, radiusMax: number, size: number, opacity: number) => {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const r = radiusMin + Math.random() * (radiusMax - radiusMin);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xd6e5ff,
      size,
      sizeAttenuation: false,
      transparent: true,
      opacity,
      depthWrite: false,
    });
    return new THREE.Points(geo, mat);
  };
  const starsFar = makeStars(1600, 38, 85, 1.05, 0.55);
  const starsNear = makeStars(180, 30, 70, 1.8, 0.85);
  scene.add(starsFar, starsNear);

  // 地球（绕倾斜轴旋转）
  const globeTilt = new THREE.Group();
  const globeSpin = new THREE.Group();
  scene.add(globeTilt);
  globeTilt.add(globeSpin);

  const initialSpin = spinForLongitude(INITIAL_LON);
  globeSpin.rotation.y = initialSpin;
  globeTilt.rotation.x = THREE.MathUtils.degToRad(INITIAL_LAT);

  const earthGeo = new THREE.SphereGeometry(EARTH_RADIUS, 96, 64);
  const earthMat = new THREE.MeshPhongMaterial({
    color: 0xffffff,
    shininess: 6,
    specular: new THREE.Color(0x18202e),
  });
  const earth = new THREE.Mesh(earthGeo, earthMat);
  globeSpin.add(earth);

  const ambient = new THREE.AmbientLight(0xffffff, 1.25);
  const keyLight = new THREE.DirectionalLight(0xfff5e8, 2.1);
  keyLight.position.set(2.4, 1.8, 4.5);
  const rimLight = new THREE.DirectionalLight(0x5d8fff, 1.15);
  rimLight.position.set(-4.5, -1.5, -1.0);
  scene.add(ambient, keyLight, rimLight);

  // 大气层光晕
  const atmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(1.04, 64, 64),
    new THREE.ShaderMaterial({
      vertexShader: `
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        void main() {
          float intensity = pow(clamp(0.66 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 0.0, 1.0), 2.6);
          gl_FragColor = vec4(0.34, 0.64, 1.0, 1.0) * intensity * 0.95;
        }
      `,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    })
  );
  scene.add(atmosphere);

  // 计算合适距离，让整颗地球在任意屏幕比例下完整呈现
  const computeFitDistance = (aspect: number) => {
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const targetNdc = 0.92 * Math.min(1, aspect);
    const ang = Math.atan(targetNdc * tanHalf);
    return 1 / Math.sin(ang);
  };

  let fitDist = computeFitDistance(1);
  let zoomRatio = 1;
  let targetDist = fitDist;
  let currentDist = fitDist;
  const MIN_DIST = 1.72;
  let maxDist = fitDist * 1.3;

  const updateProjectionScale = () => {
    const halfFovTan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const scale = renderer.domElement.height / (2 * halfFovTan);
    for (const key of THEME_KEYS) {
      const st = states[key];
      if (st) st.material.uniforms.uScale.value = scale;
    }
  };

  const resize = () => {
    const w = root.clientWidth || window.innerWidth;
    const h = root.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const prevFit = fitDist;
    fitDist = computeFitDistance(camera.aspect);
    if (prevFit > 0) zoomRatio = targetDist / prevFit;
    maxDist = fitDist * 1.3;
    targetDist = clamp(fitDist * zoomRatio, MIN_DIST, maxDist);
    if (!userInteracted) currentDist = targetDist;
    updateProjectionScale();
  };

  // ---------- 纹理 + 坐标数据 ----------
  const textureLoader = new THREE.TextureLoader();
  const texturePromise = new Promise<THREE.Texture>((resolve, reject) => {
    textureLoader.load(
      '/textures/esri-world-imagery-4096.webp',
      (tex) => resolve(tex),
      undefined,
      (err) => reject(err)
    );
  });

  let geoIndex = new Map<string, { id: string; lng: number; lat: number }>();
  let siteIndex = new Map<string, { id: string; lng: number; lat: number }>();
  const coordsPromise = Promise.all([
    decryptCoordinates('/data/coordinates.enc.json').catch((e) => { console.warn('建筑坐标解密失败', e); return []; }),
    decryptCoordinates('/data/site-coordinates.enc.json').catch((e) => { console.warn('三站坐标解密失败', e); return []; }),
  ]).then(([a, b]) => {
    geoIndex = buildGeoIndex(a);
    siteIndex = buildGeoIndex(b);
  });

  try {
    const [texture] = await Promise.all([texturePromise, coordsPromise]);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    earthMat.map = texture;
    earthMat.needsUpdate = true;
  } catch (err) {
    console.error('地球纹理加载失败', err);
    showFallback();
    return;
  }

  // ---------- 点位（每主题一个 Points，Shader 按年代过滤） ----------
  const vertexShader = `
    uniform float uEraIndex;
    uniform float uTime;
    uniform float uScale;
    uniform float uSize;
    attribute float aSize;
    attribute float aEra;
    attribute float aPhase;
    varying float vAlpha;
    void main() {
      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      float visible = 1.0;
      if (uEraIndex >= 0.0 && abs(aEra - uEraIndex) > 0.5) visible = 0.0;
      float twinkle = 0.8 + 0.2 * sin(uTime * 1.7 + aPhase);
      gl_PointSize = visible * uSize * aSize * uScale / max(0.1, -mvPosition.z);
      vAlpha = visible * twinkle;
      gl_Position = projectionMatrix * mvPosition;
    }
  `;
  const fragmentShader = `
    uniform vec3 uColor;
    uniform float uOpacity;
    varying float vAlpha;
    void main() {
      vec2 c = gl_PointCoord - vec2(0.5);
      float d = length(c);
      if (d > 0.5 || vAlpha <= 0.001) discard;
      float core = smoothstep(0.18, 0.0, d);
      float halo = smoothstep(0.5, 0.06, d);
      float alpha = clamp((halo * 0.55 + core * 0.9) * vAlpha * uOpacity, 0.0, 1.0);
      vec3 col = mix(uColor, vec3(1.0, 0.98, 0.94), core * 0.42);
      gl_FragColor = vec4(col, alpha);
      #include <colorspace_fragment>
    }
  `;

  let totalPointsPlaced = 0;
  for (const key of THEME_KEYS) {
    const items = data[key] || [];
    const meta = THEMES[key];
    const positions: number[] = [];
    const sizes: number[] = [];
    const erasArr: number[] = [];
    const phases: number[] = [];
    const entries: PointEntry[] = [];
    const counts = new Map<string, number>();

    for (const item of items) {
      const coord = key === 'sites' ? geoIndex.get(item.id) : siteIndex.get(item.id);
      if (!coord || !isFinite(coord.lat) || !isFinite(coord.lng)) continue;
      const vec = latLonToVector3(coord.lat, coord.lng, POINT_RADIUS);
      let eraIdx = -1;
      let eraId: string | null = null;
      if (key === 'sites' || key === 'relics') {
        eraId = getEarliestDynasty(item.era);
        if (eraId && ERA_INDEX.has(eraId)) {
          eraIdx = ERA_INDEX.get(eraId)!;
          counts.set(eraId, (counts.get(eraId) || 0) + 1);
        }
      }
      positions.push(vec.x, vec.y, vec.z);
      const sizeRand = 0.78 + Math.random() * 0.44 + (key === 'sites' ? 0 : 0.18);
      sizes.push(sizeRand);
      erasArr.push(eraIdx);
      phases.push(Math.random() * Math.PI * 2);
      entries.push({ item, vector: vec, eraIdx });
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('aSize', new THREE.Float32BufferAttribute(sizes, 1));
    geometry.setAttribute('aEra', new THREE.Float32BufferAttribute(erasArr, 1));
    geometry.setAttribute('aPhase', new THREE.Float32BufferAttribute(phases, 1));

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(meta.color) },
        uOpacity: { value: meta.opacity },
        uEraIndex: { value: -1 },
        uTime: { value: 0 },
        uSize: { value: meta.size },
        uScale: { value: 1000 },
      },
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.NormalBlending,
    });

    const points = new THREE.Points(geometry, material);
    points.frustumCulled = false;
    points.renderOrder = 4;
    points.visible = key === 'sites';
    globeSpin.add(points);
    states[key] = { points, material, entries, counts, total: entries.length };
    totalPointsPlaced += entries.length;
  }

  // ---------- 初始尺寸 ----------
  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let autoRotate = !prefersReduced;
  let userInteracted = false;
  let lastInteraction = performance.now();
  resize();

  // ---------- 主题 / 年代 UI ----------
  const getActiveState = () => states[activeTheme];

  const updateThemeButtons = () => {
    themeButtons.forEach((btn) => {
      const isActive = btn.dataset.theme === activeTheme;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
    });
  };

  const updateEraUI = () => {
    const st = getActiveState();
    if (!st) return;
    const eraDisabled = activeTheme === 'nature' || activeTheme === 'craft';
    const total = st.total;
    const activeCount = activeEra === 'all' ? total : (st.counts.get(activeEra) || 0);

    if (eraSelected) {
      eraSelected.textContent = eraDisabled
        ? `${themeLabel(activeTheme)} · ${total.toLocaleString()} ${unitText()}`
        : `${eraLabel(activeEra)} · ${activeCount.toLocaleString()} ${unitText()}`;
    }
    if (eraHint) {
      eraHint.textContent = eraDisabled
        ? (lang === 'zh' ? '该主题按分布地展示，不设年代筛选' : 'Shown by location; no era filter for this theme')
        : (lang === 'zh' ? '拖动旋转 · 滚轮缩放 · 点击光点查看详情' : 'Drag to rotate · Scroll to zoom · Click a point');
    }
    if (eraRail) {
      const chips = Array.from(eraRail.querySelectorAll<HTMLButtonElement>('.globe-era__chip'));
      for (const chip of chips) {
        const eraId = chip.dataset.era || 'all';
        chip.classList.toggle('is-active', eraId === activeEra);
        chip.setAttribute('aria-pressed', String(eraId === activeEra));
        chip.disabled = eraDisabled && eraId !== 'all';
        chip.classList.toggle('is-disabled', eraDisabled && eraId !== 'all');
        const countEl = chip.querySelector<HTMLElement>('[data-era-count]');
        if (countEl) {
          const count = eraId === 'all' ? total : (st.counts.get(eraId) || 0);
          countEl.textContent = String(count);
          countEl.hidden = eraDisabled && eraId !== 'all';
        }
      }
    }
    if (eraReset) {
      eraReset.disabled = activeEra === 'all';
      eraReset.style.opacity = activeEra === 'all' ? '0.45' : '1';
    }
  };

  const applyEra = () => {
    const st = getActiveState();
    if (!st) return;
    const eraDisabled = activeTheme === 'nature' || activeTheme === 'craft';
    if (eraDisabled) activeEra = 'all';
    const idx = activeEra === 'all' || eraDisabled ? -1 : (ERA_INDEX.get(activeEra) ?? -1);
    st.material.uniforms.uEraIndex.value = idx;
    updateEraUI();
  };

  const setTheme = (key: ThemeKey) => {
    if (!THEMES[key] || key === activeTheme) return;
    activeTheme = key;
    activeEra = 'all';
    for (const k of THEME_KEYS) {
      const st = states[k];
      if (st) st.points.visible = k === key;
    }
    closePopover();
    hideTooltip();
    lastInteraction = performance.now();
    updateThemeButtons();
    applyEra();
  };

  themeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.theme as ThemeKey;
      if (key) setTheme(key);
    });
  });

  eraRail?.addEventListener('click', (e) => {
    const chip = (e.target as HTMLElement).closest<HTMLButtonElement>('.globe-era__chip');
    if (!chip || chip.disabled) return;
    const eraId = chip.dataset.era || 'all';
    activeEra = eraId;
    lastInteraction = performance.now();
    applyEra();
    chip.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  });

  eraReset?.addEventListener('click', () => {
    activeEra = 'all';
    lastInteraction = performance.now();
    applyEra();
    const allChip = eraRail?.querySelector<HTMLElement>('.globe-era__chip[data-era="all"]');
    allChip?.scrollIntoView({ inline: 'start', block: 'nearest', behavior: 'smooth' });
  });

  eraPrev?.addEventListener('click', () => eraRail?.scrollBy({ left: -320, behavior: 'smooth' }));
  eraNext?.addEventListener('click', () => eraRail?.scrollBy({ left: 320, behavior: 'smooth' }));
  eraRail?.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      e.preventDefault();
      eraRail.scrollLeft += e.deltaY;
    }
  }, { passive: false });

  // ---------- 悬停 / 弹窗 ----------
  const popoverTitle = popover?.querySelector<HTMLElement>('#globePopoverTitle');
  const popoverSubtitle = popover?.querySelector<HTMLElement>('#globePopoverSubtitle');
  const popoverBadge = popover?.querySelector<HTMLElement>('#globePopoverBadge');
  const popoverMeta = popover?.querySelector<HTMLElement>('#globePopoverMeta');
  const popoverLink = popover?.querySelector<HTMLAnchorElement>('#globePopoverLink');

  const closePopover = () => {
    pausedByPopover = false;
    if (!popover) return;
    popover.classList.remove('is-open');
    popover.setAttribute('aria-hidden', 'true');
  };
  const hideTooltip = () => {
    tooltip?.classList.remove('is-visible');
    renderer.domElement.style.cursor = '';
  };

  const openPopover = (entry: PointEntry, themeKey: ThemeKey) => {
    if (!popover) return;
    const st = states[themeKey];
    const eraDisabled = themeKey === 'nature' || themeKey === 'craft';
    const activeIdx = activeEra === 'all' || eraDisabled ? -1 : (ERA_INDEX.get(activeEra) ?? -1);
    const group = (st?.entries || []).filter((e) => {
      if (activeIdx >= 0 && e.eraIdx !== activeIdx) return false;
      return e.vector.distanceTo(entry.vector) < 0.0008;
    });
    const grouped = group.length > 1;
    const item = entry.item;
    const meta = THEMES[themeKey];
    const primary = lang === 'en' ? (item.nameEn || item.name) : item.name;
    const secondary = lang === 'en' ? item.name : (item.nameEn || '');
    if (popoverBadge) {
      const overseas = item.collectionType === 'overseas';
      const badgeLabel = themeKey === 'relics' && overseas
        ? (lang === 'zh' ? '国宝文物 · 海外馆藏' : 'Artifacts · Overseas Collection')
        : themeLabel(themeKey);
      popoverBadge.textContent = `${meta.key === 'sites' ? '🏛️' : meta.key === 'relics' ? '🏺' : meta.key === 'nature' ? '🌿' : '🎭'} ${badgeLabel}`;
      popoverBadge.style.color = meta.color;
      popoverBadge.style.borderColor = `${meta.color}55`;
      popoverBadge.style.background = `${meta.color}18`;
    }
    if (grouped) {
      const place = item.museum || (lang === 'en' ? (item.cityEn || item.city) : item.city) || primary;
      if (popoverTitle) popoverTitle.textContent = place;
      if (popoverSubtitle) {
        popoverSubtitle.textContent = lang === 'zh'
          ? `同址收藏 ${group.length} 件 · ${(meta.key === 'relics' && item.collectionType === 'overseas') ? (item.city || '') : (item.provinceName || '')}`.trim()
          : `${group.length} items at this location${item.city ? ` · ${item.cityEn || item.city}` : ''}`;
        popoverSubtitle.hidden = false;
      }
    } else {
      if (popoverTitle) popoverTitle.textContent = primary;
      if (popoverSubtitle) {
        popoverSubtitle.textContent = secondary && secondary !== primary ? secondary : '';
        popoverSubtitle.hidden = !secondary || secondary === primary;
      }
    }
    if (popoverMeta) {
      if (grouped) {
        popoverMeta.innerHTML = '';
        popoverMeta.hidden = true;
      } else {
        popoverMeta.hidden = false;
        const rows: [string, string][] = [];
        const eraText = item.era || '';
        if (eraText) rows.push([lang === 'zh' ? '年代' : 'Era', eraText]);
        if (item.category) rows.push([lang === 'zh' ? '类别' : 'Category', item.category]);
        if (item.provinceName) rows.push([lang === 'zh' ? '省份' : 'Province', item.provinceName]);
        if (item.museum) rows.push([lang === 'zh' ? '收藏' : 'Collection', item.museum]);
        const city = lang === 'en' ? (item.cityEn || item.city || '') : (item.city || '');
        const country = lang === 'en' ? (item.countryEn || item.country || '') : (item.country || '');
        if (item.collectionType === 'overseas' && (city || country)) {
          rows.push([lang === 'zh' ? '馆址' : 'Location', [city, country].filter(Boolean).join(' · ')]);
        }
        if (item.distribution) rows.push([lang === 'zh' ? '分布' : 'Range', item.distribution]);
        if (item.origin) rows.push([lang === 'zh' ? '发源地' : 'Origin', item.origin]);
        popoverMeta.innerHTML = rows
          .map(([k, v]) => `<div class="globe-popover__row"><dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd></div>`)
          .join('');
      }
    }
    let listEl = popover.querySelector<HTMLElement>('#globePopoverList');
    if (!listEl) {
      listEl = document.createElement('div');
      listEl.id = 'globePopoverList';
      listEl.className = 'globe-popover__list';
      popover.insertBefore(listEl, popoverLink || null);
    }
    if (grouped) {
      listEl.hidden = false;
      const sorted = [...group].sort((a, b) => {
        const an = lang === 'en' ? (a.item.nameEn || a.item.name) : a.item.name;
        const bn = lang === 'en' ? (b.item.nameEn || b.item.name) : b.item.name;
        return an.localeCompare(bn, lang === 'zh' ? 'zh-Hans-CN' : 'en');
      });
      listEl.innerHTML = sorted.map((e) => {
        const nm = lang === 'en' ? (e.item.nameEn || e.item.name) : e.item.name;
        const bits = [e.item.era, e.item.category].filter(Boolean).join(' · ');
        return `<a class="globe-popover__item" href="${escapeHtml(e.item.href)}"><span class="globe-popover__item-name">${escapeHtml(nm)}</span><span class="globe-popover__item-meta">${escapeHtml(bits)}</span></a>`;
      }).join('');
    } else {
      listEl.hidden = true;
      listEl.innerHTML = '';
    }
    if (popoverLink) {
      popoverLink.hidden = grouped;
      popoverLink.href = item.href;
      popoverLink.textContent = lang === 'zh' ? '查看详情 →' : 'View details →';
    }
    popover.classList.add('is-open');
    popover.setAttribute('aria-hidden', 'false');
    pausedByPopover = true;
    hideTooltip();
  };
  popoverClose?.addEventListener('click', closePopover);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closePopover();
  });

  // ---------- 拾取 ----------
  const projected = new THREE.Vector3();
  const worldVec = new THREE.Vector3();
  const pickPoint = (clientX: number, clientY: number): { entry: PointEntry; theme: ThemeKey; sx: number; sy: number } | null => {
    const st = getActiveState();
    if (!st || !st.points.visible) return null;
    const rect = stage.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const threshold = window.innerWidth <= 768 ? 22 : 16;
    const threshold2 = threshold * threshold;
    const eraDisabled = activeTheme === 'nature' || activeTheme === 'craft';
    const activeIdx = activeEra === 'all' || eraDisabled ? -1 : (ERA_INDEX.get(activeEra) ?? -1);
    st.points.updateWorldMatrix(true, false);
    const matrix = st.points.matrixWorld;
    let best: { entry: PointEntry; theme: ThemeKey; sx: number; sy: number } | null = null;
    let bestD2 = threshold2;
    for (const entry of st.entries) {
      if (activeIdx >= 0 && entry.eraIdx !== activeIdx) continue;
      worldVec.copy(entry.vector).applyMatrix4(matrix);
      if (worldVec.z <= 0.01) continue;
      projected.copy(worldVec).project(camera);
      const sx = (projected.x * 0.5 + 0.5) * rect.width;
      const sy = (-projected.y * 0.5 + 0.5) * rect.height;
      const d2 = (sx - x) * (sx - x) + (sy - y) * (sy - y);
      if (d2 < bestD2) {
        bestD2 = d2;
        best = { entry, theme: activeTheme, sx, sy };
      }
    }
    return best;
  };

  // ---------- 交互：拖拽、缩放、自动旋转 ----------
  const pointers = new Map<number, { x: number; y: number }>();
  let dragging = false;
  let moved = 0;
  let lastX = 0;
  let lastY = 0;
  let pinchDist = 0;
  let viewTween: { fromSpin: number; toSpin: number; fromTilt: number; toTilt: number; fromDist: number; toDist: number; start: number; duration: number } | null = null;

  const pointerDistance = () => {
    const pts = [...pointers.values()];
    if (pts.length < 2) return 0;
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  };

  const markInteraction = () => {
    lastInteraction = performance.now();
    userInteracted = true;
    viewTween = null;
  };

  const canvas = renderer.domElement;
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { canvas.setPointerCapture(e.pointerId); } catch {}
    if (pointers.size === 1) {
      dragging = true;
      moved = 0;
      lastX = e.clientX;
      lastY = e.clientY;
    } else if (pointers.size === 2) {
      dragging = false;
      pinchDist = pointerDistance();
    }
    lastInteraction = performance.now();
    hideTooltip();
  });

  let hoverRaf = 0;
  let lastMouse = { x: 0, y: 0 };
  canvas.addEventListener('pointermove', (e) => {
    const ptr = pointers.get(e.pointerId);
    if (ptr) {
      ptr.x = e.clientX;
      ptr.y = e.clientY;
    }
    if (pointers.size === 2) {
      const d = pointerDistance();
      if (pinchDist > 0 && d > 0) {
        targetDist = clamp(targetDist * (pinchDist / d), MIN_DIST, maxDist);
        zoomRatio = targetDist / fitDist;
        userInteracted = true;
        lastInteraction = performance.now();
      }
      pinchDist = d;
      return;
    }
    if (dragging && pointers.size === 1) {
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      globeSpin.rotation.y += dx * 0.0042;
      globeTilt.rotation.x = clamp(globeTilt.rotation.x + dy * 0.0042, -1.05, 1.15);
      markInteraction();
      return;
    }
    if (e.pointerType === 'mouse' && pointers.size === 0) {
      lastMouse = { x: e.clientX, y: e.clientY };
      if (!hoverRaf) {
        hoverRaf = requestAnimationFrame(() => {
          hoverRaf = 0;
          const hit = pickPoint(lastMouse.x, lastMouse.y);
          if (hit) {
            if (tooltip) {
              const title = lang === 'en' ? (hit.entry.item.nameEn || hit.entry.item.name) : hit.entry.item.name;
              tooltip.textContent = title;
              const rootRect = root.getBoundingClientRect();
              const rect = stage.getBoundingClientRect();
              const fx = ((hit.sx + rect.left - rootRect.left) / rootRect.width) * 100;
              const fy = ((hit.sy + rect.top - rootRect.top) / rootRect.height) * 100;
              tooltip.style.left = `${fx}%`;
              tooltip.style.top = `${fy}%`;
              tooltip.classList.add('is-visible');
            }
            canvas.style.cursor = 'pointer';
          } else {
            hideTooltip();
          }
        });
      }
    }
  });

  const endPointer = (e: PointerEvent) => {
    const wasDragging = dragging;
    const movedAmount = moved;
    pointers.delete(e.pointerId);
    try { canvas.releasePointerCapture(e.pointerId); } catch {}
    if (pointers.size === 0) dragging = false;
    lastInteraction = performance.now();
    if (wasDragging && movedAmount < 6 && e.pointerType !== 'touch') {
      const hit = pickPoint(e.clientX, e.clientY);
      if (hit) openPopover(hit.entry, hit.theme);
      else closePopover();
    } else if (e.pointerType === 'touch' && movedAmount < 10 && pointers.size === 0) {
      const hit = pickPoint(e.clientX, e.clientY);
      if (hit) openPopover(hit.entry, hit.theme);
      else closePopover();
    }
  };
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', (e) => {
    pointers.delete(e.pointerId);
    dragging = false;
  });
  canvas.addEventListener('pointerleave', () => {
    if (pointers.size === 0) hideTooltip();
  });

  // ---------- 街区级卫星视图（放大到地球极限后无缝接管） ----------
  const satelliteEl = root.querySelector<HTMLElement>('#globeSatellite');
  const satelliteBack = root.querySelector<HTMLButtonElement>('#globeSatelliteBack');
  let satelliteMap: any = null;
  let satelliteActive = false;

  const getCenterLatLon = () => {
    const tilt = globeTilt.rotation.x;
    const spin = globeSpin.rotation.y;
    const cosT = Math.cos(tilt), sinT = Math.sin(tilt);
    const cosS = Math.cos(spin), sinS = Math.sin(spin);
    // 相机视线 (0,0,1) 依次逆旋转 tilt(X) 与 spin(Y)，落回地球表面坐标
    const vx = -cosT * sinS;
    const vy = sinT;
    const vz = cosT * cosS;
    const lat = Math.asin(clamp(vy, -1, 1)) * 180 / Math.PI;
    let lon = Math.atan2(vz, -vx) * 180 / Math.PI - 180;
    while (lon < -180) lon += 360;
    while (lon > 180) lon -= 360;
    return { lat: clamp(lat, -85, 85), lon };
  };

  const openSatellite = async () => {
    if (satelliteActive || !satelliteEl) return;
    satelliteActive = true;
    const { lat, lon } = getCenterLatLon();
    closePopover();
    hideTooltip();
    root.classList.add('is-satellite');
    satelliteEl.hidden = false;
    satelliteEl.setAttribute('aria-hidden', 'false');
    try {
      const leafletMod = await import('leaflet');
      await import('leaflet/dist/leaflet.css');
      const L = (leafletMod as any).default || leafletMod;
      if (!satelliteMap) {
        satelliteMap = L.map('globeSatelliteMap', {
          center: [lat, lon],
          zoom: 18,
          minZoom: 3,
          maxZoom: 20,
          zoomControl: true,
          wheelDebounceTime: 20,
          wheelPxPerZoomLevel: 90,
          worldCopyJump: true,
          attributionControl: true,
        });
        L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
          maxZoom: 20,
          maxNativeZoom: 19,
          tileSize: 256,
          detectRetina: false,
          attribution: 'Imagery © Esri — World Imagery (Source: Esri, Maxar, Earthstar Geographics)',
        }).addTo(satelliteMap);
      } else {
        satelliteMap.setView([lat, lon], 18, { animate: false });
      }
      setTimeout(() => {
        try { satelliteMap?.invalidateSize(); } catch {}
      }, 80);
    } catch (err) {
      console.error('卫星街区视图加载失败', err);
    }
  };

  const closeSatellite = () => {
    if (!satelliteActive) return;
    satelliteActive = false;
    satelliteEl?.setAttribute('aria-hidden', 'true');
    if (satelliteEl) satelliteEl.hidden = true;
    root.classList.remove('is-satellite');
    lastInteraction = performance.now();
  };
  satelliteBack?.addEventListener('click', closeSatellite);

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const factor = Math.exp(e.deltaY * 0.0011);
    const nextDist = targetDist * factor;
    if (e.deltaY < 0 && (nextDist <= MIN_DIST * 1.01 || targetDist <= MIN_DIST * 1.015)) {
      openSatellite();
      return;
    }
    targetDist = clamp(nextDist, MIN_DIST, maxDist);
    zoomRatio = targetDist / fitDist;
    userInteracted = true;
    lastInteraction = performance.now();
    viewTween = null;
    hideTooltip();
  }, { passive: false });

  canvas.addEventListener('dblclick', () => openSatellite());

  const zoomBy = (factor: number) => {
    if (factor < 1 && (targetDist * factor <= MIN_DIST * 1.01 || targetDist <= MIN_DIST * 1.015)) {
      openSatellite();
      return;
    }
    targetDist = clamp(targetDist * factor, MIN_DIST, maxDist);
    zoomRatio = targetDist / fitDist;
    userInteracted = true;
    lastInteraction = performance.now();
    viewTween = null;
  };
  root.querySelector<HTMLButtonElement>('#globeZoomIn')?.addEventListener('click', () => zoomBy(0.8));
  root.querySelector<HTMLButtonElement>('#globeZoomOut')?.addEventListener('click', () => zoomBy(1.25));

  const resetView = () => {
    // 选择最短旋转方向回到中国上空
    const twoPi = Math.PI * 2;
    const fromSpin = globeSpin.rotation.y;
    let delta = (initialSpin - fromSpin) % twoPi;
    if (delta > Math.PI) delta -= twoPi;
    if (delta < -Math.PI) delta += twoPi;
    const toSpin = fromSpin + delta;
    zoomRatio = 1;
    viewTween = {
      fromSpin,
      toSpin,
      fromTilt: globeTilt.rotation.x,
      toTilt: THREE.MathUtils.degToRad(INITIAL_LAT),
      fromDist: targetDist,
      toDist: fitDist,
      start: performance.now(),
      duration: 700,
    };
    userInteracted = true;
    lastInteraction = performance.now();
    closePopover();
  };
  root.querySelector<HTMLButtonElement>('#globeReset')?.addEventListener('click', resetView);

  const rotateBtn = root.querySelector<HTMLButtonElement>('#globeRotate');
  const syncRotateBtn = () => {
    if (!rotateBtn) return;
    rotateBtn.classList.toggle('is-off', !autoRotate);
    rotateBtn.setAttribute('aria-pressed', String(autoRotate));
    rotateBtn.setAttribute('aria-label', autoRotate
      ? (lang === 'zh' ? '暂停自动旋转' : 'Pause auto-rotation')
      : (lang === 'zh' ? '开始自动旋转' : 'Start auto-rotation'));
    rotateBtn.textContent = autoRotate ? '❚❚' : '▶';
  };
  syncRotateBtn();
  rotateBtn?.addEventListener('click', () => {
    autoRotate = !autoRotate;
    if (autoRotate) lastInteraction = performance.now() - 4000;
    syncRotateBtn();
  });

  // ---------- 渲染循环 ----------
  let lastTime = performance.now();
  let disposed = false;

  const animate = (now: number) => {
    if (disposed) return;
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    if (viewTween) {
      const t = clamp((now - viewTween.start) / viewTween.duration, 0, 1);
      const ease = 1 - Math.pow(1 - t, 3);
      globeSpin.rotation.y = viewTween.fromSpin + (viewTween.toSpin - viewTween.fromSpin) * ease;
      globeTilt.rotation.x = viewTween.fromTilt + (viewTween.toTilt - viewTween.fromTilt) * ease;
      targetDist = viewTween.fromDist + (viewTween.toDist - viewTween.fromDist) * ease;
      if (t >= 1) viewTween = null;
    } else if (autoRotate && !pausedByPopover && !document.hidden && now - lastInteraction > 2800) {
      globeSpin.rotation.y += dt * 0.022;
    }

    currentDist += (targetDist - currentDist) * Math.min(1, dt * 7);
    camera.position.z = currentDist;

    const tSec = now / 1000;
    starsFar.rotation.y = tSec * 0.0025;
    starsNear.rotation.y = tSec * -0.004;
    for (const key of THEME_KEYS) {
      const st = states[key];
      if (st) st.material.uniforms.uTime.value = tSec;
    }

    renderer.render(scene, camera);
  };

  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => { lastTime = performance.now(); });

  // 首次显示
  updateThemeButtons();
  updateEraUI();
  resize();
  requestAnimationFrame(animate);

  // 纹理就绪后淡出 loading
  setTimeout(() => loadingEl?.classList.add('is-hidden'), 260);
}

export function initGlobeFallback(root: HTMLElement) {
  root.classList.add('globe-app--fallback');
  const loading = root.querySelector<HTMLElement>('#globeLoading');
  loading?.classList.add('is-hidden');
  const fallback = root.querySelector<HTMLElement>('#globeFallback');
  if (fallback) fallback.hidden = false;
}

