/* Game state: one season of 30 real days, the player and two AI rivals. Saved in localStorage. */
(function () {
  'use strict';
  const W = window.WM, A = window.AI;
  const KEY = 'whaleCaptain.v1';
  const START_CASH = 500000;

  let S = null;        // current game
  let brain = null;    // trained models and bots

  function load() {
    try { const t = localStorage.getItem(KEY); if (t) S = JSON.parse(t); } catch (e) { S = null; }
    return S;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode: play without saving */ } }
  function clear() { S = null; try { localStorage.removeItem(KEY); } catch (e) {} }

  function newGame(seasonId, company) {
    const bots = {};
    brain.bots.forEach(b => { bots[b.id] = { cash: START_CASH, rep: 50, safety: 100, log: [] }; });
    S = { v: 1, seasonId, company: company || 'My Whale Co.', dayIdx: 0, cash: START_CASH, rep: 50, safety: 100,
      dex: {}, log: [], bots, aiMode: 'standard', leakFlagged: false, flags: [], quiz: { right: 0, total: 0 },
      live: { standard: [], turbo: [] }, achievements: [], done: false };
    save();
    return S;
  }

  function season() { return W.SEASONS.find(s => s.id === S.seasonId); }
  function days() { return W.seasonDays(season()); }
  function today() { return days()[S.dayIdx]; }

  function predictions(day) {
    const out = {};
    ['standard', 'turbo'].forEach(k => { out[k] = W.SLOTS.map(s => A.predict(brain.models[k], A.morningRow(day, s.id))); });
    return out;
  }

  function playDay(plan) {
    const day = today();
    const preds = predictions(day);
    const res = W.simulateDay(day, plan, S.rep, 'player|' + S.company);
    S.cash += res.profit;
    if (res.satAvg !== null) S.rep = Math.round((S.rep * 0.75 + res.satAvg * 0.25) * 10) / 10;
    S.safety = Math.max(0, S.safety - res.safetyLoss);
    res.trips.forEach(t => t.species.forEach(sp => { S.dex[sp] = (S.dex[sp] || 0) + 1; }));

    // Score both AI models on every slot of the day ("what if all three trips had sailed").
    if (!res.closed) {
      const shadow = W.simulateDay(day, { slots: [0, 1, 2], price: 1000 }, 50, 'shadow');
      shadow.trips.forEach(t => ['standard', 'turbo'].forEach(k => S.live[k].push([+preds[k][t.slot].toFixed(3), t.spotted ? 1 : 0, t.wave])));
    }

    // Rivals play the same day.
    const rivals = {};
    brain.bots.forEach(b => {
      const st = S.bots[b.id];
      const p = A.botPlan(b.Q, day);
      const r = W.simulateDay(day, p, st.rep, b.id);
      st.cash += r.profit;
      if (r.satAvg !== null) st.rep = Math.round((st.rep * 0.75 + r.satAvg * 0.25) * 10) / 10;
      st.safety = Math.max(0, st.safety - r.safetyLoss);
      st.log.push({ date: day.date, plan: p, profit: r.profit });
      rivals[b.id] = { plan: p, profit: r.profit, trips: r.trips.length, spotted: r.trips.filter(t => t.spotted).length, safetyLoss: r.safetyLoss };
    });

    const entry = { date: day.date, plan, aiMode: S.aiMode, preds: preds[S.aiMode].map(p => +p.toFixed(3)), result: res,
      cash: S.cash, rep: S.rep, safety: S.safety, rivals };
    S.log.push(entry);
    S.dayIdx++;
    if (S.dayIdx >= days().length) finish();
    save();
    return entry;
  }

  function liveScore(kind) {
    const a = S.live[kind];
    if (!a.length) return null;
    let right = 0, brier = 0;
    a.forEach(([p, y]) => { right += (p >= 0.5) === (y === 1); brier += (p - y) ** 2; });
    return { accuracy: right / a.length, brier: brier / a.length, n: a.length };
  }

  function flagFeature(f) {
    if (!S.flags.includes(f)) S.flags.push(f);
    let correct = false;
    if (f === 'voucher_issued') { S.leakFlagged = true; S.aiMode = 'standard'; correct = true; unlock('leak'); }
    save();
    return correct;
  }
  function setMode(m) { if (!(m === 'turbo' && S.leakFlagged)) { S.aiMode = m; save(); } }

  function answerQuiz(right) { S.quiz.total++; if (right) S.quiz.right++; save(); }

  function unlock(id) { if (!S.achievements.includes(id)) S.achievements.push(id); }

  const BADGES = {
    leak: { icon: '🕵️', name: 'Leak Detective', desc: 'Found the feature the Turbo AI should never use.' },
    safe: { icon: '🛟', name: 'Safe Captain', desc: 'Finished the season with a perfect safety record.' },
    sperm: { icon: '🐳', name: 'Giant of the Deep', desc: 'Your guests saw a sperm whale.' },
    collector: { icon: '📖', name: 'Collector', desc: 'Saw 6 or more species in one season.' },
    rivals: { icon: '🏆', name: 'Top of the Harbour', desc: 'Ended with more money than both AI rivals.' },
    quiz: { icon: '🎓', name: 'Sea Scholar', desc: 'Answered 80% of daily quizzes right (10 or more).' },
    storm: { icon: '🌊', name: 'Storm Wise', desc: 'Never sailed a trip in dangerous waves.' }
  };

  function finish() {
    S.done = true;
    if (S.safety === 100) unlock('safe');
    if (S.dex.sperm) unlock('sperm');
    if (Object.keys(S.dex).length >= 6) unlock('collector');
    if (brain.bots.every(b => S.cash > S.bots[b.id].cash)) unlock('rivals');
    if (S.quiz.total >= 10 && S.quiz.right / S.quiz.total >= 0.8) unlock('quiz');
    if (!S.log.some(e => e.result.trips.some(t => t.danger))) unlock('storm');
  }

  function settlement() {
    const profit = S.cash - START_CASH;
    const best = Math.max.apply(null, brain.bots.map(b => S.bots[b.id].cash - START_CASH));
    const profitPts = Math.max(0, Math.min(40, 40 * (best > 0 ? profit / best : 1)));
    const safetyPts = 25 * S.safety / 100;
    const repPts = 20 * Math.min(1, S.rep / 90);
    const dexPts = 15 * Math.min(1, Object.keys(S.dex).length / 7);
    const score = Math.round(profitPts + safetyPts + repPts + dexPts);
    const grade = score >= 80 ? 'A' : score >= 65 ? 'B' : score >= 50 ? 'C' : 'D';
    const trips = S.log.reduce((n, e) => n + e.result.trips.length, 0);
    const seen = S.log.reduce((n, e) => n + e.result.trips.filter(t => t.spotted).length, 0);
    const pax = S.log.reduce((n, e) => n + e.result.trips.reduce((m, t) => m + t.pax, 0), 0);
    return { profit, score, grade, parts: { profitPts, safetyPts, repPts, dexPts }, trips, seen, pax };
  }

  function init() { brain = A.init(); return brain; }

  window.GAME = { init, load, save, clear, newGame, season, days, today, predictions, playDay, liveScore,
    flagFeature, setMode, answerQuiz, settlement, BADGES, START_CASH, get state() { return S; }, get brain() { return brain; } };
})();
