// ============================================================
// 自定义 content loader：解析 Markdown frontmatter + 正文分段
// 正文按 ## 标题切分为结构化字段（desc/hist/arch/feat）
// 适配 Astro 5 content layer API（LoaderContext + store.add + parseData）
// ============================================================
import matter from 'gray-matter';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Loader, LoaderContext } from 'astro/loaders';

/** 中文正文分段标题 → 字段名 */
const ZH_SECTIONS: Record<string, string> = {
  简介: 'desc',
  历史: 'hist',
  建筑: 'arch',
  特色: 'feat',
  本体: 'arch', // relics/nature/craft 的"本体"段映射到 arch
  价值: 'feat', // "价值"段映射到 feat
};

/** 英文正文分段标题 → 字段名 */
const EN_SECTIONS: Record<string, string> = {
  Introduction: 'desc',
  History: 'hist',
  Architecture: 'arch',
  Features: 'feat',
  Body: 'arch', // relics/nature/craft 英文"Body"段
  Value: 'feat', // "Value"段
};

/** 路线正文分段标题 → 字段名 */
const TRAIL_SECTIONS: Record<string, string> = {
  简介: 'desc',
  路线: 'route',
  Introduction: 'desc',
  Route: 'route',
};

/** 把正文按 ## 标题切分为 { 字段名: 内容 } */
function splitBody(body: string, sectionMap: Record<string, string>) {
  const fields: Record<string, string> = {};
  const lines = body.split(/\r?\n/);
  let currentKey = '';
  let buffer: string[] = [];

  const flush = () => {
    if (currentKey) fields[currentKey] = buffer.join('\n').trim();
    buffer = [];
  };

  for (const line of lines) {
    const m = line.match(/^##\s+(.+)$/);
    if (m) {
      flush();
      currentKey = sectionMap[m[1].trim()] || '';
      continue;
    }
    if (currentKey) buffer.push(line);
  }
  flush();
  return fields;
}

/** 解析单个 markdown 文件 */
function parseFile(filePath: string, collection: string) {
  const raw = fs.readFileSync(filePath, 'utf-8');
  const { data, content } = matter(raw);

  const isZh = collection.endsWith('-zh');
  const isTrail = collection.startsWith('trails');
  const sectionMap = isTrail ? TRAIL_SECTIONS : isZh ? ZH_SECTIONS : EN_SECTIONS;

  const sections = splitBody(content, sectionMap);

  return {
    ...data,
    sections,
    body: content.trim(),
  };
}

/**
 * 自定义 loader：遍历 collection 目录下的 .md 文件
 * collection 名称决定语言/类型（buildings-zh / buildings-en / trails-zh / trails-en）
 */
export function heritageLoader(): Loader {
  return {
    name: 'heritage-loader',
    async load(context: LoaderContext) {
      const { collection, store, parseData, logger, config } = context;

      // 内容目录：相对项目根目录
      const dirName = collection.replace(/-(zh|en)$/, ''); // buildings / trails
      const lang = collection.endsWith('-zh') ? 'zh' : 'en';
      // config.root 可能是 URL 或字符串，统一取路径
      const rootPath =
        typeof config.root === 'string'
          ? config.root
          : config.root instanceof URL
            ? fileURLToPath(config.root)
            : String(config.root);
      const contentDir = path.resolve(rootPath, `src/content/${lang}/${dirName}`);

      if (!fs.existsSync(contentDir)) {
        logger.warn(`内容目录不存在: ${contentDir}`);
        return;
      }

      const files: string[] = [];
      const walk = (current: string) => {
        for (const item of fs.readdirSync(current, { withFileTypes: true })) {
          const full = path.join(current, item.name);
          if (item.isDirectory()) walk(full);
          else if (item.name.endsWith('.md')) files.push(full);
        }
      };
      walk(contentDir);

      logger.info(`[${collection}] 发现 ${files.length} 个内容文件`);

      for (const filePath of files) {
        try {
          // id：相对内容目录的路径（去 .md），如 beijing/beijing-the-palace-museum
          const rel = path.relative(contentDir, filePath).replace(/\\/g, '/');
          const id = rel.replace(/\.md$/, '');

          const parsed = parseFile(filePath, collection);

          // 用 parseData 做 schema 校验 + 解析
          const validated = await parseData({
            id,
            data: parsed as Record<string, unknown>,
            filePath,
          });

          // 调试：打印校验后的数据键
          logger.info(`[${collection}] ${id} → data keys: ${Object.keys(validated).join(',')} | sections keys: ${validated.sections ? Object.keys(validated.sections).join(',') : 'NONE'}`);

          // 写入 store（DataEntry: id + data + filePath + body + digest）
          store.set({
            id,
            data: validated as Record<string, unknown>,
            filePath: path.relative(rootPath, filePath).replace(/\\/g, '/'),
            body: parsed.body,
            digest: context.generateDigest(parsed as Record<string, unknown>),
          });
        } catch (err) {
          logger.error(`解析失败 ${filePath}: ${err}`);
        }
      }
    },
  };
}