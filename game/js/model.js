/* World model: real sea data + rules for sightings, passengers, money, safety.
   Every random draw uses a seeded generator, so the same season replays the same way. */
(function () {
  'use strict';

  // ---- seeded random (mulberry32) ----
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  // ---- real data ----
  const DAYS = window.SEA.map(r => ({
    date: r[0], wave: r[1], swell: r[2], wind: r[3], rain: r[4], cloud: r[5], code: r[6],
    month: +r[0].slice(5, 7),
    weekday: new Date(r[0] + 'T12:00:00+08:00').getUTCDay()
  }));
  const BY_DATE = {};
  DAYS.forEach((d, i) => { BY_DATE[d.date] = i; });

  // ---- rules ----
  const SLOTS = [
    { id: 0, time: '07:00', waveMul: 0.80, share: 0.45, see: 1.00 },
    { id: 1, time: '09:30', waveMul: 0.90, share: 0.35, see: 0.97 },
    { id: 2, time: '14:00', waveMul: 1.00, share: 0.20, see: 0.92 }
  ];
  const LIMITS = { seasick: 1.8, danger: 2.5, closed: 3.5 };
  const COST = { fuelPerTrip: 9000, crewPerDay: 12000, fixedPerDay: 5000, incident: 150000, voucherShare: 0.3 };
  const CAPACITY = 60;

  // Chance that a trip sees any whale or dolphin, by month, in calm sea.
  // July 0.95 comes from a Hualien operator's July 2026 log (163 trips, ~95%, CNA 2026-08).
  // "Over 90% from Hualien harbour" is the general figure reported in the press.
  // The other months are our own estimates around that figure.
  const MONTH_RATE = { 1: 0.70, 2: 0.72, 3: 0.78, 4: 0.85, 5: 0.90, 6: 0.93, 7: 0.95, 8: 0.93, 9: 0.88, 10: 0.80, 11: 0.74, 12: 0.70 };
  // Passengers wanting to ride on a weekday at NT$1,000 with a normal reputation (our estimate).
  const MONTH_DEMAND = { 1: 15, 2: 25, 3: 18, 4: 26, 5: 30, 6: 42, 7: 58, 8: 56, 9: 32, 10: 24, 11: 16, 12: 14 };

  const SPECIES = [
    { id: 'spinner', en: 'Spinner dolphin', zh: '飛旋海豚', w: 40, icon: '🐬', rare: false,
      fact: 'The most common species off Hualien. Famous for leaping and spinning in the air.' },
    { id: 'spotted', en: 'Pantropical spotted dolphin', zh: '熱帶斑海豚', w: 20, icon: '🐬', rare: false,
      fact: 'Often travels with spinner dolphins. Spots appear as they grow older.' },
    { id: 'risso', en: "Risso's dolphin", zh: '花紋海豚', w: 10, icon: '🐋', rare: false,
      fact: 'Covered in white scratch marks. Has no beak and a round head.' },
    { id: 'fraser', en: "Fraser's dolphin", zh: '弗氏海豚', w: 8, icon: '🐬', rare: false,
      fact: 'Short beak, small fins and a dark stripe from eye to tail. Swims in large fast groups.' },
    { id: 'bottlenose', en: 'Common bottlenose dolphin', zh: '瓶鼻海豚', w: 8, icon: '🐬', rare: false,
      fact: 'The species most people picture when they think of a dolphin.' },
    { id: 'roughtooth', en: 'Rough-toothed dolphin', zh: '糙齒海豚', w: 4, icon: '🐬', rare: false,
      fact: 'Long sloping forehead with no clear melon. Often skims along the surface.' },
    { id: 'pilot', en: 'Short-finned pilot whale', zh: '短肢領航鯨', w: 4, icon: '🐋', rare: true,
      fact: 'A large black dolphin with a round head that lives in tight family groups.' },
    { id: 'melon', en: 'Melon-headed whale', zh: '瓜頭鯨', w: 3, icon: '🐋', rare: true,
      fact: 'Despite the name it is a dolphin. Groups can be over a hundred animals.' },
    { id: 'falsekiller', en: 'False killer whale', zh: '偽虎鯨', w: 3, icon: '🐋', rare: true,
      fact: 'A rare and protected species in Taiwan. Seen off Hualien in August 2026.' },
    { id: 'sperm', en: 'Sperm whale', zh: '抹香鯨', w: 0, icon: '🐳', rare: true,
      fact: 'The giant of the deep. Over 6% of Hualien trips saw one in 2022, and 24 of 163 trips in July 2026.' }
  ];
  // Sperm whale chance per sighting trip (July 24/163 ≈ 15%; yearly rate over 6%).
  const SPERM_RATE = { 6: 0.08, 7: 0.15, 8: 0.08 };

  function slotWave(day, slot) { return +(day.wave * SLOTS[slot].waveMul).toFixed(2); }
  function harbourClosed(day) { return day.wave >= LIMITS.closed; }
  function isWeekend(day) { return day.weekday === 0 || day.weekday === 6; }

  // True chance of a sighting on this trip (the "physics" of the world).
  function sightChance(day, slot) {
    const w = slotWave(day, slot);
    let p = MONTH_RATE[day.month] * SLOTS[slot].see;
    p *= Math.max(0.25, 1 - 0.28 * Math.max(0, w - 1.0));   // rough sea hides fins and blows
    if (day.rain > 20) p *= 0.85;                              // heavy rain hides them too
    return Math.min(0.98, p);
  }

  function pickSpecies(r) {
    const total = SPECIES.reduce((s, x) => s + x.w, 0);
    let x = r() * total;
    for (const s of SPECIES) { if ((x -= s.w) < 0) return s.id; }
    return 'spinner';
  }

  // Sail one trip. Returns what happened.
  function sailTrip(day, slot, price, passengersWanted, seedKey) {
    const r = rng(hash(seedKey));
    const w = slotWave(day, slot);
    const pax = Math.min(CAPACITY, Math.round(passengersWanted));
    const spotted = r() < sightChance(day, slot);
    const species = [];
    if (spotted) {
      const groups = 1 + (r() < 0.45 ? 1 : 0) + (r() < 0.15 ? 1 : 0);
      for (let g = 0; g < groups; g++) { const s = pickSpecies(r); if (!species.includes(s)) species.push(s); }
      if (r() < (SPERM_RATE[day.month] || 0.03)) species.push('sperm');
    }
    const danger = w >= LIMITS.danger;
    const incident = danger && r() < 0.12;
    const seasick = w >= LIMITS.seasick;
    let sat = 70;
    if (spotted) sat += 18 + 4 * (species.length - 1) + (species.includes('sperm') ? 12 : 0);
    else sat -= 35;
    if (seasick) sat -= 20;
    if (day.rain > 10) sat -= 8;
    if (incident) sat = 5;
    sat = Math.max(0, Math.min(100, sat));
    const revenue = pax * price;
    const voucherCost = spotted ? 0 : Math.round(pax * price * COST.voucherShare);
    return { slot, time: SLOTS[slot].time, wave: w, pax, spotted, species, seasick, danger, incident, sat,
             revenue, voucherCost, voucherIssued: !spotted, fuel: COST.fuelPerTrip };
  }

  // How many people want to ride today, before splitting into trips.
  function dailyDemand(day, price, reputation) {
    let d = MONTH_DEMAND[day.month] * (isWeekend(day) ? 1.45 : 1);
    d *= Math.pow(1000 / price, 1.35);
    d *= 0.6 + 0.8 * (reputation / 100);            // reputation 50 -> x1.0
    if (day.rain > 10) d *= 0.7;
    if (day.wave >= LIMITS.seasick) d *= 0.8;       // people check the forecast too
    return d * 3;                                   // three-slot day in total
  }

  // Share the day's demand among the trips offered.
  function passengersPerTrip(day, price, reputation, slots) {
    const D = dailyDemand(day, price, reputation);
    const offered = SLOTS.filter(s => slots.includes(s.id));
    const sumShare = offered.reduce((s, x) => s + x.share, 0);
    const captured = sumShare + (1 - sumShare) * 0.55;   // some move to another time, some go home
    const out = {};
    offered.forEach(s => { out[s.id] = (D * captured) * (s.share / sumShare); });
    return out;
  }

  // Simulate one whole day for any company (player or bot).
  function simulateDay(day, plan, reputation, seedPrefix) {
    const res = { trips: [], revenue: 0, costs: 0, profit: 0, safetyLoss: 0, satAvg: null, closed: harbourClosed(day) };
    let fixed = COST.fixedPerDay;
    if (res.closed || plan.slots.length === 0) {
      res.costs = fixed; res.profit = -fixed; return res;
    }
    const want = passengersPerTrip(day, plan.price, reputation, plan.slots);
    let satSum = 0, paxSum = 0;
    plan.slots.slice().sort().forEach(s => {
      const t = sailTrip(day, s, plan.price, want[s], seedPrefix + '|' + day.date + '|' + s);
      res.trips.push(t);
      res.revenue += t.revenue;
      res.costs += t.fuel + t.voucherCost + (t.incident ? COST.incident : 0);
      if (t.danger) res.safetyLoss += t.incident ? 40 : 8;
      satSum += t.sat * t.pax; paxSum += t.pax;
    });
    res.costs += fixed + COST.crewPerDay;
    res.profit = res.revenue - res.costs;
    res.satAvg = paxSum ? satSum / paxSum : null;
    return res;
  }

  // Forecast seen in the morning: the real value plus a small, repeatable error.
  function forecast(day) {
    const r = rng(hash('fc|' + day.date));
    const e = () => 1 + (r() - 0.5) * 0.24;
    return { wave: +(day.wave * e()).toFixed(2), wind: +(day.wind * e()).toFixed(1), rain: +(day.rain * e()).toFixed(1) };
  }

  const SEASONS = [
    { id: 'spring', name: 'Spring Opener', zh: '春季開航', from: '2026-04-01', days: 30,
      blurb: 'Calm-ish seas, few tourists. Learn the ropes.' },
    { id: 'summer', name: 'Summer Peak', zh: '夏季旺季', from: '2026-07-01', days: 30,
      blurb: 'Crowds, sperm whales, and a few days of typhoon swell.' },
    { id: 'autumn', name: 'Autumn Winds', zh: '秋季東北風', from: '2026-10-01', days: 30,
      blurb: 'Northeast monsoon. Fewer calm days, harder choices.' }
  ];
  function seasonDays(season) {
    const i0 = BY_DATE[season.from];
    return DAYS.slice(i0, i0 + season.days);
  }
  // Past seasons (2024-2025, April-October) used to train the AI. Never the season being played.
  function historyDays() {
    return DAYS.filter(d => d.date < '2026-01-01' && d.month >= 4 && d.month <= 10);
  }

  window.WM = { rng, hash, DAYS, SLOTS, LIMITS, COST, CAPACITY, MONTH_RATE, SPECIES, SEASONS,
    slotWave, harbourClosed, isWeekend, sightChance, simulateDay, passengersPerTrip, forecast, seasonDays, historyDays };
})();
