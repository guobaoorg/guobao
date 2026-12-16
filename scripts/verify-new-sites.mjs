// ============================================================
// 【已退役 · 2026-12-16】本脚本只查结构与元数据，曾把 243 条模板文误判为 222 high。
// 已被 scripts/verify-content.mjs（7 维质量门，CONTENT-STANDARD.md v1.0）取代；
// 仅作历史记录保留，不参与构建 / CI / 质量门。请勿再据此判断内容质量。
// ============================================================
// 三个新分站 AI 多维自验证脚本（第三步 3.1，历史版本）
// 替代人工核验：5 个验证维度全自动化
// 维度1 结构校验 | 维度2 跨字段一致性 | 维度3 知识库交叉比对
// 维度4 内容-元数据一致性 | 维度5 置信度分级
// ============================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FACT_REF = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/fact-reference.json'), 'utf-8'));

// ---------- 维度2 知识库：年代×类别合理性矩阵 ----------
// 合法组合：年代关键词 → 允许的类别集合（子串匹配）
const ERA_CATEGORY_RULES = [
  { eraKeywords: ['战国', '春秋', '西周', '商', '夏'], allowedCategories: ['青铜器', '玉器', '陶器', '漆器', '石刻', '骨角器', '玻璃器', '简牍', '书画', '金银器'] },
  { eraKeywords: ['唐'], allowedCategories: ['青铜器', '金银器', '书画', '石刻', '壁画', '瓷器', '织绣', '漆器', '古籍', '碑帖'] },
  { eraKeywords: ['宋', '辽', '金'], allowedCategories: ['瓷器', '书画', '金银器', '石刻', '织绣', '古籍', '碑帖', '漆器'] },
  { eraKeywords: ['明', '清'], allowedCategories: ['瓷器', '书画', '金银器', '漆器', '织绣', '古籍', '碑帖', '玉器', '石刻'] },
  { eraKeywords: ['新石器'], allowedCategories: ['陶器', '玉器', '骨角器', '石刻'] },
];

// 博物馆 → 省份映射（用于坐标省份一致性校验）
const MUSEUM_PROVINCE = {
  '中国国家博物馆': 'beijing', '故宫博物院': 'beijing', '国家图书馆': 'beijing', '清华大学': 'beijing',
  '上海博物馆': 'shanghai', '天津博物馆': 'tianjin',
  '浙江省博物馆': 'zhejiang', '杭州市博物馆': 'zhejiang', '浙江省文物考古研究所': 'zhejiang',
  '河南博物院': 'henan', '河南省文物研究所': 'henan',
  '淄博市博物馆': 'shandong', '山东省博物馆': 'shandong',
  '安徽博物院': 'anhui', '马鞍山市博物馆': 'anhui', '安徽省文物考古研究所': 'anhui',
  '大同市博物馆': 'shanxi', '山西省考古研究所': 'shanxi', '山西省艺术博物馆(纯阳宫)': 'shanxi',
  '湖北省博物馆': 'hubei', '荆门市博物馆': 'hubei',
  '辽宁省考古研究所': 'liaoning', '辽宁省博物馆': 'liaoning',
  '三星堆博物馆': 'sichuan', '绵阳市博物馆': 'sichuan', '成都金沙遗址博物馆': 'sichuan',
  '甘肃省博物馆': 'gansu', '敦煌研究院': 'gansu',
  '秦始皇兵马俑博物馆': 'shaanxi', '宝鸡青铜器博物馆': 'shaanxi', '陕西历史博物馆': 'shaanxi',
  '茂陵博物馆': 'shaanxi', '西安碑林博物馆': 'shaanxi', '法门寺博物馆': 'shaanxi',
  '新疆维吾尔自治区博物馆': 'xinjiang', '新疆维吾尔自治区文物考古研究所': 'xinjiang',
  '河北博物院': 'hebei', '定州市博物馆': 'hebei',
  '西汉南越王博物馆': 'guangdong',
  '湖南博物院': 'hunan', '湖南大学': 'hunan',
  '青海省文物考古研究所': 'qinghai', '宁夏文物考古研究所': 'ningxia',
  '江西省博物馆': 'jiangxi', '南京博物院': 'jiangsu', '镇江博物馆': 'jiangsu', '苏州博物馆': 'jiangsu',
  '西藏博物馆': 'xizang',
};

// ---------- 工具函数 ----------
function readContent(site, lang) {
  const dir = path.join(ROOT, `src/content/${lang}/${site}`);
  if (!fs.existsSync(dir)) return [];
  const items = [];
  const walk = (current) => {
    for (const item of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, item.name);
      if (item.isDirectory()) walk(full);
      else if (item.name.endsWith('.md')) {
        const { data, content } = matter(fs.readFileSync(full, 'utf-8'));
        items.push({ id: item.name.replace(/\.md$/, ''), data, content, filePath: full });
      }
    }
  };
  walk(dir);
  return items;
}

// 从正文提取 ## 段落
function extractSections(content) {
  const sections = {};
  const lines = content.split(/\r?\n/);
  let current = '';
  const buf = [];
  for (const line of lines) {
    const m = line.match(/^##\s+(.+)$/);
    if (m) {
      if (current) sections[current] = buf.join('\n').trim();
      current = m[1].trim();
      buf.length = 0;
      continue;
    }
    if (current) buf.push(line);
  }
  if (current) sections[current] = buf.join('\n').trim();
  return sections;
}

// 提取正文中的实体（年代/地名/类别关键词）
function extractEntities(text) {
  const entities = { eras: [], places: [], categories: [] };
  // 年代关键词
  const eraKw = ['战国', '春秋', '西周', '商代', '商', '唐代', '唐', '宋代', '宋', '明代', '明', '清代', '清', '汉代', '汉', '秦代', '秦', '北魏', '北齐', '北朝', '隋代', '隋', '元代', '元', '新石器'];
  for (const kw of eraKw) if (text.includes(kw)) entities.eras.push(kw);
  // 省份关键词
  const provKw = Object.keys(MUSEUM_PROVINCE).length ? ['北京', '上海', '天津', '浙江', '杭州', '河南', '山东', '淄博', '安徽', '马鞍山', '山西', '大同', '湖北', '荆门', '辽宁', '四川', '广汉', '绵阳', '成都', '甘肃', '敦煌', '陕西', '西安', '宝鸡', '法门寺', '新疆', '河北', '定州', '广东', '广州', '湖南', '长沙', '青海', '宁夏', '江西', '南京', '镇江', '苏州', '西藏', '拉萨'] : [];
  for (const kw of provKw) if (text.includes(kw)) entities.places.push(kw);
  // 类别关键词
  const catKw = ['青铜器', '玉器', '陶器', '漆器', '石刻', '骨角器', '玻璃器', '简牍', '书画', '金银器', '瓷器', '织绣', '壁画', '古籍', '碑帖', '砖画'];
  for (const kw of catKw) if (text.includes(kw)) entities.categories.push(kw);
  return entities;
}

// ---------- 维度1：结构校验 ----------
function checkStructure(item, site) {
  const errors = [];
  const { data } = item;
  // 必填字段按分站区分：era 只对 relics（文物）必填，nature/craft 无年代字段
  const required = site === 'relics'
    ? ['id', 'name', 'era', 'category']
    : ['id', 'name', 'category'];
  for (const f of required) {
    if (!data[f] || String(data[f]).trim() === '') errors.push(`缺字段 ${f}`);
  }
  // 四段长文非空（relics/nature/craft 结构：简介/历史/本体/价值 或英文对应）
  const sections = extractSections(item.content);
  const sectionKeys = Object.keys(sections);
  if (sectionKeys.length < 3) errors.push(`正文分段不足（仅 ${sectionKeys.length} 段）`);
  return errors;
}

// ---------- 维度2：跨字段一致性 ----------
function checkCrossField(item, site) {
  const warnings = [];
  const { data } = item;

  // 规则A：年代×类别合理性
  const era = String(data.era || '');
  const category = String(data.category || '');
  for (const rule of ERA_CATEGORY_RULES) {
    if (rule.eraKeywords.some((kw) => era.includes(kw))) {
      if (!rule.allowedCategories.includes(category)) {
        warnings.push(`年代×类别可疑：era="${era}" category="${category}"（该年代常见类别：${rule.allowedCategories.join('/')}）`);
      }
      break;
    }
  }

  // 规则B：博物馆省份×坐标省份（relics 专用）
  if (site === 'relics' && data.museum && data.province) {
    const expectedProv = MUSEUM_PROVINCE[data.museum];
    if (expectedProv && expectedProv !== data.province) {
      warnings.push(`博物馆省份×坐标省份不一致：museum="${data.museum}"(应在${expectedProv}) province="${data.province}"`);
    }
  }

  // 规则C：物种×保护级别（nature 专用）
  if (site === 'nature' && data.protection) {
    const validLevels = ['国家一级', '国家二级', '国家级'];
    if (!validLevels.some((lv) => data.protection.includes(lv)) && !String(data.protection).includes('IUCN')) {
      warnings.push(`保护级别可疑：protection="${data.protection}"`);
    }
  }

  return warnings;
}

// ---------- 维度3：知识库交叉比对 ----------
function checkFactReference(item, site) {
  const warnings = [];
  const { data } = item;
  const name = String(data.name || '');

  if (site === 'relics') {
    // 在 195 件禁出文物名录中查找
    const all = [...FACT_REF.forbiddenExportRelics.batch1_2002, ...FACT_REF.forbiddenExportRelics.batch2_2012_painting, ...FACT_REF.forbiddenExportRelics.batch3_2013];
    const ref = all.find((r) => r.name === name || name.includes(r.name) || r.name.includes(name));
    if (ref) {
      // 比对年代/类别/藏地/省份
      if (data.era && !String(data.era).includes(ref.era.split('(')[0]) && !ref.era.includes(String(data.era))) {
        warnings.push(`年代与名录不符：内容"${data.era}" vs 名录"${ref.era}"`);
      }
      if (data.category && data.category !== ref.category) {
        warnings.push(`类别与名录不符：内容"${data.category}" vs 名录"${ref.category}"`);
      }
      if (data.museum && data.museum !== ref.museum) {
        warnings.push(`藏地与名录不符：内容"${data.museum}" vs 名录"${ref.museum}"`);
      }
      if (data.province && data.province !== ref.province) {
        warnings.push(`省份与名录不符：内容"${data.province}" vs 名录"${ref.province}"`);
      }
    } else {
      warnings.push(`不在 195 件禁出文物名录中（名称未匹配）：${name}`);
    }
  }

  if (site === 'nature') {
    const allRef = [
      ...FACT_REF.nationalParks,
      ...FACT_REF.worldNaturalHeritage,
      ...FACT_REF.flagshipSpecies,
    ];
    const ref = allRef.find((r) => r.name === name || name.includes(r.name) || r.name.includes(name));
    if (ref) {
      if (data.province && ref.province && data.province !== ref.province) {
        warnings.push(`省份与参照表不符：内容"${data.province}" vs 参照"${ref.province}"`);
      }
    } else {
      warnings.push(`不在参照表中（物种/公园/遗产名录未匹配）：${name}`);
    }
  }

  return warnings;
}

// ---------- 维度4：内容-元数据一致性 ----------
function checkContentMetadata(item, site) {
  const warnings = [];
  const { data } = item;
  const sections = extractSections(item.content);
  const bodyText = Object.values(sections).join('\n');
  const entities = extractEntities(bodyText);

  // 正文提到的类别与 frontmatter category 一致性
  if (data.category && entities.categories.length > 0) {
    if (!entities.categories.includes(data.category) && !data.category.includes(entities.categories[0])) {
      warnings.push(`正文类别与字段不一致：category="${data.category}" 正文提到="${entities.categories.join('/')}"`);
    }
  }

  // 正文提到的年代与 frontmatter era 一致性（宽松：只要正文提到任一相关年代即可）
  if (data.era && entities.eras.length > 0) {
    const eraMatch = entities.eras.some((e) => String(data.era).includes(e) || e.includes(String(data.era).slice(0, 2)));
    if (!eraMatch) {
      warnings.push(`正文年代与字段不一致：era="${data.era}" 正文提到="${entities.eras.join('/')}"`);
    }
  }

  return warnings;
}

// ---------- 维度5：置信度分级 ----------
function assessConfidence(errors, warnings) {
  if (errors.length > 0) return 'low'; // 结构错误 → 低置信
  const w = warnings.length;
  if (w === 0) return 'high';
  if (w <= 2) return 'medium';
  return 'low';
}

// ---------- 主流程 ----------
function main() {
  console.log('=== 三个新分站 AI 多维自验证 ===\n');
  const report = { high: 0, medium: 0, low: 0, total: 0, details: [] };

  const sites = ['relics', 'nature', 'craft'];
  for (const site of sites) {
    const zhItems = readContent(site, 'zh');
    if (zhItems.length === 0) {
      console.log(`[${site}] 无内容，跳过`);
      continue;
    }

    let siteHigh = 0, siteMedium = 0, siteLow = 0;
    for (const item of zhItems) {
      const errors = checkStructure(item, site);
      const warnings = [
        ...checkCrossField(item, site),
        ...checkFactReference(item, site),
        ...checkContentMetadata(item, site),
      ];
      const confidence = assessConfidence(errors, warnings);

      report.total++;
      if (confidence === 'high') { report.high++; siteHigh++; }
      else if (confidence === 'medium') { report.medium++; siteMedium++; }
      else { report.low++; siteLow++; }

      if (confidence !== 'high') {
        report.details.push({
          site, id: item.id, name: item.data.name, confidence,
          errors, warnings,
        });
      }
    }

    console.log(`[${site}] 共 ${zhItems.length} 条 | high:${siteHigh} medium:${siteMedium} low:${siteLow}`);
  }

  // 输出报告
  const reportPath = path.join(ROOT, 'reports/new-sites-verification.md');
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });

  let md = `# 三个新分站 AI 多维自验证报告\n\n`;
  md += `> 生成时间：${new Date().toISOString()}\n\n`;
  md += `## 总览\n\n`;
  md += `| 指标 | 数量 |\n|------|------|\n`;
  md += `| 总条目 | ${report.total} |\n`;
  md += `| high（多源一致+全规则通过） | ${report.high} |\n`;
  md += `| medium（少量可解释告警） | ${report.medium} |\n`;
  md += `| low（结构错误或无法裁定冲突） | ${report.low} |\n\n`;

  if (report.details.length > 0) {
    md += `## 非 high 条目明细\n\n`;
    for (const d of report.details) {
      md += `### [${d.confidence}] ${d.site} / ${d.id}（${d.name}）\n\n`;
      if (d.errors.length) md += `**结构错误**：\n${d.errors.map((e) => `- ${e}`).join('\n')}\n\n`;
      if (d.warnings.length) md += `**告警**：\n${d.warnings.map((w) => `- ${w}`).join('\n')}\n\n`;
    }
  }

  fs.writeFileSync(reportPath, md, 'utf-8');
  console.log(`\n报告 → ${reportPath}`);
  console.log(`结论：high ${report.high} / medium ${report.medium} / low ${report.low}（共 ${report.total}）`);
}

main();