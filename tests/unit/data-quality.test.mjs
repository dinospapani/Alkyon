/* data-quality (§21, 3/12/2026): ένδειξη ποιότητας για τις κύριες τιμές Πρόγνωσης/Χάρτη.
   fresh = καμία ένδειξη · est ≈ · miss – · old ⏱ · ver ✓. Δεν αλλάζει καμία τιμή ούτε ο βαθμός. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const H = 3600e3;

function load() {
  const toasts = [];
  const B = { T: (a) => a, EN: false, pad: (n) => String(n).padStart(2, '0'), num: (v, d) => String(+(+v).toFixed(d || 0)), toast: (t) => toasts.push(t),
    h: (tag, a) => Object.assign({ tag }, a || {}) };
  const ctx = vm.createContext({ window: { AK: B }, Math, Date, Object, isFinite });
  vm.runInContext(SRC('v4/dq.js'), ctx);
  return { D: B.dq, toasts };
}
const HR = { wind: 12, gust: 18, wave: 0.6, waveOff: null, sst: 21.5, pres: 1014, temp: 19, rain: 10, period: 5 };

test('data-quality: a fresh forecast value has no mark', () => {
  const { D } = load(), t = Date.now() - 20 * 60000;
  for (const k of ['wind', 'gust', 'wave', 'sst', 'pres', 'air', 'rain']) { const q = D.of(k, HR, { t }); assert.equal(q.s, 'fresh', k); assert.equal(D.badge(q), null, k); }
});

test('data-quality: estimate (≈) — local wave near the shore, wave adjusted from own observations', () => {
  const { D } = load(), t = Date.now();
  const q = D.of('wave', Object.assign({}, HR, { wave: 0.3, waveOff: 0.8 }), { t });
  assert.equal(q.s, 'est'); assert.match(q.note, /Τοπική εκτίμηση κοντά στην ακτή/); assert.match(q.note, /0\.8 m/);
  assert.equal(D.of('wave', HR, { t, wf: 0.8 }).s, 'est'); assert.equal(D.of('wave', HR, { t, wf: 1.01 }).s, 'fresh');
  assert.equal(D.badge(q).text, '≈');
});

test('data-quality: missing (–) — never silently replaced', () => {
  const { D } = load();
  const q = D.of('sst', Object.assign({}, HR, { sst: null }), { t: Date.now(), missNote: 'Δεν υπάρχει θερμοκρασία νερού· δείχνει τη θερμοκρασία αέρα.' });
  assert.equal(q.s, 'miss'); assert.match(D.text(q), /Θερμοκρασία νερού: Λείπει/); assert.match(D.text(q), /δείχνει τη θερμοκρασία αέρα/);
  assert.equal(D.of('wave', { wave: null }, {}).s, 'miss');
});

test('data-quality: old (⏱) by type — weather/waves 3 h, water temp 36 h; old is never shown as live', () => {
  const { D } = load(), now = Date.now();
  assert.equal(D.of('wind', HR, { t: now - 2.9 * H }).s, 'fresh'); assert.equal(D.of('wind', HR, { t: now - 3.1 * H }).s, 'old');
  assert.equal(D.of('wave', HR, { t: now - 3.1 * H }).s, 'old');
  assert.equal(D.of('sst', HR, { t: now - 30 * H }).s, 'fresh'); assert.equal(D.of('sst', HR, { t: now - 37 * H }).s, 'old');
  /* παλιό κερδίζει την εκτίμηση: μια παλιά εκτίμηση δεν φαίνεται σαν φρέσκια */
  assert.equal(D.of('wave', Object.assign({}, HR, { waveOff: 0.8 }), { t: now - 5 * H }).s, 'old');
  assert.equal(D.stale(now - 4 * H), true); assert.equal(D.stale(now - H), false);
  assert.deepEqual({ ...D.LIM }, { wx: 3 * H, wave: 3 * H, sst: 36 * H, clar: 96 * H, radar: 0.5 * H });
});

test('data-quality: tap on the mark shows source and time', () => {
  const { D, toasts } = load();
  const b = D.badge(D.of('wind', HR, { t: Date.now() - 5 * H }));
  b.onclick({ stopPropagation() {}, preventDefault() {} });
  assert.match(toasts[0], /^Άνεμος: Παλιό · Open-Meteo \(μοντέλο καιρού\) · /); assert.match(toasts[0], /Πάνω από 3 ώρες/);
});

test('data-quality: wired into Forecast (Now card, hours, footer) and map (weather card, clean bar); values and score untouched', () => {
  const f = SRC('v4/forecast-view.js'), m = SRC('v4/map-view.js'), w = SRC('v4/wxfx.js'), ix = SRC('v4/index.html'), sw = SRC('v4/sw.js'), hp = SRC('v4/help.js');
  assert.match(f, /c\[5\]&&DQ\?DQ\.badge\(c\[5\]\):null/);
  assert.match(f, /var q=K&&B\.dq\?B\.dq\.of\(K,hr,/);
  assert.match(f, /'⏱ '\+T\('Παλιά πρόγνωση: ','Old forecast: '\)/);
  assert.match(m, /q=DQ\?DQ\.of\(DK\[it\[0\]\],c,\{t:fct\}\):null/);
  assert.match(m, /v\.hsSrc==='local'\?dqh\('est'/);
  assert.match(w, /o\.hsSrc='local'; \} else \{ var m=Sx&&Sx\.modelAt\?Sx\.modelAt\(lat,lng\):null; if\(m\)\{ o\.hs=m\.h; o\.hdir=m\.dir; o\.hsSrc='model';/);
  /* η μόνη αλλαγή στο forecast.js / score: καμία */
  assert.doesNotMatch(SRC('v4/dq.js'), /score|AlkyonScore|getForecast/);
  assert.match(ix, /<script src="dq\.js"><\/script>/); assert.match(sw, /'dq\.js', /);
  assert.match(hp, /Ποιότητα δεδομένων: οι κανονικές τιμές/); assert.match(hp, /Data quality: normal forecast values have no mark/);
});
