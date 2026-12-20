import { useState } from 'react';
import {
  MapPin,
  ArrowRight,
  AlertCircle,
  Loader2,
  PenLine,
  ArrowLeft,
  CheckCircle2,
  Info,
} from 'lucide-react';
import type { GoogleMapsImportResult } from '../types';
import { createEmptyStoreDraft } from '../types';
import { api } from '../utils/api';

interface BusinessOnboardingProps {
  placesApiConfigured: boolean;
  canCancel: boolean;
  onCancel?: () => void;
  onImportResolved: (result: GoogleMapsImportResult) => void;
  onStartManual: (result: GoogleMapsImportResult) => void;
  onLoadDemo: () => Promise<void>;
}

const IMPORT_PROGRESS_STEPS = [
  '驗證網址或 Place ID 格式',
  '解析 Google Maps 分享連結與地點資訊',
  '轉換為 HotPot AI 標準店家資料格式',
];

export function BusinessOnboarding({
  placesApiConfigured,
  canCancel,
  onCancel,
  onImportResolved,
  onStartManual,
  onLoadDemo,
}: BusinessOnboardingProps) {
  const [urlInput, setUrlInput] = useState('');
  const [importing, setImporting] = useState(false);
  const [activeStepIdx, setActiveStepIdx] = useState<number>(-1);
  const [errorMsg, setErrorMsg] = useState('');
  const [loadingDemo, setLoadingDemo] = useState(false);

  const handleStartImport = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) {
      setErrorMsg('請先貼上 Google Maps 店家網址、分享連結，或輸入 Place ID。');
      return;
    }

    setErrorMsg('');
    setImporting(true);
    setActiveStepIdx(0);

    const stepTimer1 = window.setTimeout(() => setActiveStepIdx(1), 280);
    const stepTimer2 = window.setTimeout(() => setActiveStepIdx(2), 680);

    try {
      const result = await api.resolveGoogleMapsUrl(trimmed);
      setActiveStepIdx(3);
      onImportResolved(result);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : '無法解析此連結，請確認網址是否正確，或改用「手動建立店家資料」。',
      );
      setActiveStepIdx(-1);
    } finally {
      window.clearTimeout(stepTimer1);
      window.clearTimeout(stepTimer2);
      setImporting(false);
    }
  };

  const handleManualCreate = () => {
    const manualDraft = createEmptyStoreDraft();
    onStartManual({
      inputRaw: '',
      resolvedUrl: '',
      inputType: 'maps_url',
      apiUsed: false,
      apiNote:
        '您已選擇手動建立店家資料，可自行填寫基本資訊、營運資訊與品牌故事。未填寫的欄位會標記為「尚未提供」，AI 不會自行編造。',
      steps: [
        {
          label: '略過自動匯入',
          status: 'skipped',
          detail: '改由您手動輸入店家資料，後續仍可在「店家資料」頁面隨時從 Google Maps 補匯入。',
        },
      ],
      draft: manualDraft,
      missingFields: Object.keys(manualDraft.fieldSources),
    });
  };

  const handleDemoClick = async () => {
    setLoadingDemo(true);
    setErrorMsg('');
    try {
      await onLoadDemo();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '載入範例店家失敗，請稍後再試。');
    } finally {
      setLoadingDemo(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6F9] flex flex-col justify-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-2xl">
        {/* Brand header & optional back action */}
        <div className="mb-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span
              className="text-xl font-bold tracking-tight text-[#0F2744]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              HotPot AI
            </span>
            <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
            <span className="text-xs text-[#64748B]">火鍋店 AI 行銷助理</span>
          </div>
          {canCancel && onCancel ? (
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#475569] hover:text-[#0F2744] min-h-[40px]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>返回目前店家</span>
            </button>
          ) : null}
        </div>

        {/* Main Card */}
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 sm:p-10">
          <div className="flex items-start gap-3">
            <MapPin className="mt-1 h-5 w-5 shrink-0 text-[#1F487A]" aria-hidden="true" />
            <div>
              <h1
                className="text-2xl sm:text-[26px] font-bold tracking-tight text-[#0F2744]"
                style={{ textWrap: 'balance' }}
              >
                建立你的專屬店家資料
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                只需要貼上 Google Maps 店家連結，即可快速匯入店家基本資訊，讓 AI 為你的火鍋店提供專屬行銷建議。
              </p>
            </div>
          </div>

          <form onSubmit={handleStartImport} className="mt-8 space-y-4">
            <div>
              <label
                htmlFor="gmaps-url-input"
                className="block text-sm font-medium text-[#0F2744]"
              >
                Google Maps 店家網址 / 分享連結 / Place ID
              </label>
              <input
                id="gmaps-url-input"
                type="text"
                value={urlInput}
                onChange={(e) => {
                  setUrlInput(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                disabled={importing}
                placeholder="例如：https://maps.app.goo.gl/...、https://www.google.com/maps/place/... 或 ChIJ..."
                className="mt-2 w-full rounded-lg border border-[#CBD5E1] bg-white px-4 py-3 text-sm text-[#0F2744] placeholder:text-[#94A3B8] focus:border-[#1F487A] focus:outline-none focus:ring-2 focus:ring-[#1F487A]/15 disabled:bg-[#F8FAFC]"
              />
              <p className="mt-2 text-xs text-[#64748B]">
                支援 Google Maps 分享短網址、完整店家頁面網址，以及 Google Maps Place ID（ChIJ 開頭）。
              </p>
            </div>

            {errorMsg ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-[#DC2626]/25 bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <div className="space-y-1">
                  <p className="leading-relaxed">{errorMsg}</p>
                  <button
                    type="button"
                    onClick={handleManualCreate}
                    className="text-xs font-medium text-[#991B1B] underline underline-offset-4 hover:text-[#7F1D1D]"
                  >
                    改用手動建立店家資料
                  </button>
                </div>
              </div>
            ) : null}

            {/* Import Progress Steps */}
            {importing ? (
              <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-2.5">
                <p className="text-xs font-semibold text-[#0F2744]">正在匯入店家資訊...</p>
                <ul className="space-y-2">
                  {IMPORT_PROGRESS_STEPS.map((label, idx) => {
                    const isDone = activeStepIdx > idx;
                    const isCurrent = activeStepIdx === idx;
                    return (
                      <li key={label} className="flex items-center gap-2.5 text-xs">
                        {isDone ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" />
                        ) : isCurrent ? (
                          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#1F487A]" />
                        ) : (
                          <span className="h-4 w-4 shrink-0 rounded-full border border-[#CBD5E1]" />
                        )}
                        <span
                          className={
                            isDone
                              ? 'text-[#166534]'
                              : isCurrent
                                ? 'font-medium text-[#0F2744]'
                                : 'text-[#64748B]'
                          }
                        >
                          {label}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}

            <div className="flex flex-col gap-3 pt-2 sm:flex-row">
              <button
                type="submit"
                disabled={importing}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#0F2744] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#16355C] disabled:opacity-60 min-h-[44px]"
              >
                {importing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>解析匯入中...</span>
                  </>
                ) : (
                  <>
                    <span>開始匯入</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleManualCreate}
                disabled={importing}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-5 py-3 text-sm font-medium text-[#0F2744] transition-colors hover:bg-[#F8FAFC] disabled:opacity-50 min-h-[44px] whitespace-nowrap"
              >
                <PenLine className="h-4 w-4" />
                <span>手動建立店家資料</span>
              </button>
            </div>
          </form>

          {/* Transparent free-mode disclosure */}
          <div className="mt-7 flex items-start gap-2.5 border-t border-[#E2E8F0] pt-5 text-xs leading-relaxed text-[#64748B]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#64748B]" />
            <p>
              {placesApiConfigured
                ? '系統已偵測到官方 Google Places API 設定，將優先以合法 API 讀取公開欄位；若部分資訊未提供，將標記為「尚未提供」，由您在下一步自行補充。'
                : '目前為免費模式：系統不使用爬蟲或非官方頁面解析，僅合法解析 Google Maps 網址與分享連結中可辨識的店名、Place ID 與座標。電話、營業時間與品牌特色等未取得資訊將標記為「尚未提供」，請於下一步「店家資料確認」畫面補充即可。'}
            </p>
          </div>
        </div>

        {/* Opt-in demo store link */}
        <div className="mt-5 text-center">
          <button
            type="button"
            onClick={() => void handleDemoClick()}
            disabled={loadingDemo || importing}
            className="text-xs text-[#64748B] underline underline-offset-4 transition-colors hover:text-[#0F2744] disabled:opacity-50 min-h-[36px]"
          >
            {loadingDemo ? '正在載入範例火鍋店...' : '想先體驗操作流程？載入範例火鍋店（川暖手作鍋物）'}
          </button>
        </div>
      </div>
    </div>
  );
}
