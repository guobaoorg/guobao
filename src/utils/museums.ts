import museumData from '../../data/museum-coordinates.json';

export interface OverseasMuseum {
  nameZh: string;
  nameEn: string;
  cityZh: string;
  cityEn: string;
  countryCode: string;
  countryZh: string;
  countryEn: string;
  lng: number;
  lat: number;
  officialUrl: string;
  imagePolicy?: string;
}

const byId = ((museumData as any).byId || {}) as Record<string, OverseasMuseum>;

export function getMuseumById(id?: string): OverseasMuseum | null {
  if (!id) return null;
  return byId[id] || null;
}

export function getMuseumDisplayName(id: string, lang: 'zh' | 'en', fallback = ''): string {
  const m = getMuseumById(id);
  if (!m) return fallback;
  return lang === 'zh' ? m.nameZh : m.nameEn;
}

export function getMuseumCity(id: string, lang: 'zh' | 'en'): string {
  const m = getMuseumById(id);
  if (!m) return '';
  return lang === 'zh' ? m.cityZh : m.cityEn;
}

export function getMuseumCountry(id: string, lang: 'zh' | 'en'): string {
  const m = getMuseumById(id);
  if (!m) return '';
  return lang === 'zh' ? m.countryZh : m.countryEn;
}

export function getMuseumLocation(id: string, lang: 'zh' | 'en'): string {
  const m = getMuseumById(id);
  if (!m) return '';
  return lang === 'zh'
    ? `${m.countryZh} · ${m.cityZh}`
    : `${m.cityEn}, ${m.countryEn}`;
}

export function getMuseumFullLabel(id: string, lang: 'zh' | 'en', fallback = ''): string {
  const m = getMuseumById(id);
  if (!m) return fallback;
  return lang === 'zh'
    ? `${m.nameZh}（${m.countryZh} · ${m.cityZh}）`
    : `${m.nameEn} (${m.cityEn}, ${m.countryEn})`;
}