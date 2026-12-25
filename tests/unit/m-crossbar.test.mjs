// m-crossbar 1.14.306 (Dinos 17/12 07:00 / «Οκ» 08:21): η πάνω μπάρα του Χάρτη δείχνει ΠΑΝΤΑ τον καιρό στον σταυρό.
// Κοινό B.crossFc (wxfx.js): κελί 0,05°, LRU 20 κελιά/30′, αίτημα ~600 ms μετά, ένα τη φορά, παύση 60″ σε λάθος/429, χωρίς σύνδεση από τη μνήμη.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const R = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const W = R('v4/wxfx.js'), SRC = W.slice(W.indexOf('var CF={'), W.indexOf('function crossAt(mc){'));
const sleep = ms => new Promise(z => setTimeout(z, ms));
function fc(lat, wind) { // σχήμα του PF.getForecast: days[].hours[] με t τοπική ώρα και tz σε λεπτά
  const tz = 0, t0 = Math.floor(Date.now() / 3600000) * 3600000, hours = [];
  for (let i = -1; i < 80; i++) { const d = new Date(t0 + i * 3600000).toISOString().slice(0, 16); hours.push({ t: d, wind, gust: wind + 4, dir: 180, wave: 0.6, period: 4, code: 1 }); }
  return { tz, days: [{ date: 'x', hours }] };
}
function env(opt = {}) {
  const store = opt.store || {}, calls = [];
  const ls = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  const PF = { getForecast: (la, lo, f, o) => { calls.push([la, lo, o && o.days]); if (opt.fail) return Promise.reject(new Error('429'));
    if (opt.swDays != null) return f('https://api.open-meteo.com/v1/forecast?latitude=' + la + '&hourly=pressure_msl').then(r => r.json()).then(() => fc(la, 3)); // όπως το forecast.js: περνά από το fetchFn
    return Promise.resolve(fc(la, la >= 35.2 ? 20 : 3)); } };
  const swFetch = () => { const d = new Date(Date.now() - (opt.swDays + 2) * 864e5); d.setUTCHours(0, 0, 0, 0); const j = { utc_offset_seconds: 0, hourly: { time: [d.toISOString().slice(0, 16)] } };
    const res = { ok: true, json: () => Promise.resolve(j), clone: () => res }; return Promise.resolve(res); };
  const nav = { onLine: opt.offline ? false : true };
  const uST = (f, ms) => { const t = setTimeout(f, ms); if (t && t.unref) t.unref(); return t; }; // οι χρονομετρητές του κώδικα δεν κρατούν ζωντανό το test
  const ctx = { fetch: swFetch, B: {}, PF, window: {}, navigator: nav, localStorage: ls, setTimeout: uST, clearTimeout, Date, Math, JSON, Object, Array, isNaN, Number, Promise };
  ctx.window.PF = PF; vm.createContext(ctx); vm.runInContext(SRC, ctx);
  return { B: ctx.B, calls, store, nav };
}
test('κελί 0,05° (~5 km): ίδιο κελί = ίδιες συντεταγμένες στο αίτημα (cache του sw)', () => {
  const { B } = env();
  assert.equal(B.crossFc.cell(34.8712, 33.6249).k, '34.85,33.60');
  assert.equal(B.crossFc.cell(34.874, 33.626).k, '34.85,33.65');
  assert.equal(B.crossFc.cell(34.86, 33.66).lat, 34.85); assert.equal(B.crossFc.cell(34.86, 33.66).lng, 33.65);
});
test('ένα αίτημα ανά κελί, ~600 ms αφού σταματήσει ο σταυρός· μέσα στο ίδιο κελί κανένα νέο', async () => {
  const { B, calls } = env();
  let s = B.crossFc(34.86, 33.66); assert.equal(s.e, null); assert.ok(s.loading);
  await sleep(300); B.crossFc(34.862, 33.661); assert.equal(calls.length, 0, 'όχι πριν τα ~600 ms');
  await sleep(450); assert.equal(calls.length, 1); assert.deepEqual(calls[0], [34.85, 33.65, 7]);
  await sleep(20); s = B.crossFc(34.851, 33.649); assert.ok(s.fresh); assert.equal(B.crossFc.hour(s.e, Date.now())[1], 3);
  await sleep(700); assert.equal(calls.length, 1, 'ίδιο κελί: κανένα νέο αίτημα');
});
test('σέρνεις από κελί σε κελί: μόνο το τελευταίο κελί ζητιέται· η αργή απάντηση άλλου κελιού δεν μπαίνει στη θέση του', async () => {
  const { B, calls } = env();
  for (const la of [34.5, 34.6, 34.7, 34.8]) { B.crossFc(la, 33); await sleep(100); }
  await sleep(700); assert.deepEqual(calls.map(c => c[0]), [34.8]);
  const s = B.crossFc(34.5, 33); assert.equal(s.e, null);
});
test('LRU: έως 20 κελιά στη μνήμη και στο localStorage (m-map-labels7, δηλωμένη: οι επόμενες 7 μέρες, πριν 72 ώρες)', async () => {
  const { B, store } = env();
  for (let i = 0; i < 23; i++) { B.crossFc(30 + i * 0.1, 30); await sleep(620); await sleep(5); }
  const st = B.crossFc._st(); assert.equal(st.keys.length, 20);
  const P = JSON.parse(store['alkyon-crossfc']); assert.ok(P.length <= 20); assert.ok(P.every(e => e.h.every(r => r[0] < Date.now() + 169 * 3600000)));
  assert.ok(P.every(e => !('fc' in e)), 'μόνο οι συμπτυγμένες ώρες, όχι όλη η πρόγνωση');
});
test('λάθος / 429 → παύση 60″: νέο κελί μέσα στην παύση δεν ζητιέται', async () => {
  const { B, calls } = env({ fail: true });
  B.crossFc(34.86, 33.66); await sleep(700); assert.equal(calls.length, 1);
  const s = B.crossFc(34.86, 33.66); assert.ok(s.err); assert.ok(!s.loading); assert.ok(B.crossFc._st().pause > 55000);
  B.crossFc(35.5, 33.0); await sleep(700); assert.equal(calls.length, 1);
});
test('χωρίς σύνδεση: κανένα αίτημα· η τελευταία τιμή του κελιού (και μετά από επανεκκίνηση) με την ηλικία της', async () => {
  const a = env(); a.B.crossFc(34.86, 33.66); await sleep(700); assert.equal(a.calls.length, 1);
  const b = env({ store: a.store, offline: true }); const s = b.B.crossFc(34.86, 33.66);
  assert.equal(b.calls.length, 0); assert.ok(s.offline); assert.ok(s.e && s.e.h.length > 0); assert.ok(!('fc' in s.e), 'από το localStorage μόνο οι ώρες, όχι όλη η πρόγνωση'); assert.ok(s.e.at <= Date.now(), 'με την ώρα λήψης (η ηλικία φαίνεται στη μπάρα)');
  assert.equal(b.B.crossFc.hour(s.e, Date.now())[1], 3);
  const n = b.B.crossFc(36.5, 30.1); assert.equal(n.e, null); await sleep(700); assert.equal(b.calls.length, 0);
});
test('η μπάρα του Χάρτη: χωρίς τόπο της Πρόγνωσης (mcPlace/nowCond) και χωρίς τον κανόνα της 2/12· πάτημα → «Σε αυτό το σημείο»', () => {
  const M = R('v4/map-view.js');
  assert.doesNotMatch(M, /function mcPlace\(/); assert.doesNotMatch(M, /function mcSum\(/); assert.doesNotMatch(M, /function mcState\(/);
  assert.match(M, /cxMode=true; return cxBarHTML\(crossLLNow\(\)\);/);
  assert.match(M, /mcBar\.classList\.contains\('mccx'\)&&cxSheet\(\)/);
  assert.match(M, /T\('Χωρίς σύνδεση — δεν υπάρχει πρόγνωση εδώ','Offline — no forecast for this spot'\)/);
  assert.match(M, /'<span class="mbboat">⛵ '\+T\('Σκάφος','Boat'\)/);
});
test('wxtop: οι ριπές από το ίδιο κοινό B.crossFc (ένα αίτημα για κάρτα και μπάρα)· το forecast.js (και ο server) δεν αλλάζει', () => {
  assert.match(R('v4/wxtop.js'), /var s=B\.crossFc\(c\.lat,c\.lng\), e=s&&s\.e;/);
  assert.match(R('forecast.js'), /const q='latitude='\+lat\.toFixed\(4\)\+'&longitude='\+lon\.toFixed\(4\);/);
});
test('μία φορά: «Spot χάρτη» → «Σημείο χάρτη»', () => {
  assert.match(R('v4/alerts-view.js'), /if\(ls\.get\('alkyon-mpfix3',0\)\) return;[\s\S]{0,200}\/\^Spot χάρτη\$\/i[\s\S]{0,80}p\.name='Σημείο χάρτη'/);
});
test('παλιά απάντηση από τον service worker (χωρίς δεδομένα αλλά «online») → ποτέ «φρέσκια»: λάθος + παύση, και πάνω από 24 ώρες δεν φαίνεται', async () => {
  const a = env({ swDays: 3 }); a.B.crossFc(34.86, 33.66); await sleep(750);
  const s = a.B.crossFc(34.86, 33.66); assert.ok(!s.fresh); assert.ok(s.err); assert.equal(s.e, null, 'πάνω από 24 ώρες: δεν φαίνεται καθόλου (η μπάρα γράφει «δεν ήρθε»)');
  const b = env({ swDays: 0 }); b.B.crossFc(34.86, 33.66); await sleep(750); const t = b.B.crossFc(34.86, 33.66); assert.ok(t.fresh && !t.err, 'σημερινή απάντηση = φρέσκια');
});
test('όλη η πρόγνωση (για την πάνω κάρτα) μόνο στα 3 πιο πρόσφατα κελιά· τα άλλα μένουν φρέσκα με τις ώρες τους', async () => {
  const { B, calls } = env();
  for (let i = 0; i < 5; i++) { B.crossFc(30 + i * 0.1, 30); await sleep(625); }
  const n = calls.length; const s = B.crossFc(30, 30); assert.ok(s.fresh); assert.ok(!('fc' in s.e)); await sleep(700); assert.equal(calls.length, n, 'κανένα νέο αίτημα');
});
