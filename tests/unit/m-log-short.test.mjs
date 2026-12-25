/* m-log-short (25/12/2026): ένα ψάρι, μία έξοδος· έξοδος που χάνει το τελευταίο της ψάρι μένει. Τρέχουν τα πραγματικά store.js, sea-tools.js (biteMs) και common.js. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const D = '2026-12-20', T0 = Date.UTC(2026, 11, 20, 5, 0), M = 60000;   /* 07:00 ώρα Κύπρου */
const bite = (id, hhmm, x) => Object.assign({ id, date: D, time: hhmm, tz: 120, species: 'European squid', prof: 'boat', _u: 1 }, x || {});
const trip = (id, a, b, x) => Object.assign({ id, sid: 'S' + id, date: D, startMs: T0 + a * M, endMs: T0 + b * M, count: 0, prof: 'boat', _u: 1 }, x || {});
function app(trips, bites) {
  const mem = new Map([['alkyon-trips', JSON.stringify(trips)], ['alkyon-bites', JSON.stringify(bites)]]), subs = {}, toasts = [];
  const ls = { get: (k, d) => mem.has(k) ? JSON.parse(mem.get(k)) : d, set: (k, v) => { mem.set(k, JSON.stringify(v)); return true; }, raw: k => mem.get(k) ?? null };
  const AK = { T: el => el, EN: false, ls, h: () => ({ append() {} }), pad: n => String(n).padStart(2, '0'), prof: () => 'boat', pest: b => !!b.pest, views: {}, on: (n, f) => (subs[n] = subs[n] || []).push(f), emit: (n, d) => (subs[n] || []).forEach(f => f(d)), toast: (m, ms, a) => toasts.push({ m, a }) };
  const w = { AK, dataName: n => ({ 'European squid': 'Καλαμάρι' }[n] || n), addEventListener() {}, document: { addEventListener() {}, hidden: true }, navigator: {}, localStorage: { getItem: k => mem.get(k) ?? null, length: 0 }, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, console, fetch: () => Promise.reject(new Error('off')), Promise, Date, URL };
  w.window = w; vm.createContext(w);
  vm.runInContext(SRC('v4/store.js'), w);
  const st = SRC('v4/sea-tools.js'); vm.runInContext('(function(){var B=window.AK;function today(){return "2026-12-25";}' + st.match(/^function biteMs\(b\)\{.*$/m)[0] + ' B.biteMs=biteMs;})()', w);
  vm.runInContext(SRC('v4/common.js'), w);
  return { AK, F: AK.tripFish, S: AK.store, toasts, trip: id => AK.store.get('trips', id), bite: id => AK.store.get('bites', id), undo: () => toasts.filter(t => t.a).pop().a.fn() };
}
const n = (a, id) => a.F.count(a.trip(id)), ids = (a, id) => [...a.F.of(a.trip(id)).map(b => b.id)].sort().join();

test('το βίντεο: δύο έξοδοι στο ίδιο λεπτό, κάθε ψάρι στη δική του· δύο διαγραφές, και οι δύο έξοδοι μένουν· αναίρεση', () => {
  const a = app([trip('1', 8, 8.3, { count: 1 }), trip('2', 8.4, 8.8, { count: 1 })], [bite('a', '07:08', { trip: 'S1' }), bite('b', '07:08', { trip: 'S2' })]);
  assert.equal(ids(a, '1'), 'a'); assert.equal(ids(a, '2'), 'b'); assert.equal(a.F.total(a.S.raw('trips')), 2);
  a.AK.biteDel(a.bite('a')); a.AK.biteDel(a.bite('b'));
  assert.equal(a.toasts[1].m, 'Διαγράφηκε: Καλαμάρι.\nΗ έξοδος μένει, με 0 ψάρια.');
  assert.equal(a.S.raw('trips').length, 2); assert.equal(n(a, '1') + n(a, '2'), 0);
  assert.ok(a.F.kept(a.trip('1')) && a.F.kept(a.trip('2')));
  a.undo(); assert.equal(n(a, '2'), 1); assert.equal(n(a, '1'), 0);
});
test('b.trip κερδίζει την ώρα, και μετά από διόρθωση ωρών· χωρίς b.trip: όλες σε ±10′ και στο σύνολο μία φορά', () => {
  const a = app([trip('1', 0, 60), trip('2', 65, 120)], [bite('a', '09:00', { trip: 'S1' }), bite('o', '08:02'), bite('far', '11:00')]);
  assert.equal(ids(a, '1'), 'a,o'); assert.equal(ids(a, '2'), 'o'); assert.equal(a.F.total(a.S.raw('trips')), 2);
});
test('ορφανό b.trip δεν κολλά σε άλλη έξοδο· όταν έρθει η έξοδός του το παίρνει πίσω· εξαιρέσεις: ρολόι και fromCatches', () => {
  const a = app([trip('1', 0, 60)], [bite('a', '07:30', { trip: 'SX' }), bite('w', '07:31', { trip: 'wt9', src: 'watch' })]);
  assert.equal(ids(a, '1'), 'w', 'ψάρι ρολογιού μετά την ένωση');
  a.S.save('trips', trip('X', 500, 560)); assert.equal(ids(a, 'X'), 'a');
  const c = app([trip('1', 0, 60, { sid: undefined, fromCatches: true, count: 1 })], [bite('a', '07:30', { trip: 'SX' })]); assert.equal(n(c, '1'), 1);
});
test('έξοδος χωρίς sid (b.trip = id): σωστό πλήθος και recount μετά από διαγραφή', () => {
  const a = app([trip('1', 0, 60, { sid: undefined, count: 2 })], [bite('a', '07:10', { trip: '1' }), bite('b', '07:20', { trip: '1' })]);
  assert.equal(n(a, '1'), 2); a.AK.biteDel(a.bite('a')); assert.equal(n(a, '1'), 1); assert.equal(a.trip('1').count, 1);
});
test('πληκτρολογημένο 12 και 1 ψάρι στην ώρα: 12, και το recount δεν το αγγίζει· έξοδος εργαλείων (manual + gear) κατεβαίνει', () => {
  const a = app([trip('1', 0, 60, { sid: undefined, manual: true, count: 12, kg: 9 }), trip('g', 300, 400, { sid: 'g7', manual: true, gear: [{}], count: 5 })],
    [bite('a', '07:10', { trip: '1' }), bite('g1', '12:10', { trip: 'g7', gear: 'x', cnt: 3 }), bite('g2', '12:10', { trip: 'g7', gear: 'x', cnt: 2 })]);
  assert.equal(n(a, '1'), 12); assert.equal(a.F.total(a.S.raw('trips')), 17);
  a.AK.biteDel(a.bite('a')); assert.equal(a.trip('1').count, 12); assert.equal(a.trip('1').kg, 9); assert.ok(!/μένει/.test(a.toasts[0].m));
  a.AK.biteDel(a.bite('g1')); assert.equal(n(a, 'g'), 2);
});
test('ρολόι με count 2 και καμία εγγραφή ακόμη: 2· παλιό ψάρι χωρίς b.trip: μετά τη διαγραφή 0 (όχι φάντασμα), με αναίρεση όπως πριν', () => {
  const a = app([trip('1', 0, 3, { src: 'watch', count: 2 }), trip('2', 60, 120, { count: 1, kg: 0.8 })], [bite('a', '08:30')]);
  assert.equal(n(a, '1'), 2); assert.equal(n(a, '2'), 1);
  a.AK.biteDel(a.bite('a')); assert.equal(n(a, '2'), 0); assert.equal(a.trip('2').count, 0);
  a.undo(); assert.equal(n(a, '2'), 1); assert.equal(a.trip('2').count, 1); assert.equal(a.trip('2').kg, 0.8);
});
test('χαμένα και λαγοκέφαλοι δεν μετρούν· η διαγραφή τους δεν γράφει «με 0 ψάρια»', () => {
  const a = app([trip('1', 0, 60)], [bite('m', '07:10', { trip: 'S1', miss: true }), bite('p', '07:11', { trip: 'S1', pest: true }), bite('a', '07:12', { trip: 'S1', cnt: 3 })]);
  assert.equal(n(a, '1'), 3); assert.equal(ids(a, '1'), 'a,m,p'); a.AK.biteDel(a.bite('m')); assert.equal(a.toasts[0].m, 'Το χαμένο τσίμπημα διαγράφηκε.'); assert.ok(!a.F.kept(a.trip('1')));
});
test('διπλό sid κινητού και ρολογιού: ψάρι και recount πάνε στην έξοδο του κινητού', () => {
  const a = app([trip('w', 0, 60, { sid: 'S1', src: 'watch', count: 1 }), trip('1', 0, 60, { count: 1 })], [bite('a', '07:10', { trip: 'S1' })]);
  assert.equal(ids(a, '1'), 'a'); a.AK.biteDel(a.bite('a')); assert.equal(a.trip('1').count, 0);
});
test('όλες οι διαγραφές ψαριού περνούν από το B.biteDel· επιβεβαίωση στη «Διαγραφή όλων»· κανένα «Μικρές έξοδοι» στην οθόνη', () => {
  const L = SRC('v4/log-view.js'), F = SRC('v4/bite-form.js'), P = SRC('v4/map-view.js');
  assert.equal((L.match(/B\.biteDel\(b\)/g) || []).length, 2); assert.equal((P.match(/B\.biteDel\(b\)/g) || []).length, 1); assert.equal((F.match(/B\.biteDel\([be],function\(m\)/g) || []).length, 2);
  for (const s of [L, P]) assert.ok(!/delUndo\('bites'/.test(s));
  assert.match(L, /Σύντομες έξοδοι \(/); assert.ok(!/Μικρές έξοδοι/.test(L)); assert.match(L, /class:'btn full shortyes'/);
});
test('διαγραφή του τελευταίου ψαριού → επανεκκίνηση: 0 ψάρια, όχι ο παλιός αριθμός· ορφανό ρολογιού κοντά σε δύο εξόδους πάει μόνο στην πλησιέστερη', () => {
  const a = app([trip('1', 0, 3, { count: 1 })], [bite('a', '07:01', { trip: 'S1' })]); a.AK.biteDel(a.bite('a'));
  const r = app(a.S.raw('trips'), a.S.raw('bites')); assert.equal(n(r, '1'), 0); assert.ok(!r.F.kept(r.trip('1'))); assert.equal(r.F.of(r.trip('1')).length, 0);
  const c = app([trip('1', 0, 60), trip('2', 65, 120)], [bite('w', '08:02', { trip: 'wt9', src: 'watch' })]); assert.equal(ids(c, '1'), 'w'); assert.equal(ids(c, '2'), '');
});
test('κιλά και πλήθος μαζί: έξοδος με 2 παλιά ψάρια χωρίς b.trip· χωρίς sid με ένα δεμένο και δύο παλιά· δύο διαγραφές και αναιρέσεις με άλλη σειρά', () => {
  const a = app([trip('1', 0, 60, { count: 2, kg: 3 })], [bite('a', '07:10', { kg: 1 }), bite('b', '07:20', { kg: 2 })]);
  a.AK.biteDel(a.bite('b')); assert.equal(n(a, '1'), 1); assert.equal(a.trip('1').kg, 1); const u1 = a.toasts[0].a.fn;
  a.AK.biteDel(a.bite('a')); assert.equal(a.trip('1').count, 0); u1(); assert.equal(n(a, '1'), 1); assert.equal(a.trip('1').kg, 2); a.toasts[1].a.fn(); assert.equal(a.trip('1').count, 2); assert.equal(a.trip('1').kg, 3);
  const c = app([trip('1', 0, 60, { sid: undefined, count: 3, kg: 6 })], [bite('a', '07:10', { kg: 2 }), bite('b', '07:20', { kg: 2 }), bite('c', '07:30', { kg: 2, trip: '1' })]);
  c.AK.biteDel(c.bite('c')); assert.equal(c.trip('1').count, 2); assert.equal(c.trip('1').kg, 4); c.undo(); assert.equal(c.trip('1').count, 3); assert.equal(c.trip('1').kg, 6);
});
test('ψάρι ρολογιού της εξόδου που τρέχει δεν κολλά στην προηγούμενη· ίδιο sid σε κινητό και ρολόι με count: μία φορά· ρολόι με count 2 και μόνο ένα χαμένο: 2', () => {
  const a = app([trip('1', 0, 60, { count: 1 })], [bite('w', '08:05', { trip: 'L1', src: 'watch' })]); a.AK.ls.set('alkyon-safe', { active: true, id: 'L1' });
  assert.equal(ids(a, '1'), '');
  const c = app([trip('1', 0, 60, { count: 2 }), trip('w', 0, 60, { sid: 'S1', src: 'watch', count: 2 }), trip('k', 200, 260, { src: 'watch', count: 2 })], [bite('m', '10:30', { trip: 'Sk', miss: true })]);
  assert.equal(c.F.total(c.S.raw('trips')), 4); assert.equal(n(c, 'k'), 2);
});
test('μεταφορά παλιού ψαριού χωρίς b.trip σε άλλη έξοδο: η παλιά ξαναμετρά (bite-form.js)', () => {
  const a = app([trip('1', 0, 60, { count: 1, kg: 2 }), trip('2', 200, 260)], [bite('a', '07:10', { kg: 2 })]), e = a.bite('a'), was = a.F.trips(e);
  a.S.save('bites', { ...e, trip: 'S2' }); a.S.recountTrip('S2'); was.forEach(t => { if (!a.F.has(t, { id: 'a' })) a.S.recountTrip(a.F.key(t)); });
  assert.equal(a.trip('1').count, 0); assert.equal(a.trip('2').count, 1); assert.equal(a.F.total(a.S.raw('trips')), 1);
  assert.match(SRC('v4/bite-form.js'), /was\.forEach\(function\(t\)\{ if\(!B\.tripFish\.has\(t,\{id:id\}\)\) recount\(B\.tripFish\.key\(t\)\)/);
});
test('«Φτιάξε έξοδο» (χωρίς sid) με δύο ψάρια χωρίς b.trip: πλήθος και κιλά κατεβαίνουν μαζί', () => {
  const a = app([trip('1', 0, 60, { sid: undefined, fromCatches: true, count: 2, kg: 3 })], [bite('a', '07:10', { kg: 1 }), bite('b', '07:20', { kg: 2 })]);
  a.AK.biteDel(a.bite('b')); assert.deepEqual([a.trip('1').count, a.trip('1').kg], [1, 1]); a.AK.biteDel(a.bite('a')); assert.deepEqual([a.trip('1').count, a.trip('1').kg], [0, 0]);
});
test('800 τυχαίες σειρές διαγραφής / αναίρεσης: πλήθος = εγγραφές, κιλά = εγγραφές, και με όλες τις αναιρέσεις όλα όπως στην αρχή', () => {
  let seed = 7; const R = k => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) % k, hm = m => String(7 + Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  for (let r = 0; r < 800; r++) {
    const T = [], Bs = []; let s = 0;
    for (let i = 0; i < 1 + R(3); i++) { const len = 2 + R(60); T.push(trip('t' + i, s, s + len, R(3) ? {} : { sid: undefined })); s += len + R(40); }
    for (let i = 0; i < 1 + R(5); i++) { const k = R(4), t = T[R(T.length)]; Bs.push(bite('b' + i, hm(R(s)), Object.assign({ kg: 1 + R(4), cnt: 1 + R(2) }, k === 0 ? {} : k === 1 ? { trip: 'gone' } : k === 2 ? { trip: 'wt1', src: 'watch' } : { trip: t.sid || t.id }))); }
    const a0 = app(T, Bs); T.forEach(t => { const f = a0.F.fish(t); t.count = f.reduce((x, b) => x + b.cnt, 0); t.kg = f.reduce((x, b) => x + b.kg, 0); });
    const a = app(T, Bs), und = [], ok = w => T.forEach(t => { const x = a.trip(t.id), f = a.F.fish(x), c = f.reduce((y, b) => y + b.cnt, 0), kg = f.reduce((y, b) => y + b.kg, 0); assert.deepEqual([a.F.count(x), x.count, x.kg], [c, c, kg], 'γύρος ' + r + ' ' + w + ' ' + t.id + ' ' + JSON.stringify({ T, Bs })); });
    for (let i = 0; i < 6; i++) { const L = a.S.raw('bites'); if (L.length && R(3)) { a.AK.biteDel(L[R(L.length)]); und.push(a.toasts[a.toasts.length - 1].a.fn); ok('διαγραφή'); } else if (und.length) { und.splice(R(und.length), 1)[0](); ok('αναίρεση'); } }
    while (und.length) und.splice(R(und.length), 1)[0](); ok('όλες'); assert.equal(a.S.raw('bites').length, Bs.length);
  }
});
