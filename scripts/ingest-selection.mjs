import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import os from 'node:os';
const sel = JSON.parse(fs.readFileSync('data/image-selection-final.json','utf8'));
const clean = (s) => String(s||'').replace(/\s+/g,' ').replace(/["`]/g,'').trim().slice(0,180);
function licUrl(l) {
  const s = l.toLowerCase().trim();
  if (s.includes('zero') || s==='cc0') return 'https://creativecommons.org/publicdomain/zero/1.0/';
  if (s.includes('public') || s==='pd') return 'https://creativecommons.org/publicdomain/mark/1.0/';
  const m = s.match(/cc by(-sa)?\s*(\d(?:\.\d)?)/);
  if (m) return `https://creativecommons.org/licenses/by${m[1]||''}/${m[2]}/`;
  return '';
}
let tasks = sel.map((x,i)=>{
  const ext = (x.meta.mime||'').includes('png') ? 'png' : 'jpg';
  const file = path.resolve('data/image-downloads', x.site, `${x.slug}.${ext}`);
  if (!fs.existsSync(file)) return null;
  const id = `${x.slug}-commons`;
  const author = clean(x.meta.artist || x.meta.credit || 'Wikimedia Commons contributor') || 'Wikimedia Commons contributor';
  const isFb = x.kind !== 'exact';
  const desc = isFb
    ? `同类题材参考图：${x.zh}所属「${x.group.replace(/^Chinese /,'')}」门类（非该条目专属实拍）`
    : `与「${x.zh}」条目直接对应的图像：${x.title.replace(/^File:/,'')}`;
  const args = ['scripts/ingest-image.mjs', `--site=${x.site}`, `--item=${x.slug}`, `--id=${id}`, `--file=${file}`,
    `--license=${clean(x.meta.license)}`, `--license-url=${licUrl(x.meta.license||'')}`, `--author=${author}`,
    `--source=Wikimedia Commons`, `--source-page=${x.meta.page}`, `--url=${x.meta.url||''}`,
    `--name=${clean((x.zh||x.slug)+' 图片')}`, `--description=${desc}`, `--type=photo`];
  return { args, label: `${x.site}/${x.slug}`, site:x.site };
}).filter(Boolean);
console.log('to ingest', tasks.length);
const existingIds = new Set((JSON.parse(fs.readFileSync('data/image-manifest.json','utf8')).images||[]).map(x=>x.id)); const todo = tasks.filter(t=>!existingIds.has(t.args.find(a=>a.startsWith('--id=')).slice(5))); console.log('remaining',todo.length); const conc = 1; let idx=0, ok=0, fail=0;
async function runOne(t){
  return new Promise((resolve)=>{
    execFile(process.execPath, t.args, { cwd: process.cwd(), maxBuffer: 1024*1024 }, (err, stdout, stderr)=>{
      if (err) { console.error('FAIL', t.label, (stderr||stdout||err.message).toString().slice(0,240)); resolve(false); }
      else resolve(true);
    });
  });
}
async function worker(){
  while (true) {
    const i = idx++; if (i >= todo.length) break;
    const r = await runOne(todo[i]); if (r) ok++; else fail++;
    if ((ok+fail)%40===0) console.log('progress', ok+fail, '/', todo.length, 'fail', fail);
  }
}
await Promise.all(Array.from({length:conc},()=>worker()));
console.log('INGEST DONE', {ok, fail});
