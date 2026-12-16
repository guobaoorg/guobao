// ============================================================
// 图片分站引用模块
// 图片存独立图片分站（{主题}img.guobao.org），主站绝对 URL 引用
// 主仓库零图片（控 GitHub 仓库体积）
// ============================================================

/** 主题 → 图片分站域名映射 */
const THEME_IMG_HOSTS: Record<string, string> = {
  sites: 'https://sitesimg.guobao.org',
  relics: 'https://relicsimg.guobao.org',
  nature: 'https://natureimg.guobao.org',
  craft: 'https://craftimg.guobao.org',
};

/** 图片元数据（来自 image-manifest.json） */
export interface ImageMeta {
  id: string;
  type: 'photo' | 'diagram' | 'reconstruction';
  source: 'wikimedia' | 'official' | 'ai-generated';
  license: 'CC-BY-SA-4.0' | 'CC0' | 'public-domain' | 'internal';
  attribution?: string;
  ai_label?: {
    explicit: boolean;
    implicit_metadata: boolean;
    provider: string;
    content_id: string;
  };
  theme: string; // sites/relics/nature/craft
  path: string; // 图片在分站中的相对路径
  width?: number;
  height?: number;
}

/**
 * 构建图片完整 URL
 * @param meta 图片元数据
 * @param variant 变体：main（主图 1200px）/ thumb（缩略图 400px）
 */
export function imageUrl(meta: ImageMeta, variant: 'main' | 'thumb' = 'main'): string {
  const host = THEME_IMG_HOSTS[meta.theme] || THEME_IMG_HOSTS.sites;
  const suffix = variant === 'thumb' ? '.thumb.webp' : '.webp';
  const base = meta.path.replace(/\.(webp|jpg|png)$/, '');
  return `${host}${base}${suffix}`;
}

/**
 * 生成署名文本（CC BY / CC BY-SA 要求）
 */
export function attributionText(meta: ImageMeta): string {
  if (meta.source === 'ai-generated') {
    return 'AI 生成示意图（非实景）';
  }
  if (meta.attribution) {
    const licenseLabel =
      meta.license === 'CC-BY-SA-4.0'
        ? 'CC BY-SA 4.0'
        : meta.license === 'CC0'
          ? 'CC0'
          : meta.license === 'public-domain'
            ? '公有领域'
            : '内部';
    return `${meta.attribution} · ${licenseLabel}`;
  }
  return '';
}

/**
 * 是否为 AI 生成图（需要显著提示）
 */
export function isAiGenerated(meta: ImageMeta): boolean {
  return meta.source === 'ai-generated';
}

/**
 * 图片组件需要的完整信息（供 ImageWithAttribution 组件使用）
 */
export interface ImageDisplay {
  src: string;
  thumbSrc: string;
  alt: string;
  attribution: string;
  aiLabel: boolean;
}

export function toImageDisplay(meta: ImageMeta, alt: string): ImageDisplay {
  return {
    src: imageUrl(meta, 'main'),
    thumbSrc: imageUrl(meta, 'thumb'),
    alt,
    attribution: attributionText(meta),
    aiLabel: isAiGenerated(meta),
  };
}