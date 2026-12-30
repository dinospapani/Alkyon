/* m-gear-soak (Dinos 29/12/2026 21:05): ένας χρόνος στο νερό (ρίψη → αρχή ανεβάσματος) σε λίστα, σύνολα και ρυθμό· καιρός μόνο για το ίδιο διάστημα. Τρέχουν οι πραγματικές συναρτήσεις του gear-view.js. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const S = fs.readFileSync(path.join(ROOT, 'v4/gear-view.js'), 'utf8'), cut = (a, b) => { const i = S.indexOf(a), j = S.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return S.slice(i, j); };
const H = 3600000, T0 = Date.parse('2026-12-20T08:00:00Z'), P = [34.7, 32.4];
const g = (id, set, haul, o) => Object.assign({ id, type: 'net', state: 'done', set: Object.assign({ a: P, pts: [P] }, set), haul }, o);
const std = id => g(id, { ta: T0, tb: T0 + H / 2 }, { ta: T0 + 2 * H, tb: T0 + 3 * H });
function app({ items = [], trips = [], bites = [], mem = {}, range }) {
  const ls = { get: (k, d) => k in mem ? mem[k] : d, set: (k, v) => { mem[k] = JSON.parse(JSON.stringify(v)); } }, B = { store: { raw: k => ({ bites, trips })[k] }, pest: b => !!b.pest }, win = range ? { AlkyonHist: { range } } : {};
  const src = cut('function fishOf(it)', 'function state(it)') + cut('function soak(it)', '\n\n') + 'var WXK="alkyon-gearwx",HOUR=3600000,gsBusy=false,gsHost=null;' + cut('function gearFixRun(', 'B.gearFixPlan=') + cut('function gsItems(', 'function moonIdx') + cut('function gsGroup(', 'function gsSection') + cut('function wxKey(g)', '/* B4 (1.14.118)');
  return Object.assign(new Function('B', 'ls', 'G', 'window', 'AlkyonHist', 'navigator', 'gsPaint', 'T', 'setTimeout', src + 'return {soak,gsItems,gsGroup,rate12,wxFor,gsFillWx};')(B, ls, () => ({ items }), win, win.AlkyonHist, { onLine: true }, () => {}, a => a, f => f()), { mem });
}
const tot = L => L.reduce((o, x) => ({ sets: o.sets + 1, n: o.n + x.n, kg: o.kg + x.kg, h: o.h + x.hrs }), { sets: 0, n: 0, kg: 0, h: 0 });
test('08:00 → 10:00 (τέλος 11:00), 2 ψάρια: 2 ώρες στη λίστα και στα στατιστικά, 12,0 ανά 12 ώρες', () => {
  const it = std('a'), A = app({ items: [it], bites: [{ gear: 'a', cnt: 2 }] }), L = A.gsItems(), o = A.gsGroup(L, x => x.hrs < 6 ? 'a' : 'b', ['a', 'b'])[0];
  assert.equal(A.soak(it), 2 * H); assert.equal(L[0].hrs, 2); assert.equal(L[0].t1, T0 + 2 * H); assert.equal(A.rate12(o), 12); assert.equal(o.h, 2);
});
test('8 ώρ. + 13 ώρ. 08 λ., 28 ψάρια, 3,6 kg → 21,13 ώρες, μέσος 10,57, 15,9 ανά 12 ώρες', () => {
  const M = 60000, items = [g('a', { ta: T0 }, { ta: T0 + 8 * H, tb: T0 + 20 * H }), g('b', { ta: T0 }, { ta: T0 + 788 * M, tb: T0 + 788 * M + 13 * H })], A = app({ items, bites: [{ gear: 'a', cnt: 20, kg: 2 }, { gear: 'b', cnt: 8, kg: 1.6 }] }), t = tot(A.gsItems());
  assert.equal(t.h.toFixed(2), '21.13'); assert.equal((t.h / t.sets).toFixed(2), '10.57'); assert.equal(A.rate12(t).toFixed(1), '15.9'); assert.equal(t.kg.toFixed(1), '3.6'); assert.equal(items.reduce((s, i) => s + A.soak(i), 0) / H, t.h);
});
test('ίδιο ID μέσα σε έξοδο μετρά μία φορά, ακόμη κι όταν του ζωντανού λείπει ώρα· μόνο αρχειοθετημένο μετρά με τα δικά του νούμερα', () => {
  const cp = Object.assign(std('a'), { n: 9, kg: 9 });
  let L = app({ items: [std('a')], trips: [{ gear: [cp] }, { gear: [cp] }], bites: [{ gear: 'a', cnt: 2 }] }).gsItems(); assert.deepEqual(L.map(x => [x.id, x.n]), [['a', 2]]);
  assert.equal(app({ items: [g('a', { ta: null, unknown: true }, { ta: T0 + H })], trips: [{ gear: [cp] }] }).gsItems().length, 0);
  L = app({ trips: [{ gear: [cp] }, { gear: [cp] }, { deleted: true, gear: [std('z')] }] }).gsItems(); assert.deepEqual(L.map(x => [x.id, x.n, x.hrs]), [['a', 9, 2]]);
});
test('παλιά εγγραφή χωρίς τέλος ανεβάσματος μετρά· χωρίς ψάρι μετρούν οι ώρες· άγνωστη ρίψη ή αρχή ανεβάσματος, ανάποδες ώρες, > 96 ώρες: καμία ώρα', () => {
  const A = app({ items: [g('old', { ta: T0 }, { ta: T0 + 2 * H }), g('zero', { ta: T0 }, { ta: T0 + 4 * H, tb: T0 + 5 * H })] }); assert.deepEqual(A.gsItems().map(x => [x.id, x.hrs, x.n]), [['old', 2, 0], ['zero', 4, 0]]);
  const bad = [g('u', { ta: null, unknown: true }, { ta: T0, tb: T0 + H }), g('e', { ta: T0 }, { ta: null, tb: T0 + 3 * H }), g('r', { ta: T0 + H }, { ta: T0, tb: T0 + 3 * H })], C = app({ items: bad.concat(g('l', { ta: T0 }, { ta: T0 + 97 * H })) });
  assert.equal(C.gsItems().length, 0); bad.forEach(i => assert.equal(C.soak(i), 0));
});
test('καιρός: παλιός 08–11 χωρίς διάστημα δεν χρησιμοποιείται, το νέο αίτημα τελειώνει στις 10, και αλλαγή ώρας τον ακυρώνει', async () => {
  const calls = [], it = std('a'), mem = { 'alkyon-gearwx': { a: { x: 1, w: 20, v: 1.5, pd: 0 } } }, wind = [4, 4, 4, 30];
  const A = app({ items: [it], mem, range: (la, lo, a, b) => { calls.push([a, b]); const h = wind.slice(0, (b - T0) / H + 1); return Promise.resolve({ w: h.reduce((s, x) => s + x) / h.length, v: 0.2, pd: 0 }); } });
  assert.deepEqual(A.wxFor(A.gsItems()), {}); A.gsFillWx(A.gsItems()); await new Promise(r => setTimeout(r, 20));
  assert.deepEqual(calls, [[T0, T0 + 2 * H]]); assert.equal(A.wxFor(A.gsItems()).a.w, 4); A.gsFillWx(A.gsItems()); await new Promise(r => setTimeout(r, 20)); assert.equal(calls.length, 1);
  it.haul.ta += H; assert.deepEqual(A.wxFor(A.gsItems()), {});
});
test('όριο 96 ωρών: 96 μετρά, 97 όχι και δηλώνεται μία φορά ανά ID· άγνωστη ώρα και «χωρίς ψάρι» δεν δηλώνονται', () => {
  const L97 = g('h97', { ta: T0 }, { ta: T0 + 97 * H }), items = [g('h96', { ta: T0 }, { ta: T0 + 96 * H }), L97, g('u', { ta: null, unknown: true }, { ta: T0 }), g('zero', { ta: T0 }, { ta: T0 + H })];
  const long = {}, A = app({ items, trips: [{ gear: [L97] }, { gear: [g('t97', { ta: T0 }, { ta: T0 + 97 * H })] }, { gear: [g('t97', { ta: T0 }, { ta: T0 + 97 * H })] }] });
  assert.deepEqual(A.gsItems(long).map(x => x.id), ['h96', 'zero']); assert.deepEqual(Object.keys(long).sort(), ['h97', 't97']); assert.equal(long.h97.type, 'net');
});
test('καιρός: «Διόρθωση διαδρομής» με ίδιες ώρες (A → B) ακυρώνει τον παλιό καιρό· κλειδί μόνο με ώρες (παλιό) δεν ισχύει· A ξανά μετά το B ξαναζητείται', async () => {
  const it = std('a'), calls = [], mem = {}, wait = () => new Promise(r => setTimeout(r, 20)), A = app({ items: [it], mem, range: (la, lo) => { calls.push([la, lo]); return Promise.resolve({ w: la, v: 0, pd: 0 }); } });
  A.gsFillWx(A.gsItems()); await wait(); assert.equal(A.wxFor(A.gsItems()).a.w, 34.7);
  it.set.pts = [[35.1, 33.9], [35.2, 34]]; it.set.a = it.set.pts[0]; assert.deepEqual(A.wxFor(A.gsItems()), {}); A.gsFillWx(A.gsItems()); await wait(); assert.equal(A.wxFor(A.gsItems()).a.w, 35.1); assert.deepEqual(calls, [P, [35.1, 33.9]]);
  mem['alkyon-gearwx'].a.k = T0 + '-' + (T0 + 2 * H); assert.deepEqual(A.wxFor(A.gsItems()), {});
});
test('δύο αντίγραφα της ίδιας ριξιάς με άλλες ώρες: ίδιο αποτέλεσμα με κάθε σειρά, αυτό που κρατά ο κανόνας του gearFix', () => {
  const D = 24 * H, old = g('x', { ta: T0 - 60 * D }, { ta: T0 - 60 * D + 97 * H }), nu = g('x', { ta: T0 }, { ta: T0 + 97 * H }), sh = g('x', { ta: T0 }, { ta: T0 + 5 * H }), run = trips => { const long = {}, L = app({ trips }).gsItems(long); return JSON.stringify([L.map(x => [x.id, x.t0, x.hrs]), long]); };
  const t1 = { id: 't1', startMs: T0 - 60 * D, endMs: T0 - 60 * D + H, gear: [old] }, t2 = { id: 't2', startMs: T0, endMs: T0 + 98 * H, gear: [nu] }, t3 = { id: 't3', startMs: T0, endMs: T0 + 6 * H, gear: [sh] };
  for (const [a, b] of [[t1, t2], [t1, t3], [t2, t3]]) assert.equal(run([a, b]), run([b, a]));
  const own = { id: 'o', sid: 'gx', startMs: T0, endMs: T0 + 5 * H, gear: [sh] }; assert.equal(run([t1, own]), run([own, t1])); assert.equal(JSON.parse(run([t1, own]))[0][0][2], 5);
  assert.equal(JSON.parse(run([{ id: 'o', sid: 'gx', startMs: T0 }, t3]))[0].length, 1); /* η δική της έξοδος χωρίς αντίγραφο: η ριξιά δεν χάνεται */
});
