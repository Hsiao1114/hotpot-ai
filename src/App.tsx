/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { AppShell } from './components/AppShell';
import { BusinessOnboarding } from './components/BusinessOnboarding';
import { ImportConfirmationView } from './components/ImportConfirmationView';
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
  GoogleMapsImportResult,
  MarketingGoalId,
  NavSection,
  SocialPlatform,
  StoreProfile,
  WorkspaceResponse,
} from './types';

type ViewMode = 'workspace' | 'onboarding' | 'confirm_import';

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [workspaceResp, setWorkspaceResp] = useState<WorkspaceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Onboarding / Google Maps import flow
  const [viewMode, setViewMode] = useState<ViewMode>('workspace');
  const [pendingImport, setPendingImport] = useState<GoogleMapsImportResult | null>(null);

  // Delete business confirmation modal (no window.confirm)
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deletingBusiness, setDeletingBusiness] = useState(false);

  // Cross-page handoff state (strictly cleared on business switch)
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
      setWorkspaceResp(data);
      if (!data.currentBusiness || data.businesses.length === 0) {
        setViewMode('onboarding');
      } else {
        setViewMode('workspace');
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : '無法讀取資料，請稍後再試。');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchWorkspace();
  }, [fetchWorkspace]);

  const currentBusiness = workspaceResp?.currentBusiness ?? null;
  const currentBusinessId = currentBusiness?.businessId ?? null;

  const handleNavigate = (section: NavSection) => {
    setActiveSection(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Start Google Maps import flow (first run or adding a secondary business)
  const handleStartAddBusiness = () => {
    setPendingImport(null);
    setViewMode('onboarding');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleImportResolved = (result: GoogleMapsImportResult) => {
    setPendingImport(result);
    setViewMode('confirm_import');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleConfirmCreateBusiness = async (
    draft: Omit<StoreProfile, 'businessId' | 'createdAt' | 'updatedAt'>,
  ) => {
    const nextResp = await api.createBusiness(draft);
    setWorkspaceResp(nextResp);
    setPendingImport(null);
    setAdvisorPrefilledContext('');
    setLinkedStrategy(null);
    setActiveSection('overview');
    setViewMode('workspace');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast('success', `已建立「${draft.name}」專屬工作區。`);
  };

  const handleLoadDemoBusiness = async () => {
    const nextResp = await api.loadDemoBusiness();
    setWorkspaceResp(nextResp);
    setPendingImport(null);
    setAdvisorPrefilledContext('');
    setLinkedStrategy(null);
    setActiveSection('overview');
    setViewMode('workspace');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast('success', '已載入範例火鍋店（川暖手作鍋物）。');
  };

  const handleSwitchBusiness = async (businessId: string) => {
    if (businessId === currentBusinessId) return;
    try {
      const nextResp = await api.switchBusiness(businessId);
      setWorkspaceResp(nextResp);
      setAdvisorPrefilledContext('');
      setLinkedStrategy(null);
      setViewMode('workspace');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      const switchedName = nextResp.currentBusiness?.store.name ?? '指定店家';
      showToast('info', `已切換至「${switchedName}」。`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : '切換店家失敗。');
    }
  };

  const handleConfirmDeleteBusiness = async () => {
    if (!currentBusinessId || !currentBusiness) return;
    const targetName = currentBusiness.store.name;
    setDeletingBusiness(true);
    try {
      const nextResp = await api.deleteBusiness(currentBusinessId);
      setWorkspaceResp(nextResp);
      setConfirmDeleteOpen(false);
      setAdvisorPrefilledContext('');
      setLinkedStrategy(null);
      if (!nextResp.currentBusiness || nextResp.businesses.length === 0) {
        setViewMode('onboarding');
      } else {
        setActiveSection('overview');
        setViewMode('workspace');
      }
      showToast('info', `已刪除「${targetName}」工作區。`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : '刪除店家失敗。');
    } finally {
      setDeletingBusiness(false);
    }
  };

  const handleSaveStore = async (updatedStore: StoreProfile) => {
    if (!currentBusinessId) return;
    try {
      const nextResp = await api.saveStore(currentBusinessId, updatedStore);
      setWorkspaceResp(nextResp);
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
    if (!currentBusinessId) return;
    try {
      const { review } = await api.addReview(currentBusinessId, payload);
      setWorkspaceResp((prev) => {
        if (!prev || !prev.currentBusiness || prev.currentBusiness.businessId !== currentBusinessId) {
          return prev;
        }
        return {
          ...prev,
          currentBusiness: {
            ...prev.currentBusiness,
            reviews: [review, ...prev.currentBusiness.reviews],
          },
          businesses: prev.businesses.map((b) =>
            b.businessId === currentBusinessId ? { ...b, reviewCount: b.reviewCount + 1 } : b,
          ),
        };
      });
      showToast('success', '已新增顧客評論並更新情緒與主題統計。');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : '新增評論失敗。');
    }
  };

  const handleImportCsv = async (rows: ParsedCsvReviewRow[]) => {
    if (!currentBusinessId) return;
    try {
      const { importedCount, reviews } = await api.importReviewsCsv(currentBusinessId, rows);
      setWorkspaceResp((prev) => {
        if (!prev || !prev.currentBusiness || prev.currentBusiness.businessId !== currentBusinessId) {
          return prev;
        }
        return {
          ...prev,
          currentBusiness: {
            ...prev.currentBusiness,
            reviews: [...reviews, ...prev.currentBusiness.reviews],
          },
          businesses: prev.businesses.map((b) =>
            b.businessId === currentBusinessId
              ? { ...b, reviewCount: b.reviewCount + importedCount }
              : b,
          ),
        };
      });
      showToast('success', `已成功匯入 ${importedCount} 筆顧客評論。`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'CSV 匯入失敗。');
    }
  };

  const handleDeleteReview = async (id: string) => {
    if (!currentBusinessId) return;
    try {
      await api.deleteReview(currentBusinessId, id);
      setWorkspaceResp((prev) => {
        if (!prev || !prev.currentBusiness || prev.currentBusiness.businessId !== currentBusinessId) {
          return prev;
        }
        return {
          ...prev,
          currentBusiness: {
            ...prev.currentBusiness,
            reviews: prev.currentBusiness.reviews.filter((r) => r.id !== id),
          },
          businesses: prev.businesses.map((b) =>
            b.businessId === currentBusinessId
              ? { ...b, reviewCount: Math.max(0, b.reviewCount - 1) }
              : b,
          ),
        };
      });
      showToast('info', '已刪除該筆評論。');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : '刪除失敗。');
    }
  };

  const handleAnalyzeReviews = async () => {
    if (!currentBusinessId) return;
    const { reviewAnalysis } = await api.analyzeReviews(currentBusinessId);
    setWorkspaceResp((prev) => {
      if (!prev || !prev.currentBusiness || prev.currentBusiness.businessId !== currentBusinessId) {
        return prev;
      }
      return {
        ...prev,
        currentBusiness: { ...prev.currentBusiness, reviewAnalysis },
      };
    });
    showToast('success', '已完成最新 AI 情緒與主題分析。');
  };

  const handleAddCompetitor = async (
    payload: Omit<Competitor, 'id' | 'businessId' | 'updatedAt' | 'isSample'>,
  ) => {
    if (!currentBusinessId) return;
    try {
      const { competitor } = await api.addCompetitor(currentBusinessId, payload);
      setWorkspaceResp((prev) => {
        if (!prev || !prev.currentBusiness || prev.currentBusiness.businessId !== currentBusinessId) {
          return prev;
        }
        return {
          ...prev,
          currentBusiness: {
            ...prev.currentBusiness,
            competitors: [competitor, ...prev.currentBusiness.competitors],
          },
          businesses: prev.businesses.map((b) =>
            b.businessId === currentBusinessId
              ? { ...b, competitorCount: b.competitorCount + 1 }
              : b,
          ),
        };
      });
      showToast('success', `已新增競品「${competitor.name}」。`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : '新增競品失敗。');
    }
  };

  const handleUpdateCompetitor = async (
    id: string,
    payload: Omit<Competitor, 'id' | 'businessId' | 'updatedAt' | 'isSample'>,
  ) => {
    if (!currentBusinessId) return;
    try {
      const { competitor } = await api.updateCompetitor(currentBusinessId, id, payload);
      setWorkspaceResp((prev) => {
        if (!prev || !prev.currentBusiness || prev.currentBusiness.businessId !== currentBusinessId) {
          return prev;
        }
        return {
          ...prev,
          currentBusiness: {
            ...prev.currentBusiness,
            competitors: prev.currentBusiness.competitors.map((c) =>
              c.id === id ? competitor : c,
            ),
          },
        };
      });
      showToast('success', `已更新競品「${competitor.name}」。`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : '更新競品失敗。');
    }
  };

  const handleDeleteCompetitor = async (id: string) => {
    if (!currentBusinessId) return;
    try {
      await api.deleteCompetitor(currentBusinessId, id);
      setWorkspaceResp((prev) => {
        if (!prev || !prev.currentBusiness || prev.currentBusiness.businessId !== currentBusinessId) {
          return prev;
        }
        return {
          ...prev,
          currentBusiness: {
            ...prev.currentBusiness,
            competitors: prev.currentBusiness.competitors.filter((c) => c.id !== id),
          },
          businesses: prev.businesses.map((b) =>
            b.businessId === currentBusinessId
              ? { ...b, competitorCount: Math.max(0, b.competitorCount - 1) }
              : b,
          ),
        };
      });
      showToast('info', '已移除該家競品資料。');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : '刪除競品失敗。');
    }
  };

  const handleAnalyzeMarket = async () => {
    if (!currentBusinessId) return;
    const { marketSummary } = await api.analyzeMarket(currentBusinessId);
    setWorkspaceResp((prev) => {
      if (!prev || !prev.currentBusiness || prev.currentBusiness.businessId !== currentBusinessId) {
        return prev;
      }
      return {
        ...prev,
        currentBusiness: { ...prev.currentBusiness, marketSummary },
      };
    });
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
    if (!currentBusinessId) return;
    const { strategy } = await api.generateStrategy(currentBusinessId, goalId, extraContext, options);
    setWorkspaceResp((prev) => {
      if (!prev || !prev.currentBusiness || prev.currentBusiness.businessId !== currentBusinessId) {
        return prev;
      }
      return {
        ...prev,
        currentBusiness: {
          ...prev.currentBusiness,
          store: { ...prev.currentBusiness.store, currentGoalId: goalId },
          advisorStrategies: {
            ...prev.currentBusiness.advisorStrategies,
            [goalId]: strategy,
          },
        },
      };
    });
    showToast('success', '已依目前店家資料生成新的行銷策略。');
  };

  const handleConvertStrategyToStudio = (payload: StrategyToStudioPayload) => {
    setLinkedStrategy(payload);
    handleNavigate('studio');
    showToast('info', `已帶入策略「${payload.strategyTitle}」，點擊轉換即可產生貼文與腳本。`);
  };

  const handleSaveDraft = async (platform: SocialPlatform, draft: ContentDraft) => {
    if (!currentBusinessId) return;
    try {
      const { draft: saved } = await api.saveContentDraft(currentBusinessId, platform, draft);
      setWorkspaceResp((prev) => {
        if (!prev || !prev.currentBusiness || prev.currentBusiness.businessId !== currentBusinessId) {
          return prev;
        }
        return {
          ...prev,
          currentBusiness: {
            ...prev.currentBusiness,
            contentDrafts: {
              ...prev.currentBusiness.contentDrafts,
              [platform]: saved,
            },
          },
        };
      });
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
    if (!currentBusinessId) return;
    const { draft } = await api.regenerateContent(currentBusinessId, payload);
    setWorkspaceResp((prev) => {
      if (!prev || !prev.currentBusiness || prev.currentBusiness.businessId !== currentBusinessId) {
        return prev;
      }
      return {
        ...prev,
        currentBusiness: {
          ...prev.currentBusiness,
          contentDrafts: {
            ...prev.currentBusiness.contentDrafts,
            [payload.platform]: draft,
          },
        },
      };
    });
    showToast('success', `已生成最新 ${draft.platformLabel} 貼文與短影音腳本。`);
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

  if (loadError || !workspaceResp) {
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

  // Step 2: Import confirmation screen
  if (viewMode === 'confirm_import' && pendingImport) {
    return (
      <>
        <ImportConfirmationView
          importResult={pendingImport}
          onConfirmCreate={handleConfirmCreateBusiness}
          onReimport={() => {
            setPendingImport(null);
            setViewMode('onboarding');
          }}
          onBack={() => {
            if (currentBusiness) {
              setPendingImport(null);
              setViewMode('workspace');
            } else {
              setPendingImport(null);
              setViewMode('onboarding');
            }
          }}
        />
        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  // Step 1: First-run onboarding or Add/Import business
  if (viewMode === 'onboarding' || !currentBusiness || workspaceResp.businesses.length === 0) {
    return (
      <>
        <BusinessOnboarding
          placesApiConfigured={workspaceResp.placesApiConfigured}
          canCancel={Boolean(currentBusiness && workspaceResp.businesses.length > 0)}
          onCancel={() => setViewMode('workspace')}
          onImportResolved={handleImportResolved}
          onStartManual={handleImportResolved}
          onLoadDemo={handleLoadDemoBusiness}
        />
        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  return (
    <>
      <AppShell
        activeSection={activeSection}
        onSelectSection={handleNavigate}
        businesses={workspaceResp.businesses}
        currentBusinessId={currentBusiness.businessId}
        isDemoStore={Boolean(currentBusiness.store.isDemo)}
        onSwitchBusiness={(id) => void handleSwitchBusiness(id)}
        onAddBusiness={handleStartAddBusiness}
      >
        {activeSection === 'overview' ? (
          <OverviewPage business={currentBusiness} onNavigate={handleNavigate} />
        ) : null}

        {activeSection === 'store' ? (
          <StoreProfilePage
            store={currentBusiness.store}
            onSave={handleSaveStore}
            onOpenGoogleMapsImport={handleStartAddBusiness}
            onRequestDeleteBusiness={() => setConfirmDeleteOpen(true)}
          />
        ) : null}

        {activeSection === 'reviews' ? (
          <ReviewsPage
            storeName={currentBusiness.store.name}
            reviews={currentBusiness.reviews}
            reviewAnalysis={currentBusiness.reviewAnalysis}
            onAddReview={handleAddReview}
            onImportCsv={handleImportCsv}
            onDeleteReview={handleDeleteReview}
            onRunAiAnalysis={handleAnalyzeReviews}
          />
        ) : null}

        {activeSection === 'market' ? (
          <MarketPage
            store={currentBusiness.store}
            competitors={currentBusiness.competitors}
            marketSummary={currentBusiness.marketSummary}
            onAddCompetitor={handleAddCompetitor}
            onUpdateCompetitor={handleUpdateCompetitor}
            onDeleteCompetitor={handleDeleteCompetitor}
            onAnalyzeMarket={handleAnalyzeMarket}
            onUseOpportunityForStrategy={handleUseOpportunityForStrategy}
          />
        ) : null}

        {activeSection === 'advisor' ? (
          <AdvisorPage
            store={currentBusiness.store}
            reviewCount={currentBusiness.reviews.length}
            competitorCount={currentBusiness.competitors.length}
            currentGoalId={currentBusiness.store.currentGoalId}
            strategies={currentBusiness.advisorStrategies}
            prefilledContext={advisorPrefilledContext}
            onClearPrefilledContext={() => setAdvisorPrefilledContext('')}
            onGenerateStrategy={handleGenerateStrategy}
            onConvertStrategyToStudio={handleConvertStrategyToStudio}
          />
        ) : null}

        {activeSection === 'studio' ? (
          <StudioPage
            storeId={currentBusiness.businessId}
            storeName={currentBusiness.store.name}
            drafts={currentBusiness.contentDrafts}
            strategies={currentBusiness.advisorStrategies}
            currentGoalId={currentBusiness.store.currentGoalId}
            linkedStrategy={linkedStrategy}
            onClearLinkedStrategy={() => setLinkedStrategy(null)}
            onSaveDraft={handleSaveDraft}
            onRegenerate={handleRegenerateContent}
            onCopySuccess={(label) => showToast('success', `已複製${label}到剪貼簿。`)}
          />
        ) : null}
      </AppShell>

      {confirmDeleteOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-biz-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#09182B]/60 p-4"
        >
          <div className="w-full max-w-sm rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xl">
            <h2 id="delete-biz-title" className="text-base font-bold text-[#0F2744]">
              確定刪除「{currentBusiness.store.name}」？
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              刪除後，此店家的基本資料、顧客評論、競品紀錄、行銷策略與社群文案草稿將一併移除，但不會影響其他店家的工作區。
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(false)}
                disabled={deletingBusiness}
                className="rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-medium text-[#475569] hover:bg-[#F8FAFC]"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDeleteBusiness()}
                disabled={deletingBusiness}
                className="rounded-lg bg-[#B91C1C] px-4 py-2 text-sm font-medium text-white hover:bg-[#991B1B] disabled:opacity-60"
              >
                {deletingBusiness ? '刪除中...' : '確認刪除'}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}
