/* English / 繁體中文 switch. T('key', a, b) fills {0}, {1}. Missing keys fall back to English. */
(function () {
  'use strict';
  const KEY = 'whaleCaptain.lang';
  let lang = 'en';
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  lang = saved || ((navigator.language || '').toLowerCase().startsWith('zh') ? 'zh' : 'en');

  const S = {
    // header + tabs
    title: ['Whale-Watch Captain', '花蓮賞鯨船長'], subtitle: ['花蓮賞鯨船長', 'Whale-Watch Captain'],
    tab_captain: ['⛵ Captain', '⛵ 船長室'], tab_chart: ['🌊 Sea chart', '🌊 海況圖'], tab_ailab: ['🤖 AI Lab', '🤖 AI 實驗室'],
    tab_dex: ['🐬 Species', '🐬 鯨豚圖鑑'], tab_rivals: ['🏁 Rivals', '🏁 對手'], tab_glossary: ['📘 Glossary', '📘 名詞辭典'], tab_about: ['ℹ️ About', 'ℹ️ 關於'],
    help: ['❓ How to play', '❓ 怎麼玩'], langBtn: ['中文', 'EN'],
    footer: ['Real sea data: Open-Meteo (ERA5 / marine). Trip outcomes are simulated from published sighting rates. A class project for Introduction to AI, NDHU. Not affiliated with any whale-watching company.',
      '真實海況資料：Open-Meteo（ERA5／海洋）。每趟出海結果依公開的目擊率模擬。國立東華大學「人工智慧概論」課堂作品，與任何賞鯨業者無關。'],
    st_day: ['Day', '日期'], st_cash: ['Cash', '現金'], st_rep: ['Reputation', '聲譽'], st_safety: ['Safety', '安全'], st_species: ['Species', '鯨豚'],
    seasonOver: ['Season over', '本季結束'],
    week: [['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], ['日', '一', '二', '三', '四', '五', '六']],
    startToPlay: ['Start a season to play.', '開始一個季節就能玩。'],

    // sea tags
    sea_closed: ['Harbour closed', '封港'], sea_danger: ['Dangerous', '危險'], sea_sick: ['Seasick risk', '會暈船'], sea_calm: ['Calm enough', '海況良好'],

    // captain
    over_h: ['🏁 The season is over', '🏁 本季結束了'], over_p: ['See your final report, or start another season.', '看看最後的成績，或開始另一個季節。'],
    finalReport: ['Final report', '最終成績'], newSeason: ['New season', '新的一季'],
    brief_h: ['🌅 Morning briefing', '🌅 早晨海況'], weekend: ['weekend', '週末'],
    fcWave: ['Forecast {0} (daily max)', '預報{0}（當天最大）'], waveTerm: ['wave height', '浪高'],
    wind: ['💨 Wind', '💨 風'], rain: ['🌧️ Rain', '🌧️ 雨量'], seasonOdds: ['📅 Season odds', '📅 季節機率'],
    seasonOddsV: ['{0} of calm trips see dolphins', '平靜的日子有 {0} 的航班看得到鯨豚'],
    beaufort: ['Beaufort', '蒲福風級'],
    growNote: ['Waves grow during the day: 07:00 ≈ 80%, 09:30 ≈ 90%, 14:00 = 100% of the daily max. {0} from {1} m · dangerous from {2} m · {3} at {4} m.',
      '浪會越到下午越大：07:00 約是當天最大浪的 80%、09:30 約 90%、14:00 是 100%。{1} m 以上{0}，{2} m 以上危險，{4} m {3}。'],
    seasickT: ['Seasick', '會暈船'], closesT: ['harbour closes', '封港'],
    closedAlert: ['⛔ The forecast is over {0} m. The harbour is closed today. No boat may leave.', '⛔ 預報超過 {0} 公尺，今天封港，所有船都不能出海。'],
    plan_h: ['🧭 Today\'s plan', '🧭 今天的計畫'], wavesAbout: ['waves ~{0} m', '浪約 {0} m'],
    guestsWant: ['~{0} guests want this trip', '約 {0} 人想搭這班'], aiChanceTitle: ['AI assistant\'s sighting chance', 'AI 助理預測的目擊機率'],
    price: ['🎟️ Ticket price', '🎟️ 票價'], cheaper: ['Cheaper: more guests', '便宜：客人多'], pricier: ['Pricier: fewer guests', '貴：客人少'],
    expGuests: ['Expected guests', '預計載客'], roughProfit: ['Rough profit if all goes well', '順利的話大約賺'],
    costNote: ['Costs: fuel {0} per trip, crew {1} if you sail, dock and insurance {2} every day. No sighting = {3}.', '成本：每班油錢 {0}，有出海就要付船員 {1}，碼頭與保險每天 {2}。沒看到鯨豚要發{3}。'],
    vouchersT: ['re-ride vouchers', '再搭乘券'],
    dangerAlert: ['⚠️ A trip you picked is in dangerous waves. Each one has a 12% accident chance and costs safety points.', '⚠️ 你選的船班浪太大，很危險：每班有 12% 機率出意外，而且會扣安全分。'],
    sickAlert: ['🤢 Some guests will get seasick on a trip you picked.', '🤢 你選的船班會有客人暈船。'],
    stayIn: ['⚓ Stay in harbour today', '⚓ 今天不出海'], setSail: ['⛵ Set sail ({0} trip{1})', '⛵ 出海（{0} 班）'],
    ai_h: ['🤖 AI assistant', '🤖 AI 助理'], standard: ['Standard', '標準版'], turbo: ['Turbo ⚡', '極速版 ⚡'],
    turboOff: ['Switched off: it used leaked data', '已停用：它用了洩漏的資料'],
    backtest: ['Backtest', '回測'], accuracy: ['accuracy', '準確率'],
    turboSay: ['“Our most accurate model ever.”', '「史上最準的模型！」'], stdSay: ['Uses only what is known before the boat leaves.', '只用出海前就知道的資料。'],
    aiNote: ['Chance that a trip sees whales or dolphins. Open the AI Lab to see how each model decides.', '每班看到鯨豚的機率。到「AI 實驗室」可以看每個模型怎麼判斷。'],
    race_h: ['🏁 Harbour race', '🏁 港口排行'], you: ['(you)', '（你）'],

    // tip
    tip_h: ['🧑‍✈️ Captain\'s tip', '🧑‍✈️ 船長建議'], useTip: ['Use this plan', '套用這個計畫'],
    tip_closed: ['The harbour is closed. Just press “Stay in harbour” and wait for tomorrow.', '今天封港，直接按「今天不出海」等明天就好。'],
    tip_none: ['Every trip is in dangerous waves today. Staying in is the safe choice: you only pay the dock fee.', '今天每班的浪都很危險，不出海最安全，只要付碼頭費。'],
    tip_sail: ['Sail {0}. {1} Price {2}: {3}', '建議出 {0}。{1}票價 {2}：{3}'],
    tip_skip: ['Skip {0}: waves are too big then. ', '{0} 浪太大，別出。'],
    tip_busy: ['busy day (weekend or summer)', '旺季或週末，客人多'], tip_quiet: ['normal day', '一般日子'], tip_rainy: ['rainy day, fewer guests', '下雨天，客人比較少'],
    tip_trust: ['Trust the Standard AI more than Turbo on rough days.', '浪大的日子，要相信標準版 AI，不要信極速版。'],

    // tutorial
    tut_h: ['❓ How to play in 4 steps', '❓ 4 步學會玩'],
    tut1: ['<b>Look at the waves.</b> Green “Calm enough” is good. Orange means seasick guests, red means danger.', '<b>先看浪。</b>綠色「海況良好」就放心出海；橘色代表客人會暈船；紅色代表危險。'],
    tut2: ['<b>Pick trips and a price.</b> Tick 07:00, 09:30 or 14:00. Mornings are calmer. NT$1,000 is a safe price; raise it on weekends and in summer.', '<b>選船班和票價。</b>勾選 07:00、09:30、14:00，早上浪比較小。票價 NT$1,000 最保險，週末和夏天可以調高。'],
    tut3: ['<b>Not sure? Press “Use this plan”.</b> The captain\'s tip picks safe trips and a price for you. Then press “Set sail”.', '<b>不知道怎麼選？按「套用這個計畫」。</b>船長建議會幫你選好安全的船班和票價，再按「出海」。'],
    tut4: ['<b>Read the report, then catch the cheating AI.</b> One AI assistant (Turbo) looks perfect but uses data it cannot have. Find it in the AI Lab and flag it.', '<b>看晚上的報告，再抓出作弊的 AI。</b>其中一個 AI 助理（極速版）看起來超準，其實偷用了不可能知道的資料。到「AI 實驗室」把它揪出來。'],
    tut_goal: ['Goal: after 30 days, have more money than the two AI companies, keep everyone safe, and see many species.', '目標：30 天後賺得比兩家 AI 公司多、保持安全、看到越多種鯨豚越好。'],
    gotIt: ['Got it, let\'s sail ⛵', '知道了，出海吧 ⛵'],

    // report
    rep_h: ['📋 Evening report · {0}', '📋 晚間報告 · {0}'],
    rep_fc: ['Forecast said {0} m · the sea really reached <b>{1} m</b> (real data).', '預報說 {0} m，實際最大浪是 <b>{1} m</b>（真實資料）。'],
    rep_closed: ['⛔ Harbour closed. Every boat stayed in.', '⛔ 封港，所有船都沒出海。'], rep_stayed: ['⚓ You stayed in harbour today.', '⚓ 你今天沒有出海。'],
    th_trip: ['Trip', '船班'], th_guests: ['Guests', '乘客'], th_waves: ['Waves', '浪高'], th_what: ['What happened', '結果'], th_happy: ['Happy', '滿意度'],
    accident: ['Accident at sea', '海上意外'], noSight: ['No sighting · vouchers given', '沒看到 · 發再搭乘券'], seasickGuests: ['seasick guests', '有人暈船'],
    newSp: ['📖 New in your species book: {0}', '📖 圖鑑新增：{0}'],
    money_h: ['💰 Money', '💰 收支'], tickets: ['Tickets', '票收'], fuel: ['Fuel', '油錢'], crewDock: ['Crew + dock + insurance', '船員＋碼頭＋保險'],
    vouchers: ['Re-ride vouchers', '再搭乘券'], accCost: ['Accident costs', '意外損失'], today: ['Today', '今天'],
    repSafety: ['Reputation {0} · Safety {1}', '聲譽 {0} · 安全 {1}'],
    rivalsToday: ['🏁 Rivals today', '🏁 對手今天'],
    rivalLine: ['{0} trip{1} at {2}, {3}/{0} saw dolphins', '{0} 班、票價 {2}，{3}/{0} 班看到鯨豚'], sailedDanger: ['· sailed in danger', '· 冒險出海'], stayedIn: ['stayed in harbour', '沒出海'],
    quiz_h: ['🎓 Captain\'s quiz', '🎓 船長小測驗'], right: ['✅ Right.', '✅ 答對了。'], wrong: ['❌ Not quite.', '❌ 不太對。'],
    seeResult: ['🏁 See the season result', '🏁 看本季成績'], nextMorning: ['Next morning →', '下一天早上 →'],

    // chart
    chart_h: ['🌊 Waves this season', '🌊 本季浪高'], chart_sub: ['real daily maximum, days you have played', '真實的每日最大浪，只顯示玩過的日子'],
    chart_note: ['Orange: seasick ({0} m). Red: dangerous ({1} m). Dashed: harbour closed ({2} m). Future days stay hidden, just like real life.', '橘線：會暈船（{0} m）。紅線：危險（{1} m）。虛線：封港（{2} m）。未來的日子看不到，跟現實一樣。'],
    cash_h: ['💰 Cash race', '💰 現金競賽'], todayFc: ['today (forecast)', '今天（預報）'],

    // AI lab
    lab_h: ['🤖 Inside the AI assistant', '🤖 AI 助理的內部'],
    lab_p: ['Both models learned from <b>{0} past trips</b> (April–October 2024 and 2025, real sea data). They never saw the season you are playing. Each one turns a few {1} into a chance of seeing whales or dolphins. The {2} show what each model relies on.',
      '兩個模型都從 <b>{0} 趟過去的航班</b>學習（2024、2025 年 4–10 月，真實海況），從沒看過你正在玩的季節。它們把幾個{1}換算成看到鯨豚的機率，{2}代表模型有多依賴那個特徵。'],
    featuresT: ['features', '特徵'], weightsT: ['weights', '權重'], featureT: ['Feature', '特徵'], weightT: ['Weight', '權重'],
    turboModel: ['⚡ Turbo model', '⚡ 極速版模型'], stdModel: ['🧠 Standard model', '🧠 標準版模型'], logisticT: ['logistic regression', '邏輯斯迴歸'],
    leak: ['leak', '洩漏'], btLine: ['{0} (train 2024 → test 2025, {1} trips)', '{0}（用 2024 訓練 → 2025 測試，{1} 趟）'],
    seasonLine: ['This season so far ({0} trips)', '本季到目前為止（{0} 趟）'], playFirst: ['play a day first', '先玩一天'],
    hunt_h: ['🕵️ Leak hunt', '🕵️ 抓洩漏'],
    hunt_done: ['<b>Case closed: <code>voucher_issued</code>.</b> A re-ride voucher is handed out <i>after</i> a trip with no sighting, so in the past data it is a perfect copy of the answer. That is why Turbo scored {0} in the backtest. This morning no voucher exists yet, so the system shows “no” and Turbo believes every trip will see dolphins, even in a storm. This is {1}: using information you cannot have when you decide. Turbo is now switched off.',
      '<b>破案：<code>voucher_issued</code>（有沒有發再搭乘券）。</b>再搭乘券是沒看到鯨豚「之後」才發的，所以在過去的資料裡，它就是答案的完美翻版。這就是極速版回測 {0} 的原因。但出海當天早上還沒有券，系統顯示「沒有」，極速版就以為每班都看得到，連暴風雨也一樣。這就是{1}：用了做決定當下不可能知道的資訊。極速版已停用。'],
    leakageT: ['data leakage', '資料洩漏'],
    hunt_q: ['Turbo looks perfect in the backtest. One of its features would never be known on the morning of a trip. Which one?', '極速版的回測看起來完美，但它有一個特徵在出海當天早上根本不可能知道。是哪一個？'],
    hint: ['Hint', '提示'], hint1: ['Turbo\'s backtest was {0}, but this season it is {1} with a Brier score of {2}.', '極速版回測是 {0}，但本季只有 {1}，Brier 分數 {2}。'],
    hint2: [' On the {0} rough-sea trips so far (waves ≥ {1} m), Standard said <b>{2}</b> on average and Turbo said <b>{3}</b>. Really seen: <b>{4}</b>.', ' 目前 {0} 趟浪大的航班（≥ {1} m）：標準版平均說 <b>{2}</b>，極速版說 <b>{3}</b>，實際看到 <b>{4}</b>。'],
    hint3: [' Look at what it says on rough days.', ' 看看它在浪大的日子怎麼說。'],
    flag: ['Flag this feature', '檢舉這個特徵'], flagWrong: ['❌ <code>{0}</code> is known before the boat leaves (from the forecast or the calendar). Keep looking.', '❌ <code>{0}</code> 在出海前就知道（從預報或日曆）。再找找看。'],
    cal_h: ['🎯 {0} this season', '🎯 本季{0}'], calibrationT: ['Calibration', '校準'], cal_sub: ['when a model says X%, how often does it happen?', '模型說 X% 的時候，實際上多常發生？'],
    model: ['Model', '模型'], says: ['says {0}–{1}%', '說 {0}–{1}%'],
    cal_note: ['Each cell: average predicted chance → real share of trips that saw dolphins (number of trips). A good model\'s two numbers are close.', '每格：平均預測機率 → 實際看到鯨豚的比例（航班數）。好的模型兩個數字會很接近。'],

    // dex
    dex_h: ['🐬 Species book', '🐬 鯨豚圖鑑'], dex_sub: ['{0} of {1} seen this season', '本季看到 {0} / {1} 種'],
    dex_p: ['Over 20 species of whales and dolphins live off eastern Taiwan, carried close by the {0}. These are the ones your guests can meet here.', '台灣東部海域有超過 20 種鯨豚，被{0}帶到近海。這些是你的乘客在這裡可能遇到的。'],
    kuroshioT: ['Kuroshio Current', '黑潮'], notSeen: ['Not seen yet', '還沒看到'], rare: ['rare', '稀有'], seenN: ['seen {0}×', '看到 {0} 次'],

    // rivals
    harbour_h: ['🏁 The harbour', '🏁 港口'], company: ['Company', '公司'], profit: ['Profit', '利潤'], youDecide: ['You decide.', '由你決定。'],
    learned_h: ['🧠 How the rivals learned', '🧠 對手怎麼學的'],
    learned_p1: ['Each rival practised 40 times on every day of the 2024–2025 seasons. In each situation (forecast wave level, weekday or weekend, busy month or not) it tried the 12 choices (0–3 trips × 3 prices), got a {0}, and kept a table of how good each choice was. Early on it tried random choices often ({1}), later it mostly picked its best.',
      '每個對手在 2024–2025 年的每一天都練習了 40 次。在每種情況下（預報浪高等級、平日或週末、是不是旺季），它嘗試 12 種選擇（0–3 班 × 3 種票價），得到{0}，並記下每個選擇有多好。一開始常常隨便試（{1}），後來大多選它覺得最好的。'],
    rewardT: ['reward', '獎勵'], explorationT: ['exploration', '探索'],
    learned_p2: ['<b>Same method, different reward:</b> Blue Fin\'s reward counts only tickets minus fuel and ignores accidents. Kuroshio\'s reward subtracts points for dangerous trips and unhappy guests. That one change is why they behave differently.',
      '<b>方法一樣，獎勵不同：</b>藍鰭的獎勵只算票收減油錢，不管意外；黑潮的獎勵會因為危險航班和客人不滿意扣分。就是這一點不同，讓它們的行為差這麼多。'],
    dayCol: ['Day', '日期'], playToSee: ['Play a day to see their choices.', '玩一天就能看到它們的選擇。'],

    // glossary
    gl_h: ['📘 Glossary', '📘 名詞辭典'], gl_sub: ['{0} sea and AI terms', '{0} 個海洋與 AI 名詞'], gl_search: ['Search… (e.g. leakage, swell, 浪高)', '搜尋…（例如：洩漏、湧浪、leakage）'],
    gl_sea: ['🌊 Sea', '🌊 海洋'], gl_ai: ['🤖 AI and data', '🤖 AI 與資料'], noMatch: ['No match.', '找不到。'],

    // start
    start_p: ['Run a Hualien whale-watching company through a real season of sea data. Beat two AI rivals and find out whether your own AI assistant can be trusted.', '用一整季的真實海況經營花蓮的賞鯨公司。打敗兩家 AI 對手，並找出你自己的 AI 助理到底能不能相信。'],
    inProgress: ['You have a season in progress (day {0}).', '你有一季還沒玩完（第 {0} 天）。'], cont: ['Continue', '繼續'],
    cname: ['Company name', '公司名稱'], days: ['days', '天'], go: ['Start the season ⛵', '開始這一季 ⛵'],
    startNote: ['Start cash {0}. One boat, 60 seats, up to three trips a day.', '起始資金 {0}。一艘船、60 個座位，每天最多三班。'],

    // settlement
    set_h: ['🏁 Season report · {0}', '🏁 本季成績 · {0}'],
    set_line: ['Profit {0} · {1} trips · {2} guests · {3} saw dolphins', '利潤 {0} · {1} 班 · {2} 位乘客 · {3} 看到鯨豚'],
    scorePart: ['Score part', '分數項目'], points: ['Points', '分數'], sp_profit: ['Profit compared with the best rival', '利潤（和最強對手比）'],
    sp_safety: ['Safety', '安全'], sp_rep: ['Reputation', '聲譽'], sp_dex: ['Species seen', '看到的鯨豚種類'],
    finalTable: ['Final harbour table', '最終港口排行'], badges: ['Badges', '成就徽章'],
    missedLeak: ['🕵️ You never caught the Turbo model\'s leak. Open the AI Lab and look at its features: one of them is only known after the trip.', '🕵️ 你沒有抓到極速版的洩漏。到「AI 實驗室」看它的特徵：其中一個要出海後才知道。'],
    playAnother: ['Play another season', '再玩一季'], close: ['Close', '關閉'],
    resetConfirm: ['Delete your saved season and start over?', '要刪除存檔、從頭開始嗎？'],

    // photos + purpose
    photo: ['Photo', '照片'],
    credits_h: ['📷 Photo credits', '📷 照片來源'],
    credits_p: ['Species photos come from Wikimedia Commons and are used under their free licences (public domain or Creative Commons). Click a name to see the original.', '鯨豚照片來自維基共享資源（Wikimedia Commons），依各自的自由授權使用（公有領域或創用 CC）。點名字可以看原圖。'],
    purpose: ['<b>Why this game?</b> AI predictions are everywhere: weather apps, loan checks, exam scores. They can look perfect and still be wrong. Here you make real decisions with an AI helper, and learn when to trust it and when to check it.',
      '<b>這個遊戲想讓你學到什麼？</b>AI 預測已經無所不在：天氣 App、貸款審核、成績預測……它們可能看起來完美，卻是錯的。在這裡你要靠 AI 助理做真實的決定，學會什麼時候可以相信它、什麼時候要檢查它。']
  };

  const BOTS = {
    bluefin: { en: ['Blue Fin Tours', 'Chases revenue. Sails whenever the harbour is open.'], zh: ['藍鰭賞鯨', '只追求營收，只要沒封港就出海。'] },
    kuroshio: { en: ['Kuroshio Calm Cruises', 'Puts safety and happy guests first.'], zh: ['黑潮安心航', '安全和客人滿意優先。'] }
  };
  const BADGES = {
    leak: ['Leak Detective', 'Found the feature the Turbo AI should never use.', '洩漏偵探', '找出極速版 AI 不該用的特徵。'],
    safe: ['Safe Captain', 'Finished the season with a perfect safety record.', '安全船長', '整季安全分數滿分。'],
    sperm: ['Giant of the Deep', 'Your guests saw a sperm whale.', '深海巨人', '乘客看到了抹香鯨。'],
    collector: ['Collector', 'Saw 6 or more species in one season.', '收藏家', '一季看到 6 種以上鯨豚。'],
    rivals: ['Top of the Harbour', 'Ended with more money than both AI rivals.', '港口第一', '賺得比兩家 AI 對手都多。'],
    quiz: ['Sea Scholar', 'Answered 80% of daily quizzes right (10 or more).', '海洋學者', '小測驗答對 80% 以上（至少 10 題）。'],
    storm: ['Storm Wise', 'Never sailed a trip in dangerous waves.', '識浪高手', '從沒在危險的浪裡出海。']
  };
  const SEASONS = { spring: ['Spring Opener', 'Calm-ish seas, few tourists. Learn the ropes.', '春季開航', '海況大多平穩、遊客不多，適合新手。'],
    summer: ['Summer Peak', 'Crowds, sperm whales, and a few days of typhoon swell.', '夏季旺季', '遊客最多、常見抹香鯨，也有幾天颱風湧浪。'],
    autumn: ['Autumn Winds', 'Northeast monsoon. Fewer calm days, harder choices.', '秋季東北風', '東北季風來了，平靜的日子少，決定比較難。'] };
  const SPECIES_FACT_ZH = {
    spinner: '花蓮最常見的鯨豚，以跳出水面旋轉聞名。', spotted: '常和飛旋海豚一起出現，年紀越大身上斑點越多。',
    risso: '全身布滿白色刮痕，沒有嘴喙，頭是圓的。', fraser: '嘴喙短、鰭小，眼睛到尾巴有一條深色帶，常成大群快速游動。',
    bottlenose: '大多數人想到「海豚」時腦中的樣子。', roughtooth: '額頭長而傾斜，常貼著海面滑行。',
    pilot: '黑色的大型海豚，頭圓圓的，以緊密的家族群生活。', melon: '名字叫鯨，其實是海豚，一群可以超過一百隻。',
    falsekiller: '台灣的珍貴稀有保育類，2026 年 8 月曾在花蓮海域出現。', sperm: '深海的巨人。2022 年花蓮航班發現率逾 6%，2026 年 7 月 163 趟中有 24 趟看到。'
  };
  const FEATURE_ZH = { wave_m: '浪高', wind_kmh: '風速', heavy_rain: '大雨', month_rate: '月份機率', afternoon: '下午班', voucher_issued: '有沒有發再搭乘券' };

  function T(key) {
    const e = S[key];
    let s = e ? (lang === 'zh' ? e[1] : e[0]) : key;
    if (!e && window.console) console.warn('i18n missing', key);
    for (let i = 1; i < arguments.length; i++) s = String(s).split('{' + (i - 1) + '}').join(arguments[i]);
    return s;
  }
  const zh = () => lang === 'zh';
  function setLang(l) { lang = l; try { localStorage.setItem(KEY, l); } catch (e) {} document.documentElement.lang = l === 'zh' ? 'zh-Hant' : 'en'; }
  document.documentElement.lang = lang === 'zh' ? 'zh-Hant' : 'en';

  window.I18N = { T, zh, setLang, get lang() { return lang; },
    bot: (id) => (BOTS[id] || {})[lang === 'zh' ? 'zh' : 'en'] || [id, ''],
    badge: (id) => { const b = BADGES[id]; return lang === 'zh' ? [b[2], b[3]] : [b[0], b[1]]; },
    season: (id) => { const s = SEASONS[id]; return lang === 'zh' ? [s[2], s[3]] : [s[0], s[1]]; },
    spName: (sp) => lang === 'zh' ? sp.zh : sp.en, spSub: (sp) => lang === 'zh' ? sp.en : sp.zh,
    spFact: (sp) => lang === 'zh' ? SPECIES_FACT_ZH[sp.id] : sp.fact,
    feature: (f) => lang === 'zh' ? `${FEATURE_ZH[f]} <span class="muted small">${f}</span>` : f };
})();
