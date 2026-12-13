/* Core: live forecast, trip score, sighting estimate, history statistics. No UI here. */
(function () {
  'use strict';
  const LAT = 23.98, LON = 121.72, LON_WX = 121.62;   // Hualien harbour offshore / Hualien city (same as tools/forecast_urls.py)
  const MARINE_URL = `https://marine-api.open-meteo.com/v1/marine?latitude=${LAT}&longitude=${LON}&hourly=wave_height,swell_wave_height,wave_period&forecast_days=7&timezone=Asia%2FTaipei`;
  const WEATHER_URL = `https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON_WX}&hourly=wind_speed_10m,wind_gusts_10m,precipitation_probability,precipitation,cloud_cover,temperature_2m,weather_code,uv_index&daily=sunrise,sunset,uv_index_max&forecast_days=7&timezone=Asia%2FTaipei`;

  // Typical departure times and the hours each 2-hour trip spends at sea.
  const SLOTS = [
    { id: 'early', time: '07:00', hours: [7, 8], see: 1.00, mul: 0.80 },
    { id: 'morning', time: '09:30', hours: [9, 10, 11], see: 0.97, mul: 0.90 },
    { id: 'afternoon', time: '14:00', hours: [14, 15], see: 0.92, mul: 1.00 }
  ];

  // Chance a calm-sea trip sees whales or dolphins, by month.
  // July ≈ 0.95: an operator's 163 trips in July 2026 (press report). "Over 90%" is the common press figure.
  // Other months are our estimates; Nov–Mar is the off-season, when many boats do not run.
  const MONTH_RATE = { 1: 0.70, 2: 0.72, 3: 0.78, 4: 0.85, 5: 0.90, 6: 0.93, 7: 0.95, 8: 0.93, 9: 0.88, 10: 0.80, 11: 0.74, 12: 0.70 };
  const SEASON = m => m >= 4 && m <= 10;
  const CANCEL = { wave: 3.0, gust: 60 };     // above this, trips are very likely cancelled
  const SENS = { sensitive: -0.3, normal: 0, tough: 0.3 };

  function thresholds(sens) {
    const o = SENS[sens] || 0;
    return { calm: 0.8 + o, ok: 1.5 + o, rough: 2.0 + o, bad: 2.5 + o };
  }
  // Comfort 0–100 from wave height (piecewise, easy to explain).
  function comfort(w, t) {
    if (w <= t.calm) return 100;
    if (w <= t.ok) return 100 - 30 * (w - t.calm) / (t.ok - t.calm);
    if (w <= t.rough) return 70 - 35 * (w - t.ok) / (t.rough - t.ok);
    if (w <= t.bad) return 35 - 25 * (w - t.rough) / (t.bad - t.rough);
    return 0;
  }
  function seasickRisk(w, t) { return w < t.ok ? 'low' : w < t.rough ? 'medium' : 'high'; }
  function sightChance(month, w, slotSee, rain) {
    let p = MONTH_RATE[month] * slotSee * Math.max(0.25, 1 - 0.28 * Math.max(0, w - 1.0));
    if (rain >= 5) p *= 0.85;
    return Math.min(0.98, p);
  }

  // Score one trip from its conditions. Every step is returned so the page can explain it.
  function scoreTrip(c, month, slot, sens) {
    const t = thresholds(sens);
    const cancelled = c.wave >= CANCEL.wave || (c.gust || 0) >= CANCEL.gust;
    const comf = comfort(c.wave, t);
    const windPen = c.wind > 40 ? 30 : c.wind > 30 ? 15 : c.wind > 25 ? 5 : 0;
    const rainPen = (c.rainProb >= 70 || c.rain >= 3) ? 15 : c.rainProb >= 40 ? 7 : 0;
    const sight = sightChance(month, c.wave, slot.see, c.rain);
    let score = 0.6 * Math.max(0, comf - windPen - rainPen) + 0.4 * sight * 100;
    if (cancelled) score = 0;
    score = Math.round(Math.max(0, Math.min(100, score)));
    const verdict = cancelled ? 'cancel' : score >= 75 ? 'great' : score >= 55 ? 'good' : score >= 35 ? 'rough' : 'no';
    return { score, verdict, comfort: Math.round(comf), windPen, rainPen, sight, seasick: seasickRisk(c.wave, t), cancelled };
  }

  // ---------- live forecast ----------
  function withTimeout(p, ms) { return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]); }
  async function fetchForecast() {
    try {
      const [m, w] = await withTimeout(Promise.all([fetch(MARINE_URL).then(r => r.json()), fetch(WEATHER_URL).then(r => r.json())]), 9000);
      if (!m.hourly || !w.hourly) throw new Error('bad data');
      return { live: true, fetched: new Date(), marine: m, weather: w };
    } catch (e) {
      const s = window.SNAPSHOT;
      return { live: false, fetched: s.fetched, marine: s.marine, weather: s.weather, error: String(e.message || e) };
    }
  }

  // Turn the two API answers into days → hours → trips.
  function buildDays(fc, sens) {
    const H = {}, M = fc.marine.hourly, X = fc.weather.hourly;
    M.time.forEach((t, i) => { H[t] = { wave: M.wave_height[i], swell: M.swell_wave_height[i], period: M.wave_period[i] }; });
    X.time.forEach((t, i) => Object.assign(H[t] = H[t] || {}, {
      wind: X.wind_speed_10m[i], gust: X.wind_gusts_10m[i], rainProb: X.precipitation_probability[i], rain: X.precipitation[i],
      cloud: X.cloud_cover[i], temp: X.temperature_2m[i], code: X.weather_code[i], uv: X.uv_index[i]
    }));
    const D = fc.weather.daily;
    return D.time.map((date, di) => {
      const month = +date.slice(5, 7);
      const hours = [];
      for (let h = 0; h < 24; h++) { const k = `${date}T${String(h).padStart(2, '0')}:00`; if (H[k]) hours.push(Object.assign({ h }, H[k])); }
      const trips = SLOTS.map(s => {
        const hs = hours.filter(x => s.hours.includes(x.h) && x.wave != null);
        if (!hs.length) return null;
        const c = {
          wave: Math.max(...hs.map(x => x.wave)), swell: Math.max(...hs.map(x => x.swell || 0)),
          wind: Math.max(...hs.map(x => x.wind || 0)), gust: Math.max(...hs.map(x => x.gust || 0)),
          rainProb: Math.max(...hs.map(x => x.rainProb || 0)), rain: hs.reduce((a, x) => a + (x.rain || 0), 0),
          temp: hs.reduce((a, x) => a + (x.temp || 0), 0) / hs.length, cloud: Math.round(hs.reduce((a, x) => a + (x.cloud || 0), 0) / hs.length),
          code: hs[0].code
        };
        return Object.assign({ slot: s, date, cond: c }, scoreTrip(c, month, s, sens));
      }).filter(Boolean);
      const best = trips.slice().sort((a, b) => b.score - a.score)[0];
      return { date, month, inSeason: SEASON(month), hours, trips, best,
        sunrise: (D.sunrise[di] || '').slice(11), sunset: (D.sunset[di] || '').slice(11), uvMax: D.uv_index_max ? D.uv_index_max[di] : null };
    });
  }

  // ---------- history (real daily data 2024–2026, js data/sea.js) ----------
  const HIST = (window.SEA || []).map(r => ({ date: r[0], wave: r[1], swell: r[2], wind: r[3], rain: r[4], cloud: r[5], month: +r[0].slice(5, 7) }));
  function monthStats() {
    const out = [];
    for (let m = 1; m <= 12; m++) {
      const xs = HIST.filter(d => d.month === m);
      if (!xs.length) { out.push(null); continue; }
      const calmMorning = xs.filter(d => d.wave * 0.8 < 1.5).length / xs.length;
      const rough = xs.filter(d => d.wave >= 2.5).length / xs.length;
      const avg = xs.reduce((a, d) => a + d.wave, 0) / xs.length;
      out.push({ m, n: xs.length, calmMorning, rough, avg, rate: MONTH_RATE[m] });
    }
    return out;
  }
  // Score a past day from its daily maximum (no hourly data): the waves at each time are a share of the daily max.
  function scorePastDay(date, sens) {
    const d = HIST.find(x => x.date === date); if (!d) return null;
    const trips = SLOTS.map(s => {
      const c = { wave: +(d.wave * s.mul).toFixed(2), wind: d.wind, gust: d.wind * 1.4, rainProb: d.rain > 5 ? 80 : d.rain > 1 ? 50 : 10, rain: d.rain / 3 };
      return Object.assign({ slot: s, cond: c }, scoreTrip(c, d.month, s, sens));
    });
    return { day: d, trips, best: trips.slice().sort((a, b) => b.score - a.score)[0] };
  }

  // ---------- calendar file ----------
  function ics(date, time, title, desc) {
    const [y, mo, d] = date.split('-'), [hh, mm] = time.split(':');
    const end = String(+hh + 2).padStart(2, '0');
    const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//WhaleCast Hualien//EN', 'BEGIN:VEVENT',
      `UID:${date}-${hh}${mm}@whalecast`, `DTSTAMP:${stamp}`,
      `DTSTART;TZID=Asia/Taipei:${y}${mo}${d}T${hh}${mm}00`, `DTEND;TZID=Asia/Taipei:${y}${mo}${d}T${end}${mm}00`,
      `SUMMARY:${title}`, `LOCATION:Hualien Harbour, Taiwan`, `DESCRIPTION:${desc.replace(/\n/g, '\\n')}`,
      'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  }

  window.CORE = { SLOTS, MONTH_RATE, SEASON, CANCEL, thresholds, scoreTrip, fetchForecast, buildDays, HIST, monthStats, scorePastDay, ics,
    MARINE_URL, WEATHER_URL };
})();
