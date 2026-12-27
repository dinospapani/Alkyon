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
  const B = { T: a => a, h, num: (v, d) => v.toFixed(d).replace('.', ','), hm: String, flag: () => flag, dayName: d => d === N.date ? 'Δευ' : 'Κυρ', limMissWhat: () => 'λείπει το κύμα', fcMiss: hs => miss === 'real' ? B.limMiss(hs, false) : miss };
  new Function('B', 'window', W.slice(W.indexOf('B.limMiss='), W.indexOf('B.windNoteSheet=')))(B, {});
  B.limMissWhat = () => 'λείπει το κύμα'; B.fcNear = (hs, f, only) => B.limNear(hs.filter(q => q.safe !== false), () => LIM, false, null, only);
  const c = { B, T: a => a, h, hh: n => String(n).padStart(2, '0') + ':00', overWhy: () => 'άνεμος', today: () => D.date, nowHr: () => nh, packBy: () => null, exitWx: () => null, Math }; vm.createContext(c);
  vm.runInContext(cut('exitPlan') + '\n' + cut('exitCard') + '\nthis.P=exitPlan; this.C=exitCard;', c);
  const fc = { days: [D, N] }; return { x: c.P(D, win, fc, isT, nh), t: all(c.C(D, win, fc, isT)), N, D };
}
test('ήρεμα: το κείμενο μένει όπως ήταν', () => { const r = go(() => {}); assert.equal(r.x.near, null); assert.match(r.t, /Τις επόμενες 24 ώρες μετά το παράθυρο: εντός ορίων σου\./); });
test('κοντά στο όριο μετά το παράθυρο: το λέει με ώρα, χωρίς «Εντός ορίων σου»', () => {
  const r = go(D => { D.hours[18].wind = 13; D.hours[15].wind = 12; }); assert.match(r.t, /! Αν μείνεις μετά τις 12:00: κοντά στο όριό σου \(άνεμος 13, όριο 14 kn\) από τις 15:00, πιο πολύ γύρω στις 18:00\. Μην αργήσεις: ίσως φυσήξει δυνατότερα\./); assert.doesNotMatch(r.t, /εντός ορίων σου/i);
});
test('την επόμενη μέρα: γράφει και τη μέρα', () => { const r = go((D, N) => { N.hours[6].gust = 23; }); assert.match(r.t, /ριπές 23, όριο 24 kn\) από τις Δευ 06:00\. Μην/); });
test('εκτός ορίων αργότερα και κοντά ως τότε: και τα δύο, το «εκτός» πρώτο· η ώρα του δεν αλλάζει', () => {
  const r = go(D => { D.hours[14].wind = 13; D.hours[17].safe = false; D.hours[17].wind = 20; }); assert.equal(r.x.late.hr, 17); assert.ok(r.t.indexOf('εκτός ορίων σου') < r.t.indexOf('Πριν από αυτό: κοντά στο όριό σου')); assert.doesNotMatch(r.t, /η θάλασσα είναι μέσα στα όριά σου/); assert.match(r.t, /14:00\. Ίσως φυσήξει δυνατότερα\./);
});
test('«Ως τότε» μετρά και το παράθυρο, όχι όμως ώρες που πέρασαν', () => {
  const s = D => { D.hours[9].wind = 13; D.hours[12].safe = false; }; assert.equal(go(s).x.near.hr, 9); assert.equal(go(s, { isT: true, nh: 10 }).x.near, null); assert.match(go(s, { isT: true, nh: 10 }).t, /Ως τότε η θάλασσα είναι μέσα στα όριά σου/);
});
test('λείπουν στοιχεία: «δεν ξέρουμε» πρώτα· κλειστός διακόπτης nearlim: όπως πριν', () => {
  const r = go(D => { D.hours[18].wind = 13; }, { miss: { wave: true } }); assert.equal(r.x.near, null); assert.match(r.t, /δεν ξέρουμε αν είναι μέσα στα όριά σου/); assert.match(go(D => { D.hours[18].wind = 13; }, { flag: false }).t, /Τις επόμενες 24 ώρες μετά το παράθυρο: εντός ορίων σου/);
});
test('κύμα: «ίσως βγει ψηλότερο», όχι «φυσήξει»', () => { const r = go(D => { D.hours[18].wave = 0.85; }); assert.match(r.t, /κύμα 0,8, όριο 0,9 m/); assert.match(r.t, /ίσως βγει ψηλότερο\./); assert.doesNotMatch(r.t, /φυσήξει/); });
test('δύο κίνδυνοι: ο καθένας με τη δική του πρώτη ώρα, κανένας δεν κρύβεται (ChatGPT P1)', () => {
  const r = go(D => { D.hours[14].wave = 0.74; D.hours[17].wind = 12; D.hours[18].wind = 13.3; }); assert.equal(r.x.near.n.k, 'wind'); assert.equal(r.x.near.hr0, 17); assert.equal(r.x.near.o.hr, 14);
  assert.match(r.t, /άνεμος 13, όριο 14 kn\) από τις 17:00, πιο πολύ γύρω στις 18:00\. Επίσης κύμα 0,7, όριο 0,9 m, από τις 14:00\. Μην αργήσεις: ίσως χειροτερέψει\./);
  const w = go(D => { D.hours[14].wind = 12; D.hours[14].wave = 0.85; D.hours[16].wave = 0.89; }); assert.equal(w.x.near.n.k, 'wave'); assert.equal(w.x.near.hr0, 14); assert.equal(w.x.near.o.hr, 14); assert.match(w.t, /Επίσης άνεμος 12, όριο 14 kn, από τις 14:00/);
  const g = go(D => { D.hours[14].gust = 20; D.hours[16].wind = 13.5; }); assert.equal(g.x.near.hr0, 14); assert.equal(g.x.near.o, null); assert.match(g.t, /φυσήξει δυνατότερα/);
  const l = go(D => { D.hours[13].wave = 0.8; D.hours[14].wind = 13.5; D.hours[17].safe = false; }); assert.match(l.t, /Πριν από αυτό: .*Επίσης κύμα .*από τις 13:00\. Ίσως χειροτερέψει\./);
});
test('λείπει κύμα μέσα στο παράθυρο και εκτός ορίων αμέσως μετά: ποτέ «ως τότε μέσα στα όριά σου» (εύρημα κριτή)', () => {
  const a = go(D => { for (let i = 8; i < 12; i++) D.hours[i].wave = null; D.hours[12].safe = false; }, { miss: 'real' }); assert.doesNotMatch(a.t, /η θάλασσα είναι μέσα/); assert.match(a.t, /ως τότε: λείπει το κύμα, δεν ξέρουμε/);
  const b = go(D => { D.hours[8].wave = null; D.hours[9].wind = 13; D.hours[15].safe = false; }, { miss: 'real' }); assert.equal(b.x.near, null); assert.match(b.t, /δεν ξέρουμε/);
  const c = go(D => { D.hours[12].safe = false; }, { miss: 'real' }); assert.match(c.t, /Ως τότε η θάλασσα είναι μέσα στα όριά σου/);
});
test('λείπει μόνο η τελευταία ώρα του 24ώρου: «δεν ξέρουμε», όχι «εντός»', () => { const r = go((D, N) => { N.hours[11].wave = null; }, { miss: 'real' }); assert.match(r.t, /δεν ξέρουμε/); assert.doesNotMatch(r.t, /εντός ορίων σου/); assert.match(go((D, N) => { N.hours[12].wave = null; }, { miss: 'real' }).t, /εντός ορίων σου/); });
