/* The AI parts:
   1. A trip log from past seasons (2024-2025), generated with the same world rules on real past sea data.
   2. Two prediction models trained on that log: "Standard" (only what is known before sailing)
      and "Turbo" (also uses voucher_issued, which is only known AFTER the trip: data leakage).
   3. Two rival companies whose policies are learned with Q-learning on the past seasons. */
(function () {
  'use strict';
  const W = window.WM;

  // ---------- 1. trip log from past seasons ----------
  function buildLog() {
    const rows = [];
    W.historyDays().forEach(day => {
      if (W.harbourClosed(day)) return;
      const res = W.simulateDay(day, { slots: [0, 1, 2], price: 1000 }, 50, 'history');
      res.trips.forEach(t => rows.push({
        date: day.date, year: +day.date.slice(0, 4), slot: t.slot, wave: t.wave, wind: day.wind, rain: day.rain,
        monthRate: W.MONTH_RATE[day.month], voucher: t.voucherIssued ? 1 : 0, spotted: t.spotted ? 1 : 0
      }));
    });
    return rows;
  }

  // ---------- 2. logistic regression ----------
  const FEATURES = {
    standard: ['wave_m', 'wind_kmh', 'heavy_rain', 'month_rate', 'afternoon'],
    turbo: ['wave_m', 'wind_kmh', 'heavy_rain', 'month_rate', 'afternoon', 'voucher_issued']
  };
  function vec(row, kind) {
    const v = [row.wave, row.wind / 10, row.rain > 20 ? 1 : 0, row.monthRate * 10, row.slot === 2 ? 1 : 0];
    if (kind === 'turbo') v.push(row.voucher);
    return v;
  }
  const sig = z => 1 / (1 + Math.exp(-z));

  function train(rows, kind) {
    const n = FEATURES[kind].length;
    const w = new Array(n + 1).fill(0);
    const X = rows.map(r => [1].concat(vec(r, kind)));
    const lr = 0.05, l2 = 0.001;
    for (let it = 0; it < 1500; it++) {
      const g = new Array(n + 1).fill(0);
      for (let i = 0; i < X.length; i++) {
        const p = sig(X[i].reduce((s, x, j) => s + x * w[j], 0));
        const e = p - rows[i].spotted;
        for (let j = 0; j <= n; j++) g[j] += e * X[i][j];
      }
      for (let j = 0; j <= n; j++) w[j] -= lr * (g[j] / X.length + (j ? l2 * w[j] : 0));
    }
    return { kind, w, features: FEATURES[kind] };
  }
  function predict(model, row) {
    const x = [1].concat(vec(row, model.kind));
    return sig(x.reduce((s, v, j) => s + v * model.w[j], 0));
  }
  function evaluate(model, rows) {
    let right = 0, brier = 0;
    rows.forEach(r => { const p = predict(model, r); right += (p >= 0.5) === (r.spotted === 1); brier += (p - r.spotted) ** 2; });
    return { accuracy: right / rows.length, brier: brier / rows.length, n: rows.length };
  }

  // ---------- 3. Q-learning rivals ----------
  const SLOT_SETS = [[], [0], [0, 1], [0, 1, 2]];
  const PRICES = [800, 1000, 1300];
  const ACTIONS = [];
  SLOT_SETS.forEach(s => PRICES.forEach(p => ACTIONS.push({ slots: s, price: p })));
  function waveBucket(w) { return w < 1 ? 0 : w < 1.5 ? 1 : w < 2 ? 2 : w < 2.5 ? 3 : 4; }
  function stateOf(day) {
    const fc = W.forecast(day);
    const busy = ({ 6: 1, 7: 1, 8: 1 })[day.month] ? 1 : 0;
    return waveBucket(fc.wave) * 4 + (W.isWeekend(day) ? 1 : 0) * 2 + busy;
  }
  const BOTS = [
    { id: 'bluefin', name: 'Blue Fin Tours', style: 'Chases revenue. Sails whenever the harbour is open.',
      // learns from revenue only and ignores accident costs: a risk-taker
      reward: r => (r.revenue - r.trips.length * W.COST.fuelPerTrip) / 10000 },
    { id: 'kuroshio', name: 'Kuroshio Calm Cruises', style: 'Puts safety and happy guests first.',
      reward: r => r.profit / 10000 - r.safetyLoss * 0.6 - (r.satAvg !== null && r.satAvg < 60 ? 1.5 : 0) }
  ];

  function trainBot(bot) {
    const days = W.historyDays();
    const Q = Array.from({ length: 20 }, () => new Array(ACTIONS.length).fill(0));
    const N = Array.from({ length: 20 }, () => new Array(ACTIONS.length).fill(0));
    const r = W.rng(W.hash('train|' + bot.id));
    const EPOCHS = 40;
    for (let ep = 0; ep < EPOCHS; ep++) {
      const eps = Math.max(0.05, 0.6 * (1 - ep / EPOCHS));
      days.forEach(day => {
        const s = stateOf(day);
        const a = r() < eps ? Math.floor(r() * ACTIONS.length) : argmax(Q[s]);
        const res = W.simulateDay(day, ACTIONS[a], 50, 'train' + ep + bot.id);
        const rew = bot.reward(res);
        N[s][a]++;
        Q[s][a] += Math.max(0.02, 1 / N[s][a]) * (rew - Q[s][a]);   // one-step Q update (gamma = 0)
      });
    }
    return Q;
  }
  function argmax(a) { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; }
  function botPlan(Q, day) { return ACTIONS[argmax(Q[stateOf(day)])]; }

  // ---------- build everything once ----------
  let cache = null;
  function init() {
    if (cache) return cache;
    const log = buildLog();
    const train24 = log.filter(r => r.year === 2024), test25 = log.filter(r => r.year === 2025);
    const models = {};
    ['standard', 'turbo'].forEach(k => {
      const backtestModel = train(train24, k);
      models[k] = train(log, k);
      models[k].backtest = evaluate(backtestModel, test25);
    });
    const bots = BOTS.map(b => Object.assign({}, b, { Q: trainBot(b) }));
    cache = { log, models, bots };
    return cache;
  }

  // Row describing a trip the morning before it sails (what the AI is allowed to know).
  function morningRow(day, slot) {
    const fc = W.forecast(day);
    return { slot, wave: +(fc.wave * W.SLOTS[slot].waveMul).toFixed(2), wind: fc.wind, rain: fc.rain,
      monthRate: W.MONTH_RATE[day.month], voucher: 0 /* unknown before sailing: the system shows "no" */ };
  }

  window.AI = { init, predict, morningRow, botPlan, FEATURES, ACTIONS };
})();
