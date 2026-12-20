import type {
  AdvisorStrategy,
  Competitor,
  ContentDraft,
  CustomerReview,
  GoogleMapsImportResult,
  MarketingGoalId,
  MarketSummary,
  ReviewAnalysisSummary,
  SocialPlatform,
  StoreProfile,
  WorkspaceResponse,
} from '../types';
import type { ParsedCsvReviewRow } from './csv';

const OWNER_STORAGE_KEY = 'hotpot_ai_owner_scope_v1';

function getClientOwnerId(): string {
  try {
    let id = window.localStorage.getItem(OWNER_STORAGE_KEY);
    if (!id || !/^[a-zA-Z0-9_-]{8,64}$/.test(id)) {
      const randomPart =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID().replace(/-/g, '')
          : `${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
      id = `owner_${randomPart}`.slice(0, 48);
      window.localStorage.setItem(OWNER_STORAGE_KEY, id);
    }
    return id;
  } catch {
    return 'default_workspace';
  }
}

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const ownerId = getClientOwnerId();
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'X-HotPot-Owner': ownerId,
      ...(options?.headers ?? {}),
    },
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
  getWorkspace(): Promise<WorkspaceResponse> {
    return requestJson<WorkspaceResponse>('/api/workspace');
  },

  resolveGoogleMapsUrl(url: string): Promise<GoogleMapsImportResult> {
    return requestJson<GoogleMapsImportResult>('/api/google-maps/resolve', {
      method: 'POST',
      body: JSON.stringify({ url }),
    });
  },

  createBusiness(
    draft: Omit<StoreProfile, 'businessId' | 'createdAt' | 'updatedAt'>,
  ): Promise<WorkspaceResponse> {
    return requestJson<WorkspaceResponse>('/api/businesses', {
      method: 'POST',
      body: JSON.stringify(draft),
    });
  },

  loadDemoBusiness(): Promise<WorkspaceResponse> {
    return requestJson<WorkspaceResponse>('/api/businesses/load-demo', {
      method: 'POST',
    });
  },

  switchBusiness(businessId: string): Promise<WorkspaceResponse> {
    return requestJson<WorkspaceResponse>('/api/businesses/switch', {
      method: 'POST',
      body: JSON.stringify({ businessId }),
    });
  },

  deleteBusiness(businessId: string): Promise<WorkspaceResponse> {
    return requestJson<WorkspaceResponse>(
      `/api/businesses/${encodeURIComponent(businessId)}`,
      { method: 'DELETE' },
    );
  },

  saveStore(businessId: string, store: StoreProfile): Promise<WorkspaceResponse> {
    return requestJson<WorkspaceResponse>(
      `/api/businesses/${encodeURIComponent(businessId)}/store`,
      {
        method: 'PUT',
        body: JSON.stringify(store),
      },
    );
  },

  addReview(
    businessId: string,
    payload: {
      author: string;
      source: string;
      date: string;
      rating: number;
      content: string;
      dimensionScores?: Partial<
        Record<'broth' | 'meat' | 'service' | 'ambiance' | 'price' | 'overall', number>
      >;
    },
  ): Promise<{ review: CustomerReview }> {
    return requestJson<{ review: CustomerReview }>(
      `/api/businesses/${encodeURIComponent(businessId)}/reviews`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
  },

  importReviewsCsv(
    businessId: string,
    rows: ParsedCsvReviewRow[],
  ): Promise<{ importedCount: number; reviews: CustomerReview[] }> {
    return requestJson<{ importedCount: number; reviews: CustomerReview[] }>(
      `/api/businesses/${encodeURIComponent(businessId)}/reviews/import-csv`,
      {
        method: 'POST',
        body: JSON.stringify({ rows }),
      },
    );
  },

  deleteReview(businessId: string, id: string): Promise<{ ok: boolean }> {
    return requestJson<{ ok: boolean }>(
      `/api/businesses/${encodeURIComponent(businessId)}/reviews/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
    );
  },

  analyzeReviews(businessId: string): Promise<{ reviewAnalysis: ReviewAnalysisSummary }> {
    return requestJson<{ reviewAnalysis: ReviewAnalysisSummary }>(
      `/api/businesses/${encodeURIComponent(businessId)}/reviews/analyze`,
      { method: 'POST' },
    );
  },

  addCompetitor(
    businessId: string,
    payload: Omit<Competitor, 'id' | 'businessId' | 'updatedAt' | 'isSample'>,
  ): Promise<{ competitor: Competitor }> {
    return requestJson<{ competitor: Competitor }>(
      `/api/businesses/${encodeURIComponent(businessId)}/competitors`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
  },

  updateCompetitor(
    businessId: string,
    id: string,
    payload: Omit<Competitor, 'id' | 'businessId' | 'updatedAt' | 'isSample'>,
  ): Promise<{ competitor: Competitor }> {
    return requestJson<{ competitor: Competitor }>(
      `/api/businesses/${encodeURIComponent(businessId)}/competitors/${encodeURIComponent(id)}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
    );
  },

  deleteCompetitor(businessId: string, id: string): Promise<{ ok: boolean }> {
    return requestJson<{ ok: boolean }>(
      `/api/businesses/${encodeURIComponent(businessId)}/competitors/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
    );
  },

  analyzeMarket(businessId: string): Promise<{ marketSummary: MarketSummary }> {
    return requestJson<{ marketSummary: MarketSummary }>(
      `/api/businesses/${encodeURIComponent(businessId)}/market/analyze`,
      { method: 'POST' },
    );
  },

  generateStrategy(
    businessId: string,
    goalId: MarketingGoalId,
    extraContext: string,
    options?: {
      budgetPreference?: string;
      includeReviews?: boolean;
      includeMarket?: boolean;
    },
  ): Promise<{ strategy: AdvisorStrategy }> {
    return requestJson<{ strategy: AdvisorStrategy }>(
      `/api/businesses/${encodeURIComponent(businessId)}/advisor/generate`,
      {
        method: 'POST',
        body: JSON.stringify({
          goalId,
          extraContext,
          budgetPreference: options?.budgetPreference ?? '',
          includeReviews: options?.includeReviews ?? true,
          includeMarket: options?.includeMarket ?? true,
        }),
      },
    );
  },

  saveContentDraft(
    businessId: string,
    platform: SocialPlatform,
    draft: ContentDraft,
  ): Promise<{ draft: ContentDraft }> {
    return requestJson<{ draft: ContentDraft }>(
      `/api/businesses/${encodeURIComponent(businessId)}/content/${encodeURIComponent(platform)}`,
      {
        method: 'PUT',
        body: JSON.stringify(draft),
      },
    );
  },

  regenerateContent(
    businessId: string,
    payload: {
      platform: SocialPlatform;
      topic: string;
      tone: string;
      sourceGoalLabel?: string;
      sourceStrategyTitle?: string;
      sourceStrategyDescription?: string;
      targetChannel?: string;
      videoDurationTarget?: number;
    },
  ): Promise<{ draft: ContentDraft }> {
    return requestJson<{ draft: ContentDraft }>(
      `/api/businesses/${encodeURIComponent(businessId)}/content/regenerate`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
  },
};
