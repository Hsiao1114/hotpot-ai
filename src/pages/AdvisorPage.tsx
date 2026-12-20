import { useState } from 'react';
import { AlertCircle, ArrowRight } from 'lucide-react';
import type { AdvisorStrategy, MarketingGoalId, NavSection } from '../types';
import { MARKETING_GOALS } from '../types';
import { formatShortDate } from '../utils/metrics';

interface AdvisorPageProps {
  currentGoalId: MarketingGoalId;
  strategies: Record<MarketingGoalId, AdvisorStrategy>;
  onGenerateStrategy: (goalId: MarketingGoalId, extraContext: string) => Promise<void>;
  onNavigate: (section: NavSection) => void;
}

export function AdvisorPage({
  currentGoalId,
  strategies,
  onGenerateStrategy,
  onNavigate,
}: AdvisorPageProps) {
  const [selectedGoal, setSelectedGoal] = useState<MarketingGoalId>(currentGoalId);
  const [extraContext, setExtraContext] = useState('');
  const [generating, setGenerating] = useState(false);
  const [aiError, setAiError] = useState('');

  const strategy = strategies[selectedGoal] ?? strategies.weekday_boost;

  const handleGenerate = async () => {
    setAiError('');
    setGenerating(true);
    try {
      await onGenerateStrategy(selectedGoal, extraContext);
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
            選擇您現階段最想達成的行銷目標，查看診斷分析、店家優勢、具體策略、執行步驟與成效指標。
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('studio')}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-medium text-[#0F2744] hover:bg-[#F8FAFC] whitespace-nowrap shrink-0"
        >
          <span>依策略前往寫文案</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* Goal Selection & Generate Controls */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-5">
        <h3 className="text-sm font-semibold text-[#0F2744]">步驟 1：選擇行銷目標</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {MARKETING_GOALS.map((goal) => {
            const active = selectedGoal === goal.id;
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
                <p className="text-sm font-semibold">{goal.label}</p>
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

        <div className="flex flex-col gap-3 border-t border-[#E2E8F0] pt-4 sm:flex-row sm:items-center">
          <input
            type="text"
            value={extraContext}
            onChange={(e) => setExtraContext(e.target.value)}
            placeholder="補充條件（選填），例如：預算每月 NT$ 5,000 內、下個月想推新湯底..."
            className="flex-1 rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm focus:border-[#1F487A] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleGenerate}
            disabled={generating}
            className="rounded-lg bg-[#0F2744] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#16355C] disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {generating ? '策略生成中...' : '產生專屬 AI 策略'}
          </button>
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

      {/* Strategy Headline */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
          <span>目標：{strategy.goalLabel}</span>
          <span>
            {strategy.source === 'sample' ? '範例資料' : 'Gemini AI 產生'} ·{' '}
            {formatShortDate(strategy.generatedAt)}
          </span>
        </div>
        <h3 className="mt-2 text-xl sm:text-2xl font-bold leading-snug text-[#0F2744]">
          {strategy.headline}
        </h3>

        {/* Three Diagnostic Columns */}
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

      {/* Core Marketing Strategies */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-6">
        <h3 className="text-base font-semibold text-[#0F2744]">核心行銷策略</h3>
        <div className="mt-4 divide-y divide-[#E2E8F0]">
          {strategy.coreStrategies.map((s, idx) => (
            <div key={idx} className="py-5 first:pt-2 last:pb-1">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h4 className="text-base font-semibold text-[#0F2744]">
                  <span className="mr-2 font-mono text-sm text-[#64748B]">0{idx + 1}.</span>
                  {s.title}
                </h4>
                <span className="text-xs text-[#64748B]">預算建議：{s.budgetLevel}</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#334155]">{s.description}</p>
              <p className="mt-2 text-xs text-[#475569]">建議曝光管道：{s.channel}</p>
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
    </div>
  );
}
