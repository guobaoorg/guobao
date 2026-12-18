// ============================================================
// 坐标管线 prebuild 脚本（构建前执行）
// 1. 提取坐标 + 加密（extract-coordinates.mjs）
// 2. 注入密钥片段（inject-geo-key.mjs）
// 3. 复制加密坐标文件到 public/data/（供前端 fetch）
// ============================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function run(script) {
  console.log(`\n▶ ${script}`);
  execSync(`node scripts/${script}`, { cwd: ROOT, stdio: 'inherit' });
}

function main() {
  console.log('=== 坐标管线 prebuild ===');

  // 1. 提取 + 加密坐标
  run('extract-coordinates.mjs');

  // 2. 注入密钥片段
  run('inject-geo-key.mjs');

  // 3. 复制加密坐标到 public/data/
  const src = path.join(ROOT, 'data/coordinates.enc.json');
  const destDir = path.join(ROOT, 'public/data');
  const dest = path.join(destDir, 'coordinates.enc.json');

  if (!fs.existsSync(src)) {
    console.error('❌ 加密坐标文件不存在');
    process.exit(1);
  }

  fs.mkdirSync(destDir, { recursive: true });
  fs.copyFileSync(src, dest);
  console.log(`\n▶ 复制加密坐标 → public/data/coordinates.enc.json`);

  // 4. 生成搜索索引
  run('build-search-index.mjs');

  // 4b. 生成图片台账（data/image-ledger.json + public/data/image-ledger.{json,csv} + reports/IMAGE-LEDGER.md）
  run('build-image-ledger.mjs');

  // 4c. 复制 MapLibre worker（首页地球 MapLibre 6.x 的 worker 需独立静态文件，供 setWorkerUrl 指向）
  const workerSrc = path.join(ROOT, 'node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs');
  const workerDest = path.join(ROOT, 'public/vendor/maplibre-gl-worker.js');
  if (fs.existsSync(workerSrc)) {
    fs.mkdirSync(path.dirname(workerDest), { recursive: true });
    fs.copyFileSync(workerSrc, workerDest);
    console.log(`\n▶ 复制 MapLibre worker → public/vendor/maplibre-gl-worker.js`);
  }

  // 5. 写入 public/CNAME（GitHub Pages 自定义域名；test 环境可用 SITE_DOMAIN 覆盖）
  const cnameSrc = path.join(ROOT, 'CNAME');
  const cnameDest = path.join(ROOT, 'public/CNAME');
  let cname = (process.env.SITE_DOMAIN || '').trim();
  if (!cname && fs.existsSync(cnameSrc)) cname = fs.readFileSync(cnameSrc, 'utf-8').trim();
  if (cname) {
    fs.writeFileSync(cnameDest, `${cname}\n`);
    console.log(`\n▶ 写入 public/CNAME → ${cname}`);
  }

  // 6. 提取三站坐标 + 复制到 public/（无条件执行：加密文件不进 git，CI 需现生成）
  run('extract-site-coordinates.mjs');
  const siteCoordSrc = path.join(ROOT, 'data/site-coordinates.enc.json');
  if (!fs.existsSync(siteCoordSrc)) {
    console.error('❌ 三站加密坐标文件生成失败');
    process.exit(1);
  }
  fs.copyFileSync(siteCoordSrc, path.join(destDir, 'site-coordinates.enc.json'));
  console.log(`\n▶ 复制三站坐标 → public/data/site-coordinates.enc.json`);

  // 7. 产物自检：两份加密坐标必须存在且 count > 0
  for (const [name, minCount] of [['coordinates.enc.json', 1], ['site-coordinates.enc.json', 1]]) {
    const f = path.join(destDir, name);
    if (!fs.existsSync(f)) {
      console.error(`❌ 缺少构建产物 public/data/${name}`);
      process.exit(1);
    }
    const { count } = JSON.parse(fs.readFileSync(f, 'utf-8'));
    console.log(`   ✓ public/data/${name} count=${count}`);
    if (!Number.isFinite(count) || count < minCount) {
      console.error(`❌ public/data/${name} count 异常：${count}`);
      process.exit(1);
    }
  }

  console.log('\n=== 坐标管线 + 搜索索引 + CNAME 完成 ===');
}

main();