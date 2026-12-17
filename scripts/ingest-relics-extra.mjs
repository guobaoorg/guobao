import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import matter from 'gray-matter';
const sel = JSON.parse(fs.readFileSync('data/image-selection-relics-extra.json','utf8'));
const clean = (s) => String(s||'').replace(/\s+/g,' ').replace(/["`]/g,'').trim().slice(0,180);
function licUrl(l) {
  const s = l.toLowerCase().trim();
  if (s.includes('zero') || s==='cc0') return 'https://creativecommons.org/publicdomain/zero/1.0/';
  if (s.includes('public') || s==='pd') return 'https://creativecommons.org/publicdomain/mark/1.0/';
  const m = s.match(/cc by(-sa)?\s*(\d(?:\.\d)?)/);
  if (m) return `https://creativecommons.org/licenses/by${m[1]||''}/${m[2]}/`;
  return '';
}
let tasks = sel.map((x)=>{
  const ext = (x.meta.mime||'').includes('png') ? 'png' : 'jpg';
  const file = path.resolve('data/image-downloads/relics', `${x.slug}.${ext}`);
  if (!fs.existsSync(file)) return null;
  const id = `${x.slug}-commons`;
  const author = clean(x.meta.artist || 'Wikimedia Commons contributor') || 'Wikimedia Commons contributor';
  let zh = x.slug;
  try { zh = matter(fs.readFileSync(`src/content/zh/relics/${x.slug}.md`,'utf8')).data.name || zh; } catch {}
  const desc = `与「${zh}」条目直接对应的图像：${String(x.title).replace(/^File:/,'')}`;
  const args = ['scripts/ingest-image.mjs', `--site=relics`, `--item=${x.slug}`, `--id=${id}`, `--file=${file}`,
    `--license=${clean(x.meta.license)}`, `--license-url=${licUrl(x.meta.license||'')}`, `--author=${author}`,
    `--source=Wikimedia Commons`, `--source-page=${x.meta.page}`, `--url=${x.meta.url||''}`,
    `--name=${clean(zh+' 图片')}`, `--description=${desc}`, `--type=photo`];
  return { args, label: `relics/${x.slug}` };
}).filter(Boolean);
const existingIds = new Set((JSON.parse(fs.readFileSync('data/image-manifest.json','utf8')).images||[]).map(x=>x.id));
const todo = tasks.filter(t=>!existingIds.has(t.args.find(a=>a.startsWith('--id=')).slice(5)));
console.log('to ingest', tasks.length, 'remaining', todo.length);
let ok=0, fail=0;
for (const t of todo) {
  await new Promise((resolve)=>{
    execFile(process.execPath, t.args, { cwd: process.cwd(), maxBuffer: 1024*1024 }, (err, stdout, stderr)=>{
      if (err) { fail++; console.error('FAIL', t.label, (stderr||stdout||err.message).toString().slice(0,260)); }
      else { ok++; if (ok%15===0) console.log('progress',ok,'/',todo.length); }
      resolve();
    });
  });
}
console.log('INGEST DONE', {ok, fail});