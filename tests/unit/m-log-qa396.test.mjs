/* m-log-qa396 (Dinos 30/12/2026 08:41): κιλά εξόδου από τις εγγραφές, ίδια σε λίστα / λεπτομέρεια / σύνοψη. Τρέχουν τα πραγματικά store.js, sea-tools.js (biteMs), common.js, tripsum.js. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const D = '2026-12-20', T0 = Date.UTC(2026, 11, 20, 5, 0), M = 60000;   /* 07:00 ώρα Κύπρου */
const bite = (id, hhmm, x) => Object.assign({ id, date: D, time: hhmm, tz: 120, species: 'Καλαμάρι', prof: 'boat', _u: 1 }, x || {});
const trip = (id, a, b, x) => Object.assign({ id, sid: 'S' + id, date: D, startMs: T0 + a * M, endMs: T0 + b * M, count: 0, kg: 0, prof: 'boat', _u: 1 }, x || {});
function app(trips, bites, EN) {
  const mem = new Map([['alkyon-trips', JSON.stringify(trips)], ['alkyon-bites', JSON.stringify(bites)]]), subs = {};
  const ls = { get: (k, d) => mem.has(k) ? JSON.parse(mem.get(k)) : d, set: (k, v) => { mem.set(k, JSON.stringify(v)); return true; }, raw: k => mem.get(k) ?? null };
  const AK = { T: (el, en) => EN ? en : el, EN: !!EN, ls, h: () => ({ append() {} }), pad: n => String(n).padStart(2, '0'), num: (v, d) => { const r = (+v).toFixed(d || 0); return EN ? r : r.replace('.', ','); }, prof: () => 'boat', pest: b => !!b.pest, views: {}, on: (n, f) => (subs[n] = subs[n] || []).push(f), emit: (n, d) => (subs[n] || []).forEach(f => f(d)), toast() {} };
  const w = { AK, addEventListener() {}, document: { addEventListener() {}, hidden: true }, navigator: {}, localStorage: { getItem: k => mem.get(k) ?? null, length: 0 }, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, console, fetch: () => Promise.reject(new Error('off')), Promise, Date, URL };
  w.window = w; vm.createContext(w);
  vm.runInContext(SRC('v4/store.js'), w);
  const st = SRC('v4/sea-tools.js'); vm.runInContext('(function(){var B=window.AK;function today(){return "2026-12-25";}' + st.match(/^function biteMs\(b\)\{.*$/m)[0] + ' B.biteMs=biteMs;})()', w);
  vm.runInContext(SRC('v4/common.js'), w); vm.runInContext(SRC('v4/tripsum.js'), w);
  const F = AK.tripFish, S = AK.store, t = id => S.get('trips', id);
  return { AK, F, S, mem, t, kg: id => ({ ...F.kg(t(id)) }), tx: id => F.kgTx(F.kg(t(id))), sum: id => AK.tripSum._facts(t(id), F.of(t(id))).worked, put: (id, x) => { S.save('bites', Object.assign({}, S.get('bites', id), x)); AK.emit('store', 'alkyon-bites'); } };
}

test('Dot: 20 καλαμάρια / 20 kg με t.kg=0 → 20,0 kg παντού, και η έξοδος δεν ξαναγράφεται', () => {
  for (const EN of [false, true]) {
    const a = app([trip('1', 0, 120, { count: 20 })], [bite('a', '07:30', { trip: 'S1', cnt: 20, kg: 20 })], EN), was = a.mem.get('alkyon-trips');
    assert.equal(a.tx('1'), EN ? '20.0 kg' : '20,0 kg'); assert.equal(a.sum('1').kg, 20); assert.equal(a.F.count(a.t('1')), 20);
    assert.equal(a.mem.get('alkyon-trips'), was);
  }
});
test('αλλαγή, αφαίρεση και διαγραφή βάρους φαίνονται αμέσως· άγνωστο ≠ 0', () => {
  const a = app([trip('1', 0, 120, { count: 20, kg: 20 })], [bite('a', '07:30', { trip: 'S1', cnt: 20, kg: 20 })]);
  a.put('a', { kg: 12.5 }); assert.equal(a.tx('1'), '12,5 kg');
  a.put('a', { kg: null }); assert.deepEqual(a.kg('1'), { kg: null, nokg: 20, rel: 0, unk: false }); assert.equal(a.tx('1'), '', 'όχι τα παλιά 20, όχι 0');
  a.S.remove('bites', 'a'); a.S.recountTrip('S1'); /* όπως κάθε διαγραφή από οθόνη */ a.AK.emit('store'); assert.equal(a.kg('1').kg, null);
});
test('μερικά γνωστά: «+ N χωρίς βάρος», ίδιο στη σύνοψη· μικρό βάρος δεν γίνεται 0,0', () => {
  const a = app([trip('1', 0, 120)], [bite('a', '07:30', { trip: 'S1', kg: 2 }), bite('b', '07:40', { trip: 'S1', cnt: 3 })]);
  assert.equal(a.tx('1'), '2,0 kg + 3 χωρίς βάρος'); assert.equal(a.F.kgTx(a.F.kg(a.t('1')), true), '≥ 2,0 kg', 'στη λίστα'); assert.equal(a.sum('1').nokg, 3);
  assert.equal(app([trip('1', 0, 120)], [bite('a', '07:30', { trip: 'S1', kg: 0.04 })]).tx('1'), '0,04 kg');
});
test('κράτησες / άφησες / χαμένο / λαγοκέφαλος', () => {
  const a = app([trip('1', 0, 120)], [bite('k', '07:10', { trip: 'S1', kg: 3 }), bite('r', '07:20', { trip: 'S1', kg: 1.5, rel: true }), bite('m', '07:30', { trip: 'S1', miss: true, kg: 9 }), bite('p', '07:40', { trip: 'S1', pest: 1, kg: 4 })]);
  assert.deepEqual(a.kg('1'), { kg: 3, nokg: 0, rel: 1.5, unk: false }); assert.equal(a.F.count(a.t('1')), 2);
  const b = app([trip('1', 0, 120)], [bite('r', '07:20', { trip: 'S1', kg: 1.5, rel: true })]); assert.deepEqual(b.kg('1'), { kg: null, nokg: 0, rel: 1.5, unk: false });
});
test('πληκτρολογημένη έξοδος: μόνο σύνολο χωρίς εγγραφές μένει· με δεμένα ψάρια το μεγαλύτερο, ποτέ άθροισμα', () => {
  const man = { manual: true, sid: undefined, count: 20, kg: 20 };
  assert.equal(app([trip('1', 0, 120, man)], []).tx('1'), '20,0 kg');
  assert.equal(app([trip('1', 0, 120, man)], [bite('a', '07:30', { trip: '1', cnt: 5, kg: 6 })]).tx('1'), '20,0 kg');
  assert.equal(app([trip('1', 0, 120, man)], [bite('a', '07:30', { trip: '1', cnt: 25, kg: 26 })]).tx('1'), '26,0 kg');
  assert.deepEqual(app([trip('1', 0, 120, { ...man, kg: 0 })], []).kg('1'), { kg: null, nokg: 20, rel: 0, unk: false });
  assert.equal(app([trip('1', 0, 120, { ...man, kg: 0 })], [bite('a', '07:30', { trip: '1', cnt: 5, kg: 6 })]).tx('1'), '6,0 kg + 15 χωρίς βάρος');
});
test('ρολόι: πριν έρθουν τα ψάρια το αποθηκευμένο, μετά μόνο οι εγγραφές· άλλη ώρα ή διπλή έξοδος μετρά μία φορά', () => {
  const W = trip('1', 0, 120, { src: 'watch', count: 4, kg: 8 }), late = bite('a', '15:00', { trip: 'S1', src: 'watch', cnt: 4, kg: 8 });
  assert.equal(app([W], []).tx('1'), '8,0 kg'); assert.equal(app([W], [late]).tx('1'), '8,0 kg', 'όχι 16');
  const two = app([trip('1', 0, 120, { kg: 8 }), trip('2', 0, 120, { sid: 'S1', src: 'watch', count: 4, kg: 8 })], [late]);
  assert.equal(two.kg('1').kg, 8); assert.equal(two.kg('2').kg, null); assert.equal(two.F.kgSum(two.S.raw('trips')).kg, 8);
});
test('παλιό ψάρι χωρίς b.trip σε δύο κοντινές εξόδους: στο σύνολο ζυγίζεται μία φορά', () => {
  const a = app([trip('1', 0, 60), trip('2', 65, 120)], [bite('o', '08:02', { kg: 5 }), bite('n', '08:03', {})]);
  assert.equal(a.kg('1').kg, 5); assert.equal(a.kg('2').kg, 5); assert.deepEqual({ ...a.F.kgSum(a.S.raw('trips')) }, { kg: 5, nokg: 1, rel: 0, unk: false });
});
test('«Ψάρεψα, τίποτα» = 0 kg· «έπιασα, δεν τα έγραψα» και σκέτη άδεια = άγνωστο', () => {
  assert.equal(app([trip('1', 0, 120, { manual: true, nothing: true })], []).tx('1'), '0 kg'); assert.equal(app([trip('1', 0, 120, { fish0: 'none' })], []).tx('1'), '0 kg');
  assert.deepEqual(app([trip('1', 0, 120, { fish0: 'unlogged' })], []).kg('1'), { kg: null, nokg: 0, rel: 0, unk: true }); assert.equal(app([trip('1', 0, 120)], []).tx('1'), '');
});
test('κόστος ανά κιλό: από τα ίδια κιλά· με ψάρια χωρίς βάρος «έως»· χωρίς κιλά τίποτα', () => {
  const P = (b, t) => { const a = app([trip('1', 0, 120, t)], b), r = a.F.perKg(50, a.F.kg(a.t('1'))); return r && { ...r }; };
  assert.deepEqual(P([bite('a', '07:30', { trip: 'S1', cnt: 20, kg: 20 })]), { v: 2.5, max: false });
  assert.deepEqual(P([bite('a', '07:30', { trip: 'S1', kg: 20 }), bite('b', '07:31', { trip: 'S1' })]), { v: 2.5, max: true });
  assert.equal(P([bite('a', '07:30', { trip: 'S1' })]), null); assert.equal(P([bite('a', '07:30', { trip: 'S1', kg: 3, rel: true })]), null);
});
test('κανένα σημείο οθόνης δεν διαβάζει πια σκέτο t.kg', () => {
  for (const f of ['v4/log-view.js', 'v4/insights.js']) assert.doesNotMatch(SRC(f), /\+t\.kg\b/, f);
});
