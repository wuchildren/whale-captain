/* English / 繁體中文 for the forecast site. T('key', a, b) fills {0}, {1}. */
(function () {
  'use strict';
  const KEY = 'whalecast.lang';
  let saved = null; try { saved = localStorage.getItem(KEY); } catch (e) {}
  let lang = saved || ((navigator.language || '').toLowerCase().startsWith('zh') ? 'zh' : 'en');

  const S = {
    appName: ['WhaleCast Hualien', '花蓮賞鯨預報'], appSub: ['Is today a good day to see whales?', '今天適合去賞鯨嗎？'],
    tab_today: ['☀️ Today', '☀️ 今天'], tab_week: ['📅 7 days', '📅 7 天'], tab_hourly: ['📈 Hourly', '📈 逐時'], tab_months: ['🗓️ Best months', '🗓️ 最佳月份'],
    tab_species: ['🐬 Species', '🐬 鯨豚'], tab_prepare: ['🎒 Prepare', '🎒 出發準備'], tab_past: ['🔎 Past days', '🔎 查過去'], tab_how: ['🧠 How it works', '🧠 怎麼算的'],
    langBtn: ['中文', 'EN'], sens_label: ['I get seasick', '我暈船的程度'], sens_sensitive: ['easily', '很容易'], sens_normal: ['sometimes', '普通'], sens_tough: ['rarely', '不太會'],
    loading: ['Loading the latest forecast…', '正在讀取最新預報…'],
    live: ['Live forecast · updated {0}', '即時預報 · 更新於 {0}'],
    offline: ['⚠️ Could not reach the live forecast, so this is a saved forecast from {0}. Reload when you are online.', '⚠️ 連不上即時預報，目前顯示 {0} 存下的預報。連上網路後重新整理即可。'],
    offSeason: ['🗓️ {0} is outside the main season (April–October). Many boats run fewer trips or stop. Check with the operator before you go.', '🗓️ {0}月不是主要的賞鯨季（4–10 月），很多船班會減少或停航，出發前請先向業者確認。'],
    monthName: [['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], ['', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12']],
    week: [['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], ['週日', '週一', '週二', '週三', '週四', '週五', '週六']],
    v_great: ['Great day', '非常適合'], v_good: ['Good', '適合'], v_rough: ['Rough', '浪偏大'], v_no: ['Not recommended', '不建議'], v_cancel: ['Boats likely cancelled', '船班可能取消'],
    vd_great: ['Calm sea and a high chance of dolphins. Go!', '海況平穩、看到鯨豚的機會高，出發吧！'],
    vd_good: ['A good trip is likely. Take seasickness tablets if you are sensitive.', '大致不錯，容易暈船的話記得先吃暈船藥。'],
    vd_rough: ['Bumpy and less likely to see dolphins. Only if you do not get seasick.', '會晃、看到的機會也較低，不怕暈船再去。'],
    vd_no: ['Big waves. Choose another day if you can.', '浪很大，能換一天就換一天。'],
    vd_cancel: ['Waves or gusts are above the usual limit. Trips are usually cancelled.', '浪或陣風超過一般出航的上限，通常會停航。'],
    today: ['Today', '今天'], tomorrow: ['Tomorrow', '明天'],
    bestTime: ['Best trip: {0} · score {1}', '最佳船班：{0} · 分數 {1}'], allLeft: ['Today\'s trips have left. Here is tomorrow.', '今天的船班都出發了，以下是明天。'],
    departed: ['departed', '已出發'],
    waves: ['Waves', '浪高'], swell: ['Swell', '湧浪'], wind: ['Wind', '風速'], gust: ['Gusts', '陣風'], rainChance: ['Rain chance', '降雨機率'],
    sight: ['See dolphins', '看到鯨豚'], seasick: ['Seasick risk', '暈船風險'], temp: ['Temp', '氣溫'], uv: ['UV max', '紫外線'], sunrise: ['Sunrise', '日出'], sunset: ['Sunset', '日落'], score: ['Score', '分數'],
    sick_low: ['low', '低'], sick_medium: ['medium', '中'], sick_high: ['high', '高'],
    why: ['Why?', '為什麼？'], whyLine: ['Comfort {0} (waves) − wind {1} − rain {2} → ×60% · sighting chance {3} → ×40%', '舒適度 {0}（浪高）− 風 {1} − 雨 {2} → 佔 60% · 看到鯨豚機率 {3} → 佔 40%'],
    share: ['📋 Copy summary', '📋 複製摘要'], copied: ['Copied!', '已複製！'], addCal: ['📅 Add to calendar', '📅 加到行事曆'],
    calTitle: ['Whale watching, Hualien ({0})', '花蓮賞鯨（{0}）'],
    shareText: ['{0} {1} whale watching in Hualien: {2} (score {3}). Waves {4} m, wind {5} km/h, rain {6}%, dolphin chance {7}. — WhaleCast Hualien', '{0} {1} 花蓮賞鯨：{2}（分數 {3}）。浪高 {4} m、風速 {5} km/h、降雨 {6}%、看到鯨豚機率 {7}。— 花蓮賞鯨預報'],
    cond_h: ['Today in Hualien', '花蓮今天'],
    week_h: ['📅 Next 7 days', '📅 未來 7 天'], week_p: ['Each cell is one trip. Higher score = calmer sea and better chance of dolphins. Tap a cell for details.', '每一格是一個船班，分數越高代表海況越平穩、越有機會看到鯨豚。點一格看詳細。'],
    top3: ['🏆 Top 3 trips this week', '🏆 這週最推薦的 3 班'], forecastNote: ['Forecasts more than 3 days ahead are less certain.', '3 天以後的預報比較不準，僅供參考。'],
    hourly_h: ['📈 Hour by hour', '📈 逐時海況'], chart_wave: ['Waves and swell (m)', '浪高與湧浪（公尺）'], chart_wind: ['Wind (km/h) and rain chance (%)', '風速（km/h）與降雨機率（%）'],
    lg_wave: ['wave height', '浪高'], lg_swell: ['swell', '湧浪'], lg_wind: ['wind', '風速'], lg_gust: ['gusts', '陣風'], lg_rain: ['rain chance', '降雨機率'],
    hourlyNote: ['Shaded bands are the three departure times. Dashed lines: comfortable ({0} m) and rough ({1} m) for your seasickness setting.', '色塊是三個出發時段。虛線：依你的暈船設定，{0} m 以下舒適、{1} m 以上會很晃。'],
    months_h: ['🗓️ When is the best time of year?', '🗓️ 一年中什麼時候最適合？'],
    months_p: ['From {0} days of real sea data off Hualien (April 2024 – October 2026).', '根據花蓮外海 {0} 天的真實海況資料（2024 年 4 月 – 2026 年 10 月）。'],
    calmMorning: ['Calm mornings', '早上平靜的日子'], roughDays: ['Rough days (≥2.5 m)', '大浪日（≥2.5 m）'], avgWave: ['Avg. max wave', '平均最大浪'], sightEst: ['Dolphin chance*', '看到鯨豚機率*'],
    monthCol: ['Month', '月份'], bestMonths: ['Best months: <b>{0}</b>. Calm seas and the highest chance of dolphins.', '最推薦：<b>{0}</b>，海況最平穩、看到鯨豚的機會最高。'],
    estNote: ['* July uses a real operator log (~95% of 163 trips, 2026). Other months are estimates.', '* 7 月用的是業者的真實紀錄（2026 年 163 趟約 95%），其他月份是估計值。'],
    species_h: ['🐬 Who you might meet', '🐬 可能遇到誰'], species_p: ['Real photos from Wikimedia Commons. Bars show how likely each species is in each month (estimate).', '真實照片來自維基共享資源。長條代表每個月遇到的可能性（估計）。'],
    thisMonth: ['Likely in {0}', '{0}月常見'], allMonths: ['All species', '全部'], rare: ['rare', '稀有'], photo: ['Photo', '照片'],
    prepare_h: ['🎒 Get ready', '🎒 出發前準備'], checklist_h: ['✅ Packing checklist', '✅ 攜帶清單'], checklist_p: ['Ticks are saved on this device.', '勾選會存在這台裝置上。'],
    ck: [['Seasickness tablets (take 30–60 min before)', 'Hat and sunglasses', 'Sunscreen', 'Light rain jacket', 'Water', 'Phone or camera with a strap', 'Plastic bag (just in case)', 'Light breakfast — not too full, not empty', 'ID for boarding', 'Cash or card for the ticket'],
         ['暈船藥（出發前 30–60 分鐘吃）', '帽子和太陽眼鏡', '防曬乳', '輕便雨衣', '飲用水', '手機或相機（加掛繩）', '塑膠袋（以防萬一）', '吃點清淡早餐，不要太飽也別空腹', '登船用證件', '買票的現金或信用卡']],
    tips_h: ['🤢 Avoiding seasickness', '🤢 不暈船小撇步'],
    tips: [['Pick the early trip: the sea is usually calmest in the morning.', 'Sit in the middle or at the back of the boat, low down.', 'Look at the horizon, not at your phone.', 'Stay outside in the fresh air.', 'Set “I get seasick: easily” at the top, and the scores become stricter for you.'],
           ['選早班：早上的海通常最平靜。', '坐在船的中段或後段、比較低的位置。', '看遠方的海平線，不要一直看手機。', '待在戶外吸新鮮空氣。', '在上方把「我暈船的程度」設成「很容易」，分數會用更嚴格的標準幫你算。']],
    etiq_h: ['🐋 Watching responsibly', '🐋 友善賞鯨'],
    etiq: [['Boats should slow down and never chase or surround the animals.', 'Do not throw food or anything else into the sea.', 'Keep your voice down when the animals are close.', 'Choose operators that follow whale-watching guidelines.'],
           ['船應該減速，不追逐、不包圍鯨豚。', '不要往海裡丟食物或任何東西。', '鯨豚靠近時降低音量。', '選擇遵守賞鯨規範的業者。']],
    trip_h: ['⏱️ A typical 2-hour trip', '⏱️ 一趟兩小時的行程'],
    trip: [['Check in 30 minutes before departure at Hualien Harbour.', 'Safety briefing and life jackets.', 'About 30 minutes sailing out to the deep water.', 'Searching and watching, with a guide explaining what you see.', 'Back to the harbour. If nothing was seen, many operators offer a free re-ride.'],
           ['出發前 30 分鐘到花蓮港報到。', '安全說明、穿救生衣。', '約 30 分鐘開到外海深水區。', '尋找和觀察鯨豚，解說員現場介紹。', '回到港口。沒看到鯨豚的話，很多業者提供免費再搭一次。']],
    past_h: ['🔎 What was the sea like on…', '🔎 查某一天的海況'], past_p: ['Look up any day from April 2024 to October 2026 (real daily data), and see what score it would have had.', '查 2024 年 4 月到 2026 年 10 月的任何一天（真實每日資料），看看那天會得幾分。'],
    pickDate: ['Pick a date', '選日期'], famous: ['Try these:', '試試看：'],
    f_kongrey: ['Typhoon Kong-rey', '康芮颱風'], f_calm: ['A calm summer day', '平靜的夏日'], f_monsoon: ['Monsoon day', '東北季風日'],
    dailyMax: ['Daily max wave', '當天最大浪'], noData: ['No data for that day.', '那天沒有資料。'],
    pastNote: ['Only daily maximums exist for past days, so each trip uses a share of the daily max (07:00 ≈ 80%, 09:30 ≈ 90%, 14:00 = 100%).', '過去的日子只有每日最大值，所以每個船班用最大浪的一定比例估算（07:00 約 80%、09:30 約 90%、14:00 為 100%）。'],
    how_h: ['🧠 How the score works', '🧠 分數怎麼算'],
    gameLink: ['🎮 Bonus: the Whale-Watch Captain mini-game', '🎮 彩蛋：賞鯨船長小遊戲'],
    footer: ['Forecast and sea data: Open-Meteo. Sighting chances: press reports plus our estimates. A student project for Introduction to AI, NDHU. Not affiliated with any operator. Always follow the boat crew and official warnings.',
      '預報與海況資料：Open-Meteo。目擊機率：新聞報導加上估計。國立東華大學「人工智慧概論」學生作品，與任何業者無關。出海請以船方與官方警報為準。']
  };

  function T(key) {
    const e = S[key];
    let s = e ? (lang === 'zh' ? e[1] : e[0]) : key;
    if (!e && window.console) console.warn('lang missing', key);
    for (let i = 1; i < arguments.length; i++) s = String(s).split('{' + (i - 1) + '}').join(arguments[i]);
    return s;
  }
  function setLang(l) { lang = l; try { localStorage.setItem(KEY, l); } catch (e) {} document.documentElement.lang = l === 'zh' ? 'zh-Hant' : 'en'; }
  document.documentElement.lang = lang === 'zh' ? 'zh-Hant' : 'en';
  window.LANG = { T, setLang, zh: () => lang === 'zh', get lang() { return lang; } };
})();
