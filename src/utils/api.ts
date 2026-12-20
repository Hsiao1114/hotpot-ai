import type {
  AdvisorStrategy,
  Competitor,
  ContentDraft,
  CustomerReview,
  MarketingGoalId,
  MarketSummary,
  ReviewAnalysisSummary,
  SocialPlatform,
  StoreProfile,
  WorkspaceData,
} from '../types';
import type { ParsedCsvReviewRow } from './csv';

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers ?? {}) },
    ...options,
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      typeof (payload as { error?: unknown }).error === 'string'
        ? (payload as { error: string }).error
        : `請求失敗（狀態碼 ${res.status}）`;
    throw new Error(message);
  }
  return payload as T;
}

export const api = {
  getWorkspace(): Promise<WorkspaceData> {
    return requestJson<WorkspaceData>('/api/workspace');
  },

  saveStore(store: StoreProfile): Promise<{ store: StoreProfile }> {
    return requestJson<{ store: StoreProfile }>('/api/store', {
      method: 'PUT',
      body: JSON.stringify(store),
    });
  },

  addReview(payload: {
    author: string;
    source: string;
    date: string;
    rating: number;
    content: string;
    dimensionScores?: Partial<Record<'broth' | 'meat' | 'service' | 'ambiance' | 'price' | 'overall', number>>;
  }): Promise<{ review: CustomerReview }> {
    return requestJson<{ review: CustomerReview }>('/api/reviews', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  importReviewsCsv(
    rows: ParsedCsvReviewRow[],
  ): Promise<{ importedCount: number; reviews: CustomerReview[] }> {
    return requestJson<{ importedCount: number; reviews: CustomerReview[] }>(
      '/api/reviews/import-csv',
      {
        method: 'POST',
        body: JSON.stringify({ rows }),
      },
    );
  },

  deleteReview(id: string): Promise<{ ok: boolean }> {
    return requestJson<{ ok: boolean }>(`/api/reviews/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  analyzeReviews(): Promise<{ reviewAnalysis: ReviewAnalysisSummary }> {
    return requestJson<{ reviewAnalysis: ReviewAnalysisSummary }>('/api/reviews/analyze', {
      method: 'POST',
    });
  },

  addCompetitor(
    payload: Omit<Competitor, 'id' | 'updatedAt' | 'isSample'>,
  ): Promise<{ competitor: Competitor }> {
    return requestJson<{ competitor: Competitor }>('/api/competitors', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateCompetitor(
    id: string,
    payload: Omit<Competitor, 'id' | 'updatedAt' | 'isSample'>,
  ): Promise<{ competitor: Competitor }> {
    return requestJson<{ competitor: Competitor }>(
      `/api/competitors/${encodeURIComponent(id)}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
    );
  },

  deleteCompetitor(id: string): Promise<{ ok: boolean }> {
    return requestJson<{ ok: boolean }>(`/api/competitors/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  analyzeMarket(): Promise<{ marketSummary: MarketSummary }> {
    return requestJson<{ marketSummary: MarketSummary }>('/api/market/analyze', {
      method: 'POST',
    });
  },

  generateStrategy(
    goalId: MarketingGoalId,
    extraContext: string,
    options?: {
      budgetPreference?: string;
      includeReviews?: boolean;
      includeMarket?: boolean;
    },
  ): Promise<{ strategy: AdvisorStrategy }> {
    return requestJson<{ strategy: AdvisorStrategy }>('/api/advisor/generate', {
      method: 'POST',
      body: JSON.stringify({
        goalId,
        extraContext,
        budgetPreference: options?.budgetPreference ?? '',
        includeReviews: options?.includeReviews ?? true,
        includeMarket: options?.includeMarket ?? true,
      }),
    });
  },

  saveContentDraft(
    platform: SocialPlatform,
    draft: ContentDraft,
  ): Promise<{ draft: ContentDraft }> {
    return requestJson<{ draft: ContentDraft }>(
      `/api/content/${encodeURIComponent(platform)}`,
      {
        method: 'PUT',
        body: JSON.stringify(draft),
      },
    );
  },

  regenerateContent(payload: {
    platform: SocialPlatform;
    topic: string;
    tone: string;
    sourceGoalLabel?: string;
    sourceStrategyTitle?: string;
    sourceStrategyDescription?: string;
    targetChannel?: string;
    videoDurationTarget?: number;
  }): Promise<{ draft: ContentDraft }> {
    return requestJson<{ draft: ContentDraft }>('/api/content/regenerate', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  resetDemo(): Promise<WorkspaceData> {
    return requestJson<WorkspaceData>('/api/reset-demo', {
      method: 'POST',
    });
  },
};
