import { useEffect, useState } from 'react';
import { Plus, Trash2, Save, Edit3, Check, X } from 'lucide-react';
import type { MarketingGoalId, MenuItem, StoreProfile } from '../types';
import { MARKETING_GOALS } from '../types';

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
}

export function StoreProfilePage({ store, onSave }: StoreProfilePageProps) {
  const [form, setForm] = useState<StoreProfile>(store);
  const [saving, setSaving] = useState(false);

  const [newHotpotType, setNewHotpotType] = useState('');
  const [newBroth, setNewBroth] = useState('');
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
  }, [store]);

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
    field: 'hotpotTypes' | 'broths' | 'features',
    rawValue: string,
    clear: () => void,
  ) => {
    const val = rawValue.trim();
    if (!val) return;
    if (form[field].includes(val)) {
      clear();
      return;
    }
    setForm((prev) => ({ ...prev, [field]: [...prev[field], val] }));
    clear();
  };

  const removeListItem = (field: 'hotpotTypes' | 'broths' | 'features', index: number) => {
    setForm((prev) => ({
      ...prev,
      [field]: prev[field].filter((_, i) => i !== index),
    }));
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

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* Page Intro + Save CTA */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0F2744]">店家資料與菜單管理</h2>
          <p className="mt-1 text-sm text-[#475569]">
            完善店家資訊能讓行銷建議與社群貼文更貼近您的品牌特色。
            {store.isSample ? '（目前顯示為範例資料，修改後按保存即可成為您的店家資料）' : ''}
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0F2744] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#16355C] disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <Save className="h-4 w-4" />
          <span>{saving ? '儲存中...' : '保存店家資料'}</span>
        </button>
      </div>

      {/* Section 1: Basic Info */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-6">
        <h3 className="text-base font-semibold text-[#0F2744]">基本資訊</h3>
        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="store-name" className="block text-sm font-medium text-[#334155]">
              店家名稱 *
            </label>
            <input
              id="store-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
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
              onChange={(e) => setForm({ ...form, branchName: e.target.value })}
              placeholder="例如：大安復興店"
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F2744] focus:border-[#1F487A] focus:outline-none focus:ring-2 focus:ring-[#1F487A]/15"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="store-address" className="block text-sm font-medium text-[#334155]">
              店家地址
            </label>
            <input
              id="store-address"
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="例如：台北市大安區復興南路二段 168 號 1 樓"
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F2744] focus:border-[#1F487A] focus:outline-none focus:ring-2 focus:ring-[#1F487A]/15"
            />
          </div>

          <div>
            <label htmlFor="store-hours" className="block text-sm font-medium text-[#334155]">
              營業時間
            </label>
            <input
              id="store-hours"
              type="text"
              value={form.businessHours}
              onChange={(e) => setForm({ ...form, businessHours: e.target.value })}
              placeholder="例如：週一至週日 11:30–22:00"
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F2744] focus:border-[#1F487A] focus:outline-none focus:ring-2 focus:ring-[#1F487A]/15"
            />
          </div>

          <div>
            <label htmlFor="store-phone" className="block text-sm font-medium text-[#334155]">
              訂位電話
            </label>
            <input
              id="store-phone"
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="例如：02-2708-3412"
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F2744] tabular-nums focus:border-[#1F487A] focus:outline-none focus:ring-2 focus:ring-[#1F487A]/15"
            />
          </div>

          <div>
            <label htmlFor="avg-spend" className="block text-sm font-medium text-[#334155]">
              平均客單價（新台幣／人）
            </label>
            <input
              id="avg-spend"
              type="number"
              min={0}
              value={form.averageSpend}
              onChange={(e) => setForm({ ...form, averageSpend: Number(e.target.value) || 0 })}
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F2744] tabular-nums focus:border-[#1F487A] focus:outline-none focus:ring-2 focus:ring-[#1F487A]/15"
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
              value={form.seatCount}
              onChange={(e) => setForm({ ...form, seatCount: Number(e.target.value) || 0 })}
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F2744] tabular-nums focus:border-[#1F487A] focus:outline-none focus:ring-2 focus:ring-[#1F487A]/15"
            />
          </div>
        </div>
      </section>

      {/* Section 2: Hotpot Types, Broths, Features */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-6">
        <h3 className="text-base font-semibold text-[#0F2744]">火鍋種類、湯底與店家特色</h3>

        {/* Hotpot Types */}
        <div>
          <label className="block text-sm font-medium text-[#334155]">火鍋種類</label>
          <div className="mt-2 flex flex-wrap gap-2">
            {form.hotpotTypes.map((type, idx) => (
              <span
                key={`${type}-${idx}`}
                className="inline-flex items-center gap-2 rounded-md border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-1.5 text-sm text-[#0F2744]"
              >
                <span>{type}</span>
                <button
                  type="button"
                  onClick={() => removeListItem('hotpotTypes', idx)}
                  aria-label={`刪除 ${type}`}
                  className="text-[#64748B] hover:text-[#DC2626]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            ))}
          </div>
          <div className="mt-3 flex gap-2 max-w-md">
            <input
              type="text"
              value={newHotpotType}
              onChange={(e) => setNewHotpotType(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addListItem('hotpotTypes', newHotpotType, () => setNewHotpotType(''));
                }
              }}
              placeholder="新增火鍋種類，如：石頭火鍋"
              className="flex-1 rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#1F487A] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => addListItem('hotpotTypes', newHotpotType, () => setNewHotpotType(''))}
              className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm font-medium text-[#0F2744] hover:bg-[#F8FAFC] whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              新增
            </button>
          </div>
        </div>

        {/* Broths */}
        <div className="border-t border-[#E2E8F0] pt-6">
          <label className="block text-sm font-medium text-[#334155]">主打湯底</label>
          <div className="mt-2 flex flex-wrap gap-2">
            {form.broths.map((broth, idx) => (
              <span
                key={`${broth}-${idx}`}
                className="inline-flex items-center gap-2 rounded-md border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-1.5 text-sm text-[#0F2744]"
              >
                <span>{broth}</span>
                <button
                  type="button"
                  onClick={() => removeListItem('broths', idx)}
                  aria-label={`刪除 ${broth}`}
                  className="text-[#64748B] hover:text-[#DC2626]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            ))}
          </div>
          <div className="mt-3 flex gap-2 max-w-md">
            <input
              type="text"
              value={newBroth}
              onChange={(e) => setNewBroth(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addListItem('broths', newBroth, () => setNewBroth(''));
                }
              }}
              placeholder="新增湯底，如：剝皮辣椒雞湯"
              className="flex-1 rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#1F487A] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => addListItem('broths', newBroth, () => setNewBroth(''))}
              className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm font-medium text-[#0F2744] hover:bg-[#F8FAFC] whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              新增
            </button>
          </div>
        </div>

        {/* Features */}
        <div className="border-t border-[#E2E8F0] pt-6">
          <label className="block text-sm font-medium text-[#334155]">品牌特色與差異化優勢</label>
          <ul className="mt-3 divide-y divide-[#E2E8F0] border-y border-[#E2E8F0]">
            {form.features.map((feat, idx) => (
              <li key={idx} className="flex items-center justify-between gap-4 py-2.5 text-sm text-[#334155]">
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
              placeholder="例如：桌邊專人桌邊爆香服務、菜盤可免費更換肉盤"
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

      {/* Section 3: Menu Management */}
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

      {/* Section 4: Target Audience & Current Goal */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-5">
        <h3 className="text-base font-semibold text-[#0F2744]">目標客群與目前行銷目標</h3>

        <div>
          <label htmlFor="target-audience" className="block text-sm font-medium text-[#334155]">
            主要目標客群描述
          </label>
          <textarea
            id="target-audience"
            rows={3}
            value={form.targetAudience}
            onChange={(e) => setForm({ ...form, targetAudience: e.target.value })}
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
            onChange={(e) => setForm({ ...form, customGoalNote: e.target.value })}
            placeholder="例如：希望平日 18:00 前多接 10 組雙人預約"
            className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0F2744] focus:border-[#1F487A] focus:outline-none focus:ring-2 focus:ring-[#1F487A]/15"
          />
        </div>

        <div className="flex justify-end border-t border-[#E2E8F0] pt-4">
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
