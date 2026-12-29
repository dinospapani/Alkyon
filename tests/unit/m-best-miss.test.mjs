// m-best-miss + m-mob-quiet (29/12/2026, ασφάλεια): ώρα χωρίς κύμα ή ριπές δεν προτείνεται· καμία ερώτηση πάνω σε MOB.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), J = x => JSON.parse(JSON.stringify(x));
const lim = B => { const W = rd('v4/waveat.js'); new Function('B', W.slice(W.indexOf('B.limMiss='), W.indexOf('\nB.waveDay=')))(B); return B; };
const D = '2027-01-10', h = (hr, score, o) => Object.assign({ t: D + 'T' + String(hr).padStart(2, '0') + ':00', hr, score, safe: true, wind: 8, wave: 0.4, gust: 10 }, o);
function env(o = {}) { const st = Object.assign({}, o.ls), B = lim({ T: a => a, EN: false, pad: n => String(n).padStart(2, '0'), prof: () => o.prof || 'boat', h: () => ({}), pest: () => false, toast: () => {}, ls: { get: (k, d) => k in st ? st[k] : d, set: (k, v) => { st[k] = v; } }, store: { raw: k => o[k] || [] } });
  const w = { AK: B, PF: o.PF, SPKB: [] }, c = vm.createContext(Object.assign({ window: w, document: { hidden: true, addEventListener: () => {}, querySelector: s => (o.dom && s.includes(o.dom)) ? {} : null }, location: { search: '' }, setTimeout: (f, ms) => { (o.timers = o.timers || []).push(ms); }, setInterval: () => 0, clearInterval: () => {}, navigator: {}, Date, Math, JSON, Promise, Object, Array, String, Number, isFinite, parseInt }, {}));
  c.self = w; for (const f of ['score-config.js', 'score-core.js']) vm.runInContext(rd(f), c); return { B, st, c, o, run: f => vm.runInContext(rd(f), c) }; }
const day = hours => ({ date: D, rise: 414, set: 1020, safe: true, win: { s: 9, e: 11 }, best: 80, hours, avgWind: 8, avgWave: 0.4 });

test('«Καλύτερη ώρα»: η ώρα χωρίς κύμα ή ριπές βγαίνει· λίμνη: το κύμα δεν λείπει· όλες άγνωστες → λέει τι λείπει και δεν κρατιέται', async () => {
  const e = env(); e.run('v4/spotbest.js'); const S = e.B.spotBest;
  assert.equal(S._bestWin([h(8, 60), h(9, 90, { wave: null })], 6, 12).s, 8); assert.equal(S._bestWin([h(8, 60), h(9, 90, { gust: null })], 6, 12).best, 60); assert.equal(S._bestWin([h(9, 90, { wave: null })], 6, 12), null);
  const r = S._bestWin([h(8, 80), h(9, 80, { wave: null }), h(10, 80)], 6, 12); assert.equal(r.s, r.e, 'το κενό δεν ενώνεται');
  const l = env({ prof: 'lake' }); l.run('v4/spotbest.js'); assert.equal(l.B.spotBest._bestWin([h(9, 90, { wave: null })], 6, 12).s, 9); assert.equal(l.B.spotBest._bestWin([h(9, 90, { wave: null, gust: null })], 6, 12), null);
  let n = 0; const p = env({ PF: { getForecast: () => { n++; return Promise.resolve({ tz: 120, days: [day([h(9, 90, { wave: null })])] }); } } }); p.run('v4/spotbest.js');
  const a = { p: { la: 34.7, lo: 32.4 }, d: { date: D } }, v = await p.B.spotBest.forSpot(a, { h0: 6, h1: 18 }); assert.match(p.B.spotBest.text(v), /Δεν ξέρουμε αν είναι μέσα στα όριά σου: λείπει το κύμα/); await p.B.spotBest.forSpot(a, { h0: 6, h1: 18 }); assert.equal(n, 2);
});
test('«Ευκαιρίες»: πλήρης μέρα μένει ίδια· άγνωστη ώρα → νέο παράθυρο από γνωστές· καμία γνωστή → null', () => {
  const e = env(); e.run('v4/opps.js'); const K = e.B.opps._dayKnown, ok = day([h(9, 78), h(10, 80), h(11, 77)]); assert.equal(K(ok, D + 'T06:00'), ok);
  const r = J(K(day([h(9, 70, { wave: 0.8 }), h(10, 95, { wave: null }), h(11, 60)]), D + 'T06:00')); assert.deepEqual([r.win.s, r.win.e, r.best, r.avgWave], [9, 9, 70, 0.8]);
  assert.equal(K(day([h(9, 70), h(10, 95, { gust: null }), h(11, 60)]), D + 'T10:20').win.s, 11, 'όχι ώρα που πέρασε'); assert.equal(K(day([h(9, 70, { safe: false }), h(10, 95, { wave: null })]), D + 'T06:00'), null); assert.equal(K(day([h(3, 70), h(10, 95, { wave: null })]), D + 'T06:00'), null, 'όχι νύχτα');
  assert.equal(e.B.opps._winIn(day([h(9, 70), h(10, 95, { wave: null })]), { h0: 9, h1: 10 }).best, 70); assert.equal(e.B.opps._winIn(day([h(10, 95, { gust: null })]), { h0: 9, h1: 10 }), null);
});
test('«Ευκαιρίες»: χωρίς κύμα καμία ευκαιρία ούτε μήνυμα· παλιά αποθηκευμένα δεν χρησιμοποιούνται', async () => {
  const KEY = 'alkyon-v4-opps', old = { t: Date.now(), sp: '', items: [{ name: 'παλιό' }] }, places = [{ name: 'A', lat: 34.7, lon: 32.4 }], sent = [];
  const mk = o => { const e = env({ ls: { [KEY]: old, 'alkyon-places': places }, PF: { getForecast: () => Promise.resolve({ nowLocal: D + 'T06:00', days: [day([h(9, 78, o), h(10, 80, o), h(11, 77, o)])] }) } }); e.B.inboxAdd = t => sent.push(t); e.run('v4/opps.js'); return e; };
  const a = mk({ wave: null }); assert.equal((await a.B.opps.compute(false)).length, 0); assert.equal(sent.length, 0); assert.equal(a.st[KEY].miss.wave, true);
  const g = mk({}); g.o.PF.getForecast = () => Promise.resolve({ nowLocal: D + 'T06:00', days: [day([h(9, 78, { wave: null }), h(10, 80, { wave: null }), h(11, 77, { wave: null })]), day([h(9, 78, { gust: null }), h(10, 80, { gust: null }), h(11, 77, { gust: null })])] }); await g.B.opps.compute(true); assert.deepEqual(J(g.st[KEY].miss), { wave: true, gust: true });
  const b = mk({}); assert.equal((await b.B.opps.compute(false))[0].score, 80); assert.equal(b.st[KEY].miss, null); assert.equal(b.st[KEY].v, '2');
});
test('MOB: η ερώτηση περιμένει (αναζήτηση, πλοήγηση, μπάρα, πρόσφατο MOB) χωρίς να μετρά ως «ρωτήθηκε»· χωρίς MOB ανοίγει', () => {
  const go = (set, o = {}) => { let n = 0; const e = env(Object.assign({ bites: [{ id: 'a' }] }, o)); e.c.document.hidden = false; Object.assign(e.B, { cloud: { session: () => ({ uid: 'u' }) }, sheet: () => { n++; return { close() {} }; }, mobSearch: () => null, mobs: () => [] }, set); e.run('v4/contrib.js'); e.o.timers = []; e.B.contrib.ask(); return { n, asked: e.st['alkyon-contrib-asked'], t: e.o.timers }; };
  for (const r of [go({ mobSearch: () => ({ ids: [1] }) }), go({}, { ls: { 'alkyon-direct': { mob: 5 } } }), go({}, { dom: '.mobok' }), go({}, { ls: { 'alkyon-mobat': [Date.now() - 2 * 3600e3] } }), go({ mobs: () => [{ t: Date.now() - 60000 }] }), go({ mobs: () => [{ t: Date.now() - 5 * 3600e3 }] })]) { assert.equal(r.n, 0); assert.equal(r.asked, undefined); assert.deepEqual(r.t, [60000]); }
  assert.equal(go({}).n, 1); assert.equal(go({ mobs: () => [{ t: Date.now() - 25 * 3600e3 }] }, { ls: { 'alkyon-direct': { name: 'λιμάνι' } } }).n, 1);
  const t = rd('v4/trip.js'), st = {}, i = t.indexOf('function mobAt('), at = new Function('ls', t.slice(i, t.indexOf('\n', i)) + ' return mobAt;')({ get: (k, d) => k in st ? st[k] : d, set: (k, v) => { st[k] = v; } });
  at(1, true); at(2, true); at(2, false); assert.deepEqual(st['alkyon-mobat'], [1], 'η ακύρωση του δεύτερου κρατά το πρώτο'); at(2, true); assert.deepEqual(st['alkyon-mobat'], [1, 2]);
  assert.match(t, /function mobEnd\(\)\{[^\n]*s\.ids\.forEach\(function\(t\)\{ mobAt\(t,false\)/, 'το τέλος αναζήτησης σβήνει μόνο τα δικά της');
  assert.match(t, /mobAt\(t0,true\);[^\n]*sea=mobBegin\(t0\)/); assert.match(t, /B\.mobDel=function\(t\)\{ try\{ mobAt\(t,false\)/); assert.match(t, /mobAt\(t,true\); \}catch\(e\)\{\} B\.emit\('mob',rec/);
  assert.equal((rd('v4/contrib.js').match(/\|\|mobLive\(\)/g) || []).length, 3, 'ask, askNothing, σύνδεσμος πρόσκλησης');
});
