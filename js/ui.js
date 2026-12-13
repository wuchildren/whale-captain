/* Everything on screen. */
(function () {
  'use strict';
  const W = window.WM, G = window.GAME, GL = window.GL;
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const money = n => (n < 0 ? '−' : '') + 'NT$' + Math.abs(Math.round(n)).toLocaleString('en-US');
  const pct = (x, d = 0) => (x * 100).toFixed(d) + '%';
  const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const SP = {}; W.SPECIES.forEach(s => { SP[s.id] = s; });
  const term = (id, text) => `<abbr class="g" data-term="${id}" title="${esc((GL.TERMS.find(t => t.id === id) || {}).def || '')}">${text}</abbr>`;

  let draft = { slots: [0, 1], price: 1000 };
  let chosenSeason = 'summer';

  function seaTag(w) {
    if (w >= W.LIMITS.closed) return '<span class="tag t-closed">Harbour closed</span>';
    if (w >= W.LIMITS.danger) return '<span class="tag t-danger">Dangerous</span>';
    if (w >= W.LIMITS.seasick) return '<span class="tag t-sick">Seasick risk</span>';
    return '<span class="tag t-calm">Calm enough</span>';
  }
  function beaufort(k) { const t = [1, 6, 12, 20, 29, 39, 50, 62, 75, 89, 103, 118]; let b = 0; while (b < t.length && k >= t[b]) b++; return b; }
  function fcDay(day) { const fc = W.forecast(day); return Object.assign({}, day, { wave: fc.wave, wind: fc.wind, rain: fc.rain }); }

  // ---------- header ----------
  function renderStats() {
    const S = G.state;
    if (!S) { $('#stats').innerHTML = ''; return; }
    const days = G.days();
    const d = S.done ? days[days.length - 1] : G.today();
    const dexN = Object.keys(S.dex).length;
    $('#stats').innerHTML = [
      ['Day', S.done ? 'Season over' : `${S.dayIdx + 1} / ${days.length} · ${WEEK[d.weekday]} ${d.date.slice(5)}`],
      ['Cash', money(S.cash)],
      ['Reputation', Math.round(S.rep) + ' / 100'],
      ['Safety', S.safety + ' / 100'],
      ['Species', dexN + ' / ' + W.SPECIES.length]
    ].map(([k, v]) => `<div class="stat"><small>${k}</small><b>${v}</b></div>`).join('');
  }

  // ---------- captain ----------
  function renderCaptain() {
    const S = G.state, el = $('#tab-captain');
    if (!S) { el.innerHTML = '<div class="card">Start a season to play.</div>'; return; }
    if (S.done) { el.innerHTML = `<div class="card"><h3>🏁 The season is over</h3><p>See your final report, or start another season.</p><div class="row"><button class="btn" id="seeEnd">Final report</button><button class="btn ghost" id="again">New season</button></div></div>`;
      $('#seeEnd').onclick = showSettlement; $('#again').onclick = showStart; return; }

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

    el.innerHTML = `
    <div class="grid g3">
      <div class="card">
        <h3>🌅 Morning briefing <small>${WEEK[day.weekday]} ${day.date}${W.isWeekend(day) ? ' · weekend' : ''}</small></h3>
        <div class="row between"><div><div class="muted small">Forecast ${term('wave', 'wave height')} (daily max)</div><div class="big">${fc.wave.toFixed(1)} m</div></div><div>${seaTag(fc.wave)}</div></div>
        <div class="hr"></div>
        <div class="row between small"><span>💨 Wind</span><b>${fc.wind} km/h · ${term('beaufort', 'Beaufort')} ${beaufort(fc.wind)}</b></div>
        <div class="row between small"><span>🌧️ Rain</span><b>${fc.rain} mm</b></div>
        <div class="row between small"><span>📅 Season odds</span><b>${pct(W.MONTH_RATE[day.month])} of calm trips see dolphins</b></div>
        <div class="hr"></div>
        <div class="muted small">Waves grow during the day: 07:00 ≈ 80%, 09:30 ≈ 90%, 14:00 = 100% of the daily max. ${term('seasick', 'Seasick')} from ${W.LIMITS.seasick} m · dangerous from ${W.LIMITS.danger} m · ${term('smallcraft', 'harbour closes')} at ${W.LIMITS.closed} m.</div>
        ${closed ? `<div class="alert red" style="margin-top:10px">⛔ The forecast is over ${W.LIMITS.closed} m. The harbour is closed today. No boat may leave.</div>` : ''}
      </div>

      <div class="card">
        <h3>🧭 Today's plan</h3>
        ${W.SLOTS.map(s => {
          const w = +(fc.wave * s.waveMul).toFixed(2), on = draft.slots.includes(s.id);
          return `<label class="slot ${on ? 'on' : ''}"><input type="checkbox" data-slot="${s.id}" ${on ? 'checked' : ''} ${closed ? 'disabled' : ''}>
            <div><span class="time">${s.time}</span> <span class="muted small">waves ~${w.toFixed(1)} m</span> ${seaTag(w)}
            <div class="small muted">~${Math.min(W.CAPACITY, Math.round(want[s.id] || W.passengersPerTrip(pseudo, draft.price, S.rep, [s.id])[s.id]))} guests want this trip</div></div>
            <div class="small" title="AI assistant's sighting chance">🤖 ${pct(p[s.id])}</div></label>`;
        }).join('')}
        <div class="row between small" style="margin-top:6px"><span>🎟️ Ticket price</span><b id="priceLbl">${money(draft.price)}</b></div>
        <input type="range" id="price" min="600" max="1500" step="50" value="${draft.price}" ${closed ? 'disabled' : ''}>
        <div class="row between small muted"><span>Cheaper: more guests</span><span>Pricier: fewer guests</span></div>
        <div class="hr"></div>
        <div class="row between small"><span>Expected guests</span><b>${closed ? 0 : estPax}</b></div>
        <div class="row between small"><span>Rough profit if all goes well</span><b class="${estProfit >= 0 ? 'pos' : 'neg'}">${money(closed ? -W.COST.fixedPerDay : estProfit)}</b></div>
        <div class="small muted">Costs: fuel ${money(W.COST.fuelPerTrip)} per trip, crew ${money(W.COST.crewPerDay)} if you sail, dock and insurance ${money(W.COST.fixedPerDay)} every day. No sighting = ${term('voucher', 're-ride vouchers')}.</div>
        ${dangerSel && !closed ? `<div class="alert red" style="margin-top:10px">⚠️ A trip you picked is in dangerous waves. Each one has a 12% accident chance and costs safety points.</div>` : sickSel && !closed ? `<div class="alert" style="margin-top:10px">🤢 Some guests will get seasick on a trip you picked.</div>` : ''}
        <div style="margin-top:12px"><button class="btn block" id="sail">${closed || !draft.slots.length ? '⚓ Stay in harbour today' : `⛵ Set sail (${draft.slots.length} trip${draft.slots.length > 1 ? 's' : ''})`}</button></div>
      </div>

      <div class="card">
        <h3>🤖 AI assistant</h3>
        <div class="switch"><button data-mode="standard" class="${mode === 'standard' ? 'on' : ''}">Standard</button><button data-mode="turbo" class="turbo ${mode === 'turbo' ? 'on' : ''}" ${S.leakFlagged ? 'disabled title="Switched off: it used leaked data"' : ''}>${S.leakFlagged ? '<s>Turbo ⚡</s>' : 'Turbo ⚡'}</button></div>
        <p class="small">${mode === 'turbo'
          ? `<span class="tag t-gold">${term('backtest', 'Backtest')} ${term('accuracy', 'accuracy')} ${pct(m.turbo.backtest.accuracy)}</span><br>“Our most accurate model ever.”`
          : `<span class="tag t-info">${term('backtest', 'Backtest')} ${term('accuracy', 'accuracy')} ${pct(m.standard.backtest.accuracy)}</span><br>Uses only what is known before the boat leaves.`}</p>
        ${W.SLOTS.map(s => `<div class="small row between"><span>${s.time}</span><b>${pct(p[s.id])}</b></div><div class="meter" style="margin-bottom:8px"><i style="width:${p[s.id] * 100}%;${mode === 'turbo' ? 'background:var(--gold)' : ''}"></i></div>`).join('')}
        <div class="small muted">Chance that a trip sees whales or dolphins. Open the AI Lab to see how each model decides.</div>
        <div class="hr"></div>
        <h3>🏁 Harbour race</h3>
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
    $('#sail').onclick = sail;
  }

  function leaderRows() {
    const S = G.state, list = [{ name: S.company + ' (you)', cash: S.cash, you: true }]
      .concat(G.brain.bots.map(b => ({ name: b.name, cash: S.bots[b.id].cash })))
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
    const qi = (S.log.length - 1) % GL.QUIZ.length, q = GL.QUIZ[qi];
    const fuel = r.trips.length * W.COST.fuelPerTrip, vouch = r.trips.reduce((n, t) => n + t.voucherCost, 0);
    const inc = r.trips.filter(t => t.incident).length * W.COST.incident;
    const crew = r.trips.length ? W.COST.crewPerDay : 0;
    const newSp = r.trips.flatMap(t => t.species).filter(sp => S.dex[sp] === r.trips.flatMap(t => t.species).filter(x => x === sp).length);
    open(`
      <h2>📋 Evening report · ${e.date}</h2>
      <p class="muted small">Forecast said ${fc.wave.toFixed(1)} m · the sea really reached <b>${day.wave.toFixed(1)} m</b> (real data).</p>
      ${r.closed ? '<div class="alert red">⛔ Harbour closed. Every boat stayed in.</div>' : !r.trips.length ? '<div class="alert">⚓ You stayed in harbour today.</div>' : `
      <table><tr><th>Trip</th><th class="num">Guests</th><th class="num">Waves</th><th>What happened</th><th class="num">Happy</th></tr>
      ${r.trips.map(t => `<tr><td>${t.time}</td><td class="num">${t.pax}</td><td class="num">${t.wave.toFixed(1)} m</td>
        <td>${t.incident ? '<span class="tag t-closed">Accident at sea</span> ' : ''}${t.spotted ? t.species.map(s => `${SP[s].icon} ${SP[s].en}`).join(', ') : '<span class="tag t-sick">No sighting · vouchers given</span>'}${t.seasick ? ' <span class="tag t-sick">seasick guests</span>' : ''}</td>
        <td class="num">${Math.round(t.sat)}</td></tr>`).join('')}</table>`}
      ${newSp.length ? `<div class="alert green" style="margin-top:10px">📖 New in your species book: ${[...new Set(newSp)].map(s => SP[s].icon + ' ' + SP[s].en + ' ' + SP[s].zh).join(', ')}</div>` : ''}
      <div class="grid g2" style="margin-top:12px">
        <div class="card"><h3>💰 Money</h3>
          <div class="row between small"><span>Tickets</span><b class="pos">${money(r.revenue)}</b></div>
          <div class="row between small"><span>Fuel</span><span>${money(-fuel)}</span></div>
          <div class="row between small"><span>Crew + dock + insurance</span><span>${money(-(crew + W.COST.fixedPerDay))}</span></div>
          ${vouch ? `<div class="row between small"><span>Re-ride vouchers</span><span>${money(-vouch)}</span></div>` : ''}
          ${inc ? `<div class="row between small"><span>Accident costs</span><span class="neg">${money(-inc)}</span></div>` : ''}
          <div class="hr"></div><div class="row between"><b>Today</b><b class="${r.profit >= 0 ? 'pos' : 'neg'}">${money(r.profit)}</b></div>
          <div class="small muted">Reputation ${Math.round(e.rep)} · Safety ${e.safety}${r.safetyLoss ? ` <span class="neg">(−${r.safetyLoss})</span>` : ''}</div>
        </div>
        <div class="card"><h3>🏁 Rivals today</h3>
          ${G.brain.bots.map(b => { const x = e.rivals[b.id]; return `<div class="small"><b>${b.name}</b>: ${x.trips ? `${x.trips} trip${x.trips > 1 ? 's' : ''} at ${money(x.plan.price)}, ${x.spotted}/${x.trips} saw dolphins${x.safetyLoss ? ' <span class="neg">· sailed in danger</span>' : ''}` : 'stayed in harbour'} · <span class="${x.profit >= 0 ? 'pos' : 'neg'}">${money(x.profit)}</span></div>`; }).join('<div class="hr"></div>')}
        </div>
      </div>
      <div class="card quiz" style="margin-top:12px"><h3>🎓 Captain's quiz</h3><p>${esc(q.q)}</p>
        ${q.o.map((o, i) => `<button data-i="${i}">${esc(o)}</button>`).join('')}<div id="qfb" class="small"></div></div>
      <div style="margin-top:14px"><button class="btn block" id="next">${S.done ? '🏁 See the season result' : 'Next morning →'}</button></div>`);
    let answered = false;
    $('#sheet').querySelectorAll('.quiz button').forEach(b => b.onclick = () => {
      if (answered) return; answered = true;
      const i = +b.dataset.i, ok = i === q.a;
      G.answerQuiz(ok);
      b.classList.add(ok ? 'right' : 'wrong');
      $('#sheet').querySelectorAll('.quiz button')[q.a].classList.add('right');
      const t = GL.TERMS.find(x => x.id === q.t);
      $('#qfb').innerHTML = `${ok ? '✅ Right.' : '❌ Not quite.'} <b>${t.en} (${t.zh})</b>: ${esc(t.def)}`;
    });
    $('#next').onclick = () => { close(); if (G.state.done) showSettlement(); };
  }

  // ---------- sea chart ----------
  function renderChart() {
    const S = G.state, el = $('#tab-chart');
    if (!S) { el.innerHTML = ''; return; }
    el.innerHTML = `<div class="card"><h3>🌊 Waves this season <small>real daily maximum, days you have played</small></h3><canvas id="cv1" height="260"></canvas>
      <div class="small muted">Orange: seasick (${W.LIMITS.seasick} m). Red: dangerous (${W.LIMITS.danger} m). Dashed: harbour closed (${W.LIMITS.closed} m). Future days stay hidden, just like real life.</div></div>
      <div class="card" style="margin-top:14px"><h3>💰 Cash race</h3><canvas id="cv2" height="240"></canvas>
      <div class="small"><span style="color:var(--teal)">■</span> You &nbsp; <span style="color:var(--orange)">■</span> Blue Fin Tours &nbsp; <span style="color:var(--sky)">■</span> Kuroshio Calm Cruises</div></div>`;
    requestAnimationFrame(drawCharts);
  }
  function setupCanvas(c) {
    const dpr = window.devicePixelRatio || 1, w = c.clientWidth, h = +c.getAttribute('height');
    c.width = w * dpr; c.height = h * dpr; c.style.height = h + 'px';
    const x = c.getContext('2d'); x.scale(dpr, dpr); return { x, w, h };
  }
  function drawCharts() {
    const S = G.state, c1 = $('#cv1'), c2 = $('#cv2');
    if (!c1 || !c1.clientWidth) return;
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
      if (!S.done) { const fc = W.forecast(days[S.dayIdx]); x.fillStyle = '#ffcf5a'; x.beginPath(); x.arc(X(S.dayIdx), Y(fc.wave), 5, 0, 7); x.fill(); x.fillText('today (forecast)', X(S.dayIdx) - 30, Y(fc.wave) - 9); }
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
      return `<div class="card"><h3>${k === 'turbo' ? '⚡ Turbo model' : '🧠 Standard model'} <small>${term('logistic', 'logistic regression')}</small></h3>
        <table><tr><th>${term('feature', 'Feature')}</th><th>${term('weight', 'Weight')}</th></tr>
        ${md.features.map((f, i) => `<tr><td><code>${f}</code>${S.leakFlagged && f === 'voucher_issued' ? ' <span class="tag t-danger">leak</span>' : ''}</td><td><div class="row"><div class="meter" style="flex:1"><i style="width:${Math.abs(ws[i]) / mx * 100}%;background:${ws[i] < 0 ? 'var(--red)' : 'var(--green)'}"></i></div><span class="small" style="width:46px;text-align:right">${ws[i].toFixed(2)}</span></div></td></tr>`).join('')}</table>
        <div class="hr"></div>
        <div class="row between small"><span>${term('backtest', 'Backtest')} (train 2024 → test 2025, ${md.backtest.n} trips)</span><b>${pct(md.backtest.accuracy, 1)} · ${term('brier', 'Brier')} ${md.backtest.brier.toFixed(3)}</b></div>
        <div class="row between small"><span>This season so far (${live ? live.n : 0} trips)</span><b>${live ? `${pct(live.accuracy, 1)} · Brier ${live.brier.toFixed(3)}` : 'play a day first'}</b></div>
      </div>`;
    };
    const ls = G.liveScore('turbo');
    const rough = k => S.live[k].filter(x => x[2] >= W.LIMITS.seasick);
    const rS = rough('standard'), rT = rough('turbo');
    const avg = (a, i) => a.reduce((s, x) => s + x[i], 0) / a.length;
    const roughHint = rT.length >= 2 ? ` On the ${rT.length} rough-sea trips so far (waves ≥ ${W.LIMITS.seasick} m), Standard said <b>${pct(avg(rS, 0))}</b> on average and Turbo said <b>${pct(avg(rT, 0))}</b>. Really seen: <b>${pct(avg(rT, 1))}</b>.` : ' Look at what it says on rough days.';
    el.innerHTML = `
      <div class="card"><h3>🤖 Inside the AI assistant</h3>
        <p class="small">Both models learned from <b>${G.brain.log.length} past trips</b> (April–October 2024 and 2025, real sea data). They never saw the season you are playing. Each one turns a few ${term('feature', 'features')} into a chance of seeing whales or dolphins. The ${term('weight', 'weights')} show what each model relies on.</p></div>
      <div class="grid g2" style="margin-top:14px">${card('standard')}${card('turbo')}</div>
      <div class="card" style="margin-top:14px"><h3>🕵️ Leak hunt</h3>
        ${S.leakFlagged ? `<div class="alert green"><b>Case closed: <code>voucher_issued</code>.</b> A re-ride voucher is handed out <i>after</i> a trip with no sighting, so in the past data it is a perfect copy of the answer. That is why Turbo scored ${pct(m.turbo.backtest.accuracy)} in the backtest. This morning no voucher exists yet, so the system shows “no” and Turbo believes every trip will see dolphins, even in a storm. This is ${term('leakage', 'data leakage')}: using information you cannot have when you decide. Turbo is now switched off.</div>`
        : `<p class="small">Turbo looks perfect in the backtest. One of its features would never be known on the morning of a trip. Which one? ${ls && ls.n >= 6 ? `<br><span class="tag t-gold">Hint</span> Turbo's backtest was ${pct(m.turbo.backtest.accuracy)}, but this season it is ${pct(ls.accuracy)} with a Brier score of ${ls.brier.toFixed(3)}.${roughHint}` : ''}</p>
           <div class="row"><select id="flagSel" style="max-width:280px">${m.turbo.features.map(f => `<option>${f}</option>`).join('')}</select><button class="btn warn" id="flagBtn">Flag this feature</button></div><div id="flagFb" class="small" style="margin-top:8px"></div>`}
      </div>
      <div class="card" style="margin-top:14px"><h3>🎯 ${term('calibration', 'Calibration')} this season <small>when a model says X%, how often does it happen?</small></h3>${calTable()}</div>`;
    const fb = $('#flagBtn');
    if (fb) fb.onclick = () => {
      const f = $('#flagSel').value;
      if (G.flagFeature(f)) { renderAll(); switchTab('ailab'); }
      else $('#flagFb').innerHTML = `❌ <code>${esc(f)}</code> is known before the boat leaves (from the forecast or the calendar). Keep looking.`;
    };
  }
  function calTable() {
    const bins = [[0, 0.5], [0.5, 0.7], [0.7, 0.85], [0.85, 1.01]];
    const row = k => bins.map(([a, b]) => { const xs = G.state.live[k].filter(([p]) => p >= a && p < b); if (!xs.length) return '<td class="num muted">–</td>'; const pr = xs.reduce((s, [p]) => s + p, 0) / xs.length, ac = xs.reduce((s, [, y]) => s + y, 0) / xs.length; return `<td class="num">${pct(pr)} → <b>${pct(ac)}</b> <span class="muted">(${xs.length})</span></td>`; }).join('');
    return `<table><tr><th>Model</th>${bins.map(([a, b]) => `<th class="num">says ${Math.round(a * 100)}–${Math.min(100, Math.round(b * 100))}%</th>`).join('')}</tr>
      <tr><td>Standard</td>${row('standard')}</tr><tr><td>Turbo</td>${row('turbo')}</tr></table>
      <div class="small muted">Each cell: average predicted chance → real share of trips that saw dolphins (number of trips). A good model's two numbers are close.</div>`;
  }

  // ---------- species ----------
  function renderDex() {
    const S = G.state, el = $('#tab-dex');
    const dex = S ? S.dex : {};
    el.innerHTML = `<div class="card"><h3>🐬 Species book <small>${Object.keys(dex).length} of ${W.SPECIES.length} seen this season</small></h3>
      <p class="small muted">Over 20 species of whales and dolphins live off eastern Taiwan, carried close by the ${term('kuroshio', 'Kuroshio Current')}. These are the ones your guests can meet here.</p></div>
      <div class="dex" style="margin-top:14px">${W.SPECIES.map(s => { const n = dex[s.id] || 0; return `<div class="card sp ${n ? '' : 'locked'}"><div class="ic">${s.icon}</div><div class="nm"><b>${n ? s.en : '???'}</b><br>${n ? s.zh : 'Not seen yet'}</div>${s.rare ? '<span class="tag t-gold">rare</span> ' : ''}${n ? `<span class="tag t-info">seen ${n}×</span><p class="small">${esc(s.fact)}</p>` : ''}</div>`; }).join('')}</div>`;
  }

  // ---------- rivals ----------
  function renderRivals() {
    const S = G.state, el = $('#tab-rivals');
    if (!S) { el.innerHTML = ''; return; }
    const rows = [{ name: S.company + ' (you)', st: { cash: S.cash, rep: S.rep, safety: S.safety }, style: 'You decide.' }]
      .concat(G.brain.bots.map(b => ({ name: b.name, st: S.bots[b.id], style: b.style, bot: b })));
    el.innerHTML = `<div class="card"><h3>🏁 The harbour</h3><table><tr><th>Company</th><th class="num">Cash</th><th class="num">Profit</th><th class="num">Reputation</th><th class="num">Safety</th></tr>
      ${rows.map(r => `<tr><td><b>${esc(r.name)}</b><div class="small muted">${esc(r.style)}</div></td><td class="num">${money(r.st.cash)}</td><td class="num ${r.st.cash >= G.START_CASH ? 'pos' : 'neg'}">${money(r.st.cash - G.START_CASH)}</td><td class="num">${Math.round(r.st.rep)}</td><td class="num">${r.st.safety}</td></tr>`).join('')}</table></div>
      <div class="card" style="margin-top:14px"><h3>🧠 How the rivals learned <small>${term('qlearning', 'Q-learning')}</small></h3>
        <p class="small">Each rival practised ${G.brain.bots.length ? 40 : 0} times on every day of the 2024–2025 seasons. In each situation (forecast wave level, weekday or weekend, busy month or not) it tried the 12 choices (0–3 trips × 3 prices), got a ${term('reward', 'reward')}, and kept a table of how good each choice was. Early on it tried random choices often (${term('epsilon', 'exploration')}), later it mostly picked its best.</p>
        <p class="small"><b>Same method, different reward:</b> Blue Fin's reward counts only tickets minus fuel and ignores accidents. Kuroshio's reward subtracts points for dangerous trips and unhappy guests. That one change is why they behave differently.</p>
        <table><tr><th>Day</th>${G.brain.bots.map(b => `<th>${b.name}</th>`).join('')}</tr>
        ${S.log.slice(-7).reverse().map((e, i) => `<tr><td>${e.date.slice(5)}</td>${G.brain.bots.map(b => { const l = S.bots[b.id].log[S.log.length - 1 - i]; return `<td class="small">${l.plan.slots.length ? l.plan.slots.map(s => W.SLOTS[s].time).join(', ') + ' · ' + money(l.plan.price) : 'stayed in'}</td>`; }).join('')}</tr>`).join('') || '<tr><td colspan="3" class="muted">Play a day to see their choices.</td></tr>'}</table>
      </div>`;
  }

  // ---------- glossary ----------
  function renderGlossary() {
    const el = $('#tab-glossary');
    el.innerHTML = `<div class="card"><h3>📘 Glossary <small>${GL.TERMS.length} sea and AI terms</small></h3><input type="search" id="gq" placeholder="Search… (e.g. leakage, swell, 浪高)"></div><div class="card" style="margin-top:14px" id="glist"></div>`;
    const draw = () => {
      const q = ($('#gq').value || '').toLowerCase();
      const xs = GL.TERMS.filter(t => !q || (t.en + t.zh + t.def).toLowerCase().includes(q));
      $('#glist').innerHTML = ['Sea', 'AI'].map(cat => { const ys = xs.filter(t => t.cat === cat); return ys.length ? `<h3>${cat === 'Sea' ? '🌊 Sea' : '🤖 AI and data'}</h3>` + ys.map(t => `<div class="term" id="term-${t.id}"><b>${t.en}</b> · ${t.zh}<div class="small">${esc(t.def)}</div></div>`).join('') : ''; }).join('') || '<p class="muted">No match.</p>';
    };
    $('#gq').oninput = draw; draw();
  }

  // ---------- about ----------
  function renderAbout() {
    $('#tab-about').innerHTML = `<div class="grid g2">
      <div class="card"><h3>🐋 What is this?</h3>
        <p>You run a whale-watching company in Hualien for one season. Every day you choose which trips to sail and what to charge. The waves, wind and rain are the <b>real</b> values for that day. Two AI rivals sail the same days.</p>
        <p>Your AI assistant predicts the chance of seeing whales or dolphins. One version, Turbo, looks perfect. Your job as captain is to find out whether you can trust it.</p>
        <h3>How to play</h3>
        <ol class="small"><li>Read the morning briefing and the AI's chances.</li><li>Pick trips (07:00, 09:30, 14:00) and a ticket price.</li><li>Set sail, read the evening report, answer the quiz.</li><li>After 30 days: money, reputation, safety and species decide your grade.</li></ol></div>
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
    $('#resetBtn').onclick = () => { if (confirm('Delete your saved season and start over?')) { G.clear(); renderAll(); showStart(); } };
  }

  // ---------- start + settlement ----------
  function showStart() {
    const S = G.state;
    open(`<h2>🐋 Whale-Watch Captain</h2><p class="muted">花蓮賞鯨船長 · Run a Hualien whale-watching company through a real season of sea data. Beat two AI rivals and find out whether your own AI assistant can be trusted.</p>
      ${S && !S.done ? `<div class="alert" style="margin:10px 0">You have a season in progress (day ${S.dayIdx + 1}). <button class="btn" id="cont" style="margin-left:8px">Continue</button></div>` : ''}
      <label class="small muted">Company name</label><input type="text" id="cname" maxlength="28" value="${esc((S && S.company) || 'Hualien Blue Tides')}">
      <div class="seasons">${W.SEASONS.map(s => `<button class="season ${s.id === chosenSeason ? 'on' : ''}" data-s="${s.id}"><b>${s.name}</b><span class="small muted">${s.zh} · ${s.from.slice(0, 7)} · ${s.days} days</span><div class="small">${s.blurb}</div></button>`).join('')}</div>
      <button class="btn block" id="go">Start the season ⛵</button>
      <p class="small muted" style="margin-top:10px">Start cash ${money(G.START_CASH)}. One boat, 60 seats, up to three trips a day.</p>`);
    $('#sheet').querySelectorAll('.season').forEach(b => b.onclick = () => { chosenSeason = b.dataset.s; $('#sheet').querySelectorAll('.season').forEach(x => x.classList.toggle('on', x === b)); });
    $('#go').onclick = () => { G.newGame(chosenSeason, $('#cname').value.trim()); draft = { slots: [0, 1], price: 1000 }; close(); renderAll(); switchTab('captain'); };
    const c = $('#cont'); if (c) c.onclick = () => { close(); renderAll(); };
  }

  function showSettlement() {
    const S = G.state, st = G.settlement();
    const rows = [{ name: S.company + ' (you)', cash: S.cash, rep: S.rep, safety: S.safety }].concat(G.brain.bots.map(b => ({ name: b.name, cash: S.bots[b.id].cash, rep: S.bots[b.id].rep, safety: S.bots[b.id].safety }))).sort((a, b) => b.cash - a.cash);
    open(`<h2>🏁 Season report · ${G.season().name}</h2>
      <div class="row" style="gap:22px;margin:8px 0 14px"><div class="grade">${st.grade}</div><div><div class="big">${st.score} / 100</div><div class="small muted">Profit ${money(st.profit)} · ${st.trips} trips · ${st.pax} guests · ${st.trips ? pct(st.seen / st.trips) : '–'} saw dolphins</div></div></div>
      <table><tr><th>Score part</th><th class="num">Points</th></tr>
        <tr><td>Profit compared with the best rival</td><td class="num">${st.parts.profitPts.toFixed(0)} / 40</td></tr>
        <tr><td>Safety</td><td class="num">${st.parts.safetyPts.toFixed(0)} / 25</td></tr>
        <tr><td>Reputation</td><td class="num">${st.parts.repPts.toFixed(0)} / 20</td></tr>
        <tr><td>Species seen</td><td class="num">${st.parts.dexPts.toFixed(0)} / 15</td></tr></table>
      <h3 style="margin-top:16px">Final harbour table</h3>
      <table><tr><th>Company</th><th class="num">Cash</th><th class="num">Reputation</th><th class="num">Safety</th></tr>${rows.map((r, i) => `<tr><td>${['🥇', '🥈', '🥉'][i]} ${esc(r.name)}</td><td class="num">${money(r.cash)}</td><td class="num">${Math.round(r.rep)}</td><td class="num">${r.safety}</td></tr>`).join('')}</table>
      <h3 style="margin-top:16px">Badges</h3>
      <div class="badges">${Object.entries(G.BADGES).map(([id, b]) => `<div class="badge ${S.achievements.includes(id) ? '' : 'off'}"><span>${b.icon}</span><div><b>${b.name}</b><div class="small muted">${b.desc}</div></div></div>`).join('')}</div>
      ${S.leakFlagged ? '' : `<div class="alert red" style="margin-top:14px">🕵️ You never caught the Turbo model's leak. Open the AI Lab and look at its features: one of them is only known after the trip.</div>`}
      <div class="row" style="margin-top:16px"><button class="btn" id="again2">Play another season</button><button class="btn ghost" id="close2">Close</button></div>`);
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

  function renderAll() { renderStats(); renderCaptain(); renderChart(); renderAILab(); renderDex(); renderRivals(); renderGlossary(); renderAbout(); }

  // ---------- boot ----------
  G.init();
  const S = G.load();
  renderAll();
  if (!S || S.done) showStart();
})();
