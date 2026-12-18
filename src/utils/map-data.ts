// 地图 JSON 数据构建：把 5000+ 国保建筑与三站条目从地图页 HTML 中拆出，按语言输出静态 JSON。
import { getCollection } from 'astro:content';

export async function buildMapData(lang: 'zh' | 'en') {
  const buildings = (await getCollection((lang === 'zh' ? 'buildings-zh' : 'buildings-en') as any))
    .map((e: any) => ({ id: e.data.id, name: e.data.name, nameEn: e.data.nameEn || e.data.name, t: e.data.category, g: e.data.tags || [], era: e.data.era, category: e.data.category, province: e.data.province }));

  const relics = (await getCollection((lang === 'zh' ? 'relics-zh' : 'relics-en') as any))
    .map((e: any) => ({
      id: e.data.id, name: e.data.name, nameEn: e.data.nameEn || e.data.name,
      era: e.data.era, category: e.data.category,
      collectionType: e.data.collectionType || 'domestic',
      museumId: e.data.museumId || '', museum: e.data.museum || '',
    }));

  const nature = (await getCollection((lang === 'zh' ? 'nature-zh' : 'nature-en') as any))
    .map((e: any) => ({ id: e.data.id, name: e.data.name, nameEn: e.data.nameEn || e.data.name, category: e.data.category }));

  const craft = (await getCollection((lang === 'zh' ? 'craft-zh' : 'craft-en') as any))
    .map((e: any) => ({ id: e.data.id, name: e.data.name, nameEn: e.data.nameEn || e.data.name, category: e.data.category }));

  return { buildings, relics, nature, craft };
}

export function jsonResponse(data: unknown) {
  return new Response(JSON.stringify(data), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}