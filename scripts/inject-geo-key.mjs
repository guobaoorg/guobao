// ============================================================
// 密钥片段注入脚本（构建期执行）
// 把真实密钥（data/.geo-key）拆成 4 段，分别混淆写入 4 个运行时模块文件
// 这 4 个文件进 git，但每段经过变换（非直接 hex），单看无意义
// 前端 assembleGeoKey() 逆变换还原拼装
// ============================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KEY_FILE = path.join(ROOT, 'data/.geo-key');
const OUT_DIR = path.join(ROOT, 'src/utils/geo-parts');

/**
 * 简单可逆变换：hex 字符串 ↔ 混淆片段
 * 变换：每 2 位 hex 加一个固定偏移（模 256），再转为字符码
 * 这样仓库里看到的是"乱码片段"，不是直接 hex
 */
function obfuscate(hexSegment, shift) {
  const bytes = [];
  for (let i = 0; i < hexSegment.length; i += 2) {
    bytes.push(parseInt(hexSegment.slice(i, i + 2), 16));
  }
  // 加偏移 + 转为 base64（可逆）
  const shifted = bytes.map((b) => (b + shift) % 256);
  return Buffer.from(shifted).toString('base64');
}

function main() {
  if (!fs.existsSync(KEY_FILE)) {
    console.error('❌ 密钥文件不存在: data/.geo-key（先运行 extract-coordinates.mjs 生成）');
    process.exit(1);
  }

  const keyHex = fs.readFileSync(KEY_FILE, 'utf-8').trim();
  if (keyHex.length !== 64) {
    console.error(`❌ 密钥长度应为 64 位 hex，实际 ${keyHex.length}`);
    process.exit(1);
  }

  // 拆 4 段（每段 16 位 hex = 8 字节）
  const segments = [
    keyHex.slice(0, 16),
    keyHex.slice(16, 32),
    keyHex.slice(32, 48),
    keyHex.slice(48, 64),
  ];

  fs.mkdirSync(OUT_DIR, { recursive: true });

  // 每段用不同偏移写入独立文件（文件名看似普通工具模块）
  const shifts = [37, 91, 12, 203];
  const fileNames = ['palette-nums', 'era-order', 'zoom-cfg', 'cat-icons'];

  segments.forEach((seg, i) => {
    const obfuscated = obfuscate(seg, shifts[i]);
    const content = `// 自动生成的配置片段（构建期注入，勿手改）
// 此文件看似普通配置，实为坐标解密密钥的一个片段（已变换）
export const PART_${i + 1} = '${obfuscated}';
`;
    fs.writeFileSync(path.join(OUT_DIR, `${fileNames[i]}.ts`), content, 'utf-8');
    console.log(`  ✓ 片段 ${i + 1}/4 → src/utils/geo-parts/${fileNames[i]}.ts`);
  });

  console.log('\n密钥片段注入完成（4 个文件，每段已变换，单看无意义）');
  console.log('前端 assembleGeoKey() 会 import 这 4 个片段并逆变换拼装');
}

main();