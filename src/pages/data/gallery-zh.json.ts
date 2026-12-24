import type { APIRoute } from 'astro';
import { buildGallery } from '../../utils/gallery-data';

export const GET: APIRoute = async () => {
  const items = buildGallery('zh');
  return new Response(JSON.stringify({ lang: 'zh', count: items.length, items }), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};