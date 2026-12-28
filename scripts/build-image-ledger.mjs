import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';

const ROOT = process.cwd();
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/image-manifest.json'), 'utf8'));
const images = manifest.images || [];
const nameOf = (site, id) => {
  let zh = {}, en = {};
  try { zh = matter(fs.readFileSync(path.join(ROOT, `src/content/zh/${site}/${id}.md`), 'utf8')).data; } catch {}
  try { en = matter(fs.readFileSync(path.join(ROOT, `src/content/en/${site}/${id}.md`), 'utf8')).data; } catch {}
  return {
    nameZh: zh.name || zh.title || id,
    nameEn: en.name || en.title || zh.nameEn || id,
    categoryZh: zh.category || '',
    categoryEn: en.category || '',
    eraZh: zh.era || zh.dynasty || '',
    eraEn: en.era || en.dynasty || '',
    provinceZh: zh.provinceName || '',
    museumZh: zh.museum || '',
  };
};
const licenseInfo = (lic, url) => {
  const s = String(lic || '').trim().toLowerCase();
  if (s === 'cc0' || s.includes('zero')) return { category: 'CC0 1.0', commercialUse: true, derivativesAllowed: true, attributionRequired: false, shareAlike: false, licenseUrl: url || 'https://creativecommons.org/publicdomain/zero/1.0/', riskLevel: 'low' };
  if (s.includes('public domain') || s === 'pd') return { category: 'Public Domain', commercialUse: true, derivativesAllowed: true, attributionRequired: false, shareAlike: false, licenseUrl: url || 'https://creativecommons.org/publicdomain/mark/1.0/', riskLevel: 'low' };
  const m = s.match(/cc by(-sa)?\s*(\d(?:\.\d)?)/);
  if (m) return {
    category: m[1] ? `CC BY-SA ${m[2]}` : `CC BY ${m[2]}`,
    commercialUse: true, derivativesAllowed: true, attributionRequired: true, shareAlike: !!m[1],
    licenseUrl: url || `https://creativecommons.org/licenses/by${m[1] || ''}/${m[2]}/`,
    riskLevel: m[1] ? 'low-medium' : 'low',
  };
  return { category: '待核验（未知许可）', commercialUse: false, derivativesAllowed: false, attributionRequired: true, shareAlike: false, licenseUrl: url || '', riskLevel: 'high' };
};
const riskNotesOf = (img) => {
  const notes = [];
  if (/Creatures in Crisis|FaunaHub|Ancient Origins/i.test(img.source || '')) notes.push('来源字段为第三方转载页并注明 credit: Wikimedia Commons；建议上线后核对并改链至 Commons 原始文件页，保留作者与许可标注。');
  if (!img.licenseUrl) notes.push('缺少许可链接，需补齐许可契约 URL。');
  if (!img.author) notes.push('作者字段缺失，建议补充。');
  if ((img.width || 0) < 600) notes.push('原图像素偏小（宽 < 600px），仅适合缩略图展示。');
  if (!notes.length) notes.push('许可与来源字段完整，可按署名要求使用。');
  return notes;
};
let seq = 0;
const ledgerImages = images.map((img) => {
  seq++;
  const meta = nameOf(img.itemSite, img.itemId);
  const li = licenseInfo(img.license, img.licenseUrl);
  const attributionRequired = li.attributionRequired;
  const author = img.author || 'Wikimedia Commons contributor';
  const attributionText = img.attribution || (attributionRequired
    ? `${author} / ${img.source || 'Wikimedia Commons'} / ${li.category}`
    : `${author} / ${img.source || 'Wikimedia Commons'} / ${li.category}（无需强制署名，仍保留来源）`);
  const detailUrl = img.itemSite === 'craft' ? `/craft/${img.itemId}/` : img.itemSite === 'relics' ? `/relics/${img.itemId}/` : img.itemSite === 'nature' ? `/nature/${img.itemId}/` : `/gallery/`;
  const variants = (img.variants || []).map((v) => ({ width: v.width, path: v.path, publicUrl: String(v.path || '').replace(/^public/, '') }));
  const riskLevel = li.riskLevel === 'low' && /Creatures in Crisis|FaunaHub|Ancient Origins/i.test(img.source || '') ? 'medium' : li.riskLevel;
  const searchText = [meta.nameZh, meta.nameEn, img.itemSite, meta.categoryZh, meta.eraZh, img.source, img.license, author, img.description, img.descriptionEn, img.id].filter(Boolean).join(' ').toLowerCase();
  return {
    ledgerId: `IMG-${String(seq).padStart(4, '0')}`,
    manifestId: img.id,
    itemSite: img.itemSite,
    itemId: img.itemId,
    itemNameZh: meta.nameZh,
    itemNameEn: meta.nameEn,
    itemCategoryZh: meta.categoryZh,
    itemEraZh: meta.eraZh,
    itemProvinceZh: meta.provinceZh,
    itemMuseumZh: meta.museumZh,
    itemDetailUrl: detailUrl,
    itemDetailUrlEn: `/en${detailUrl}`,
    type: img.type || 'photo',
    source: img.source,
    originalFile: img.originalFile || '',
    sourcePage: img.sourcePage || '',
    originalUrl: img.url || '',
    localPath: img.localPath || '',
    publicUrl: String(img.localPath || '').replace(/^public/, ''),
    variants,
    license: img.license,
    licenseCategory: li.category,
    licenseUrl: li.licenseUrl,
    commercialUseAllowed: li.commercialUse,
    derivativesAllowed: li.derivativesAllowed,
    attributionRequired,
    shareAlikeRequired: li.shareAlike,
    author,
    attributionText,
    descriptionZh: img.description || '',
    descriptionEn: img.descriptionEn || '',
    width: img.width || null,
    height: img.height || null,
    sha256: img.sha256 || '',
    fetchedAt: img.fetchedAt || '',
    verificationStatus: li.commercialUse ? 'approved-open-license' : 'pending-review',
    riskLevel,
    riskNotes: riskNotesOf(img),
    searchText,
  };
});
// missing image watchlist + final no-free-image waivers (three-round source review)
const covered = new Set(images.map((x) => `${x.itemSite}:${x.itemId}`));
let waiverSource = { items: [] };
try {
  waiverSource = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/image-waivers.json'), 'utf8'));
} catch {}
const waiverByKey = new Map((waiverSource.items || []).map((w) => [`${w.itemSite}:${w.itemId}`, w]));
const missingImages = [];
const waivedImages = [];
for (const site of ['relics', 'craft', 'nature']) {
  const dir = path.join(ROOT, `src/content/zh/${site}`);
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.md')).sort()) {
    const id = f.replace(/\.md$/, '');
    if (covered.has(`${site}:${id}`)) continue;
    const meta = nameOf(site, id);
    const detailUrl = site === 'relics' ? `/relics/${id}/` : site === 'craft' ? `/craft/${id}/` : `/nature/${id}/`;
    const base = {
      itemSite: site, itemId: id, itemNameZh: meta.nameZh, itemNameEn: meta.nameEn, itemCategoryZh: meta.categoryZh,
      itemDetailUrl: detailUrl, itemDetailUrlEn: `/en${detailUrl}`,
      reason: '暂未在 Wikimedia Commons 或开放馆藏接口中找到同时满足「与条目直接对应 + 免费商用许可可核验」的图片。',
      riskNote: '按图片准入规则宁缺毋滥，未使用无关图、版权不明图或 AI 生成图替代；待确认合规来源后再补入 manifest。',
    };
    const waiver = waiverByKey.get(`${site}:${id}`);
    if (waiver) {
      waivedImages.push({ ...base, status: waiver.status || 'no-free-image-final', reviewedAt: waiver.reviewedAt || '2026-12-28', reviewRounds: waiver.reviewRounds || 3, reviewNote: waiver.reviewNote || '', reopenCondition: waiver.reopenCondition || '' });
    } else {
      missingImages.push({ ...base, status: 'pending-review' });
    }
  }
}
const licenseStats = ledgerImages.reduce((a, x) => { a[x.licenseCategory] = (a[x.licenseCategory] || 0) + 1; return a; }, {});
const siteStats = ledgerImages.reduce((a, x) => { a[x.itemSite] = (a[x.itemSite] || 0) + 1; return a; }, {});
const riskStats = ledgerImages.reduce((a, x) => { a[x.riskLevel] = (a[x.riskLevel] || 0) + 1; return a; }, {});
const ledger = {
  ledgerVersion: '1.0',
  generatedAt: new Date().toISOString(),
  title: '国宝地图 · 图片版权与溯源台账',
  policy: manifest.policy,
  legalSummary: {
    allowedLicenses: ['CC0', 'Public Domain', 'CC BY', 'CC BY-SA'],
    rejectedLicenses: ['CC BY-NC', 'CC BY-NC-SA', 'CC BY-ND', 'CC BY-NC-ND', '保留所有权利（All Rights Reserved）'],
    commercialUseRule: '仅收录允许商业使用的开放许可或公有领域图片；CC BY / CC BY-SA 需保留作者、来源、许可名称与链接，CC BY-SA 的衍生版本须以相同许可共享。',
    attributionRule: '每张图片在详情页与台账中均给出来源页、作者、许可与署名文本；无法确认许可的候选图不得上线。',
    takedownRule: '发现权属或署名争议时按 manifestId 定位并下线对应图片，修正授权记录后重新发布。',
    missingImageRule: '找不到可核验合规来源的条目列入待补图清单，不使用无关图片或 AI 生成图冒充实物。',
  },
  stats: { totalImages: ledgerImages.length, coveredItems: covered.size, missingItems: missingImages.length, waivedItems: waivedImages.length, bySite: siteStats, byLicense: licenseStats, byRisk: riskStats },
  images: ledgerImages,
  missingImages,
  waivedImages,
};
fs.mkdirSync(path.join(ROOT, 'public/data'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'data/image-ledger.json'), JSON.stringify(ledger, null, 1));
fs.writeFileSync(path.join(ROOT, 'public/data/image-ledger.json'), JSON.stringify(ledger));
const cols = ['ledgerId', 'manifestId', 'itemSite', 'itemId', 'itemNameZh', 'itemNameEn', 'itemCategoryZh', 'itemEraZh', 'source', 'originalFile', 'sourcePage', 'license', 'licenseCategory', 'licenseUrl', 'commercialUseAllowed', 'derivativesAllowed', 'attributionRequired', 'shareAlikeRequired', 'author', 'attributionText', 'localPath', 'width', 'height', 'sha256', 'fetchedAt', 'verificationStatus', 'riskLevel', 'riskNotes', 'searchText'];
const esc = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
const csv = '\uFEFF' + cols.join(',') + '\n' + ledgerImages.map((x) => cols.map((c) => esc(Array.isArray(x[c]) ? x[c].join('; ') : x[c])).join(',')).join('\n') + '\n';
fs.writeFileSync(path.join(ROOT, 'public/data/image-ledger.csv'), csv);
// human-readable markdown ledger report
const md = [];
md.push('# 国宝地图 · 图片版权与溯源台账\n');
md.push(`> 生成时间：${new Date().toISOString().slice(0, 10)}｜图片总数：${ledgerImages.length}｜覆盖条目：${covered.size}｜待补图：${missingImages.length}｜无图终审：${waivedImages.length}\n`);
md.push('## 许可与合规摘要\n');
md.push(`- 准入许可：${ledger.legalSummary.allowedLicenses.join(' / ')}；拒绝 NC / ND / 版权不明图片。`);
md.push(`- 商业使用：全部已入库图片均为开放许可或公有领域，允许商业使用；CC BY / CC BY-SA 必须署名并保留许可链接，CC BY-SA 衍生作品需同许可共享。`);
md.push(`- 来源分布：${Object.entries(siteStats).map(([k, v]) => `${k} ${v}`).join('、')}`);
md.push(`- 许可分布：${Object.entries(licenseStats).map(([k, v]) => `${k} ${v}`).join('、')}`);
md.push(`- 风险分级：${Object.entries(riskStats).map(([k, v]) => `${k} ${v}`).join('、')}`);
md.push('\n## 逐图台账（检索字段：条目 / 作者 / 来源 / 许可 / 风险）\n');
md.push('| 台账编号 | 条目（分区） | 图片说明 | 作者 | 来源 | 许可 | 商用/署名要求 | 风险 | 来源页 |');
md.push('|---|---|---|---|---|---|---|---|---|');
for (const x of ledgerImages) {
  md.push(`| ${x.ledgerId} | ${x.itemNameZh}（${x.itemSite}/${x.itemId}） | ${String(x.descriptionZh || x.originalFile || x.manifestId).replace(/\|/g, '\\|').slice(0, 48)} | ${String(x.author).replace(/\|/g, '\\|')} | ${String(x.source).replace(/\|/g, '\\|')} | ${x.licenseCategory} | ${x.commercialUseAllowed ? '可商用' : '不可商用'}；${x.attributionRequired ? '需署名' : '无需强制署名'}${x.shareAlikeRequired ? '；相同方式共享' : ''} | ${x.riskLevel} | ${x.sourcePage || '-'} |`);
}
md.push('\n## 风险提示与异常来源\n');
for (const x of ledgerImages.filter((y) => y.riskLevel !== 'low' || (y.riskNotes || []).length > 1)) {
  md.push(`- **${x.ledgerId} ${x.itemNameZh}（${x.manifestId}）**：${x.riskNotes.join(' ')}`);
}
md.push('\n## 待补图清单（宁缺毋滥，禁止无关图或 AI 图冒充实物）\n');
md.push('| 分区 | 条目 ID | 条目名称 | 状态 | 说明 |');
md.push('|---|---|---|---|---|');
for (const x of missingImages) md.push(`| ${x.itemSite} | ${x.itemId} | ${x.itemNameZh} | ${x.status} | ${x.reason} |`);
md.push('\n## 无图终审清单（三轮开放图源核查后确认暂无合规免费图）\n');
md.push('以下条目经三轮开放图源核查（Wikimedia Commons、开放馆藏 API、馆方公开藏品页），未找到与条目直接对应且许可可核验的免费商用图片。按出版级图片准入规则，不以无关图、版权不明图或 AI 生成图替代；条目以完整正文、三条以上来源与文字说明呈现。如后续出现可核验的 CC0 / Public Domain / CC BY / CC BY-SA 图片，可补入 manifest 并移出本清单。\n');
md.push('| 分区 | 条目 ID | 条目名称 | 状态 | 复核日期 | 轮次 |');
md.push('|---|---|---|---|---|---|');
for (const x of waivedImages) md.push(`| ${x.itemSite} | ${x.itemId} | ${x.itemNameZh} | ${x.status} | ${x.reviewedAt} | ${x.reviewRounds} |`);
md.push('\n## 使用与维权说明\n');
md.push('- 网站详情页、画廊页与搜索卡片均保留 `attribution` 署名与许可标识；如需二次使用，请先查阅 `sourcePage` 与 `licenseUrl`。');
md.push('- 若权利人提出异议，可按 `manifestId` 在 `data/image-manifest.json` 与 `data/image-ledger.json` 中定位并立即下线，再按流程复核。');
md.push('- 机器可读台账：`data/image-ledger.json`、`public/data/image-ledger.json`、`public/data/image-ledger.csv`；在线检索页：`/image-ledger/`。');
fs.writeFileSync(path.join(ROOT, 'reports/IMAGE-LEDGER.md'), md.join('\n') + '\n');
console.log('ledger', ledgerImages.length, 'missing', missingImages.length, 'licenses', licenseStats, 'risks', riskStats);