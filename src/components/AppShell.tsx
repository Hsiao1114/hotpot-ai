import { useState, type ReactNode } from 'react';
import {
  LayoutDashboard,
  Store,
  MessageSquareText,
  Compass,
  Lightbulb,
  PenSquare,
  Menu,
  X,
  Plus,
} from 'lucide-react';
import type { BusinessSummaryItem, NavSection } from '../types';

const OWNER_AVATAR_URL = '/src/assets/images/owner_avatar_1797785584262.jpg';

export const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  subtitle: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: '營運總覽', subtitle: '掌握店家重點與今日建議', icon: LayoutDashboard },
  { id: 'store', label: '店家資料', subtitle: '管理基本資訊、湯底菜單與目標', icon: Store },
  { id: 'reviews', label: '顧客評論分析', subtitle: '匯入 CSV 或手動輸入並查看六大面向', icon: MessageSquareText },
  { id: 'market', label: '市場情報', subtitle: '手動建立周邊競品與觀察重點', icon: Compass },
  { id: 'advisor', label: 'AI 行銷顧問', subtitle: '依行銷目標產出策略、步驟與指標', icon: Lightbulb },
  { id: 'studio', label: '行銷內容工作室', subtitle: '編輯、複製並產出三大社群文案', icon: PenSquare },
];

interface AppShellProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  businesses: BusinessSummaryItem[];
  currentBusinessId: string;
  isDemoStore: boolean;
  onSwitchBusiness: (businessId: string) => void;
  onAddBusiness: () => void;
  children: ReactNode;
}

export function AppShell({
  activeSection,
  onSelectSection,
  businesses,
  currentBusinessId,
  isDemoStore,
  onSwitchBusiness,
  onAddBusiness,
  children,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  const currentMeta = NAV_ITEMS.find((item) => item.id === activeSection) ?? NAV_ITEMS[0];
  const currentSummary = businesses.find((b) => b.businessId === currentBusinessId);

  const handleNavClick = (id: NavSection) => {
    onSelectSection(id);
    setMobileOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col bg-[#0F2744] text-white">
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-6 shrink-0">
        <button
          type="button"
          onClick={() => handleNavClick('overview')}
          className="text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <span
            className="block text-lg font-bold tracking-tight text-white whitespace-nowrap"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            HotPot AI
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="關閉選單"
          className="rounded-md p-1.5 text-slate-300 hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Store switcher & Add/Import CTA */}
      <div className="border-b border-white/10 px-4 py-4 space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <label htmlFor="sidebar-store-switcher" className="text-[11px] font-medium text-slate-300">
            目前管理店家（共 {businesses.length} 家）
          </label>
        </div>

        <select
          id="sidebar-store-switcher"
          value={currentBusinessId}
          onChange={(e) => {
            onSwitchBusiness(e.target.value);
            setMobileOpen(false);
          }}
          aria-label="切換管理店家"
          className="w-full rounded-lg border border-white/20 bg-[#16355C] px-3 py-2 text-sm font-medium text-white focus:border-white/50 focus:outline-none min-h-[40px]"
        >
          {businesses.map((biz) => (
            <option key={biz.businessId} value={biz.businessId} className="bg-[#0F2744] text-white">
              {biz.name}
              {biz.branchName ? `（${biz.branchName}）` : ''}
              {biz.isDemo ? ' · 範例' : ''}
            </option>
          ))}
        </select>

        {currentSummary?.address ? (
          <p className="truncate px-1 text-[11px] text-slate-300">{currentSummary.address}</p>
        ) : null}

        <button
          type="button"
          onClick={() => {
            onAddBusiness();
            setMobileOpen(false);
          }}
          className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-white/15 min-h-[38px] whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5 shrink-0" />
          <span>新增 / 匯入店家</span>
        </button>
      </div>

      {/* Primary navigation */}
      <nav aria-label="主導覽列" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = item.id === activeSection;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-sm font-medium transition-colors whitespace-nowrap shrink-0 min-h-[42px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                isActive
                  ? 'bg-[#1F487A] text-white'
                  : 'text-slate-200 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Sidebar footer: owner profile */}
      <div className="border-t border-white/10 px-4 py-4">
        <div className="flex items-center gap-3 px-1">
          {!avatarError ? (
            <img
              src={OWNER_AVATAR_URL}
              alt="店長頭像"
              referrerPolicy="no-referrer"
              onError={() => setAvatarError(true)}
              className="h-9 w-9 rounded-full object-cover object-top border border-white/20 shrink-0"
            />
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1F487A] text-xs font-semibold text-white">
              店
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-white">多店家管理工作區</p>
            <p className="truncate text-[11px] text-slate-300">各店家資料完全獨立</p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F6F9] text-[#0F2744] lg:flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:block lg:w-64 lg:shrink-0 z-30">
        {renderSidebarContent()}
      </aside>

      {/* Mobile drawer overlay */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <button
            type="button"
            aria-label="關閉選單背景"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-[#09182B]/60"
          />
          <aside className="relative z-50 w-72 max-w-[82vw] h-full shadow-xl">
            {renderSidebarContent()}
          </aside>
        </div>
      ) : null}

      {/* Main workspace area */}
      <div className="flex min-h-screen flex-1 flex-col lg:pl-64 min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex h-14 lg:h-16 items-center justify-between gap-4 border-b border-[#E2E8F0] bg-white px-4 sm:px-6 lg:px-8 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="開啟導覽選單"
              className="rounded-lg p-2 text-[#0F2744] hover:bg-[#F1F5F9] lg:hidden shrink-0 min-h-[40px] min-w-[40px] flex items-center justify-center"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <span className="hidden sm:inline text-sm text-[#64748B] truncate max-w-[180px]">
                {currentSummary?.name || 'HotPot AI'}
              </span>
              <span className="hidden sm:inline text-[#CBD5E1]" aria-hidden="true">
                /
              </span>
              <h1 className="truncate text-base font-semibold text-[#0F2744] whitespace-nowrap">
                {currentMeta.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {activeSection !== 'studio' ? (
              <button
                type="button"
                onClick={() => handleNavClick('studio')}
                className="rounded-lg bg-[#0F2744] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#16355C] whitespace-nowrap shrink-0 min-h-[38px]"
              >
                撰寫社群文案
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleNavClick('advisor')}
                className="rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-medium text-[#0F2744] transition-colors hover:bg-[#F8FAFC] whitespace-nowrap shrink-0 min-h-[38px]"
              >
                查看行銷顧問
              </button>
            )}
          </div>
        </header>

        {/* Page container */}
        <main className="mx-auto w-full max-w-[1220px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {/* Calm inline demo-store disclosure ONLY when viewing demo store */}
          {isDemoStore ? (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-3 text-xs text-[#475569]">
              <p className="leading-relaxed">
                <strong className="font-semibold text-[#0F2744]">範例店家說明</strong>
                <span className="mx-2 text-[#CBD5E1]" aria-hidden="true">·</span>
                <span>您目前正在檢視預先載入的「範例資料」火鍋店，方便體驗操作流程；您可以隨時點擊左側「新增 / 匯入店家」建立自己的專屬工作區。</span>
              </p>
              <button
                type="button"
                onClick={onAddBusiness}
                className="font-medium text-[#1F487A] hover:text-[#0F2744] underline underline-offset-4 whitespace-nowrap shrink-0"
              >
                匯入我的店家
              </button>
            </div>
          ) : null}

          {children}
        </main>
      </div>
    </div>
  );
}
