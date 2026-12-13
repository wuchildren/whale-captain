/* Glossary (sea + AI terms) and the one-question daily quiz. */
(function () {
  'use strict';
  const TERMS = [
    // sea
    { id: 'wave', cat: 'Sea', en: 'Wave height', zh: '浪高', def: 'Height from the bottom to the top of a wave. Here: the daily maximum off Hualien, in metres.' },
    { id: 'swell', cat: 'Sea', en: 'Swell', zh: '湧浪', def: 'Waves made by distant wind or storms that travel far. A typhoon hundreds of km away can send swell to Hualien on a sunny day.' },
    { id: 'beaufort', cat: 'Sea', en: 'Beaufort scale', zh: '蒲福風級', def: 'A 0–12 scale of wind strength by what you see on the sea. Force 6 (39–49 km/h) means large waves and white foam everywhere.' },
    { id: 'seasick', cat: 'Sea', en: 'Seasickness', zh: '暈船', def: 'Nausea from the boat moving. In this game guests start to feel it at 1.8 m waves, and they leave unhappy.' },
    { id: 'smallcraft', cat: 'Sea', en: 'Harbour closure', zh: '封港／禁止出海', def: 'When the sea is too rough, boats may not leave. In this game the harbour closes at 3.5 m.' },
    { id: 'kuroshio', cat: 'Sea', en: 'Kuroshio Current', zh: '黑潮', def: 'A warm, fast ocean current flowing north along eastern Taiwan. It brings food, so whales and dolphins come close to Hualien.' },
    { id: 'monsoon', cat: 'Sea', en: 'Northeast monsoon', zh: '東北季風', def: 'Steady winds from the northeast in autumn and winter. They make the sea off eastern Taiwan rough for months.' },
    { id: 'typhoon', cat: 'Sea', en: 'Typhoon', zh: '颱風', def: 'A tropical storm. On 2024-10-31 Typhoon Kong-rey pushed the waves off Hualien to 10.8 m in our data.' },
    { id: 'pod', cat: 'Sea', en: 'Pod (group)', zh: '鯨豚群', def: 'A group of whales or dolphins seen together. A trip can meet more than one pod.' },
    { id: 'voucher', cat: 'Sea', en: 'Re-ride voucher', zh: '再搭乘券', def: 'If no whales or dolphins are seen, guests get a voucher to ride again for free. It is given AFTER the trip.' },
    // AI / data
    { id: 'probability', cat: 'AI', en: 'Probability', zh: '機率', def: 'How likely something is, from 0% to 100%. 90% still means 1 trip in 10 sees nothing.' },
    { id: 'logistic', cat: 'AI', en: 'Logistic regression', zh: '邏輯斯迴歸', def: 'A simple model that turns a weighted sum of features into a probability between 0 and 1. Both of our AI assistants use it.' },
    { id: 'feature', cat: 'AI', en: 'Feature', zh: '特徵', def: 'One piece of input a model looks at, such as wave height or time of day.' },
    { id: 'weight', cat: 'AI', en: 'Weight', zh: '權重', def: 'How much a model relies on a feature. A big negative weight on wave height means "rough sea, lower chance".' },
    { id: 'training', cat: 'AI', en: 'Training data', zh: '訓練資料', def: 'Past examples a model learns from. Our models learn from 2024–2025 trips and never see the season you are playing.' },
    { id: 'backtest', cat: 'AI', en: 'Backtest', zh: '回測', def: 'Testing a model on past data it did not train on. Here: train on 2024, test on 2025.' },
    { id: 'accuracy', cat: 'AI', en: 'Accuracy', zh: '準確率', def: 'Share of predictions that were right. Careful: if 80% of trips see dolphins, always saying "yes" is already 80% accurate.' },
    { id: 'brier', cat: 'AI', en: 'Brier score', zh: 'Brier 分數', def: 'Average squared gap between predicted probability and what happened. Lower is better; 0 is perfect.' },
    { id: 'calibration', cat: 'AI', en: 'Calibration', zh: '校準', def: 'A model is well calibrated if, of all the trips it gives 70%, about 70% really see dolphins.' },
    { id: 'leakage', cat: 'AI', en: 'Data leakage', zh: '資料洩漏', def: 'When a model uses information that is not available at the moment you must decide. It looks perfect in tests and fails in real life.' },
    { id: 'overfit', cat: 'AI', en: 'Overfitting', zh: '過度擬合', def: 'Learning the noise in past data instead of the real pattern, so the model does worse on new data.' },
    { id: 'qlearning', cat: 'AI', en: 'Q-learning', zh: 'Q 學習', def: 'A reinforcement-learning method: try actions, get rewards, and keep a table of how good each action is in each situation.' },
    { id: 'reward', cat: 'AI', en: 'Reward', zh: '獎勵', def: 'The score a learning agent tries to maximise. Change the reward and you change the behaviour: our two rivals differ only in reward.' },
    { id: 'epsilon', cat: 'AI', en: 'Exploration (epsilon)', zh: '探索率', def: 'How often an agent tries a random action to learn, instead of the best one it knows.' },
    { id: 'seed', cat: 'AI', en: 'Random seed', zh: '亂數種子', def: 'A starting number for random draws. Same seed, same results: that is why a season replays the same way.' },
    { id: 'simulation', cat: 'AI', en: 'Simulation', zh: '模擬', def: 'Running a model of the world instead of the real thing. The sea data is real; each trip result is drawn from probabilities.' }
  ];

  const QUIZ = [
    { q: 'The Turbo AI scores 100% in the backtest. What should you ask first?', o: ['Can I trust it completely?', 'Which features does it use, and are they known before the boat leaves?', 'Can it be even faster?'], a: 1, t: 'leakage' },
    { q: 'If 80% of trips see dolphins, a model that always says "yes" has accuracy…', o: ['0%', '50%', '80%'], a: 2, t: 'accuracy' },
    { q: 'Why can a sunny, windless day still have big waves in Hualien?', o: ['Swell from a distant storm', 'The moon is full', 'Tourists make waves'], a: 0, t: 'swell' },
    { q: 'Which current brings whales and dolphins close to Hualien?', o: ['Gulf Stream', 'Kuroshio', 'Humboldt'], a: 1, t: 'kuroshio' },
    { q: 'The two rival companies use the same learning method. What makes them behave differently?', o: ['Different rewards', 'Different sea data', 'Different random luck only'], a: 0, t: 'reward' },
    { q: 'When is a re-ride voucher given?', o: ['Before boarding', 'After a trip with no sighting', 'On weekends'], a: 1, t: 'voucher' },
    { q: 'A model says 90% for each of 10 trips. How many trips with no sighting is normal?', o: ['0', 'About 1', 'About 5'], a: 1, t: 'probability' },
    { q: 'What does a big negative weight on "wave_m" mean?', o: ['Rougher sea, lower chance', 'Rougher sea, higher chance', 'Waves do not matter'], a: 0, t: 'weight' },
    { q: 'Our AI was trained on 2024–2025. Why not on the season you are playing?', o: ['That would be using the future', 'The data was too big', 'No reason'], a: 0, t: 'training' },
    { q: 'Lower Brier score means…', o: ['Worse probabilities', 'Better probabilities', 'More passengers'], a: 1, t: 'brier' },
    { q: 'In autumn the sea off eastern Taiwan is often rough because of…', o: ['The northeast monsoon', 'Earthquakes', 'Fewer boats'], a: 0, t: 'monsoon' },
    { q: 'Why does the same season replay exactly the same way?', o: ['A fixed random seed', 'The internet caches it', 'It is not random at all'], a: 0, t: 'seed' },
    { q: 'Exploration (epsilon) in Q-learning means…', o: ['Sometimes trying a random action', 'Sailing far away', 'Deleting old data'], a: 0, t: 'epsilon' },
    { q: 'Overfitting means a model…', o: ['Learns the noise and fails on new data', 'Is too small', 'Uses too few features'], a: 0, t: 'overfit' },
    { q: 'Which is the most common species off Hualien?', o: ['Sperm whale', 'Spinner dolphin', 'False killer whale'], a: 1, t: 'pod' }
  ];

  window.GL = { TERMS, QUIZ };
})();
