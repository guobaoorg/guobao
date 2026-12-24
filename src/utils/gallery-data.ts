// 图片画廊数据构建：供 /data/gallery-{zh,en}.json 端点与画廊页首屏 SSR 共用，
// 保证服务端首屏卡片与客户端分页/筛选数据完全一致。
import manifest from '../../data/image-manifest.json';

export interface GalleryItem {
  id: string;
  title: string;
  alt: string;
  src: string;
  theme: string;
  attribution: string;
  license: string;
  href: string;
  width: number;
  height: number;
}

export const GALLERY_PAGE_SIZE = 24;

export function buildGallery(lang: 'zh' | 'en'): GalleryItem[] {
  return (manifest.images || []).map((img: any) => {
    const variants = Array.isArray(img.variants) ? img.variants.slice() : [];
    variants.sort((a: any, b: any) => (b.width || 0) - (a.width || 0));
    const pick =
      variants.find((v: any) => (v.width || 0) >= 800 && (v.width || 0) <= 1000) ||
      variants.find((v: any) => (v.width || 0) >= 480) ||
      variants[variants.length - 1];
    const src = String(pick?.publicUrl || pick?.path || img.localPath || '').replace(/^public/, '');
    const vw = Number(pick?.width) || Number(img.width) || 800;
    const vh = Math.round(((Number(img.height) || 600) * vw) / (Number(img.width) || 800));
    const rawHref = img.itemSite === 'craft'
      ? `/craft/${img.itemId}/`
      : img.itemSite === 'relics'
        ? `/relics/${img.itemId}/`
        : img.itemSite === 'nature'
          ? `/nature/${img.itemId}/`
          : img.itemSite === 'buildings'
            ? `/building/${img.itemId}/`
            : '/';
    return {
      id: String(img.id),
      title: lang === 'zh' ? (img.description || img.itemId) : (img.descriptionEn || img.description || img.itemId),
      alt: lang === 'zh' ? (img.description || img.itemId) : (img.descriptionEn || img.description || img.itemId),
      src,
      theme: img.itemSite === 'buildings' ? 'sites' : img.itemSite,
      attribution: img.attribution || '',
      license: img.license || '',
      href: lang === 'en' ? `/en${rawHref}` : rawHref,
      width: vw,
      height: vh,
    };
  });
}