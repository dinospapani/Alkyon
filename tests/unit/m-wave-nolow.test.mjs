// m-wave-nolow (Dinos 26/12/2026 15:54, ασφάλεια): οι απαντήσεις με αφρούς δεν χαμηλώνουν ποτέ το κύμα που δείχνουμε.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const F = fs.readFileSync(path.join(ROOT, 'v4/forecast-view.js'), 'utf8'), i = F.indexOf('function waveFactor('), SRC = F.slice(i, F.indexOf('\n}\n', i) + 2);
const DAY = 86400000, NOW = Date.now(), FD = class extends Date { constructor(...a) { a.length ? super(...a) : super(NOW); } static now() { return NOW; } }, o = (f, x = {}) => Object.assign({ t: NOW, lat: 35, lon: 33, f, src: 'coast', alg: 'w2a' }, x);
const run = a => { const b = { Math, Date: FD, Array, String, window: { AlkyonSeaCore: { ALG: 'w2a' } }, ls: { get: () => a } }; vm.createContext(b); return vm.runInContext(SRC + ';waveFactor(35,33)', b); };
test('μόνο «πιο ήρεμη»: κανένα χαμήλωμα, όσες κι αν είναι', () => { for (const n of [1, 2, 5, 50, 200]) assert.equal(run(Array(n).fill(o(-1))), 1, String(n)); });
test('κάθε μίγμα απαντήσεων, νέων και παλιών: ποτέ κάτω από 1, ποτέ πάνω από 1,5', () => {
  for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) for (let c = 0; c < 5; c++) { const r = run([...Array(a).fill(o(-1, { t: NOW - 300 * DAY })), ...Array(b).fill(o(0)), ...Array(c).fill(o(1))]); assert.ok(r >= 1 && r <= 1.5, [a, b, c, r].join()); if (c && a + b + c >= 2) assert.ok(r > 1); }
});
test('το «πιο άγρια» ανεβάζει όπως πριν: 2 → 1,15 · 6 → 1,225', () => { assert.ok(Math.abs(run([o(1), o(1)]) - 1.15) < 1e-9); assert.ok(Math.abs(run(Array(6).fill(o(1))) - 1.225) < 1e-9); });
test('το «πιο ήρεμη» μετρά όσο το «όπως έλεγε»: μετριάζει την άνοδο, δεν την ακυρώνει', () => { assert.equal(run([o(1), o(1), o(-1)]), run([o(1), o(1), o(0)])); assert.ok(run([o(1), o(-1)]) > 1); });
test('μακριά από 15 km ή μία μόνο απάντηση: καμία διόρθωση', () => { assert.equal(run([o(1, { lat: 36 }), o(1, { lat: 36 })]), 1); assert.equal(run([o(1)]), 1); });
test('η απάντηση γράφεται όπως πριν και κανένα κείμενο δεν υπόσχεται προσαρμογή', () => {
  const T = fs.readFileSync(path.join(ROOT, 'v4/trip.js'), 'utf8'), N = fs.readFileSync(path.join(ROOT, 'v4/bite-form.js'), 'utf8');
  assert.match(T, /if\(shown>r\.hi\*1\.3\+0\.05\) return -1/); for (const s of [T, N]) assert.doesNotMatch(s, /θα προσαρμόζεται|will adapt/);
});
/* αναβάθμιση με παλιά αποθηκευμένη πρόγνωση (μηχανικός P1, ChatGPT P0): ωμό 1,2 m, συντελεστής 0,6, αποθηκευμένο 0,72, όριο 0,8 */
const up = (fc7, obs) => { const W = fs.readFileSync(path.join(ROOT, 'v4/waveat.js'), 'utf8'), db = { 'alkyon-fc7': fc7, 'alkyon-seaobs': obs }, k = F.indexOf('function fcUnlow('), B = { T: a => a };
  new Function('B', W.slice(W.indexOf('B.limMiss='), W.indexOf('\nB.waveDay=')))(B);
  const b = { Array, ls: { get: (n, d) => db[n] == null ? d : db[n], set: (n, v) => { db[n] = v; } } }; vm.createContext(b); const run2 = () => vm.runInContext('(' + F.slice(k, F.indexOf('\nB.fcUnlow=', k)) + ')()', b); return { did: run2(), again: run2(), db, B }; };
const OLD = x => Object.assign({ id: 'p', t: Date.now(), fc: { days: [{ date: '2026-12-26', avgWave: 0.72, hours: [{ t: '2026-12-26T14:00', wind: 8, gust: 11, wave: 0.72, waveOff: 0.72, safe: true }] }] } }, x);
test('παλιά χαμηλωμένη πρόγνωση: το κύμα φεύγει → «λείπει το κύμα», ο άνεμος μένει, ξαναζητιέται· δεύτερη φορά τίποτα', () => {
  const r = up(OLD(), [o(-1), o(-1)]), h = r.db['alkyon-fc7'].fc.days[0].hours[0]; assert.equal(r.did, true); assert.equal(r.again, false); assert.equal(h.wave, null); assert.equal(h.waveOff, null); assert.equal(h.wind, 8);
  assert.equal(r.B.limMiss([h], false).wave, true); assert.equal(r.db['alkyon-fc7'].wf, 0); assert.match(F, /function limOk\(c\)\{ return c\.wf!==0&&/);
});
test('χωρίς «πιο ήρεμη», ή με πρόγνωση νέας έκδοσης: δεν αγγίζεται', () => { for (const [c, a] of [[OLD(), [o(1), o(0)]], [OLD(), []], [OLD({ wf: 1 }), [o(-1), o(-1)]]]) { const r = up(c, a); assert.equal(r.did, false); assert.equal(r.db['alkyon-fc7'].fc.days[0].hours[0].wave, 0.72); } });
test('η νέα πρόγνωση γράφεται με wf, και ο καθαρισμός τρέχει πριν φορτώσει η Έναρξη', () => { const H = fs.readFileSync(path.join(ROOT, 'v4/index.html'), 'utf8'); assert.match(F, /lm:r\.lm,wf:r\.wf,fc:fc\}/); assert.match(F, /B\.fcUnlow=fcUnlow; fcUnlow\(\);/); assert.ok(H.indexOf('src="forecast-view.js"') < H.indexOf('src="trip.js"')); });
