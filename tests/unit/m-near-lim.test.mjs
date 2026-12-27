// m-near-lim (Dinos 26/12/2026 14:50, τρίτο της Ε8.42): «! Κοντά στο όριό σου» πάνω από το 80 % κάποιου ορίου. Μόνο εμφάνιση.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), W = rd('v4/waveat.js'), src = W.slice(W.indexOf('B.limNear='), W.indexOf('B.windNoteSheet='));
const mk = (en, off, U) => { const B = { T: (a, b) => en ? b : a, flag: k => k !== off, num: (v, d) => en ? v.toFixed(d) : v.toFixed(d).replace('.', ',') }; new Function('B', 'window', src)(B, { AlkyonUnits: U }); return B; };
const L = () => ({ wind: 14, gust: 24, wave: 0.9 }), q = (o = {}) => Object.assign({ wind: 5, gust: 8, wave: 0.3 }, o), B = mk();
test('όριο 80 %: ακριβώς 80 % όχι, λίγο πάνω ναι· ίδιος κανόνας με τον Χάρτη (level)', () => {
  assert.equal(B.limNear([q({ wind: 11.2 })], L), null); assert.equal(B.limNear([q({ wind: 11.3 })], L).k, 'wind'); assert.equal(B.limNear([q({ wind: 14 })], L).v, 14);
  const X = rd('v4/wxtop.js'), i = X.indexOf('function level('), lev = new Function(X.slice(i, X.indexOf('B.wxTopLevel', i)) + 'return level;')();
  for (let w = 0; w <= 14; w += 0.35) for (const g of [5, 19.2, 19.3, 24]) for (const h of [0.2, 0.72, 0.73, 0.9]) assert.equal(!!B.limNear([q({ wind: w, gust: g, wave: h })], L), lev(L(), w, g, h, 8, 1) === 1, [w, g, h].join());
});
test('λέει το πιο κοντινό στο όριο, από όλες τις ώρες', () => { const n = B.limNear([q({ wind: 11.5 }), q({ gust: 23 }), q({ wave: 0.75 })], L); assert.equal(n.k, 'gust'); assert.equal(n.v, 23); });
test('λίμνη: χωρίς κύμα· το κύμα της οθόνης (ακτή) μετρά· ό,τι λείπει δεν μετρά', () => {
  assert.equal(B.limNear([q({ wave: 0.85 })], L, true), null); assert.equal(B.limNear([q({ wave: 0.2 })], L, false, () => 0.85).k, 'wave'); assert.equal(B.limNear([q({ wind: null, gust: undefined, wave: NaN })], L), null); assert.equal(B.limNear([], L), null); assert.equal(B.limNear([q({ wind: 13 })], () => null), null);
});
test('σκάφος: μετρά και το κύμα στα ανοιχτά, και το λέει· από την ακτή όχι', () => {
  const nw = p => x => B.nearWv(x.wave, x.waveOff, p), h = [q({ wave: 0.4, waveOff: 0.85 })], n = B.limNear(h, L, false, nw(true));
  assert.deepEqual([n.k, n.v, n.off], ['wave', 0.85, true]); assert.match(B.limNearTxt(n), /κύμα ανοιχτά 0,9|κύμα ανοιχτά 0,8/); assert.equal(B.limNear(h, L, false, nw(false)), null);
  assert.equal(B.limNear([q({ wave: 0.85, waveOff: null })], L, false, nw(true)).off, undefined); assert.equal(B.limNear([q({ wave: null, waveOff: 0.85 })], L, false, nw(true)).v, 0.85);
  for (const f of ['forecast-view', 'trip', 'plan', 'map-view']) assert.match(rd('v4/' + f + '.js'), /B\.nearWv\(/, f);
});
test('όρια ανά ώρα (νύχτα αυστηρότερα)', () => { assert.equal(B.limNear([q({ wind: 9 })], L), null); assert.equal(B.limNear([q({ wind: 9 })], () => ({ wind: 10, gust: 19, wave: 0.7 })).k, 'wind'); });
test('κείμενα ΕΛ / EN, μονάδες χρήστη, ποτέ «4 από 4» ή «ασφαλές»', () => {
  assert.equal(B.limNearTxt({ k: 'wind', v: 12, lim: 14 }), 'Κοντά στο όριό σου (άνεμος 12, όριο 14 kn)'); assert.equal(B.limNearTxt({ k: 'wave', v: 0.8, lim: 0.9 }), 'Κοντά στο όριό σου (κύμα 0,8, όριο 0,9 m)');
  assert.equal(B.limNearTxt({ k: 'wind', v: 13.8, lim: 14 }), 'Κοντά στο όριό σου (άνεμος 14 kn, σχεδόν στο όριο)');
  const e = mk(true, null, { windP: () => ['4', 'Bft'], wave: v => v.toFixed(1) + ' m' }); assert.equal(e.limNearTxt({ k: 'gust', v: 12, lim: 14 }), 'Close to your limit (gusts 4 Bft, almost at the limit)'); assert.equal(e.limNearTxt({ k: 'wave', v: 0.8, lim: 0.9 }), 'Close to your limit (waves 0.8, limit 0.9 m)');
  for (const k of ['wind', 'gust']) assert.equal(B.limNearAct({ k }), 'Ίσως φυσήξει δυνατότερα ›'); assert.equal(B.limNearAct({ k: 'wave' }), false); assert.match(W, /windNote=function\(pre,post,act\)\{ if\(act===false/); /* κοντά στο όριο κύματος: καμία συμβουλή για άνεμο */
});
test('διακόπτης nearlim → όπως πριν', () => { assert.equal(mk(false, 'nearlim').limNear([q({ wind: 13 })], L), null); assert.match(rd('v4/flags.js'), /nearlim:/); });
test('όλα τα σημεία ρωτούν την ίδια συνάρτηση· forecast.js (safe, Δείκτης, ειδοποιήσεις) δεν άλλαξε', () => { for (const f of ['forecast-view', 'trip', 'plan', 'map-view', 'species-spots']) assert.match(rd('v4/' + f + '.js'), /B\.limNear\(/, f); assert.doesNotMatch(rd('forecast.js'), /limNear/); });
