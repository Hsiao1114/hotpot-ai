import { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  MinusCircle,
  Plus,
  X,
  ArrowLeft,
  RefreshCw,
  Check,
  Info,
} from 'lucide-react';
import type {
  FieldSource,
  GoogleMapsImportResult,
  MenuItem,
  StoreProfile,
} from '../types';
import { FIELD_SOURCE_LABELS, MARKETING_GOALS, WEEKDAYS } from '../types';

interface ImportConfirmationViewProps {
  importResult: GoogleMapsImportResult;
  onConfirmCreate: (draft: Omit<StoreProfile, 'businessId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onReimport: () => void;
  onBack: () => void;
}

type DraftType = Omit<StoreProfile, 'businessId' | 'createdAt' | 'updatedAt'>;

const MENU_CATEGORIES: MenuItem['category'][] = [
  '湯底',
  '肉品',
  '海鮮',
  '菜盤配料',
  '套餐',
  '飲品甜點',
];

function ProvenanceText({ source }: { source: FieldSource | undefined }) {
  const s: FieldSource = source ?? 'missing';
  const colorClass =
    s === 'google_maps'
      ? 'text-[#166534]'
      : s === 'user'
        ? 'text-[#1F487A]'
        : 'text-[#64748B]';
  return (
    <span className={`text-[11px] font-medium whitespace-nowrap ${colorClass}`}>
      {FIELD_SOURCE_LABELS[s]}
    </span>
  );
}

export function ImportConfirmationView({
  importResult,
  onConfirmCreate,
  onReimport,
  onBack,
}: ImportConfirmationViewProps) {
  const [draft, setDraft] = useState<DraftType>(() => ({
    ...importResult.draft,
    fieldSources: { ...importResult.draft.fieldSources },
    openingDays: [...importResult.draft.openingDays],
    hotpotTypes: [...importResult.draft.hotpotTypes],
    mainProducts: [...importResult.draft.mainProducts],
    broths: [...importResult.draft.broths],
    signatureIngredients: [...importResult.draft.signatureIngredients],
    features: [...importResult.draft.features],
    menuItems: [...importResult.draft.menuItems],
  }));

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Quick list add inputs
  const [newHotpotType, setNewHotpotType] = useState('');
  const [newBroth, setNewBroth] = useState('');
  const [newMainProduct, setNewMainProduct] = useState('');
  const [newIngredient, setNewIngredient] = useState('');
  const [newFeature, setNewFeature] = useState('');

  // Quick menu item input
  const [menuName, setMenuName] = useState('');
  const [menuCat, setMenuCat] = useState<MenuItem['category']>('湯底');
  const [menuPrice, setMenuPrice] = useState('');

  const updateTextField = <
    K extends
      | 'name'
      | 'branchName'
      | 'address'
      | 'phone'
      | 'googleMapsUrl'
      | 'googlePlaceId'
      | 'website'
      | 'businessHours'
      | 'closedDays'
      | 'priceRange'
      | 'brandStory'
      | 'targetAudience'
      | 'brandPositioning',
  >(
    key: K,
    value: string,
  ) => {
    setDraft((prev) => ({
      ...prev,
      [key]: value,
      fieldSources:
        key === 'branchName'
          ? prev.fieldSources
          : {
              ...prev.fieldSources,
              [key]: value.trim() ? 'user' : 'missing',
            },
    }));
    if (key === 'name' && errorMsg) setErrorMsg('');
  };

  const updateNumberField = <
    K extends 'latitude' | 'longitude' | 'googleRating' | 'googleReviewCount',
  >(
    key: K,
    raw: string,
  ) => {
    const trimmed = raw.trim();
    const parsed = trimmed === '' ? null : Number(trimmed);
    const valid = parsed !== null && Number.isFinite(parsed) ? parsed : null;

    setDraft((prev) => {
      const next = { ...prev, [key]: valid };
      const nextSources = { ...prev.fieldSources };
      if (key === 'latitude' || key === 'longitude') {
        const hasCoords = next.latitude !== null && next.longitude !== null;
        nextSources.coordinates = hasCoords ? 'user' : 'missing';
      } else {
        nextSources[key] = valid !== null ? 'user' : 'missing';
      }
      return { ...next, fieldSources: nextSources };
    });
  };

  const toggleOpeningDay = (day: string) => {
    setDraft((prev) => {
      const exists = prev.openingDays.includes(day);
      const nextDays = exists
        ? prev.openingDays.filter((d) => d !== day)
        : WEEKDAYS.filter((d) => d === day || prev.openingDays.includes(d));
      return {
        ...prev,
        openingDays: nextDays,
        fieldSources: {
          ...prev.fieldSources,
          openingDays: nextDays.length > 0 ? 'user' : 'missing',
        },
      };
    });
  };

  const addListValue = (
    field: 'hotpotTypes' | 'broths' | 'mainProducts' | 'signatureIngredients' | 'features',
    rawValue: string,
    clear: () => void,
  ) => {
    const val = rawValue.trim();
    if (!val) return;
    setDraft((prev) => {
      if (prev[field].includes(val)) return prev;
      const nextList = [...prev[field], val];
      return {
        ...prev,
        [field]: nextList,
        fieldSources: {
          ...prev.fieldSources,
          [field]: nextList.length > 0 ? 'user' : 'missing',
        },
      };
    });
    clear();
  };

  const removeListValue = (
    field: 'hotpotTypes' | 'broths' | 'mainProducts' | 'signatureIngredients' | 'features',
    idx: number,
  ) => {
    setDraft((prev) => {
      const nextList = prev[field].filter((_, i) => i !== idx);
      return {
        ...prev,
        [field]: nextList,
        fieldSources: {
          ...prev.fieldSources,
          [field]: nextList.length > 0 ? 'user' : 'missing',
        },
      };
    });
  };

  const handleAddQuickMenu = () => {
    const name = menuName.trim();
    if (!name) return;
    const item: MenuItem = {
      id: `menu-${Date.now()}`,
      name,
      category: menuCat,
      price: Math.max(0, Number(menuPrice) || 0),
      highlight: '',
      isSignature: false,
      isSample: false,
    };
    setDraft((prev) => ({ ...prev, menuItems: [item, ...prev.menuItems] }));
    setMenuName('');
    setMenuPrice('');
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.name.trim()) {
      setErrorMsg('請先填寫「店家名稱」，才能建立專屬工作區。');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setErrorMsg('');
    setSubmitting(true);
    try {
      await onConfirmCreate(draft);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '建立店家失敗，請稍後再試。');
    } finally {
      setSubmitting(false);
    }
  };

  // Summary counts for provenance transparency
  const sourceValues = Object.values(draft.fieldSources);
  const gmapsCount = sourceValues.filter((s) => s === 'google_maps').length;
  const userCount = sourceValues.filter((s) => s === 'user').length;
  const missingCount = sourceValues.filter((s) => s === 'missing').length;

  return (
    <div className="min-h-screen bg-[#F4F6F9] px-4 py-8 sm:px-6 lg:px-8">
      <form onSubmit={handleConfirm} className="mx-auto w-full max-w-4xl space-y-6">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#64748B]">
              HotPot AI
              <span className="mx-2 text-[#CBD5E1]" aria-hidden="true">·</span>
              <span>建立專屬工作區</span>
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0F2744]">
              店家資料確認
            </h1>
            <p className="mt-1 text-sm text-[#475569]">
              請確認並補充以下資訊。尚未確認前不會覆蓋或建立任何店家，點擊「確認並建立店家」後才會啟用專屬工作區。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm font-medium text-[#475569] hover:bg-[#F8FAFC] min-h-[40px]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>返回修改</span>
            </button>
            <button
              type="button"
              onClick={onReimport}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm font-medium text-[#0F2744] hover:bg-[#F8FAFC] min-h-[40px]"
            >
              <RefreshCw className="h-4 w-4" />
              <span>重新匯入</span>
            </button>
          </div>
        </div>

        {/* Import Status & Provenance Overview */}
        <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-[#0F2744]">匯入結果與資料來源摘要</h2>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs tabular-nums">
              <span className="text-[#166534] font-medium">
                Google Maps 已取得：{gmapsCount} 項
              </span>
              <span className="text-[#1F487A] font-medium">
                使用者自行填寫：{userCount} 項
              </span>
              <span className="text-[#64748B] font-medium">
                尚未提供：{missingCount} 項
              </span>
            </div>
          </div>

          {importResult.apiNote ? (
            <div className="flex items-start gap-2 rounded-lg bg-[#F8FAFC] px-4 py-3 text-xs leading-relaxed text-[#475569]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1F487A]" />
              <p>{importResult.apiNote}</p>
            </div>
          ) : null}

          {importResult.steps.length > 0 ? (
            <ul className="divide-y divide-[#F1F5F9] text-xs">
              {importResult.steps.map((step, idx) => (
                <li key={idx} className="flex items-start gap-2.5 py-2.5 first:pt-1 last:pb-0">
                  {step.status === 'done' ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
                  ) : step.status === 'warning' ? (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
                  ) : (
                    <MinusCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#64748B]" />
                  )}
                  <div>
                    <span className="font-medium text-[#0F2744]">{step.label}</span>
                    <span className="mx-2 text-[#CBD5E1]" aria-hidden="true">·</span>
                    <span className="text-[#475569]">{step.detail}</span>
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
        </section>

        {errorMsg ? (
          <div
            role="alert"
            className="rounded-lg border border-[#DC2626]/25 bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]"
          >
            {errorMsg}
          </div>
        ) : null}

        {/* Section 1: 基本資料 */}
        <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-5">
          <h2 className="text-base font-semibold text-[#0F2744]">一、基本資料</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <label htmlFor="cf-name" className="text-sm font-medium text-[#334155]">
                  店家名稱 *
                </label>
                <ProvenanceText source={draft.fieldSources.name} />
              </div>
              <input
                id="cf-name"
                type="text"
                required
                value={draft.name}
                onChange={(e) => updateTextField('name', e.target.value)}
                placeholder="請輸入店家名稱（必填）"
                className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0F2744] focus:border-[#1F487A] focus:outline-none focus:ring-2 focus:ring-[#1F487A]/15"
              />
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-2">
                <label htmlFor="cf-branch" className="text-sm font-medium text-[#334155]">
                  分店名稱（選填）
                </label>
              </div>
              <input
                id="cf-branch"
                type="text"
                value={draft.branchName}
                onChange={(e) => updateTextField('branchName', e.target.value)}
                placeholder="例如：信義旗艦店"
                className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0F2744] focus:border-[#1F487A] focus:outline-none focus:ring-2 focus:ring-[#1F487A]/15"
              />
            </div>

            <div className="sm:col-span-2">
              <div className="flex items-baseline justify-between gap-2">
                <label htmlFor="cf-address" className="text-sm font-medium text-[#334155]">
                  店家地址
                </label>
                <ProvenanceText source={draft.fieldSources.address} />
              </div>
              <input
                id="cf-address"
                type="text"
                value={draft.address}
                onChange={(e) => updateTextField('address', e.target.value)}
                placeholder="尚未提供，可手動補充完整地址"
                className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0F2744] focus:border-[#1F487A] focus:outline-none focus:ring-2 focus:ring-[#1F487A]/15"
              />
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-2">
                <label htmlFor="cf-phone" className="text-sm font-medium text-[#334155]">
                  店家電話
                </label>
                <ProvenanceText source={draft.fieldSources.phone} />
              </div>
              <input
                id="cf-phone"
                type="text"
                value={draft.phone}
                onChange={(e) => updateTextField('phone', e.target.value)}
                placeholder="例如：02-2700-1234"
                className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0F2744] tabular-nums focus:border-[#1F487A] focus:outline-none focus:ring-2 focus:ring-[#1F487A]/15"
              />
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-2">
                <label htmlFor="cf-website" className="text-sm font-medium text-[#334155]">
                  官方網站
                </label>
                <ProvenanceText source={draft.fieldSources.website} />
              </div>
              <input
                id="cf-website"
                type="text"
                value={draft.website}
                onChange={(e) => updateTextField('website', e.target.value)}
                placeholder="https://..."
                className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0F2744] focus:border-[#1F487A] focus:outline-none focus:ring-2 focus:ring-[#1F487A]/15"
              />
            </div>

            <div className="sm:col-span-2">
              <div className="flex items-baseline justify-between gap-2">
                <label htmlFor="cf-gmaps-url" className="text-sm font-medium text-[#334155]">
                  Google Maps 網址
                </label>
                <ProvenanceText source={draft.fieldSources.googleMapsUrl} />
              </div>
              <input
                id="cf-gmaps-url"
                type="text"
                value={draft.googleMapsUrl}
                onChange={(e) => updateTextField('googleMapsUrl', e.target.value)}
                placeholder="https://www.google.com/maps/..."
                className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0F2744] focus:border-[#1F487A] focus:outline-none focus:ring-2 focus:ring-[#1F487A]/15"
              />
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-2">
                <label htmlFor="cf-place-id" className="text-sm font-medium text-[#334155]">
                  Google Place ID
                </label>
                <ProvenanceText source={draft.fieldSources.googlePlaceId} />
              </div>
              <input
                id="cf-place-id"
                type="text"
                value={draft.googlePlaceId}
                onChange={(e) => updateTextField('googlePlaceId', e.target.value)}
                placeholder="尚未提供（如 ChIJ...）"
                className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 font-mono text-xs text-[#0F2744] focus:border-[#1F487A] focus:outline-none focus:ring-2 focus:ring-[#1F487A]/15"
              />
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-medium text-[#334155]">經緯度</span>
                <ProvenanceText source={draft.fieldSources.coordinates} />
              </div>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                <input
                  type="number"
                  step="any"
                  aria-label="緯度"
                  value={draft.latitude ?? ''}
                  onChange={(e) => updateNumberField('latitude', e.target.value)}
                  placeholder="緯度 lat"
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2.5 font-mono text-xs text-[#0F2744] tabular-nums focus:border-[#1F487A] focus:outline-none"
                />
                <input
                  type="number"
                  step="any"
                  aria-label="經度"
                  value={draft.longitude ?? ''}
                  onChange={(e) => updateNumberField('longitude', e.target.value)}
                  placeholder="經度 lng"
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2.5 font-mono text-xs text-[#0F2744] tabular-nums focus:border-[#1F487A] focus:outline-none"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: 營運資訊 */}
        <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-5">
          <h2 className="text-base font-semibold text-[#0F2744]">二、營運資訊</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <label htmlFor="cf-hours" className="text-sm font-medium text-[#334155]">
                  營業時間
                </label>
                <ProvenanceText source={draft.fieldSources.businessHours} />
              </div>
              <input
                id="cf-hours"
                type="text"
                value={draft.businessHours}
                onChange={(e) => updateTextField('businessHours', e.target.value)}
                placeholder="例如：11:30–22:00（下午無休）"
                className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0F2744] focus:border-[#1F487A] focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-2">
                <label htmlFor="cf-closed" className="text-sm font-medium text-[#334155]">
                  公休日
                </label>
                <ProvenanceText source={draft.fieldSources.closedDays} />
              </div>
              <input
                id="cf-closed"
                type="text"
                value={draft.closedDays}
                onChange={(e) => updateTextField('closedDays', e.target.value)}
                placeholder="例如：每週一公休，或無公休"
                className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0F2744] focus:border-[#1F487A] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-medium text-[#334155]">每週營業日</span>
                <ProvenanceText source={draft.fieldSources.openingDays} />
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {WEEKDAYS.map((day) => {
                  const checked = draft.openingDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleOpeningDay(day)}
                      className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors min-h-[36px] ${
                        checked
                          ? 'border-[#0F2744] bg-[#0F2744] text-white'
                          : 'border-[#CBD5E1] bg-white text-[#475569] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-2">
                <label htmlFor="cf-price-range" className="text-sm font-medium text-[#334155]">
                  價格區間
                </label>
                <ProvenanceText source={draft.fieldSources.priceRange} />
              </div>
              <input
                id="cf-price-range"
                type="text"
                value={draft.priceRange}
                onChange={(e) => updateTextField('priceRange', e.target.value)}
                placeholder="例如：NT$ 450–750 / 人"
                className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0F2744] focus:border-[#1F487A] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="cf-avg-spend" className="block text-sm font-medium text-[#334155]">
                  平均客單價（NT$）
                </label>
                <input
                  id="cf-avg-spend"
                  type="number"
                  min={0}
                  value={draft.averageSpend || ''}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, averageSpend: Number(e.target.value) || 0 }))
                  }
                  placeholder="例如：580"
                  className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3 py-2.5 text-sm tabular-nums focus:border-[#1F487A] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="cf-seats" className="block text-sm font-medium text-[#334155]">
                  座位數
                </label>
                <input
                  id="cf-seats"
                  type="number"
                  min={0}
                  value={draft.seatCount || ''}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, seatCount: Number(e.target.value) || 0 }))
                  }
                  placeholder="例如：40"
                  className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3 py-2.5 text-sm tabular-nums focus:border-[#1F487A] focus:outline-none"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-medium text-[#334155]">店家類型（火鍋種類）</span>
                <ProvenanceText source={draft.fieldSources.hotpotTypes} />
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {draft.hotpotTypes.map((item, idx) => (
                  <span
                    key={`${item}-${idx}`}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-1 text-xs text-[#0F2744]"
                  >
                    {item}
                    <button
                      type="button"
                      onClick={() => removeListValue('hotpotTypes', idx)}
                      aria-label={`移除 ${item}`}
                      className="text-[#64748B] hover:text-[#DC2626]"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="mt-2 flex max-w-md gap-2">
                <input
                  type="text"
                  value={newHotpotType}
                  onChange={(e) => setNewHotpotType(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addListValue('hotpotTypes', newHotpotType, () => setNewHotpotType(''));
                    }
                  }}
                  placeholder="例如：個人鍋、麻辣鴛鴦、石頭火鍋"
                  className="flex-1 rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs focus:border-[#1F487A] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() =>
                    addListValue('hotpotTypes', newHotpotType, () => setNewHotpotType(''))
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#0F2744] hover:bg-[#F8FAFC]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  新增
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Google Maps 公開資訊 */}
        <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-base font-semibold text-[#0F2744]">三、Google Maps 公開資訊</h2>
            <span className="text-xs text-[#64748B]">若無法自動取得，可留空標記為「尚未提供」</span>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <label htmlFor="cf-rating" className="text-sm font-medium text-[#334155]">
                  Google 評分（0–5）
                </label>
                <ProvenanceText source={draft.fieldSources.googleRating} />
              </div>
              <input
                id="cf-rating"
                type="number"
                step="0.1"
                min={0}
                max={5}
                value={draft.googleRating ?? ''}
                onChange={(e) => updateNumberField('googleRating', e.target.value)}
                placeholder="尚未提供"
                className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm tabular-nums focus:border-[#1F487A] focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-2">
                <label htmlFor="cf-review-count" className="text-sm font-medium text-[#334155]">
                  評論總數
                </label>
                <ProvenanceText source={draft.fieldSources.googleReviewCount} />
              </div>
              <input
                id="cf-review-count"
                type="number"
                min={0}
                value={draft.googleReviewCount ?? ''}
                onChange={(e) => updateNumberField('googleReviewCount', e.target.value)}
                placeholder="尚未提供"
                className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm tabular-nums focus:border-[#1F487A] focus:outline-none"
              />
            </div>
          </div>
        </section>

        {/* Section 4: 品牌資訊（自行補充） */}
        <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-base font-semibold text-[#0F2744]">四、品牌資訊（可稍後再補充）</h2>
            <span className="text-xs text-[#64748B]">補充越完整，AI 行銷建議越精準</span>
          </div>

          <div className="space-y-5">
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <label htmlFor="cf-story" className="text-sm font-medium text-[#334155]">
                  品牌故事
                </label>
                <ProvenanceText source={draft.fieldSources.brandStory} />
              </div>
              <textarea
                id="cf-story"
                rows={2}
                value={draft.brandStory}
                onChange={(e) => updateTextField('brandStory', e.target.value)}
                placeholder="例如：傳承家中熬湯手藝，堅持每日慢火熬煮大骨與蔬菜湯頭..."
                className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm leading-relaxed focus:border-[#1F487A] focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-2">
                <label htmlFor="cf-positioning" className="text-sm font-medium text-[#334155]">
                  品牌定位
                </label>
                <ProvenanceText source={draft.fieldSources.brandPositioning} />
              </div>
              <input
                id="cf-positioning"
                type="text"
                value={draft.brandPositioning}
                onChange={(e) => updateTextField('brandPositioning', e.target.value)}
                placeholder="例如：平價有質感的社區家庭溫馨鍋物"
                className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm focus:border-[#1F487A] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {/* 招牌湯底 */}
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-medium text-[#334155]">招牌湯底</span>
                  <ProvenanceText source={draft.fieldSources.broths} />
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {draft.broths.map((item, idx) => (
                    <span
                      key={`${item}-${idx}`}
                      className="inline-flex items-center gap-1 rounded-md border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-1 text-xs text-[#0F2744]"
                    >
                      {item}
                      <button
                        type="button"
                        onClick={() => removeListValue('broths', idx)}
                        aria-label={`移除 ${item}`}
                        className="text-[#64748B] hover:text-[#DC2626]"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    value={newBroth}
                    onChange={(e) => setNewBroth(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addListValue('broths', newBroth, () => setNewBroth(''));
                      }
                    }}
                    placeholder="如：金湯雞白湯"
                    className="flex-1 rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs focus:border-[#1F487A] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => addListValue('broths', newBroth, () => setNewBroth(''))}
                    className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#0F2744] hover:bg-[#F8FAFC]"
                  >
                    新增
                  </button>
                </div>
              </div>

              {/* 主打商品 */}
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-medium text-[#334155]">主打商品</span>
                  <ProvenanceText source={draft.fieldSources.mainProducts} />
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {draft.mainProducts.map((item, idx) => (
                    <span
                      key={`${item}-${idx}`}
                      className="inline-flex items-center gap-1 rounded-md border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-1 text-xs text-[#0F2744]"
                    >
                      {item}
                      <button
                        type="button"
                        onClick={() => removeListValue('mainProducts', idx)}
                        aria-label={`移除 ${item}`}
                        className="text-[#64748B] hover:text-[#DC2626]"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    value={newMainProduct}
                    onChange={(e) => setNewMainProduct(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addListValue('mainProducts', newMainProduct, () => setNewMainProduct(''));
                      }
                    }}
                    placeholder="如：雙人海陸盛合"
                    className="flex-1 rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs focus:border-[#1F487A] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      addListValue('mainProducts', newMainProduct, () => setNewMainProduct(''))
                    }
                    className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#0F2744] hover:bg-[#F8FAFC]"
                  >
                    新增
                  </button>
                </div>
              </div>

              {/* 特色食材 */}
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-medium text-[#334155]">特色食材</span>
                  <ProvenanceText source={draft.fieldSources.signatureIngredients} />
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {draft.signatureIngredients.map((item, idx) => (
                    <span
                      key={`${item}-${idx}`}
                      className="inline-flex items-center gap-1 rounded-md border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-1 text-xs text-[#0F2744]"
                    >
                      {item}
                      <button
                        type="button"
                        onClick={() => removeListValue('signatureIngredients', idx)}
                        aria-label={`移除 ${item}`}
                        className="text-[#64748B] hover:text-[#DC2626]"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    value={newIngredient}
                    onChange={(e) => setNewIngredient(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addListValue('signatureIngredients', newIngredient, () =>
                          setNewIngredient(''),
                        );
                      }
                    }}
                    placeholder="如：台灣溫體牛、產地直送鮮蔬"
                    className="flex-1 rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs focus:border-[#1F487A] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      addListValue('signatureIngredients', newIngredient, () =>
                        setNewIngredient(''),
                      )
                    }
                    className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#0F2744] hover:bg-[#F8FAFC]"
                  >
                    新增
                  </button>
                </div>
              </div>

              {/* 店家特色 */}
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-medium text-[#334155]">店家特色</span>
                  <ProvenanceText source={draft.fieldSources.features} />
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {draft.features.map((item, idx) => (
                    <span
                      key={`${item}-${idx}`}
                      className="inline-flex items-center gap-1 rounded-md border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-1 text-xs text-[#0F2744]"
                    >
                      {item}
                      <button
                        type="button"
                        onClick={() => removeListValue('features', idx)}
                        aria-label={`移除 ${item}`}
                        className="text-[#64748B] hover:text-[#DC2626]"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    value={newFeature}
                    onChange={(e) => setNewFeature(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addListValue('features', newFeature, () => setNewFeature(''));
                      }
                    }}
                    placeholder="如：桌邊爆香服務、可免費換菜盤"
                    className="flex-1 rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs focus:border-[#1F487A] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => addListValue('features', newFeature, () => setNewFeature(''))}
                    className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#0F2744] hover:bg-[#F8FAFC]"
                  >
                    新增
                  </button>
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-2">
                <label htmlFor="cf-audience" className="text-sm font-medium text-[#334155]">
                  目標客群
                </label>
                <ProvenanceText source={draft.fieldSources.targetAudience} />
              </div>
              <input
                id="cf-audience"
                type="text"
                value={draft.targetAudience}
                onChange={(e) => updateTextField('targetAudience', e.target.value)}
                placeholder="例如：周邊上班族午餐、週末家庭聚餐與年輕情侶"
                className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm focus:border-[#1F487A] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="cf-goal" className="block text-sm font-medium text-[#334155]">
                目前最優先的行銷目標
              </label>
              <select
                id="cf-goal"
                value={draft.currentGoalId}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    currentGoalId: e.target.value as StoreProfile['currentGoalId'],
                  }))
                }
                className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm focus:border-[#1F487A] focus:outline-none sm:max-w-md"
              >
                {MARKETING_GOALS.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Optional quick menu item entry */}
            <div className="border-t border-[#E2E8F0] pt-5">
              <p className="text-sm font-medium text-[#334155]">快速新增菜單品項（選填，建立後可再完整編輯）</p>
              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-12">
                <input
                  type="text"
                  value={menuName}
                  onChange={(e) => setMenuName(e.target.value)}
                  placeholder="品項名稱"
                  className="rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs sm:col-span-5 focus:border-[#1F487A] focus:outline-none"
                />
                <select
                  value={menuCat}
                  onChange={(e) => setMenuCat(e.target.value as MenuItem['category'])}
                  className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs sm:col-span-3 focus:border-[#1F487A] focus:outline-none"
                >
                  {MENU_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={0}
                  value={menuPrice}
                  onChange={(e) => setMenuPrice(e.target.value)}
                  placeholder="價格 NT$"
                  className="rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs tabular-nums sm:col-span-2 focus:border-[#1F487A] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddQuickMenu}
                  className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#1F487A] px-3 py-2 text-xs font-medium text-white hover:bg-[#0F2744] sm:col-span-2"
                >
                  <Plus className="h-3.5 w-3.5" />
                  加入
                </button>
              </div>
              {draft.menuItems.length > 0 ? (
                <ul className="mt-3 divide-y divide-[#F1F5F9] text-xs">
                  {draft.menuItems.map((m) => (
                    <li key={m.id} className="flex items-center justify-between py-2">
                      <span className="text-[#0F2744]">
                        {m.name}
                        <span className="mx-2 text-[#CBD5E1]">·</span>
                        <span className="text-[#64748B]">{m.category}</span>
                      </span>
                      <div className="flex items-center gap-3">
                        <span className="font-mono tabular-nums text-[#0F2744]">
                          NT$ {m.price.toLocaleString()}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              menuItems: prev.menuItems.filter((x) => x.id !== m.id),
                            }))
                          }
                          aria-label={`移除 ${m.name}`}
                          className="text-[#64748B] hover:text-[#DC2626]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>
        </section>

        {/* Sticky Bottom Action Bar */}
        <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white px-5 py-4 shadow-md">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBack}
              className="rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-medium text-[#475569] hover:bg-[#F8FAFC]"
            >
              返回修改
            </button>
            <button
              type="button"
              onClick={onReimport}
              className="rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-medium text-[#0F2744] hover:bg-[#F8FAFC]"
            >
              重新匯入
            </button>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0F2744] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#16355C] disabled:opacity-60 min-h-[42px]"
          >
            <Check className="h-4 w-4" />
            <span>{submitting ? '建立店家中...' : '確認並建立店家'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
