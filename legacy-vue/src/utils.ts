// ==================== 工具函数（从旧版 utils.js 移植） ====================

import type { Building } from './types';
import { MCITIES, getBuildingCategory } from './config';
import { state } from './i18n';

// 卡片标签排序优先级
const CARD_PRIORITY: Record<string, number> = {
  '世界遗产': 1, '古建筑': 1, '近代建筑': 1, '寺庙': 1, '宫殿': 1, '园林': 1,
  '陵墓': 1, '石窟': 1, '塔': 1, '桥梁': 1, '革命遗址': 1, '名人故居': 1,
};

export function escapeHtml(str: string | null | undefined): string {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function truncateText(text: string, maxLength: number, suffix = '...'): string {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + suffix;
}

export function generateBuildingUrl(building: Building): string {
  const d = building.d || '';
  const n = (building.en || building.n || '').replace(/\s+/g, '_');
  let url = `/building?d=${encodeURIComponent(d)}&n=${encodeURIComponent(n)}`;
  if (state.lang === 'en') url += '&lang=en';
  return url;
}

export function getDisplayName(building: Building): string {
  return (state.lang === 'en' && building.en) ? building.en : building.n;
}

export function getLocationString(building: Building): string {
  const isEn = state.lang === 'en';
  const p = building.p || '';
  const cn = building.cn || '';
  const dn = building.dn || '';
  const isTwoLevel = MCITIES.has(building.pid || '');
  const parts = isTwoLevel ? [p, dn] : [p, cn, dn];
  if (isEn) return parts.filter(Boolean).join(', ');
  return parts.filter(Boolean).join('');
}

export function generateProtectionBadge(building: Building): string {
  const g = building.g || [];
  if (g.includes('世界遗产') || g.includes('World Heritage')) {
    return `<span class="protection-badge protection-badge--heritage">🌍 世界遗产</span>`;
  }
  const pl = building.protectionLevel || '全国重点文物保护单位';
  if (pl.includes('全国重点文物保护单位') || pl.includes('National Protected Site')) {
    return `<span class="protection-badge protection-badge--national">${building.pb || '全国重点'}</span>`;
  }
  return '';
}

export function getEraSummary(buildings: Building[]): string {
  const eras: Record<string, number> = {};
  buildings.forEach((b) => { if (b.e) eras[b.e] = (eras[b.e] || 0) + 1; });
  return Object.entries(eras).sort((a, b) => b[1] - a[1]).slice(0, 7)
    .map(([era, count]) => `${era}(${count})`).join(' · ');
}

export function getTagSummary(buildings: Building[]): string[] {
  const tags = new Set<string>();
  buildings.forEach((b) => { if (b.g) b.g.forEach((tag) => tags.add(tag)); });
  const arr = [...tags];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr.slice(0, 7);
}

export function checkAnswer(userInput: string, correctName: string): boolean {
  if (!userInput.trim()) return false;
  const input = userInput.trim().toLowerCase();
  const correct = correctName.toLowerCase();
  const correctLen = correct.length;
  if (input === correct) return true;
  const minInputLen = correctLen <= 3 ? correctLen : Math.max(3, Math.ceil(correctLen * 0.75));
  const stripped = correct.replace(/(故城|遗址|古城|墓群|陵墓|石窟|寺庙|塔|桥|村|镇|山|河|湖|海)$/, '');
  if (stripped !== correct && input === stripped) return true;
  if (correct.includes(input) && input.length >= minInputLen) return true;
  if (input.includes(correct) && correctLen >= minInputLen && correctLen >= 3) return true;
  return false;
}

export function sanitizeClueText(text: string, building: Building, stageKey?: string): string {
  if (!text || !building) return text;
  const isEn = state.lang === 'en';
  const placeholder = isEn ? 'this site' : '该建筑';
  let result = text.replaceAll(building.n, placeholder);
  const coreName = building.n.replace(/(故城|遗址|古城|墓群|陵墓|石窟|寺庙|塔|桥|村|镇|山|河|湖|海|旧址|古墓|建筑群|衙门|祠堂|民居|大院|庄园|关隘|长城|烽燧|驿站|会馆|书院|孔庙|文庙|道观|佛寺|寺院|庵堂|宫观|教堂|清真寺|墓园|石刻|碑林|造像|经幢|古建|群)$/, '');
  if (coreName !== building.n && coreName.length >= 2) result = result.replaceAll(coreName, placeholder);
  if (stageKey && stageKey !== 'location' && stageKey !== 'era') {
    if (building.p) result = result.replaceAll(building.p, isEn ? 'this region' : '该地区');
    if (building.dn) result = result.replaceAll(building.dn, isEn ? 'locally' : '当地');
    if (building.e) result = result.replaceAll(building.e, isEn ? 'a certain period' : '某个时期');
  }
  return result;
}

export function splitText(text: string): string {
  return text.split('\n\n').map((p) => {
    if (p.startsWith('<div') || p.startsWith('</div')) return p;
    return '<p>' + p + '</p>';
  }).join('');
}

export { CARD_PRIORITY };