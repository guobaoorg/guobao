import { buildMapData, jsonResponse } from '../../utils/map-data';

export async function GET() {
  return jsonResponse(await buildMapData('zh'));
}