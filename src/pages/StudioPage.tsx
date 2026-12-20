import { useEffect, useState } from 'react';
import { Copy, Check, Save, RefreshCw, AlertCircle, Edit3, Info, PenLine } from 'lucide-react';
import type {
  AdvisorStrategy,
  ContentDraft,
  MarketingGoalId,
  SocialPlatform,
} from '../types';
import { MARKETING_GOALS, PLATFORM_META } from '../types';
import { formatShortDate } from '../utils/metrics';
import type { StrategyToStudioPayload } from './AdvisorPage';

interface StudioPageProps {
  storeId: string;
  storeName: string;
  drafts: Partial<Record<SocialPlatform, ContentDraft>>;
  strategies: Partial<Record<MarketingGoalId, AdvisorStrategy>>;
  currentGoalId: MarketingGoalId;
  linkedStrategy: StrategyToStudioPayload | null;
  onClearLinkedStrategy: () => void;
  onSaveDraft: (platform: SocialPlatform, draft: ContentDraft) => Promise<void>;
  onRegenerate: (payload: {
    platform: SocialPlatform;
    topic: string;
    tone: string;
    sourceGoalLabel?: string;
    sourceStrategyTitle?: string;
    sourceStrategyDescription?: string;
    targetChannel?: string;
    videoDurationTarget?: number;
  }) => Promise<void>;
  onCopySuccess: (label: string) => void;
}

const PLATFORMS: SocialPlatform[] = ['instagram', 'facebook', 'threads'];

function buildBlankEditableDraft(platform: SocialPlatform): ContentDraft {
  return {
    platform,
    platformLabel: PLATFORM_META[platform].label,
    topic: '',
    tone: '親切溫暖、在地老闆分享',
    headline: '',
    caption: '',
    hashtags: [],
    videoScript: {
      hook: '',
      scenes: [],
      durationSec: 20,
      voiceoverTip: '',
    },
    cta: '',
    updatedAt: new Date().toISOString(),
    source: 'user',
  };
}

export function StudioPage({
  storeId,
  storeName,
  drafts,
  strategies,
  currentGoalId,
  linkedStrategy,
  onClearLinkedStrategy,
  onSaveDraft,
  onRegenerate,
  onCopySuccess,
}: StudioPageProps) {
  const [platform, setPlatform] = useState<SocialPlatform>('instagram');
  const [draft, setDraft] = useState<ContentDraft | null>(drafts.instagram ?? null);
  const [topicInput, setTopicInput] = useState(drafts.instagram?.topic ?? '');
  const [toneInput, setToneInput] = useState(drafts.instagram?.tone ?? '親切溫暖、在地老闆分享');
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [aiError, setAiError] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Strategy-to-content selector state
  const [strategyGoalId, setStrategyGoalId] = useState<MarketingGoalId>(currentGoalId);
  const [strategyIdx, setStrategyIdx] = useState<number>(0);
  const [videoDurationTarget, setVideoDurationTarget] = useState<number>(20);

  const [hashtagInput, setHashtagInput] = useState('');
  const [scenesInput, setScenesInput] = useState('');

  // Reset when switching store
  useEffect(() => {
    setStrategyGoalId(currentGoalId);
    setStrategyIdx(0);
    setAiError('');
  }, [storeId, currentGoalId]);

  // Handle incoming bridge from AI Marketing Advisor
  useEffect(() => {
    if (!linkedStrategy) return;
    setStrategyGoalId(linkedStrategy.goalId);
    setStrategyIdx(linkedStrategy.strategyIndex);

    const ch = linkedStrategy.channel.toLowerCase();
    if (ch.includes('threads')) {
      setPlatform('threads');
    } else if (ch.includes('facebook') || ch.includes('fb')) {
      setPlatform('facebook');
    } else {
      setPlatform('instagram');
    }

    setTopicInput(linkedStrategy.strategyTitle);
    onClearLinkedStrategy();
  }, [linkedStrategy, onClearLinkedStrategy]);

  useEffect(() => {
    const current = drafts[platform] ?? null;
    setDraft(current);
    setTopicInput(current?.topic ?? '');
    setToneInput(current?.tone ?? '親切溫暖、在地老闆分享');
    setHashtagInput(current ? current.hashtags.join(' ') : '');
    setScenesInput(current ? current.videoScript.scenes.join('\n') : '');
    setIsEditing(false);
    setAiError('');
  }, [platform, drafts, storeId]);

  const activeStrategyObj = strategies[strategyGoalId];
  const chosenCoreStrategy = activeStrategyObj?.coreStrategies?.[strategyIdx] ?? activeStrategyObj?.coreStrategies?.[0];
  const availablePlatformCount = PLATFORMS.filter((p) => Boolean(drafts[p])).length;

  const copyText = async (key: string, label: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      textarea.remove();
    }
    setCopiedKey(key);
    onCopySuccess(label);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleStartManualDraft = () => {
    const blank = buildBlankEditableDraft(platform);
    blank.topic = topicInput;
    blank.tone = toneInput;
    setDraft(blank);
    setHashtagInput('');
    setScenesInput('');
    setIsEditing(true);
  };

  const handleSave = async () => {
    if (!draft) return;
    setSaving(true);
    try {
      const parsedTags = hashtagInput
        .split(/[\s,，]+/)
        .map((t) => t.trim())
        .filter(Boolean)
        .map((t) => (t.startsWith('#') ? t : `#${t}`));
      const parsedScenes = scenesInput
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      await onSaveDraft(platform, {
        ...draft,
        topic: topicInput.trim() || draft.topic,
        tone: toneInput.trim() || draft.tone,
        hashtags: parsedTags,
        videoScript: {
          ...draft.videoScript,
          scenes: parsedScenes,
        },
        source: 'user',
      });
      setIsEditing(false);
    } finally {
      setSaving(false);
    }
  };

  const handleConvertStrategy = async () => {
    if (!activeStrategyObj || !chosenCoreStrategy) return;
    setAiError('');
    setRegenerating(true);
    try {
      await onRegenerate({
        platform,
        topic: topicInput.trim() || chosenCoreStrategy.title,
        tone: toneInput.trim() || '親切溫暖、在地老闆分享',
        sourceGoalLabel: activeStrategyObj.goalLabel,
        sourceStrategyTitle: chosenCoreStrategy.title,
        sourceStrategyDescription: chosenCoreStrategy.description,
        targetChannel: chosenCoreStrategy.channel,
        videoDurationTarget,
      });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : '轉換策略生成失敗。');
    } finally {
      setRegenerating(false);
    }
  };

  const handleRegenerateCurrent = async () => {
    setAiError('');
    setRegenerating(true);
    try {
      await onRegenerate({
        platform,
        topic: topicInput.trim() || `${storeName} 招牌特色推薦`,
        tone: toneInput.trim() || '親切溫暖、在地老闆分享',
        sourceGoalLabel: draft?.sourceGoalLabel,
        sourceStrategyTitle: draft?.sourceStrategyTitle,
        videoDurationTarget,
      });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : '生成失敗，請稍後再試。');
    } finally {
      setRegenerating(false);
    }
  };

  const handleCopyAllPlatformsPack = () => {
    const sections = PLATFORMS.filter((p) => Boolean(drafts[p]))
      .map((p) => {
        const d = drafts[p]!;
        return [
          `====================`,
          `【${PLATFORM_META[p].label}】`,
          `標題：${d.headline}`,
          '',
          d.caption,
          '',
          `行動呼籲：${d.cta}`,
          `Hashtag：${d.hashtags.join(' ')}`,
          '',
          `短影音腳本（約 ${d.videoScript.durationSec} 秒）`,
          `開場：${d.videoScript.hook}`,
          ...d.videoScript.scenes,
          d.videoScript.voiceoverTip ? `口白／收音提醒：${d.videoScript.voiceoverTip}` : '',
        ]
          .filter((line) => line !== undefined)
          .join('\n');
      })
      .join('\n\n');

    if (sections) {
      void copyText('pack', '已建立平台行銷包', sections);
    }
  };

  const fullCopyBundle = draft
    ? [draft.headline, '', draft.caption, '', draft.cta, '', draft.hashtags.join(' ')].join('\n')
    : '';

  const meta = PLATFORM_META[platform];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0F2744]">行銷內容工作室</h2>
          <p className="mt-1 text-sm text-[#475569]">
            專為「{storeName}」生成 Instagram、Facebook、Threads 貼文與短影音腳本，未提供的店家資訊 AI 不會自行編造。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleCopyAllPlatformsPack}
            disabled={availablePlatformCount === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-medium text-[#0F2744] hover:bg-[#F8FAFC] disabled:opacity-50 whitespace-nowrap"
          >
            {copiedKey === 'pack' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            <span>{copiedKey === 'pack' ? '已複製行銷包' : `複製行銷包（${availablePlatformCount} 篇）`}</span>
          </button>

          <button
            type="button"
            onClick={() => copyText('all', `${meta.label} 完整貼文`, fullCopyBundle)}
            disabled={!draft}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2744] px-4 py-2 text-sm font-medium text-white hover:bg-[#16355C] disabled:opacity-50 whitespace-nowrap"
          >
            {copiedKey === 'all' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            <span>{copiedKey === 'all' ? '已複製全文' : '複製本篇貼文'}</span>
          </button>
        </div>
      </div>

      {/* Strategy-to-Content Converter Panel */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-base font-semibold text-[#0F2744]">將行銷策略轉換成貼文與短影音腳本</h3>
          <span className="text-xs text-[#64748B]">
            需先於「AI 行銷顧問」為目前店家產生對應目標的策略
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-3">
            <label htmlFor="conv-goal" className="block text-xs font-medium text-[#334155]">
              選擇行銷目標
            </label>
            <select
              id="conv-goal"
              value={strategyGoalId}
              onChange={(e) => {
                setStrategyGoalId(e.target.value as MarketingGoalId);
                setStrategyIdx(0);
              }}
              className="mt-1 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm focus:border-[#1F487A] focus:outline-none"
            >
              {MARKETING_GOALS.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.label}
                  {strategies[g.id] ? '（已產出）' : '（未產出）'}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-5">
            <label htmlFor="conv-strategy" className="block text-xs font-medium text-[#334155]">
              選擇要轉換的核心策略
            </label>
            <select
              id="conv-strategy"
              value={strategyIdx}
              disabled={!activeStrategyObj}
              onChange={(e) => setStrategyIdx(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm disabled:bg-[#F8FAFC] disabled:text-[#94A3B8] focus:border-[#1F487A] focus:outline-none"
            >
              {activeStrategyObj ? (
                activeStrategyObj.coreStrategies.map((cs, i) => (
                  <option key={i} value={i}>
                    0{i + 1}. {cs.title}
                  </option>
                ))
              ) : (
                <option value={0}>此目標尚未產生策略（請先前往 AI 行銷顧問）</option>
              )}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="conv-duration" className="block text-xs font-medium text-[#334155]">
              短影音目標秒數
            </label>
            <select
              id="conv-duration"
              value={videoDurationTarget}
              onChange={(e) => setVideoDurationTarget(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm tabular-nums focus:border-[#1F487A] focus:outline-none"
            >
              <option value={15}>約 15 秒（節奏快）</option>
              <option value={20}>約 20 秒（標準）</option>
              <option value={30}>約 30 秒（完整介紹）</option>
              <option value={45}>約 45 秒（故事型）</option>
            </select>
          </div>

          <div className="flex items-end lg:col-span-2">
            <button
              type="button"
              onClick={handleConvertStrategy}
              disabled={regenerating || !chosenCoreStrategy}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#0F2744] px-4 py-2 text-sm font-medium text-white hover:bg-[#16355C] disabled:opacity-50 whitespace-nowrap"
            >
              <RefreshCw className={`h-4 w-4 ${regenerating ? 'animate-spin' : ''}`} />
              <span>{regenerating ? '轉換中...' : '轉換成內容'}</span>
            </button>
          </div>
        </div>

        {chosenCoreStrategy ? (
          <p className="border-t border-[#E2E8F0] pt-3.5 text-xs leading-relaxed text-[#475569]">
            <strong className="font-semibold text-[#0F2744]">策略內容預覽：</strong>
            {chosenCoreStrategy.description}
            <span className="mx-2 text-[#CBD5E1]" aria-hidden="true">·</span>
            <span>建議管道：{chosenCoreStrategy.channel}</span>
          </p>
        ) : null}
      </section>

      {/* Platform Switcher + Topic Controls */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0] pb-4">
          <div className="flex items-center gap-1 rounded-lg bg-[#F1F5F9] p-1">
            {PLATFORMS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPlatform(p)}
                className={`rounded-md px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                  platform === p
                    ? 'bg-[#0F2744] text-white'
                    : 'text-[#475569] hover:text-[#0F2744]'
                }`}
              >
                {PLATFORM_META[p].label}
              </button>
            ))}
          </div>
          <p className="text-xs text-[#64748B]">{meta.audienceHint}</p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-5">
            <label htmlFor="studio-topic" className="block text-xs font-medium text-[#334155]">
              貼文主題設定
            </label>
            <input
              id="studio-topic"
              type="text"
              value={topicInput}
              onChange={(e) => setTopicInput(e.target.value)}
              placeholder={`例如：${storeName} 平日晚餐聚會推薦`}
              className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#1F487A] focus:outline-none"
            />
          </div>

          <div className="md:col-span-4">
            <label htmlFor="studio-tone" className="block text-xs font-medium text-[#334155]">
              文字語氣
            </label>
            <input
              id="studio-tone"
              type="text"
              value={toneInput}
              onChange={(e) => setToneInput(e.target.value)}
              placeholder="例如：親切溫暖、輕鬆幽默"
              className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#1F487A] focus:outline-none"
            />
          </div>

          <div className="flex items-end md:col-span-3">
            <button
              type="button"
              onClick={handleRegenerateCurrent}
              disabled={regenerating}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#0F2744] bg-white px-4 py-2 text-sm font-medium text-[#0F2744] hover:bg-[#F2F5FA] disabled:opacity-50 whitespace-nowrap"
            >
              <RefreshCw className={`h-4 w-4 ${regenerating ? 'animate-spin' : ''}`} />
              <span>{regenerating ? '生成中...' : draft ? '依主題重新生成' : '依店家資料生成'}</span>
            </button>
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

      {/* Empty State or Content Display / Edit Workspace */}
      {!draft ? (
        <section className="rounded-xl border border-[#E2E8F0] bg-white p-8 sm:p-10 text-center space-y-4">
          <h3 className="text-lg font-semibold text-[#0F2744]">
            尚未建立「{storeName}」的 {meta.label} 貼文草稿
          </h3>
          <p className="mx-auto max-w-xl text-sm leading-relaxed text-[#475569]">
            本工作區不會載入示範店家的文案。您可以讓 AI 依據目前店家資料生成專屬貼文與短影音腳本，或直接手動開始撰寫。
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleRegenerateCurrent}
              disabled={regenerating}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2744] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#16355C] disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${regenerating ? 'animate-spin' : ''}`} />
              <span>{regenerating ? '生成中...' : '依目前店家資料生成文案與腳本'}</span>
            </button>
            <button
              type="button"
              onClick={handleStartManualDraft}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-5 py-2.5 text-sm font-medium text-[#0F2744] hover:bg-[#F8FAFC]"
            >
              <PenLine className="h-4 w-4" />
              <span>手動開始撰寫</span>
            </button>
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Headline, Caption, Hashtags, CTA */}
          <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-4">
              <div className="text-xs text-[#64748B]">
                <span className="text-sm font-semibold text-[#0F2744]">{meta.label} 貼文內容</span>
                <span className="mx-2 text-[#CBD5E1]" aria-hidden="true">·</span>
                <span>
                  {draft.source === 'sample'
                    ? '範例資料'
                    : draft.source === 'user'
                      ? '自行編輯'
                      : 'Gemini AI 產生'}
                </span>
                <span className="mx-2 text-[#CBD5E1]" aria-hidden="true">·</span>
                <span>更新於 {formatShortDate(draft.updatedAt)}</span>
                {draft.sourceStrategyTitle ? (
                  <span className="block mt-1 text-[#1F487A]">
                    轉換自策略：{draft.sourceGoalLabel ? `${draft.sourceGoalLabel} / ` : ''}
                    {draft.sourceStrategyTitle}
                  </span>
                ) : null}
              </div>

              <div className="flex items-center gap-2">
                {isEditing ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        const current = drafts[platform] ?? null;
                        setDraft(current);
                        setHashtagInput(current ? current.hashtags.join(' ') : '');
                        setScenesInput(current ? current.videoScript.scenes.join('\n') : '');
                        setIsEditing(false);
                      }}
                      className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium text-[#475569] hover:bg-[#F8FAFC]"
                    >
                      取消編輯
                    </button>
                    <button
                      type="button"
                      onClick={handleSave}
                      disabled={saving}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#0F2744] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#16355C] disabled:opacity-50"
                    >
                      <Save className="h-3.5 w-3.5" />
                      {saving ? '儲存中...' : '儲存修改'}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium text-[#0F2744] hover:bg-[#F8FAFC]"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    編輯文案
                  </button>
                )}
              </div>
            </div>

            {draft.missingInfoNote ? (
              <div className="flex items-start gap-2 rounded-lg bg-[#F8FAFC] px-4 py-3 text-xs leading-relaxed text-[#475569]">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1F487A]" />
                <p>
                  <strong className="font-semibold text-[#0F2744]">資料提醒：</strong>
                  {draft.missingInfoNote}
                </p>
              </div>
            ) : null}

            {/* Headline */}
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-[#64748B]">吸引標題</h3>
                <button
                  type="button"
                  onClick={() => copyText('headline', '標題', draft.headline)}
                  className="inline-flex items-center gap-1 text-xs text-[#1F487A] hover:text-[#0F2744]"
                >
                  {copiedKey === 'headline' ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  複製
                </button>
              </div>
              {isEditing ? (
                <input
                  type="text"
                  value={draft.headline}
                  onChange={(e) => setDraft({ ...draft, headline: e.target.value })}
                  placeholder="輸入吸睛標題..."
                  className="mt-2 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm font-semibold text-[#0F2744] focus:border-[#1F487A] focus:outline-none"
                />
              ) : (
                <p className="mt-2 text-base font-semibold leading-relaxed text-[#0F2744]">
                  {draft.headline || '（尚未填寫標題）'}
                </p>
              )}
            </div>

            {/* Caption */}
            <div className="border-t border-[#E2E8F0] pt-5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-[#64748B]">貼文內文</h3>
                <button
                  type="button"
                  onClick={() => copyText('caption', '內文', draft.caption)}
                  className="inline-flex items-center gap-1 text-xs text-[#1F487A] hover:text-[#0F2744]"
                >
                  {copiedKey === 'caption' ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  複製
                </button>
              </div>
              {isEditing ? (
                <textarea
                  rows={10}
                  value={draft.caption}
                  onChange={(e) => setDraft({ ...draft, caption: e.target.value })}
                  placeholder="撰寫貼文內文..."
                  className="mt-2 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm leading-relaxed text-[#1E293B] focus:border-[#1F487A] focus:outline-none"
                />
              ) : (
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#1E293B]">
                  {draft.caption || '（尚未填寫內文）'}
                </p>
              )}
            </div>

            {/* CTA */}
            <div className="border-t border-[#E2E8F0] pt-5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-[#64748B]">行動呼籲（CTA）</h3>
                <button
                  type="button"
                  onClick={() => copyText('cta', '行動呼籲', draft.cta)}
                  className="inline-flex items-center gap-1 text-xs text-[#1F487A] hover:text-[#0F2744]"
                >
                  {copiedKey === 'cta' ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  複製
                </button>
              </div>
              {isEditing ? (
                <input
                  type="text"
                  value={draft.cta}
                  onChange={(e) => setDraft({ ...draft, cta: e.target.value })}
                  placeholder="例如：私訊或點擊主頁連結立即訂位"
                  className="mt-2 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F2744] focus:border-[#1F487A] focus:outline-none"
                />
              ) : (
                <p className="mt-2 text-sm font-medium leading-relaxed text-[#0F2744]">
                  {draft.cta || '（尚未填寫行動呼籲）'}
                </p>
              )}
            </div>

            {/* Hashtags */}
            <div className="border-t border-[#E2E8F0] pt-5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-[#64748B]">Hashtag 標籤</h3>
                <button
                  type="button"
                  onClick={() => copyText('tags', 'Hashtag', draft.hashtags.join(' '))}
                  className="inline-flex items-center gap-1 text-xs text-[#1F487A] hover:text-[#0F2744]"
                >
                  {copiedKey === 'tags' ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  複製
                </button>
              </div>
              {isEditing ? (
                <input
                  type="text"
                  value={hashtagInput}
                  onChange={(e) => setHashtagInput(e.target.value)}
                  placeholder="以空白分隔，例如：#台北火鍋 #招牌湯底"
                  className="mt-2 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#1F487A] focus:border-[#1F487A] focus:outline-none"
                />
              ) : (
                <p className="mt-2 text-sm leading-relaxed text-[#1F487A]">
                  {draft.hashtags.length > 0 ? draft.hashtags.join(' ') : '（尚未設定標籤）'}
                </p>
              )}
            </div>
          </section>

          {/* Right: Short Video Script */}
          <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-5 lg:col-span-5">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-4">
              <div>
                <h3 className="text-base font-semibold text-[#0F2744]">短影音拍攝腳本</h3>
                <p className="mt-0.5 text-xs text-[#64748B] tabular-nums">
                  建議長度：約 {draft.videoScript.durationSec} 秒（手機直拍即可完成）
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  copyText(
                    'script',
                    '短影音腳本',
                    [
                      `建議長度：${draft.videoScript.durationSec} 秒`,
                      `開場：${draft.videoScript.hook}`,
                      ...draft.videoScript.scenes,
                      draft.videoScript.voiceoverTip
                        ? `口白／收音提醒：${draft.videoScript.voiceoverTip}`
                        : '',
                    ]
                      .filter(Boolean)
                      .join('\n'),
                  )
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-[#1F487A] hover:text-[#0F2744] whitespace-nowrap"
              >
                {copiedKey === 'script' ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                複製腳本
              </button>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-[#64748B]">前三秒吸睛開場（Hook）</h4>
              {isEditing ? (
                <textarea
                  rows={2}
                  value={draft.videoScript.hook}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      videoScript: { ...draft.videoScript, hook: e.target.value },
                    })
                  }
                  placeholder="輸入前三秒吸睛開場..."
                  className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#1F487A] focus:outline-none"
                />
              ) : (
                <p className="mt-1.5 text-sm leading-relaxed text-[#0F2744] font-medium">
                  {draft.videoScript.hook || '（尚未填寫開場）'}
                </p>
              )}
            </div>

            <div className="border-t border-[#E2E8F0] pt-4">
              <h4 className="text-xs font-semibold text-[#64748B]">分鏡與旁白建議</h4>
              {isEditing ? (
                <div className="mt-1.5 space-y-2">
                  <textarea
                    rows={6}
                    value={scenesInput}
                    onChange={(e) => setScenesInput(e.target.value)}
                    placeholder="每一行代表一個分鏡段落"
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm leading-relaxed focus:border-[#1F487A] focus:outline-none"
                  />
                  <div className="flex items-center gap-2 text-xs text-[#64748B]">
                    <label htmlFor="script-duration">建議秒數</label>
                    <input
                      id="script-duration"
                      type="number"
                      min={5}
                      max={180}
                      value={draft.videoScript.durationSec}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          videoScript: {
                            ...draft.videoScript,
                            durationSec: Number(e.target.value) || 15,
                          },
                        })
                      }
                      className="w-20 rounded border border-[#CBD5E1] px-2 py-1 tabular-nums"
                    />
                  </div>
                </div>
              ) : (
                <ol className="mt-2.5 space-y-3 text-sm leading-relaxed text-[#334155]">
                  {draft.videoScript.scenes.length > 0 ? (
                    draft.videoScript.scenes.map((scene, idx) => (
                      <li
                        key={idx}
                        className="border-b border-[#F1F5F9] pb-2.5 last:border-b-0 last:pb-0"
                      >
                        {scene}
                      </li>
                    ))
                  ) : (
                    <li className="text-[#64748B]">（尚未填寫分鏡）</li>
                  )}
                </ol>
              )}
            </div>

            <div className="border-t border-[#E2E8F0] pt-4">
              <h4 className="text-xs font-semibold text-[#64748B]">拍攝與口白建議</h4>
              {isEditing ? (
                <textarea
                  rows={2}
                  value={draft.videoScript.voiceoverTip ?? ''}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      videoScript: { ...draft.videoScript, voiceoverTip: e.target.value },
                    })
                  }
                  placeholder="例如：靠近鍋邊收音保留滾湯聲音，口白放慢念出重點"
                  className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs leading-relaxed focus:border-[#1F487A] focus:outline-none"
                />
              ) : (
                <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
                  {draft.videoScript.voiceoverTip ||
                    '拍攝火鍋蒸氣時可逆著自然窗光或暖色燈源，並收錄滾湯沸騰的真實聲音，通常比華麗轉場更容易留住觀眾。'}
                </p>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
