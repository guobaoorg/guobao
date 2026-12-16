// ============================================================
// 公共 slug/id 生成模块（迁移脚本 + 坐标提取脚本共用）
// ⚠️ 关键：内容文件 id 与坐标文件 id 必须用同一逻辑生成，否则地图点位对不上内容
// ============================================================

/** 省份名 → 省份 id（拼音）映射 */
export const PROV_ID = {
  北京市: 'beijing', 天津市: 'tianjin', 上海市: 'shanghai', 重庆市: 'chongqing',
  河北省: 'hebei', 山西省: 'shanxi', 辽宁省: 'liaoning', 吉林省: 'jilin',
  黑龙江省: 'heilongjiang', 江苏省: 'jiangsu', 浙江省: 'zhejiang', 安徽省: 'anhui',
  福建省: 'fujian', 江西省: 'jiangxi', 山东省: 'shandong', 河南省: 'henan',
  湖北省: 'hubei', 湖南省: 'hunan', 广东省: 'guangdong', 海南省: 'hainan',
  四川省: 'sichuan', 贵州省: 'guizhou', 云南省: 'yunnan', 陕西省: 'shaanxi',
  甘肃省: 'gansu', 青海省: 'qinghai', 台湾省: 'taiwan', 广西壮族自治区: 'guangxi',
  西藏自治区: 'xizang', 宁夏回族自治区: 'ningxia', 新疆维吾尔自治区: 'xinjiang',
  内蒙古自治区: 'neimenggu', 特别行政区: '', 香港特别行政区: 'hongkong', 澳门特别行政区: 'macau',
};

/**
 * slug 生成：用英文名生成稳定 id（kebab-case），无英文时用省份+序号兜底
 * @param nameEN 英文名（可能为空）
 * @param nameCN 中文名（兜底）
 * @param provId 省份 id
 * @returns 形如 beijing-the-palace-museum 的 id
 */
export function slugify(nameEN, nameCN, provId) {
  let base = nameEN
    ? nameEN
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 50)
    : nameCN.replace(/[^\w]/g, '');
  if (!base) base = 'site';
  return `${provId}-${base}`;
}

/**
 * 处理重名冲突：同一省份内 slug 重复时追加序号
 * @param baseSlug 基础 slug
 * @param usedSet 已使用的 slug 集合（会被修改）
 * @returns 唯一 slug
 */
export function dedupeSlug(baseSlug, usedSet) {
  if (!usedSet.has(baseSlug)) {
    usedSet.add(baseSlug);
    return baseSlug;
  }
  let n = 2;
  while (usedSet.has(`${baseSlug}-${n}`)) n++;
  const unique = `${baseSlug}-${n}`;
  usedSet.add(unique);
  return unique;
}

/** 取 trimmed 字符串（null 安全） */
export function n(v) {
  return v == null ? '' : String(v).trim();
}