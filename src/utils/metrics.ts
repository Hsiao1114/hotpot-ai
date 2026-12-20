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

export function formatShortDate(isoOrDate: string): string {
  if (!isoOrDate) return '—';
  const parsed = new Date(isoOrDate);
  if (Number.isNaN(parsed.getTime())) return isoOrDate;
  return `${parsed.getFullYear()}/${String(parsed.getMonth() + 1).padStart(2, '0')}/${String(
    parsed.getDate(),
  ).padStart(2, '0')}`;
}
