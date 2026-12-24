// ============================================================
// 坐标运行时解密模块（前端）
// 加载加密坐标文件 → 拼装密钥 → AES-256-GCM 解密 → 返回坐标数组
// 用 Web Crypto API（浏览器原生），不用 Node crypto
// ============================================================

import { assembleGeoKey } from './geo-key';

export interface GeoPoint {
  id: string;
  lng: number;
  lat: number;
}

interface EncryptedGeoFile {
  version: number;
  algorithm: string;
  count: number;
  iv: string; // base64
  data: string; // base64 密文
  tag: string; // base64 GCM auth tag
}

/** base64 → Uint8Array */
function b64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/** hex → Uint8Array */
function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.slice(i, i + 2), 16);
  }
  return bytes;
}

/**
 * 解密坐标数据
 * @param encUrl 加密坐标文件 URL（如 /data/coordinates.enc.json）
 * @returns 坐标数组
 */
export async function decryptCoordinates(encUrl: string): Promise<GeoPoint[]> {
  // 1. 加载加密文件
  const res = await fetch(encUrl);
  if (!res.ok) throw new Error(`坐标文件加载失败: ${res.status}`);
  const enc: EncryptedGeoFile = await res.json();

  // 2. 拼装密钥
  const keyHex = assembleGeoKey();
  const keyBytes = hexToBytes(keyHex);

  // 3. Web Crypto 解密（AES-256-GCM）
  const cryptoKey = await crypto.subtle.importKey('raw', keyBytes as unknown as BufferSource, { name: 'AES-GCM' }, false, [
    'decrypt',
  ]);

  const iv = b64ToBytes(enc.iv);
  const ciphertext = b64ToBytes(enc.data);
  const tag = b64ToBytes(enc.tag);

  // Web Crypto GCM 要求 tag 附在密文末尾
  const combined = new Uint8Array(ciphertext.length + tag.length);
  combined.set(ciphertext, 0);
  combined.set(tag, ciphertext.length);

  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: iv as unknown as BufferSource },
    cryptoKey,
    combined as unknown as BufferSource
  );

  // 4. 解析明文
  const plaintext = new TextDecoder().decode(decrypted);
  const points: GeoPoint[] = JSON.parse(plaintext);
  return points;
}

/** 按 id 建立坐标索引（便于地图快速查找） */
export function buildGeoIndex(points: GeoPoint[]): Map<string, GeoPoint> {
  const map = new Map<string, GeoPoint>();
  for (const p of points) map.set(p.id, p);
  return map;
}