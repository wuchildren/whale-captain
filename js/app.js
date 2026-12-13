/* WhaleCast Hualien: the page. */
(function () {
  'use strict';
  const C = window.CORE, L = window.LANG, T = L.T, SP = window.SPECIES, PH = window.PHOTOS || {};
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pct = x => Math.round(x * 100) + '%';
  const SKEY = 'whalecast.sens', CKEY = 'whalecast.check';
  let sens = 'normal'; try { sens = localStorage.getItem(SKEY) || 'normal'; } catch (e) {}
  let FC = null, DAYS = [], hourlyIdx = 0, weekSel = null, tab = 'today';
  const VCOL = { great: 'var(--great)', good: 'var(--good)', rough: 'var(--rough)', no: 'var(--no)', cancel: 'var(--no)' };
  const VICON = { great: '🐬', good: '🙂', rough: '🌊', no: '⚠️', cancel: '⛔' };

  function nowTaipei() { const d = new Date(Date.now() + 8 * 3600e3); return { date: d.toISOString().slice(0, 10), mins: d.getUTCHours() * 60 + d.getUTCMinutes() }; }
  function dayLabel(date, i) {
    const wd = T('week')[new Date(date + 'T12:00:00+08:00').getUTCDay()];
    const md = L.zh() ? `${+date.slice(5, 7)}/${+date.slice(8)}` : date.slice(5).replace('-', '/');
    return (i === 0 ? T('today') : i === 1 ? T('tomorrow') : wd) + ' ' + md + (i <= 1 ? ` ${wd}` : '');
  }
  const departed = (trip, i) => { const n = nowTaipei(); if (trip.date !== n.date) return false; const [h, m] = trip.slot.time.split(':'); return +h * 60 + +m <= n.mins; };
  const sick = r => T('sick_' + r);
  const verdictTag = v => `<span class="vtag" style="background:${VCOL[v]}">${VICON[v]} ${T('v_' + v)}</span>`;

  // ---------- chrome ----------
  function renderChrome() {
    document.title = T('appName') + ' · ' + T('appSub');
    $('#appName').textContent = T('appName'); $('#appSub').textContent = T('appSub');
    $('#langBtn').textContent = T('langBtn');
    $('#sensLbl').textContent = T('sens_label');
    $('#sens').innerHTML = ['sensitive', 'normal', 'tough'].map(k => `<option value="${k}" ${k === sens ? 'selected' : ''}>${T('sens_' + k)}</option>`).join('');
    document.querySelectorAll('#tabs button').forEach(b => { b.textContent = T('tab_' + b.dataset.tab); b.classList.toggle('on', b.dataset.tab === tab); });
    $('#foot').innerHTML = `${esc(T('footer'))}<br><a href="game/">${T('gameLink')}</a>`;
  }
  function statusLine() {
    if (!FC) return `<div class="status">${T('loading')}</div>`;
    if (FC.live) return `<div class="status">🟢 ${T('live', FC.fetched.toLocaleTimeString(L.zh() ? 'zh-TW' : 'en-GB', { hour: '2-digit', minute: '2-digit' }))} · Open-Meteo</div>`;
    return `<div class="banner warn">${T('offline', esc(FC.fetched))}</div>`;
  }

  // ---------- today ----------
  function renderToday() {
    const el = $('#tab-today');
    if (!DAYS.length) { el.innerHTML = statusLine(); return; }
    let di = 0;
    const open = DAYS[0].trips.filter(t => !departed(t, 0));
    if (!open.length) di = 1;
    const day = DAYS[di], cand = di === 0 ? open : day.trips;
    const best = cand.slice().sort((a, b) => b.score - a.score)[0];
    const reason = `${T('waves')} ${best.cond.wave.toFixed(1)} m · ${T('wind')} ${Math.round(best.cond.wind)} km/h · ${T('rainChance')} ${Math.round(best.cond.rainProb)}% · ${T('sight')} ${pct(best.sight)}`;
    const hoursNow = DAYS[0].hours;
    el.innerHTML = `${statusLine()}
      ${!day.inSeason ? `<div class="banner info">${T('offSeason', T('monthName')[day.month])}</div>` : ''}
      ${di === 1 ? `<div class="banner info">${T('allLeft')}</div>` : ''}
      <div class="hero" style="--vc:${VCOL[best.verdict]}">
        <div class="ring" style="--p:${best.score}"><span>${best.score}</span></div>
        <div class="hero-txt"><div class="muted">${dayLabel(day.date, di)}</div>
          <div class="hero-v">${VICON[best.verdict]} ${T('v_' + best.verdict)}</div>
          <div>${T('vd_' + best.verdict)}</div>
          <div class="small muted" style="margin-top:6px">${T('bestTime', best.slot.time, best.score)} · ${reason}</div>
          <div class="row" style="margin-top:10px"><button class="btn" id="shareBtn">${T('share')}</button><button class="btn ghost" id="calBtn">${T('addCal')}</button></div>
        </div>
      </div>
      <div class="trips">${day.trips.map(t => tripCard(t, di)).join('')}</div>
      <div class="card"><h3>${T('cond_h')}</h3><div class="facts">
        ${fact('🌡️', T('temp'), Math.round(avg(hoursNow.filter(h => h.h >= 8 && h.h <= 16).map(h => h.temp))) + '°C')}
        ${fact('☀️', T('uv'), DAYS[0].uvMax != null ? DAYS[0].uvMax.toFixed(1) : '–')}
        ${fact('🌅', T('sunrise'), DAYS[0].sunrise)}${fact('🌇', T('sunset'), DAYS[0].sunset)}
        ${fact('🌊', T('swell'), Math.max(...DAYS[0].trips.map(t => t.cond.swell)).toFixed(1) + ' m')}
        ${fact('💨', T('gust'), Math.round(Math.max(...DAYS[0].trips.map(t => t.cond.gust))) + ' km/h')}
      </div></div>`;
    $('#shareBtn').onclick = e => {
      const txt = T('shareText', dayLabel(day.date, di), best.slot.time, T('v_' + best.verdict), best.score, best.cond.wave.toFixed(1), Math.round(best.cond.wind), Math.round(best.cond.rainProb), pct(best.sight)) + ' ' + location.href.split('#')[0];
      const done = () => { e.target.textContent = T('copied'); setTimeout(() => { e.target.textContent = T('share'); }, 1500); };
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(done, () => prompt('', txt)); else prompt('', txt);
    };
    $('#calBtn').onclick = () => downloadIcs(best);
    bindWhy(el);
  }
  const avg = a => a.length ? a.reduce((s, x) => s + (x || 0), 0) / a.length : 0;
  const fact = (ic, k, v) => `<div class="fact"><span>${ic}</span><div><small>${k}</small><b>${v}</b></div></div>`;
  function tripCard(t, di) {
    const gone = di === 0 && departed(t, 0);
    return `<div class="card trip ${gone ? 'gone' : ''}" style="--vc:${VCOL[t.verdict]}">
      <div class="row between"><b class="ttime">${t.slot.time}</b>${gone ? `<span class="muted small">${T('departed')}</span>` : verdictTag(t.verdict)}</div>
      <div class="bar"><i style="width:${t.score}%"></i></div><div class="small">${T('score')} <b>${t.score}</b></div>
      <div class="grid2 small">
        <span>🌊 ${T('waves')}</span><b>${t.cond.wave.toFixed(1)} m</b>
        <span>💨 ${T('wind')}</span><b>${Math.round(t.cond.wind)} km/h</b>
        <span>🌧️ ${T('rainChance')}</span><b>${Math.round(t.cond.rainProb)}%</b>
        <span>🐬 ${T('sight')}</span><b>${pct(t.sight)}</b>
        <span>🤢 ${T('seasick')}</span><b class="sick-${t.seasick}">${sick(t.seasick)}</b>
      </div>
      <details class="why"><summary>${T('why')}</summary><div class="small muted">${T('whyLine', t.comfort, t.windPen, t.rainPen, pct(t.sight))}${t.cancelled ? '<br>' + T('vd_cancel') : ''}</div></details>
    </div>`;
  }
  function bindWhy() { }
  function downloadIcs(t) {
    const desc = `${T('v_' + t.verdict)} (${T('score')} ${t.score})\n${T('waves')} ${t.cond.wave.toFixed(1)} m, ${T('wind')} ${Math.round(t.cond.wind)} km/h\n${location.href.split('#')[0]}`;
    const blob = new Blob([C.ics(t.date, t.slot.time, T('calTitle', t.slot.time), desc)], { type: 'text/calendar' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `whale-watching-${t.date}-${t.slot.time.replace(':', '')}.ics`;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  // ---------- week ----------
  function renderWeek() {
    const el = $('#tab-week');
    if (!DAYS.length) { el.innerHTML = statusLine(); return; }
    const all = DAYS.flatMap((d, i) => d.trips.filter(t => !(i === 0 && departed(t, 0))).map(t => Object.assign({ di: i }, t)));
    const top = all.slice().sort((a, b) => b.score - a.score).slice(0, 3);
    el.innerHTML = `${statusLine()}<div class="card"><h3>${T('week_h')}</h3><p class="small muted">${T('week_p')}</p>
      <div class="tablewrap"><table class="wk"><tr><th></th>${C.SLOTS.map(s => `<th>${s.time}</th>`).join('')}</tr>
      ${DAYS.map((d, i) => `<tr><th class="dl">${dayLabel(d.date, i)}${!d.inSeason ? ' <span class="muted small">*</span>' : ''}</th>${C.SLOTS.map(s => {
        const t = d.trips.find(x => x.slot.id === s.id); if (!t) return '<td>–</td>';
        const gone = i === 0 && departed(t, 0);
        return `<td><button class="cell ${gone ? 'gone' : ''} ${weekSel === i + s.id ? 'sel' : ''}" data-k="${i}|${s.id}" style="--vc:${VCOL[t.verdict]}"><b>${t.score}</b><span>${VICON[t.verdict]} ${t.cond.wave.toFixed(1)}m</span></button></td>`;
      }).join('')}</tr>`).join('')}</table></div>
      <p class="small muted">${T('forecastNote')}</p><div id="weekDetail"></div></div>
      <div class="card"><h3>${T('top3')}</h3>${top.map((t, n) => `<div class="toprow"><span class="medal">${['🥇', '🥈', '🥉'][n]}</span><div><b>${dayLabel(t.date, t.di)} · ${t.slot.time}</b><div class="small muted">${T('waves')} ${t.cond.wave.toFixed(1)} m · ${T('wind')} ${Math.round(t.cond.wind)} km/h · ${T('sight')} ${pct(t.sight)}</div></div>${verdictTag(t.verdict)}<b class="topscore">${t.score}</b></div>`).join('')}</div>`;
    el.querySelectorAll('.cell').forEach(b => b.onclick = () => {
      const [i, sid] = b.dataset.k.split('|'); weekSel = i + sid;
      el.querySelectorAll('.cell').forEach(x => x.classList.toggle('sel', x === b));
      const t = DAYS[+i].trips.find(x => x.slot.id === sid);
      $('#weekDetail').innerHTML = `<div class="detail"><b>${dayLabel(t.date, +i)} · ${t.slot.time}</b>${tripCard(t, +i)}<button class="btn ghost" id="wkCal">${T('addCal')}</button></div>`;
      $('#wkCal').onclick = () => downloadIcs(t);
    });
  }

  // ---------- hourly ----------
  function renderHourly() {
    const el = $('#tab-hourly');
    if (!DAYS.length) { el.innerHTML = statusLine(); return; }
    const th = C.thresholds(sens);
    el.innerHTML = `${statusLine()}<div class="card"><h3>${T('hourly_h')}</h3>
      <div class="chips">${DAYS.map((d, i) => `<button class="chip ${i === hourlyIdx ? 'on' : ''}" data-i="${i}">${dayLabel(d.date, i)}</button>`).join('')}</div>
      <h4>${T('chart_wave')}</h4><canvas id="hc1" height="230"></canvas>
      <div class="legend small"><span style="color:var(--sea)">━</span> ${T('lg_wave')} &nbsp; <span style="color:var(--teal)">┅</span> ${T('lg_swell')}</div>
      <h4>${T('chart_wind')}</h4><canvas id="hc2" height="200"></canvas>
      <div class="legend small"><span style="color:var(--rough)">━</span> ${T('lg_wind')} &nbsp; <span style="color:var(--rough)">┅</span> ${T('lg_gust')} &nbsp; <span style="color:var(--sky)">■</span> ${T('lg_rain')}</div>
      <p class="small muted">${T('hourlyNote', th.ok.toFixed(1), th.rough.toFixed(1))}</p></div>`;
    el.querySelectorAll('.chip').forEach(b => b.onclick = () => { hourlyIdx = +b.dataset.i; renderHourly(); });
    requestAnimationFrame(drawHourly);
  }
  function canvas(c) {
    const dpr = window.devicePixelRatio || 1, w = c.clientWidth, h = +c.getAttribute('height');
    c.width = w * dpr; c.height = h * dpr; c.style.height = h + 'px';
    const x = c.getContext('2d'); x.scale(dpr, dpr); x.font = '11px system-ui'; return { x, w, h };
  }
  const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  function drawHourly() {
    const c1 = $('#hc1'), c2 = $('#hc2'); if (!c1 || !c1.clientWidth) return;
    const hrs = DAYS[hourlyIdx].hours, th = C.thresholds(sens);
    const pad = 36, frame = (x, w, h, maxY, unit, step) => {
      const X = hh => pad + (w - pad - 8) * hh / 23, Y = v => h - 20 - (h - 30) * v / maxY;
      C.SLOTS.forEach(s => { x.fillStyle = 'rgba(46,134,193,.10)'; x.fillRect(X(s.hours[0]), 6, X(s.hours[s.hours.length - 1] + 1) - X(s.hours[0]), h - 26); });
      x.fillStyle = css('--muted'); x.strokeStyle = css('--line');
      for (let v = 0; v <= maxY + 1e-9; v += step) { x.fillText(v + unit, 2, Y(v) + 4); x.beginPath(); x.moveTo(pad, Y(v)); x.lineTo(w - 8, Y(v)); x.stroke(); }
      for (let hh = 0; hh <= 23; hh += 3) x.fillText(String(hh).padStart(2, '0'), X(hh) - 6, h - 4);
      return { X, Y };
    };
    const line = (x, pts, col, dash, wdt) => { x.setLineDash(dash || []); x.strokeStyle = col; x.lineWidth = wdt || 2.4; x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); x.setLineDash([]); x.lineWidth = 1; };
    { const { x, w, h } = canvas(c1), maxY = Math.max(3, Math.ceil(Math.max(...hrs.map(r => r.wave || 0)) + 0.5));
      const { X, Y } = frame(x, w, h, maxY, ' m', 1);
      [[th.ok, css('--good')], [th.rough, css('--no')]].forEach(([v, col]) => line(x, [[pad, Y(v)], [w - 8, Y(v)]], col, [5, 4], 1.2));
      line(x, hrs.filter(r => r.wave != null).map(r => [X(r.h), Y(r.wave)]), css('--sea'));
      line(x, hrs.filter(r => r.swell != null).map(r => [X(r.h), Y(r.swell)]), css('--teal'), [4, 3], 1.8);
    }
    { const { x, w, h } = canvas(c2), maxW = Math.max(40, Math.ceil(Math.max(...hrs.map(r => r.gust || 0)) / 10) * 10);
      const { X, Y } = frame(x, w, h, maxW, '', maxW / 4);
      hrs.forEach(r => { const bh = (h - 30) * (r.rainProb || 0) / 100; x.fillStyle = 'rgba(93,173,226,.35)'; x.fillRect(X(r.h) - 4, h - 20 - bh, 8, bh); });
      line(x, hrs.map(r => [X(r.h), Y(r.wind || 0)]), css('--rough'));
      line(x, hrs.map(r => [X(r.h), Y(r.gust || 0)]), css('--rough'), [4, 3], 1.4);
    }
  }

  // ---------- best months ----------
  function renderMonths() {
    const el = $('#tab-months'), st = C.monthStats();
    const ranked = st.filter(Boolean).filter(s => C.SEASON(s.m)).map(s => Object.assign({ v: s.calmMorning * 0.5 + s.rate * 0.5 }, s)).sort((a, b) => b.v - a.v).slice(0, 3).sort((a, b) => a.m - b.m);
    const mn = m => L.zh() ? m + '月' : T('monthName')[m];
    el.innerHTML = `<div class="card"><h3>${T('months_h')}</h3><p class="small muted">${T('months_p', C.HIST.length)}</p>
      <div class="banner good">${T('bestMonths', ranked.map(s => mn(s.m)).join(L.zh() ? '、' : ', '))}</div>
      <canvas id="mc" height="240"></canvas>
      <div class="legend small"><span style="color:var(--great)">■</span> ${T('calmMorning')} &nbsp; <span style="color:var(--sea)">●</span> ${T('sightEst')}</div>
      <div class="tablewrap"><table class="mt"><tr><th>${T('monthCol')}</th><th>${T('calmMorning')}</th><th>${T('roughDays')}</th><th>${T('avgWave')}</th><th>${T('sightEst')}</th></tr>
      ${st.map((s, i) => s ? `<tr class="${C.SEASON(s.m) ? '' : 'off'}"><td>${mn(s.m)}</td><td>${pct(s.calmMorning)}</td><td>${pct(s.rough)}</td><td>${s.avg.toFixed(1)} m</td><td>${pct(s.rate)}</td></tr>` : '').join('')}</table></div>
      <p class="small muted">${T('estNote')}</p></div>`;
    requestAnimationFrame(() => {
      const c = $('#mc'); if (!c || !c.clientWidth) return;
      const { x, w, h } = canvas(c), pad = 34, bw = (w - pad - 10) / 12;
      const Y = v => h - 20 - (h - 30) * v;
      x.fillStyle = css('--muted'); x.strokeStyle = css('--line');
      [0, 0.5, 1].forEach(v => { x.fillText(Math.round(v * 100) + '%', 2, Y(v) + 4); x.beginPath(); x.moveTo(pad, Y(v)); x.lineTo(w - 10, Y(v)); x.stroke(); });
      st.forEach((s, i) => { if (!s) return; const X0 = pad + i * bw;
        x.fillStyle = C.SEASON(s.m) ? css('--great') : css('--line'); x.fillRect(X0 + bw * 0.18, Y(s.calmMorning), bw * 0.64, h - 20 - Y(s.calmMorning));
        x.fillStyle = css('--muted'); x.fillText(L.zh() ? s.m + '月' : T('monthName')[s.m].slice(0, 3), X0 + bw * 0.12, h - 4); });
      x.fillStyle = css('--sea'); x.strokeStyle = css('--sea'); x.lineWidth = 2; x.beginPath();
      st.forEach((s, i) => { if (!s) return; const X = pad + i * bw + bw / 2; i ? x.lineTo(X, Y(s.rate)) : x.moveTo(X, Y(s.rate)); }); x.stroke();
      st.forEach((s, i) => { if (!s) return; x.beginPath(); x.arc(pad + i * bw + bw / 2, Y(s.rate), 3.5, 0, 7); x.fill(); });
    });
  }

  // ---------- species ----------
  let spFilter = 'month';
  function renderSpecies() {
    const el = $('#tab-species'), m = DAYS.length ? DAYS[0].month : (new Date().getMonth() + 1);
    const likely = (s, mo) => s.monthly ? (s.monthly[mo] || 0.02) : s.share * C.MONTH_RATE[mo];
    const list = SP.filter(s => spFilter === 'all' || likely(s, m) >= 0.025);
    const name = s => L.zh() ? s.zh : s.en, sub = s => L.zh() ? s.en : s.zh;
    el.innerHTML = `<div class="card"><h3>${T('species_h')}</h3><p class="small muted">${T('species_p')}</p>
      <div class="chips"><button class="chip ${spFilter === 'month' ? 'on' : ''}" data-f="month">${T('thisMonth', L.zh() ? m : T('monthName')[m])}</button><button class="chip ${spFilter === 'all' ? 'on' : ''}" data-f="all">${T('allMonths')}</button></div></div>
      <div class="sgrid">${list.map(s => { const c = PH[s.id] || {}; const mx = Math.max(...Array.from({ length: 12 }, (_, i) => likely(s, i + 1)));
        return `<div class="card sp"><div class="ph"><img src="img/${s.id}.jpg" alt="${esc(s.en)}" loading="lazy"></div>
        <b>${name(s)}</b> <span class="muted small">${sub(s)}</span> ${s.rare ? `<span class="tag">${T('rare')}</span>` : ''}
        <p class="small">${esc(L.zh() ? s.zfact : s.fact)}</p>
        <div class="mbars">${Array.from({ length: 12 }, (_, i) => `<i class="${i + 1 === m ? 'cur' : ''}" style="height:${Math.max(4, 100 * likely(s, i + 1) / mx)}%" title="${i + 1}"></i>`).join('')}</div>
        <div class="mlabels small muted"><span>1</span><span>6</span><span>12</span></div>
        <div class="credit">${T('photo')}: <a href="${esc(c.page || '#')}" target="_blank" rel="noopener">${esc(c.artist || '')}</a> · ${esc(c.license || '')}</div></div>`; }).join('')}</div>`;
    el.querySelectorAll('.chip').forEach(b => b.onclick = () => { spFilter = b.dataset.f; renderSpecies(); });
  }

  // ---------- prepare ----------
  function renderPrepare() {
    let ck = {}; try { ck = JSON.parse(localStorage.getItem(CKEY) || '{}'); } catch (e) {}
    const items = T('ck');
    const done = items.filter((_, i) => ck[i]).length;
    $('#tab-prepare').innerHTML = `<div class="g2">
      <div class="card"><h3>${T('checklist_h')} <span class="muted small">${done}/${items.length}</span></h3><p class="small muted">${T('checklist_p')}</p>
        ${items.map((it, i) => `<label class="ck"><input type="checkbox" data-i="${i}" ${ck[i] ? 'checked' : ''}> ${esc(it)}</label>`).join('')}</div>
      <div class="card"><h3>${T('tips_h')}</h3><ul>${T('tips').map(t => `<li>${esc(t)}</li>`).join('')}</ul>
        <h3>${T('etiq_h')}</h3><ul>${T('etiq').map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>
      <div class="card"><h3>${T('trip_h')}</h3><ol class="timeline">${T('trip').map(t => `<li>${esc(t)}</li>`).join('')}</ol></div></div>`;
    document.querySelectorAll('#tab-prepare .ck input').forEach(cb => cb.onchange = () => {
      ck[cb.dataset.i] = cb.checked; try { localStorage.setItem(CKEY, JSON.stringify(ck)); } catch (e) {} renderPrepare();
    });
  }

  // ---------- past days ----------
  let pastDate = '2026-07-15';
  function renderPast() {
    const el = $('#tab-past'), r = C.scorePastDay(pastDate, sens);
    const first = C.HIST[0].date, last = C.HIST[C.HIST.length - 1].date;
    el.innerHTML = `<div class="card"><h3>${T('past_h')}</h3><p class="small muted">${T('past_p')}</p>
      <div class="row"><label class="small">${T('pickDate')} <input type="date" id="pd" min="${first}" max="${last}" value="${pastDate}"></label></div>
      <div class="row small" style="margin-top:8px">${T('famous')}
        <button class="chip" data-d="2024-10-31">🌀 ${T('f_kongrey')} 2024/10/31</button>
        <button class="chip" data-d="2025-06-12">☀️ ${T('f_calm')}</button>
        <button class="chip" data-d="2026-01-15">🌬️ ${T('f_monsoon')}</button></div></div>
      ${r ? `<div class="card"><div class="row between"><h3>${r.day.date}</h3>${verdictTag(r.best.verdict)}</div>
        <div class="facts">${fact('🌊', T('dailyMax'), r.day.wave.toFixed(1) + ' m')}${fact('〰️', T('swell'), r.day.swell.toFixed(1) + ' m')}${fact('💨', T('wind'), Math.round(r.day.wind) + ' km/h')}${fact('🌧️', L.zh() ? '雨量' : 'Rain', r.day.rain + ' mm')}</div>
        <div class="trips">${r.trips.map(t => Object.assign({ date: r.day.date }, t)).map(t => tripCard(t, 9)).join('')}</div>
        <p class="small muted">${T('pastNote')}</p></div>` : `<div class="card">${T('noData')}</div>`}`;
    $('#pd').onchange = e => { pastDate = e.target.value; renderPast(); };
    el.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { pastDate = b.dataset.d; renderPast(); });
  }

  // ---------- how it works ----------
  function renderHow() {
    const th = C.thresholds(sens), zh = L.zh();
    $('#tab-how').innerHTML = zh ? `<div class="g2">
      <div class="card"><h3>${T('how_h')}</h3>
        <p>每個船班（07:00、09:30、14:00，各約 2 小時）都會算出 0–100 分：</p>
        <ol class="small">
          <li><b>舒適度（佔 60%）</b>：看那段時間的最大浪高。你目前的設定：${th.calm.toFixed(1)} m 以下 100 分，到 ${th.ok.toFixed(1)} m 降到 70，到 ${th.rough.toFixed(1)} m 降到 35，${th.bad.toFixed(1)} m 以上 0 分。風大（&gt;25/30/40 km/h）扣 5/15/30 分；降雨機率高扣 7–15 分。</li>
          <li><b>看到鯨豚的機率（佔 40%）</b>：月份基本機率 × 浪高影響（浪越大越難看見）× 時段（下午稍低）。</li>
          <li><b>安全上限</b>：浪高 ≥ ${C.CANCEL.wave} m 或陣風 ≥ ${C.CANCEL.gust} km/h，船班通常會取消，直接顯示「可能取消」。</li>
          <li>75 分以上「非常適合」、55 以上「適合」、35 以上「浪偏大」，以下「不建議」。</li></ol>
        <p class="small">每張卡片的「為什麼？」都會列出這幾個數字，讓你知道分數怎麼來的。</p></div>
      <div class="card"><h3>📊 資料從哪裡來</h3><ul class="small">
        <li><b>即時預報：</b><a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> 的海洋預報（浪高、湧浪）和天氣預報（風、陣風、降雨、氣溫、紫外線），每次打開網頁都抓最新的 7 天預報。連不上網路時，會改用存下來的預報並標示時間。</li>
        <li><b>歷史資料：</b>花蓮外海 2024/4–2026/10 共 ${C.HIST.length} 天的真實每日資料（ERA5 再分析），用在「最佳月份」和「查過去」。</li>
        <li><b>看到鯨豚的機率：</b>7 月約 95% 來自業者 2026 年 7 月 163 趟的紀錄（新聞報導）；「九成以上」是報導中的常見說法；抹香鯨數字也來自報導。其他月份與各物種比例是<b>估計值</b>。</li>
        <li><b>照片：</b>維基共享資源，作者與授權標在每張照片下方。</li></ul></div>
      <div class="card"><h3>🧠 用到的 AI 課程觀念</h3><ul class="small">
        <li><b>只用出發前就知道的資料（第 11 週：資料洩漏）。</b>分數只用預報，不用「那班有沒有看到」這種事後才知道的資訊。</li>
        <li><b>機率不是保證（第 12 週）。</b>90% 代表 10 班裡還是可能有 1 班沒看到，所以網站顯示機率，不說「一定看得到」。</li>
        <li><b>誠實標示不確定性。</b>哪些是真實資料、哪些是估計都寫清楚；3 天以後的預報會提醒比較不準。</li>
        <li><b>個人化。</b>「我暈船的程度」會改變浪高門檻，同一天對不同人可能是不同建議。</li>
        <li><b>用 AI 代理寫程式。</b>這個網站是我監督 AI 程式代理（Claude）一起完成的：我決定功能並檢查結果。</li></ul></div>
      <div class="card"><h3>⚠️ 使用提醒</h3><p class="small">這是學生作品，分數只是參考。是否出航以業者、海巡與中央氣象署的警報為準。</p>
        <p class="small"><a href="game/">${T('gameLink')}</a>：同一份真實海況做成的經營小遊戲，可以體驗「AI 偷看答案」的資料洩漏陷阱。</p></div></div>`
    : `<div class="g2">
      <div class="card"><h3>${T('how_h')}</h3>
        <p>Each trip (07:00, 09:30, 14:00, about 2 hours each) gets a score from 0 to 100:</p>
        <ol class="small">
          <li><b>Comfort (60%)</b>: the highest wave during the trip. With your setting: up to ${th.calm.toFixed(1)} m = 100, ${th.ok.toFixed(1)} m = 70, ${th.rough.toFixed(1)} m = 35, ${th.bad.toFixed(1)} m and above = 0. Strong wind (&gt;25/30/40 km/h) takes off 5/15/30; a high rain chance takes off 7–15.</li>
          <li><b>Chance of seeing dolphins (40%)</b>: the month's base rate × a wave factor (rough sea hides fins) × time of day (afternoons slightly lower).</li>
          <li><b>Safety limit</b>: waves ≥ ${C.CANCEL.wave} m or gusts ≥ ${C.CANCEL.gust} km/h usually mean the trip is cancelled, so we say so.</li>
          <li>75+ “Great”, 55+ “Good”, 35+ “Rough”, below that “Not recommended”.</li></ol>
        <p class="small">Every card has a “Why?” that shows these numbers, so you can see how the score was made.</p></div>
      <div class="card"><h3>📊 Where the data comes from</h3><ul class="small">
        <li><b>Live forecast:</b> <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> marine forecast (waves, swell) and weather forecast (wind, gusts, rain, temperature, UV), the latest 7 days each time you open the page. If it cannot be reached, a saved forecast is shown with its date.</li>
        <li><b>History:</b> ${C.HIST.length} days of real daily data off Hualien, April 2024 – October 2026 (ERA5 reanalysis), used for “Best months” and “Past days”.</li>
        <li><b>Sighting chances:</b> July ≈ 95% from an operator's 163 trips in July 2026 (press report); “over 90%” is the common press figure; sperm-whale numbers are from press reports too. Other months and species shares are <b>estimates</b>.</li>
        <li><b>Photos:</b> Wikimedia Commons, with author and licence under each photo.</li></ul></div>
      <div class="card"><h3>🧠 What I used from the AI course</h3><ul class="small">
        <li><b>Only use what you know before you go (Week 11: data leakage).</b> The score uses forecasts only, never things known after the trip, like whether dolphins were seen.</li>
        <li><b>A probability is not a promise (Week 12).</b> 90% still means 1 trip in 10 may see nothing, so the site shows chances, not guarantees.</li>
        <li><b>Be honest about uncertainty.</b> Real data and estimates are labelled, and forecasts beyond 3 days come with a warning.</li>
        <li><b>Personalised.</b> The seasickness setting changes the wave limits, so the same day can get different advice for different people.</li>
        <li><b>Built with an AI coding agent.</b> I made this site while supervising an AI coding agent (Claude): I chose the features and checked the results.</li></ul></div>
      <div class="card"><h3>⚠️ Please note</h3><p class="small">This is a student project and the score is only a guide. Always follow the boat operator, the Coast Guard and Central Weather Administration warnings.</p>
        <p class="small"><a href="game/">${T('gameLink')}</a>: a management game built on the same real sea data, with a data-leakage trap to catch.</p></div></div>`;
  }

  // ---------- tabs + boot ----------
  function renderAll() { renderChrome(); renderToday(); renderWeek(); renderHourly(); renderMonths(); renderSpecies(); renderPrepare(); renderPast(); renderHow(); }
  function switchTab(id) {
    tab = id;
    document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === id));
    document.querySelectorAll('.tab').forEach(t => t.classList.toggle('on', t.id === 'tab-' + id));
    if (id === 'hourly') requestAnimationFrame(drawHourly);
    if (id === 'months') renderMonths();
    try { history.replaceState(null, '', '#' + id); } catch (e) {}
  }
  document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => switchTab(b.dataset.tab));
  $('#langBtn').onclick = () => { L.setLang(L.zh() ? 'en' : 'zh'); renderAll(); switchTab(tab); };
  $('#sens').onchange = e => { sens = e.target.value; try { localStorage.setItem(SKEY, sens); } catch (er) {} if (FC) DAYS = C.buildDays(FC, sens); renderAll(); switchTab(tab); };
  window.addEventListener('resize', () => { if (tab === 'hourly') drawHourly(); if (tab === 'months') renderMonths(); });

  const start = (location.hash || '').slice(1);
  if (['today', 'week', 'hourly', 'months', 'species', 'prepare', 'past', 'how'].includes(start)) tab = start;
  renderAll(); switchTab(tab);
  C.fetchForecast().then(fc => { FC = fc; DAYS = C.buildDays(fc, sens); renderAll(); switchTab(tab); });
})();
