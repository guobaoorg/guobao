// 首页地球点位数据（构建期生成静态 JSON，避免把 1.5MB 数据内联进 HTML）
import { getCollection } from 'astro:content';
import { getMuseumById } from './museums';

export async function buildHomeMapData(lang: 'zh' | 'en') {
  const buildingEntries = (await getCollection((lang === 'zh' ? 'buildings-zh' : 'buildings-en') as any)) as any[];
  const relicsEntries = (await getCollection((lang === 'zh' ? 'relics-zh' : 'relics-en') as any)) as any[];
  const natureEntries = (await getCollection((lang === 'zh' ? 'nature-zh' : 'nature-en') as any)) as any[];
  const craftEntries = (await getCollection((lang === 'zh' ? 'craft-zh' : 'craft-en') as any)) as any[];
  const prefix = lang === 'en' ? '/en' : '';

  return {
    sites: (buildingEntries as any[]).map((e) => ({
      id: e.data.id,
      name: e.data.name,
      nameEn: e.data.nameEn || '',
      era: e.data.era || '',
      category: e.data.category || '',
      province: e.data.province || '',
      provinceName: e.data.provinceName || e.data.province || '',
      href: `${prefix}/building/${e.data.province}/${e.data.id}/`,
    })),
    relics: (relicsEntries as any[]).map((e) => {
      const mus = getMuseumById(e.data.museumId);
      return {
        id: e.data.id,
        name: e.data.name,
        nameEn: e.data.nameEn || '',
        era: e.data.era || '',
        category: e.data.category || '',
        provinceName: e.data.provinceName || '',
        museum: e.data.museum || '',
        museumId: e.data.museumId || '',
        collectionType: e.data.collectionType || 'domestic',
        city: mus?.cityZh || '',
        cityEn: mus?.cityEn || '',
        country: mus?.countryZh || '',
        countryEn: mus?.countryEn || '',
        href: `${prefix}/relics/${e.data.id}/`,
      };
    }),
    nature: (natureEntries as any[]).map((e) => ({
      id: e.data.id,
      name: e.data.name,
      nameEn: e.data.nameEn || '',
      category: e.data.category || '',
      provinceName: e.data.provinceName || '',
      distribution: e.data.distribution || '',
      href: `${prefix}/nature/${e.data.id}/`,
    })),
    craft: (craftEntries as any[]).map((e) => ({
      id: e.data.id,
      name: e.data.name,
      nameEn: e.data.nameEn || '',
      category: e.data.category || '',
      provinceName: e.data.provinceName || '',
      origin: e.data.origin || '',
      href: `${prefix}/craft/${e.data.id}/`,
    })),
  };
}