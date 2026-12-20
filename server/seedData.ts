import type {
  AdvisorStrategy,
  Competitor,
  ContentDraft,
  CustomerReview,
  MarketingGoalId,
  MarketSummary,
  ReviewAnalysisSummary,
  SocialPlatform,
  StoreProfile,
  WorkspaceData,
} from '../src/types.ts';

export function createSeedWorkspace(aiConfigured: boolean): WorkspaceData {
  const store: StoreProfile = {
    name: '川暖手作鍋物',
    branchName: '大安復興店',
    address: '台北市大安區復興南路二段 168 號 1 樓',
    phone: '02-2708-3412',
    businessHours: '週一至週五 11:30–14:30、17:30–22:00；週六日 11:30–22:30',
    hotpotTypes: ['個人精緻鍋物', '雙人鴛鴦共鍋', '手切現涮肉品'],
    broths: [
      '慢熬金湯雞白湯',
      '青花椒重慶麻辣湯',
      '羅東老菜脯蛤蜊湯',
      '北海道昆布柴魚湯',
      '藥膳養生胡椒豬肚湯',
    ],
    features: [
      '每日凌晨 5 小時大骨與老母雞慢火熬湯，不加味精',
      '冷藏濕式熟成肉品現點現切，厚度穩定',
      '在地小農當季蔬菜盤，可免費更換成肉盤或蛤蜊',
      '桌距寬敞且排煙系統良好，吃完衣服不易沾味',
    ],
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
    updatedAt: '2026-12-18T10:30:00.000Z',
    isSample: true,
  };

  const reviews: CustomerReview[] = [
    {
      id: 'rev-1',
      author: '林小姐（在地熟客）',
      source: 'Google 評論',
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
      author: '陳先生（上班族）',
      source: 'Google 評論',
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
      author: '張太太（家庭客）',
      source: 'Google 評論',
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
      author: '王先生',
      source: 'Inline 訂位回饋',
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
      author: '黃小姐',
      source: 'Google 評論',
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
      author: '吳先生',
      source: 'Google 評論',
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
      '範例資料顯示，顧客對「慢熬金湯雞白湯」、「肉品新鮮度」與「無油煙舒適環境」給予高度肯定，是本店最穩固的口碑護城河；較常出現的猶豫點則集中在「晚餐價格偏中高」與「週五尖峰加湯速度」。',
    sentimentInsight:
      '整體情緒偏向正向肯定（好評集中於味覺記憶與空間舒適），中立評論並未否定品質，多數屬於「價格與附餐期待落差」或「尖峰人力節奏」所導致，改善後轉換好評的空間很高。',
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
        name: '環境與排煙',
        count: 3,
        sentiment: 'positive',
        summary: '桌距寬敞且排煙良好，對家庭客與下班聚餐是一大加分項。',
        keywords: ['不沾味', '桌距寬', '裝潢質感'],
        representativeQuote: '「店內抽風很強，吃完回家外套幾乎沒有火鍋味。」',
      },
      {
        name: '價格與優惠感',
        count: 3,
        sentiment: 'mixed',
        summary: '平日午間商業鍋 CP 值被肯定，但晚間單點逼近 900 元略顯偏高。',
        keywords: ['價格偏中高', '商業鍋', '四人優惠'],
        representativeQuote: '「晚上單點一個人快 900 元，建議推平日四人分享優惠。」',
      },
      {
        name: '服務與尖峰節奏',
        count: 2,
        sentiment: 'mixed',
        summary: '離峰店員非常貼心，但週五晚間 19:00 後加湯與結帳速度偏慢。',
        keywords: ['店員貼心', '尖峰加湯慢', '結帳塞車'],
        representativeQuote: '「週五晚上 7 點多加湯等了快 10 分鐘。」',
      },
    ],
    strengths: [
      '湯底辨識度高：多位顧客主動提及「喝完不口渴」、「金湯雞白湯溫潤」、「青花椒麻而不燥」。',
      '環境體驗優於同區平均：排煙良好不沾衣味、桌距寬敞適合家庭與商務小聚。',
      '肉品與彈性搭配受好評：菜盤可免費換肉盤或蛤蜊，對不同客群都很友善。',
    ],
    painPoints: [
      '價格體感門檻：晚餐單點加上升級湯底容易接近 800–900 元，部分上班族認為偏中高。',
      '尖峰服務節奏：週五晚間 19:00 後加湯與結帳等待時間較長，影響整體分數。',
      '附餐與回訪誘因偏弱：缺少免費甜品或會員集點換肉券，難與附近吃到飽或連鎖鍋物比較。',
    ],
    recommendedActions: [
      '推出「平日雙人／四人晚間分享鍋」，將平均客單價壓在明確好懂的整數區間，降低價格猶豫。',
      '將週五尖峰加湯改為「整壺湯品放桌邊小架」或專責巡場員，立即減少等待抱怨。',
      '設計「下次來店免費續鴨血或兌換烏梅冰沙」小卡，低成本提升回訪意願與社群打卡。',
    ],
    analyzedAt: '2026-12-18T11:00:00.000Z',
    source: 'sample',
  };

  const competitors: Competitor[] = [
    {
      id: 'comp-1',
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
      name: '赤鼎老火麻辣鍋',
      district: '大安區信義安和站',
      hotpotStyle: '單點式重慶麻辣鍋',
      specialty: '裝潢華麗、鴨血豆腐無限續加、營業至凌晨 1 點',
      keyProducts: '牛油麻辣鍋、現切溫體牛、老油條、手工蝦滑',
      priceRange: 'NT$ 850–1,200 / 人',
      promotions: '壽星當月贈送肉蛋糕；四人同行送手工丸拼盤',
      notes: '假日慶生客群強，但對不想花到千元以上的平日晚餐客來說門檻較高。',
      updatedAt: '2026-12-16T14:20:00.000Z',
      isSample: true,
    },
    {
      id: 'comp-3',
      name: '青蔬日和 旬鮮鍋物',
      district: '大安區和平東路',
      hotpotStyle: '文青健康系個人鍋',
      specialty: '蔬菜吧無限取用、拍照打卡感強、主打低負擔',
      keyProducts: '柴魚野菜鍋、豆乳味噌鍋、舒肥雞胸肉盤',
      priceRange: 'NT$ 520–720 / 人',
      promotions: '加入 LINE 會員贈送當日甜點；平日雙人套餐折 NT$ 100',
      notes: '吸引年輕女性客群，但肉品份量與湯頭濃郁度討論度較一般。',
      updatedAt: '2026-12-15T16:45:00.000Z',
      isSample: true,
    },
  ];

  const marketSummary: MarketSummary = {
    observation:
      '依據您手動登錄的 3 家周邊競品（範例資料），大安區火鍋市場明顯分成兩端：「380–580 元快速平價自助吧」與「850 元以上聚餐高價麻辣鍋」，中間 600–750 元價格帶正是最需要強調「食材質感 × 舒適環境」的黃金切角。',
    opportunities: [
      '搶攻「想吃好一點但不必花破千」的平日下班晚餐與小慶生客群。',
      '以「喝了不口渴的 5 小時金湯雞白湯」與「吃完衣服不沾味」建立明確差異化記憶點。',
      '補強競品都有的「加入官方 LINE 送小點／肉盤」低門檻會員誘因，鎖定附近辦公大樓回訪客。',
    ],
    risks: [
      '鄰近連鎖鍋物有自助霜淇淋與免費飲料吧，容易讓對價格敏感的家庭客誤以為本店附餐較少。',
      '若未明確溝通雙人／四人優惠組合，容易流失週末多人聚餐給赤鼎老火等有壽星禮的店家。',
    ],
    suggestedPositioning:
      '大安區下班後最放鬆的「手作熬湯系質感鍋物」：用 5 小時慢熬不口渴湯頭與無油煙寬敞空間，提供比連鎖鍋物更高一級的食材、比千元麻辣鍋更無負擔的價格。',
    updatedAt: '2026-12-18T11:15:00.000Z',
    source: 'sample',
  };

  const advisorStrategies: Record<MarketingGoalId, AdvisorStrategy> = {
    weekday_boost: {
      goalId: 'weekday_boost',
      goalLabel: '補強平日離峰業績',
      headline: '以「下班早鳥雙人鍋」與「周邊商辦訂位專案」填滿週二至週四 17:30–19:00',
      problemAnalysis: [
        '顧客高度滿意湯頭與環境，但晚間單點升級後逼近 850–900 元，讓平日想簡單聚餐的上班族容易卻步。',
        '缺乏平日早鳥或多人套餐的明確價格錨點，無法與周邊連鎖鍋物的平日優惠區隔。',
        '附近辦公大樓下班人流集中在 18:00–19:00，尚未建立「預先訂位即贈烏梅冰沙或鮮蛤」的快速決策理由。',
      ],
      storeStrengths: [
        '排煙佳不沾衣味，上班族週中吃完去其他行程或搭捷運也不尷尬。',
        '慢熬金湯雞白湯溫潤不口渴，隔天上班不會感到油膩負擔。',
        '桌距寬敞（52 席），非常適合 4–8 人部門小型聚餐。',
      ],
      marketOpportunities: [
        '平價連鎖店擁擠、高價麻辣鍋單價偏高，600–700 元區間的質感早鳥套餐競爭較少。',
        '透過 Instagram 短影音與 Threads 老闆視角，能精準觸及大安區在地生活圈。',
      ],
      coreStrategies: [
        {
          title: '推出「週二至週四 18:30 前入座早鳥雙人鍋」',
          description:
            '組合包含招牌金湯雞白湯＋昆布／麻辣任選、牛小排或松阪豬雙拼與兩杯桂花烏梅冰沙，定價 NT$ 1,280（現省約 NT$ 200），主打價格透明無負擔。',
          channel: 'Instagram、Facebook、Google 商家貼文',
          budgetLevel: '低成本（僅讓利毛利較高之飲品與湯底升級）',
        },
        {
          title: '大安區商辦「四人同行招待海味蛤蜊盤」',
          description:
            '針對周邊 500 公尺內公司行號，凡平日晚間 4 人以上提前訂位，出示名片或識別證即招待蛤蜊盤乙份，建立部門聚餐固定據點。',
          channel: 'LINE 官方帳號、門市小卡、鄰近社區佈告與臉書社團',
          budgetLevel: '低成本（每桌食材成本約 NT$ 65–80）',
        },
        {
          title: '早鳥場結帳加贈「下次平日午間免費升級湯底券」',
          description:
            '將單次早鳥來客轉化為平日午間或下次晚餐回訪，搭配桌邊 QR Code 加入 LINE 領券。',
          channel: '門市桌牌、結帳紙本小卡',
          budgetLevel: '極低成本（印刷與系統設定費用）',
        },
      ],
      executionSteps: [
        {
          phase: '第 1 週（準備）',
          task: '確認早鳥雙人鍋毛利與內容，製作清晰版桌上小卡與 Google 商家活動圖卡',
          owner: '老闆／店長',
          timing: 'Day 1–5',
        },
        {
          phase: '第 2 週（曝光）',
          task: '發布 IG Reels「下班 18:00 喝第一口熱騰騰金湯」短影音與 Threads 真心話貼文',
          owner: '行銷窗口／老闆',
          timing: 'Day 6–10',
        },
        {
          phase: '第 3–4 週（優化）',
          task: '統計早鳥時段訂位數、兌換率與員工巡場速度，並於週三加強 FB 在地社團曝光',
          owner: '店長／外場領班',
          timing: 'Day 11–30',
        },
      ],
      kpis: [
        {
          metric: '週二至週四 17:30–19:00 平均上座率',
          baseline: '約 45%（範例基準）',
          target: '65% 以上',
          timeframe: '執行後 30 天',
        },
        {
          metric: '早鳥雙人鍋套餐點單組數',
          baseline: '0 組（新專案）',
          target: '每週 20–30 組',
          timeframe: '執行後 30 天',
        },
        {
          metric: '平日 4 人以上提前訂位組數',
          baseline: '每週 4 組（範例基準）',
          target: '每週 10 組以上',
          timeframe: '執行後 45 天',
        },
      ],
      generatedAt: '2026-12-18T11:30:00.000Z',
      source: 'sample',
    },
    new_customers: {
      goalId: 'new_customers',
      goalLabel: '吸引新客來店',
      headline: '放大「5 小時慢熬金湯 × 不沾味空間」差異點，打通在地搜尋與社群首訪轉換',
      problemAnalysis: [
        '過路客常以為本店是一般高價鍋物，看不出湯底每日現熬 5 小時的價值差異。',
        'Google 評論平均水準好，但近期缺少引導新客馬上預約的清晰招牌組合。',
      ],
      storeStrengths: [
        '湯頭口碑穩定，多數首次顧客會稱讚「喝了不口渴」。',
        '菜盤可免費換肉盤或蛤蜊，新客彈性選擇高。',
      ],
      marketOpportunities: [
        '搜尋「大安區火鍋 推薦」的消費者最在意「湯頭特色」與「吃完衣服不臭」。',
      ],
      coreStrategies: [
        {
          title: '門口與 Google 商家主打「招牌首訪雙人體驗價」',
          description: '用清楚的菜單看板與照片呈現金湯雞白湯熬煮畫面，降低路過客猶豫。',
          channel: '店門看板、Google 商家、Instagram',
          budgetLevel: '低成本',
        },
        {
          title: '新客留言打卡贈桂花烏梅冰沙',
          description: '以自家熬製冰沙作為互動誘因，持續累積在地真實評論與照片。',
          channel: '門市桌牌、IG 限時動態',
          budgetLevel: '極低成本',
        },
      ],
      executionSteps: [
        { phase: '第 1 週', task: '重整 Google 商家首圖、營業時間與菜盤換肉特色說明', owner: '老闆', timing: 'Day 1–7' },
        { phase: '第 2 週', task: '拍攝 2 支 15 秒熬湯與涮肉短影音上架 IG Reels', owner: '店長', timing: 'Day 8–14' },
        { phase: '第 3–4 週', task: '追蹤新客來自 Google、IG 或路過的詢問比例，保留最佳渠道', owner: '外場窗口', timing: 'Day 15–30' },
      ],
      kpis: [
        { metric: '每月新增 Google 真實評論數', baseline: '12 則（範例基準）', target: '28 則以上', timeframe: '30 天' },
        { metric: 'Google 商家「路線規劃／訂位」點擊', baseline: '180 次／月（範例基準）', target: '320 次／月', timeframe: '30 天' },
      ],
      generatedAt: '2026-12-18T11:30:00.000Z',
      source: 'sample',
    },
    repeat_visits: {
      goalId: 'repeat_visits',
      goalLabel: '提升顧客回訪率',
      headline: '用「湯底免費升級券」與「熟客集點兌肉」彌補無自助吧的體感落差',
      problemAnalysis: [
        '評論中有顧客反映「想再回訪但希望有集點換肉券或免費附餐」。',
        '單次滿意度高，但結帳後缺少持續提醒顧客回來的管道。',
      ],
      storeStrengths: ['味道乾淨不膩口，天生適合當作附近居民與上班族的「每週常吃店」。'],
      marketOpportunities: ['周邊競品多用一次性打卡折扣，少有針對熟客打造的暖心回訪機制。'],
      coreStrategies: [
        {
          title: 'LINE 集點：滿 5 鍋換精選肉盤或鮮蚵拼盤',
          description: '結帳掃碼 5 秒完成集點，不增加外場負擔又能自然留住聯絡方式。',
          channel: 'LINE 官方帳號、門市櫃台',
          budgetLevel: '低成本',
        },
        {
          title: '結帳發放「30 天內回訪免費續鴨血或升級湯底」小卡',
          description: '限定時間內有效，刺激原本猶豫何時再訪的顧客提前訂位。',
          channel: '門市結帳櫃台',
          budgetLevel: '低成本',
        },
      ],
      executionSteps: [
        { phase: '第 1 週', task: '設定集點規則並製作櫃台立牌', owner: '老闆', timing: 'Day 1–5' },
        { phase: '第 2 週', task: '訓練外場在結帳時用一句話自然介紹「加 LINE 下次送好料」', owner: '店長', timing: 'Day 6–12' },
        { phase: '第 3–4 週', task: '針對滿 21 天未回訪名單發送溫馨湯品圖文提醒', owner: '行銷窗口', timing: 'Day 13–30' },
      ],
      kpis: [
        { metric: 'LINE 會員加入轉換率', baseline: '10%（範例基準）', target: '30% 以上', timeframe: '30 天' },
        { metric: '回訪券實際核銷率', baseline: '0%', target: '15% 以上', timeframe: '45 天' },
      ],
      generatedAt: '2026-12-18T11:30:00.000Z',
      source: 'sample',
    },
    signature_push: {
      goalId: 'signature_push',
      goalLabel: '推升招牌湯底與高毛利肉品',
      headline: '讓「金湯雞白湯 × Prime 牛小排／松阪豬」成為每桌一眼就想點的黃金組合',
      problemAnalysis: ['菜單品項敘述偏平淡，新客常保守選擇最便宜的昆布湯與基本肉盤。'],
      storeStrengths: ['凡點過金湯雞白湯與伊比利松阪豬的顧客幾乎都給予 5 星好評。'],
      marketOpportunities: ['短影音展現滾燙金湯與 5 秒涮肉瞬間，最能激發感官食慾。'],
      coreStrategies: [
        {
          title: '菜單視覺重排：標註「店長首選黃金搭檔」',
          description: '將金湯雞白湯＋牛小排、麻辣湯＋松阪豬組合成顯眼推薦框與吃法建議。',
          channel: '店內菜單、桌上立牌',
          budgetLevel: '極低成本',
        },
        {
          title: '外場推薦話術統一',
          description: '帶位後 30 秒主動介紹湯頭熬煮特色與推薦搭配，自然拉高升級率。',
          channel: '外場服務流程',
          budgetLevel: '無額外廣告成本',
        },
      ],
      executionSteps: [
        { phase: '第 1 週', task: '整理菜單前三名推薦搭配與涮肉秒數小卡', owner: '老闆／主廚', timing: 'Day 1–7' },
        { phase: '第 2 週', task: '發布「正確涮 5 秒」教學短影音與肉品油花近照', owner: '行銷窗口', timing: 'Day 8–14' },
        { phase: '第 3–4 週', task: '統計升級湯底與高單價肉品佔比變化', owner: '店長', timing: 'Day 15–30' },
      ],
      kpis: [
        { metric: '招牌升級湯底點單率', baseline: '32%（範例基準）', target: '50% 以上', timeframe: '30 天' },
        { metric: '晚間平均客單價', baseline: 'NT$ 680（範例基準）', target: 'NT$ 740', timeframe: '45 天' },
      ],
      generatedAt: '2026-12-18T11:30:00.000Z',
      source: 'sample',
    },
    group_dining: {
      goalId: 'group_dining',
      goalLabel: '拓展多人聚餐與包廂訂位',
      headline: '搶攻 4–8 人小型慶生與部門聚餐，用明確人均預算簡化主揪決策',
      problemAnalysis: ['周邊高價麻辣鍋主打壽星肉蛋糕，但本店還沒有明確的多人聚餐誘因。'],
      storeStrengths: ['桌距寬敞、無油煙味且服務親切，非常適合不同年齡層同桌聚餐。'],
      marketOpportunities: ['公司部門與家庭週末最需要「一價全包、長輩年輕人都愛」的安心選擇。'],
      coreStrategies: [
        {
          title: '推出「四人暖心圍爐組」含鴛鴦鍋底與海陸拼盤',
          description: '一人平均 NT$ 690–720 即可吃到牛小排、松阪豬、蛤蜊與飲品，方便主揪報價。',
          channel: 'Facebook、LINE 訂位選單、Google 商家',
          budgetLevel: '低成本',
        },
        {
          title: '當月壽星預約贈「鮮蛤蜊生日山」或手熬甜飲一壺',
          description: '以有記憶點的餐桌畫面促進親友拍照分享，帶來自然轉介紹。',
          channel: 'IG、FB 活動頁、訂位系統備註',
          budgetLevel: '低成本',
        },
      ],
      executionSteps: [
        { phase: '第 1 週', task: '定案四人組菜色與預約流程（提前 1 日訂位）', owner: '老闆', timing: 'Day 1–5' },
        { phase: '第 2 週', task: '投放 FB 在地大安區生活圈貼文，強調免油煙與長輩友好', owner: '行銷窗口', timing: 'Day 6–15' },
        { phase: '第 3–4 週', task: '蒐集聚餐合照與顧客評價，形成下一波口碑素材', owner: '店長', timing: 'Day 16–30' },
      ],
      kpis: [
        { metric: '每月 4 人以上聚餐訂位組數', baseline: '18 組（範例基準）', target: '32 組以上', timeframe: '45 天' },
        { metric: '聚餐桌平均客單總額', baseline: 'NT$ 2,650（範例基準）', target: 'NT$ 3,100', timeframe: '45 天' },
      ],
      generatedAt: '2026-12-18T11:30:00.000Z',
      source: 'sample',
    },
  };

  const contentDrafts: Record<SocialPlatform, ContentDraft> = {
    instagram: {
      platform: 'instagram',
      platformLabel: 'Instagram',
      topic: '平日晚間早鳥雙人鍋 × 慢熬 5 小時金湯雞白湯',
      tone: '溫暖有質感、讓人一看就想訂位',
      headline: '下班不想再扛著一身火鍋味回家？這鍋熬了 5 小時的金湯，先幫你留好位子。',
      caption:
        '大安區的上班族，今天辛苦了 🍲\n\n每天凌晨我們用老母雞和大骨慢火熬 5 小時，不加味精、喝到最後一口還是溫潤不口渴。\n下鍋前先喝一碗金湯雞白湯，再把美國 Prime 無骨牛小排輕涮 5 秒——不用擔心衣服沾味，吃完直接搭捷運或約下一攤都很清爽。\n\n【平日晚間早鳥限定｜範例活動】\n週二至週四 18:30 前入座「暖心雙人鍋」NT$ 1,280\n✔ 招牌金湯雞白湯＋昆布／麻辣任選\n✔ 雙人精選肉盤（Prime 牛小排／伊比利松阪豬）\n✔ 小農菜盤可免費更換蛤蜊或肉盤\n✔ 桂花烏梅冰沙 2 杯\n\n今晚 6 點，跟想見的人一起好好吃一頓吧。',
      hashtags: [
        '#川暖手作鍋物',
        '#大安區火鍋',
        '#台北火鍋推薦',
        '#金湯雞白湯',
        '#下班美食',
        '#平日早鳥優惠',
        '#台北聚餐',
      ],
      videoScript: {
        durationSec: 18,
        hook: '0–3 秒｜特寫滾燙金色雞湯淋進瓷碗、冒出白煙，字幕：「下班後喝這口，真的會想哭…」',
        scenes: [
          '3–7 秒｜慢動作將大理石油花 Prime 牛小排下鍋輕涮 5 秒起鍋。',
          '7–12 秒｜畫面切換到明亮寬敞木質座位，特寫客人笑著聞袖子字幕：「排煙超強，吃完不沾味！」',
          '12–16 秒｜端上雙人套餐俯拍全景與桂花烏梅冰沙，顯示早鳥價 NT$ 1,280。',
          '16–18 秒｜店門口暖光畫面，字幕：「週二至週四 18:30 前，點擊主頁立即訂位」。',
        ],
      },
      cta: '點擊主頁連結立即預約平日 18:30 前早鳥位子，收藏這篇下次聚餐直接傳給朋友！',
      updatedAt: '2026-12-18T12:00:00.000Z',
      source: 'sample',
    },
    facebook: {
      platform: 'facebook',
      platformLabel: 'Facebook',
      topic: '在地家庭與商辦四人聚餐公告',
      tone: '親切清楚、資訊透明好轉傳',
      headline: '【大安區聚餐推薦｜範例活動】平日四人提前訂位招待東石蛤蜊盤，桌距寬敞長輩小孩都自在！',
      caption:
        '每次幫同事或家人找餐廳，是不是最怕「味道太重、座位太擠、結帳破千元」？\n\n川暖手作鍋物（大安復興店）每天堅持 5 小時慢熬金湯雞白湯，湯頭清爽不口渴，菜盤也能免費幫小朋友或長輩換成鮮甜蛤蜊或肉盤。\n\n本週起推出兩項平日小回饋（範例資料）：\n1. 週二至週四 18:30 前入座「早鳥雙人鍋」NT$ 1,280\n2. 平日晚間 4 人以上提前訂位，出示公司識別證或告知「看到粉專活動」，招待「鮮蛤蜊盤」乙份\n\n地址：台北市大安區復興南路二段 168 號 1 樓\n訂位專線：02-2708-3412\n營業時間：週一至週五 11:30–14:30、17:30–22:00；週六日 11:30–22:30',
      hashtags: [
        '#大安區美食',
        '#復興南路火鍋',
        '#台北家庭聚餐',
        '#公司聚餐推薦',
        '#川暖手作鍋物',
      ],
      videoScript: {
        durationSec: 25,
        hook: '0–4 秒｜店長對鏡頭親切微笑：「在找大安區不擠又不沾味的聚餐火鍋嗎？」',
        scenes: [
          '4–10 秒｜帶拍寬敞走道與推嬰兒車也順暢的桌距，字幕標出「52 席寬敞空間」。',
          '10–18 秒｜特寫四大招牌：金湯雞白湯、青花椒麻辣、Prime 牛小排、東石蛤蜊盤。',
          '18–25 秒｜螢幕秀出地址、電話與平日訂位招待蛤蜊盤訊息。',
        ],
      },
      cta: '歡迎直接在貼文下方留言「人數＋日期」，或撥打 02-2708-3412 由專人為您保留座位！',
      updatedAt: '2026-12-18T12:00:00.000Z',
      source: 'sample',
    },
    threads: {
      platform: 'threads',
      platformLabel: 'Threads',
      topic: '老闆真心話：為什麼我們不放自助冰淇淋吧？',
      tone: '真實口語、輕鬆聊天感、容易引發留言互動',
      headline: '開店第 3 年，客人最常問我們：「老闆，你們怎麼不放免費冰淇淋機？」',
      caption:
        '說真的我們也糾結很久。\n但後來算了一筆帳：同樣的食材預算，如果要塞一台機器和糖漿飲料，湯頭就只能改用大骨粉調；我們最後還是選擇把錢留在凌晨五小時慢熬的老母雞金湯，和現切冷藏牛小排上。\n\n而且我們偷偷留了一個小貼心：不吃菜盤的話可以免費換成蛤蜊或肉盤 🥹\n\n想問大家來吃火鍋，你會比較在意「免費自助吧」，還是「喝了不口渴的真材實料湯頭」？留言告訴我，說不定下個月真的會加一道手作小甜品回饋大家！',
      hashtags: ['#火鍋店老闆日常', '#大安區火鍋', '#雞白湯', '#餐飲真心話'],
      videoScript: {
        durationSec: 12,
        hook: '0–3 秒｜清晨廚房攪動金湯鍋的真實手機直拍畫面，字幕：「凌晨 6 點熬湯中…」',
        scenes: [
          '3–8 秒｜撈起熬煮的雞骨與金黃濃郁湯色特寫。',
          '8–12 秒｜畫面一轉晚上第一組客人喝下熱湯微笑，字幕：「你的鍋，先選湯還是先選冰淇淋？」',
        ],
      },
      cta: '你是「真湯頭派」還是「自助吧派」？留言投一票，順便推薦我你最愛的火鍋飯後甜點！',
      updatedAt: '2026-12-18T12:00:00.000Z',
      source: 'sample',
    },
  };

  return {
    store,
    reviews,
    reviewAnalysis,
    competitors,
    marketSummary,
    advisorStrategies,
    contentDrafts,
    aiConfigured,
  };
}
