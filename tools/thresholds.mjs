// score-gate (Στάδιο Λ, 15/12/2026): κατώφλια του νέου Δείκτη από εκατοστημόρια, όχι από δεδομένα χρηστών.
// Για 12 σημεία αναφοράς (6 Κύπρος, 6 Ελλάδα) τρέχει τον ίδιο κώδικα με την εφαρμογή (forecast.js + score-core.js +
// score-config2.js) πάνω σε ιστορικό καιρό ERA5 (Open-Meteo archive) και κύμα (Open-Meteo marine), 2 εβδομάδες κάθε μήνα
// των τελευταίων 12 μηνών. Κρατά μόνο ώρες με φως και μέσα στα προεπιλεγμένα όρια (όπως το «cand» της Πρόγνωσης).
// Βγάζει ανά είδος (και «όλα τα ψάρια») τα εκατοστημόρια 50/80/90: το 80ό = «τα καλύτερα 20% των ωρών» = προτεινόμενο «Καλή».
// Δεν αλλάζει τίποτα στην εφαρμογή: γράφει μόνο το αρχείο αποτελεσμάτων· τα όρια μπαίνουν στο score-config2.js μόνο με απόφαση του Dinos.
// Χρήση: node tools/thresholds.mjs [--mock] [--out thresholds.json] [--weeks 2]
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadNew, fakeMeteo } from '../tests/unit/score-load.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const MOCK = process.argv.includes('--mock'), OUT = arg('--out', 'thresholds.json'), WEEKS = +arg('--weeks', 2);
const POINTS = [
  { id: 'cy-latsi', lat: 35.075, lon: 32.355, cc: 'cy' }, { id: 'cy-paphos', lat: 34.745, lon: 32.39, cc: 'cy' },
  { id: 'cy-limassol', lat: 34.64, lon: 33.03, cc: 'cy' }, { id: 'cy-larnaca', lat: 34.89, lon: 33.66, cc: 'cy' },
  { id: 'cy-protaras', lat: 35.01, lon: 34.07, cc: 'cy' }, { id: 'cy-pomos', lat: 35.16, lon: 32.55, cc: 'cy' },
  { id: 'gr-saronic', lat: 37.85, lon: 23.6, cc: 'gr' }, { id: 'gr-chalkidiki', lat: 40.0, lon: 23.65, cc: 'gr' },
  { id: 'gr-heraklion', lat: 35.36, lon: 25.15, cc: 'gr' }, { id: 'gr-rhodes', lat: 36.42, lon: 28.24, cc: 'gr' },
  { id: 'gr-corfu', lat: 39.6, lon: 19.94, cc: 'gr' }, { id: 'gr-kalamata', lat: 37.0, lon: 22.12, cc: 'gr' },
];
// τα είδη της εφαρμογής (SPKB από το knowledge.js)
function spkb() { const c = { window: {} }; vm.createContext(c); try { vm.runInContext(fs.readFileSync(path.join(ROOT, 'knowledge.js'), 'utf8'), c); } catch (e) { /* ό,τι φόρτωσε */ } return c.window.SPKB || []; }
const SP = spkb().filter(s => s && s.n && !s.lake).slice(0, 60);
const CACHE = new Map(); let NET = 0; // ο καιρός είναι ίδιος για όλα τα είδη: ένα αίτημα ανά σημείο και εβδομάδα (~580 συνολικά)
const day = d => d.toISOString().slice(0, 10);
// fetch που στέλνει την «πρόγνωση» στο ιστορικό: ίδιες μεταβλητές, start/end αντί για past_days/forecast_days
function histFetch(now, nd) {
  const s = day(new Date(now - 2 * 864e5)), e = day(new Date(now + nd * 864e5));
  return async (url) => {
    let u = new URL(url);
    if (MOCK) return fakeMeteo((now / 864e5) | 0, { start: s + 'T00:00', hours: 24 * (nd + 3) })(url);
    const q = new URLSearchParams(u.search); q.delete('past_days'); q.delete('forecast_days'); q.set('start_date', s); q.set('end_date', e);
    if (u.host === 'api.open-meteo.com') { u = new URL('https://archive-api.open-meteo.com/v1/archive'); q.set('hourly', q.get('hourly').replace('precipitation_probability,', '')); }
    u.search = q.toString(); const key = u.toString(); if (CACHE.has(key)) return { ok: true, json: async () => JSON.parse(CACHE.get(key)) };
    for (let k = 0; k < 4; k++) {
      const r = await fetch(u); if (r.ok) { const j = await r.json(); const H = j.hourly; NET++;
        if (H && H.precipitation && !H.precipitation_probability) H.precipitation_probability = H.precipitation.map(v => v == null ? null : v >= 1 ? 80 : v >= 0.2 ? 50 : 0); // ERA5 δεν έχει πιθανότητα· από τη βροχή που έπεσε
        CACHE.set(key, JSON.stringify(j)); return { ok: true, json: async () => JSON.parse(CACHE.get(key)) }; }
      await new Promise(z => setTimeout(z, 3000 * (k + 1)));
    }
    return { ok: false, status: 599, json: async () => ({}) };
  };
}
const pct = (a, p) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p / 100 * s.length))]; };
const acc = {}; const put = (k, v) => { (acc[k] = acc[k] || []).push(v); };
const t0 = Date.now(); let runs = 0, fails = 0;
for (let m = 1; m <= 12; m++) for (let w = 0; w < WEEKS; w++) {
  const now = Date.UTC(new Date(t0).getUTCFullYear(), new Date(t0).getUTCMonth() - m, 3 + w * 14, 6);
  for (const P of POINTS) for (const sp of [null, ...SP]) {
    const { PF } = loadNew({ now, storage: { 'alkyon-advsp': JSON.stringify(sp ? sp.n : '') }, extra: { SPKB: SP } });
    try {
      const fc = await PF.getForecast(P.lat, P.lon, histFetch(now, 7), { days: 7, sp: sp ? { n: sp.n, l: sp.l, sst: sp.sst } : null, prof: 'boat', cc: P.cc });
      runs++;
      for (const d of fc.days || []) for (const h of d.hours || []) {
        if (h.safe === false || h.closed || h.score == null) continue;
        if (d.rise != null && d.set != null && (h.hr * 60 < d.rise - 60 || h.hr * 60 > d.set + 60)) continue;
        const k = (sp ? sp.n : '*') + '|' + P.cc; put(k, h.score); put((sp ? sp.n : '*') + '|all', h.score);
      }
    } catch (e) { fails++; if (fails <= 2) console.error(String(e && e.stack || e).slice(0, 400)); }
  }
}
const res = { made: new Date().toISOString(), source: MOCK ? 'mock' : 'ERA5 (Open-Meteo archive) + Open-Meteo marine', points: POINTS.map(p => p.id), requests: NET, runs, fails, rule: 'p80 = τα καλύτερα 20% των ωρών με φως και μέσα στα όρια = «Καλή»', thresholds: {} };
for (const [k, a] of Object.entries(acc)) res.thresholds[k] = { n: a.length, p50: pct(a, 50), p80: pct(a, 80), p90: pct(a, 90) };
fs.writeFileSync(OUT, JSON.stringify(res, null, 1));
console.log('requests', NET, 'runs', runs, 'fails', fails, 'keys', Object.keys(res.thresholds).length, '→', OUT, '· «όλα» (Κύπρος):', JSON.stringify(res.thresholds['*|cy'] || null));
