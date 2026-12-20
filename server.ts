import 'dotenv/config';
import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';
import { createSeedWorkspace } from './server/seedData.ts';
import type {
  AdvisorStrategy,
  Competitor,
  ContentDraft,
  CustomerReview,
  DimensionScores,
  MarketingGoalId,
  MarketSummary,
  MenuItem,
  ReviewAnalysisSummary,
  SocialPlatform,
  StoreProfile,
  WorkspaceData,
} from './src/types.ts';
import { MARKETING_GOALS, PLATFORM_META } from './src/types.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.resolve(DATA_DIR, 'hotpot_store.json');

if (!DATA_FILE.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid storage path configuration.');
}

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

function safeString(value: unknown, maxLen = 500): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function safeStringArray(value: unknown, maxItems = 20, maxLen = 120): string[] {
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

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

async function readWorkspace(): Promise<WorkspaceData> {
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as WorkspaceData;
    parsed.aiConfigured = isAiConfigured();
    if (parsed.reviewAnalysis) {
      if (typeof parsed.reviewAnalysis.sentimentInsight !== 'string') {
        parsed.reviewAnalysis.sentimentInsight = '';
      }
      if (!Array.isArray(parsed.reviewAnalysis.topics)) {
        parsed.reviewAnalysis.topics = [];
      }
    }
    return parsed;
  } catch {
    const seeded = createSeedWorkspace(isAiConfigured());
    await writeWorkspace(seeded);
    return seeded;
  }
}

async function writeWorkspace(data: WorkspaceData): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const toSave: WorkspaceData = {
    ...data,
    aiConfigured: isAiConfigured(),
  };
  const tempPath = path.resolve(DATA_DIR, `hotpot_store.${Date.now()}.tmp`);
  if (!tempPath.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid temp storage path.');
  }
  await fs.writeFile(tempPath, JSON.stringify(toSave, null, 2), 'utf-8');
  await fs.rename(tempPath, DATA_FILE);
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
    { key: 'price', keywords: ['價', '貴', '便宜', 'cp', '划算', '預算', '貴', '費用', '元', '優惠'] },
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

function parseAiErrorMessage(error: unknown): { status: number; message: string } {
  const rawMessage = error instanceof Error ? error.message : String(error ?? '');
  if (rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('PERMISSION_DENIED') || rawMessage.includes('403')) {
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
  res.json({ ok: true, aiConfigured: isAiConfigured() });
});

// Get entire workspace state
app.get('/api/workspace', async (_req, res) => {
  try {
    const data = await readWorkspace();
    res.json(data);
  } catch (err) {
    console.error('Failed to read workspace:', err);
    res.status(500).json({ error: '讀取資料失敗，請重新整理頁面。' });
  }
});

// Save store profile
app.put('/api/store', async (req, res) => {
  try {
    const body = req.body ?? {};
    const name = safeString(body.name, 100);
    if (!name) {
      res.status(400).json({ error: '請輸入店家名稱。' });
      return;
    }

    const goalCandidate = safeString(body.currentGoalId, 40) as MarketingGoalId;
    const currentGoalId: MarketingGoalId = VALID_GOALS.has(goalCandidate)
      ? goalCandidate
      : 'weekday_boost';

    const rawMenu = Array.isArray(body.menuItems) ? body.menuItems : [];
    const menuItems: MenuItem[] = rawMenu
      .slice(0, 60)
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

    const workspace = await readWorkspace();
    const updatedStore: StoreProfile = {
      name,
      branchName: safeString(body.branchName, 60),
      address: safeString(body.address, 200),
      phone: safeString(body.phone, 40),
      businessHours: safeString(body.businessHours, 200),
      hotpotTypes: safeStringArray(body.hotpotTypes, 12, 40),
      broths: safeStringArray(body.broths, 20, 40),
      features: safeStringArray(body.features, 12, 160),
      averageSpend: safeNumber(body.averageSpend, 0, 0, 20000),
      seatCount: safeNumber(body.seatCount, 0, 0, 1000),
      targetAudience: safeString(body.targetAudience, 400),
      currentGoalId,
      customGoalNote: safeString(body.customGoalNote, 400),
      menuItems,
      updatedAt: new Date().toISOString(),
      isSample: false,
    };

    workspace.store = updatedStore;
    await writeWorkspace(workspace);
    res.json({ store: updatedStore });
  } catch (err) {
    console.error('Failed to update store:', err);
    res.status(500).json({ error: '儲存店家資料失敗。' });
  }
});

// Add single review
app.post('/api/reviews', async (req, res) => {
  try {
    const body = req.body ?? {};
    const content = safeString(body.content, 1500);
    if (!content) {
      res.status(400).json({ error: '請輸入評論內容。' });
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

    const workspace = await readWorkspace();
    workspace.reviews = [newReview, ...workspace.reviews];
    await writeWorkspace(workspace);
    res.status(201).json({ review: newReview });
  } catch (err) {
    console.error('Failed to add review:', err);
    res.status(500).json({ error: '新增評論失敗。' });
  }
});

// Bulk import reviews from parsed CSV rows
app.post('/api/reviews/import-csv', async (req, res) => {
  try {
    const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
    if (rows.length === 0) {
      res.status(400).json({ error: 'CSV 檔案中沒有可匯入的評論資料。' });
      return;
    }
    if (rows.length > 200) {
      res.status(400).json({ error: '單次 CSV 匯入上限為 200 筆評論。' });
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

    const workspace = await readWorkspace();
    workspace.reviews = [...imported, ...workspace.reviews];
    await writeWorkspace(workspace);
    res.status(201).json({ importedCount: imported.length, reviews: imported });
  } catch (err) {
    console.error('Failed to import CSV reviews:', err);
    res.status(500).json({ error: '匯入 CSV 評論失敗。' });
  }
});

// Delete review
app.delete('/api/reviews/:id', async (req, res) => {
  try {
    const id = safeString(req.params.id, 80);
    const workspace = await readWorkspace();
    const before = workspace.reviews.length;
    workspace.reviews = workspace.reviews.filter((r) => r.id !== id);
    if (workspace.reviews.length === before) {
      res.status(404).json({ error: '找不到指定的評論。' });
      return;
    }
    await writeWorkspace(workspace);
    res.json({ ok: true });
  } catch (err) {
    console.error('Failed to delete review:', err);
    res.status(500).json({ error: '刪除評論失敗。' });
  }
});

// AI Analyze reviews across 6 dimensions
app.post('/api/reviews/analyze', async (_req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: '尚未設定 GEMINI_API_KEY，無法呼叫 AI 深度評論分析。目前仍可查看系統依評論資料計算的統計分數與既有範例分析。請在 AI Studio 的 Settings > Secrets 面板加入金鑰後再試。',
    });
    return;
  }

  try {
    const workspace = await readWorkspace();
    if (workspace.reviews.length === 0) {
      res.status(400).json({ error: '目前沒有評論可供分析，請先新增或匯入評論。' });
      return;
    }

    const reviewSnippet = workspace.reviews
      .slice(0, 40)
      .map((r, i) => `${i + 1}. [${r.rating}星][${r.date}] ${r.content}`)
      .join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction:
        '你是一位資深台灣火鍋店餐飲營運顧問，請全部使用繁體中文回答，語氣清楚務實、讓不懂科技的火鍋店老闆也能馬上照做。分析需涵蓋整體情緒脈絡、主題聚類（湯底、肉品、服務、環境、價格、附餐回訪等）以及六大面向表現。',
      input: `店家名稱：${workspace.store.name}（${workspace.store.branchName}）\n請根據以下顧客評論產出情緒與主題分析報告：\n${reviewSnippet}`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summaryText: { type: 'string', description: '2 到 3 句的整體評論總結' },
            sentimentInsight: { type: 'string', description: '說明正、中、負評情緒成因與轉換空間' },
            topics: {
              type: 'array',
              description: '3 到 6 個最常出現的評論主題',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  count: { type: 'integer' },
                  sentiment: { type: 'string', description: 'positive, mixed, or negative' },
                  summary: { type: 'string' },
                  keywords: { type: 'array', items: { type: 'string' } },
                  representativeQuote: { type: 'string' },
                },
                required: ['name', 'count', 'sentiment', 'summary', 'keywords', 'representativeQuote'],
              },
            },
            strengths: {
              type: 'array',
              items: { type: 'string' },
              description: '3 到 4 點顧客最滿意的優勢',
            },
            painPoints: {
              type: 'array',
              items: { type: 'string' },
              description: '3 到 4 點需要改善的問題或價格/服務猶豫點',
            },
            recommendedActions: {
              type: 'array',
              items: { type: 'string' },
              description: '3 到 4 點立即可執行的改善或行銷動作',
            },
          },
          required: ['summaryText', 'sentimentInsight', 'topics', 'strengths', 'painPoints', 'recommendedActions'],
        },
      },
    });

    const rawJson = interaction.output_text?.trim();
    if (!rawJson) {
      throw new Error('Empty model response');
    }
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

    const normalizedTopics = (Array.isArray(parsed.topics) ? parsed.topics : [])
      .slice(0, 6)
      .map((t) => {
        const sent =
          t?.sentiment === 'positive' || t?.sentiment === 'negative' ? t.sentiment : 'mixed';
        return {
          name: safeString(t?.name, 40) || '其他討論',
          count: Math.round(safeNumber(t?.count, 1, 1, workspace.reviews.length)),
          sentiment: sent as 'positive' | 'mixed' | 'negative',
          summary: safeString(t?.summary, 200),
          keywords: safeStringArray(t?.keywords, 5, 24),
          representativeQuote: safeString(t?.representativeQuote, 140),
        };
      });

    const summary: ReviewAnalysisSummary = {
      summaryText: safeString(parsed.summaryText, 600),
      sentimentInsight: safeString(parsed.sentimentInsight, 400),
      topics: normalizedTopics,
      strengths: safeStringArray(parsed.strengths, 5, 220),
      painPoints: safeStringArray(parsed.painPoints, 5, 220),
      recommendedActions: safeStringArray(parsed.recommendedActions, 5, 220),
      analyzedAt: new Date().toISOString(),
      source: 'ai',
    };

    workspace.reviewAnalysis = summary;
    await writeWorkspace(workspace);
    res.json({ reviewAnalysis: summary });
  } catch (err) {
    console.error('Review analysis error:', err);
    const info = parseAiErrorMessage(err);
    res.status(info.status).json({ error: info.message });
  }
});

// Competitor CRUD
app.post('/api/competitors', async (req, res) => {
  try {
    const body = req.body ?? {};
    const name = safeString(body.name, 80);
    if (!name) {
      res.status(400).json({ error: '請輸入競爭店家名稱。' });
      return;
    }

    const competitor: Competitor = {
      id: makeId('comp'),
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

    const workspace = await readWorkspace();
    workspace.competitors = [competitor, ...workspace.competitors];
    await writeWorkspace(workspace);
    res.status(201).json({ competitor });
  } catch (err) {
    console.error('Failed to add competitor:', err);
    res.status(500).json({ error: '新增競品資料失敗。' });
  }
});

app.put('/api/competitors/:id', async (req, res) => {
  try {
    const id = safeString(req.params.id, 80);
    const body = req.body ?? {};
    const name = safeString(body.name, 80);
    if (!name) {
      res.status(400).json({ error: '請輸入競爭店家名稱。' });
      return;
    }

    const workspace = await readWorkspace();
    const index = workspace.competitors.findIndex((c) => c.id === id);
    if (index === -1) {
      res.status(404).json({ error: '找不到指定的競品資料。' });
      return;
    }

    const updated: Competitor = {
      id,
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

    workspace.competitors[index] = updated;
    await writeWorkspace(workspace);
    res.json({ competitor: updated });
  } catch (err) {
    console.error('Failed to update competitor:', err);
    res.status(500).json({ error: '更新競品資料失敗。' });
  }
});

app.delete('/api/competitors/:id', async (req, res) => {
  try {
    const id = safeString(req.params.id, 80);
    const workspace = await readWorkspace();
    const before = workspace.competitors.length;
    workspace.competitors = workspace.competitors.filter((c) => c.id !== id);
    if (workspace.competitors.length === before) {
      res.status(404).json({ error: '找不到指定的競品資料。' });
      return;
    }
    await writeWorkspace(workspace);
    res.json({ ok: true });
  } catch (err) {
    console.error('Failed to delete competitor:', err);
    res.status(500).json({ error: '刪除競品資料失敗。' });
  }
});

// AI Market Summary generation (based strictly on user-entered competitors)
app.post('/api/market/analyze', async (_req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: '尚未設定 GEMINI_API_KEY，無法使用 AI 整理市場觀察。您可以繼續新增或編輯競品資料，或在 Settings > Secrets 設定金鑰。',
    });
    return;
  }

  try {
    const workspace = await readWorkspace();
    if (workspace.competitors.length === 0) {
      res.status(400).json({ error: '請先至少新增一家競爭店家資料。' });
      return;
    }

    const compText = workspace.competitors
      .map(
        (c, i) =>
          `${i + 1}. ${c.name}（${c.district}）｜型態：${c.hotpotStyle}｜價格：${c.priceRange}｜特色：${c.specialty}｜主打：${c.keyProducts}｜促銷：${c.promotions}｜備註：${c.notes}`,
      )
      .join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction:
        '你是一位台灣火鍋產業市場策略顧問，只能根據老闆提供的「本店資料」與「手動輸入的競品資料」進行客觀整理，切勿捏造即時網路爬蟲數據。請全程使用繁體中文。',
      input: `本店：${workspace.store.name}，均消 NT$${workspace.store.averageSpend}，特色：${workspace.store.features.join('；')}\n競品清單：\n${compText}`,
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

    workspace.marketSummary = summary;
    await writeWorkspace(workspace);
    res.json({ marketSummary: summary });
  } catch (err) {
    console.error('Market analysis error:', err);
    const info = parseAiErrorMessage(err);
    res.status(info.status).json({ error: info.message });
  }
});

// AI Marketing Advisor generation
app.post('/api/advisor/generate', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: '尚未設定 GEMINI_API_KEY，無法即時生成新的 AI 行銷策略。您可以先檢視各目標的範例策略，或在 Settings > Secrets 設定金鑰後重新產生。',
    });
    return;
  }

  try {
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
    const workspace = await readWorkspace();

    const signatureMenu = workspace.store.menuItems
      .filter((m) => m.isSignature)
      .slice(0, 6)
      .map((m) => `${m.name}（NT$${m.price}）`)
      .join('、');

    const compSummary = includeMarket
      ? workspace.competitors
          .slice(0, 8)
          .map((c) => `${c.name}（${c.priceRange}，特色：${c.specialty || '無'}，促銷：${c.promotions || '無'}）`)
          .join('；')
      : '';

    const reviewBrief = includeReviews
      ? workspace.reviews
          .slice(0, 12)
          .map((r) => `[${r.rating}星] ${r.content.slice(0, 90)}`)
          .join('\n')
      : '';

    const basisParts = [
      `${workspace.store.name}（均消 NT$${workspace.store.averageSpend}／${workspace.store.seatCount} 席）`,
      `湯底 ${workspace.store.broths.length} 種`,
      signatureMenu ? `招牌品項 ${workspace.store.menuItems.filter((m) => m.isSignature).length} 項` : '',
      includeReviews ? `評論 ${workspace.reviews.length} 則` : '',
      includeMarket ? `競品 ${workspace.competitors.length} 家` : '',
    ].filter(Boolean);

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction:
        '你是一位專精台灣火鍋店的資深行銷顧問，請嚴格根據老闆提供的「店家實際資料」（菜色、價格、客群、營業時間與已選評論/競品）提出可執行的繁體中文行銷策略。切勿套用空泛口號，每個策略都要具體提及本店湯底或菜單亮點。',
      input: [
        `行銷目標：${goalInfo?.label ?? goalId}（${goalInfo?.description ?? ''}）`,
        `預算條件：${budgetPreference}`,
        `本店資料：${workspace.store.name}（${workspace.store.branchName}），地址 ${workspace.store.address}，營業時間 ${workspace.store.businessHours}，均消 NT$${workspace.store.averageSpend}，座位 ${workspace.store.seatCount} 席`,
        `火鍋型態：${workspace.store.hotpotTypes.join('、')}`,
        `主打湯底：${workspace.store.broths.join('、')}`,
        `招牌菜單：${signatureMenu || '尚未標記招牌'}`,
        `店家特色：${workspace.store.features.join('；')}`,
        `目標客群：${workspace.store.targetAudience}`,
        `補充條件：${extraContext || workspace.store.customGoalNote || '無'}`,
        includeMarket ? `手動輸入競品：${compSummary || '尚無'}` : '本次未納入競品比較資料',
        includeReviews ? `顧客評論摘要：\n${reviewBrief || '尚無'}` : '本次未納入顧客評論資料',
      ].join('\n'),
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            headline: { type: 'string' },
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

    const strategy: AdvisorStrategy = {
      goalId,
      goalLabel: goalInfo?.label ?? goalId,
      headline: safeString(parsed.headline, 200),
      storeBasisSummary: basisParts.join(' · '),
      budgetPreference,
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

    workspace.advisorStrategies[goalId] = strategy;
    workspace.store.currentGoalId = goalId;
    await writeWorkspace(workspace);
    res.json({ strategy });
  } catch (err) {
    console.error('Advisor generate error:', err);
    const info = parseAiErrorMessage(err);
    res.status(info.status).json({ error: info.message });
  }
});

// Save edited content draft
app.put('/api/content/:platform', async (req, res) => {
  try {
    const platform = safeString(req.params.platform, 20) as SocialPlatform;
    if (!VALID_PLATFORMS.has(platform)) {
      res.status(400).json({ error: '無效的社群平台。' });
      return;
    }

    const body = req.body ?? {};
    const workspace = await readWorkspace();
    const existing = workspace.contentDrafts[platform];

    const updated: ContentDraft = {
      platform,
      platformLabel: PLATFORM_META[platform].label,
      topic: safeString(body.topic, 160) || existing.topic,
      tone: safeString(body.tone, 80) || existing.tone,
      sourceStrategyTitle: safeString(body.sourceStrategyTitle, 140) || existing.sourceStrategyTitle,
      sourceGoalLabel: safeString(body.sourceGoalLabel, 80) || existing.sourceGoalLabel,
      headline: safeString(body.headline, 220),
      caption: safeString(body.caption, 2500),
      hashtags: safeStringArray(body.hashtags, 20, 40).map((tag) =>
        tag.startsWith('#') ? tag : `#${tag}`,
      ),
      videoScript: {
        durationSec: Math.round(safeNumber(body.videoScript?.durationSec, 15, 5, 180)),
        hook: safeString(body.videoScript?.hook, 300),
        scenes: safeStringArray(body.videoScript?.scenes, 8, 250),
        voiceoverTip: safeString(body.videoScript?.voiceoverTip, 260) || existing.videoScript?.voiceoverTip,
      },
      cta: safeString(body.cta, 260),
      updatedAt: new Date().toISOString(),
      source: existing.source,
    };

    workspace.contentDrafts[platform] = updated;
    await writeWorkspace(workspace);
    res.json({ draft: updated });
  } catch (err) {
    console.error('Failed to save content draft:', err);
    res.status(500).json({ error: '儲存文案失敗。' });
  }
});

// Regenerate social content draft with Gemini
app.post('/api/content/regenerate', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: '尚未設定 GEMINI_API_KEY，無法呼叫 AI 重新生成貼文。您仍可直接編輯、複製與儲存目前文案，或在 Settings > Secrets 設定金鑰後重新生成。',
    });
    return;
  }

  try {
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

    const workspace = await readWorkspace();
    const meta = PLATFORM_META[platform];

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
        '你是一位擅長經營台灣餐飲社群的文案總監，請將行銷策略精準轉換成自然道地的繁體中文「社群貼文」與「手機直拍短影音腳本」，切勿過度誇大或寫出虛假評價。',
      input: [
        `發布平台：${meta.label}（${meta.audienceHint}）`,
        `店家：${workspace.store.name}（${workspace.store.branchName}）`,
        `地址：${workspace.store.address}`,
        `電話：${workspace.store.phone}`,
        `主打湯底：${workspace.store.broths.join('、')}`,
        `店家特色：${workspace.store.features.join('；')}`,
        `目標客群：${workspace.store.targetAudience}`,
        strategyBlock,
        `貼文主題補充：${topic || sourceStrategyTitle || '推廣招牌湯底與平日優惠'}`,
        `語氣風格：${tone || '親切有溫度、讓客人一眼想訂位'}`,
        `短影音建議目標秒數：約 ${videoDurationTarget} 秒`,
      ]
        .filter(Boolean)
        .join('\n'),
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
          },
          required: ['headline', 'caption', 'hashtags', 'videoScript', 'cta'],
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
    };

    const draft: ContentDraft = {
      platform,
      platformLabel: meta.label,
      topic: topic || sourceStrategyTitle || workspace.contentDrafts[platform].topic,
      tone: tone || workspace.contentDrafts[platform].tone,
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
      updatedAt: new Date().toISOString(),
      source: 'ai',
    };

    workspace.contentDrafts[platform] = draft;
    await writeWorkspace(workspace);
    res.json({ draft });
  } catch (err) {
    console.error('Content regenerate error:', err);
    const info = parseAiErrorMessage(err);
    res.status(info.status).json({ error: info.message });
  }
});

// Reset to sample data
app.post('/api/reset-demo', async (_req, res) => {
  try {
    const seeded = createSeedWorkspace(isAiConfigured());
    await writeWorkspace(seeded);
    res.json(seeded);
  } catch (err) {
    console.error('Failed to reset demo:', err);
    res.status(500).json({ error: '重置範例資料失敗。' });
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
