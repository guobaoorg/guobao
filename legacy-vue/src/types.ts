// ==================== 数据模型类型定义 ====================

/** 省份元数据（构建时生成，provinces.json） */
export interface ProvinceMeta {
  id: string;
  name: string;      // 中文省名
  nameEn: string;    // 英文省名
  count: number;     // 国保单位数量
}

/** 省份保护级别标签（港澳台特殊处理） */
export type ProtectionLabels = Record<string, string>;

/** 省份元数据文件结构 */
export interface ProvincesFile {
  provinces: ProvinceMeta[];
  protectionLabels: ProtectionLabels;
}

/** 单条国保单位（前端消费格式，与旧 msgpack 字段兼容） */
export interface Building {
  n: string;        // 中文名
  en: string;       // 英文名
  d: string;        // 城市码（province_city）
  did: string;      // 区县码
  dn: string;       // 区县名（中文）
  cn: string;       // 市名（中文）
  e: string;        // 年代（中文）
  t: string;        // 类型/类别（中文）
  pb: string;       // 批次（中文）
  lng: number | null;
  lat: number | null;
  mn: string;       // 市名（按语言）
  desc: string;     // 简介
  hist: string;     // 历史
  arch: string;     // 建筑
  feat: string;     // 特色
  g: string[];      // 标签（按语言）
  pid?: string;     // 运行时附加：省份 id
  p?: string;       // 运行时附加：省份名
  protectionLevel?: string; // 运行时附加：保护级别
}

/** 路线站点中的建筑引用 */
export interface BuildingRef {
  n: string;  // 名称
  p: string;  // 省份 id
  d: string;  // 城市码
  embedded?: Partial<Building>; // 内嵌数据（跨省路线）
}

/** 路线站点 */
export interface TrailStop {
  title: string;
  icon: string;
  content: string;
  poem?: string;
  buildings: BuildingRef[];
}

/** 路线详情（普通路线） */
export interface TrailRoute {
  title: string;
  intro: string;
  stops: TrailStop[];
}

/** 路线元数据（registry.json 条目） */
export interface TrailMeta {
  id: string;
  type: string;
  title: string;
  subtitle: string;
  icon: string;
  color: string;
  bgColor: string;
  description: string;
  fileName: string;
}

/** 跨省路线条目（cross.md 解析结果） */
export interface CrossEntry {
  cid: string;
  n: string;
  d: string;
  l: string;
  e: string;
  t: string;
  g: string[];
  desc: string;
  hist: string;
  arch: string;
  feat: string;
  pb: string;
  wh: boolean;
  why: string;
  sec: Array<{ n: string; p: string }>;
  lat: number | null;
  lng: number | null;
  route: TrailRoute;
}

/** 路线数据文件（普通路线） */
export interface TrailFile {
  id: string;
  type: string;
  title: string;
  subtitle: string;
  icon: string;
  color: string;
  bgColor: string;
  description: string;
  route: TrailRoute;
}

/** 语言 */
export type Lang = 'zh' | 'en';