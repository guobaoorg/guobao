import fs from 'node:fs';
const p = 'data/fact-reference.json';
const fr = JSON.parse(fs.readFileSync(p, 'utf8'));
const add = [
  { name: '中华鲟', nameEn: 'Chinese Sturgeon', scientificName: 'Acipenser sinensis', category: '鱼类', protection: '国家一级', iucn: '极危(CR)', province: 'hubei' },
  { name: '白唇鹿', nameEn: 'White-lipped Deer', scientificName: 'Przewalskium albirostris', category: '哺乳动物', protection: '国家一级', iucn: '易危(VU)', province: 'qinghai' },
  { name: '藏野驴', nameEn: 'Tibetan Wild Ass', scientificName: 'Equus kiang', category: '哺乳动物', protection: '国家一级', iucn: '无危(LC)', province: 'qinghai' },
  { name: '野牦牛', nameEn: 'Wild Yak', scientificName: 'Bos mutus', category: '哺乳动物', protection: '国家一级', iucn: '易危(VU)', province: 'qinghai' },
  { name: '云豹', nameEn: 'Clouded Leopard', scientificName: 'Neofelis nebulosa', category: '哺乳动物', protection: '国家一级', iucn: '易危(VU)', province: 'yunnan' },
  { name: '中华穿山甲', nameEn: 'Chinese Pangolin', scientificName: 'Manis pentadactyla', category: '哺乳动物', protection: '国家一级', iucn: '极危(CR)', province: 'yunnan' },
  { name: '东北豹', nameEn: 'Amur Leopard', scientificName: 'Panthera pardus orientalis', category: '哺乳动物', protection: '国家一级', iucn: '极危(CR)', province: 'jilin' },
  { name: '黑叶猴', nameEn: "François' Langur", scientificName: 'Trachypithecus francoisi', category: '哺乳动物', protection: '国家一级', iucn: '濒危(EN)', province: 'guizhou' },
  { name: '白头叶猴', nameEn: 'White-headed Langur', scientificName: 'Trachypithecus leucocephalus', category: '哺乳动物', protection: '国家一级', iucn: '极危(CR)', province: 'guangxi' },
];
for (const a of add) if (!fr.flagshipSpecies.some((x) => x.name === a.name)) fr.flagshipSpecies.push(a);
fs.writeFileSync(p, JSON.stringify(fr, null, 2) + '\n', 'utf8');
console.log('species', fr.flagshipSpecies.length);