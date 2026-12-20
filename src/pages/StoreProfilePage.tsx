import { useEffect, useState } from 'react';
import {
  Plus,
  Trash2,
  Save,
  Edit3,
  Check,
  X,
  MapPin,
  ExternalLink,
} from 'lucide-react';
import type { FieldSource, MarketingGoalId, MenuItem, StoreProfile } from '../types';
import { FIELD_SOURCE_LABELS, MARKETING_GOALS, WEEKDAYS } from '../types';

const MENU_CATEGORIES: MenuItem['category'][] = [
  '湯底',
  '肉品',
  '海鮮',
  '菜盤配料',
  '套餐',
  '飲品甜點',
];

interface StoreProfilePageProps {
  store: StoreProfile;
  onSave: (updated: StoreProfile) => Promise<void>;
  onOpenGoogleMapsImport: () => void;
  onRequestDeleteBusiness: () => void;
}

function ProvenanceLabel({ source }: { source: FieldSource | undefined }) {
  const s: FieldSource = source ?? 'missing';
  const cls =
    s === 'google_maps'
      ? 'text-[#166534]'
      : s === 'user'
        ? 'text-[#1F487A]'
        : 'text-[#64748B]';
  return (
    <span className={`text-[11px] font-medium whitespace-nowrap ${cls}`}>
      {FIELD_SOURCE_LABELS[s]}
    </span>
  );
}

export function StoreProfilePage({
  store,
  onSave,
  onOpenGoogleMapsImport,
  onRequestDeleteBusiness,
}: StoreProfilePageProps) {
  const [form, setForm] = useState<StoreProfile>(store);
  const [saving, setSaving] = useState(false);

  const [newHotpotType, setNewHotpotType] = useState('');
  const [newBroth, setNewBroth] = useState('');
  const [newMainProduct, setNewMainProduct] = useState('');
  const [newIngredient, setNewIngredient] = useState('');
  const [newFeature, setNewFeature] = useState('');

  // New menu item form
  const [newMenuName, setNewMenuName] = useState('');
  const [newMenuCat, setNewMenuCat] = useState<MenuItem['category']>('湯底');
  const [newMenuPrice, setNewMenuPrice] = useState('');
  const [newMenuHighlight, setNewMenuHighlight] = useState('');
  const [newMenuSig, setNewMenuSig] = useState(false);

  // Inline editing for menu items
  const [editingMenuId, setEditingMenuId] = useState<string | null>(null);
  const [editMenuDraft, setEditMenuDraft] = useState<MenuItem | null>(null);

  useEffect(() => {
    setForm(store);
    setEditingMenuId(null);
    setEditMenuDraft(null);
  }, [store]);

  const setTextField = <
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
      | 'brandPositioning'
      | 'customGoalNote',
  >(
    key: K,
    value: string,
  ) => {
    setForm((prev) => ({
      ...prev,
      [key]: value,
      fieldSources:
        key === 'branchName' || key === 'customGoalNote'
          ? prev.fieldSources
          : {
              ...prev.fieldSources,
              [key]: value.trim() ? 'user' : 'missing',
            },
    }));
  };

  const setNumberMetaField = <
    K extends 'latitude' | 'longitude' | 'googleRating' | 'googleReviewCount',
  >(
    key: K,
    raw: string,
  ) => {
    const trimmed = raw.trim();
    const parsed = trimmed === '' ? null : Number(trimmed);
    const valid = parsed !== null && Number.isFinite(parsed) ? parsed : null;

    setForm((prev) => {
      const next = { ...prev, [key]: valid };
      const nextSources = { ...prev.fieldSources };
      if (key === 'latitude' || key === 'longitude') {
        nextSources.coordinates =
          next.latitude !== null && next.longitude !== null ? 'user' : 'missing';
      } else {
        nextSources[key] = valid !== null ? 'user' : 'missing';
      }
      return { ...next, fieldSources: nextSources };
    });
  };

  const toggleOpeningDay = (day: string) => {
    setForm((prev) => {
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(form);
    } finally {
      setSaving(false);
    }
  };

  const addListItem = (
    field: 'hotpotTypes' | 'broths' | 'mainProducts' | 'signatureIngredients' | 'features',
    rawValue: string,
    clear: () => void,
  ) => {
    const val = rawValue.trim();
    if (!val) return;
    setForm((prev) => {
      if (prev[field].includes(val)) return prev;
      const nextList = [...prev[field], val];
      return {
        ...prev,
        [field]: nextList,
        fieldSources: {
          ...prev.fieldSources,
          [field]: 'user',
        },
      };
    });
    clear();
  };

  const removeListItem = (
    field: 'hotpotTypes' | 'broths' | 'mainProducts' | 'signatureIngredients' | 'features',
    index: number,
  ) => {
    setForm((prev) => {
      const nextList = prev[field].filter((_, i) => i !== index);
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

  const handleAddMenuItem = () => {
    const name = newMenuName.trim();
    if (!name) return;
    const price = Math.max(0, Number(newMenuPrice) || 0);
    const item: MenuItem = {
      id: `menu-${Date.now()}`,
      name,
      category: newMenuCat,
      price,
      highlight: newMenuHighlight.trim(),
      isSignature: newMenuSig,
      isSample: false,
    };
    setForm((prev) => ({ ...prev, menuItems: [item, ...prev.menuItems] }));
    setNewMenuName('');
    setNewMenuPrice('');
    setNewMenuHighlight('');
    setNewMenuSig(false);
  };

  const startEditMenu = (item: MenuItem) => {
    setEditingMenuId(item.id);
    setEditMenuDraft({ ...item });
  };

  const saveEditMenu = () => {
    if (!editMenuDraft || !editMenuDraft.name.trim()) return;
    setForm((prev) => ({
      ...prev,
      menuItems: prev.menuItems.map((m) =>
        m.id === editMenuDraft.id ? { ...editMenuDraft, isSample: false } : m,
      ),
    }));
    setEditingMenuId(null);
    setEditMenuDraft(null);
  };

  const removeMenuItem = (id: string) => {
    setForm((prev) => ({
      ...prev,
      menuItems: prev.menuItems.filter((m) => m.id !== id),
    }));
  };

  const safeMapsUrl = (() => {
    const raw = form.googleMapsUrl.trim();
    if (!raw) return null;
    try {
      const parsed = new URL(raw);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:'
        ? parsed.toString()
        : null;
    } catch {
      return null;
    }
  })();

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* Page Intro + Import & Save CTA */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0F2744]">店家資料與菜單管理</h2>
          <p className="mt-1 text-sm text-[#475569]">
            清楚標記每項欄位的來源狀態（Google Maps 已取得 / 使用者自行填寫 / 尚未提供），AI 僅會引用您確認過的資訊。
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenGoogleMapsImport}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-medium text-[#0F2744] transition-colors hover:bg-[#F8FAFC] whitespace-nowrap min-h-[42px]"
          >
            <MapPin className="h-4 w-4 text-[#1F487A]" />
            <span>從 Google Maps 匯入</span>
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0F2744] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#16355C] disabled:opacity-50 whitespace-nowrap min-h-[42px]"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? '儲存中...' : '保存店家資料'}</span>
          </button>
        </div>
      </div>

      {/* Section 1: 基本資料 */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-6">
        <h3 className="text-base font-semibold text-[#0F2744]">基本資料</h3>
        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor="store-name" className="text-sm font-medium text-[#334155]">
                店家名稱 *
              </label>
              <ProvenanceLabel source={form.fieldSources?.name} />
            </div>
            <input
              id="store-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => setTextField('name', e.target.value)}
              placeholder="例如：川暖手作鍋物"
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F2744] focus:border-[#1F487A] focus:outline-none focus:ring-2 focus:ring-[#1F487A]/15"
            />
          </div>

          <div>
            <label htmlFor="branch-name" className="block text-sm font-medium text-[#334155]">
              分店名稱
            </label>
            <input
              id="branch-name"
              type="text"
              value={form.branchName}
              onChange={(e) => setTextField('branchName', e.target.value)}
              placeholder="例如：大安復興店"
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F2744] focus:border-[#1F487A] focus:outline-none focus:ring-2 focus:ring-[#1F487A]/15"
            />
          </div>

          <div className="sm:col-span-2">
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor="store-address" className="text-sm font-medium text-[#334155]">
                店家地址
              </label>
              <ProvenanceLabel source={form.fieldSources?.address} />
            </div>
            <input
              id="store-address"
              type="text"
              value={form.address}
              onChange={(e) => setTextField('address', e.target.value)}
              placeholder="尚未提供"
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F2744] focus:border-[#1F487A] focus:outline-none focus:ring-2 focus:ring-[#1F487A]/15"
            />
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor="store-phone" className="text-sm font-medium text-[#334155]">
                店家電話
              </label>
              <ProvenanceLabel source={form.fieldSources?.phone} />
            </div>
            <input
              id="store-phone"
              type="text"
              value={form.phone}
              onChange={(e) => setTextField('phone', e.target.value)}
              placeholder="尚未提供"
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F2744] tabular-nums focus:border-[#1F487A] focus:outline-none focus:ring-2 focus:ring-[#1F487A]/15"
            />
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor="store-website" className="text-sm font-medium text-[#334155]">
                官方網站
              </label>
              <ProvenanceLabel source={form.fieldSources?.website} />
            </div>
            <input
              id="store-website"
              type="text"
              value={form.website}
              onChange={(e) => setTextField('website', e.target.value)}
              placeholder="尚未提供"
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F2744] focus:border-[#1F487A] focus:outline-none focus:ring-2 focus:ring-[#1F487A]/15"
            />
          </div>

          <div className="sm:col-span-2">
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor="store-gmaps-url" className="text-sm font-medium text-[#334155]">
                Google Maps 網址
              </label>
              <div className="flex items-center gap-3">
                {safeMapsUrl ? (
                  <a
                    href={safeMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1F487A] hover:underline"
                  >
                    <span>開啟地圖</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ) : null}
                <ProvenanceLabel source={form.fieldSources?.googleMapsUrl} />
              </div>
            </div>
            <input
              id="store-gmaps-url"
              type="text"
              value={form.googleMapsUrl}
              onChange={(e) => setTextField('googleMapsUrl', e.target.value)}
              placeholder="尚未提供"
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F2744] focus:border-[#1F487A] focus:outline-none focus:ring-2 focus:ring-[#1F487A]/15"
            />
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor="store-place-id" className="text-sm font-medium text-[#334155]">
                Google Place ID
              </label>
              <ProvenanceLabel source={form.fieldSources?.googlePlaceId} />
            </div>
            <input
              id="store-place-id"
              type="text"
              value={form.googlePlaceId}
              onChange={(e) => setTextField('googlePlaceId', e.target.value)}
              placeholder="尚未提供"
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 font-mono text-xs text-[#0F2744] focus:border-[#1F487A] focus:outline-none focus:ring-2 focus:ring-[#1F487A]/15"
            />
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-medium text-[#334155]">經緯度</span>
              <ProvenanceLabel source={form.fieldSources?.coordinates} />
            </div>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              <input
                type="number"
                step="any"
                aria-label="緯度"
                value={form.latitude ?? ''}
                onChange={(e) => setNumberMetaField('latitude', e.target.value)}
                placeholder="緯度"
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2.5 font-mono text-xs tabular-nums focus:border-[#1F487A] focus:outline-none"
              />
              <input
                type="number"
                step="any"
                aria-label="經度"
                value={form.longitude ?? ''}
                onChange={(e) => setNumberMetaField('longitude', e.target.value)}
                placeholder="經度"
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2.5 font-mono text-xs tabular-nums focus:border-[#1F487A] focus:outline-none"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: 營運資訊 & Google Maps 公開資訊 */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-6">
        <h3 className="text-base font-semibold text-[#0F2744]">營運資訊與 Google Maps 公開資訊</h3>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor="store-hours" className="text-sm font-medium text-[#334155]">
                營業時間
              </label>
              <ProvenanceLabel source={form.fieldSources?.businessHours} />
            </div>
            <input
              id="store-hours"
              type="text"
              value={form.businessHours}
              onChange={(e) => setTextField('businessHours', e.target.value)}
              placeholder="尚未提供（如 11:30–22:00）"
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F2744] focus:border-[#1F487A] focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor="store-closed" className="text-sm font-medium text-[#334155]">
                公休日
              </label>
              <ProvenanceLabel source={form.fieldSources?.closedDays} />
            </div>
            <input
              id="store-closed"
              type="text"
              value={form.closedDays}
              onChange={(e) => setTextField('closedDays', e.target.value)}
              placeholder="例如：每週一公休，或無公休"
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F2744] focus:border-[#1F487A] focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-medium text-[#334155]">每週營業日</span>
              <ProvenanceLabel source={form.fieldSources?.openingDays} />
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {WEEKDAYS.map((day) => {
                const checked = form.openingDays.includes(day);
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
              <label htmlFor="store-price-range" className="text-sm font-medium text-[#334155]">
                價格區間
              </label>
              <ProvenanceLabel source={form.fieldSources?.priceRange} />
            </div>
            <input
              id="store-price-range"
              type="text"
              value={form.priceRange}
              onChange={(e) => setTextField('priceRange', e.target.value)}
              placeholder="例如：NT$ 480–780 / 人"
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm focus:border-[#1F487A] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="avg-spend" className="block text-sm font-medium text-[#334155]">
                平均客單價（NT$）
              </label>
              <input
                id="avg-spend"
                type="number"
                min={0}
                value={form.averageSpend || ''}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, averageSpend: Number(e.target.value) || 0 }))
                }
                placeholder="例如：650"
                className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2.5 text-sm tabular-nums focus:border-[#1F487A] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="seat-count" className="block text-sm font-medium text-[#334155]">
                店內座位數
              </label>
              <input
                id="seat-count"
                type="number"
                min={0}
                value={form.seatCount || ''}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, seatCount: Number(e.target.value) || 0 }))
                }
                placeholder="例如：48"
                className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2.5 text-sm tabular-nums focus:border-[#1F487A] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor="gmaps-rating" className="text-sm font-medium text-[#334155]">
                Google 公開評分（0–5）
              </label>
              <ProvenanceLabel source={form.fieldSources?.googleRating} />
            </div>
            <input
              id="gmaps-rating"
              type="number"
              step="0.1"
              min={0}
              max={5}
              value={form.googleRating ?? ''}
              onChange={(e) => setNumberMetaField('googleRating', e.target.value)}
              placeholder="尚未提供"
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm tabular-nums focus:border-[#1F487A] focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor="gmaps-review-count" className="text-sm font-medium text-[#334155]">
                Google 評論總數
              </label>
              <ProvenanceLabel source={form.fieldSources?.googleReviewCount} />
            </div>
            <input
              id="gmaps-review-count"
              type="number"
              min={0}
              value={form.googleReviewCount ?? ''}
              onChange={(e) => setNumberMetaField('googleReviewCount', e.target.value)}
              placeholder="尚未提供"
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm tabular-nums focus:border-[#1F487A] focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Section 3: 品牌資訊、火鍋種類、湯底、特色 */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-6">
        <h3 className="text-base font-semibold text-[#0F2744]">品牌資訊、火鍋種類與特色</h3>

        <div className="grid grid-cols-1 gap-5">
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor="brand-story" className="text-sm font-medium text-[#334155]">
                品牌故事
              </label>
              <ProvenanceLabel source={form.fieldSources?.brandStory} />
            </div>
            <textarea
              id="brand-story"
              rows={3}
              value={form.brandStory}
              onChange={(e) => setTextField('brandStory', e.target.value)}
              placeholder="分享您的創業初衷、熬湯堅持或食材故事..."
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm leading-relaxed focus:border-[#1F487A] focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor="brand-positioning" className="text-sm font-medium text-[#334155]">
                品牌定位
              </label>
              <ProvenanceLabel source={form.fieldSources?.brandPositioning} />
            </div>
            <input
              id="brand-positioning"
              type="text"
              value={form.brandPositioning}
              onChange={(e) => setTextField('brandPositioning', e.target.value)}
              placeholder="例如：重視湯頭與聚餐舒適度的社區型溫馨鍋物"
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm focus:border-[#1F487A] focus:outline-none"
            />
          </div>
        </div>

        {/* Tag Lists */}
        {(
          [
            {
              field: 'hotpotTypes' as const,
              label: '店家類型（火鍋種類）',
              placeholder: '新增種類，如：石頭火鍋',
              value: newHotpotType,
              setter: setNewHotpotType,
            },
            {
              field: 'broths' as const,
              label: '招牌湯底',
              placeholder: '新增湯底，如：剝皮辣椒雞湯',
              value: newBroth,
              setter: setNewBroth,
            },
            {
              field: 'mainProducts' as const,
              label: '主打商品',
              placeholder: '新增主打商品，如：雙人海陸盛合',
              value: newMainProduct,
              setter: setNewMainProduct,
            },
            {
              field: 'signatureIngredients' as const,
              label: '特色食材',
              placeholder: '新增特色食材，如：產地直送鮮蔬、現切溫體牛',
              value: newIngredient,
              setter: setNewIngredient,
            },
          ]
        ).map(({ field, label, placeholder, value, setter }) => (
          <div key={field} className="border-t border-[#E2E8F0] pt-5">
            <div className="flex items-baseline justify-between gap-2">
              <label className="text-sm font-medium text-[#334155]">{label}</label>
              <ProvenanceLabel source={form.fieldSources?.[field]} />
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {form[field].map((item, idx) => (
                <span
                  key={`${item}-${idx}`}
                  className="inline-flex items-center gap-2 rounded-md border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-1.5 text-sm text-[#0F2744]"
                >
                  <span>{item}</span>
                  <button
                    type="button"
                    onClick={() => removeListItem(field, idx)}
                    aria-label={`刪除 ${item}`}
                    className="text-[#64748B] hover:text-[#DC2626]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              ))}
            </div>
            <div className="mt-3 flex max-w-md gap-2">
              <input
                type="text"
                value={value}
                onChange={(e) => setter(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addListItem(field, value, () => setter(''));
                  }
                }}
                placeholder={placeholder}
                className="flex-1 rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#1F487A] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => addListItem(field, value, () => setter(''))}
                className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm font-medium text-[#0F2744] hover:bg-[#F8FAFC] whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                新增
              </button>
            </div>
          </div>
        ))}

        {/* Features */}
        <div className="border-t border-[#E2E8F0] pt-5">
          <div className="flex items-baseline justify-between gap-2">
            <label className="text-sm font-medium text-[#334155]">店家特色與差異化優勢</label>
            <ProvenanceLabel source={form.fieldSources?.features} />
          </div>
          {form.features.length > 0 ? (
            <ul className="mt-3 divide-y divide-[#E2E8F0] border-y border-[#E2E8F0]">
              {form.features.map((feat, idx) => (
                <li
                  key={idx}
                  className="flex items-center justify-between gap-4 py-2.5 text-sm text-[#334155]"
                >
                  <span>{feat}</span>
                  <button
                    type="button"
                    onClick={() => removeListItem('features', idx)}
                    aria-label="刪除此特色"
                    className="rounded p-1 text-[#64748B] hover:bg-[#FEE2E2] hover:text-[#DC2626]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          <div className="mt-3 flex gap-2">
            <input
              type="text"
              value={newFeature}
              onChange={(e) => setNewFeature(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addListItem('features', newFeature, () => setNewFeature(''));
                }
              }}
              placeholder="例如：桌邊專人爆香服務、菜盤可免費更換肉盤"
              className="flex-1 rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#1F487A] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => addListItem('features', newFeature, () => setNewFeature(''))}
              className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm font-medium text-[#0F2744] hover:bg-[#F8FAFC] whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              新增特色
            </button>
          </div>
        </div>
      </section>

      {/* Section 4: Menu Management */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-base font-semibold text-[#0F2744]">菜單與價格管理</h3>
          <span className="text-xs text-[#64748B] tabular-nums">共 {form.menuItems.length} 個品項</span>
        </div>

        {/* Add menu item inline row */}
        <div className="mt-4 grid grid-cols-1 gap-3 border-b border-[#E2E8F0] pb-5 sm:grid-cols-12">
          <input
            type="text"
            value={newMenuName}
            onChange={(e) => setNewMenuName(e.target.value)}
            placeholder="品項名稱（例如：美國安格斯霜降牛）"
            className="rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm sm:col-span-3 focus:border-[#1F487A] focus:outline-none"
          />
          <select
            value={newMenuCat}
            onChange={(e) => setNewMenuCat(e.target.value as MenuItem['category'])}
            className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm sm:col-span-2 focus:border-[#1F487A] focus:outline-none"
          >
            {MENU_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={0}
            value={newMenuPrice}
            onChange={(e) => setNewMenuPrice(e.target.value)}
            placeholder="價格 (NT$)"
            className="rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm tabular-nums sm:col-span-2 focus:border-[#1F487A] focus:outline-none"
          />
          <input
            type="text"
            value={newMenuHighlight}
            onChange={(e) => setNewMenuHighlight(e.target.value)}
            placeholder="特色說明（選填）"
            className="rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm sm:col-span-3 focus:border-[#1F487A] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleAddMenuItem}
            className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#1F487A] px-3 py-2 text-sm font-medium text-white hover:bg-[#0F2744] sm:col-span-2 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            加入菜單
          </button>
          <label className="flex items-center gap-2 text-xs text-[#475569] sm:col-span-12">
            <input
              type="checkbox"
              checked={newMenuSig}
              onChange={(e) => setNewMenuSig(e.target.checked)}
              className="rounded border-[#CBD5E1] text-[#0F2744]"
            />
            標記為「招牌推薦」
          </label>
        </div>

        {/* Menu table */}
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs text-[#64748B]">
                <th className="py-3 pr-4 font-medium">品項名稱</th>
                <th className="py-3 pr-4 font-medium">分類</th>
                <th className="py-3 pr-4 font-medium">特色說明</th>
                <th className="py-3 pr-4 text-right font-medium">價格</th>
                <th className="py-3 text-right font-medium">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {form.menuItems.map((item) => {
                const isEditing = editingMenuId === item.id && editMenuDraft;
                if (isEditing && editMenuDraft) {
                  return (
                    <tr key={item.id} className="bg-[#F8FAFC]">
                      <td className="py-2.5 pr-3">
                        <input
                          type="text"
                          value={editMenuDraft.name}
                          onChange={(e) =>
                            setEditMenuDraft({ ...editMenuDraft, name: e.target.value })
                          }
                          className="w-full rounded border border-[#CBD5E1] bg-white px-2 py-1 text-sm"
                        />
                      </td>
                      <td className="py-2.5 pr-3">
                        <select
                          value={editMenuDraft.category}
                          onChange={(e) =>
                            setEditMenuDraft({
                              ...editMenuDraft,
                              category: e.target.value as MenuItem['category'],
                            })
                          }
                          className="rounded border border-[#CBD5E1] bg-white px-2 py-1 text-sm"
                        >
                          {MENU_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2.5 pr-3">
                        <input
                          type="text"
                          value={editMenuDraft.highlight}
                          onChange={(e) =>
                            setEditMenuDraft({ ...editMenuDraft, highlight: e.target.value })
                          }
                          className="w-full rounded border border-[#CBD5E1] bg-white px-2 py-1 text-sm"
                        />
                      </td>
                      <td className="py-2.5 pr-3 text-right">
                        <input
                          type="number"
                          min={0}
                          value={editMenuDraft.price}
                          onChange={(e) =>
                            setEditMenuDraft({
                              ...editMenuDraft,
                              price: Number(e.target.value) || 0,
                            })
                          }
                          className="w-24 rounded border border-[#CBD5E1] bg-white px-2 py-1 text-right text-sm tabular-nums"
                        />
                      </td>
                      <td className="py-2.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={saveEditMenu}
                          aria-label="確認修改"
                          className="mr-1 rounded p-1.5 text-[#16A34A] hover:bg-[#DCFCE7]"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingMenuId(null);
                            setEditMenuDraft(null);
                          }}
                          aria-label="取消修改"
                          className="rounded p-1.5 text-[#64748B] hover:bg-[#E2E8F0]"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                }

                return (
                  <tr key={item.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 pr-4 font-medium text-[#0F2744]">
                      <span>{item.name}</span>
                      {item.isSignature ? (
                        <span className="ml-2 text-xs font-normal text-[#1F487A]">· 招牌</span>
                      ) : null}
                      {item.isSample ? (
                        <span className="ml-2 text-xs font-normal text-[#64748B]">· 範例</span>
                      ) : null}
                    </td>
                    <td className="py-3 pr-4 text-[#475569]">{item.category}</td>
                    <td className="py-3 pr-4 text-[#475569]">{item.highlight || '—'}</td>
                    <td className="py-3 pr-4 text-right font-mono text-[#0F2744] tabular-nums">
                      NT$ {item.price.toLocaleString()}
                    </td>
                    <td className="py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => startEditMenu(item)}
                        aria-label={`編輯 ${item.name}`}
                        className="mr-1 rounded p-1.5 text-[#475569] hover:bg-[#E2E8F0] hover:text-[#0F2744]"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeMenuItem(item.id)}
                        aria-label={`刪除 ${item.name}`}
                        className="rounded p-1.5 text-[#64748B] hover:bg-[#FEE2E2] hover:text-[#DC2626]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {form.menuItems.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-sm text-[#64748B]">
                    尚未新增任何菜單品項，請在上方欄位加入您的主打湯底或肉品。
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 5: Target Audience & Current Goal */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-5">
        <h3 className="text-base font-semibold text-[#0F2744]">目標客群與目前行銷目標</h3>

        <div>
          <div className="flex items-baseline justify-between gap-2">
            <label htmlFor="target-audience" className="text-sm font-medium text-[#334155]">
              主要目標客群描述
            </label>
            <ProvenanceLabel source={form.fieldSources?.targetAudience} />
          </div>
          <textarea
            id="target-audience"
            rows={3}
            value={form.targetAudience}
            onChange={(e) => setTextField('targetAudience', e.target.value)}
            placeholder="描述年齡層、職業、用餐情境，例如：附近上班族、帶小孩家庭、週末情侶約會..."
            className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm leading-relaxed text-[#0F2744] focus:border-[#1F487A] focus:outline-none focus:ring-2 focus:ring-[#1F487A]/15"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-[#334155]">目前最優先的行銷目標</label>
          <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {MARKETING_GOALS.map((goal) => {
              const selected = form.currentGoalId === goal.id;
              return (
                <button
                  key={goal.id}
                  type="button"
                  onClick={() => setForm({ ...form, currentGoalId: goal.id as MarketingGoalId })}
                  className={`rounded-lg border p-3.5 text-left transition-colors ${
                    selected
                      ? 'border-[#0F2744] bg-[#F2F5FA]'
                      : 'border-[#E2E8F0] bg-white hover:bg-[#F8FAFC]'
                  }`}
                >
                  <p className="text-sm font-semibold text-[#0F2744]">{goal.label}</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#64748B]">{goal.description}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label htmlFor="goal-note" className="block text-sm font-medium text-[#334155]">
            補充說明（選填）
          </label>
          <input
            id="goal-note"
            type="text"
            value={form.customGoalNote}
            onChange={(e) => setTextField('customGoalNote', e.target.value)}
            placeholder="例如：希望平日 18:00 前多接 10 組雙人預約"
            className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0F2744] focus:border-[#1F487A] focus:outline-none focus:ring-2 focus:ring-[#1F487A]/15"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-4">
          <button
            type="button"
            onClick={onRequestDeleteBusiness}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#DC2626]/30 bg-white px-4 py-2 text-xs font-medium text-[#B91C1C] transition-colors hover:bg-[#FEF2F2]"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>刪除此店家工作區</span>
          </button>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0F2744] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#16355C] disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? '儲存中...' : '保存全部變更'}</span>
          </button>
        </div>
      </section>
    </form>
  );
}
