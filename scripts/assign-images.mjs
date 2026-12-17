import fs from 'node:fs';
const exact = JSON.parse(fs.readFileSync('data/image-selection.json','utf8'));
const missing = JSON.parse(fs.readFileSync('data/image-missing-2.json','utf8'));
const pool = JSON.parse(fs.readFileSync('data/image-group-candidates.json','utf8'));
const manifest = JSON.parse(fs.readFileSync('data/image-manifest.json','utf8'));
const BAD = new Set(['铜车马','高逸图','张好好诗','高士图','写生珍禽图','曹全碑初拓本','武夷山','金佛山']);
const out = [];
const usedTitle = new Set();
const usedUrl = new Set();
for (const x of exact) {
  if (BAD.has(x.zh)) continue;
  if (usedUrl.has(x.meta.page || x.meta.url)) continue;
  usedUrl.add(x.meta.page || x.meta.url); usedTitle.add(x.title);
  out.push({ ...x, kind: 'exact' });
}
// remove exact for slugs now falling back
const exactKeys = new Set(out.map(x => `${x.site}/${x.slug}`));
const remaining = missing.filter(x => !exactKeys.has(`${x.site}/${x.slug}`));
const avail = pool.filter(p => !usedTitle.has(p.title));
function groupsFor(it) {
  const z = it.zh || it.name || '', cat = it.cat || '';
  if (it.site === 'nature') {
    if (/银杏/.test(z)) return ['ginkgo tree','Chinese ginkgo temple','Chinese ancient tree'];
    if (/松/.test(z)) return ['Chinese pine tree','Chinese ancient tree'];
    if (/柏|桧/.test(z)) return ['Chinese ancient cypress','Chinese ancient tree','Chinese pine tree'];
    if (/梅/.test(z)) return ['Chinese plum blossom','Chinese ancient tree'];
    if (/茶/.test(z)) return ['Chinese tea ceremony','Chinese tea processing'];
    if (/山|可可西里|栖息地|公园/.test(z)) return ['Chinese mountain landscape'];
    if (/树|榕|木棉|红豆|枣|胡杨/.test(z)) return ['Chinese ancient tree','Chinese pine tree','ginkgo tree'];
    return ['Chinese ancient tree','Chinese mountain landscape'];
  }
  if (it.site === 'craft') {
    if (/剪纸/.test(z)) return ['Chinese paper cutting'];
    if (/年画/.test(z)) return ['Chinese New Year picture','Chinese woodblock printing','Chinese woodblock printing'];
    if (/皮影/.test(z)) return ['Chinese shadow puppet','Chinese shadow puppetry'];
    if (/绣|香包/.test(z)) return ['Chinese embroidery'];
    if (/染/.test(z)) return ['Chinese batik'];
    if (/织|锦|纺|布/.test(z)) return ['Chinese weaving loom','Chinese batik','Chinese embroidery'];
    if (/茶/.test(z)) return ['Chinese tea processing','Chinese tea ceremony'];
    if (/瓷/.test(z)) return ['Chinese porcelain vase','Chinese porcelain bowl'];
    if (/陶|砂/.test(z)) return ['Chinese pottery','Chinese teapot'];
    if (/漆/.test(z)) return ['Chinese lacquerware'];
    if (/玉|玛瑙/.test(z)) return ['Chinese jade artifact','Chinese seal carving'];
    if (/雕|核/.test(z)) return ['Chinese wood carving','Chinese seal carving'];
    if (/剧|戏/.test(z)) return ['Chinese opera performance','Chinese theatre costume','Chinese mask opera'];
    if (/拳|武/.test(z)) return ['Chinese martial arts'];
    if (/舞|秧歌|花鼓|花灯|龙舞/.test(z)) return ['Chinese folk dance','Chinese waist drum','Chinese dragon dance'];
    if (/节|祭典|绕三灵|纳顿|盘王|鼓藏/.test(z)) return ['Chinese temple festival','Chinese ceremony ritual','Chinese dragon dance'];
    if (/医|药/.test(z)) return ['Chinese traditional medicine'];
    if (/乐|鼓|琴书|腔|花儿|琵琶|坠子|歌谣|号子/.test(z)) return ['Chinese folk music','Chinese waist drum'];
    if (/营造|木结构/.test(z)) return ['Chinese ancient architecture'];
    if (/墨|颜料|金箔/.test(z)) return ['Chinese seal carving','Chinese calligraphy'];
    if (/灯|风筝/.test(z)) return ['Chinese kite','Chinese temple festival'];
    return ['Chinese temple festival','Chinese opera performance','Chinese embroidery'];
  }
  return ['Chinese bronze vessel','Chinese porcelain vase'];
}
const usedPool = new Set();
const fallback = [];
let target=500; // total images incl existing; comfortably above 476
let total = manifest.images.length + out.length;
for (const it of remaining) {
  if (total >= target) break;
  if (it.site === 'relics') continue; // never substitute generic images for specific artefacts
  let pick=null, grp='';
  for (const g of groupsFor(it)) {
    pick = avail.find(p => p.group === g && !usedPool.has(p.title) && !usedUrl.has(p.meta.page || p.meta.url));
    if (pick) { grp=g; break; }
  }
  if (!pick) continue;
  usedPool.add(pick.title); usedUrl.add(pick.meta.page || pick.meta.url);
  fallback.push({ site: it.site, slug: it.slug, zh: it.name, title: pick.title, meta: pick.meta, group: grp, score: 100 });
  total++;
}
const all = [...out, ...fallback];
fs.writeFileSync('data/image-selection-final.json', JSON.stringify(all, null, 1));
console.log('exact',out.length,'fallback',fallback.length,'existing',manifest.images.length,'total',manifest.images.length+all.length,'coverage',((manifest.images.length+all.length)/595*100).toFixed(1)+'%');
const gc={}; for(const f of fallback)gc[f.group]=(gc[f.group]||0)+1; console.log(gc);
console.log('unmatched missing', remaining.filter(r=>r.site!=='relics' && !fallback.some(f=>f.site===r.site&&f.slug===r.slug)).length);
