// 为 5469 条国保建筑生成 S/A/B 分级清单 → data/content-tiers.json
import fs from 'node:fs';
import path from 'node:path';

const root = 'src/content/zh/buildings';
const items = [];
function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith('.md')) {
      const t = fs.readFileSync(p, 'utf8');
      const get = (k) => (t.match(new RegExp('^' + k + ':\\s*(.+)$', 'm')) || [])[1]?.trim().replace(/^"|"$/g, '') || '';
      items.push({ id: get('id'), batch: get('batch'), category: get('category') });
    }
  }
}
walk(root);
const count = {};
for (const i of items) count[i.batch] = (count[i.batch] || 0) + 1;
console.log('total', items.length, count);

const S = [], A = [], B = [];
for (const i of items) {
  if (i.batch === '第一批' || i.batch === '第二批') S.push(i.id);
  else if (['第三批', '第四批', '第五批'].includes(i.batch)) A.push(i.id);
  else B.push(i.id);
}
fs.writeFileSync('data/content-tiers.json', JSON.stringify({ version: 1, generatedAt: new Date().toISOString(), note: 'S=第一/二批国保；A=第三至五批；B=其余批次。逐条重写按 S→A→B 推进。', tiers: { S, A, B } }, null, 2) + '\n');
console.log('S', S.length, 'A', A.length, 'B', B.length);