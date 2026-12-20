import { useState } from 'react';
import { Plus, Edit3, Trash2, AlertCircle, X } from 'lucide-react';
import type { Competitor, MarketSummary } from '../types';
import { formatShortDate } from '../utils/metrics';

interface MarketPageProps {
  competitors: Competitor[];
  marketSummary: MarketSummary | null;
  onAddCompetitor: (payload: Omit<Competitor, 'id' | 'updatedAt' | 'isSample'>) => Promise<void>;
  onUpdateCompetitor: (
    id: string,
    payload: Omit<Competitor, 'id' | 'updatedAt' | 'isSample'>,
  ) => Promise<void>;
  onDeleteCompetitor: (id: string) => Promise<void>;
  onAnalyzeMarket: () => Promise<void>;
}

const EMPTY_FORM: Omit<Competitor, 'id' | 'updatedAt' | 'isSample'> = {
  name: '',
  district: '',
  hotpotStyle: '',
  specialty: '',
  keyProducts: '',
  priceRange: '',
  promotions: '',
  notes: '',
};

export function MarketPage({
  competitors,
  marketSummary,
  onAddCompetitor,
  onUpdateCompetitor,
  onDeleteCompetitor,
  onAnalyzeMarket,
}: MarketPageProps) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const [analyzing, setAnalyzing] = useState(false);
  const [aiError, setAiError] = useState('');

  const openNewForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
  };

  const openEditForm = (comp: Competitor) => {
    setEditingId(comp.id);
    setForm({
      name: comp.name,
      district: comp.district,
      hotpotStyle: comp.hotpotStyle,
      specialty: comp.specialty,
      keyProducts: comp.keyProducts,
      priceRange: comp.priceRange,
      promotions: comp.promotions,
      notes: comp.notes,
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      if (editingId) {
        await onUpdateCompetitor(editingId, form);
      } else {
        await onAddCompetitor(form);
      }
      setShowForm(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
    } finally {
      setSaving(false);
    }
  };

  const handleRunSummary = async () => {
    setAiError('');
    setAnalyzing(true);
    try {
      await onAnalyzeMarket();
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI 市場整理失敗。');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0F2744]">市場情報</h2>
          <p className="mt-1 text-sm text-[#475569]">
            手動記錄周邊競爭店家的價格帶、主打產品與促銷方式，協助找出自家定位切角。
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleRunSummary}
            disabled={analyzing || competitors.length === 0}
            className="rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-medium text-[#0F2744] hover:bg-[#F8FAFC] disabled:opacity-50 whitespace-nowrap"
          >
            {analyzing ? '整理中...' : '更新 AI 市場摘要'}
          </button>
          <button
            type="button"
            onClick={openNewForm}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2744] px-4 py-2 text-sm font-medium text-white hover:bg-[#16355C] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            新增競品店家
          </button>
        </div>
      </div>

      {/* Explicit transparency note: no fake crawler */}
      <p className="rounded-lg border border-[#E2E8F0] bg-white px-4 py-3 text-xs leading-relaxed text-[#475569]">
        資料來源說明：本頁不具備即時網路爬蟲功能，所有市場觀察皆根據您「手動輸入」的競品資料與預先建立的「範例資料」進行整理，確保資訊真實可控。
      </p>

      {aiError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-[#F59E0B]/40 bg-[#FFFBEB] px-4 py-3 text-sm text-[#92400E]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{aiError}</p>
        </div>
      ) : null}

      {/* Market Observation & Opportunity Summary */}
      {marketSummary ? (
        <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-[#0F2744]">市場觀察與機會摘要</h3>
            <span className="text-xs text-[#64748B]">
              {marketSummary.source === 'sample' ? '範例資料' : 'Gemini AI 整理'} ·{' '}
              {formatShortDate(marketSummary.updatedAt)}
            </span>
          </div>

          <p className="text-sm leading-relaxed text-[#334155]">{marketSummary.observation}</p>

          <div className="grid grid-cols-1 gap-6 border-t border-[#E2E8F0] pt-5 md:grid-cols-2">
            <div>
              <h4 className="text-xs font-semibold text-[#166534]">市場機會</h4>
              <ul className="mt-2 space-y-2 text-sm leading-relaxed text-[#334155]">
                {marketSummary.opportunities.map((op, idx) => (
                  <li key={idx}>• {op}</li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-[#9A3412]">競爭留意事項</h4>
              <ul className="mt-2 space-y-2 text-sm leading-relaxed text-[#334155]">
                {marketSummary.risks.map((risk, idx) => (
                  <li key={idx}>• {risk}</li>
                ))}
              </ul>
            </div>
          </div>

          {marketSummary.suggestedPositioning ? (
            <div className="border-t border-[#E2E8F0] pt-4">
              <p className="text-xs font-semibold text-[#0F2744]">建議品牌差異化定位</p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#334155]">
                {marketSummary.suggestedPositioning}
              </p>
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Manual Competitor Form (Drawer/Panel) */}
      {showForm ? (
        <section className="rounded-xl border border-[#0F2744]/25 bg-white p-6">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-4">
            <h3 className="text-base font-semibold text-[#0F2744]">
              {editingId ? '編輯競爭店家資料' : '手動新增競爭店家'}
            </h3>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
              }}
              aria-label="關閉表單"
              className="rounded p-1.5 text-[#64748B] hover:bg-[#F1F5F9]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="comp-name" className="block text-sm font-medium text-[#334155]">
                競品名稱 *
              </label>
              <input
                id="comp-name"
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="例如：鍋藝家 精緻涮涮鍋"
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#1F487A] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="comp-district" className="block text-sm font-medium text-[#334155]">
                所在地區／商圈
              </label>
              <input
                id="comp-district"
                type="text"
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
                placeholder="例如：大安區科技大樓周邊"
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#1F487A] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="comp-style" className="block text-sm font-medium text-[#334155]">
                鍋物型態
              </label>
              <input
                id="comp-style"
                type="text"
                value={form.hotpotStyle}
                onChange={(e) => setForm({ ...form, hotpotStyle: e.target.value })}
                placeholder="例如：個人小火鍋、麻辣單點、吃到飽"
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#1F487A] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="comp-price" className="block text-sm font-medium text-[#334155]">
                價格區間
              </label>
              <input
                id="comp-price"
                type="text"
                value={form.priceRange}
                onChange={(e) => setForm({ ...form, priceRange: e.target.value })}
                placeholder="例如：NT$ 450–650 / 人"
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm tabular-nums focus:border-[#1F487A] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="comp-specialty" className="block text-sm font-medium text-[#334155]">
                店家特色
              </label>
              <input
                id="comp-specialty"
                type="text"
                value={form.specialty}
                onChange={(e) => setForm({ ...form, specialty: e.target.value })}
                placeholder="例如：自助冰淇淋吧無限享用、營業至凌晨"
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#1F487A] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="comp-products" className="block text-sm font-medium text-[#334155]">
                主打產品
              </label>
              <input
                id="comp-products"
                type="text"
                value={form.keyProducts}
                onChange={(e) => setForm({ ...form, keyProducts: e.target.value })}
                placeholder="例如：剝皮辣椒雞鍋、現切溫體牛、手工蝦滑"
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#1F487A] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="comp-promo" className="block text-sm font-medium text-[#334155]">
                促銷活動
              </label>
              <input
                id="comp-promo"
                type="text"
                value={form.promotions}
                onChange={(e) => setForm({ ...form, promotions: e.target.value })}
                placeholder="例如：平日下午免服務費、壽星送肉盤、加入 LINE 送甜點"
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#1F487A] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="comp-notes" className="block text-sm font-medium text-[#334155]">
                實地觀察備註（選填）
              </label>
              <textarea
                id="comp-notes"
                rows={2}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="例如：尖峰排隊人潮多，但環境偏吵雜..."
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#1F487A] focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2.5 border-t border-[#E2E8F0] pt-4 sm:col-span-2">
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setEditingId(null);
                }}
                className="rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-sm text-[#475569] hover:bg-[#F8FAFC]"
              >
                取消
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-[#0F2744] px-5 py-2 text-sm font-medium text-white hover:bg-[#16355C] disabled:opacity-50"
              >
                {saving ? '儲存中...' : editingId ? '儲存更新' : '確認新增'}
              </button>
            </div>
          </form>
        </section>
      ) : null}

      {/* Competitors Table / List */}
      <section className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
        <div className="flex items-baseline justify-between border-b border-[#E2E8F0] px-6 py-4">
          <h3 className="text-base font-semibold text-[#0F2744]">競爭店家比較清單</h3>
          <span className="text-xs text-[#64748B] tabular-nums">共 {competitors.length} 家</span>
        </div>

        <div className="divide-y divide-[#E2E8F0]">
          {competitors.map((comp) => (
            <article key={comp.id} className="p-6 hover:bg-[#F8FAFC]/60 transition-colors">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                    <h4 className="text-base font-semibold text-[#0F2744]">{comp.name}</h4>
                    {comp.district ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{comp.district}</span>
                      </>
                    ) : null}
                    {comp.hotpotStyle ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{comp.hotpotStyle}</span>
                      </>
                    ) : null}
                    {comp.isSample ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>範例資料</span>
                      </>
                    ) : null}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {comp.priceRange ? (
                    <span className="font-mono text-sm font-semibold text-[#0F2744] tabular-nums">
                      {comp.priceRange}
                    </span>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => openEditForm(comp)}
                    aria-label={`編輯 ${comp.name}`}
                    className="rounded-lg p-1.5 text-[#475569] hover:bg-[#E2E8F0] hover:text-[#0F2744]"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCompetitor(comp.id)}
                    aria-label={`刪除 ${comp.name}`}
                    className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#FEE2E2] hover:text-[#DC2626]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <dt className="text-xs text-[#64748B]">特色</dt>
                  <dd className="mt-0.5 text-[#334155]">{comp.specialty || '—'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#64748B]">主打產品</dt>
                  <dd className="mt-0.5 text-[#334155]">{comp.keyProducts || '—'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#64748B]">促銷活動</dt>
                  <dd className="mt-0.5 text-[#334155]">{comp.promotions || '—'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#64748B]">觀察備註</dt>
                  <dd className="mt-0.5 text-[#475569]">{comp.notes || '—'}</dd>
                </div>
              </dl>
            </article>
          ))}

          {competitors.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm text-[#64748B]">尚未登錄任何競爭店家資料。</p>
              <button
                type="button"
                onClick={openNewForm}
                className="mt-3 rounded-lg bg-[#0F2744] px-4 py-2 text-sm font-medium text-white hover:bg-[#16355C]"
              >
                新增第一家競品
              </button>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
