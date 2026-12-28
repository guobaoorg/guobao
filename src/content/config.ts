// ============================================================
// Content Collections 配置（Astro 5 content layer API）
// 中英分版：buildings-zh / buildings-en / trails-zh / trails-en
// 自定义 loader：解析 frontmatter + 正文分段（简介/历史/建筑/特色）
// ============================================================
import { defineCollection, z } from 'astro:content';
import { heritageLoader } from './loader';

// ---------- 共享 schema 片段 ----------

// 建筑 frontmatter（中英共用结构，字段值语言不同）
// 显式声明 sections/body（loader 附加的扩展字段），避免被 schema 校验 strip
const buildingSchema = z.object({
  id: z.string(), // 稳定标识（中英同 id 互链）
  name: z.string(), // 名称（中/英）
  province: z.string(), // 省份 id（拼音）
  provinceName: z.string(), // 省份名（中/英）
  city: z.string(), // 城市
  district: z.string().optional(), // 区县
  category: z.string(), // 类别
  era: z.string(), // 年代
  batch: z.string(), // 批次
  tags: z.array(z.string()).default([]), // 标签
  // 内容状态：draft（草稿）/ migrated（已迁移旧内容）/ published（出版级）
  contentStatus: z.enum(['draft', 'migrated', 'published']).default('migrated'),
  // loader 附加字段
  sections: z.record(z.string(), z.string()).default({}),
  body: z.string().default(''),
});

// 路线 frontmatter
const trailSchema = z.object({
  id: z.string(),
  title: z.string(),
  subtitle: z.string().optional(),
  type: z.enum(['game', 'novel', 'journal', 'drama', 'history', 'cross']).default('history'),
  icon: z.string().default('🗺️'),
  color: z.string().default('#B22222'),
  description: z.string().default(''),
  stopCount: z.number().default(0),
  sources: z.array(z.string()).default([]),
  // loader 附加字段
  sections: z.record(z.string(), z.string()).default({}),
  body: z.string().default(''),
});

// ---------- 三个新分站 schema ----------

// relics 文物（可移动文物：禁出文物/镇馆之宝）
const relicSchema = z.object({
  id: z.string(),
  name: z.string(),
  era: z.string(), // 年代
  category: z.string(), // 类别（青铜器/瓷器/书画…）
  collectionType: z.enum(['domestic', 'overseas']).default('domestic'), // 国内馆藏 / 海外馆藏
  museumId: z.string().optional(), // 海外馆藏博物馆稳定 id（对应 museum-coordinates.json 的 byId）
  museum: z.string().default(''), // 藏地博物馆
  province: z.string().default(''), // 藏地省份 id（海外馆藏留空）
  provinceName: z.string().default(''),
  batch: z.number().default(0), // 禁出批次（1/2/3，0=非禁出）
  protection: z.string().default(''), // 保护级别（海外馆藏留空，不使用国内定级）
  excavation: z.string().default(''), // 出土信息
  tags: z.array(z.string()).default([]),
  confidence: z.enum(['high', 'medium', 'low']).default('high'), // AI 验证置信度
  contentStatus: z.enum(['draft', 'verified', 'illustrated', 'published']).default('verified'),
  sources: z.array(z.string()).default([]), // 多源验证记录
  // loader 附加字段
  sections: z.record(z.string(), z.string()).default({}),
  body: z.string().default(''),
});

// nature 自然（物种/公园/遗产/古树）
const natureSchema = z.object({
  id: z.string(),
  name: z.string(),
  nameEn: z.string().default(''),
  scientificName: z.string().default(''), // 学名
  category: z.string(), // 类别（哺乳动物/鸟类/植物/国家公园/世界遗产/古树）
  protection: z.string().default(''), // 保护级别（国家一级/二级）
  iucn: z.string().default(''), // IUCN 受威胁等级
  distribution: z.string().default(''), // 分布区域
  province: z.string().default(''), // 代表省份 id
  provinceName: z.string().default(''),
  tags: z.array(z.string()).default([]),
  confidence: z.enum(['high', 'medium', 'low']).default('high'),
  contentStatus: z.enum(['draft', 'verified', 'illustrated', 'published']).default('verified'),
  sources: z.array(z.string()).default([]),
  // loader 附加字段
  sections: z.record(z.string(), z.string()).default({}),
  body: z.string().default(''),
});

// craft 非遗（传统技艺/美术/表演/医药）
const craftSchema = z.object({
  id: z.string(),
  name: z.string(),
  category: z.string(), // 类别（传统技艺/传统美术/表演艺术/传统医药）
  subCategory: z.string().default(''), // 子类
  level: z.string().default('国家级'), // 级别
  batch: z.string().default(''), // 批次
  origin: z.string().default(''), // 发源/流行地区
  province: z.string().default(''), // 省份 id
  provinceName: z.string().default(''),
  inheritor: z.string().default(''), // 代表性传承人
  tags: z.array(z.string()).default([]),
  confidence: z.enum(['high', 'medium', 'low']).default('high'),
  contentStatus: z.enum(['draft', 'verified', 'illustrated', 'published']).default('verified'),
  sources: z.array(z.string()).default([]),
  // loader 附加字段
  sections: z.record(z.string(), z.string()).default({}),
  body: z.string().default(''),
});

// ---------- collections ----------

export const collections = {
  // 中文版建筑
  'buildings-zh': defineCollection({
    loader: heritageLoader(),
    schema: buildingSchema,
    // @ts-expect-error legacy content loader 运行时支持 srcDir
    srcDir: './src/content/zh/buildings',
  }),
  // 英文版建筑
  'buildings-en': defineCollection({
    loader: heritageLoader(),
    schema: buildingSchema,
    // @ts-expect-error legacy content loader 运行时支持 srcDir
    srcDir: './src/content/en/buildings',
  }),
  // 中文版路线
  'trails-zh': defineCollection({
    loader: heritageLoader(),
    schema: trailSchema,
    // @ts-expect-error legacy content loader 运行时支持 srcDir
    srcDir: './src/content/zh/trails',
  }),
  // 英文版路线
  'trails-en': defineCollection({
    loader: heritageLoader(),
    schema: trailSchema,
    // @ts-expect-error legacy content loader 运行时支持 srcDir
    srcDir: './src/content/en/trails',
  }),

  // ===== 三个新分站 =====
  // relics 文物（中英）
  'relics-zh': defineCollection({
    loader: heritageLoader(),
    schema: relicSchema,
    // @ts-expect-error legacy content loader 运行时支持 srcDir
    srcDir: './src/content/zh/relics',
  }),
  'relics-en': defineCollection({
    loader: heritageLoader(),
    schema: relicSchema,
    // @ts-expect-error legacy content loader 运行时支持 srcDir
    srcDir: './src/content/en/relics',
  }),
  // nature 自然（中英）
  'nature-zh': defineCollection({
    loader: heritageLoader(),
    schema: natureSchema,
    // @ts-expect-error legacy content loader 运行时支持 srcDir
    srcDir: './src/content/zh/nature',
  }),
  'nature-en': defineCollection({
    loader: heritageLoader(),
    schema: natureSchema,
    // @ts-expect-error legacy content loader 运行时支持 srcDir
    srcDir: './src/content/en/nature',
  }),
  // craft 非遗（中英）
  'craft-zh': defineCollection({
    loader: heritageLoader(),
    schema: craftSchema,
    // @ts-expect-error legacy content loader 运行时支持 srcDir
    srcDir: './src/content/zh/craft',
  }),
  'craft-en': defineCollection({
    loader: heritageLoader(),
    schema: craftSchema,
    // @ts-expect-error legacy content loader 运行时支持 srcDir
    srcDir: './src/content/en/craft',
  }),
};