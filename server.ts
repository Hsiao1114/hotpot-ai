import 'dotenv/config';
import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';
import {
  buildMissingStoreInfoList,
  isPlacesApiConfigured,
  resolveGoogleMapsInput,
} from './server/googleMaps.ts';
import { createDemoBusinessWorkspace } from './server/seedData.ts';
import type {
  AdvisorStrategy,
  BusinessSummaryItem,
  BusinessWorkspace,
  Competitor,
  ContentDraft,
  CustomerReview,
  DimensionScores,
  FieldSource,
  MarketingGoalId,
  MarketSummary,
  MenuItem,
  MultiBusinessStoreFile,
  ReviewAnalysisSummary,
  SocialPlatform,
  StoreProfile,
  WorkspaceResponse,
} from './src/types.ts';
import { createEmptyStoreDraft, MARKETING_GOALS, PLATFORM_META } from './src/types.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const WORKSPACES_DIR = path.resolve(DATA_DIR, 'workspaces');
const LEGACY_DATA_FILE = path.resolve(DATA_DIR, 'hotpot_store.json');

if (!WORKSPACES_DIR.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid storage directory configuration.');
}

const VALID_OWNER_RE = /^[a-zA-Z0-9_-]{8,64}$/;
const VALID_FIELD_SOURCES = new Set<FieldSource>(['google_maps', 'user', 'missing']);
const VALID_GOALS = new Set<MarketingGoalId>([
  'new_customers',
  'repeat_visits',
  'weekday_boost',
  'signature_push',
  'group_dining',
]);
const VALID_PLATFORMS = new Set<SocialPlatform>(['instagram', 'facebook', 'threads']);
const VALID_MENU_CATEGORIES = new Set<MenuItem['category']>([
  '湯底',
  '肉品',
  '海鮮',
  '菜盤配料',
  '套餐',
  '飲品甜點',
]);

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function isAiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

function getOwnerScopeId(req: express.Request): string {
  const raw = req.header('x-hotpot-owner')?.trim() || '';
  if (raw && VALID_OWNER_RE.test(raw)) return raw;
  return 'default_workspace';
}

function resolveOwnerFilePath(ownerScopeId: string): string {
  const safeName = `${ownerScopeId}.json`;
  const target = path.resolve(WORKSPACES_DIR, safeName);
  if (!target.startsWith(WORKSPACES_DIR + path.sep)) {
    throw new Error('Invalid workspace file path.');
  }
  return target;
}

function safeString(value: unknown, maxLen = 500): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function safeStringArray(value: unknown, maxItems = 25, maxLen = 140): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => safeString(item, maxLen))
    .filter((item) => item.length > 0)
    .slice(0, maxItems);
}

function safeNumber(value: unknown, fallback: number, min: number, max: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function safeNullableNumber(value: unknown, min: number, max: number): number | null {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  if (!Number.isFinite(num)) return null;
  return Math.min(max, Math.max(min, num));
}

function safeSafeHttpUrl(value: unknown, maxLen = 1000): string {
  const str = safeString(value, maxLen);
  if (!str) return '';
  try {
    const parsed = new URL(str);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function sanitizeMenuItems(rawMenu: unknown): MenuItem[] {
  if (!Array.isArray(rawMenu)) return [];
  return rawMenu
    .slice(0, 80)
    .map((item: unknown) => {
      const entry = (item ?? {}) as Record<string, unknown>;
      const cat = safeString(entry.category, 20) as MenuItem['category'];
      return {
        id: safeString(entry.id, 60) || makeId('menu'),
        name: safeString(entry.name, 80),
        category: VALID_MENU_CATEGORIES.has(cat) ? cat : '套餐',
        price: safeNumber(entry.price, 0, 0, 99999),
        highlight: safeString(entry.highlight, 180),
        isSignature: Boolean(entry.isSignature),
        isSample: Boolean(entry.isSample),
      };
    })
    .filter((item: MenuItem) => item.name.length > 0);
}

function sanitizeFieldSources(raw: unknown): Record<string, FieldSource> {
  const base = createEmptyStoreDraft().fieldSources;
  if (!raw || typeof raw !== 'object') return base;
  const out: Record<string, FieldSource> = { ...base };
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === 'string' && VALID_FIELD_SOURCES.has(v as FieldSource)) {
      out[k] = v as FieldSource;
    }
  }
  return out;
}

function normalizeStorePayload(
  body: Record<string, unknown>,
  businessId: string,
  existing?: StoreProfile,
): StoreProfile {
  const name = safeString(body.name, 120);
  if (!name) {
    throw new Error('請輸入店家名稱。');
  }

  const goalCandidate = safeString(body.currentGoalId, 40) as MarketingGoalId;
  const currentGoalId: MarketingGoalId = VALID_GOALS.has(goalCandidate)
    ? goalCandidate
    : existing?.currentGoalId ?? 'new_customers';

  const sources = sanitizeFieldSources(body.fieldSources ?? existing?.fieldSources);
  const now = new Date().toISOString();

  const profile: StoreProfile = {
    businessId,
    name,
    branchName: safeString(body.branchName, 80),
    address: safeString(body.address, 240),
    phone: safeString(body.phone, 50),
    googleMapsUrl: safeSafeHttpUrl(body.googleMapsUrl, 1200),
    googlePlaceId: safeString(body.googlePlaceId, 160),
    latitude: safeNullableNumber(body.latitude, -90, 90),
    longitude: safeNullableNumber(body.longitude, -180, 180),
    website: safeSafeHttpUrl(body.website, 400),
    businessHours: safeString(body.businessHours, 300),
    openingDays: safeStringArray(body.openingDays, 7, 10),
    closedDays: safeString(body.closedDays, 120),
    hotpotTypes: safeStringArray(body.hotpotTypes, 12, 40),
    priceRange: safeString(body.priceRange, 80),
    googleRating: safeNullableNumber(body.googleRating, 1, 5),
    googleReviewCount: safeNullableNumber(body.googleReviewCount, 0, 1000000),
    brandStory: safeString(body.brandStory, 1000),
    mainProducts: safeStringArray(body.mainProducts, 20, 60),
    broths: safeStringArray(body.broths, 20, 50),
    signatureIngredients: safeStringArray(body.signatureIngredients, 20, 60),
    features: safeStringArray(body.features, 16, 180),
    brandPositioning: safeString(body.brandPositioning, 400),
    averageSpend: safeNumber(body.averageSpend, 0, 0, 50000),
    seatCount: safeNumber(body.seatCount, 0, 0, 2000),
    targetAudience: safeString(body.targetAudience, 500),
    currentGoalId,
    customGoalNote: safeString(body.customGoalNote, 500),
    menuItems: sanitizeMenuItems(body.menuItems),
    fieldSources: sources,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    isSample: Boolean(existing?.isDemo ? existing.isSample : false),
    isDemo: Boolean(existing?.isDemo),
  };

  // Reconcile field source accuracy: empty values must remain 'missing'
  const checks: Array<[string, boolean]> = [
    ['name', Boolean(profile.name)],
    ['address', Boolean(profile.address)],
    ['phone', Boolean(profile.phone)],
    ['googleMapsUrl', Boolean(profile.googleMapsUrl)],
    ['googlePlaceId', Boolean(profile.googlePlaceId)],
    ['coordinates', profile.latitude !== null && profile.longitude !== null],
    ['website', Boolean(profile.website)],
    ['businessHours', Boolean(profile.businessHours)],
    ['openingDays', profile.openingDays.length > 0],
    ['closedDays', Boolean(profile.closedDays)],
    ['hotpotTypes', profile.hotpotTypes.length > 0],
    ['priceRange', Boolean(profile.priceRange)],
    ['googleRating', profile.googleRating !== null],
    ['googleReviewCount', profile.googleReviewCount !== null],
    ['brandStory', Boolean(profile.brandStory)],
    ['features', profile.features.length > 0],
    ['mainProducts', profile.mainProducts.length > 0],
    ['broths', profile.broths.length > 0],
    ['signatureIngredients', profile.signatureIngredients.length > 0],
    ['targetAudience', Boolean(profile.targetAudience)],
    ['brandPositioning', Boolean(profile.brandPositioning)],
  ];
  for (const [key, present] of checks) {
    if (!present) {
      profile.fieldSources[key] = 'missing';
    } else if (!profile.fieldSources[key] || profile.fieldSources[key] === 'missing') {
      profile.fieldSources[key] = 'user';
    }
  }

  return profile;
}

async function readStoreFile(ownerScopeId: string): Promise<MultiBusinessStoreFile> {
  const filePath = resolveOwnerFilePath(ownerScopeId);
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    const parsed = JSON.parse(raw) as MultiBusinessStoreFile;
    if (!Array.isArray(parsed.businesses)) {
      return { ownerScopeId, currentBusinessId: null, businesses: [] };
    }
    return {
      ownerScopeId,
      currentBusinessId: parsed.currentBusinessId ?? parsed.businesses[0]?.businessId ?? null,
      businesses: parsed.businesses,
    };
  } catch {
    // Graceful migration ONLY if default owner has an older user-edited single-store file
    if (ownerScopeId === 'default_workspace') {
      try {
        const legacyRaw = await fs.readFile(LEGACY_DATA_FILE, 'utf-8');
        const legacy = JSON.parse(legacyRaw) as {
          store?: { isSample?: boolean; name?: string; [k: string]: unknown };
          reviews?: Array<Record<string, unknown>>;
          reviewAnalysis?: ReviewAnalysisSummary | null;
          competitors?: Array<Record<string, unknown>>;
          marketSummary?: MarketSummary | null;
          advisorStrategies?: Partial<Record<MarketingGoalId, AdvisorStrategy>>;
          contentDrafts?: Partial<Record<SocialPlatform, ContentDraft>>;
        };
        if (legacy.store && legacy.store.isSample === false && legacy.store.name) {
          const businessId = makeId('biz');
          const migratedStore = normalizeStorePayload(legacy.store, businessId);
          const migrated: BusinessWorkspace = {
            businessId,
            store: migratedStore,
            reviews: (Array.isArray(legacy.reviews) ? legacy.reviews : []).map((r) => ({
              ...(r as unknown as CustomerReview),
              businessId,
            })),
            reviewAnalysis: legacy.reviewAnalysis ?? null,
            competitors: (Array.isArray(legacy.competitors) ? legacy.competitors : []).map((c) => ({
              ...(c as unknown as Competitor),
              businessId,
            })),
            marketSummary: legacy.marketSummary ?? null,
            advisorStrategies: legacy.advisorStrategies ?? {},
            contentDrafts: legacy.contentDrafts ?? {},
          };
          const fileData: MultiBusinessStoreFile = {
            ownerScopeId,
            currentBusinessId: businessId,
            businesses: [migrated],
          };
          await writeStoreFile(ownerScopeId, fileData);
          return fileData;
        }
      } catch {
        // No legacy file or unreadable; proceed with clean empty multi-business state
      }
    }

    const empty: MultiBusinessStoreFile = {
      ownerScopeId,
      currentBusinessId: null,
      businesses: [],
    };
    return empty;
  }
}

async function writeStoreFile(ownerScopeId: string, data: MultiBusinessStoreFile): Promise<void> {
  await fs.mkdir(WORKSPACES_DIR, { recursive: true });
  const target = resolveOwnerFilePath(ownerScopeId);
  const tempPath = path.resolve(
    WORKSPACES_DIR,
    `${ownerScopeId}.${Date.now()}.${Math.random().toString(36).slice(2, 6)}.tmp`,
  );
  if (!tempPath.startsWith(WORKSPACES_DIR + path.sep)) {
    throw new Error('Invalid temp workspace path.');
  }
  await fs.writeFile(tempPath, JSON.stringify(data, null, 2), 'utf-8');
  await fs.rename(tempPath, target);
}

function toWorkspaceResponse(data: MultiBusinessStoreFile): WorkspaceResponse {
  const summaries: BusinessSummaryItem[] = data.businesses.map((b) => ({
    businessId: b.businessId,
    name: b.store.name,
    branchName: b.store.branchName,
    address: b.store.address,
    isDemo: Boolean(b.store.isDemo),
    reviewCount: b.reviews.length,
    competitorCount: b.competitors.length,
    updatedAt: b.store.updatedAt,
  }));

  const currentBusiness =
    data.businesses.find((b) => b.businessId === data.currentBusinessId) ??
    data.businesses[0] ??
    null;

  return {
    currentBusinessId: currentBusiness?.businessId ?? null,
    businesses: summaries,
    currentBusiness,
    aiConfigured: isAiConfigured(),
    placesApiConfigured: isPlacesApiConfigured(),
  };
}

function findBusinessIndex(data: MultiBusinessStoreFile, businessId: string): number {
  return data.businesses.findIndex((b) => b.businessId === businessId);
}

function inferReviewMetadata(content: string, rating: number): {
  sentiment: 'positive' | 'neutral' | 'negative';
  dimensionScores: Partial<DimensionScores>;
  mentionedKeywords: string[];
} {
  const text = content.toLowerCase();
  const sentiment: 'positive' | 'neutral' | 'negative' =
    rating >= 4 ? 'positive' : rating === 3 ? 'neutral' : 'negative';

  const scores: Partial<DimensionScores> = { overall: rating };
  const rules: Array<{ key: keyof DimensionScores; keywords: string[] }> = [
    { key: 'broth', keywords: ['湯', '湯底', '麻辣', '昆布', '雞白', '藥膳', '青花椒', '湯頭', '口渴'] },
    { key: 'meat', keywords: ['肉', '牛', '豬', '雞', '牛小排', '松阪', '油花', '海鮮', '蛤蜊', '鮮'] },
    { key: 'service', keywords: ['服務', '店員', '加湯', '態度', '結帳', '排隊', '等', '貼心', '巡場'] },
    { key: 'ambiance', keywords: ['環境', '裝潢', '座位', '桌距', '油煙', '味', '氣氛', '安靜', '嬰兒'] },
    { key: 'price', keywords: ['價', '貴', '便宜', 'cp', '划算', '預算', '費用', '元', '優惠'] },
  ];

  const foundKeywords: string[] = [];
  for (const rule of rules) {
    const matched = rule.keywords.filter((kw) => text.includes(kw));
    if (matched.length > 0) {
      scores[rule.key] = rating;
      for (const kw of matched.slice(0, 2)) {
        if (!foundKeywords.includes(kw)) foundKeywords.push(kw);
      }
    }
  }

  return {
    sentiment,
    dimensionScores: scores,
    mentionedKeywords: foundKeywords.slice(0, 5),
  };
}

function formatStoreContextForAi(store: StoreProfile): string {
  const missing = buildMissingStoreInfoList(store);
  const sigMenu = store.menuItems
    .filter((m) => m.isSignature)
    .slice(0, 8)
    .map((m) => `${m.name}（NT$${m.price}）`)
    .join('、');

  return [
    `店家名稱：${store.name}${store.branchName ? `（${store.branchName}）` : ''}`,
    `店家地址：${store.address || '尚未提供'}`,
    `店家電話：${store.phone || '尚未提供'}`,
    `官方網站：${store.website || '尚未提供'}`,
    `營業時間：${store.businessHours || '尚未提供'}`,
    `每週營業日：${store.openingDays.length > 0 ? store.openingDays.join('、') : '尚未提供'}`,
    `公休日：${store.closedDays || '尚未提供'}`,
    `價格區間：${store.priceRange || (store.averageSpend > 0 ? `平均客單 NT$${store.averageSpend}` : '尚未提供')}`,
    `座位數：${store.seatCount > 0 ? `${store.seatCount} 席` : '尚未提供'}`,
    `Google 評分與評論數：${
      store.googleRating !== null
        ? `${store.googleRating} 星（${store.googleReviewCount !== null ? `${store.googleReviewCount} 則` : '評論數尚未提供'}）`
        : '尚未提供'
    }`,
    `店家類型：${store.hotpotTypes.length > 0 ? store.hotpotTypes.join('、') : '尚未提供'}`,
    `招牌湯底：${store.broths.length > 0 ? store.broths.join('、') : '尚未提供'}`,
    `主打商品：${store.mainProducts.length > 0 ? store.mainProducts.join('、') : '尚未提供'}`,
    `特色食材：${store.signatureIngredients.length > 0 ? store.signatureIngredients.join('、') : '尚未提供'}`,
    `招牌菜單品項：${sigMenu || (store.menuItems.length > 0 ? store.menuItems.slice(0, 6).map((m) => `${m.name}（NT$${m.price}）`).join('、') : '尚未提供')}`,
    `店家特色：${store.features.length > 0 ? store.features.join('；') : '尚未提供'}`,
    `品牌故事：${store.brandStory || '尚未提供'}`,
    `品牌定位：${store.brandPositioning || '尚未提供'}`,
    `目標客群：${store.targetAudience || '尚未提供'}`,
    `目前尚未提供的資料欄位：${missing.length > 0 ? missing.join('、') : '無（資料完整）'}`,
  ].join('\n');
}

function parseAiErrorMessage(error: unknown): { status: number; message: string } {
  const rawMessage = error instanceof Error ? error.message : String(error ?? '');
  if (
    rawMessage.includes('API_KEY_INVALID') ||
    rawMessage.includes('PERMISSION_DENIED') ||
    rawMessage.includes('403')
  ) {
    return {
      status: 403,
      message: '無法驗證 Gemini API 金鑰，請在 AI Studio 的 Settings > Secrets 面板確認 GEMINI_API_KEY 設定。',
    };
  }
  if (rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('429')) {
    return {
      status: 429,
      message: '目前 AI 呼叫額度已達上限，請稍後再試或檢查 Settings > Secrets 中的 API 方案設定。',
    };
  }
  return {
    status: 502,
    message: 'AI 服務暫時無法完成分析，請稍後再試。',
  };
}

const app = express();
app.use(express.json({ limit: '2mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    aiConfigured: isAiConfigured(),
    placesApiConfigured: isPlacesApiConfigured(),
  });
});

// Get workspace (all businesses summary + current active business)
app.get('/api/workspace', async (req, res) => {
  try {
    const ownerScopeId = getOwnerScopeId(req);
    const data = await readStoreFile(ownerScopeId);
    res.json(toWorkspaceResponse(data));
  } catch (err) {
    console.error('Failed to read workspace:', err);
    res.status(500).json({ error: '讀取店家資料失敗，請重新整理頁面。' });
  }
});

// Resolve Google Maps URL / share link / Place ID (free, ToS-compliant, no scraping)
app.post('/api/google-maps/resolve', async (req, res) => {
  try {
    const input = safeString(req.body?.url, 1500);
    const result = await resolveGoogleMapsInput(input);
    res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : '解析 Google Maps 網址失敗。';
    res.status(400).json({ error: message });
  }
});

// Create a brand new business (from Google Maps import confirmation OR manual creation)
app.post('/api/businesses', async (req, res) => {
  try {
    const ownerScopeId = getOwnerScopeId(req);
    const body = (req.body ?? {}) as Record<string, unknown>;
    const businessId = makeId('biz');
    const store = normalizeStorePayload(body, businessId);

    const newWorkspace: BusinessWorkspace = {
      businessId,
      store,
      reviews: [],
      reviewAnalysis: null,
      competitors: [],
      marketSummary: null,
      advisorStrategies: {},
      contentDrafts: {},
    };

    const data = await readStoreFile(ownerScopeId);
    data.businesses.push(newWorkspace);
    data.currentBusinessId = businessId;
    await writeStoreFile(ownerScopeId, data);

    res.status(201).json(toWorkspaceResponse(data));
  } catch (err) {
    const message = err instanceof Error ? err.message : '建立店家資料失敗。';
    res.status(400).json({ error: message });
  }
});

// Explicitly opt-in to load a clearly marked demo business workspace
app.post('/api/businesses/load-demo', async (req, res) => {
  try {
    const ownerScopeId = getOwnerScopeId(req);
    const data = await readStoreFile(ownerScopeId);
    const existingDemo = data.businesses.find((b) => b.store.isDemo);
    if (existingDemo) {
      data.currentBusinessId = existingDemo.businessId;
    } else {
      const demo = createDemoBusinessWorkspace();
      data.businesses.push(demo);
      data.currentBusinessId = demo.businessId;
    }
    await writeStoreFile(ownerScopeId, data);
    res.json(toWorkspaceResponse(data));
  } catch (err) {
    console.error('Failed to load demo business:', err);
    res.status(500).json({ error: '載入範例店家失敗。' });
  }
});

// Switch active business
app.post('/api/businesses/switch', async (req, res) => {
  try {
    const ownerScopeId = getOwnerScopeId(req);
    const businessId = safeString(req.body?.businessId, 80);
    const data = await readStoreFile(ownerScopeId);
    const idx = findBusinessIndex(data, businessId);
    if (idx === -1) {
      res.status(404).json({ error: '找不到指定的店家資料。' });
      return;
    }
    data.currentBusinessId = businessId;
    await writeStoreFile(ownerScopeId, data);
    res.json(toWorkspaceResponse(data));
  } catch (err) {
    console.error('Failed to switch business:', err);
    res.status(500).json({ error: '切換店家失敗。' });
  }
});

// Delete a business
app.delete('/api/businesses/:businessId', async (req, res) => {
  try {
    const ownerScopeId = getOwnerScopeId(req);
    const businessId = safeString(req.params.businessId, 80);
    const data = await readStoreFile(ownerScopeId);
    const before = data.businesses.length;
    data.businesses = data.businesses.filter((b) => b.businessId !== businessId);
    if (data.businesses.length === before) {
      res.status(404).json({ error: '找不到指定的店家資料。' });
      return;
    }
    if (data.currentBusinessId === businessId) {
      data.currentBusinessId = data.businesses[0]?.businessId ?? null;
    }
    await writeStoreFile(ownerScopeId, data);
    res.json(toWorkspaceResponse(data));
  } catch (err) {
    console.error('Failed to delete business:', err);
    res.status(500).json({ error: '刪除店家失敗。' });
  }
});

// Update store profile for a specific businessId
app.put('/api/businesses/:businessId/store', async (req, res) => {
  try {
    const ownerScopeId = getOwnerScopeId(req);
    const businessId = safeString(req.params.businessId, 80);
    const data = await readStoreFile(ownerScopeId);
    const idx = findBusinessIndex(data, businessId);
    if (idx === -1) {
      res.status(404).json({ error: '找不到指定的店家資料。' });
      return;
    }

    const updatedStore = normalizeStorePayload(
      (req.body ?? {}) as Record<string, unknown>,
      businessId,
      data.businesses[idx].store,
    );
    data.businesses[idx].store = updatedStore;
    await writeStoreFile(ownerScopeId, data);

    res.json(toWorkspaceResponse(data));
  } catch (err) {
    const message = err instanceof Error ? err.message : '儲存店家資料失敗。';
    res.status(400).json({ error: message });
  }
});

// Add single review to business
app.post('/api/businesses/:businessId/reviews', async (req, res) => {
  try {
    const ownerScopeId = getOwnerScopeId(req);
    const businessId = safeString(req.params.businessId, 80);
    const body = req.body ?? {};
    const content = safeString(body.content, 1500);
    if (!content) {
      res.status(400).json({ error: '請輸入評論內容。' });
      return;
    }

    const data = await readStoreFile(ownerScopeId);
    const idx = findBusinessIndex(data, businessId);
    if (idx === -1) {
      res.status(404).json({ error: '找不到指定的店家資料。' });
      return;
    }

    const rating = Math.round(safeNumber(body.rating, 4, 1, 5));
    const author = safeString(body.author, 50) || '匿名顧客';
    const source = safeString(body.source, 40) || '手動新增';
    const rawDate = safeString(body.date, 20);
    const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
      ? rawDate
      : new Date().toISOString().slice(0, 10);

    const inferred = inferReviewMetadata(content, rating);
    const rawDims = (body.dimensionScores ?? {}) as Record<string, unknown>;
    const mergedDims: Partial<DimensionScores> = { ...inferred.dimensionScores };
    (['broth', 'meat', 'service', 'ambiance', 'price', 'overall'] as const).forEach((k) => {
      if (rawDims[k] !== undefined && rawDims[k] !== null && rawDims[k] !== '') {
        mergedDims[k] = safeNumber(rawDims[k], rating, 1, 5);
      }
    });

    const newReview: CustomerReview = {
      id: makeId('rev'),
      businessId,
      author,
      source,
      date,
      rating,
      content,
      sentiment: inferred.sentiment,
      dimensionScores: mergedDims,
      mentionedKeywords: inferred.mentionedKeywords,
      isSample: false,
    };

    data.businesses[idx].reviews = [newReview, ...data.businesses[idx].reviews];
    await writeStoreFile(ownerScopeId, data);
    res.status(201).json({ review: newReview });
  } catch (err) {
    console.error('Failed to add review:', err);
    res.status(500).json({ error: '新增評論失敗。' });
  }
});

// Bulk CSV import reviews for business
app.post('/api/businesses/:businessId/reviews/import-csv', async (req, res) => {
  try {
    const ownerScopeId = getOwnerScopeId(req);
    const businessId = safeString(req.params.businessId, 80);
    const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
    if (rows.length === 0) {
      res.status(400).json({ error: 'CSV 檔案中沒有可匯入的評論資料。' });
      return;
    }
    if (rows.length > 200) {
      res.status(400).json({ error: '單次 CSV 匯入上限為 200 筆評論。' });
      return;
    }

    const data = await readStoreFile(ownerScopeId);
    const idx = findBusinessIndex(data, businessId);
    if (idx === -1) {
      res.status(404).json({ error: '找不到指定的店家資料。' });
      return;
    }

    const imported: CustomerReview[] = [];
    for (const rawRow of rows) {
      const row = (rawRow ?? {}) as Record<string, unknown>;
      const content = safeString(row.content, 1500);
      if (!content) continue;
      const rating = Math.round(safeNumber(row.rating, 4, 1, 5));
      const author = safeString(row.author, 50) || 'CSV 匯入顧客';
      const source = safeString(row.source, 40) || 'CSV 匯入';
      const rawDate = safeString(row.date, 20);
      const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
        ? rawDate
        : new Date().toISOString().slice(0, 10);

      const inferred = inferReviewMetadata(content, rating);
      imported.push({
        id: makeId('rev'),
        businessId,
        author,
        source,
        date,
        rating,
        content,
        sentiment: inferred.sentiment,
        dimensionScores: inferred.dimensionScores,
        mentionedKeywords: inferred.mentionedKeywords,
        isSample: false,
      });
    }

    if (imported.length === 0) {
      res.status(400).json({ error: '未找到有效的評論內容欄位，請確認 CSV 欄位格式。' });
      return;
    }

    data.businesses[idx].reviews = [...imported, ...data.businesses[idx].reviews];
    await writeStoreFile(ownerScopeId, data);
    res.status(201).json({ importedCount: imported.length, reviews: imported });
  } catch (err) {
    console.error('Failed to import CSV reviews:', err);
    res.status(500).json({ error: '匯入 CSV 評論失敗。' });
  }
});

// Delete review
app.delete('/api/businesses/:businessId/reviews/:id', async (req, res) => {
  try {
    const ownerScopeId = getOwnerScopeId(req);
    const businessId = safeString(req.params.businessId, 80);
    const id = safeString(req.params.id, 80);
    const data = await readStoreFile(ownerScopeId);
    const idx = findBusinessIndex(data, businessId);
    if (idx === -1) {
      res.status(404).json({ error: '找不到指定的店家資料。' });
      return;
    }

    const before = data.businesses[idx].reviews.length;
    data.businesses[idx].reviews = data.businesses[idx].reviews.filter((r) => r.id !== id);
    if (data.businesses[idx].reviews.length === before) {
      res.status(404).json({ error: '找不到指定的評論。' });
      return;
    }
    await writeStoreFile(ownerScopeId, data);
    res.json({ ok: true });
  } catch (err) {
    console.error('Failed to delete review:', err);
    res.status(500).json({ error: '刪除評論失敗。' });
  }
});

// AI Analyze reviews (scoped strictly to businessId)
app.post('/api/businesses/:businessId/reviews/analyze', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: '尚未設定 GEMINI_API_KEY，無法呼叫 AI 深度評論分析。請在 AI Studio 的 Settings > Secrets 面板加入金鑰後再試。',
    });
    return;
  }

  try {
    const ownerScopeId = getOwnerScopeId(req);
    const businessId = safeString(req.params.businessId, 80);
    const data = await readStoreFile(ownerScopeId);
    const idx = findBusinessIndex(data, businessId);
    if (idx === -1) {
      res.status(404).json({ error: '找不到指定的店家資料。' });
      return;
    }

    const biz = data.businesses[idx];
    if (biz.reviews.length === 0) {
      res.status(400).json({ error: '此店家目前沒有評論可供分析，請先新增或匯入評論。' });
      return;
    }

    const reviewSnippet = biz.reviews
      .slice(0, 40)
      .map((r, i) => `${i + 1}. [${r.rating}星][${r.date}] ${r.content}`)
      .join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction:
        '你是一位資深台灣火鍋店餐飲營運顧問，請全部使用繁體中文回答。只能根據以下這家店提供的真實評論分析，切勿引用其他店家或編造未出現的評論。',
      input: `店家：${biz.store.name}${biz.store.branchName ? `（${biz.store.branchName}）` : ''}\n評論資料：\n${reviewSnippet}`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summaryText: { type: 'string' },
            sentimentInsight: { type: 'string' },
            topics: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  count: { type: 'integer' },
                  sentiment: { type: 'string' },
                  summary: { type: 'string' },
                  keywords: { type: 'array', items: { type: 'string' } },
                  representativeQuote: { type: 'string' },
                },
                required: ['name', 'count', 'sentiment', 'summary', 'keywords', 'representativeQuote'],
              },
            },
            strengths: { type: 'array', items: { type: 'string' } },
            painPoints: { type: 'array', items: { type: 'string' } },
            recommendedActions: { type: 'array', items: { type: 'string' } },
          },
          required: ['summaryText', 'sentimentInsight', 'topics', 'strengths', 'painPoints', 'recommendedActions'],
        },
      },
    });

    const rawJson = interaction.output_text?.trim();
    if (!rawJson) throw new Error('Empty model response');
    const parsed = JSON.parse(rawJson) as {
      summaryText: string;
      sentimentInsight?: string;
      topics?: Array<{
        name?: string;
        count?: number;
        sentiment?: string;
        summary?: string;
        keywords?: string[];
        representativeQuote?: string;
      }>;
      strengths: string[];
      painPoints: string[];
      recommendedActions: string[];
    };

    const summary: ReviewAnalysisSummary = {
      summaryText: safeString(parsed.summaryText, 600),
      sentimentInsight: safeString(parsed.sentimentInsight, 400),
      topics: (Array.isArray(parsed.topics) ? parsed.topics : []).slice(0, 6).map((t) => ({
        name: safeString(t?.name, 40) || '其他討論',
        count: Math.round(safeNumber(t?.count, 1, 1, biz.reviews.length)),
        sentiment:
          t?.sentiment === 'positive' || t?.sentiment === 'negative' ? t.sentiment : 'mixed',
        summary: safeString(t?.summary, 200),
        keywords: safeStringArray(t?.keywords, 5, 24),
        representativeQuote: safeString(t?.representativeQuote, 140),
      })),
      strengths: safeStringArray(parsed.strengths, 5, 220),
      painPoints: safeStringArray(parsed.painPoints, 5, 220),
      recommendedActions: safeStringArray(parsed.recommendedActions, 5, 220),
      analyzedAt: new Date().toISOString(),
      source: 'ai',
    };

    biz.reviewAnalysis = summary;
    await writeStoreFile(ownerScopeId, data);
    res.json({ reviewAnalysis: summary });
  } catch (err) {
    console.error('Review analysis error:', err);
    const info = parseAiErrorMessage(err);
    res.status(info.status).json({ error: info.message });
  }
});

// Competitor CRUD scoped to businessId
app.post('/api/businesses/:businessId/competitors', async (req, res) => {
  try {
    const ownerScopeId = getOwnerScopeId(req);
    const businessId = safeString(req.params.businessId, 80);
    const body = req.body ?? {};
    const name = safeString(body.name, 80);
    if (!name) {
      res.status(400).json({ error: '請輸入競爭店家名稱。' });
      return;
    }

    const data = await readStoreFile(ownerScopeId);
    const idx = findBusinessIndex(data, businessId);
    if (idx === -1) {
      res.status(404).json({ error: '找不到指定的店家資料。' });
      return;
    }

    const competitor: Competitor = {
      id: makeId('comp'),
      businessId,
      name,
      district: safeString(body.district, 80),
      hotpotStyle: safeString(body.hotpotStyle, 60),
      specialty: safeString(body.specialty, 200),
      keyProducts: safeString(body.keyProducts, 200),
      priceRange: safeString(body.priceRange, 60),
      promotions: safeString(body.promotions, 200),
      notes: safeString(body.notes, 300),
      updatedAt: new Date().toISOString(),
      isSample: false,
    };

    data.businesses[idx].competitors = [competitor, ...data.businesses[idx].competitors];
    await writeStoreFile(ownerScopeId, data);
    res.status(201).json({ competitor });
  } catch (err) {
    console.error('Failed to add competitor:', err);
    res.status(500).json({ error: '新增競品資料失敗。' });
  }
});

app.put('/api/businesses/:businessId/competitors/:id', async (req, res) => {
  try {
    const ownerScopeId = getOwnerScopeId(req);
    const businessId = safeString(req.params.businessId, 80);
    const id = safeString(req.params.id, 80);
    const body = req.body ?? {};
    const name = safeString(body.name, 80);
    if (!name) {
      res.status(400).json({ error: '請輸入競爭店家名稱。' });
      return;
    }

    const data = await readStoreFile(ownerScopeId);
    const idx = findBusinessIndex(data, businessId);
    if (idx === -1) {
      res.status(404).json({ error: '找不到指定的店家資料。' });
      return;
    }

    const compIdx = data.businesses[idx].competitors.findIndex((c) => c.id === id);
    if (compIdx === -1) {
      res.status(404).json({ error: '找不到指定的競品資料。' });
      return;
    }

    const updated: Competitor = {
      id,
      businessId,
      name,
      district: safeString(body.district, 80),
      hotpotStyle: safeString(body.hotpotStyle, 60),
      specialty: safeString(body.specialty, 200),
      keyProducts: safeString(body.keyProducts, 200),
      priceRange: safeString(body.priceRange, 60),
      promotions: safeString(body.promotions, 200),
      notes: safeString(body.notes, 300),
      updatedAt: new Date().toISOString(),
      isSample: false,
    };

    data.businesses[idx].competitors[compIdx] = updated;
    await writeStoreFile(ownerScopeId, data);
    res.json({ competitor: updated });
  } catch (err) {
    console.error('Failed to update competitor:', err);
    res.status(500).json({ error: '更新競品資料失敗。' });
  }
});

app.delete('/api/businesses/:businessId/competitors/:id', async (req, res) => {
  try {
    const ownerScopeId = getOwnerScopeId(req);
    const businessId = safeString(req.params.businessId, 80);
    const id = safeString(req.params.id, 80);
    const data = await readStoreFile(ownerScopeId);
    const idx = findBusinessIndex(data, businessId);
    if (idx === -1) {
      res.status(404).json({ error: '找不到指定的店家資料。' });
      return;
    }

    const before = data.businesses[idx].competitors.length;
    data.businesses[idx].competitors = data.businesses[idx].competitors.filter((c) => c.id !== id);
    if (data.businesses[idx].competitors.length === before) {
      res.status(404).json({ error: '找不到指定的競品資料。' });
      return;
    }
    await writeStoreFile(ownerScopeId, data);
    res.json({ ok: true });
  } catch (err) {
    console.error('Failed to delete competitor:', err);
    res.status(500).json({ error: '刪除競品資料失敗。' });
  }
});

// AI Market analysis scoped strictly to businessId
app.post('/api/businesses/:businessId/market/analyze', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: '尚未設定 GEMINI_API_KEY，無法使用 AI 整理市場觀察。',
    });
    return;
  }

  try {
    const ownerScopeId = getOwnerScopeId(req);
    const businessId = safeString(req.params.businessId, 80);
    const data = await readStoreFile(ownerScopeId);
    const idx = findBusinessIndex(data, businessId);
    if (idx === -1) {
      res.status(404).json({ error: '找不到指定的店家資料。' });
      return;
    }

    const biz = data.businesses[idx];
    if (biz.competitors.length === 0) {
      res.status(400).json({ error: '此店家尚未新增任何競品資料。' });
      return;
    }

    const compText = biz.competitors
      .map(
        (c, i) =>
          `${i + 1}. ${c.name}（${c.district || '地區尚未提供'}）｜型態：${c.hotpotStyle || '未填'}｜價格：${c.priceRange || '未填'}｜特色：${c.specialty || '未填'}｜主打：${c.keyProducts || '未填'}｜促銷：${c.promotions || '無'}｜備註：${c.notes || '無'}`,
      )
      .join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction:
        '你是一位台灣火鍋產業市場策略顧問，只能根據「目前選擇的店家資料」與「手動輸入的競品資料」進行客觀整理，切勿捏造即時爬蟲數據或未提供的本店特色。請全程使用繁體中文。',
      input: `${formatStoreContextForAi(biz.store)}\n\n競品清單：\n${compText}`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            observation: { type: 'string' },
            opportunities: { type: 'array', items: { type: 'string' } },
            risks: { type: 'array', items: { type: 'string' } },
            suggestedPositioning: { type: 'string' },
          },
          required: ['observation', 'opportunities', 'risks', 'suggestedPositioning'],
        },
      },
    });

    const rawJson = interaction.output_text?.trim();
    if (!rawJson) throw new Error('Empty model response');
    const parsed = JSON.parse(rawJson) as {
      observation: string;
      opportunities: string[];
      risks: string[];
      suggestedPositioning: string;
    };

    const summary: MarketSummary = {
      observation: safeString(parsed.observation, 600),
      opportunities: safeStringArray(parsed.opportunities, 5, 220),
      risks: safeStringArray(parsed.risks, 5, 220),
      suggestedPositioning: safeString(parsed.suggestedPositioning, 400),
      updatedAt: new Date().toISOString(),
      source: 'ai',
    };

    biz.marketSummary = summary;
    await writeStoreFile(ownerScopeId, data);
    res.json({ marketSummary: summary });
  } catch (err) {
    console.error('Market analysis error:', err);
    const info = parseAiErrorMessage(err);
    res.status(info.status).json({ error: info.message });
  }
});

// AI Marketing Advisor scoped strictly to businessId
app.post('/api/businesses/:businessId/advisor/generate', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: '尚未設定 GEMINI_API_KEY，無法即時生成新的 AI 行銷策略。',
    });
    return;
  }

  try {
    const ownerScopeId = getOwnerScopeId(req);
    const businessId = safeString(req.params.businessId, 80);
    const data = await readStoreFile(ownerScopeId);
    const idx = findBusinessIndex(data, businessId);
    if (idx === -1) {
      res.status(404).json({ error: '找不到指定的店家資料。' });
      return;
    }

    const biz = data.businesses[idx];
    const goalId = safeString(req.body?.goalId, 40) as MarketingGoalId;
    if (!VALID_GOALS.has(goalId)) {
      res.status(400).json({ error: '請選擇有效的行銷目標。' });
      return;
    }

    const extraContext = safeString(req.body?.extraContext, 500);
    const budgetPreference = safeString(req.body?.budgetPreference, 80) || '低成本優先（免大型廣告預算）';
    const includeReviews = req.body?.includeReviews !== false;
    const includeMarket = req.body?.includeMarket !== false;
    const goalInfo = MARKETING_GOALS.find((g) => g.id === goalId);
    const missingFields = buildMissingStoreInfoList(biz.store);

    const compSummary = includeMarket
      ? biz.competitors
          .slice(0, 8)
          .map((c) => `${c.name}（${c.priceRange || '價格未填'}，特色：${c.specialty || '未填'}，促銷：${c.promotions || '無'}）`)
          .join('；')
      : '';

    const reviewBrief = includeReviews
      ? biz.reviews
          .slice(0, 12)
          .map((r) => `[${r.rating}星] ${r.content.slice(0, 90)}`)
          .join('\n')
      : '';

    const basisParts = [
      `${biz.store.name}${biz.store.branchName ? `（${biz.store.branchName}）` : ''}`,
      biz.store.averageSpend > 0 ? `均消 NT$${biz.store.averageSpend}` : '',
      biz.store.broths.length > 0 ? `湯底 ${biz.store.broths.length} 種` : '',
      includeReviews ? `評論 ${biz.reviews.length} 則` : '',
      includeMarket ? `競品 ${biz.competitors.length} 家` : '',
    ].filter(Boolean);

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction:
        '你是一位專精台灣火鍋店的資深行銷顧問，請全部使用繁體中文。你必須嚴格只使用本次提供的「目前店家資料」提出策略，絕對不可虛構店名、地址、湯底、營業時間、價格或顧客評論。若資料欄位標示為「尚未提供」，請在 missingInfoNotes 清楚列出並建議老闆補充，切勿自行編造內容！',
      input: [
        `行銷目標：${goalInfo?.label ?? goalId}（${goalInfo?.description ?? ''}）`,
        `預算條件：${budgetPreference}`,
        formatStoreContextForAi(biz.store),
        `補充條件：${extraContext || biz.store.customGoalNote || '無'}`,
        includeMarket ? `手動輸入競品：${compSummary || '尚無競品資料'}` : '本次未納入競品比較資料',
        includeReviews ? `顧客評論資料：\n${reviewBrief || '尚無顧客評論資料'}` : '本次未納入顧客評論資料',
      ].join('\n\n'),
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            headline: { type: 'string' },
            missingInfoNotes: { type: 'array', items: { type: 'string' } },
            problemAnalysis: { type: 'array', items: { type: 'string' } },
            storeStrengths: { type: 'array', items: { type: 'string' } },
            marketOpportunities: { type: 'array', items: { type: 'string' } },
            coreStrategies: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  description: { type: 'string' },
                  channel: { type: 'string' },
                  budgetLevel: { type: 'string' },
                },
                required: ['title', 'description', 'channel', 'budgetLevel'],
              },
            },
            executionSteps: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  phase: { type: 'string' },
                  task: { type: 'string' },
                  owner: { type: 'string' },
                  timing: { type: 'string' },
                },
                required: ['phase', 'task', 'owner', 'timing'],
              },
            },
            kpis: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  metric: { type: 'string' },
                  baseline: { type: 'string' },
                  target: { type: 'string' },
                  timeframe: { type: 'string' },
                },
                required: ['metric', 'baseline', 'target', 'timeframe'],
              },
            },
          },
          required: [
            'headline',
            'missingInfoNotes',
            'problemAnalysis',
            'storeStrengths',
            'marketOpportunities',
            'coreStrategies',
            'executionSteps',
            'kpis',
          ],
        },
      },
    });

    const rawJson = interaction.output_text?.trim();
    if (!rawJson) throw new Error('Empty model response');
    const parsed = JSON.parse(rawJson) as Partial<AdvisorStrategy>;

    const aiMissing = safeStringArray(parsed.missingInfoNotes, 6, 160);
    const mergedMissingNotes =
      aiMissing.length > 0
        ? aiMissing
        : missingFields.length > 0
          ? [`以下欄位目前尚未提供，建議補充以提升策略精準度：${missingFields.join('、')}。`]
          : [];

    const strategy: AdvisorStrategy = {
      goalId,
      goalLabel: goalInfo?.label ?? goalId,
      headline: safeString(parsed.headline, 200),
      storeBasisSummary: basisParts.join(' · '),
      budgetPreference,
      missingInfoNotes: mergedMissingNotes,
      problemAnalysis: safeStringArray(parsed.problemAnalysis, 5, 220),
      storeStrengths: safeStringArray(parsed.storeStrengths, 5, 220),
      marketOpportunities: safeStringArray(parsed.marketOpportunities, 5, 220),
      coreStrategies: (Array.isArray(parsed.coreStrategies) ? parsed.coreStrategies : [])
        .slice(0, 4)
        .map((s) => ({
          title: safeString(s?.title, 100),
          description: safeString(s?.description, 320),
          channel: safeString(s?.channel, 100),
          budgetLevel: safeString(s?.budgetLevel, 80),
        })),
      executionSteps: (Array.isArray(parsed.executionSteps) ? parsed.executionSteps : [])
        .slice(0, 6)
        .map((step) => ({
          phase: safeString(step?.phase, 50),
          task: safeString(step?.task, 200),
          owner: safeString(step?.owner, 50),
          timing: safeString(step?.timing, 50),
        })),
      kpis: (Array.isArray(parsed.kpis) ? parsed.kpis : []).slice(0, 5).map((k) => ({
        metric: safeString(k?.metric, 100),
        baseline: safeString(k?.baseline, 80),
        target: safeString(k?.target, 80),
        timeframe: safeString(k?.timeframe, 60),
      })),
      generatedAt: new Date().toISOString(),
      source: 'ai',
    };

    biz.advisorStrategies[goalId] = strategy;
    biz.store.currentGoalId = goalId;
    await writeStoreFile(ownerScopeId, data);
    res.json({ strategy });
  } catch (err) {
    console.error('Advisor generate error:', err);
    const info = parseAiErrorMessage(err);
    res.status(info.status).json({ error: info.message });
  }
});

// Save edited content draft scoped to businessId
app.put('/api/businesses/:businessId/content/:platform', async (req, res) => {
  try {
    const ownerScopeId = getOwnerScopeId(req);
    const businessId = safeString(req.params.businessId, 80);
    const platform = safeString(req.params.platform, 20) as SocialPlatform;
    if (!VALID_PLATFORMS.has(platform)) {
      res.status(400).json({ error: '無效的社群平台。' });
      return;
    }

    const data = await readStoreFile(ownerScopeId);
    const idx = findBusinessIndex(data, businessId);
    if (idx === -1) {
      res.status(404).json({ error: '找不到指定的店家資料。' });
      return;
    }

    const body = req.body ?? {};
    const existing = data.businesses[idx].contentDrafts[platform];

    const updated: ContentDraft = {
      platform,
      platformLabel: PLATFORM_META[platform].label,
      topic: safeString(body.topic, 160) || existing?.topic || '',
      tone: safeString(body.tone, 80) || existing?.tone || '親切有溫度',
      sourceStrategyTitle: safeString(body.sourceStrategyTitle, 140) || existing?.sourceStrategyTitle,
      sourceGoalLabel: safeString(body.sourceGoalLabel, 80) || existing?.sourceGoalLabel,
      headline: safeString(body.headline, 220),
      caption: safeString(body.caption, 2500),
      hashtags: safeStringArray(body.hashtags, 20, 40).map((tag) =>
        tag.startsWith('#') ? tag : `#${tag}`,
      ),
      videoScript: {
        durationSec: Math.round(safeNumber(body.videoScript?.durationSec, 20, 5, 180)),
        hook: safeString(body.videoScript?.hook, 300),
        scenes: safeStringArray(body.videoScript?.scenes, 8, 250),
        voiceoverTip: safeString(body.videoScript?.voiceoverTip, 260),
      },
      cta: safeString(body.cta, 260),
      missingInfoNote: safeString(body.missingInfoNote, 300) || existing?.missingInfoNote,
      updatedAt: new Date().toISOString(),
      source: existing?.source ?? 'user',
    };

    data.businesses[idx].contentDrafts[platform] = updated;
    await writeStoreFile(ownerScopeId, data);
    res.json({ draft: updated });
  } catch (err) {
    console.error('Failed to save content draft:', err);
    res.status(500).json({ error: '儲存文案失敗。' });
  }
});

// Regenerate social content draft & video script scoped strictly to businessId
app.post('/api/businesses/:businessId/content/regenerate', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: '尚未設定 GEMINI_API_KEY，無法呼叫 AI 重新生成貼文。您仍可直接手動編輯與複製內容。',
    });
    return;
  }

  try {
    const ownerScopeId = getOwnerScopeId(req);
    const businessId = safeString(req.params.businessId, 80);
    const data = await readStoreFile(ownerScopeId);
    const idx = findBusinessIndex(data, businessId);
    if (idx === -1) {
      res.status(404).json({ error: '找不到指定的店家資料。' });
      return;
    }

    const biz = data.businesses[idx];
    const platform = safeString(req.body?.platform, 20) as SocialPlatform;
    if (!VALID_PLATFORMS.has(platform)) {
      res.status(400).json({ error: '無效的社群平台。' });
      return;
    }

    const topic = safeString(req.body?.topic, 200);
    const tone = safeString(req.body?.tone, 100);
    const sourceGoalLabel = safeString(req.body?.sourceGoalLabel, 80);
    const sourceStrategyTitle = safeString(req.body?.sourceStrategyTitle, 140);
    const sourceStrategyDescription = safeString(req.body?.sourceStrategyDescription, 420);
    const targetChannel = safeString(req.body?.targetChannel, 120);
    const videoDurationTarget = Math.round(safeNumber(req.body?.videoDurationTarget, 20, 10, 60));

    const meta = PLATFORM_META[platform];
    const missingFields = buildMissingStoreInfoList(biz.store);

    const strategyBlock = sourceStrategyTitle
      ? [
          `【要轉換的行銷策略】`,
          `行銷目標：${sourceGoalLabel || '未指定'}`,
          `核心策略：${sourceStrategyTitle}`,
          `策略內容：${sourceStrategyDescription || '無'}`,
          targetChannel ? `建議管道：${targetChannel}` : '',
        ]
          .filter(Boolean)
          .join('\n')
      : '';

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction:
        '你是一位擅長經營台灣餐飲社群的文案總監。只能依據本次提供的「目前店家資料」撰寫自然的繁體中文社群貼文與手機直拍短影音腳本。絕對不可編造未提供的地址、電話、營業時間、招牌湯底或顧客評論；若關鍵資訊不足，請於文案保留占位提示或寫入 missingInfoNote 提醒老闆補充。',
      input: [
        `發布平台：${meta.label}（${meta.audienceHint}）`,
        formatStoreContextForAi(biz.store),
        strategyBlock,
        `貼文主題：${topic || sourceStrategyTitle || `介紹 ${biz.store.name}`}`,
        `語氣風格：${tone || '親切有溫度、讓客人一眼想訂位'}`,
        `短影音建議目標秒數：約 ${videoDurationTarget} 秒`,
      ]
        .filter(Boolean)
        .join('\n\n'),
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            headline: { type: 'string' },
            caption: { type: 'string' },
            hashtags: { type: 'array', items: { type: 'string' } },
            videoScript: {
              type: 'object',
              properties: {
                durationSec: { type: 'integer' },
                hook: { type: 'string' },
                scenes: { type: 'array', items: { type: 'string' } },
                voiceoverTip: { type: 'string' },
              },
              required: ['durationSec', 'hook', 'scenes', 'voiceoverTip'],
            },
            cta: { type: 'string' },
            missingInfoNote: { type: 'string' },
          },
          required: ['headline', 'caption', 'hashtags', 'videoScript', 'cta', 'missingInfoNote'],
        },
      },
    });

    const rawJson = interaction.output_text?.trim();
    if (!rawJson) throw new Error('Empty model response');
    const parsed = JSON.parse(rawJson) as {
      headline: string;
      caption: string;
      hashtags: string[];
      videoScript: { durationSec: number; hook: string; scenes: string[]; voiceoverTip?: string };
      cta: string;
      missingInfoNote?: string;
    };

    const draft: ContentDraft = {
      platform,
      platformLabel: meta.label,
      topic: topic || sourceStrategyTitle || `介紹 ${biz.store.name}`,
      tone: tone || '親切有溫度',
      sourceStrategyTitle: sourceStrategyTitle || undefined,
      sourceGoalLabel: sourceGoalLabel || undefined,
      headline: safeString(parsed.headline, 220),
      caption: safeString(parsed.caption, 2500),
      hashtags: safeStringArray(parsed.hashtags, 12, 40).map((t) =>
        t.startsWith('#') ? t : `#${t}`,
      ),
      videoScript: {
        durationSec: Math.round(
          safeNumber(parsed.videoScript?.durationSec, videoDurationTarget, 8, 90),
        ),
        hook: safeString(parsed.videoScript?.hook, 300),
        scenes: safeStringArray(parsed.videoScript?.scenes, 7, 260),
        voiceoverTip: safeString(parsed.videoScript?.voiceoverTip, 260),
      },
      cta: safeString(parsed.cta, 260),
      missingInfoNote:
        safeString(parsed.missingInfoNote, 300) ||
        (missingFields.length > 0
          ? `目前尚未提供：${missingFields.join('、')}，發布前建議補充確認。`
          : ''),
      updatedAt: new Date().toISOString(),
      source: 'ai',
    };

    biz.contentDrafts[platform] = draft;
    await writeStoreFile(ownerScopeId, data);
    res.json({ draft });
  } catch (err) {
    console.error('Content regenerate error:', err);
    const info = parseAiErrorMessage(err);
    res.status(info.status).json({ error: info.message });
  }
});

async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`HotPot AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server boot failed:', err);
  process.exit(1);
});
