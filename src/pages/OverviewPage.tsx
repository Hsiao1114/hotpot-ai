import { useState } from 'react';
import {
  ArrowRight,
  Store,
  MessageSquareText,
  Compass,
  Lightbulb,
  PenSquare,
  MapPin,
  Clock,
  Phone,
  ExternalLink,
  Star,
} from 'lucide-react';
import type { BusinessWorkspace, NavSection } from '../types';
import { MARKETING_GOALS, STORE_FIELD_LABELS } from '../types';
import { computeReviewMetrics, formatShortDate } from '../utils/metrics';

const STORE_HERO_URL = '/src/assets/images/hotpot_store_hero_1797785584257.jpg';

interface OverviewPageProps {
  business: BusinessWorkspace;
  onNavigate: (section: NavSection) => void;
}

export function OverviewPage({ business, onNavigate }: OverviewPageProps) {
  const [heroError, setHeroError] = useState(false);
  const { store, reviews, reviewAnalysis, competitors, marketSummary, advisorStrategies } =
    business;
  const metrics = computeReviewMetrics(reviews);
  const currentGoal =
    MARKETING_GOALS.find((g) => g.id === store.currentGoalId) ?? MARKETING_GOALS[0];
  const currentStrategy = advisorStrategies[store.currentGoalId] ?? Object.values(advisorStrategies)[0];

  const missingFieldNames = Object.entries(store.fieldSources || {})
    .filter(([, src]) => src === 'missing')
    .map(([key]) => STORE_FIELD_LABELS[key] || key);

  const safeExternalUrl = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.toString();
      }
      return null;
    } catch {
      return null;
    }
  };

  const mapsLink = safeExternalUrl(store.googleMapsUrl);

  const quickEntries: Array<{
    id: NavSection;
    title: string;
    description: string;
    actionLabel: string;
    icon: typeof Store;
  }> = [
    {
      id: 'store',
      title: '店家資料',
      description: '更新地址、營業時間、主打湯底與菜單定價',
      actionLabel: '編輯資料',
      icon: Store,
    },
    {
      id: 'reviews',
      title: '顧客評論分析',
      description: '上傳 CSV 或貼上評論文字，查看六大面向分數',
      actionLabel: '管理評論',
      icon: MessageSquareText,
    },
    {
      id: 'market',
      title: '市場情報',
      description: '手動記錄附近競品價格、特色與促銷活動',
      actionLabel: '更新競品',
      icon: Compass,
    },
    {
      id: 'advisor',
      title: 'AI 行銷顧問',
      description: '依目前目標產生問題分析、執行步驟與指標',
      actionLabel: '查看策略',
      icon: Lightbulb,
    },
    {
      id: 'studio',
      title: '行銷內容工作室',
      description: '編輯、複製並產出 IG、FB 與 Threads 文案',
      actionLabel: '開啟工作室',
      icon: PenSquare,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Hero Overview Split */}
      <section className="grid grid-cols-1 overflow-hidden rounded-xl border border-[#E2E8F0] bg-white lg:grid-cols-12 lg:items-stretch">
        <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
          <div>
            <p className="text-xs font-medium text-[#475569]">
              店家基本資訊
              {store.isDemo ? (
                <>
                  <span className="mx-2 text-[#CBD5E1]" aria-hidden="true">·</span>
                  <span className="text-[#1F487A]">範例店家</span>
                </>
              ) : (
                <>
                  <span className="mx-2 text-[#CBD5E1]" aria-hidden="true">·</span>
                  <span className="text-[#166534]">專屬工作區</span>
                </>
              )}
              {missingFieldNames.length > 0 ? (
                <>
                  <span className="mx-2 text-[#CBD5E1]" aria-hidden="true">·</span>
                  <span className="text-[#64748B] tabular-nums">
                    尚有 {missingFieldNames.length} 項欄位待補充
                  </span>
                </>
              ) : null}
            </p>

            <h2
              className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#0F2744]"
              style={{ textWrap: 'balance' }}
            >
              {store.name || '未命名店家'}
              {store.branchName ? (
                <span className="ml-2 text-lg font-medium text-[#475569]">{store.branchName}</span>
              ) : null}
            </h2>

            <dl className="mt-5 space-y-2.5 text-sm text-[#334155]">
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#64748B]" />
                <dd className="flex flex-wrap items-center gap-x-2">
                  <span>{store.address || '尚未提供'}</span>
                  {mapsLink ? (
                    <a
                      href={mapsLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#1F487A] hover:underline"
                    >
                      <span>Google Maps</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : null}
                </dd>
              </div>
              <div className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#64748B]" />
                <dd>
                  {store.businessHours || '尚未提供'}
                  {store.closedDays ? `（公休：${store.closedDays}）` : ''}
                </dd>
              </div>
              <div className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#64748B]" />
                <dd className="tabular-nums">{store.phone || '尚未提供'}</dd>
              </div>
              <div className="flex items-start gap-2.5">
                <Star className="mt-0.5 h-4 w-4 shrink-0 text-[#64748B]" />
                <dd className="tabular-nums">
                  Google 公開評分：
                  {store.googleRating !== null ? (
                    <>
                      <strong className="font-semibold text-[#0F2744]">
                        {store.googleRating.toFixed(1)}
                      </strong>
                      {store.googleReviewCount !== null
                        ? `（共 ${store.googleReviewCount.toLocaleString()} 則評論）`
                        : ''}
                    </>
                  ) : (
                    '尚未提供'
                  )}
                </dd>
              </div>
            </dl>

            <p className="mt-5 text-sm leading-relaxed text-[#475569]">
              目前行銷目標：<strong className="font-semibold text-[#0F2744]">{currentGoal.label}</strong>
              <span className="mx-2 text-[#CBD5E1]" aria-hidden="true">·</span>
              <span>
                招牌湯底：{store.broths.length > 0 ? store.broths.slice(0, 3).join('、') : '尚未提供'}
              </span>
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3 pt-4 border-t border-[#E2E8F0]">
            <button
              type="button"
              onClick={() => onNavigate('advisor')}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F2744] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#16355C] whitespace-nowrap shrink-0"
            >
              <span>{currentStrategy ? '查看行銷策略' : '產生專屬 AI 策略'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('store')}
              className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-medium text-[#0F2744] transition-colors hover:bg-[#F8FAFC] whitespace-nowrap shrink-0"
            >
              {missingFieldNames.length > 0 ? '補充店家資料' : '編輯店家資料'}
            </button>
          </div>
        </div>

        <div className="relative min-h-[220px] bg-[#0F2744] lg:col-span-5">
          {!heroError ? (
            <img
              src={STORE_HERO_URL}
              alt={`${store.name} 鍋物示意圖`}
              referrerPolicy="no-referrer"
              onError={() => setHeroError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-[#0F2744] p-6 text-center text-white">
              <p className="text-lg font-semibold">{store.name}</p>
              <p className="mt-1 text-sm text-slate-300">
                {store.hotpotTypes.join(' · ') || '火鍋店管理工作區'}
              </p>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#09182B]/80 via-[#09182B]/25 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-6 text-white">
            <p className="text-xs text-slate-200">價格區間 · 座位數</p>
            <p className="mt-1 text-lg font-semibold tabular-nums">
              {store.averageSpend > 0
                ? `均消 NT$ ${store.averageSpend.toLocaleString()} / 人`
                : store.priceRange || '客單價尚未提供'}
              <span className="mx-2 text-slate-400" aria-hidden="true">·</span>
              {store.seatCount > 0 ? `${store.seatCount} 席` : '座位數尚未提供'}
            </p>
          </div>
        </div>
      </section>

      {/* Full-width KPI Summary Row */}
      <section className="grid grid-cols-2 divide-y divide-[#E2E8F0] rounded-xl border border-[#E2E8F0] bg-white sm:grid-cols-4 sm:divide-y-0 sm:divide-x">
        <div className="p-5 sm:p-6">
          <p className="text-xs text-[#64748B]">評論平均星等</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#0F2744] tabular-nums">
            {metrics.total > 0 ? metrics.avgRating.toFixed(1) : '—'}
            <span className="ml-1 text-sm font-normal text-[#64748B]">/ 5.0</span>
          </p>
          <p className="mt-1 text-xs text-[#64748B] tabular-nums">
            {metrics.total > 0 ? `共 ${metrics.total} 則已匯入評論` : '尚未匯入評論'}
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-xs text-[#64748B]">正面評論佔比</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#0F2744] tabular-nums">
            {metrics.total > 0 ? `${metrics.positiveRate}%` : '—'}
          </p>
          <p className="mt-1 text-xs text-[#64748B] tabular-nums">
            {metrics.total > 0
              ? `好評 ${metrics.positiveCount} · 中立 ${metrics.neutralCount} · 負評 ${metrics.negativeCount}`
              : '尚無評論統計'}
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-xs text-[#64748B]">已建檔菜單品項</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#0F2744] tabular-nums">
            {store.menuItems.length}
            <span className="ml-1 text-sm font-normal text-[#64748B]">項</span>
          </p>
          <p className="mt-1 text-xs text-[#64748B] tabular-nums">
            {store.broths.length} 種湯底
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-xs text-[#64748B]">周邊競品紀錄</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#0F2744] tabular-nums">
            {competitors.length}
            <span className="ml-1 text-sm font-normal text-[#64748B]">家</span>
          </p>
          <p className="mt-1 text-xs text-[#64748B]">手動登錄資料</p>
        </div>
      </section>

      {/* Review & Market Summaries */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent review analysis summary */}
        <article className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-[#0F2744]">最近評論分析摘要</h3>
              {reviewAnalysis ? (
                <span className="text-xs text-[#64748B] whitespace-nowrap">
                  {reviewAnalysis.source === 'sample' ? '範例資料' : 'AI 分析'}
                  {reviewAnalysis.analyzedAt ? ` · ${formatShortDate(reviewAnalysis.analyzedAt)}` : ''}
                </span>
              ) : null}
            </div>

            {reviews.length === 0 ? (
              <div className="mt-4 rounded-lg bg-[#F8FAFC] p-4 text-sm text-[#475569]">
                <p className="font-medium text-[#0F2744]">目前尚未匯入任何顧客評論</p>
                <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                  為了確保分析只反映「{store.name}」的真實顧客聲音，系統不會帶入其他店家的示範評論。您可以上傳 CSV 檔案或手動貼上評論開始分析。
                </p>
              </div>
            ) : (
              <>
                <p className="mt-3 text-sm leading-relaxed text-[#334155]">
                  {reviewAnalysis?.summaryText || '已匯入評論，點擊下方按鈕前往執行 AI 情緒與主題分析。'}
                </p>
                <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-[#E2E8F0] pt-4 sm:grid-cols-3">
                  {metrics.dimensions.map((dim) => (
                    <div key={dim.key}>
                      <div className="flex items-baseline justify-between text-xs">
                        <span className="text-[#475569]">{dim.label}</span>
                        <span className="font-mono font-medium text-[#0F2744] tabular-nums">
                          {dim.average !== null ? dim.average.toFixed(1) : '—'}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#E8EEF6]">
                        <div
                          className="h-1.5 rounded-full bg-[#1F487A]"
                          style={{ width: `${dim.average !== null ? (dim.average / 5) * 100 : 0}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="mt-5 flex justify-end border-t border-[#E2E8F0] pt-4">
            <button
              type="button"
              onClick={() => onNavigate('reviews')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1F487A] hover:text-[#0F2744]"
            >
              <span>{reviews.length === 0 ? '匯入顧客評論' : '前往顧客評論分析'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </article>

        {/* Market observation summary */}
        <article className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-[#0F2744]">市場觀察摘要</h3>
              {marketSummary ? (
                <span className="text-xs text-[#64748B] whitespace-nowrap">
                  {marketSummary.source === 'sample' ? '範例資料' : 'AI 整理'}
                  {marketSummary.updatedAt ? ` · ${formatShortDate(marketSummary.updatedAt)}` : ''}
                </span>
              ) : null}
            </div>

            {competitors.length === 0 ? (
              <div className="mt-4 rounded-lg bg-[#F8FAFC] p-4 text-sm text-[#475569]">
                <p className="font-medium text-[#0F2744]">尚未新增周邊競品資料</p>
                <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                  手動輸入「{store.name}」附近 1–3 家主要競爭火鍋店的價格與促銷活動，即可比較價格帶並整理差異化機會。
                </p>
              </div>
            ) : (
              <>
                <p className="mt-3 text-sm leading-relaxed text-[#334155]">
                  {marketSummary?.observation || '已登錄競品資料，前往市場情報頁面點擊「更新 AI 市場摘要」。'}
                </p>
                {marketSummary?.opportunities?.length ? (
                  <div className="mt-4 border-t border-[#E2E8F0] pt-4">
                    <p className="text-xs font-medium text-[#64748B]">值得掌握的機會</p>
                    <ul className="mt-2 space-y-2 text-sm text-[#334155]">
                      {marketSummary.opportunities.slice(0, 2).map((item, idx) => (
                        <li key={idx} className="leading-relaxed">
                          <span className="mr-2 font-mono text-xs text-[#64748B]">0{idx + 1}.</span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </>
            )}
          </div>

          <div className="mt-5 flex justify-end border-t border-[#E2E8F0] pt-4">
            <button
              type="button"
              onClick={() => onNavigate('market')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1F487A] hover:text-[#0F2744]"
            >
              <span>{competitors.length === 0 ? '新增周邊競品' : '管理競品情報'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </article>
      </section>

      {/* AI Marketing Recommendation */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 sm:p-8">
        {currentStrategy ? (
          <>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-3xl">
                <p className="text-xs text-[#64748B]">
                  AI 行銷建議
                  <span className="mx-2 text-[#CBD5E1]" aria-hidden="true">·</span>
                  <span>目標：{currentStrategy.goalLabel}</span>
                  <span className="mx-2 text-[#CBD5E1]" aria-hidden="true">·</span>
                  <span>{currentStrategy.source === 'sample' ? '範例資料' : 'AI 產生'}</span>
                </p>
                <h3 className="mt-2 text-xl font-semibold text-[#0F2744] leading-snug">
                  {currentStrategy.headline}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('advisor')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-medium text-[#0F2744] hover:bg-[#F8FAFC] whitespace-nowrap shrink-0"
              >
                檢視完整策略
              </button>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 border-t border-[#E2E8F0] pt-6 md:grid-cols-3">
              {currentStrategy.coreStrategies.slice(0, 3).map((item, idx) => (
                <div key={idx} className="space-y-1.5">
                  <p className="font-mono text-xs text-[#64748B]">建議 0{idx + 1}</p>
                  <h4 className="text-sm font-semibold text-[#0F2744]">{item.title}</h4>
                  <p className="text-sm leading-relaxed text-[#475569]">{item.description}</p>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs text-[#64748B]">AI 行銷建議 · {store.name}</p>
              <h3 className="mt-1.5 text-lg font-semibold text-[#0F2744]">
                尚未為「{store.name}」產生專屬行銷策略
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
                前往「AI 行銷顧問」選擇行銷目標，AI 將嚴格依據本店已提供的資料量身規劃策略與 KPI，不會套用示範店家內容。
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('advisor')}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F2744] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#16355C] whitespace-nowrap shrink-0"
            >
              <span>前往產生策略</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </section>

      {/* Quick Entry List */}
      <section>
        <div className="mb-4 flex items-baseline justify-between">
          <h3 className="text-base font-semibold text-[#0F2744]">功能快速入口</h3>
          <span className="text-xs text-[#64748B]">點擊可直接前往操作</span>
        </div>
        <div className="grid grid-cols-1 divide-y divide-[#E2E8F0] overflow-hidden rounded-xl border border-[#E2E8F0] bg-white md:grid-cols-2 md:divide-y-0 lg:grid-cols-5 lg:divide-x">
          {quickEntries.map((entry) => {
            const Icon = entry.icon;
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => onNavigate(entry.id)}
                className="flex flex-col items-start justify-between p-5 text-left transition-colors hover:bg-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1F487A]"
              >
                <div>
                  <Icon className="h-5 w-5 text-[#1F487A]" />
                  <h4 className="mt-3 text-sm font-semibold text-[#0F2744]">{entry.title}</h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">
                    {entry.description}
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[#1F487A]">
                  {entry.actionLabel}
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
