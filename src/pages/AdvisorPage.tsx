import { useEffect, useState } from 'react';
import { AlertCircle, ArrowRight, Info } from 'lucide-react';
import type {
  AdvisorStrategy,
  MarketingGoalId,
  StoreProfile,
} from '../types';
import { MARKETING_GOALS, STORE_FIELD_LABELS } from '../types';
import { formatShortDate } from '../utils/metrics';

export interface StrategyToStudioPayload {
  goalId: MarketingGoalId;
  goalLabel: string;
  strategyIndex: number;
  strategyTitle: string;
  strategyDescription: string;
  channel: string;
}

interface AdvisorPageProps {
  store: StoreProfile;
  reviewCount: number;
  competitorCount: number;
  currentGoalId: MarketingGoalId;
  strategies: Partial<Record<MarketingGoalId, AdvisorStrategy>>;
  prefilledContext: string;
  onClearPrefilledContext: () => void;
  onGenerateStrategy: (
    goalId: MarketingGoalId,
    extraContext: string,
    options: {
      budgetPreference: string;
      includeReviews: boolean;
      includeMarket: boolean;
    },
  ) => Promise<void>;
  onConvertStrategyToStudio: (payload: StrategyToStudioPayload) => void;
}

export function AdvisorPage({
  store,
  reviewCount,
  competitorCount,
  currentGoalId,
  strategies,
  prefilledContext,
  onClearPrefilledContext,
  onGenerateStrategy,
  onConvertStrategyToStudio,
}: AdvisorPageProps) {
  const [selectedGoal, setSelectedGoal] = useState<MarketingGoalId>(currentGoalId);
  const [extraContext, setExtraContext] = useState('');
  const [budgetPreference, setBudgetPreference] = useState('低成本優先（免大型廣告預算）');
  const [includeReviews, setIncludeReviews] = useState(true);
  const [includeMarket, setIncludeMarket] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [aiError, setAiError] = useState('');

  // Reset goal & transient state when switching business
  useEffect(() => {
    setSelectedGoal(currentGoalId);
    setAiError('');
  }, [store.businessId, currentGoalId]);

  useEffect(() => {
    if (prefilledContext) {
      setExtraContext(`請針對此市場機會規劃策略：${prefilledContext}`);
      onClearPrefilledContext();
    }
  }, [prefilledContext, onClearPrefilledContext]);

  const strategy = strategies[selectedGoal];
  const signatureCount = store.menuItems.filter((m) => m.isSignature).length;
  const selectedGoalMeta =
    MARKETING_GOALS.find((g) => g.id === selectedGoal) ?? MARKETING_GOALS[0];

  const missingFieldNames = Object.entries(store.fieldSources || {})
    .filter(([, src]) => src === 'missing')
    .map(([key]) => STORE_FIELD_LABELS[key] || key);

  const handleGenerate = async () => {
    setAiError('');
    setGenerating(true);
    try {
      await onGenerateStrategy(selectedGoal, extraContext, {
        budgetPreference,
        includeReviews,
        includeMarket,
      });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : '無法產生行銷策略。');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0F2744]">AI 行銷顧問</h2>
          <p className="mt-1 text-sm text-[#475569]">
            嚴格依據「{store.name}」的店家資料、評論與競品差異，產出專屬行銷策略並一鍵轉成貼文與短影音腳本。
          </p>
        </div>
        {strategy?.coreStrategies?.[0] ? (
          <button
            type="button"
            onClick={() => {
              const first = strategy.coreStrategies[0];
              if (first) {
                onConvertStrategyToStudio({
                  goalId: strategy.goalId,
                  goalLabel: strategy.goalLabel,
                  strategyIndex: 0,
                  strategyTitle: first.title,
                  strategyDescription: first.description,
                  channel: first.channel,
                });
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-medium text-[#0F2744] hover:bg-[#F8FAFC] whitespace-nowrap shrink-0"
          >
            <span>將主策略轉成貼文腳本</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {/* Store Data Basis Summary */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white px-6 py-4 space-y-2">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#475569]">
          <span className="font-semibold text-[#0F2744]">目前引用店家資料依據</span>
          <span aria-hidden="true" className="text-[#CBD5E1]">|</span>
          <span>
            {store.name}
            {store.averageSpend > 0
              ? `（均消 NT$ ${store.averageSpend.toLocaleString()}${store.seatCount > 0 ? ` · ${store.seatCount} 席` : ''}）`
              : store.priceRange
                ? `（${store.priceRange}）`
                : '（客單價尚未提供）'}
          </span>
          <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
          <span className="tabular-nums">湯底 {store.broths.length} 種</span>
          <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
          <span className="tabular-nums">招牌菜 {signatureCount} 項</span>
          <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
          <span className="tabular-nums">評論 {reviewCount} 則</span>
          <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
          <span className="tabular-nums">競品 {competitorCount} 家</span>
        </div>
        {missingFieldNames.length > 0 ? (
          <p className="text-[11px] text-[#64748B] leading-relaxed">
            提醒：目前尚有 {missingFieldNames.length} 項欄位標記為「尚未提供」（
            {missingFieldNames.slice(0, 6).join('、')}
            {missingFieldNames.length > 6 ? ' 等' : ''}
            ），AI 生成策略時會避開編造這些未提供的資訊。
          </p>
        ) : null}
      </section>

      {/* Goal Selection & Grounding Controls */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-5">
        <h3 className="text-sm font-semibold text-[#0F2744]">步驟 1：選擇行銷目標與參考條件</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {MARKETING_GOALS.map((goal) => {
            const active = selectedGoal === goal.id;
            const hasGenerated = Boolean(strategies[goal.id]);
            return (
              <button
                key={goal.id}
                type="button"
                onClick={() => {
                  setSelectedGoal(goal.id);
                  setAiError('');
                }}
                className={`rounded-lg border p-3.5 text-left transition-colors ${
                  active
                    ? 'border-[#0F2744] bg-[#0F2744] text-white'
                    : 'border-[#E2E8F0] bg-white text-[#0F2744] hover:bg-[#F8FAFC]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold">{goal.label}</p>
                  {hasGenerated ? (
                    <span
                      className={`text-[10px] whitespace-nowrap ${
                        active ? 'text-slate-200' : 'text-[#166534]'
                      }`}
                    >
                      已產出
                    </span>
                  ) : null}
                </div>
                <p
                  className={`mt-1.5 text-xs leading-relaxed ${
                    active ? 'text-slate-200' : 'text-[#64748B]'
                  }`}
                >
                  {goal.description}
                </p>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-4 border-t border-[#E2E8F0] pt-4 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-3">
            <label htmlFor="budget-pref" className="block text-xs font-medium text-[#334155]">
              預算偏好
            </label>
            <select
              id="budget-pref"
              value={budgetPreference}
              onChange={(e) => setBudgetPreference(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2.5 text-sm focus:border-[#1F487A] focus:outline-none"
            >
              <option value="低成本優先（免大型廣告預算）">低成本優先（免大型廣告）</option>
              <option value="每月 NT$ 5,000 以內小額曝光">每月 NT$ 5,000 以內</option>
              <option value="每月 NT$ 15,000 以內成長推廣">每月 NT$ 15,000 以內</option>
            </select>
          </div>

          <div className="lg:col-span-6">
            <label htmlFor="advisor-extra" className="block text-xs font-medium text-[#334155]">
              補充條件或檔期需求（選填）
            </label>
            <input
              id="advisor-extra"
              type="text"
              value={extraContext}
              onChange={(e) => setExtraContext(e.target.value)}
              placeholder="例如：下個月想推新湯底、希望平日 18:00 前增加雙人訂位..."
              className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm focus:border-[#1F487A] focus:outline-none"
            />
          </div>

          <div className="lg:col-span-3">
            <button
              type="button"
              onClick={handleGenerate}
              disabled={generating}
              className="w-full rounded-lg bg-[#0F2744] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#16355C] disabled:opacity-50 whitespace-nowrap"
            >
              {generating ? '依店家資料生成中...' : '依目前店家資料產生策略'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs text-[#475569] lg:col-span-12">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeReviews}
                onChange={(e) => setIncludeReviews(e.target.checked)}
                className="rounded border-[#CBD5E1] text-[#0F2744]"
              />
              納入顧客評論情緒與痛點分析（{reviewCount} 則）
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeMarket}
                onChange={(e) => setIncludeMarket(e.target.checked)}
                className="rounded border-[#CBD5E1] text-[#0F2744]"
              />
              納入周邊競品比較資訊（{competitorCount} 家）
            </label>
          </div>
        </div>

        {aiError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-[#F59E0B]/40 bg-[#FFFBEB] px-4 py-3 text-sm text-[#92400E]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>{aiError}</p>
          </div>
        ) : null}
      </section>

      {/* Empty state if this goal has not been generated for current store */}
      {!strategy ? (
        <section className="rounded-xl border border-[#E2E8F0] bg-white p-8 sm:p-10 text-center space-y-4">
          <h3 className="text-lg font-semibold text-[#0F2744]">
            尚未為「{store.name}」產生「{selectedGoalMeta.label}」策略
          </h3>
          <p className="mx-auto max-w-xl text-sm leading-relaxed text-[#475569]">
            本工作區不會套用範例店家或其他店家的行銷策略。點擊下方按鈕後，系統將只讀取「{store.name}」目前已確認的資料、評論與競品來規劃問題分析、執行步驟與 KPI。
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={handleGenerate}
              disabled={generating}
              className="rounded-lg bg-[#0F2744] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#16355C] disabled:opacity-50"
            >
              {generating ? '生成中...' : `立即產生「${selectedGoalMeta.label}」策略`}
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* Strategy Headline & Diagnostics */}
          <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
              <span>
                目標：{strategy.goalLabel}
                {strategy.budgetPreference ? ` · ${strategy.budgetPreference}` : ''}
              </span>
              <span>
                {strategy.source === 'sample' ? '範例資料' : 'Gemini AI 產生'} ·{' '}
                {formatShortDate(strategy.generatedAt)}
              </span>
            </div>
            <h3 className="mt-2 text-xl sm:text-2xl font-bold leading-snug text-[#0F2744]">
              {strategy.headline}
            </h3>
            {strategy.storeBasisSummary ? (
              <p className="mt-2 text-xs text-[#64748B]">
                分析依據：{strategy.storeBasisSummary}
              </p>
            ) : null}

            {strategy.missingInfoNotes && strategy.missingInfoNotes.length > 0 ? (
              <div className="mt-4 flex items-start gap-2 rounded-lg bg-[#F8FAFC] px-4 py-3 text-xs leading-relaxed text-[#475569]">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1F487A]" />
                <div>
                  <span className="font-semibold text-[#0F2744]">資料缺漏提醒：</span>
                  {strategy.missingInfoNotes.join('；')}
                </div>
              </div>
            ) : null}

            <div className="mt-6 grid grid-cols-1 gap-6 border-t border-[#E2E8F0] pt-6 lg:grid-cols-3">
              <div>
                <h4 className="text-sm font-semibold text-[#0F2744]">問題分析</h4>
                <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-[#334155]">
                  {strategy.problemAnalysis.map((item, idx) => (
                    <li key={idx}>• {item}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="text-sm font-semibold text-[#0F2744]">店家優勢</h4>
                <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-[#334155]">
                  {strategy.storeStrengths.map((item, idx) => (
                    <li key={idx}>• {item}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="text-sm font-semibold text-[#0F2744]">市場機會</h4>
                <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-[#334155]">
                  {strategy.marketOpportunities.map((item, idx) => (
                    <li key={idx}>• {item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          {/* Core Marketing Strategies with 1-click conversion */}
          <section className="rounded-xl border border-[#E2E8F0] bg-white p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-base font-semibold text-[#0F2744]">核心行銷策略</h3>
              <span className="text-xs text-[#64748B]">
                點擊右側按鈕，可直接將該策略帶入內容工作室轉換成貼文與短影音腳本
              </span>
            </div>

            <div className="mt-4 divide-y divide-[#E2E8F0]">
              {strategy.coreStrategies.map((s, idx) => (
                <div key={idx} className="py-5 first:pt-2 last:pb-1">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <h4 className="text-base font-semibold text-[#0F2744]">
                        <span className="mr-2 font-mono text-sm text-[#64748B]">0{idx + 1}.</span>
                        {s.title}
                      </h4>
                      <p className="mt-2 text-sm leading-relaxed text-[#334155]">{s.description}</p>
                      <p className="mt-2 text-xs text-[#475569]">
                        建議管道：{s.channel}
                        <span className="mx-2 text-[#CBD5E1]" aria-hidden="true">·</span>
                        <span>預算建議：{s.budgetLevel}</span>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onConvertStrategyToStudio({
                          goalId: strategy.goalId,
                          goalLabel: strategy.goalLabel,
                          strategyIndex: idx,
                          strategyTitle: s.title,
                          strategyDescription: s.description,
                          channel: s.channel,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#0F2744] bg-white px-3.5 py-2 text-xs font-medium text-[#0F2744] transition-colors hover:bg-[#0F2744] hover:text-white whitespace-nowrap shrink-0"
                    >
                      <span>轉成貼文與腳本</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Execution Steps & KPIs */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 lg:col-span-7">
              <h3 className="text-base font-semibold text-[#0F2744]">執行步驟規劃</h3>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[460px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] text-xs text-[#64748B]">
                      <th className="py-2.5 pr-3 font-medium">階段</th>
                      <th className="py-2.5 pr-3 font-medium">具體工作</th>
                      <th className="py-2.5 pr-3 font-medium">負責</th>
                      <th className="py-2.5 text-right font-medium">時程</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] text-[#334155]">
                    {strategy.executionSteps.map((step, idx) => (
                      <tr key={idx}>
                        <td className="py-3 pr-3 font-medium text-[#0F2744] whitespace-nowrap">
                          {step.phase}
                        </td>
                        <td className="py-3 pr-3 leading-relaxed">{step.task}</td>
                        <td className="py-3 pr-3 text-xs text-[#475569] whitespace-nowrap">
                          {step.owner}
                        </td>
                        <td className="py-3 text-right font-mono text-xs text-[#475569] tabular-nums whitespace-nowrap">
                          {step.timing}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 lg:col-span-5">
              <h3 className="text-base font-semibold text-[#0F2744]">可衡量成效指標（KPI）</h3>
              <div className="mt-4 divide-y divide-[#E2E8F0]">
                {strategy.kpis.map((kpi, idx) => (
                  <div key={idx} className="py-3.5 first:pt-1 last:pb-1">
                    <p className="text-sm font-medium text-[#0F2744]">{kpi.metric}</p>
                    <div className="mt-1.5 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xs text-[#475569] tabular-nums">
                      <span>基準：{kpi.baseline}</span>
                      <span aria-hidden="true">→</span>
                      <span className="font-semibold text-[#1F487A]">目標：{kpi.target}</span>
                      <span aria-hidden="true">·</span>
                      <span>{kpi.timeframe}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
