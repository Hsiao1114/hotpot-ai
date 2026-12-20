import type {
  AdvisorStrategy,
  BusinessWorkspace,
  Competitor,
  ContentDraft,
  CustomerReview,
  MarketingGoalId,
  MarketSummary,
  ReviewAnalysisSummary,
  SocialPlatform,
  StoreProfile,
} from '../src/types.ts';

export function createDemoBusinessWorkspace(): BusinessWorkspace {
  const businessId = 'biz-demo-chuannuan';
  const now = '2026-12-18T10:30:00.000Z';

  const store: StoreProfile = {
    businessId,
    name: '川暖手作鍋物',
    branchName: '大安復興店',
    address: '台北市大安區復興南路二段 168 號 1 樓',
    phone: '02-2708-3412',
    googleMapsUrl: '',
    googlePlaceId: '',
    latitude: null,
    longitude: null,
    website: '',
    businessHours: '週一至週五 11:30–14:30、17:30–22:00；週六日 11:30–22:30',
    openingDays: ['週一', '週二', '週三', '週四', '週五', '週六', '週日'],
    closedDays: '全年無休（特殊連假另行公告）',
    hotpotTypes: ['個人精緻鍋物', '雙人鴛鴦共鍋', '手切現涮肉品'],
    priceRange: 'NT$ 490–880 / 人',
    googleRating: 4.5,
    googleReviewCount: 318,
    brandStory:
      '範例店家品牌故事：創辦人希望做出一鍋喝完不口渴、吃完衣服不沾味的日常好鍋，每天凌晨慢火熬煮老母雞金湯，讓大安區上班族與家庭都能安心好好吃一頓。',
    mainProducts: ['慢熬金湯雞白湯', '美國 Prime 無骨牛小排', '西班牙伊比利松阪豬'],
    broths: [
      '慢熬金湯雞白湯',
      '青花椒重慶麻辣湯',
      '羅東老菜脯蛤蜊湯',
      '北海道昆布柴魚湯',
      '藥膳養生胡椒豬肚湯',
    ],
    signatureIngredients: ['老母雞與金華火腿慢熬湯底', '在地小農當季蔬菜', '東石每日直送鮮蛤蜊'],
    features: [
      '每日凌晨 5 小時大骨與老母雞慢火熬湯，不加味精',
      '冷藏濕式熟成肉品現點現切，厚度穩定',
      '在地小農當季蔬菜盤，可免費更換成肉盤或蛤蜊',
      '桌距寬敞且排煙系統良好，吃完衣服不易沾味',
    ],
    brandPositioning:
      '大安區下班後最放鬆的「手作熬湯系質感鍋物」，提供比連鎖鍋物更高一級的食材、比千元麻辣鍋更無負擔的價格。',
    averageSpend: 680,
    seatCount: 52,
    targetAudience: '28–45 歲大安區上班族、注重食材與環境的情侶與小家庭，以及週末慶生聚餐客群。',
    currentGoalId: 'weekday_boost',
    customGoalNote: '希望週二至週四晚餐時段 17:30–19:00 翻桌率再拉升，並讓更多附近公司知道可以四人以上訂位。',
    menuItems: [
      {
        id: 'menu-1',
        name: '慢熬金湯雞白湯（升級鍋底）',
        category: '湯底',
        price: 80,
        highlight: '老母雞與金華火腿熬煮 5 小時，溫潤不膩',
        isSignature: true,
        isSample: true,
      },
      {
        id: 'menu-2',
        name: '青花椒重慶麻辣湯',
        category: '湯底',
        price: 120,
        highlight: '麻而不燥，附滷鴨血與板豆腐可續加乙次',
        isSignature: true,
        isSample: true,
      },
      {
        id: 'menu-3',
        name: '美國 Prime 無骨牛小排（180g）',
        category: '肉品',
        price: 680,
        highlight: '油花均勻，下鍋涮 5 秒最嫩口',
        isSignature: true,
        isSample: true,
      },
      {
        id: 'menu-4',
        name: '台灣桂丁雞腿肉切片套餐',
        category: '套餐',
        price: 490,
        highlight: '搭配金湯雞白湯最適合，附小農菜盤與關廟麵',
        isSignature: false,
        isSample: true,
      },
      {
        id: 'menu-5',
        name: '西班牙伊比利松阪豬（160g）',
        category: '肉品',
        price: 560,
        highlight: '脆口帶堅果香氣，深受女性顧客喜愛',
        isSignature: true,
        isSample: true,
      },
      {
        id: 'menu-6',
        name: '東石鮮蚵與大蛤蜊海味拼盤',
        category: '海鮮',
        price: 380,
        highlight: '每日冷藏直送，湯頭越煮越鮮甜',
        isSignature: false,
        isSample: true,
      },
      {
        id: 'menu-7',
        name: '平日午間雙享商業鍋',
        category: '套餐',
        price: 380,
        highlight: '週一至週五 11:30–14:00 限定，含副餐與冬瓜檸檬',
        isSignature: false,
        isSample: true,
      },
      {
        id: 'menu-8',
        name: '手作桂花烏梅冰沙',
        category: '飲品甜點',
        price: 90,
        highlight: '搭配麻辣鍋最解辣，店內自熬酸甜比例',
        isSignature: false,
        isSample: true,
      },
    ],
    fieldSources: {
      name: 'user',
      address: 'user',
      phone: 'user',
      googleMapsUrl: 'missing',
      googlePlaceId: 'missing',
      coordinates: 'missing',
      website: 'missing',
      businessHours: 'user',
      openingDays: 'user',
      closedDays: 'user',
      hotpotTypes: 'user',
      priceRange: 'user',
      googleRating: 'user',
      googleReviewCount: 'user',
      brandStory: 'user',
      features: 'user',
      mainProducts: 'user',
      broths: 'user',
      signatureIngredients: 'user',
      targetAudience: 'user',
      brandPositioning: 'user',
    },
    createdAt: now,
    updatedAt: now,
    isSample: true,
    isDemo: true,
  };

  const reviews: CustomerReview[] = [
    {
      id: 'rev-1',
      businessId,
      author: '林小姐（在地熟客）',
      source: 'Google 評論（範例）',
      date: '2026-12-14',
      rating: 5,
      content:
        '金湯雞白湯真的非常順口，喝了不會口渴！Prime 牛小排油花很漂亮，店員還會貼心提醒涮幾秒最好吃。店內抽風很強，吃完回家外套幾乎沒有火鍋味，下次會帶爸媽再來。',
      sentiment: 'positive',
      dimensionScores: { broth: 5, meat: 5, service: 5, ambiance: 5, price: 4, overall: 5 },
      mentionedKeywords: ['金湯雞白湯', '牛小排', '不沾味', '店員貼心'],
      isSample: true,
    },
    {
      id: 'rev-2',
      businessId,
      author: '陳先生（上班族）',
      source: 'Google 評論（範例）',
      date: '2026-12-11',
      rating: 4,
      content:
        '平日中午吃商業鍋覺得 CP 值還算不錯，雞白湯跟菜盤品質都有水準。不過晚上單點牛小排加升級麻辣湯底一個人快 900 元，對平常聚餐來說價格偏中高，建議可以推平日四人分享優惠。',
      sentiment: 'neutral',
      dimensionScores: { broth: 5, meat: 4, service: 4, ambiance: 4, price: 3, overall: 4 },
      mentionedKeywords: ['平日中午', '價格偏中高', '商業鍋', '四人優惠'],
      isSample: true,
    },
    {
      id: 'rev-3',
      businessId,
      author: '張太太（家庭客）',
      source: 'Google 評論（範例）',
      date: '2026-12-08',
      rating: 5,
      content:
        '桌距夠寬，推嬰兒車進來也很方便。小農菜盤可以換成蛤蜊這點很加分，小朋友把整鍋蛤蜊湯都喝光光。青花椒麻辣不會死辣，滷鴨血非常入味，可惜只能續加一次，好想再加點優惠。',
      sentiment: 'positive',
      dimensionScores: { broth: 5, meat: 4, service: 5, ambiance: 5, price: 4, overall: 5 },
      mentionedKeywords: ['桌距寬', '親子友善', '菜盤換蛤蜊', '鴨血入味'],
      isSample: true,
    },
    {
      id: 'rev-4',
      businessId,
      author: '王先生',
      source: 'Inline 回饋（範例）',
      date: '2026-12-05',
      rating: 3,
      content:
        '湯頭跟肉品表現都很好，但週五晚上 7 點多現場忙起來，加湯等了快 10 分鐘，結帳時也有點塞車。希望尖峰時段可以改善桌邊巡場速度。',
      sentiment: 'neutral',
      dimensionScores: { broth: 5, meat: 5, service: 2, ambiance: 4, price: 3, overall: 3 },
      mentionedKeywords: ['尖峰加湯慢', '結帳塞車', '湯頭好'],
      isSample: true,
    },
    {
      id: 'rev-5',
      businessId,
      author: '黃小姐',
      source: 'Google 評論（範例）',
      date: '2026-12-02',
      rating: 5,
      content:
        '很喜歡這裡的木質裝潢和安靜舒服的氣氛，適合跟姊妹聊天慶生。伊比利松阪豬煮在雞白湯裡脆嫩超好吃，桂花烏梅冰沙解膩剛好，唯一小缺點是甜點選擇比較少。',
      sentiment: 'positive',
      dimensionScores: { broth: 5, meat: 5, service: 4, ambiance: 5, price: 4, overall: 5 },
      mentionedKeywords: ['裝潢質感', '松阪豬', '烏梅冰沙', '甜點選擇少'],
      isSample: true,
    },
    {
      id: 'rev-6',
      businessId,
      author: '吳先生',
      source: 'Google 評論（範例）',
      date: '2026-11-28',
      rating: 4,
      content:
        '青花椒麻香很迷人，但原本以為有自助冰淇淋區結果沒有，帶長輩來稍微有點小失望。如果價格能多一些免費附餐或集點換肉券，應該會更常回訪。',
      sentiment: 'neutral',
      dimensionScores: { broth: 4, meat: 4, service: 4, ambiance: 4, price: 3, overall: 4 },
      mentionedKeywords: ['青花椒麻香', '附餐期待', '集點換肉'],
      isSample: true,
    },
  ];

  const reviewAnalysis: ReviewAnalysisSummary = {
    summaryText:
      '範例資料顯示，顧客對「慢熬金湯雞白湯」、「肉品新鮮度」與「無油煙舒適環境」給予高度肯定，較常出現的猶豫點則集中在「晚餐價格偏中高」與「週五尖峰加湯速度」。',
    sentimentInsight:
      '整體情緒偏向正向肯定（好評集中於味覺記憶與空間舒適），中立評論多數屬於價格期待落差或尖峰服務節奏所導致。',
    topics: [
      {
        name: '湯底風味',
        count: 5,
        sentiment: 'positive',
        summary: '顧客多次稱讚金湯雞白湯溫潤不口渴、青花椒麻辣麻香順口。',
        keywords: ['金湯雞白湯', '喝了不口渴', '青花椒麻香'],
        representativeQuote: '「金湯雞白湯真的非常順口，喝了不會口渴！」',
      },
      {
        name: '肉品與海鮮',
        count: 4,
        sentiment: 'positive',
        summary: 'Prime 牛小排、伊比利松阪豬與可替換的蛤蜊品質備受肯定。',
        keywords: ['牛小排', '松阪豬', '菜盤換蛤蜊'],
        representativeQuote: '「伊比利松阪豬煮在雞白湯裡脆嫩超好吃。」',
      },
      {
        name: '價格與優惠感',
        count: 3,
        sentiment: 'mixed',
        summary: '平日午間商業鍋 CP 值被肯定，但晚間單點逼近 900 元略顯偏高。',
        keywords: ['價格偏中高', '商業鍋', '四人優惠'],
        representativeQuote: '「晚上單點一個人快 900 元，建議推平日四人分享優惠。」',
      },
    ],
    strengths: [
      '湯底辨識度高：多位顧客主動提及「喝完不口渴」、「金湯雞白湯溫潤」。',
      '環境體驗優於同區平均：排煙良好不沾衣味、桌距寬敞。',
      '彈性搭配受好評：菜盤可免費換肉盤或蛤蜊。',
    ],
    painPoints: [
      '價格體感門檻：晚餐單點加上升級湯底接近 800–900 元。',
      '尖峰服務節奏：週五晚間 19:00 後加湯與結帳等待時間較長。',
    ],
    recommendedActions: [
      '推出「平日雙人／四人晚間分享鍋」，降低價格猶豫。',
      '將週五尖峰加湯改為桌邊預備湯壺或專責巡場。',
    ],
    analyzedAt: '2026-12-18T11:00:00.000Z',
    source: 'sample',
  };

  const competitors: Competitor[] = [
    {
      id: 'comp-1',
      businessId,
      name: '鍋藝家 精緻涮涮鍋',
      district: '大安區科技大樓周邊',
      hotpotStyle: '連鎖個人小火鍋',
      specialty: '出餐快、高 CP 值自助吧（含霜淇淋與飲料）',
      keyProducts: '昆布鍋、剝皮辣椒雞鍋、培根牛大肉盤',
      priceRange: 'NT$ 380–580 / 人',
      promotions: '平日下午 2–4 點免收服務費；打卡送豬梅花 80g',
      notes: '上班族平日午餐生意穩定，但用餐時間偏擁擠且油煙味略重。',
      updatedAt: '2026-12-17T09:00:00.000Z',
      isSample: true,
    },
    {
      id: 'comp-2',
      businessId,
      name: '赤鼎老火麻辣鍋',
      district: '大安區信義安和站',
      hotpotStyle: '單點式重慶麻辣鍋',
      specialty: '裝潢華麗、鴨血豆腐無限續加、營業至凌晨 1 點',
      keyProducts: '牛油麻辣鍋、現切溫體牛、老油條、手工蝦滑',
      priceRange: 'NT$ 850–1,200 / 人',
      promotions: '壽星當月贈送肉蛋糕；四人同行送手工丸拼盤',
      notes: '假日慶生客群強，但平日晚餐單價門檻偏高。',
      updatedAt: '2026-12-16T14:20:00.000Z',
      isSample: true,
    },
  ];

  const marketSummary: MarketSummary = {
    observation:
      '依據範例競品資料，大安區市場明顯區分為平價自助吧（380–580 元）與高價麻辣鍋（850 元以上），600–750 元價格帶正適合主打「食材質感 × 舒適環境」。',
    opportunities: [
      '搶攻「想吃好一點但不必花破千」的平日下班晚餐與小慶生客群。',
      '以「喝了不口渴的 5 小時金湯雞白湯」與「不沾味空間」建立差異化。',
    ],
    risks: [
      '鄰近連鎖鍋物有自助霜淇淋，需清楚溝通本店把預算放在湯頭與現切肉品。',
    ],
    suggestedPositioning:
      '大安區下班後最放鬆的「手作熬湯系質感鍋物」，比連鎖鍋物更高一級食材、比千元麻辣鍋更無負擔。',
    updatedAt: '2026-12-18T11:15:00.000Z',
    source: 'sample',
  };

  const advisorStrategies: Partial<Record<MarketingGoalId, AdvisorStrategy>> = {
    weekday_boost: {
      goalId: 'weekday_boost',
      goalLabel: '補強平日離峰業績',
      headline: '以「下班早鳥雙人鍋」填滿週二至週四 17:30–19:00',
      storeBasisSummary: '範例店家：川暖手作鍋物（大安復興店） · 均消 NT$680 · 52 席',
      budgetPreference: '低成本優先（免大型廣告預算）',
      problemAnalysis: [
        '晚間單點升級後逼近 850–900 元，平日聚餐上班族容易卻步。',
        '缺乏早鳥或多人套餐的明確價格錨點。',
      ],
      storeStrengths: [
        '排煙佳不沾衣味，適合下班後用餐。',
        '桌距寬敞（52 席），適合 4–8 人部門聚餐。',
      ],
      marketOpportunities: [
        '600–700 元區間的質感早鳥套餐競爭較少。',
      ],
      coreStrategies: [
        {
          title: '推出「週二至週四 18:30 前入座早鳥雙人鍋」',
          description:
            '含金湯雞白湯＋昆布／麻辣任選、牛小排或松阪豬雙拼與兩杯桂花烏梅冰沙，定價 NT$ 1,280。',
          channel: 'Instagram、Facebook、Google 商家貼文',
          budgetLevel: '低成本',
        },
        {
          title: '商辦「四人同行提前訂位招待海味蛤蜊盤」',
          description: '出示公司識別證即招待蛤蜊盤乙份，建立部門聚餐固定據點。',
          channel: 'LINE 官方帳號、在地臉書社團',
          budgetLevel: '低成本',
        },
      ],
      executionSteps: [
        { phase: '第 1 週', task: '確認套餐毛利並製作桌上小卡與貼文圖卡', owner: '老闆／店長', timing: 'Day 1–5' },
        { phase: '第 2 週', task: '發布 IG Reels 與 FB 社團活動公告', owner: '行銷窗口', timing: 'Day 6–10' },
      ],
      kpis: [
        { metric: '週二至週四 17:30–19:00 上座率', baseline: '約 45%（範例）', target: '65% 以上', timeframe: '30 天' },
      ],
      generatedAt: '2026-12-18T11:30:00.000Z',
      source: 'sample',
    },
  };

  const contentDrafts: Partial<Record<SocialPlatform, ContentDraft>> = {
    instagram: {
      platform: 'instagram',
      platformLabel: 'Instagram',
      topic: '平日晚間早鳥雙人鍋 × 慢熬金湯雞白湯',
      tone: '溫暖有質感',
      sourceGoalLabel: '補強平日離峰業績',
      sourceStrategyTitle: '推出「週二至週四 18:30 前入座早鳥雙人鍋」',
      headline: '下班不想再扛著一身火鍋味回家？這鍋熬了 5 小時的金湯，先幫你留好位子。',
      caption:
        '大安區的上班族，今天辛苦了。\n每天凌晨慢火熬 5 小時金湯雞白湯，不加味精、溫潤不口渴，搭配現切 Prime 無骨牛小排輕涮 5 秒，吃完衣服也不沾味。\n\n【範例活動】週二至週四 18:30 前入座「暖心雙人鍋」NT$ 1,280。',
      hashtags: ['#川暖手作鍋物', '#大安區火鍋', '#金湯雞白湯', '#範例資料'],
      videoScript: {
        durationSec: 18,
        hook: '0–3 秒｜特寫滾燙金色雞湯淋進瓷碗、冒出白煙。',
        scenes: [
          '3–8 秒｜慢動作涮 Prime 牛小排 5 秒起鍋。',
          '8–14 秒｜呈現寬敞座位與桂花烏梅冰沙。',
          '14–18 秒｜秀出早鳥時段與訂位呼籲。',
        ],
        voiceoverTip: '收錄滾湯沸騰原聲，語氣溫柔像跟剛下班的朋友說話。',
      },
      cta: '點擊主頁連結立即預約平日 18:30 前早鳥座位！',
      updatedAt: '2026-12-18T12:00:00.000Z',
      source: 'sample',
    },
  };

  return {
    businessId,
    store,
    reviews,
    reviewAnalysis,
    competitors,
    marketSummary,
    advisorStrategies,
    contentDrafts,
  };
}
