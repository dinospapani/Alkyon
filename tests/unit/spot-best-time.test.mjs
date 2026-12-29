/* spot-best-time (§12, 3/12/2026): καλύτερη ώρα ανά Best Spot με τον ίδιο υπολογισμό ώρα-ώρα της Πρόγνωσης.
   Βάρη και σειρά των Best Spots δεν αλλάζουν. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execSync } from 'node:child_process';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const J = x => JSON.parse(JSON.stringify(x));

function load(PF, ls = {}) {
  const B = { T: (a) => a, pad: (n) => String(n).padStart(2, '0'), prof: () => ls._prof || 'boat', ls: { get: (k, d) => (k in ls ? ls[k] : d) } };
  const W = SRC('v4/waveat.js'); new Function('B', W.slice(W.indexOf('B.limMiss='), W.indexOf('\nB.waveDay=')))(B); /* ο αληθινός κανόνας */
  const win = { AK: B, PF, SPKB: [] };
  vm.runInContext(SRC('v4/spotbest.js'), vm.createContext({ window: win, PF, Math, Date, Promise, Object, Array, String }));
  return B.spotBest;
}
const H = (hr, score, safe, o) => Object.assign({ hr, score, safe, wave: 0.3, gust: 9 }, o); /* m-best-miss (δηλωμένη αλλαγή): οι ώρες έχουν πια κύμα και ριπές */

test('spot-best-time: best window inside the chosen hours, consecutive hours ≥ best − 6, unsafe hours never', () => {
  const S = load({});
  const hours = [H(5, 95, true), H(6, 70, true), H(7, 74, true), H(8, 71, true), H(9, 60, true), H(10, 90, false), H(11, 73, true)];
  assert.deepEqual(J(S._bestWin(hours, 6, 12)), { s: 6, e: 8, best: 74, pk: H(7, 74, true) }, '05:00 outside, 10:00 unsafe');
  assert.equal(S._bestWin([H(10, 90, false)], 6, 12), null, 'no safe hour');
  /* κενό στις ώρες δεν ενώνει παράθυρο */
  assert.deepEqual(J(S._bestWin([H(6, 70), H(8, 72)], 6, 12)).s, 8);
});

test('spot-best-time: the score is the Forecast hourly score of that spot; confidence from PF.scoreHour; cached', async () => {
  const today = new Date(), ds = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
  let calls = 0;
  const PF = { getForecast: (la, lo, ff, o) => { calls++; return Promise.resolve({ tz: 120, days: [{ date: ds, hours: [H(6, 61.6, true), H(7, 67.6, true), H(8, 66, true), H(9, 40, true)] }] }); },
    sunMoon: () => ({}), scoreHour: (sm, h, o) => ({ confidence: { level: o.dayOffset === 0 ? 'medium' : 'low' } }) };
  const S = load(PF);
  const a = { p: { la: 34.7, lo: 32.4 }, d: { date: ds } };
  const v = J(await S.forSpot(a, { h0: 6, h1: 18 }));
  assert.deepEqual(v, { s: 6, e: 8, best: 68, lv: 'medium' });
  assert.equal(S.text(v), 'Καλύτερη ώρα: 06:00–09:00 · βαθμός 68 · βεβαιότητα Μέση');
  await S.forSpot(a, { h0: 6, h1: 18 }); assert.equal(calls, 1, 'cached');
});

test('spot-best-time: no data / no safe hour are said plainly', async () => {
  const S = load({ getForecast: () => Promise.reject(new Error('net')) });
  const v = await S.forSpot({ p: { la: 1, lo: 2 }, d: { date: '2026-12-03' } }, { h0: 6, h1: 18 });
  assert.match(S.text(J(v)), /χωρίς δεδομένα/); assert.match(S.text({ none: true }), /καμία ώρα μέσα στα όριά σου/ /* m-notif-s3a (δηλωμένο): ποτέ «ασφαλής», «μέσα στα όριά σου» */);
});

test('spot-best-time: Best Spots ranking code untouched (only the detail sheet changed); ΕΛ/EN help', () => {
  const s = SRC('v4/bestspot.js');
  assert.match(s, /bt=B\.spotBest\?h\('p',\{class:'bsbt'/); assert.match(s, /B\.spotBest\.forSpot\(a,win\(\)\)/);
  /* ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ (fix4-1209, 9/12): πριν συγκρινόταν όλο το git diff του αρχείου από το f30b079 → αποτύγχανε τοπικά με πλήρες ιστορικό
     (μεταγενέστερες εγκεκριμένες αλλαγές εμφάνισης) και δεν έτρεχε στο CI (ρηχό clone). Τώρα συγκρίνονται ΑΚΡΙΒΩΣ τα σώματα των συναρτήσεων
     κατάταξης (shoreScore, score, scoreCore, refineWin) με το f30b079· όπου δεν υπάρχει το ιστορικό, με αποθηκευμένο αποτύπωμα. */
  const fnb = (src, name) => { const i = src.indexOf('function ' + name + '('); if (i < 0) return null; let d = 0, j = src.indexOf('{', i); for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}') { d--; if (!d) return src.slice(i, j + 1); } } return null; };
  let base = null; try { base = execSync('git show f30b079:v4/bestspot.js', { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { base = null; }
  const FP = { shoreScore: 'bd7e041d', score: 'fd9c2b1c', scoreCore: 'edac33cf', refineWin: '2ad8b1e9' };
  const hash = t => { let h = 2166136261; for (let k = 0; k < t.length; k++) { h ^= t.charCodeAt(k); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16); };
  for (const n of Object.keys(FP)) {
    const cur = fnb(s, n); assert.ok(cur, n);
    if (base) assert.equal(cur, fnb(base, n), 'ranking function changed: ' + n);
    else assert.equal(hash(cur), FP[n], 'ranking function changed (fingerprint): ' + n);
  }
  assert.match(SRC('v4/help.js'), /Καλύτερη ώρα ανά σημείο/); assert.match(SRC('v4/help.js'), /Best time per spot/);
  assert.match(SRC('v4/index.html'), /<script src="spotbest\.js"><\/script>/); assert.match(SRC('v4/sw.js'), /'spotbest\.js', /);
});

function clar(store) {
  const B = { T: (a) => a, EN: false, h: () => ({}), ls: { get: (k, d) => (k in store ? store[k] : d), set: (k, v) => { store[k] = v; } } };
  vm.runInContext(SRC('v4/clarity.js'), vm.createContext({ window: { AK: B }, Math, Date, Promise, Object, Array, String, JSON, Number, fetch: () => Promise.reject(new Error('offline')) }));
  return B.clarity;
}
test('chlorophyll: ONE source for Forecast and Best Spots — satellite first, else nearest Best Spots scan point ≤ 3 km (≤ 4 days); none outside the Mediterranean', () => {
  const today = new Date().toISOString().slice(0, 10), old = new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10);
  const st = { 'alkyon-v4-clar': { '34.70,32.40': { at: Date.now(), v: { kd490: 0.06, date: today } } } };
  const C = clar(st);
  const x = (0.06 - 0.0166) / 0.0773, exp = Math.round(Math.pow(x, 1 / 0.6715) * 1000) / 1000;
  assert.equal(C.chlAt(34.70, 32.40), exp, 'satellite (Morel, as before in forecast-view)');
  C.scanSave({ chlDay: today, pts: [{ la: 34.80, lo: 32.30, chl: 0.9 }, { la: 34.90, lo: 32.30 }] });
  assert.equal(C.chlAt(34.70, 32.40), exp, 'satellite still wins');
  assert.equal(C.chlAt(34.81, 32.31), 0.9, 'no satellite → scan point 1.4 km away');
  assert.equal(C.chlAt(34.85, 32.30), null, 'scan point 5.6 km away → nothing');
  assert.equal(C.chlAt(50.1, -20), null, 'outside the Mediterranean');
  const C2 = clar({}); C2.scanSave({ chlDay: old, pts: [{ la: 34.80, lo: 32.30, chl: 0.9 }] });
  assert.equal(C2.chlAt(34.80, 32.30), null, 'scan image older than 4 days is not used');
  /* οι δύο οθόνες καλούν την ίδια συνάρτηση */
  assert.match(SRC('v4/forecast-view.js'), /function chlNow\(p\)\{ return B\.clarity&&B\.clarity\.chlAt\?B\.clarity\.chlAt\(p\.lat,p\.lon,true\):null; \}/);
  assert.match(SRC('v4/forecast-view.js'), /function thdNow\(p\)\{ return B\.clarity&&B\.clarity\.thdAt\?B\.clarity\.thdAt\(p\.lat,p\.lon,true\):null; \}/);
  assert.match(SRC('v4/spotbest.js'), /B\.clarity\.chlAt\(la,lo,false\)/);
  assert.match(SRC('v4/spotbest.js'), /PF\.getForecast\(la,lo,null,\{days:Math\.min\(7,off\+1\),sp:sp,chl:chl,thd:thd\}\)/);
  assert.match(SRC('v4/bestspot.js'), /B\.clarity\.scanSave\(data\)/);
});
