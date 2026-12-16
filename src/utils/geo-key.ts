// ============================================================
// 坐标解密密钥 · 拼装模块
// ============================================================
// 设计（与现站方案一致，"防君子、防顺手抓取"）：
// - 真实密钥拆成 4 段，构建期由 scripts/inject-geo-key.mjs
//   变换后写入 4 个"不起眼"的模块文件（src/utils/geo-parts/）
// - 每个片段文件单独看是变换后的乱码，无意义
// - 本模块运行时 import 4 个片段，逆变换还原并拼装成完整密钥
// - 仓库里看不到直接可用的密钥；部署产物里 4 段分散在不同 chunk
//
// ⚠️ 诚实定位：不是真安全（有心人仍可拼合还原），但能防：
//   搜索引擎索引、开源仓库明文、随手下载即得。
// ============================================================

import { PART_1 } from './geo-parts/palette-nums';
import { PART_2 } from './geo-parts/era-order';
import { PART_3 } from './geo-parts/zoom-cfg';
import { PART_4 } from './geo-parts/cat-icons';

// 与 inject-geo-key.mjs 中的 shifts 一致（逆变换需要）
const SHIFTS = [37, 91, 12, 203];

/**
 * 逆变换：base64 混淆片段 → hex 字符串
 * （inject-geo-key.mjs 的 obfuscate 的逆运算）
 * 浏览器环境用 atob，不用 Node Buffer
 */
function deobfuscate(part: string, shift: number): string {
  const binary = atob(part);
  let hex = '';
  for (let i = 0; i < binary.length; i++) {
    const b = binary.charCodeAt(i);
    const original = (b - shift + 256) % 256;
    hex += original.toString(16).padStart(2, '0');
  }
  return hex;
}

/** 拼装完整 64 位 hex 密钥（运行时调用） */
export function assembleGeoKey(): string {
  const seg1 = deobfuscate(PART_1, SHIFTS[0]);
  const seg2 = deobfuscate(PART_2, SHIFTS[1]);
  const seg3 = deobfuscate(PART_3, SHIFTS[2]);
  const seg4 = deobfuscate(PART_4, SHIFTS[3]);
  return seg1 + seg2 + seg3 + seg4;
}