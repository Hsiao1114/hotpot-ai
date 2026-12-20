export type NavSection =
  | 'overview'
  | 'store'
  | 'reviews'
  | 'market'
  | 'advisor'
  | 'studio';

export type ReviewDimensionKey =
  | 'broth'
  | 'meat'
  | 'service'
  | 'ambiance'
  | 'price'
  | 'overall';

export type SocialPlatform = 'instagram' | 'facebook' | 'threads';

export type MarketingGoalId =
  | 'new_customers'
  | 'repeat_visits'
  | 'weekday_boost'
  | 'signature_push'
  | 'group_dining';

export interface MenuItem {
  id: string;
  name: string;
  category: '湯底' | '肉品' | '海鮮' | '菜盤配料' | '套餐' | '飲品甜點';
  price: number;
  highlight: string;
  isSignature: boolean;
  isSample?: boolean;
}

export interface StoreProfile {
  name: string;
  branchName: string;
  address: string;
  phone: string;
  businessHours: string;
  hotpotTypes: string[];
  broths: string[];
  features: string[];
  averageSpend: number;
  seatCount: number;
  targetAudience: string;
  currentGoalId: MarketingGoalId;
  customGoalNote: string;
  menuItems: MenuItem[];
  updatedAt: string;
  isSample?: boolean;
}

export interface DimensionScores {
  broth: number;
  meat: number;
  service: number;
  ambiance: number;
  price: number;
  overall: number;
}

export interface CustomerReview {
  id: string;
  author: string;
  source: string;
  date: string;
  rating: number;
  content: string;
  sentiment: 'positive' | 'neutral' | 'negative';
  dimensionScores: Partial<DimensionScores>;
  mentionedKeywords: string[];
  isSample?: boolean;
}

export interface ReviewTopicInsight {
  name: string;
  count: number;
  sentiment: 'positive' | 'mixed' | 'negative';
  summary: string;
  keywords: string[];
  representativeQuote: string;
}

export interface ReviewAnalysisSummary {
  summaryText: string;
  sentimentInsight: string;
  topics: ReviewTopicInsight[];
  strengths: string[];
  painPoints: string[];
  recommendedActions: string[];
  analyzedAt: string;
  source: 'sample' | 'ai';
}

export interface Competitor {
  id: string;
  name: string;
  district: string;
  hotpotStyle: string;
  specialty: string;
  keyProducts: string;
  priceRange: string;
  promotions: string;
  notes: string;
  updatedAt: string;
  isSample?: boolean;
}

export interface MarketSummary {
  observation: string;
  opportunities: string[];
  risks: string[];
  suggestedPositioning: string;
  updatedAt: string;
  source: 'sample' | 'ai';
}

export interface AdvisorStrategy {
  goalId: MarketingGoalId;
  goalLabel: string;
  headline: string;
  storeBasisSummary?: string;
  budgetPreference?: string;
  problemAnalysis: string[];
  storeStrengths: string[];
  marketOpportunities: string[];
  coreStrategies: Array<{
    title: string;
    description: string;
    channel: string;
    budgetLevel: string;
  }>;
  executionSteps: Array<{
    phase: string;
    task: string;
    owner: string;
    timing: string;
  }>;
  kpis: Array<{
    metric: string;
    baseline: string;
    target: string;
    timeframe: string;
  }>;
  generatedAt: string;
  source: 'sample' | 'ai';
}

export interface ContentDraft {
  platform: SocialPlatform;
  platformLabel: string;
  topic: string;
  tone: string;
  sourceStrategyTitle?: string;
  sourceGoalLabel?: string;
  headline: string;
  caption: string;
  hashtags: string[];
  videoScript: {
    hook: string;
    scenes: string[];
    durationSec: number;
    voiceoverTip?: string;
  };
  cta: string;
  updatedAt: string;
  source: 'sample' | 'ai';
}

export interface WorkspaceData {
  store: StoreProfile;
  reviews: CustomerReview[];
  reviewAnalysis: ReviewAnalysisSummary | null;
  competitors: Competitor[];
  marketSummary: MarketSummary | null;
  advisorStrategies: Record<MarketingGoalId, AdvisorStrategy>;
  contentDrafts: Record<SocialPlatform, ContentDraft>;
  aiConfigured: boolean;
}

export const DIMENSION_LABELS: Record<ReviewDimensionKey, string> = {
  broth: '湯底',
  meat: '肉品',
  service: '服務',
  ambiance: '環境',
  price: '價格',
  overall: '整體體驗',
};

export const MARKETING_GOALS: Array<{ id: MarketingGoalId; label: string; description: string }> = [
  {
    id: 'new_customers',
    label: '吸引新客來店',
    description: '提高在地曝光與首次訂位率，讓附近上班族與家庭知道本店特色。',
  },
  {
    id: 'repeat_visits',
    label: '提升顧客回訪率',
    description: '設計熟客誘因與回訪機制，讓第一次吃滿意的客人 30 天內再訪。',
  },
  {
    id: 'weekday_boost',
    label: '補強平日離峰業績',
    description: '針對週二至週四中午與傍晚空檔推出限定組合與預約優惠。',
  },
  {
    id: 'signature_push',
    label: '推升招牌湯底與高毛利肉品',
    description: '透過社群短影音與菜單引導，拉高招牌餐點點單率與客單價。',
  },
  {
    id: 'group_dining',
    label: '拓展多人聚餐與包廂訂位',
    description: '吸引部門聚餐、朋友慶生與家族週末圍爐，拉升整桌消費金額。',
  },
];

export const PLATFORM_META: Record<
  SocialPlatform,
  { label: string; shortLabel: string; audienceHint: string }
> = {
  instagram: {
    label: 'Instagram',
    shortLabel: 'IG',
    audienceHint: '適合食物視覺特寫、Reels 短影音與 22–38 歲年輕族群',
  },
  facebook: {
    label: 'Facebook',
    shortLabel: 'FB',
    audienceHint: '適合家庭聚餐資訊、平日活動公告與在地社團轉發',
  },
  threads: {
    label: 'Threads',
    shortLabel: 'Threads',
    audienceHint: '適合口語化老闆視角、幕後熬湯日常與互動留言討論',
  },
};
