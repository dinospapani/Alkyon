// m-exit-near (27/12/2026): η κάρτα «Φύγε / Γύρνα» δεν γράφει σκέτο «Εντός ορίων σου» όταν κάποια ώρα είναι πάνω από το 80 % του ορίου. Καμία ώρα ή όριο δεν αλλάζει.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), F = rd('v4/forecast-view.js'), W = rd('v4/waveat.js');
const cut = n => { const i = F.indexOf('function ' + n + '('); return F.slice(i, F.indexOf('; }\n', i) + 3); };
const LIM = { wind: 14, gust: 24, wave: 0.9 };
function go(set, { W: win = { s: 8, e: 11 }, isT = false, nh = 0, flag = true, miss = null } = {}) {
  const day = date => ({ date, hours: Array.from({ length: 24 }, (_, hr) => ({ hr, wind: 5, gust: 8, wave: 0.3, safe: true })) }), D = day('2026-12-27'), N = day('2026-12-28'); set(D, N);
  const h = (t, a, ...k) => ({ text: a && a.text || '', k: k.filter(Boolean) }), all = n => (n.text || '') + '|' + (n.k || []).map(all).join('');
  const B = { T: a => a, h, num: (v, d) => v.toFixed(d).replace('.', ','), hm: String, flag: () => flag, dayName: d => d === N.date ? 'Δευ' : 'Κυρ', limMissWhat: () => 'λείπει το κύμα', fcMiss: () => miss };
  new Function('B', 'window', W.slice(W.indexOf('B.limNear='), W.indexOf('B.windNoteSheet=')))(B, {});
  B.fcNear = hs => B.limNear(hs.filter(q => q.safe !== false), () => LIM, false);
  const c = { B, T: a => a, h, hh: n => String(n).padStart(2, '0') + ':00', overWhy: () => 'άνεμος', today: () => D.date, nowHr: () => nh, packBy: () => null, exitWx: () => null, Math }; vm.createContext(c);
  vm.runInContext(cut('exitPlan') + '\n' + cut('exitCard') + '\nthis.P=exitPlan; this.C=exitCard;', c);
  const fc = { days: [D, N] }; return { x: c.P(D, win, fc, isT, nh), t: all(c.C(D, win, fc, isT)), N, D };
}
test('ήρεμα: το κείμενο μένει όπως ήταν', () => { const r = go(() => {}); assert.equal(r.x.near, null); assert.match(r.t, /Εντός ορίων σου και τις επόμενες 24 ώρες μετά το παράθυρο\./); });
test('κοντά στο όριο μετά το παράθυρο: το λέει με ώρα, χωρίς «Εντός ορίων σου»', () => {
  const r = go(D => { D.hours[18].wind = 13; }); assert.match(r.t, /Για τις 24 ώρες μετά το παράθυρο: κοντά στο όριό σου \(άνεμος 13, όριο 14 kn\) γύρω στις 18:00\. Κράτα περιθώριο\./); assert.doesNotMatch(r.t, /Εντός ορίων σου/);
});
test('την επόμενη μέρα: γράφει και τη μέρα', () => { const r = go((D, N) => { N.hours[6].gust = 23; }); assert.match(r.t, /ριπές 23, όριο 24 kn\) γύρω στις Δευ 06:00/); });
test('εκτός ορίων αργότερα και κοντά ως τότε: και τα δύο, το «εκτός» πρώτο· η ώρα του δεν αλλάζει', () => {
  const r = go(D => { D.hours[14].wind = 13; D.hours[17].safe = false; D.hours[17].wind = 20; }); assert.equal(r.x.late.hr, 17); assert.ok(r.t.indexOf('εκτός ορίων σου') < r.t.indexOf('Ως τότε: κοντά στο όριό σου')); assert.doesNotMatch(r.t, /η θάλασσα είναι μέσα στα όριά σου/); assert.match(r.t, /14:00\. Κράτα/);
});
test('«Ως τότε» μετρά και το παράθυρο, όχι όμως ώρες που πέρασαν', () => {
  const s = D => { D.hours[9].wind = 13; D.hours[12].safe = false; }; assert.equal(go(s).x.near.hr, 9); assert.equal(go(s, { isT: true, nh: 10 }).x.near, null); assert.match(go(s, { isT: true, nh: 10 }).t, /Ως τότε η θάλασσα είναι μέσα στα όριά σου/);
});
test('λείπουν στοιχεία: «δεν ξέρουμε» πρώτα· κλειστός διακόπτης nearlim: όπως πριν', () => {
  const r = go(D => { D.hours[18].wind = 13; }, { miss: { wave: true } }); assert.equal(r.x.near, null); assert.match(r.t, /δεν ξέρουμε αν είναι μέσα στα όριά σου/); assert.match(go(D => { D.hours[18].wind = 13; }, { flag: false }).t, /Εντός ορίων σου και τις επόμενες/);
});
