// m-map-labels7 (Dinos 26/12/2026 01:00 «Ναι»): 7 μέρες στην αποθήκη του σταυρού, «…» όσο φορτώνει, όρθιες ετικέτες, εξήγηση για τις ρίγες
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const R = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const W = R('v4/wxfx.js'), SRC = W.slice(W.indexOf('var CF={'), W.indexOf('function crossAt(mc){'));
const H = 3600000, sleep = ms => new Promise(z => setTimeout(z, ms));
function fc() { const t0 = Math.floor(Date.now() / H) * H, hours = []; for (let i = -10; i < 160; i++) hours.push({ t: new Date(t0 + i * H).toISOString().slice(0, 16), wind: 5, gust: 9, dir: 180, wave: 0.6, period: 4, code: 1 }); return { tz: 0, days: [{ date: 'x', hours }] }; }
function env(store, fail) { const calls = [], ls = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  const PF = { getForecast: (a, o) => { calls.push([a, o]); return fail ? Promise.reject(new Error('x')) : Promise.resolve(fc()); } };
  const ctx = { fetch: null, B: {}, PF, window: { PF }, navigator: { onLine: true }, localStorage: ls, setTimeout: (f, ms) => { const t = setTimeout(f, ms); if (t.unref) t.unref(); return t; }, clearTimeout, Date, Math, JSON, Object, Array, isNaN, Number, Promise };
  vm.createContext(ctx); vm.runInContext(SRC, ctx); return { B: ctx.B, calls }; }
const last = e => (e.h[e.h.length - 1][0] - Date.now()) / H;
test('επανεκκίνηση 3′ μετά: και οι 7 μέρες από την αποθήκη, φρέσκο, κανένα νέο αίτημα', async () => {
  const store = {}, a = env(store); a.B.crossFc(34.86, 33.66); await sleep(680); assert.equal(a.calls.length, 1);
  const b = env(store), s = b.B.crossFc(34.86, 33.66); assert.ok(s.fresh); assert.ok(last(s.e) > 150, String(last(s.e))); await sleep(680); assert.equal(b.calls.length, 0); });
test('εγγραφή παλιάς έκδοσης (72 ώρες): δείχνεται αμέσως, ζητιέται ΜΙΑ φορά ξανά, μετά έχει 7 μέρες', async () => {
  const store = {}, a = env(store); a.B.crossFc(34.86, 33.66); await sleep(680);
  const P = JSON.parse(store['alkyon-crossfc']); P.forEach(e => { delete e.v; e.h = e.h.filter(r => r[0] < Date.now() + 72 * H); }); store['alkyon-crossfc'] = JSON.stringify(P);
  const b = env(store); let s = b.B.crossFc(34.86, 33.66); assert.ok(s.e, 'δείχνεται'); assert.equal(s.fresh, false); assert.ok(s.loading); await sleep(680); assert.equal(b.calls.length, 1);
  s = b.B.crossFc(34.86, 33.66); assert.ok(s.fresh); assert.ok(last(s.e) > 150); await sleep(680); assert.equal(b.calls.length, 1); });
test('παλιά εγγραφή που δεν ανανεώθηκε δεν αποθηκεύεται ως πλήρης', async () => {
  const store = {}, a = env(store); a.B.crossFc(34.86, 33.66); await sleep(680);
  const P = JSON.parse(store['alkyon-crossfc']); P.forEach(e => { delete e.v; }); store['alkyon-crossfc'] = JSON.stringify(P);
  const b = env(store); b.B.crossFc(35.5, 33.0); await sleep(680); const Q = JSON.parse(store['alkyon-crossfc']); assert.equal(Q.length, 2); assert.equal(Q.find(e => e.k === '34.85,33.65').v, undefined); assert.equal(Q.find(e => e.k === '35.50,33.00').v, 8); });
test('«…» μόνο όσο τρέχει αίτημα (ως 20″)· αποτυχία, χωρίς σήμα, παλιά δεδομένα → «?»', () => {
  const C = R('v4/wxcard.js'), F = C.slice(C.indexOf('var pfW='), C.indexOf('/* ο σταυρός μέσα σε ριγέ')); let now = 1e6, f = { k: 'a', loading: true, offline: false };
  const ctx = { onMe: () => false, B: { crossLL: { lat: 1, lng: 2 }, crossFc: () => f }, Date: { now: () => now }, setTimeout: () => 0, sync() {} }; vm.createContext(ctx); vm.runInContext(F, ctx); const w = s => vm.runInContext('waiting(' + JSON.stringify(s) + ')', ctx);
  assert.equal(w({ wst: '' }), true); now += 19000; assert.equal(w({ wst: '' }), true); now += 2000; assert.equal(w({ wst: '' }), false, 'μετά από 20″');
  f = { k: 'b', loading: true, offline: false }; assert.equal(w({ wst: '' }), true, 'άλλο σημείο: από την αρχή'); f = { k: 'b', loading: false }; assert.equal(w({ wst: '' }), false); assert.equal(w({ wst: 'load' }), true); f = { k: 'b', loading: false, offline: true }; assert.equal(w({ wst: 'load' }), false); assert.equal(w(null), false);
  assert.match(C, /wait=!staleR&&/); });
test('ετικέτες: ονόματα σε εσωτερικό div, καμβάς με τη γωνία του χάρτη, ένα κοινό «alkyon-rotend»', () => {
  assert.match(R('v4/dlsnames.js'), /<div class="dlsr"><i><\/i><span>/); assert.match(R('v4/map.css'), /\.dlsn>\.dlsr\{[^}]*transform-origin:5px 50%/);
  for (const f of ['seastate.js', 'v4/wxfx.js', 'v4/dlsnames.js']) assert.match(R(f), /addEventListener\('alkyon-rotend'/, f); assert.match(R('orient.js'), /new Event\('alkyon-rotend'\)/); });
test('«alkyon-rotend»: μία φορά όταν σταματήσει· σε συνεχή περιστροφή ως μία ανά 5″ και ≥ 8°· ποτέ με σβηστή οθόνη ή εκτός Χάρτη', () => {
  const O = R('orient.js'), F = O.slice(O.indexOf('var reT=0'), O.indexOf("document.addEventListener('visibilitychange'")); let now = 1000, tm = null, n = 0, on = true;
  const ctx = { document: { hidden: false, body: { classList: { contains: () => on } } }, window: { dispatchEvent: () => { n++; } }, Event: class {}, Date: { now: () => now }, Math, setTimeout: (f, ms) => { tm = { f, at: now + ms }; return 1; }, clearTimeout: () => { tm = null; }, isOn: true, shown: 0, delta: (a, b) => a - b };
  vm.createContext(ctx); vm.runInContext(F, ctx); const go = ms => { now += ms; if (tm && tm.at <= now) { const f = tm.f; tm = null; f(); } }, spin = (d, k, dt) => { for (let i = 0; i < k; i++) { ctx.shown += d; vm.runInContext('rotEnd()', ctx); go(dt); } };
  spin(3, 10, 50); go(400); assert.equal(n, 1); spin(0.2, 5, 50); go(400); assert.equal(n, 1, 'κάτω από 3°'); n = 0; spin(1, 200, 100); assert.ok(n >= 3 && n <= 4, String(n)); go(400); n = 0;
  ctx.document.hidden = true; spin(5, 20, 100); go(6000); assert.equal(n, 0); ctx.document.hidden = false; on = false; spin(5, 20, 100); go(6000); assert.equal(n, 0); on = true; vm.runInContext('rotEnd()', ctx); go(400); assert.equal(n, 1, 'στην επιστροφή'); });
