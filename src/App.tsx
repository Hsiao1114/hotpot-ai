/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { AppShell } from './components/AppShell';
import { ToastBanner, type ToastMessage } from './components/Toast';
import { OverviewPage } from './pages/OverviewPage';
import { StoreProfilePage } from './pages/StoreProfilePage';
import { ReviewsPage } from './pages/ReviewsPage';
import { MarketPage } from './pages/MarketPage';
import { AdvisorPage, type StrategyToStudioPayload } from './pages/AdvisorPage';
import { StudioPage } from './pages/StudioPage';
import { api } from './utils/api';
import type { ParsedCsvReviewRow } from './utils/csv';
import type {
  Competitor,
  ContentDraft,
  DimensionScores,
  MarketingGoalId,
  NavSection,
  SocialPlatform,
  StoreProfile,
  WorkspaceData,
} from './types';

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [workspace, setWorkspace] = useState<WorkspaceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [isResetting, setIsResetting] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  // Cross-page handoff state
  const [advisorPrefilledContext, setAdvisorPrefilledContext] = useState('');
  const [linkedStrategy, setLinkedStrategy] = useState<StrategyToStudioPayload | null>(null);

  const showToast = useCallback((type: ToastMessage['type'], text: string) => {
    const id = Date.now();
    setToast({ id, type, text });
    window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 3600);
  }, []);

  const fetchWorkspace = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await api.getWorkspace();
      setWorkspace(data);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : '無法讀取資料，請稍後再試。');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchWorkspace();
  }, [fetchWorkspace]);

  const handleNavigate = (section: NavSection) => {
    setActiveSection(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveStore = async (updatedStore: StoreProfile) => {
    try {
      const { store } = await api.saveStore(updatedStore);
      setWorkspace((prev) => (prev ? { ...prev, store } : prev));
      showToast('success', '已保存店家資料與菜單設定。');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : '儲存失敗。');
    }
  };

  const handleAddReview = async (payload: {
    author: string;
    source: string;
    date: string;
    rating: number;
    content: string;
    dimensionScores?: Partial<DimensionScores>;
  }) => {
    try {
      const { review } = await api.addReview(payload);
      setWorkspace((prev) =>
        prev ? { ...prev, reviews: [review, ...prev.reviews] } : prev,
      );
      showToast('success', '已新增顧客評論並更新情緒與主題統計。');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : '新增評論失敗。');
    }
  };

  const handleImportCsv = async (rows: ParsedCsvReviewRow[]) => {
    try {
      const { importedCount, reviews } = await api.importReviewsCsv(rows);
      setWorkspace((prev) =>
        prev ? { ...prev, reviews: [...reviews, ...prev.reviews] } : prev,
      );
      showToast('success', `已成功匯入 ${importedCount} 筆顧客評論。`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'CSV 匯入失敗。');
    }
  };

  const handleDeleteReview = async (id: string) => {
    try {
      await api.deleteReview(id);
      setWorkspace((prev) =>
        prev ? { ...prev, reviews: prev.reviews.filter((r) => r.id !== id) } : prev,
      );
      showToast('info', '已刪除該筆評論。');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : '刪除失敗。');
    }
  };

  const handleAnalyzeReviews = async () => {
    const { reviewAnalysis } = await api.analyzeReviews();
    setWorkspace((prev) => (prev ? { ...prev, reviewAnalysis } : prev));
    showToast('success', '已完成最新 AI 情緒與主題分析。');
  };

  const handleAddCompetitor = async (
    payload: Omit<Competitor, 'id' | 'updatedAt' | 'isSample'>,
  ) => {
    try {
      const { competitor } = await api.addCompetitor(payload);
      setWorkspace((prev) =>
        prev ? { ...prev, competitors: [competitor, ...prev.competitors] } : prev,
      );
      showToast('success', `已新增競品「${competitor.name}」。`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : '新增競品失敗。');
    }
  };

  const handleUpdateCompetitor = async (
    id: string,
    payload: Omit<Competitor, 'id' | 'updatedAt' | 'isSample'>,
  ) => {
    try {
      const { competitor } = await api.updateCompetitor(id, payload);
      setWorkspace((prev) =>
        prev
          ? {
              ...prev,
              competitors: prev.competitors.map((c) => (c.id === id ? competitor : c)),
            }
          : prev,
      );
      showToast('success', `已更新競品「${competitor.name}」。`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : '更新競品失敗。');
    }
  };

  const handleDeleteCompetitor = async (id: string) => {
    try {
      await api.deleteCompetitor(id);
      setWorkspace((prev) =>
        prev ? { ...prev, competitors: prev.competitors.filter((c) => c.id !== id) } : prev,
      );
      showToast('info', '已移除該家競品資料。');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : '刪除競品失敗。');
    }
  };

  const handleAnalyzeMarket = async () => {
    const { marketSummary } = await api.analyzeMarket();
    setWorkspace((prev) => (prev ? { ...prev, marketSummary } : prev));
    showToast('success', '已更新市場觀察與機會摘要。');
  };

  const handleUseOpportunityForStrategy = (opportunityText: string) => {
    setAdvisorPrefilledContext(opportunityText);
    handleNavigate('advisor');
    showToast('info', '已將市場機會帶入 AI 行銷顧問，可點擊產生策略。');
  };

  const handleGenerateStrategy = async (
    goalId: MarketingGoalId,
    extraContext: string,
    options: {
      budgetPreference: string;
      includeReviews: boolean;
      includeMarket: boolean;
    },
  ) => {
    const { strategy } = await api.generateStrategy(goalId, extraContext, options);
    setWorkspace((prev) =>
      prev
        ? {
            ...prev,
            store: { ...prev.store, currentGoalId: goalId },
            advisorStrategies: {
              ...prev.advisorStrategies,
              [goalId]: strategy,
            },
          }
        : prev,
    );
    showToast('success', '已依店家資料生成新的行銷策略。');
  };

  const handleConvertStrategyToStudio = (payload: StrategyToStudioPayload) => {
    setLinkedStrategy(payload);
    handleNavigate('studio');
    showToast('info', `已帶入策略「${payload.strategyTitle}」，點擊轉換即可產生貼文與腳本。`);
  };

  const handleSaveDraft = async (platform: SocialPlatform, draft: ContentDraft) => {
    try {
      const { draft: saved } = await api.saveContentDraft(platform, draft);
      setWorkspace((prev) =>
        prev
          ? {
              ...prev,
              contentDrafts: {
                ...prev.contentDrafts,
                [platform]: saved,
              },
            }
          : prev,
      );
      showToast('success', '已儲存貼文編輯內容。');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : '儲存文案失敗。');
    }
  };

  const handleRegenerateContent = async (payload: {
    platform: SocialPlatform;
    topic: string;
    tone: string;
    sourceGoalLabel?: string;
    sourceStrategyTitle?: string;
    sourceStrategyDescription?: string;
    targetChannel?: string;
    videoDurationTarget?: number;
  }) => {
    const { draft } = await api.regenerateContent(payload);
    setWorkspace((prev) =>
      prev
        ? {
            ...prev,
            contentDrafts: {
              ...prev.contentDrafts,
              [payload.platform]: draft,
            },
          }
        : prev,
    );
    showToast('success', `已生成最新 ${draft.platformLabel} 貼文與短影音腳本。`);
  };

  const handleConfirmResetDemo = async () => {
    setConfirmResetOpen(false);
    setIsResetting(true);
    try {
      const seeded = await api.resetDemo();
      setWorkspace(seeded);
      showToast('success', '已重置為初始範例資料。');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : '重置失敗。');
    } finally {
      setIsResetting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F6F9] px-6">
        <div className="w-full max-w-md space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-8">
          <div className="h-5 w-32 animate-pulse rounded bg-[#E2E8F0]" />
          <div className="h-4 w-full animate-pulse rounded bg-[#F1F5F9]" />
          <div className="h-4 w-4/5 animate-pulse rounded bg-[#F1F5F9]" />
          <p className="pt-2 text-xs text-[#64748B]">正在載入 HotPot AI 管理平台...</p>
        </div>
      </div>
    );
  }

  if (loadError || !workspace) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F6F9] px-6">
        <div className="w-full max-w-md rounded-xl border border-[#E2E8F0] bg-white p-8 text-center">
          <h1 className="text-lg font-bold text-[#0F2744]">暫時無法載入資料</h1>
          <p className="mt-2 text-sm text-[#475569]">{loadError || '請稍後重新整理頁面。'}</p>
          <button
            type="button"
            onClick={() => void fetchWorkspace()}
            className="mt-5 rounded-lg bg-[#0F2744] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#16355C]"
          >
            重新載入
          </button>
        </div>
      </div>
    );
  }

  const hasAnySample = Boolean(
    workspace.store.isSample ||
      workspace.reviews.some((r) => r.isSample) ||
      workspace.competitors.some((c) => c.isSample) ||
      workspace.reviewAnalysis?.source === 'sample' ||
      workspace.marketSummary?.source === 'sample',
  );

  return (
    <>
      <AppShell
        activeSection={activeSection}
        onSelectSection={handleNavigate}
        storeName={workspace.store.name}
        branchName={workspace.store.branchName}
        hasAnySample={hasAnySample}
        onResetDemo={() => setConfirmResetOpen(true)}
        isResetting={isResetting}
      >
        {activeSection === 'overview' ? (
          <OverviewPage data={workspace} onNavigate={handleNavigate} />
        ) : null}

        {activeSection === 'store' ? (
          <StoreProfilePage store={workspace.store} onSave={handleSaveStore} />
        ) : null}

        {activeSection === 'reviews' ? (
          <ReviewsPage
            reviews={workspace.reviews}
            reviewAnalysis={workspace.reviewAnalysis}
            onAddReview={handleAddReview}
            onImportCsv={handleImportCsv}
            onDeleteReview={handleDeleteReview}
            onRunAiAnalysis={handleAnalyzeReviews}
          />
        ) : null}

        {activeSection === 'market' ? (
          <MarketPage
            store={workspace.store}
            competitors={workspace.competitors}
            marketSummary={workspace.marketSummary}
            onAddCompetitor={handleAddCompetitor}
            onUpdateCompetitor={handleUpdateCompetitor}
            onDeleteCompetitor={handleDeleteCompetitor}
            onAnalyzeMarket={handleAnalyzeMarket}
            onUseOpportunityForStrategy={handleUseOpportunityForStrategy}
          />
        ) : null}

        {activeSection === 'advisor' ? (
          <AdvisorPage
            store={workspace.store}
            reviewCount={workspace.reviews.length}
            competitorCount={workspace.competitors.length}
            currentGoalId={workspace.store.currentGoalId}
            strategies={workspace.advisorStrategies}
            prefilledContext={advisorPrefilledContext}
            onClearPrefilledContext={() => setAdvisorPrefilledContext('')}
            onGenerateStrategy={handleGenerateStrategy}
            onConvertStrategyToStudio={handleConvertStrategyToStudio}
          />
        ) : null}

        {activeSection === 'studio' ? (
          <StudioPage
            drafts={workspace.contentDrafts}
            strategies={workspace.advisorStrategies}
            currentGoalId={workspace.store.currentGoalId}
            linkedStrategy={linkedStrategy}
            onClearLinkedStrategy={() => setLinkedStrategy(null)}
            onSaveDraft={handleSaveDraft}
            onRegenerate={handleRegenerateContent}
            onCopySuccess={(label) => showToast('success', `已複製${label}到剪貼簿。`)}
          />
        ) : null}
      </AppShell>

      {confirmResetOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#09182B]/60 p-4"
        >
          <div className="w-full max-w-sm rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xl">
            <h2 id="reset-dialog-title" className="text-base font-bold text-[#0F2744]">
              確定重置為範例資料？
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              重置後，目前儲存的店家資料、新增評論、競品資訊與文案修改將恢復為初始的範例資料。
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-medium text-[#475569] hover:bg-[#F8FAFC]"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmResetDemo()}
                className="rounded-lg bg-[#0F2744] px-4 py-2 text-sm font-medium text-white hover:bg-[#16355C]"
              >
                確認重置
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}
