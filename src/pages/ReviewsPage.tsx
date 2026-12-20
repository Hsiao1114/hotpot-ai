import { useRef, useState } from 'react';
import { Upload, Download, Plus, Trash2, Search, AlertCircle } from 'lucide-react';
import type {
  CustomerReview,
  DimensionScores,
  ReviewAnalysisSummary,
  ReviewDimensionKey,
} from '../types';
import { DIMENSION_LABELS } from '../types';
import {
  buildSampleReviewCsv,
  parseReviewCsv,
  triggerCsvDownload,
  type ParsedCsvReviewRow,
} from '../utils/csv';
import { computeReviewMetrics, computeTopicBreakdown, formatShortDate } from '../utils/metrics';

interface ReviewsPageProps {
  storeName: string;
  reviews: CustomerReview[];
  reviewAnalysis: ReviewAnalysisSummary | null;
  onAddReview: (payload: {
    author: string;
    source: string;
    date: string;
    rating: number;
    content: string;
    dimensionScores?: Partial<DimensionScores>;
  }) => Promise<void>;
  onImportCsv: (rows: ParsedCsvReviewRow[]) => Promise<void>;
  onDeleteReview: (id: string) => Promise<void>;
  onRunAiAnalysis: () => Promise<void>;
}

const DIM_KEYS: ReviewDimensionKey[] = [
  'broth',
  'meat',
  'service',
  'ambiance',
  'price',
  'overall',
];

export function ReviewsPage({
  storeName,
  reviews,
  reviewAnalysis,
  onAddReview,
  onImportCsv,
  onDeleteReview,
  onRunAiAnalysis,
}: ReviewsPageProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [inputMode, setInputMode] = useState<'csv' | 'manual'>('csv');

  // CSV state
  const [csvPreviewRows, setCsvPreviewRows] = useState<ParsedCsvReviewRow[]>([]);
  const [csvFileName, setCsvFileName] = useState('');
  const [csvError, setCsvError] = useState('');
  const [importing, setImporting] = useState(false);

  // Manual entry state
  const [author, setAuthor] = useState('');
  const [source, setSource] = useState('Google 評論');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [rating, setRating] = useState(5);
  const [content, setContent] = useState('');
  const [dimScores, setDimScores] = useState<Partial<Record<ReviewDimensionKey, string>>>({});
  const [submitting, setSubmitting] = useState(false);

  // List filter state
  const [sentimentFilter, setSentimentFilter] = useState<'all' | 'positive' | 'neutral' | 'negative'>('all');
  const [dimensionFilter, setDimensionFilter] = useState<'all' | ReviewDimensionKey>('all');
  const [topicFilterKeywords, setTopicFilterKeywords] = useState<string[] | null>(null);
  const [topicFilterLabel, setTopicFilterLabel] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // AI analysis state
  const [analyzing, setAnalyzing] = useState(false);
  const [aiNoticeError, setAiNoticeError] = useState('');

  const metrics = computeReviewMetrics(reviews);
  const topicStats = computeTopicBreakdown(reviews);

  const neutralRate =
    metrics.total > 0 ? Math.round((metrics.neutralCount / metrics.total) * 100) : 0;
  const negativeRate =
    metrics.total > 0 ? Math.max(0, 100 - metrics.positiveRate - neutralRate) : 0;

  const filteredReviews = reviews.filter((r) => {
    if (sentimentFilter !== 'all' && r.sentiment !== sentimentFilter) return false;
    if (dimensionFilter !== 'all' && r.dimensionScores?.[dimensionFilter] === undefined) {
      return false;
    }
    if (topicFilterKeywords && topicFilterKeywords.length > 0) {
      const hay = `${r.content} ${r.mentionedKeywords.join(' ')}`.toLowerCase();
      if (!topicFilterKeywords.some((kw) => hay.includes(kw.toLowerCase()))) return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const hit =
        r.content.toLowerCase().includes(q) ||
        r.author.toLowerCase().includes(q) ||
        r.mentionedKeywords.some((k) => k.toLowerCase().includes(q));
      if (!hit) return false;
    }
    return true;
  });

  const handleToggleTopicFilter = (label: string, keywords: string[]) => {
    if (topicFilterLabel === label) {
      setTopicFilterLabel('');
      setTopicFilterKeywords(null);
    } else {
      setTopicFilterLabel(label);
      setTopicFilterKeywords(keywords);
    }
  };

  const handleFileChange = (file: File | undefined) => {
    if (!file) return;
    setCsvError('');
    setCsvPreviewRows([]);
    setCsvFileName(file.name);

    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = parseReviewCsv(text);
      if (result.error) {
        setCsvError(result.error);
        return;
      }
      setCsvPreviewRows(result.rows);
    };
    reader.onerror = () => {
      setCsvError('讀取 CSV 檔案失敗，請確認檔案為 UTF-8 編碼的 .csv 格式。');
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleConfirmImport = async () => {
    if (csvPreviewRows.length === 0) return;
    setImporting(true);
    try {
      await onImportCsv(csvPreviewRows);
      setCsvPreviewRows([]);
      setCsvFileName('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    } finally {
      setImporting(false);
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    setSubmitting(true);
    try {
      const parsedDims: Partial<DimensionScores> = {};
      DIM_KEYS.forEach((k) => {
        const val = dimScores[k];
        if (val && val !== '') {
          parsedDims[k] = Number(val);
        }
      });
      await onAddReview({
        author: author.trim() || '匿名顧客',
        source,
        date,
        rating,
        content: content.trim(),
        dimensionScores: Object.keys(parsedDims).length > 0 ? parsedDims : undefined,
      });
      setAuthor('');
      setContent('');
      setRating(5);
      setDimScores({});
    } finally {
      setSubmitting(false);
    }
  };

  const handleRunAnalysis = async () => {
    setAiNoticeError('');
    setAnalyzing(true);
    try {
      await onRunAiAnalysis();
    } catch (err) {
      setAiNoticeError(err instanceof Error ? err.message : 'AI 分析暫時無法使用。');
    } finally {
      setAnalyzing(false);
    }
  };

  const sentimentLabel = (s: CustomerReview['sentiment']) =>
    s === 'positive' ? '正面評價' : s === 'neutral' ? '中立評價' : '需關注';

  const topicToneText = (t: 'positive' | 'mixed' | 'negative') =>
    t === 'positive' ? '偏正面' : t === 'negative' ? '偏負面' : '正負參半';

  const topicToneClass = (t: 'positive' | 'mixed' | 'negative') =>
    t === 'positive'
      ? 'text-[#166534]'
      : t === 'negative'
        ? 'text-[#B91C1C]'
        : 'text-[#92400E]';

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0F2744]">顧客評論分析</h2>
          <p className="mt-1 text-sm text-[#475569]">
            支援 CSV 匯入與單筆輸入，提供情緒分布、主題熱點聚類與六大面向分析（湯底、肉品、服務、環境、價格、整體體驗）。
          </p>
        </div>
        <button
          type="button"
          onClick={handleRunAnalysis}
          disabled={analyzing || reviews.length === 0}
          className="rounded-lg bg-[#0F2744] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#16355C] disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          {analyzing ? 'AI 情緒與主題分析中...' : '執行 AI 情緒與主題分析'}
        </button>
      </div>

      {aiNoticeError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-[#F59E0B]/40 bg-[#FFFBEB] px-4 py-3 text-sm text-[#92400E]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p className="leading-relaxed">{aiNoticeError}</p>
        </div>
      ) : null}

      {reviews.length === 0 ? (
        <section className="rounded-xl border border-[#E2E8F0] bg-white p-6">
          <h3 className="text-base font-semibold text-[#0F2744]">
            「{storeName}」目前尚無顧客評論
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
            本工作區不會帶入其他店家或範例店的評論資料。請使用下方的「上傳 CSV 檔案」或「輸入單筆評論文字」匯入顧客回饋，即可立即查看情緒分布、主題熱點與 AI 六大面向分析。
          </p>
        </section>
      ) : null}

      {/* Sentiment Distribution Overview */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-base font-semibold text-[#0F2744]">顧客情緒分布</h3>
          <span className="text-xs text-[#64748B] tabular-nums">
            依目前 {metrics.total} 則評論即時統計 · 點擊可篩選下方清單
          </span>
        </div>

        {/* Proportional Bar */}
        <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-[#E8EEF6]" aria-hidden="true">
          {metrics.total > 0 ? (
            <>
              <div
                className="h-full bg-[#15803D] transition-all"
                style={{ width: `${metrics.positiveRate}%` }}
              />
              <div
                className="h-full bg-[#D97706] transition-all"
                style={{ width: `${neutralRate}%` }}
              />
              <div
                className="h-full bg-[#DC2626] transition-all"
                style={{ width: `${negativeRate}%` }}
              />
            </>
          ) : null}
        </div>

        <div className="grid grid-cols-1 divide-y divide-[#E2E8F0] sm:grid-cols-3 sm:divide-y-0 sm:divide-x">
          <button
            type="button"
            onClick={() =>
              setSentimentFilter((prev) => (prev === 'positive' ? 'all' : 'positive'))
            }
            className={`py-3 sm:py-1 sm:pr-6 text-left transition-opacity ${
              sentimentFilter !== 'all' && sentimentFilter !== 'positive' ? 'opacity-50' : ''
            }`}
          >
            <p className="text-xs font-medium text-[#166534]">正面情緒（4–5 星）</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-[#0F2744] tabular-nums">
              {metrics.positiveRate}%
              <span className="ml-2 text-xs font-normal text-[#64748B]">
                {metrics.positiveCount} 則
              </span>
            </p>
          </button>

          <button
            type="button"
            onClick={() =>
              setSentimentFilter((prev) => (prev === 'neutral' ? 'all' : 'neutral'))
            }
            className={`py-3 sm:py-1 sm:px-6 text-left transition-opacity ${
              sentimentFilter !== 'all' && sentimentFilter !== 'neutral' ? 'opacity-50' : ''
            }`}
          >
            <p className="text-xs font-medium text-[#92400E]">中立情緒（3 星）</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-[#0F2744] tabular-nums">
              {neutralRate}%
              <span className="ml-2 text-xs font-normal text-[#64748B]">
                {metrics.neutralCount} 則
              </span>
            </p>
          </button>

          <button
            type="button"
            onClick={() =>
              setSentimentFilter((prev) => (prev === 'negative' ? 'all' : 'negative'))
            }
            className={`py-3 sm:py-1 sm:pl-6 text-left transition-opacity ${
              sentimentFilter !== 'all' && sentimentFilter !== 'negative' ? 'opacity-50' : ''
            }`}
          >
            <p className="text-xs font-medium text-[#B91C1C]">負面／需關注（1–2 星）</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-[#0F2744] tabular-nums">
              {metrics.total > 0 ? Math.round((metrics.negativeCount / metrics.total) * 100) : 0}%
              <span className="ml-2 text-xs font-normal text-[#64748B]">
                {metrics.negativeCount} 則
              </span>
            </p>
          </button>
        </div>

        {reviewAnalysis?.sentimentInsight ? (
          <p className="border-t border-[#E2E8F0] pt-4 text-sm leading-relaxed text-[#334155]">
            <strong className="font-semibold text-[#0F2744]">情緒脈絡解讀：</strong>
            {reviewAnalysis.sentimentInsight}
          </p>
        ) : null}
      </section>

      {/* Topic Analysis Grid (Real computed cluster table) */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-base font-semibold text-[#0F2744]">評論主題熱點分析</h3>
          <span className="text-xs text-[#64748B]">
            點擊任一主題可篩選相關顧客評論
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[660px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs text-[#64748B]">
                <th className="py-2.5 pr-4 font-medium">討論主題</th>
                <th className="py-2.5 pr-4 text-right font-medium">提及次數</th>
                <th className="py-2.5 pr-4 font-medium">情緒傾向</th>
                <th className="py-2.5 pr-4 text-right font-medium">主題均分</th>
                <th className="py-2.5 font-medium">高頻關鍵字</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {topicStats.map((topic) => {
                const isSelected = topicFilterLabel === topic.label;
                return (
                  <tr
                    key={topic.id}
                    className={`transition-colors ${
                      isSelected ? 'bg-[#F2F5FA]' : 'hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <td className="py-3 pr-4">
                      <button
                        type="button"
                        onClick={() => handleToggleTopicFilter(topic.label, topic.keywords)}
                        className={`font-medium text-[#0F2744] hover:underline underline-offset-4 ${
                          isSelected ? 'underline' : ''
                        }`}
                      >
                        {topic.label}
                      </button>
                    </td>
                    <td className="py-3 pr-4 text-right font-mono text-[#0F2744] tabular-nums">
                      {topic.count} 則
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-medium whitespace-nowrap ${topicToneClass(topic.sentimentTone)}`}>
                          {topic.count > 0 ? topicToneText(topic.sentimentTone) : '尚無資料'}
                        </span>
                        <span className="text-xs text-[#64748B] tabular-nums whitespace-nowrap">
                          （正 {topic.positive} / 中 {topic.neutral} / 負 {topic.negative}）
                        </span>
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-right font-mono text-[#0F2744] tabular-nums">
                      {topic.avgRating !== null ? `${topic.avgRating.toFixed(1)} / 5` : '—'}
                    </td>
                    <td className="py-3 text-xs text-[#475569]">
                      {topic.matchedKeywords.length > 0 ? topic.matchedKeywords.join('、') : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* AI Topic Insights with Representative Quotes */}
        {reviewAnalysis?.topics && reviewAnalysis.topics.length > 0 ? (
          <div className="border-t border-[#E2E8F0] pt-5">
            <div className="flex items-baseline justify-between gap-2">
              <h4 className="text-sm font-semibold text-[#0F2744]">主題代表性心聲整理</h4>
              <span className="text-xs text-[#64748B]">
                {reviewAnalysis.source === 'sample' ? '範例資料' : 'Gemini AI 分析'}
              </span>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-x-8 gap-y-5 md:grid-cols-2">
              {reviewAnalysis.topics.map((item, idx) => (
                <div key={idx} className="space-y-1.5 border-b border-[#F1F5F9] pb-4 last:border-b-0">
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="text-sm font-semibold text-[#0F2744]">{item.name}</span>
                    <span className={topicToneClass(item.sentiment)}>
                      {topicToneText(item.sentiment)} · 約 {item.count} 則
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-[#334155]">{item.summary}</p>
                  {item.representativeQuote ? (
                    <p className="text-xs italic text-[#64748B]">{item.representativeQuote}</p>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      {/* 6-Dimension Statistics + Summary */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 lg:col-span-5">
          <div className="flex items-baseline justify-between">
            <h3 className="text-base font-semibold text-[#0F2744]">六大面向評分統計</h3>
            <span className="text-xs text-[#64748B] tabular-nums">依 {metrics.total} 則計算</span>
          </div>

          <div className="mt-5 space-y-4">
            {metrics.dimensions.map((dim) => (
              <div key={dim.key}>
                <div className="flex items-baseline justify-between text-sm">
                  <button
                    type="button"
                    onClick={() =>
                      setDimensionFilter((prev) => (prev === dim.key ? 'all' : dim.key))
                    }
                    className={`font-medium transition-colors ${
                      dimensionFilter === dim.key
                        ? 'text-[#0F2744] underline underline-offset-4'
                        : 'text-[#334155] hover:text-[#0F2744]'
                    }`}
                  >
                    {dim.label}
                  </button>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xs text-[#64748B] tabular-nums">{dim.count} 則提及</span>
                    <span className="font-mono text-sm font-semibold text-[#0F2744] tabular-nums">
                      {dim.average !== null ? `${dim.average.toFixed(1)} / 5` : '—'}
                    </span>
                  </div>
                </div>
                <div className="mt-1.5 h-2 w-full rounded-full bg-[#E8EEF6]">
                  <div
                    className="h-2 rounded-full bg-[#1F487A]"
                    style={{ width: `${dim.average !== null ? (dim.average / 5) * 100 : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-[#64748B]">點擊任一面向名稱，可快速篩選下方評論清單。</p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-[#0F2744]">分析結果摘要</h3>
            {reviewAnalysis ? (
              <span className="text-xs text-[#64748B]">
                {reviewAnalysis.source === 'sample' ? '範例資料' : 'Gemini AI 分析'} ·{' '}
                {formatShortDate(reviewAnalysis.analyzedAt)}
              </span>
            ) : null}
          </div>

          {reviewAnalysis ? (
            <div className="mt-4 space-y-5">
              <p className="text-sm leading-relaxed text-[#334155]">{reviewAnalysis.summaryText}</p>

              <div className="grid grid-cols-1 gap-5 border-t border-[#E2E8F0] pt-4 sm:grid-cols-2">
                <div>
                  <h4 className="text-xs font-semibold text-[#166534]">顧客肯定重點</h4>
                  <ul className="mt-2 space-y-2 text-sm leading-relaxed text-[#334155]">
                    {reviewAnalysis.strengths.map((item, idx) => (
                      <li key={idx}>• {item}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-[#9A3412]">待改善與猶豫點</h4>
                  <ul className="mt-2 space-y-2 text-sm leading-relaxed text-[#334155]">
                    {reviewAnalysis.painPoints.map((item, idx) => (
                      <li key={idx}>• {item}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="border-t border-[#E2E8F0] pt-4">
                <h4 className="text-xs font-semibold text-[#0F2744]">建議下一步動作</h4>
                <ol className="mt-2 space-y-1.5 text-sm leading-relaxed text-[#334155]">
                  {reviewAnalysis.recommendedActions.map((act, idx) => (
                    <li key={idx}>
                      <span className="mr-2 font-mono text-xs text-[#64748B]">0{idx + 1}.</span>
                      {act}
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          ) : (
            <p className="mt-6 text-sm text-[#64748B]">
              尚未建立質化摘要，請點擊右上角「執行 AI 情緒與主題分析」。
            </p>
          )}
        </div>
      </section>

      {/* Input Section: CSV Upload & Manual Review Text Entry */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0] pb-4">
          <div className="flex items-center gap-1 rounded-lg bg-[#F1F5F9] p-1">
            <button
              type="button"
              onClick={() => setInputMode('csv')}
              className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
                inputMode === 'csv'
                  ? 'bg-white text-[#0F2744] shadow-sm'
                  : 'text-[#475569] hover:text-[#0F2744]'
              }`}
            >
              上傳 CSV 檔案
            </button>
            <button
              type="button"
              onClick={() => setInputMode('manual')}
              className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
                inputMode === 'manual'
                  ? 'bg-white text-[#0F2744] shadow-sm'
                  : 'text-[#475569] hover:text-[#0F2744]'
              }`}
            >
              輸入單筆評論文字
            </button>
          </div>

          {inputMode === 'csv' ? (
            <button
              type="button"
              onClick={() => triggerCsvDownload('hotpot_reviews_template.csv', buildSampleReviewCsv())}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1F487A] hover:text-[#0F2744] whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              下載 CSV 範例範本
            </button>
          ) : null}
        </div>

        {inputMode === 'csv' ? (
          <div className="mt-5 space-y-4">
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleFileChange(e.dataTransfer.files?.[0]);
              }}
              className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#94A3B8] bg-[#F8FAFC] px-6 py-8 text-center"
            >
              <Upload className="h-7 w-7 text-[#1F487A]" />
              <p className="mt-3 text-sm font-medium text-[#0F2744]">
                將 CSV 評論檔案拖曳至此，或點擊選擇檔案
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                建議標題欄位：顧客、來源、日期、評分、評論內容（支援 UTF-8 編碼，單次最多 200 筆）
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => handleFileChange(e.target.files?.[0])}
                className="sr-only"
                id="csv-upload-input"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-4 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-medium text-[#0F2744] hover:bg-[#F1F5F9]"
              >
                選擇 CSV 檔案
              </button>
              {csvFileName ? (
                <p className="mt-3 text-xs text-[#475569]">已選取：{csvFileName}</p>
              ) : null}
            </div>

            {csvError ? (
              <p className="text-sm text-[#B91C1C]" role="alert">
                {csvError}
              </p>
            ) : null}

            {csvPreviewRows.length > 0 ? (
              <div className="space-y-3 border-t border-[#E2E8F0] pt-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm font-medium text-[#0F2744] tabular-nums">
                    預覽待匯入評論（共 {csvPreviewRows.length} 筆，最多顯示前 5 筆）
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCsvPreviewRows([]);
                        setCsvFileName('');
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                      className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm text-[#475569] hover:bg-[#F8FAFC]"
                    >
                      取消
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmImport}
                      disabled={importing}
                      className="rounded-lg bg-[#0F2744] px-4 py-1.5 text-sm font-medium text-white hover:bg-[#16355C] disabled:opacity-50"
                    >
                      {importing ? '匯入中...' : `確認匯入 ${csvPreviewRows.length} 筆`}
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px] text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                        <th className="py-2 pr-3 font-medium">顧客</th>
                        <th className="py-2 pr-3 font-medium">日期</th>
                        <th className="py-2 pr-3 font-medium text-right">評分</th>
                        <th className="py-2 font-medium">內容</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0] text-[#334155]">
                      {csvPreviewRows.slice(0, 5).map((row, i) => (
                        <tr key={i}>
                          <td className="py-2 pr-3 whitespace-nowrap">{row.author}</td>
                          <td className="py-2 pr-3 tabular-nums whitespace-nowrap">{row.date}</td>
                          <td className="py-2 pr-3 text-right font-mono tabular-nums">
                            {row.rating} / 5
                          </td>
                          <td className="py-2">{row.content}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          <form onSubmit={handleManualSubmit} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <div>
                <label htmlFor="rev-author" className="block text-xs font-medium text-[#334155]">
                  顧客稱呼
                </label>
                <input
                  id="rev-author"
                  type="text"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  placeholder="例如：劉小姐"
                  className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#1F487A] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="rev-source" className="block text-xs font-medium text-[#334155]">
                  評論來源
                </label>
                <select
                  id="rev-source"
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm focus:border-[#1F487A] focus:outline-none"
                >
                  <option value="Google 評論">Google 評論</option>
                  <option value="Inline 訂位回饋">Inline 訂位回饋</option>
                  <option value="Facebook 粉專">Facebook 粉專</option>
                  <option value="店內意見卡">店內意見卡</option>
                </select>
              </div>
              <div>
                <label htmlFor="rev-date" className="block text-xs font-medium text-[#334155]">
                  評論日期
                </label>
                <input
                  id="rev-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm tabular-nums focus:border-[#1F487A] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="rev-rating" className="block text-xs font-medium text-[#334155]">
                  整體星等
                </label>
                <select
                  id="rev-rating"
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm tabular-nums focus:border-[#1F487A] focus:outline-none"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} 顆星
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="rev-content" className="block text-xs font-medium text-[#334155]">
                評論文字內容 *
              </label>
              <textarea
                id="rev-content"
                rows={3}
                required
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="貼上顧客的真實留言，系統會自動辨識情緒、討論主題與六大面向..."
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm leading-relaxed focus:border-[#1F487A] focus:outline-none"
              />
            </div>

            <div className="border-t border-[#E2E8F0] pt-4">
              <p className="text-xs font-medium text-[#475569]">自訂六大面向分數（選填，留空則依評論關鍵字自動推估）</p>
              <div className="mt-2.5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {DIM_KEYS.map((key) => (
                  <div key={key}>
                    <label className="block text-xs text-[#64748B]">{DIMENSION_LABELS[key]}</label>
                    <select
                      value={dimScores[key] ?? ''}
                      onChange={(e) =>
                        setDimScores((prev) => ({ ...prev, [key]: e.target.value }))
                      }
                      className="mt-1 w-full rounded-md border border-[#CBD5E1] bg-white px-2 py-1.5 text-xs tabular-nums"
                    >
                      <option value="">自動</option>
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={String(n)}>
                          {n} 分
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2744] px-4 py-2 text-sm font-medium text-white hover:bg-[#16355C] disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                {submitting ? '新增中...' : '新增評論'}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Review List */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0] pb-4">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="text-base font-semibold text-[#0F2744]">
              評論清單
              <span className="ml-2 font-mono text-sm font-normal text-[#64748B] tabular-nums">
                ({filteredReviews.length})
              </span>
            </h3>
            {dimensionFilter !== 'all' ? (
              <button
                type="button"
                onClick={() => setDimensionFilter('all')}
                className="text-xs font-medium text-[#1F487A] underline underline-offset-4"
              >
                面向：{DIMENSION_LABELS[dimensionFilter]}（清除）
              </button>
            ) : null}
            {topicFilterLabel ? (
              <button
                type="button"
                onClick={() => {
                  setTopicFilterLabel('');
                  setTopicFilterKeywords(null);
                }}
                className="text-xs font-medium text-[#1F487A] underline underline-offset-4"
              >
                主題：{topicFilterLabel}（清除）
              </button>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 rounded-lg bg-[#F1F5F9] p-1">
              {(
                [
                  { id: 'all', label: '全部' },
                  { id: 'positive', label: '正面' },
                  { id: 'neutral', label: '中立' },
                  { id: 'negative', label: '需關注' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSentimentFilter(tab.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    sentimentFilter === tab.id
                      ? 'bg-white text-[#0F2744] shadow-sm'
                      : 'text-[#475569] hover:text-[#0F2744]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜尋關鍵字..."
                className="w-44 rounded-lg border border-[#CBD5E1] py-1.5 pl-8 pr-3 text-xs focus:border-[#1F487A] focus:outline-none sm:w-52"
              />
            </div>
          </div>
        </div>

        <ul className="divide-y divide-[#E2E8F0]">
          {filteredReviews.map((review) => (
            <li key={review.id} className="py-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#64748B]">
                    <span className="font-semibold text-[#0F2744] text-sm">{review.author}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono font-medium text-[#0F2744] tabular-nums">
                      {review.rating.toFixed(1)} 星
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        review.sentiment === 'positive'
                          ? 'text-[#166534]'
                          : review.sentiment === 'negative'
                            ? 'text-[#B91C1C]'
                            : 'text-[#92400E]'
                      }
                    >
                      {sentimentLabel(review.sentiment)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{review.source}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{review.date}</span>
                    {review.isSample ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>範例資料</span>
                      </>
                    ) : null}
                  </div>

                  <p className="mt-2.5 text-sm leading-relaxed text-[#1E293B]">{review.content}</p>

                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#475569]">
                    {DIM_KEYS.filter((k) => review.dimensionScores?.[k] !== undefined).map((k) => (
                      <span key={k} className="tabular-nums">
                        {DIMENSION_LABELS[k]} {review.dimensionScores[k]}/5
                      </span>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onDeleteReview(review.id)}
                  aria-label="刪除此評論"
                  className="rounded-lg p-2 text-[#64748B] hover:bg-[#FEE2E2] hover:text-[#DC2626] shrink-0"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
          {filteredReviews.length === 0 ? (
            <li className="py-10 text-center text-sm text-[#64748B]">
              {reviews.length === 0
                ? `「${storeName}」尚未匯入任何顧客評論，請於上方上傳 CSV 或輸入單筆評論。`
                : '沒有符合目前篩選條件的評論。'}
            </li>
          ) : null}
        </ul>
      </section>
    </div>
  );
}
