import type { CustomerReview, ReviewDimensionKey } from '../types';
import { DIMENSION_LABELS } from '../types';

export interface DimensionMetric {
  key: ReviewDimensionKey;
  label: string;
  average: number | null;
  count: number;
}

export function computeReviewMetrics(reviews: CustomerReview[]) {
  if (reviews.length === 0) {
    return {
      total: 0,
      avgRating: 0,
      positiveRate: 0,
      positiveCount: 0,
      neutralCount: 0,
      negativeCount: 0,
      dimensions: (Object.keys(DIMENSION_LABELS) as ReviewDimensionKey[]).map((key) => ({
        key,
        label: DIMENSION_LABELS[key],
        average: null,
        count: 0,
      })),
    };
  }

  const total = reviews.length;
  const sumRating = reviews.reduce((acc, r) => acc + r.rating, 0);
  const positiveCount = reviews.filter((r) => r.sentiment === 'positive').length;
  const neutralCount = reviews.filter((r) => r.sentiment === 'neutral').length;
  const negativeCount = reviews.filter((r) => r.sentiment === 'negative').length;

  const dimensions: DimensionMetric[] = (
    Object.keys(DIMENSION_LABELS) as ReviewDimensionKey[]
  ).map((key) => {
    const scores = reviews
      .map((r) => r.dimensionScores?.[key])
      .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
    const average =
      scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : null;
    return {
      key,
      label: DIMENSION_LABELS[key],
      average: average !== null ? Number(average.toFixed(1)) : null,
      count: scores.length,
    };
  });

  return {
    total,
    avgRating: Number((sumRating / total).toFixed(1)),
    positiveRate: Math.round((positiveCount / total) * 100),
    positiveCount,
    neutralCount,
    negativeCount,
    dimensions,
  };
}

export interface TopicClusterStat {
  id: string;
  label: string;
  keywords: string[];
  count: number;
  positive: number;
  neutral: number;
  negative: number;
  avgRating: number | null;
  sentimentTone: 'positive' | 'mixed' | 'negative';
  matchedKeywords: string[];
}

const TOPIC_DEFINITIONS: Array<{ id: string; label: string; keywords: string[] }> = [
  { id: 'broth', label: '湯底風味', keywords: ['湯', '湯底', '雞白湯', '麻辣', '青花椒', '口渴', '湯頭', '昆布'] },
  { id: 'meat', label: '肉品與海鮮', keywords: ['肉', '牛小排', '松阪豬', '牛', '豬', '雞', '油花', '蛤蜊', '鮮'] },
  { id: 'ambiance', label: '環境與排煙', keywords: ['裝潢', '桌距', '嬰兒', '油煙', '味', '安靜', '環境', '空間', '寬敞'] },
  { id: 'service', label: '服務與尖峰節奏', keywords: ['店員', '貼心', '加湯', '結帳', '塞車', '巡場', '服務', '等了', '慢'] },
  { id: 'price', label: '價格與優惠感', keywords: ['價', 'cp', '划算', '偏中高', '貴', '商業鍋', '優惠', '元', '四人'] },
  { id: 'addons', label: '附餐甜點與回訪', keywords: ['菜盤', '鴨血', '烏梅', '冰沙', '甜點', '冰淇淋', '自助', '集點', '回訪'] },
];

export function computeTopicBreakdown(reviews: CustomerReview[]): TopicClusterStat[] {
  return TOPIC_DEFINITIONS.map((def) => {
    const matchedReviews = reviews.filter((r) => {
      const hay = `${r.content} ${r.mentionedKeywords.join(' ')}`.toLowerCase();
      return def.keywords.some((kw) => hay.includes(kw.toLowerCase()));
    });

    const positive = matchedReviews.filter((r) => r.sentiment === 'positive').length;
    const neutral = matchedReviews.filter((r) => r.sentiment === 'neutral').length;
    const negative = matchedReviews.filter((r) => r.sentiment === 'negative').length;
    const count = matchedReviews.length;
    const avgRating =
      count > 0
        ? Number((matchedReviews.reduce((acc, r) => acc + r.rating, 0) / count).toFixed(1))
        : null;

    const sentimentTone: TopicClusterStat['sentimentTone'] =
      count === 0
        ? 'mixed'
        : negative > positive
          ? 'negative'
          : positive / count >= 0.65 && negative === 0
            ? 'positive'
            : 'mixed';

    const hitKeywords: string[] = [];
    for (const kw of def.keywords) {
      if (
        matchedReviews.some((r) =>
          `${r.content} ${r.mentionedKeywords.join(' ')}`.toLowerCase().includes(kw.toLowerCase()),
        )
      ) {
        hitKeywords.push(kw);
      }
      if (hitKeywords.length >= 4) break;
    }

    return {
      id: def.id,
      label: def.label,
      keywords: def.keywords,
      count,
      positive,
      neutral,
      negative,
      avgRating,
      sentimentTone,
      matchedKeywords: hitKeywords,
    };
  }).sort((a, b) => b.count - a.count);
}

export interface ParsedPriceRange {
  min: number;
  max: number;
  mid: number;
}

export function parsePriceRangeText(raw: string): ParsedPriceRange | null {
  if (!raw) return null;
  const cleaned = raw.replace(/,/g, '');
  const nums = cleaned.match(/\d{2,5}/g)?.map((n) => Number(n)).filter((n) => n > 0 && n < 20000);
  if (!nums || nums.length === 0) return null;
  if (nums.length === 1) return { min: nums[0], max: nums[0], mid: nums[0] };
  const min = Math.min(...nums);
  const max = Math.max(...nums);
  return { min, max, mid: Math.round((min + max) / 2) };
}

export function formatShortDate(isoOrDate: string): string {
  if (!isoOrDate) return '—';
  const parsed = new Date(isoOrDate);
  if (Number.isNaN(parsed.getTime())) return isoOrDate;
  return `${parsed.getFullYear()}/${String(parsed.getMonth() + 1).padStart(2, '0')}/${String(
    parsed.getDate(),
  ).padStart(2, '0')}`;
}

