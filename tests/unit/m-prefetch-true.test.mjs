/* m-prefetch-true (review Dot 30/12/2026 04:46): «αποθηκεύτηκε» μόνο ό,τι επιβεβαιώθηκε, χωριστά χάρτης και πρόγνωση, και νέα προσπάθεια για ό,τι λείπει. Τρέχουν μαζί τα πραγματικά prefetch.js και offline.js. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), P = { lat: 34.7, lon: 32.4 }, MIN = 60e3;
const iso = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const fcOf = (h = {}, skip = []) => ({ days: [0, 1, 2].map(i => ({ date: iso(Date.now() + i * 864e5), hours: Array.from({ length: 24 }, (_, hr) => Object.assign({ hr, wave: 0.4, gust: 9 }, h)).filter(q => !skip.includes(q.hr)) })) });
function app(o = {}) {
  const S = Object.assign({ put: () => true, net: () => true, fc: () => fcOf(), lsFail: '', cached: false, clock: 0, fetches: 0, toasts: [], pf: 0, open: () => true }, o), L = Object.assign({}, o.ls), tiles = new Map(), timers = [];
  const now = Date.now.bind(Date); class D extends Date { constructor(...a) { a.length ? super(...a) : super(now() + S.clock); } static now() { return now() + S.clock; } }
  const caches = { open: n => n !== 'alkyon-tiles' ? Promise.resolve({ keys: () => Promise.resolve([]), match: () => Promise.resolve(undefined) }) : S.open() ? Promise.resolve({ match: u => Promise.resolve(tiles.get(u)), keys: () => Promise.resolve([...tiles.keys()].map(url => ({ url }))), put: (u, r) => S.put(u) ? (tiles.set(u, r), Promise.resolve()) : Promise.reject(Object.assign(new Error('full'), { name: 'QuotaExceededError' })) }) : Promise.reject(new Error('x')) };
  const B = { T: a => a, EN: false, num: String, pad: n => String(n).padStart(2, '0'), h: () => ({}), prof: () => S.prof || 'boat', toast: t => S.toasts.push(t), lastPos: () => P, trip: { fix: () => null, state: () => ({}), active: () => false },
    ls: { get: (k, d) => k in L ? L[k] : d, set: (k, v) => { if (k === S.lsFail) return false; L[k] = JSON.parse(JSON.stringify(v)); return true; } }, plans: { set: () => 1, list: () => S.plans || [] },
    limMiss: (hs, lake) => { const w = !lake && hs.some(x => x.wave == null), q = hs.some(x => x.gust == null); return w || q ? { wave: w, gust: q } : null; }, limMissWhat: () => 'λείπει το κύμα' };
  const fetch = u => { S.fetches++; return S.net(u) ? Promise.resolve({ ok: true, headers: { get: k => S.cached && k === 'x-alk-cached' ? '1' : null } }) : Promise.reject(new Error('net')); };
  const PF = { getForecast: async (la, lo, f) => { S.pf++; await f('wx://' + la); const r = S.fc(); if (!r) throw new Error('weather'); return r; } };
  const win = { AK: B, caches, PF, addEventListener() {} };
  const c = vm.createContext({ window: win, PF, caches, fetch, navigator: { onLine: true }, document: { hidden: false, addEventListener() {} }, setTimeout: (f, ms) => { timers.push([f, ms]); return 0; }, Date: D, Math, Promise, Object, Array, JSON, String, Number, isFinite, Error });
  vm.runInContext(rd('v4/prefetch.js'), c); vm.runInContext(rd('v4/offline.js'), c);
  return { B, S, L, tiles, timers, run: (force, net) => B.prefetch.run(Object.assign({ date: iso(Date.now()) }, P, S.plan), force, net), n: B.prefetch.urls(P.lat, P.lon).length };
}
const CLAIM = /^Χάρτης και πρόγνωση αποθηκεύτηκαν/;
test('όλες οι εγγραφές αποτυγχάνουν (γεμάτη αποθήκη) και η πρόγνωση δεν ήρθε: τίποτα δεν δηλώνεται, καμία εγγραφή λήψης, σταματά νωρίς, ξαναδοκιμάζει', async () => {
  const A = app({ put: () => false, fc: () => null }), o = await A.run();
  assert.deepEqual([o.tiles, o.fail, o.map, o.fcs, o.fc, o.full, o.space], [0, A.n, 'none', 'none', false, false, true]); assert.equal(A.tiles.size, 0); assert.equal(A.L['alkyon-offl'], undefined); assert.ok(A.S.fetches < 15, 'όχι 178 λήψεις που δεν μένουν: ' + A.S.fetches);
  assert.equal(A.B.prefetch.msg(o), 'Ο χάρτης δεν αποθηκεύτηκε, η πρόγνωση δεν αποθηκεύτηκε. Ίσως δεν υπάρχει χώρος στο κινητό.');
  assert.equal(await A.run(), null); A.S.clock = 11 * MIN; A.S.put = () => true; A.S.fc = () => fcOf(); const p = await A.run(); assert.equal(p.full, true); assert.match(A.B.prefetch.msg(p), CLAIM);
});
test('μόνο χάρτης · μόνο πρόγνωση · μισός χάρτης · localStorage που αρνείται: καθένα με το δικό του όνομα, ποτέ «Χάρτης και πρόγνωση»', async () => {
  const cases = [[{ fc: () => null }, 'full', 'none', /^Ο χάρτης αποθηκεύτηκε, η πρόγνωση δεν αποθηκεύτηκε/], [{ net: u => /^wx/.test(u) }, 'none', 'full', /^Ο χάρτης δεν αποθηκεύτηκε, η πρόγνωση αποθηκεύτηκε/],
    [{ net: u => !/tile\/1[45]\//.test(u) }, 'partial', 'full', /^Ο χάρτης αποθηκεύτηκε μισός, η πρόγνωση αποθηκεύτηκε/], [{ lsFail: 'alkyon-v4-planfc' }, 'full', 'none', /χώρος/], [{ fc: () => fcOf({}, [23]) }, 'full', 'partial', /η πρόγνωση έχει κενά/], [{ fc: () => fcOf({ wave: null }) }, 'full', 'partial', /κενά/]];
  for (const [o, map, fcs, re] of cases) { const A = app(o), r = await A.run(); assert.deepEqual([r.map, r.fcs, r.full], [map, fcs, false], JSON.stringify([map, fcs])); assert.match(A.B.prefetch.msg(r), re); assert.doesNotMatch(A.B.prefetch.msg(r), CLAIM); assert.notEqual((await A.B.offline.ready()).lv, 'ok'); }
});
test('πλήρες, και με κύμα 0 m (έγκυρη τιμή) και σε λίμνη χωρίς κύμα: ✓ και στον Έλεγχο συστήματος, επόμενη λήψη μετά από 8 ώρες', async () => {
  for (const o of [{}, { fc: () => fcOf({ wave: 0 }) }, { prof: 'lake', fc: () => fcOf({ wave: null }) }]) { const A = app(o), r = await A.run(); assert.deepEqual([r.map, r.fcs, r.full, r.fc, r.tiles], ['full', 'full', true, true, A.n]); assert.match(A.B.prefetch.msg(r), CLAIM); assert.equal((await A.B.offline.ready()).lv, 'ok');
    A.S.clock = 7 * 60 * MIN; assert.equal(await A.run(), null); A.S.clock = 8.1 * 60 * MIN; assert.ok(await A.run()); }
});
test('αποθήκη που δεν διαβάζεται → «δεν επαληθεύτηκε»· απάντηση πρόγνωσης από αποθήκη δεν παίρνει τωρινή ώρα· παλιά καλή λήψη δεν χάνεται', async () => {
  const A = app({ open: () => false }), r = await A.run(); assert.equal(r.map, 'unknown'); assert.match(A.B.prefetch.msg(r), /Δεν μπορέσαμε να επαληθεύσουμε/);
  const C = app({ cached: true }), q = await C.run(); assert.equal(q.fcs, 'none'); assert.equal(C.L['alkyon-v4-planfc'], undefined);
  const E = app(); await E.run(); const t = E.L['alkyon-v4-planfc'].t; E.S.clock = 9 * 60 * MIN; E.S.fc = () => null; E.S.net = () => false; const z = await E.run(); assert.equal(E.L['alkyon-v4-planfc'].t, t); assert.ok(['full', 'none'].includes(z.fcs)); assert.equal(z.map, 'full');
});
test('νέα προσπάθεια όσο λείπει κάτι: 10′, 30′, 2 ώρες, 8 ώρες· με νέα σύνδεση νωρίτερα, όχι όταν γέμισε η αποθήκη· παλιά κατάσταση χωρίς πεδία ξανατρέχει· δεύτερο πάτημα περιμένει την ίδια λήψη', async () => {
  const A = app({ fc: () => null }); let t = 0; await A.run(); for (const [m, tries] of [[10, 2], [30, 3], [120, 4], [480, 5]]) { A.S.clock = (t + m - 1) * MIN; assert.equal(await A.run(), null, m + '−1′'); t += m + 1; A.S.clock = t * MIN; assert.equal((await A.run()).tries, tries); }
  const N = app({ fc: () => null }); await N.run(); N.S.clock = 2 * MIN; assert.equal(await N.run(), null); assert.ok(await N.run(false, true)); const Q = app({ put: () => false }); await Q.run(); Q.S.clock = 2 * MIN; assert.equal(await Q.run(false, true), null);
  const key = iso(Date.now()) + '|34.700,32.400', O = app({ ls: { 'alkyon-v4-pfst': { key, at: Date.now() - MIN, tiles: 178, fail: 178, fc: false } } }); assert.ok(await O.run());
  const W = app(), a = W.run(true), b = W.run(true); assert.equal((await a).full && (await b).full, true); assert.equal(W.S.pf, 1);
});
test('αυτόματη λήψη: μήνυμα επιτυχίας μόνο όταν όλα αποθηκεύτηκαν, η αποτυχία λέγεται μία φορά', async () => {
  const A = app({ fc: () => null, plans: [Object.assign({ date: iso(Date.now()), name: 'Κάβο' }, P)] }), auto = A.timers.find(t => t[1] === 12000)[0], w = () => new Promise(r => setTimeout(r, 30));
  auto(); await w(); assert.deepEqual(A.S.toasts, ['Ο χάρτης αποθηκεύτηκε για Κάβο, η πρόγνωση δεν αποθηκεύτηκε. Δοκίμασε ξανά με σύνδεση.']); A.S.clock = 11 * MIN; auto(); await w(); assert.equal(A.S.toasts.length, 1); A.S.clock = 60 * MIN; A.S.fc = () => fcOf(); auto(); await w(); assert.match(A.S.toasts[1], /^Χάρτης και πρόγνωση αποθηκεύτηκαν για Κάβο/);
});
test('κανένα σημείο δεν κρίνει πια από o.tiles', () => { for (const f of ['v4/prefetch.js', 'v4/offline.js', 'v4/syscheck.js', 'v4/trip.js']) assert.doesNotMatch(rd(f), /\bo2?&&o2?\.tiles|!o\.tiles/, f); });
