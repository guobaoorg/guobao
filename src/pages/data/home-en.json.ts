import type { APIRoute } from 'astro';
import { buildHomeMapData } from '../../utils/home-data';

export const GET: APIRoute = async () => {
  const data = await buildHomeMapData('en');
  return new Response(JSON.stringify(data), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};