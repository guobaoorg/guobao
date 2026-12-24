// 英文页文物类别显示层映射：部分海外馆藏条目的 category 字段仍为中文类别名
// 仅在展示/索引层转换，不改动内容文件（内容字段归内容轮次）
const RELIC_CATEGORY_EN: Record<string, string> = {
  瓷器: 'Porcelain',
  书画: 'Painting & Calligraphy',
  青铜器: 'Bronze',
  玉器: 'Jade',
  竹木器: 'Bamboo, Wood & Lacquer',
  金银器: 'Gold & Silver',
  漆器: 'Lacquerware',
};

export function relicCategoryEn(category: string): string {
  if (!category) return category;
  return RELIC_CATEGORY_EN[category] || category;
}