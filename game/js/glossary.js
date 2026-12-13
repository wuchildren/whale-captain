/* Glossary (sea + AI terms) and the one-question daily quiz, in English and Chinese. */
(function () {
  'use strict';
  const TERMS = [
    // sea
    { id: 'wave', cat: 'Sea', en: 'Wave height', zh: '浪高', def: 'Height from the bottom to the top of a wave. Here: the daily maximum off Hualien, in metres.', zdef: '浪從最低點到最高點的高度。這裡用的是花蓮外海每天的最大浪高，單位是公尺。' },
    { id: 'swell', cat: 'Sea', en: 'Swell', zh: '湧浪', def: 'Waves made by distant wind or storms that travel far. A typhoon hundreds of km away can send swell to Hualien on a sunny day.', zdef: '遠方的風或暴風雨造成、傳得很遠的浪。幾百公里外的颱風，可能讓晴天的花蓮也有大浪。' },
    { id: 'beaufort', cat: 'Sea', en: 'Beaufort scale', zh: '蒲福風級', def: 'A 0–12 scale of wind strength by what you see on the sea. Force 6 (39–49 km/h) means large waves and white foam everywhere.', zdef: '用海面樣子判斷風力的 0–12 級量表。6 級（時速 39–49 公里）時浪很大、到處是白色浪花。' },
    { id: 'seasick', cat: 'Sea', en: 'Seasickness', zh: '暈船', def: 'Nausea from the boat moving. In this game guests start to feel it at 1.8 m waves, and they leave unhappy.', zdef: '船搖晃造成的噁心想吐。在遊戲裡浪高 1.8 公尺以上客人就會暈船，滿意度下降。' },
    { id: 'smallcraft', cat: 'Sea', en: 'Harbour closure', zh: '封港／禁止出海', def: 'When the sea is too rough, boats may not leave. In this game the harbour closes at 3.5 m.', zdef: '海況太差時，船不能出港。遊戲裡浪高 3.5 公尺就封港。' },
    { id: 'kuroshio', cat: 'Sea', en: 'Kuroshio Current', zh: '黑潮', def: 'A warm, fast ocean current flowing north along eastern Taiwan. It brings food, so whales and dolphins come close to Hualien.', zdef: '沿著台灣東部往北流的溫暖強勁洋流，帶來豐富食物，所以鯨豚會靠近花蓮。' },
    { id: 'monsoon', cat: 'Sea', en: 'Northeast monsoon', zh: '東北季風', def: 'Steady winds from the northeast in autumn and winter. They make the sea off eastern Taiwan rough for months.', zdef: '秋冬從東北方吹來的穩定強風，讓台灣東部海面好幾個月都浪很大。' },
    { id: 'typhoon', cat: 'Sea', en: 'Typhoon', zh: '颱風', def: 'A tropical storm. On 2024-10-31 Typhoon Kong-rey pushed the waves off Hualien to 10.8 m in our data.', zdef: '熱帶氣旋。2024-10-31 康芮颱風讓資料中花蓮外海的浪高達到 10.8 公尺。' },
    { id: 'pod', cat: 'Sea', en: 'Pod (group)', zh: '鯨豚群', def: 'A group of whales or dolphins seen together. A trip can meet more than one pod.', zdef: '一起出現的一群鯨豚。一趟出海可能遇到好幾群。' },
    { id: 'voucher', cat: 'Sea', en: 'Re-ride voucher', zh: '再搭乘券', def: 'If no whales or dolphins are seen, guests get a voucher to ride again for free. It is given AFTER the trip.', zdef: '沒看到鯨豚時，乘客可以拿到免費再搭一次的票券。它是在出海「之後」才發的。' },
    // AI / data
    { id: 'probability', cat: 'AI', en: 'Probability', zh: '機率', def: 'How likely something is, from 0% to 100%. 90% still means 1 trip in 10 sees nothing.', zdef: '某件事發生的可能性，從 0% 到 100%。90% 代表 10 班裡還是會有 1 班沒看到。' },
    { id: 'logistic', cat: 'AI', en: 'Logistic regression', zh: '邏輯斯迴歸', def: 'A simple model that turns a weighted sum of features into a probability between 0 and 1. Both of our AI assistants use it.', zdef: '把特徵加權相加後，換算成 0 到 1 之間機率的簡單模型。遊戲裡兩個 AI 助理都用它。' },
    { id: 'feature', cat: 'AI', en: 'Feature', zh: '特徵', def: 'One piece of input a model looks at, such as wave height or time of day.', zdef: '模型看的一項輸入資料，例如浪高或出發時間。' },
    { id: 'weight', cat: 'AI', en: 'Weight', zh: '權重', def: 'How much a model relies on a feature. A big negative weight on wave height means "rough sea, lower chance".', zdef: '模型有多依賴某個特徵。浪高的權重是很大的負數，代表「浪越大、機率越低」。' },
    { id: 'training', cat: 'AI', en: 'Training data', zh: '訓練資料', def: 'Past examples a model learns from. Our models learn from 2024–2025 trips and never see the season you are playing.', zdef: '模型用來學習的過去例子。遊戲的模型只學 2024–2025 年的航班，看不到你正在玩的季節。' },
    { id: 'backtest', cat: 'AI', en: 'Backtest', zh: '回測', def: 'Testing a model on past data it did not train on. Here: train on 2024, test on 2025.', zdef: '用模型沒學過的過去資料來測試它。這裡是用 2024 年訓練、2025 年測試。' },
    { id: 'accuracy', cat: 'AI', en: 'Accuracy', zh: '準確率', def: 'Share of predictions that were right. Careful: if 80% of trips see dolphins, always saying "yes" is already 80% accurate.', zdef: '猜對的比例。小心：如果 80% 的航班都看得到，永遠猜「看得到」就有 80% 準確率。' },
    { id: 'brier', cat: 'AI', en: 'Brier score', zh: 'Brier 分數', def: 'Average squared gap between predicted probability and what happened. Lower is better; 0 is perfect.', zdef: '預測機率和實際結果差距的平方平均。越低越好，0 是完美。' },
    { id: 'calibration', cat: 'AI', en: 'Calibration', zh: '校準', def: 'A model is well calibrated if, of all the trips it gives 70%, about 70% really see dolphins.', zdef: '模型說 70% 的那些航班，真的大約有 70% 看到鯨豚，就代表校準得好。' },
    { id: 'leakage', cat: 'AI', en: 'Data leakage', zh: '資料洩漏', def: 'When a model uses information that is not available at the moment you must decide. It looks perfect in tests and fails in real life.', zdef: '模型用了做決定當下拿不到的資訊。測試時看起來完美，實際使用時就失靈。' },
    { id: 'overfit', cat: 'AI', en: 'Overfitting', zh: '過度擬合', def: 'Learning the noise in past data instead of the real pattern, so the model does worse on new data.', zdef: '模型學到過去資料裡的雜訊而不是真正的規律，遇到新資料時表現變差。' },
    { id: 'qlearning', cat: 'AI', en: 'Q-learning', zh: 'Q 學習', def: 'A reinforcement-learning method: try actions, get rewards, and keep a table of how good each action is in each situation.', zdef: '一種強化學習方法：嘗試行動、得到獎勵，並記下每種情況下每個行動有多好。' },
    { id: 'reward', cat: 'AI', en: 'Reward', zh: '獎勵', def: 'The score a learning agent tries to maximise. Change the reward and you change the behaviour: our two rivals differ only in reward.', zdef: '學習中的 AI 想盡量拿高的分數。換了獎勵就換了行為：兩家對手只差在獎勵不同。' },
    { id: 'epsilon', cat: 'AI', en: 'Exploration (epsilon)', zh: '探索率', def: 'How often an agent tries a random action to learn, instead of the best one it knows.', zdef: 'AI 多常隨機嘗試新行動來學習，而不是選它目前認為最好的。' },
    { id: 'seed', cat: 'AI', en: 'Random seed', zh: '亂數種子', def: 'A starting number for random draws. Same seed, same results: that is why a season replays the same way.', zdef: '隨機抽樣的起始數字。種子一樣，結果就一樣，所以同一季每次重玩都相同。' },
    { id: 'simulation', cat: 'AI', en: 'Simulation', zh: '模擬', def: 'Running a model of the world instead of the real thing. The sea data is real; each trip result is drawn from probabilities.', zdef: '用模型代替真實世界來執行。海況是真的，每趟出海的結果是依機率抽出來的。' }
  ];

  const QUIZ = [
    { q: 'The Turbo AI scores 100% in the backtest. What should you ask first?', o: ['Can I trust it completely?', 'Which features does it use, and are they known before the boat leaves?', 'Can it be even faster?'],
      zq: '極速版 AI 回測 100%，你第一個該問什麼？', zo: ['我可以完全相信它嗎？', '它用了哪些特徵？出海前就知道嗎？', '它可以再快一點嗎？'], a: 1, t: 'leakage' },
    { q: 'If 80% of trips see dolphins, a model that always says "yes" has accuracy…', o: ['0%', '50%', '80%'],
      zq: '如果 80% 的航班看得到鯨豚，永遠猜「看得到」的模型準確率是…', zo: ['0%', '50%', '80%'], a: 2, t: 'accuracy' },
    { q: 'Why can a sunny, windless day still have big waves in Hualien?', o: ['Swell from a distant storm', 'The moon is full', 'Tourists make waves'],
      zq: '為什麼晴天沒風，花蓮還是可能浪很大？', zo: ['遠方暴風雨傳來的湧浪', '因為滿月', '遊客太多'], a: 0, t: 'swell' },
    { q: 'Which current brings whales and dolphins close to Hualien?', o: ['Gulf Stream', 'Kuroshio', 'Humboldt'],
      zq: '哪一道洋流把鯨豚帶到花蓮近海？', zo: ['墨西哥灣流', '黑潮', '洪堡德洋流'], a: 1, t: 'kuroshio' },
    { q: 'The two rival companies use the same learning method. What makes them behave differently?', o: ['Different rewards', 'Different sea data', 'Different random luck only'],
      zq: '兩家對手用一樣的學習方法，為什麼行為不同？', zo: ['獎勵不同', '海況資料不同', '只是運氣不同'], a: 0, t: 'reward' },
    { q: 'When is a re-ride voucher given?', o: ['Before boarding', 'After a trip with no sighting', 'On weekends'],
      zq: '再搭乘券什麼時候發？', zo: ['上船前', '沒看到鯨豚的航班結束後', '週末'], a: 1, t: 'voucher' },
    { q: 'A model says 90% for each of 10 trips. How many trips with no sighting is normal?', o: ['0', 'About 1', 'About 5'],
      zq: '模型對 10 班都說 90%，沒看到鯨豚的班數多少算正常？', zo: ['0 班', '大約 1 班', '大約 5 班'], a: 1, t: 'probability' },
    { q: 'What does a big negative weight on "wave_m" mean?', o: ['Rougher sea, lower chance', 'Rougher sea, higher chance', 'Waves do not matter'],
      zq: '「浪高」的權重是很大的負數，代表什麼？', zo: ['浪越大，機率越低', '浪越大，機率越高', '浪高不重要'], a: 0, t: 'weight' },
    { q: 'Our AI was trained on 2024–2025. Why not on the season you are playing?', o: ['That would be using the future', 'The data was too big', 'No reason'],
      zq: 'AI 用 2024–2025 年訓練，為什麼不用你正在玩的季節？', zo: ['那等於偷看未來', '資料太大', '沒有原因'], a: 0, t: 'training' },
    { q: 'Lower Brier score means…', o: ['Worse probabilities', 'Better probabilities', 'More passengers'],
      zq: 'Brier 分數越低代表…', zo: ['機率預測越差', '機率預測越好', '乘客越多'], a: 1, t: 'brier' },
    { q: 'In autumn the sea off eastern Taiwan is often rough because of…', o: ['The northeast monsoon', 'Earthquakes', 'Fewer boats'],
      zq: '秋天台灣東部海面常常浪很大，是因為…', zo: ['東北季風', '地震', '船變少'], a: 0, t: 'monsoon' },
    { q: 'Why does the same season replay exactly the same way?', o: ['A fixed random seed', 'The internet caches it', 'It is not random at all'],
      zq: '為什麼同一季每次重玩都一模一樣？', zo: ['固定的亂數種子', '網路有快取', '完全沒有隨機'], a: 0, t: 'seed' },
    { q: 'Exploration (epsilon) in Q-learning means…', o: ['Sometimes trying a random action', 'Sailing far away', 'Deleting old data'],
      zq: 'Q 學習裡的「探索」是指…', zo: ['有時候隨機嘗試新行動', '開船到很遠的地方', '刪掉舊資料'], a: 0, t: 'epsilon' },
    { q: 'Overfitting means a model…', o: ['Learns the noise and fails on new data', 'Is too small', 'Uses too few features'],
      zq: '過度擬合是指模型…', zo: ['學到雜訊，遇到新資料就失靈', '太小', '用的特徵太少'], a: 0, t: 'overfit' },
    { q: 'Which is the most common species off Hualien?', o: ['Sperm whale', 'Spinner dolphin', 'False killer whale'],
      zq: '花蓮外海最常見的鯨豚是哪一種？', zo: ['抹香鯨', '飛旋海豚', '偽虎鯨'], a: 1, t: 'pod' }
  ];

  window.GL = { TERMS, QUIZ };
})();
