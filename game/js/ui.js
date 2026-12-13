/* Everything on screen, in English or Chinese (js/i18n.js). */
(function () {
  'use strict';
  const W = window.WM, G = window.GAME, GL = window.GL, L = window.I18N, T = L.T;
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const money = n => (n < 0 ? '−' : '') + 'NT$' + Math.abs(Math.round(n)).toLocaleString('en-US');
  const pct = (x, d = 0) => (x * 100).toFixed(d) + '%';
  const wk = d => T('week')[d];
  const SP = {}; W.SPECIES.forEach(s => { SP[s.id] = s; });
  const termOf = id => GL.TERMS.find(t => t.id === id) || {};
  const tName = t => L.zh() ? t.zh : t.en;
  const tDef = t => L.zh() ? t.zdef : t.def;
  const term = (id, text) => `<abbr class="g" data-term="${id}" title="${esc(tDef(termOf(id)) || '')}">${text}</abbr>`;
  const plural = n => (L.zh() || n === 1) ? '' : 's';
  const botName = b => L.bot(b.id)[0], botStyle = b => L.bot(b.id)[1];

  let draft = { slots: [0, 1], price: 1000 };
  let chosenSeason = 'spring';

  function seaTag(w) {
    if (w >= W.LIMITS.closed) return `<span class="tag t-closed">${T('sea_closed')}</span>`;
    if (w >= W.LIMITS.danger) return `<span class="tag t-danger">${T('sea_danger')}</span>`;
    if (w >= W.LIMITS.seasick) return `<span class="tag t-sick">${T('sea_sick')}</span>`;
    return `<span class="tag t-calm">${T('sea_calm')}</span>`;
  }
  function beaufort(k) { const t = [1, 6, 12, 20, 29, 39, 50, 62, 75, 89, 103, 118]; let b = 0; while (b < t.length && k >= t[b]) b++; return b; }
  function fcDay(day) { const fc = W.forecast(day); return Object.assign({}, day, { wave: fc.wave, wind: fc.wind, rain: fc.rain }); }

  // ---------- static chrome (header buttons, tabs, footer) ----------
  function renderChrome() {
    document.title = L.zh() ? '花蓮賞鯨船長 · Whale-Watch Captain' : 'Whale-Watch Captain · 花蓮賞鯨船長';
    $('#brandTitle').textContent = T('title');
    $('#brandSub').textContent = T('subtitle');
    $('#helpBtn').textContent = T('help');
    $('#langBtn').textContent = T('langBtn');
    document.querySelectorAll('#tabs button').forEach(b => { b.textContent = T('tab_' + b.dataset.tab); });
    $('#footText').textContent = T('footer');
  }

  // ---------- header ----------
  function renderStats() {
    const S = G.state;
    if (!S) { $('#stats').innerHTML = ''; return; }
    const days = G.days();
    const d = S.done ? days[days.length - 1] : G.today();
    $('#stats').innerHTML = [
      [T('st_day'), S.done ? T('seasonOver') : `${S.dayIdx + 1} / ${days.length} · ${wk(d.weekday)} ${d.date.slice(5)}`],
      [T('st_cash'), money(S.cash)],
      [T('st_rep'), Math.round(S.rep) + ' / 100'],
      [T('st_safety'), S.safety + ' / 100'],
      [T('st_species'), Object.keys(S.dex).length + ' / ' + W.SPECIES.length]
    ].map(([k, v]) => `<div class="stat"><small>${k}</small><b>${v}</b></div>`).join('');
  }

  // ---------- captain's tip ----------
  function captainTip(day) {
    const fc = W.forecast(day);
    if (W.harbourClosed(day)) return { text: T('tip_closed'), plan: { slots: [], price: draft.price } };
    const waveAt = s => fc.wave * W.SLOTS[s].waveMul;
    let slots = [0, 1, 2].filter(s => waveAt(s) < W.LIMITS.seasick);
    if (!slots.length) slots = [0, 1, 2].filter(s => waveAt(s) < W.LIMITS.danger).slice(0, 1);
    if (!slots.length) return { text: T('tip_none'), plan: { slots: [], price: draft.price } };
    const skipped = [0, 1, 2].filter(s => !slots.includes(s));
    const busy = W.isWeekend(day) || [6, 7, 8].includes(day.month);
    const rainy = fc.rain > 10;
    const price = rainy ? 900 : busy ? 1200 : 1000;
    const why = rainy ? T('tip_rainy') : busy ? T('tip_busy') : T('tip_quiet');
    const times = slots.map(s => W.SLOTS[s].time).join(L.zh() ? '、' : ', ');
    const skip = skipped.length ? T('tip_skip', skipped.map(s => W.SLOTS[s].time).join(L.zh() ? '、' : ', ')) : '';
    return { text: T('tip_sail', times, skip, money(price), why) + (fc.wave >= W.LIMITS.seasick ? ' ' + T('tip_trust') : ''), plan: { slots, price } };
  }

  // ---------- captain ----------
  function renderCaptain() {
    const S = G.state, el = $('#tab-captain');
    if (!S) { el.innerHTML = `<div class="card">${T('startToPlay')}</div>`; return; }
    if (S.done) {
      el.innerHTML = `<div class="card"><h3>${T('over_h')}</h3><p>${T('over_p')}</p><div class="row"><button class="btn" id="seeEnd">${T('finalReport')}</button><button class="btn ghost" id="again">${T('newSeason')}</button></div></div>`;
      $('#seeEnd').onclick = showSettlement; $('#again').onclick = showStart; return;
    }

    const day = G.today(), fc = W.forecast(day), closed = W.harbourClosed(day);
    const preds = G.predictions(day);
    const mode = S.aiMode, p = preds[mode];
    const m = G.brain.models;
    const pseudo = fcDay(day);
    const want = W.passengersPerTrip(pseudo, draft.price, S.rep, draft.slots);
    const estPax = draft.slots.reduce((n, s) => n + Math.min(W.CAPACITY, Math.round(want[s] || 0)), 0);
    const estProfit = draft.slots.length ? estPax * draft.price - draft.slots.length * W.COST.fuelPerTrip - W.COST.crewPerDay - W.COST.fixedPerDay : -W.COST.fixedPerDay;
    const dangerSel = draft.slots.some(s => fc.wave * W.SLOTS[s].waveMul >= W.LIMITS.danger);
    const sickSel = draft.slots.some(s => fc.wave * W.SLOTS[s].waveMul >= W.LIMITS.seasick);
    const tip = captainTip(day);
    const n = draft.slots.length;

    el.innerHTML = `
    <div class="card tip" style="margin-bottom:14px"><div class="row between"><div style="flex:1;min-width:240px"><b>${T('tip_h')}</b> <span class="small">${tip.text}</span></div><button class="btn" id="useTip">${T('useTip')}</button></div></div>
    <div class="grid g3">
      <div class="card">
        <h3>${T('brief_h')} <small>${wk(day.weekday)} ${day.date}${W.isWeekend(day) ? ' · ' + T('weekend') : ''}</small></h3>
        <div class="row between"><div><div class="muted small">${T('fcWave', term('wave', T('waveTerm')))}</div><div class="big">${fc.wave.toFixed(1)} m</div></div><div>${seaTag(fc.wave)}</div></div>
        <div class="hr"></div>
        <div class="row between small"><span>${T('wind')}</span><b>${fc.wind} km/h · ${term('beaufort', T('beaufort'))} ${beaufort(fc.wind)}</b></div>
        <div class="row between small"><span>${T('rain')}</span><b>${fc.rain} mm</b></div>
        <div class="row between small"><span>${T('seasonOdds')}</span><b>${T('seasonOddsV', pct(W.MONTH_RATE[day.month]))}</b></div>
        <div class="hr"></div>
        <div class="muted small">${T('growNote', term('seasick', T('seasickT')), W.LIMITS.seasick, W.LIMITS.danger, term('smallcraft', T('closesT')), W.LIMITS.closed)}</div>
        ${closed ? `<div class="alert red" style="margin-top:10px">${T('closedAlert', W.LIMITS.closed)}</div>` : ''}
      </div>

      <div class="card">
        <h3>${T('plan_h')}</h3>
        ${W.SLOTS.map(s => {
          const w = +(fc.wave * s.waveMul).toFixed(2), on = draft.slots.includes(s.id);
          const g = Math.min(W.CAPACITY, Math.round(want[s.id] || W.passengersPerTrip(pseudo, draft.price, S.rep, [s.id])[s.id]));
          return `<label class="slot ${on ? 'on' : ''}"><input type="checkbox" data-slot="${s.id}" ${on ? 'checked' : ''} ${closed ? 'disabled' : ''}>
            <div><span class="time">${s.time}</span> <span class="muted small">${T('wavesAbout', w.toFixed(1))}</span> ${seaTag(w)}
            <div class="small muted">${T('guestsWant', g)}</div></div>
            <div class="small" title="${T('aiChanceTitle')}">🤖 ${pct(p[s.id])}</div></label>`;
        }).join('')}
        <div class="row between small" style="margin-top:6px"><span>${T('price')}</span><b id="priceLbl">${money(draft.price)}</b></div>
        <input type="range" id="price" min="600" max="1500" step="50" value="${draft.price}" ${closed ? 'disabled' : ''}>
        <div class="row between small muted"><span>${T('cheaper')}</span><span>${T('pricier')}</span></div>
        <div class="hr"></div>
        <div class="row between small"><span>${T('expGuests')}</span><b>${closed ? 0 : estPax}</b></div>
        <div class="row between small"><span>${T('roughProfit')}</span><b class="${estProfit >= 0 ? 'pos' : 'neg'}">${money(closed ? -W.COST.fixedPerDay : estProfit)}</b></div>
        <div class="small muted">${T('costNote', money(W.COST.fuelPerTrip), money(W.COST.crewPerDay), money(W.COST.fixedPerDay), term('voucher', T('vouchersT')))}</div>
        ${dangerSel && !closed ? `<div class="alert red" style="margin-top:10px">${T('dangerAlert')}</div>` : sickSel && !closed ? `<div class="alert" style="margin-top:10px">${T('sickAlert')}</div>` : ''}
        <div style="margin-top:12px"><button class="btn block" id="sail">${closed || !n ? T('stayIn') : T('setSail', n, plural(n))}</button></div>
      </div>

      <div class="card">
        <h3>${T('ai_h')}</h3>
        <div class="switch"><button data-mode="standard" class="${mode === 'standard' ? 'on' : ''}">${T('standard')}</button><button data-mode="turbo" class="turbo ${mode === 'turbo' ? 'on' : ''}" ${S.leakFlagged ? `disabled title="${T('turboOff')}"` : ''}>${S.leakFlagged ? '<s>' + T('turbo') + '</s>' : T('turbo')}</button></div>
        <p class="small">${mode === 'turbo'
          ? `<span class="tag t-gold">${term('backtest', T('backtest'))} ${term('accuracy', T('accuracy'))} ${pct(m.turbo.backtest.accuracy)}</span><br>${T('turboSay')}`
          : `<span class="tag t-info">${term('backtest', T('backtest'))} ${term('accuracy', T('accuracy'))} ${pct(m.standard.backtest.accuracy)}</span><br>${T('stdSay')}`}</p>
        ${W.SLOTS.map(s => `<div class="small row between"><span>${s.time}</span><b>${pct(p[s.id])}</b></div><div class="meter" style="margin-bottom:8px"><i style="width:${p[s.id] * 100}%;${mode === 'turbo' ? 'background:var(--gold)' : ''}"></i></div>`).join('')}
        <div class="small muted">${T('aiNote')}</div>
        <div class="hr"></div>
        <h3>${T('race_h')}</h3>
        ${leaderRows()}
      </div>
    </div>`;

    el.querySelectorAll('input[data-slot]').forEach(cb => cb.onchange = () => {
      const s = +cb.dataset.slot;
      draft.slots = cb.checked ? draft.slots.concat(s).sort() : draft.slots.filter(x => x !== s);
      renderCaptain();
    });
    const pr = $('#price');
    pr.oninput = () => { $('#priceLbl').textContent = money(+pr.value); };
    pr.onchange = () => { draft.price = +pr.value; renderCaptain(); };
    el.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { G.setMode(b.dataset.mode); renderCaptain(); });
    $('#useTip').onclick = () => { draft = { slots: tip.plan.slots.slice(), price: tip.plan.price }; renderCaptain(); };
    $('#sail').onclick = sail;
  }

  function leaderRows() {
    const S = G.state, list = [{ name: S.company + ' ' + T('you'), cash: S.cash, you: true }]
      .concat(G.brain.bots.map(b => ({ name: botName(b), cash: S.bots[b.id].cash })))
      .sort((a, b) => b.cash - a.cash);
    return `<table>${list.map((r, i) => `<tr><td>${['🥇', '🥈', '🥉'][i]} ${r.you ? '<b>' + esc(r.name) + '</b>' : esc(r.name)}</td><td class="num">${money(r.cash)}</td></tr>`).join('')}</table>`;
  }

  function sail() {
    const day = G.today();
    const plan = W.harbourClosed(day) ? { slots: [], price: draft.price } : { slots: draft.slots.slice(), price: draft.price };
    const entry = G.playDay(plan);
    renderAll();
    showDayReport(entry);
  }

  // ---------- day report ----------
  function showDayReport(e) {
    const S = G.state, r = e.result;
    const day = W.DAYS.find(d => d.date === e.date), fc = W.forecast(day);
    const q = GL.QUIZ[(S.log.length - 1) % GL.QUIZ.length];
    const qq = L.zh() ? q.zq : q.q, qo = L.zh() ? q.zo : q.o;
    const fuel = r.trips.length * W.COST.fuelPerTrip, vouch = r.trips.reduce((n, t) => n + t.voucherCost, 0);
    const inc = r.trips.filter(t => t.incident).length * W.COST.incident;
    const crew = r.trips.length ? W.COST.crewPerDay : 0;
    const allSp = r.trips.flatMap(t => t.species);
    const newSp = [...new Set(allSp.filter(sp => S.dex[sp] === allSp.filter(x => x === sp).length))];
    open(`
      <h2>${T('rep_h', e.date)}</h2>
      <p class="muted small">${T('rep_fc', fc.wave.toFixed(1), day.wave.toFixed(1))}</p>
      ${r.closed ? `<div class="alert red">${T('rep_closed')}</div>` : !r.trips.length ? `<div class="alert">${T('rep_stayed')}</div>` : `
      <table><tr><th>${T('th_trip')}</th><th class="num">${T('th_guests')}</th><th class="num">${T('th_waves')}</th><th>${T('th_what')}</th><th class="num">${T('th_happy')}</th></tr>
      ${r.trips.map(t => `<tr><td>${t.time}</td><td class="num">${t.pax}</td><td class="num">${t.wave.toFixed(1)} m</td>
        <td>${t.incident ? `<span class="tag t-closed">${T('accident')}</span> ` : ''}${t.spotted ? t.species.map(s => `${SP[s].icon} ${L.spName(SP[s])}`).join(L.zh() ? '、' : ', ') : `<span class="tag t-sick">${T('noSight')}</span>`}${t.seasick ? ` <span class="tag t-sick">${T('seasickGuests')}</span>` : ''}</td>
        <td class="num">${Math.round(t.sat)}</td></tr>`).join('')}</table>`}
      ${newSp.length ? `<div class="alert green" style="margin-top:10px">${T('newSp', '')}<div class="newsp">${newSp.map(s => `<figure><img src="../img/${s}.jpg" alt="${esc(L.spName(SP[s]))}"><figcaption><b>${L.spName(SP[s])}</b><br><span class="small muted">${L.spSub(SP[s])}</span></figcaption></figure>`).join('')}</div></div>` : ''}
      <div class="grid g2" style="margin-top:12px">
        <div class="card"><h3>${T('money_h')}</h3>
          <div class="row between small"><span>${T('tickets')}</span><b class="pos">${money(r.revenue)}</b></div>
          <div class="row between small"><span>${T('fuel')}</span><span>${money(-fuel)}</span></div>
          <div class="row between small"><span>${T('crewDock')}</span><span>${money(-(crew + W.COST.fixedPerDay))}</span></div>
          ${vouch ? `<div class="row between small"><span>${T('vouchers')}</span><span>${money(-vouch)}</span></div>` : ''}
          ${inc ? `<div class="row between small"><span>${T('accCost')}</span><span class="neg">${money(-inc)}</span></div>` : ''}
          <div class="hr"></div><div class="row between"><b>${T('today')}</b><b class="${r.profit >= 0 ? 'pos' : 'neg'}">${money(r.profit)}</b></div>
          <div class="small muted">${T('repSafety', Math.round(e.rep), e.safety)}${r.safetyLoss ? ` <span class="neg">(−${r.safetyLoss})</span>` : ''}</div>
        </div>
        <div class="card"><h3>${T('rivalsToday')}</h3>
          ${G.brain.bots.map(b => { const x = e.rivals[b.id]; return `<div class="small"><b>${botName(b)}</b>: ${x.trips ? T('rivalLine', x.trips, plural(x.trips), money(x.plan.price), x.spotted) + (x.safetyLoss ? ` <span class="neg">${T('sailedDanger')}</span>` : '') : T('stayedIn')} · <span class="${x.profit >= 0 ? 'pos' : 'neg'}">${money(x.profit)}</span></div>`; }).join('<div class="hr"></div>')}
        </div>
      </div>
      <div class="card quiz" style="margin-top:12px"><h3>${T('quiz_h')}</h3><p>${esc(qq)}</p>
        ${qo.map((o, i) => `<button data-i="${i}">${esc(o)}</button>`).join('')}<div id="qfb" class="small"></div></div>
      <div style="margin-top:14px"><button class="btn block" id="next">${S.done ? T('seeResult') : T('nextMorning')}</button></div>`);
    let answered = false;
    $('#sheet').querySelectorAll('.quiz button').forEach(b => b.onclick = () => {
      if (answered) return; answered = true;
      const ok = +b.dataset.i === q.a;
      G.answerQuiz(ok);
      b.classList.add(ok ? 'right' : 'wrong');
      $('#sheet').querySelectorAll('.quiz button')[q.a].classList.add('right');
      const t = termOf(q.t);
      $('#qfb').innerHTML = `${ok ? T('right') : T('wrong')} <b>${tName(t)}${L.zh() ? '（' + t.en + '）' : ' (' + t.zh + ')'}</b>: ${esc(tDef(t))}`;
    });
    $('#next').onclick = () => { close(); if (G.state.done) showSettlement(); };
  }

  // ---------- sea chart ----------
  function renderChart() {
    const S = G.state, el = $('#tab-chart');
    if (!S) { el.innerHTML = ''; return; }
    el.innerHTML = `<div class="card"><h3>${T('chart_h')} <small>${T('chart_sub')}</small></h3><canvas id="cv1" height="260"></canvas>
      <div class="small muted">${T('chart_note', W.LIMITS.seasick, W.LIMITS.danger, W.LIMITS.closed)}</div></div>
      <div class="card" style="margin-top:14px"><h3>${T('cash_h')}</h3><canvas id="cv2" height="240"></canvas>
      <div class="small"><span style="color:var(--teal)">■</span> ${esc(S.company)} &nbsp; <span style="color:var(--orange)">■</span> ${L.bot('bluefin')[0]} &nbsp; <span style="color:var(--sky)">■</span> ${L.bot('kuroshio')[0]}</div></div>`;
    requestAnimationFrame(drawCharts);
  }
  function setupCanvas(c) {
    const dpr = window.devicePixelRatio || 1, w = c.clientWidth, h = +c.getAttribute('height');
    c.width = w * dpr; c.height = h * dpr; c.style.height = h + 'px';
    const x = c.getContext('2d'); x.scale(dpr, dpr); return { x, w, h };
  }
  function drawCharts() {
    const S = G.state, c1 = $('#cv1'), c2 = $('#cv2');
    if (!S || !c1 || !c1.clientWidth) return;
    const days = G.days(), played = days.slice(0, S.dayIdx);
    { const { x, w, h } = setupCanvas(c1), pad = 34, maxY = Math.max(4, ...played.map(d => d.wave)) + 0.3;
      const X = i => pad + (w - pad - 10) * (i / (days.length - 1)), Y = v => h - 22 - (h - 34) * (v / maxY);
      x.font = '11px system-ui'; x.fillStyle = '#9dbbd3';
      for (let v = 0; v <= maxY; v += 1) { x.fillText(v + ' m', 2, Y(v) + 4); x.strokeStyle = 'rgba(36,85,125,.5)'; x.beginPath(); x.moveTo(pad, Y(v)); x.lineTo(w - 10, Y(v)); x.stroke(); }
      [[W.LIMITS.seasick, '#ffa94d', []], [W.LIMITS.danger, '#ff6b6b', []], [W.LIMITS.closed, '#ff6b6b', [5, 4]]].forEach(([v, col, dash]) => { x.setLineDash(dash); x.strokeStyle = col; x.beginPath(); x.moveTo(pad, Y(v)); x.lineTo(w - 10, Y(v)); x.stroke(); });
      x.setLineDash([]);
      days.forEach((d, i) => { if (i % 5 === 0) x.fillText(d.date.slice(5), X(i) - 12, h - 6); });
      if (played.length) {
        x.strokeStyle = '#37d1c4'; x.lineWidth = 2.5; x.beginPath(); played.forEach((d, i) => i ? x.lineTo(X(i), Y(d.wave)) : x.moveTo(X(i), Y(d.wave))); x.stroke(); x.lineWidth = 1;
        played.forEach((d, i) => { const e = S.log[i]; x.fillStyle = e.result.trips.length ? '#37d1c4' : '#9dbbd3'; x.beginPath(); x.arc(X(i), Y(d.wave), 3.5, 0, 7); x.fill(); });
      }
      if (!S.done) { const fc = W.forecast(days[S.dayIdx]); x.fillStyle = '#ffcf5a'; x.beginPath(); x.arc(X(S.dayIdx), Y(fc.wave), 5, 0, 7); x.fill(); x.fillText(T('todayFc'), X(S.dayIdx) - 30, Y(fc.wave) - 9); }
    }
    { const { x, w, h } = setupCanvas(c2), pad = 64;
      const series = [{ col: '#37d1c4', v: [G.START_CASH].concat(S.log.map(e => e.cash)) }];
      const cols = { bluefin: '#ffa94d', kuroshio: '#6cc4ff' };
      G.brain.bots.forEach(b => { let c = G.START_CASH; series.push({ col: cols[b.id], v: [c].concat(S.bots[b.id].log.map(l => (c += l.profit))) }); });
      const all = series.flatMap(s => s.v), lo = Math.min(...all), hi = Math.max(...all, lo + 1);
      const X = i => pad + (w - pad - 10) * (i / days.length), Y = v => h - 18 - (h - 30) * ((v - lo) / (hi - lo));
      x.font = '11px system-ui'; x.fillStyle = '#9dbbd3';
      [lo, (lo + hi) / 2, hi].forEach(v => { x.fillText(money(v).replace('NT$', '$'), 2, Y(v) + 4); x.strokeStyle = 'rgba(36,85,125,.5)'; x.beginPath(); x.moveTo(pad, Y(v)); x.lineTo(w - 10, Y(v)); x.stroke(); });
      series.forEach(s => { x.strokeStyle = s.col; x.lineWidth = 2.2; x.beginPath(); s.v.forEach((v, i) => i ? x.lineTo(X(i), Y(v)) : x.moveTo(X(i), Y(v))); x.stroke(); });
    }
  }

  // ---------- AI lab ----------
  function renderAILab() {
    const S = G.state, el = $('#tab-ailab');
    if (!S) { el.innerHTML = ''; return; }
    const m = G.brain.models;
    const card = k => {
      const md = m[k], live = G.liveScore(k);
      const ws = md.w.slice(1), mx = Math.max(...ws.map(Math.abs));
      return `<div class="card"><h3>${k === 'turbo' ? T('turboModel') : T('stdModel')} <small>${term('logistic', T('logisticT'))}</small></h3>
        <table><tr><th>${term('feature', T('featureT'))}</th><th>${term('weight', T('weightT'))}</th></tr>
        ${md.features.map((f, i) => `<tr><td><code>${L.feature(f)}</code>${S.leakFlagged && f === 'voucher_issued' ? ` <span class="tag t-danger">${T('leak')}</span>` : ''}</td><td><div class="row"><div class="meter" style="flex:1"><i style="width:${Math.abs(ws[i]) / mx * 100}%;background:${ws[i] < 0 ? 'var(--red)' : 'var(--green)'}"></i></div><span class="small" style="width:46px;text-align:right">${ws[i].toFixed(2)}</span></div></td></tr>`).join('')}</table>
        <div class="hr"></div>
        <div class="row between small"><span>${T('btLine', term('backtest', T('backtest')), md.backtest.n)}</span><b>${pct(md.backtest.accuracy, 1)} · ${term('brier', 'Brier')} ${md.backtest.brier.toFixed(3)}</b></div>
        <div class="row between small"><span>${T('seasonLine', live ? live.n : 0)}</span><b>${live ? `${pct(live.accuracy, 1)} · Brier ${live.brier.toFixed(3)}` : T('playFirst')}</b></div>
      </div>`;
    };
    const ls = G.liveScore('turbo');
    const rough = k => S.live[k].filter(x => x[2] >= W.LIMITS.seasick);
    const rS = rough('standard'), rT = rough('turbo');
    const avg = (a, i) => a.reduce((s, x) => s + x[i], 0) / a.length;
    const roughHint = rT.length >= 2 ? T('hint2', rT.length, W.LIMITS.seasick, pct(avg(rS, 0)), pct(avg(rT, 0)), pct(avg(rT, 1))) : T('hint3');
    el.innerHTML = `
      <div class="card"><h3>${T('lab_h')}</h3><p class="small">${T('lab_p', G.brain.log.length, term('feature', T('featuresT')), term('weight', T('weightsT')))}</p></div>
      <div class="grid g2" style="margin-top:14px">${card('standard')}${card('turbo')}</div>
      <div class="card" style="margin-top:14px"><h3>${T('hunt_h')}</h3>
        ${S.leakFlagged ? `<div class="alert green">${T('hunt_done', pct(m.turbo.backtest.accuracy), term('leakage', T('leakageT')))}</div>`
        : `<p class="small">${T('hunt_q')} ${ls && ls.n >= 6 ? `<br><span class="tag t-gold">${T('hint')}</span> ${T('hint1', pct(m.turbo.backtest.accuracy), pct(ls.accuracy), ls.brier.toFixed(3))}${roughHint}` : ''}</p>
           <div class="row"><select id="flagSel" style="max-width:320px">${m.turbo.features.map(f => `<option value="${f}">${L.zh() ? ({ wave_m: '浪高', wind_kmh: '風速', heavy_rain: '大雨', month_rate: '月份機率', afternoon: '下午班', voucher_issued: '有沒有發再搭乘券' })[f] + ' (' + f + ')' : f}</option>`).join('')}</select><button class="btn warn" id="flagBtn">${T('flag')}</button></div><div id="flagFb" class="small" style="margin-top:8px"></div>`}
      </div>
      <div class="card" style="margin-top:14px"><h3>${T('cal_h', term('calibration', T('calibrationT')))} <small>${T('cal_sub')}</small></h3>${calTable()}</div>`;
    const fb = $('#flagBtn');
    if (fb) fb.onclick = () => {
      const f = $('#flagSel').value;
      if (G.flagFeature(f)) { renderAll(); switchTab('ailab'); }
      else $('#flagFb').innerHTML = T('flagWrong', esc(f));
    };
  }
  function calTable() {
    const bins = [[0, 0.5], [0.5, 0.7], [0.7, 0.85], [0.85, 1.01]];
    const row = k => bins.map(([a, b]) => { const xs = G.state.live[k].filter(([p]) => p >= a && p < b); if (!xs.length) return '<td class="num muted">–</td>'; const pr = xs.reduce((s, [p]) => s + p, 0) / xs.length, ac = xs.reduce((s, [, y]) => s + y, 0) / xs.length; return `<td class="num">${pct(pr)} → <b>${pct(ac)}</b> <span class="muted">(${xs.length})</span></td>`; }).join('');
    return `<table><tr><th>${T('model')}</th>${bins.map(([a, b]) => `<th class="num">${T('says', Math.round(a * 100), Math.min(100, Math.round(b * 100)))}</th>`).join('')}</tr>
      <tr><td>${T('standard')}</td>${row('standard')}</tr><tr><td>${T('turbo')}</td>${row('turbo')}</tr></table>
      <div class="small muted">${T('cal_note')}</div>`;
  }

  // ---------- species ----------
  function renderDex() {
    const S = G.state, el = $('#tab-dex');
    const dex = S ? S.dex : {};
    el.innerHTML = `<div class="card"><h3>${T('dex_h')} <small>${T('dex_sub', Object.keys(dex).length, W.SPECIES.length)}</small></h3>
      <p class="small muted">${T('dex_p', term('kuroshio', T('kuroshioT')))}</p></div>
      <div class="dex" style="margin-top:14px">${W.SPECIES.map(s => { const n = dex[s.id] || 0; return `<div class="card sp ${n ? '' : 'locked'}">${photo(s, !n)}<div class="nm"><b>${n ? L.spName(s) : '???'}</b><br>${n ? L.spSub(s) : T('notSeen')}</div>${s.rare ? `<span class="tag t-gold">${T('rare')}</span> ` : ''}${n ? `<span class="tag t-info">${T('seenN', n)}</span><p class="small">${esc(L.spFact(s))}</p>${credit(s.id)}` : ''}</div>`; }).join('')}</div>`;
  }
  function photo(s, locked) {
    return `<div class="ph"><img src="../img/${s.id}.jpg" alt="${locked ? T('notSeen') : esc(L.spName(s))}" loading="lazy"></div>`;
  }
  function credit(id) {
    const c = (window.PHOTOS || {})[id]; if (!c) return '';
    return `<div class="credit">${T('photo')}: <a href="${esc(c.page)}" target="_blank" rel="noopener">${esc(c.artist)}</a> · ${esc(c.license)}</div>`;
  }

  // ---------- rivals ----------
  function renderRivals() {
    const S = G.state, el = $('#tab-rivals');
    if (!S) { el.innerHTML = ''; return; }
    const rows = [{ name: S.company + ' ' + T('you'), st: { cash: S.cash, rep: S.rep, safety: S.safety }, style: T('youDecide') }]
      .concat(G.brain.bots.map(b => ({ name: botName(b), st: S.bots[b.id], style: botStyle(b) })));
    el.innerHTML = `<div class="card"><h3>${T('harbour_h')}</h3><table><tr><th>${T('company')}</th><th class="num">${T('st_cash')}</th><th class="num">${T('profit')}</th><th class="num">${T('st_rep')}</th><th class="num">${T('st_safety')}</th></tr>
      ${rows.map(r => `<tr><td><b>${esc(r.name)}</b><div class="small muted">${esc(r.style)}</div></td><td class="num">${money(r.st.cash)}</td><td class="num ${r.st.cash >= G.START_CASH ? 'pos' : 'neg'}">${money(r.st.cash - G.START_CASH)}</td><td class="num">${Math.round(r.st.rep)}</td><td class="num">${r.st.safety}</td></tr>`).join('')}</table></div>
      <div class="card" style="margin-top:14px"><h3>${T('learned_h')} <small>${term('qlearning', 'Q-learning')}</small></h3>
        <p class="small">${T('learned_p1', term('reward', T('rewardT')), term('epsilon', T('explorationT')))}</p>
        <p class="small">${T('learned_p2')}</p>
        <table><tr><th>${T('dayCol')}</th>${G.brain.bots.map(b => `<th>${botName(b)}</th>`).join('')}</tr>
        ${S.log.slice(-7).reverse().map((e, i) => `<tr><td>${e.date.slice(5)}</td>${G.brain.bots.map(b => { const l = S.bots[b.id].log[S.log.length - 1 - i]; return `<td class="small">${l.plan.slots.length ? l.plan.slots.map(s => W.SLOTS[s].time).join(', ') + ' · ' + money(l.plan.price) : T('stayedIn')}</td>`; }).join('')}</tr>`).join('') || `<tr><td colspan="3" class="muted">${T('playToSee')}</td></tr>`}</table>
      </div>`;
  }

  // ---------- glossary ----------
  function renderGlossary() {
    const el = $('#tab-glossary');
    el.innerHTML = `<div class="card"><h3>${T('gl_h')} <small>${T('gl_sub', GL.TERMS.length)}</small></h3><input type="search" id="gq" placeholder="${T('gl_search')}"></div><div class="card" style="margin-top:14px" id="glist"></div>`;
    const draw = () => {
      const q = ($('#gq').value || '').toLowerCase();
      const xs = GL.TERMS.filter(t => !q || (t.en + t.zh + t.def + t.zdef).toLowerCase().includes(q));
      $('#glist').innerHTML = ['Sea', 'AI'].map(cat => { const ys = xs.filter(t => t.cat === cat); return ys.length ? `<h3>${cat === 'Sea' ? T('gl_sea') : T('gl_ai')}</h3>` + ys.map(t => `<div class="term" id="term-${t.id}"><b>${tName(t)}</b> · ${L.zh() ? t.en : t.zh}<div class="small">${esc(tDef(t))}</div></div>`).join('') : ''; }).join('') || `<p class="muted">${T('noMatch')}</p>`;
    };
    $('#gq').oninput = draw; draw();
  }

  // ---------- about ----------
  function renderAbout() {
    const zh = L.zh();
    $('#tab-about').innerHTML = zh ? `<div class="grid g2">
      <div class="card"><h3>🐋 這是什麼？</h3>
        <p>你要在花蓮經營一家賞鯨公司一整季。每天決定要出哪些船班、票價多少。浪高、風和雨都是那一天的<b>真實</b>數值，兩家 AI 對手也在同樣的日子出海。</p>
        <p>你的 AI 助理會預測看到鯨豚的機率。其中極速版看起來完美無缺，身為船長，你要查出它到底能不能相信。</p>
        <h3>怎麼玩</h3>
        <ol class="small"><li>看早晨海況和 AI 的機率，或直接參考「船長建議」。</li><li>選船班（07:00、09:30、14:00）和票價。</li><li>出海、看晚間報告、回答小測驗。</li><li>30 天後依金錢、聲譽、安全和鯨豚種類評分。</li></ol></div>
      <div class="card"><h3>📊 資料與誠實聲明</h3>
        <ul class="small">
          <li><b>海況（真實）：</b>花蓮港外海（北緯 23.98°、東經 121.72°）2024 年 4 月到 2026 年 10 月每天的最大浪高、湧浪、風、雨和雲量，來自 <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> 海洋與歷史天氣 API（ERA5 再分析資料），共 ${W.DAYS.length} 天。</li>
          <li><b>目擊機率（真實數字＋估計）：</b>7 月使用業者 2026 年 7 月 163 趟、約 95% 的紀錄（新聞報導）；「從花蓮港出海九成以上看得到」是報導中的常見說法；抹香鯨 2022 年發現率逾 6%，2026 年 7 月 163 趟中有 24 趟。其他月份和各物種比例是我的估計。</li>
          <li><b>模擬：</b>每趟出海的結果、乘客數、票價和成本，都依機率抽出，使用固定亂數種子，同一季每次重玩都一樣。</li>
          <li><b>不偷看未來：</b>AI 模型只用 2024–2025 年訓練；早上的預報是真實值加上小誤差；未來的日子不顯示。</li>
          <li>這是課堂作品，不是實際出海的建議，也與任何業者無關。</li></ul></div>
      <div class="card"><h3>🧠 用到的課程內容</h3>
        <ul class="small"><li><b>第 11 週 · 排行榜遊戲：</b>資料洩漏，極速版刻意重現再搭乘券的陷阱。</li>
          <li><b>第 11 週 · Kaggle：</b>用模型沒學過的資料回測。</li>
          <li><b>第 12 週 · LLM 怎麼運作：</b>機率，以及為什麼 90% 還是會失手。</li>
          <li><b>期中專題：</b>Q-learning 對手，這次改成不同的獎勵。</li></ul></div>
      <div class="card"><h3>🛠️ 怎麼做的</h3>
        <p class="small">純 HTML、CSS、JavaScript，沒有伺服器。<code>tools/build_data.py</code> 下載海況資料；模型在你打開網頁時於瀏覽器中訓練：AI 助理用邏輯斯迴歸，對手用一步 Q-learning。進度只存在這個瀏覽器。</p>
        <button class="btn ghost" id="resetBtn">🗑️ 刪除存檔</button></div></div>`
    : `<div class="grid g2">
      <div class="card"><h3>🐋 What is this?</h3>
        <p>You run a whale-watching company in Hualien for one season. Every day you choose which trips to sail and what to charge. The waves, wind and rain are the <b>real</b> values for that day. Two AI rivals sail the same days.</p>
        <p>Your AI assistant predicts the chance of seeing whales or dolphins. One version, Turbo, looks perfect. Your job as captain is to find out whether you can trust it.</p>
        <h3>How to play</h3>
        <ol class="small"><li>Read the morning briefing and the AI's chances, or follow the captain's tip.</li><li>Pick trips (07:00, 09:30, 14:00) and a ticket price.</li><li>Set sail, read the evening report, answer the quiz.</li><li>After 30 days: money, reputation, safety and species decide your grade.</li></ol></div>
      <div class="card"><h3>📊 Data and honesty</h3>
        <ul class="small">
          <li><b>Sea and weather (real):</b> daily maximum wave height, swell, wind, rain and cloud off Hualien harbour (23.98° N, 121.72° E), April 2024 – October 2026, from the <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> Marine and Historical Weather APIs (ERA5 reanalysis). ${W.DAYS.length} days.</li>
          <li><b>Sighting chances (real figures + our estimates):</b> July uses an operator's July 2026 log of about 95% of 163 trips, as reported in the press. “Over 90% from Hualien harbour” is the general figure in news reports. Sperm whales: over 6% of trips in 2022, 24 of 163 trips in July 2026. The other months and the species shares are our estimates.</li>
          <li><b>Simulated:</b> each trip's result, guest numbers, prices and costs. They are drawn from probabilities with a fixed seed, so a season replays the same way.</li>
          <li><b>No peeking:</b> the AI models train on 2024–2025 only, and the morning forecast is the real value with a small error. Future days stay hidden.</li>
          <li>This is a class project. It is not advice for real boat operations and is not linked to any company.</li></ul></div>
      <div class="card"><h3>🧠 What I used from the course</h3>
        <ul class="small"><li><b>Week 11 · Leaderboard game:</b> data leakage. The Turbo model repeats the voucher trick on purpose.</li>
          <li><b>Week 11 · Kaggle:</b> backtesting on data the model did not train on.</li>
          <li><b>Week 12 · How LLMs work:</b> probabilities, and why 90% still means some misses.</li>
          <li><b>Midterm:</b> Q-learning rivals, now with different rewards.</li></ul></div>
      <div class="card"><h3>🛠️ How it is built</h3>
        <p class="small">Plain HTML, CSS and JavaScript, no server. <code>tools/build_data.py</code> downloads the sea data. The models are trained in your browser when the page opens: logistic regression for the assistant, one-step Q-learning for the rivals. Progress is saved in this browser only.</p>
        <button class="btn ghost" id="resetBtn">🗑️ Reset my saved game</button></div></div>`;
    $('#tab-about').insertAdjacentHTML('beforeend', `<div class="card" style="margin-top:14px"><h3>${T('credits_h')}</h3><p class="small muted">${T('credits_p')}</p>
      <table>${W.SPECIES.map(s => { const c = (window.PHOTOS || {})[s.id] || {}; return `<tr><td class="small">${L.spName(s)}</td><td class="small"><a href="${esc(c.page || '#')}" target="_blank" rel="noopener">${esc(c.artist || '')}</a></td><td class="small">${esc(c.license || '')}</td></tr>`; }).join('')}</table></div>`);
    $('#resetBtn').onclick = () => { if (confirm(T('resetConfirm'))) { G.clear(); renderAll(); showStart(); } };
  }

  // ---------- tutorial ----------
  function showTutorial(after) {
    open(`<h2>${T('tut_h')}</h2>
      <ol class="tut">${['tut1', 'tut2', 'tut3', 'tut4'].map(k => `<li>${T(k)}</li>`).join('')}</ol>
      <div class="alert green">${T('tut_goal')}</div>
      <div style="margin-top:14px"><button class="btn block" id="tutOk">${T('gotIt')}</button></div>`);
    $('#tutOk').onclick = () => { try { localStorage.setItem('whaleCaptain.tutorial', '1'); } catch (e) {} close(); if (after) after(); };
  }

  // ---------- start + settlement ----------
  function showStart() {
    const S = G.state;
    open(`<h2>🐋 ${T('title')}</h2><p class="muted">${T('subtitle')} · ${T('start_p')}</p>
      <div class="alert green small" style="margin-bottom:12px">${T('purpose')}</div>
      ${S && !S.done ? `<div class="alert" style="margin:10px 0">${T('inProgress', S.dayIdx + 1)} <button class="btn" id="cont" style="margin-left:8px">${T('cont')}</button></div>` : ''}
      <label class="small muted">${T('cname')}</label><input type="text" id="cname" maxlength="28" value="${esc((S && S.company) || (L.zh() ? '花蓮藍潮賞鯨' : 'Hualien Blue Tides'))}">
      <div class="seasons">${W.SEASONS.map(s => { const [nm, bl] = L.season(s.id); return `<button class="season ${s.id === chosenSeason ? 'on' : ''}" data-s="${s.id}"><b>${nm}</b><span class="small muted">${L.zh() ? s.name : s.zh} · ${s.from.slice(0, 7)} · ${s.days} ${T('days')}</span><div class="small">${bl}</div></button>`; }).join('')}</div>
      <button class="btn block" id="go">${T('go')}</button>
      <p class="small muted" style="margin-top:10px">${T('startNote', money(G.START_CASH))}</p>`);
    $('#sheet').querySelectorAll('.season').forEach(b => b.onclick = () => { chosenSeason = b.dataset.s; $('#sheet').querySelectorAll('.season').forEach(x => x.classList.toggle('on', x === b)); });
    $('#go').onclick = () => {
      G.newGame(chosenSeason, $('#cname').value.trim()); draft = { slots: [0, 1], price: 1000 }; close(); renderAll(); switchTab('captain');
      let seen = null; try { seen = localStorage.getItem('whaleCaptain.tutorial'); } catch (e) {}
      if (!seen) showTutorial();
    };
    const c = $('#cont'); if (c) c.onclick = () => { close(); renderAll(); };
  }

  function showSettlement() {
    const S = G.state, st = G.settlement();
    const rows = [{ name: S.company + ' ' + T('you'), cash: S.cash, rep: S.rep, safety: S.safety }].concat(G.brain.bots.map(b => ({ name: botName(b), cash: S.bots[b.id].cash, rep: S.bots[b.id].rep, safety: S.bots[b.id].safety }))).sort((a, b) => b.cash - a.cash);
    open(`<h2>${T('set_h', L.season(S.seasonId)[0])}</h2>
      <div class="row" style="gap:22px;margin:8px 0 14px"><div class="grade">${st.grade}</div><div><div class="big">${st.score} / 100</div><div class="small muted">${T('set_line', money(st.profit), st.trips, st.pax, st.trips ? pct(st.seen / st.trips) : '–')}</div></div></div>
      <table><tr><th>${T('scorePart')}</th><th class="num">${T('points')}</th></tr>
        <tr><td>${T('sp_profit')}</td><td class="num">${st.parts.profitPts.toFixed(0)} / 40</td></tr>
        <tr><td>${T('sp_safety')}</td><td class="num">${st.parts.safetyPts.toFixed(0)} / 25</td></tr>
        <tr><td>${T('sp_rep')}</td><td class="num">${st.parts.repPts.toFixed(0)} / 20</td></tr>
        <tr><td>${T('sp_dex')}</td><td class="num">${st.parts.dexPts.toFixed(0)} / 15</td></tr></table>
      <h3 style="margin-top:16px">${T('finalTable')}</h3>
      <table><tr><th>${T('company')}</th><th class="num">${T('st_cash')}</th><th class="num">${T('st_rep')}</th><th class="num">${T('st_safety')}</th></tr>${rows.map((r, i) => `<tr><td>${['🥇', '🥈', '🥉'][i]} ${esc(r.name)}</td><td class="num">${money(r.cash)}</td><td class="num">${Math.round(r.rep)}</td><td class="num">${r.safety}</td></tr>`).join('')}</table>
      <h3 style="margin-top:16px">${T('badges')}</h3>
      <div class="badges">${Object.entries(G.BADGES).map(([id, b]) => { const [nm, ds] = L.badge(id); return `<div class="badge ${S.achievements.includes(id) ? '' : 'off'}"><span>${b.icon}</span><div><b>${nm}</b><div class="small muted">${ds}</div></div></div>`; }).join('')}</div>
      ${S.leakFlagged ? '' : `<div class="alert red" style="margin-top:14px">${T('missedLeak')}</div>`}
      <div class="row" style="margin-top:16px"><button class="btn" id="again2">${T('playAnother')}</button><button class="btn ghost" id="close2">${T('close')}</button></div>`);
    $('#again2').onclick = showStart; $('#close2').onclick = close;
  }

  // ---------- modal / tabs ----------
  function open(html) { $('#sheet').innerHTML = html; $('#modal').hidden = false; $('#modal').scrollTop = 0; }
  function close() { $('#modal').hidden = true; }
  function switchTab(id) {
    document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === id));
    document.querySelectorAll('.tab').forEach(t => t.classList.toggle('on', t.id === 'tab-' + id));
    if (id === 'chart') requestAnimationFrame(drawCharts);
  }
  document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => switchTab(b.dataset.tab));
  document.addEventListener('click', e => {
    const a = e.target.closest('abbr.g'); if (!a || a.closest('#modal')) return;   // inside a report: the tooltip is enough
    switchTab('glossary'); close();
    const t = document.getElementById('term-' + a.dataset.term); if (t) { t.scrollIntoView({ block: 'center' }); location.hash = 'term-' + a.dataset.term; }
  });
  window.addEventListener('resize', () => { if ($('#tab-chart').classList.contains('on')) drawCharts(); });
  $('#langBtn').onclick = () => {
    L.setLang(L.zh() ? 'en' : 'zh');
    const modalOpen = !$('#modal').hidden;
    renderAll();
    if (modalOpen) { close(); if (!G.state || G.state.done) showStart(); }
  };
  $('#helpBtn').onclick = () => showTutorial();

  function renderAll() { renderChrome(); renderStats(); renderCaptain(); renderChart(); renderAILab(); renderDex(); renderRivals(); renderGlossary(); renderAbout(); }

  // ---------- boot ----------
  G.init();
  const S = G.load();
  renderAll();
  if (!S || S.done) showStart();
})();
