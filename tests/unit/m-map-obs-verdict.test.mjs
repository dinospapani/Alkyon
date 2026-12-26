// m-map-obs-verdict (Μ5.40, ασφάλεια): σταθμός δεν αλλάζει ποτέ τον άνεμο της πρόγνωσης, άρα ούτε χρώμα, κρίση, κύμα ακτής ή Τομή.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), S = rd('windmap.js');
const fn = n => { const i = S.indexOf('function ' + n + '('); assert.ok(i >= 0, n); let d = 0, j = S.indexOf('{', S.indexOf(')', i)); const a = i; for (; j < S.length; j++) { if (S[j] === '{') d++; else if (S[j] === '}' && --d === 0) break; } return S.slice(a, j + 1); };
const mk = () => new Function(`var N=2,SEL=0,hi=0,nowIdx=0,hours=['a','b','c'],stOn=false,stations=null,grid=null,OBS_MAX=20;
${['bil', 'vec', 'sampleSrc', 'dedupe', 'obsNear', 'sample'].map(fn).join('\n')}
return {sample,obsNear,set:o=>{ if('grid' in o) grid=o.grid; if('st' in o) stations=o.st; if('on' in o) stOn=o.on; if('hi' in o) hi=o.hi; }};`)();
const G = kn => { const u = [0, 1, 2].map(() => [kn, kn, kn, kn]), v = [0, 1, 2].map(() => [0, 0, 0, 0]); return { N: 2, lat: [34, 36], lon: [32, 34], mean: { u, v }, m: [{ name: 'a', u, v }] }; };
const at = (min = 5) => new Date(Date.now() - min * 60000).toISOString();
test('μοντέλο 18 kn, σταθμός στεριάς 4 kn (και 45 kn) στα 5 km: ο άνεμος μένει 18, σε κάθε ώρα και με ανοιχτούς ή κλειστούς Σταθμούς', () => {
  const W = mk(); W.set({ grid: G(18) }); const base = [0, 1, 2].map(h => W.sample(34.72, 32.95, h));
  assert.equal(Math.round(base[0].sp), 18);
  for (const spd of [0, 4, 45]) for (const on of [true, false]) { W.set({ st: [{ id: 'x', lat: 34.765, lon: 32.95, spd, dir: 10, t: at() }], on });
    [0, 1, 2].forEach(h => assert.deepEqual(W.sample(34.72, 32.95, h), base[h])); assert.equal(W.sample(34.72, 32.95).obs, undefined); }
});
test('η μέτρηση φαίνεται χωριστά: ο πιο κοντινός ως 20 km, ως 90′, μόνο με ανοιχτούς Σταθμούς· με όρια, ο χειρότερος που τα περνά', () => {
  const W = mk(); W.set({ grid: G(18), on: true, st: [{ name: 'Μακριά', lat: 34.85, lon: 32.95, spd: 9, dir: 90, t: at() }, { name: 'Κοντά', lat: 34.765, lon: 32.95, spd: 24, gust: 31, dir: 200, t: at(20) }] });
  const o = W.obsNear(34.72, 32.95); assert.equal(o.name, 'Κοντά'); assert.deepEqual([o.sp, o.gust, o.dir, Math.round(o.dist)], [24, 31, 200, 5]); assert.ok(Math.abs(Date.now() - o.t - 20 * 60000) < 5000);
  assert.equal(o.over, false); const L = { wind: 8, gust: 40 }, p = W.obsNear(34.72, 32.95, L); assert.deepEqual([p.name, p.over], ['Κοντά', true]); W.set({ st: [{ name: 'Απάγκιος', lat: 34.73, lon: 32.95, spd: 3, t: at() }, { name: 'Δυνατός', lat: 34.85, lon: 32.95, spd: 24, dir: 90, t: at() }] }); assert.deepEqual([W.obsNear(34.72, 32.95).name, W.obsNear(34.72, 32.95, L).name, W.obsNear(34.72, 32.95, { wind: 25, gust: 30 }).over], ['Απάγκιος', 'Δυνατός', false]); W.set({ on: false }); assert.equal(W.obsNear(34.72, 32.95), null);
  W.set({ on: true, st: [{ name: 'Παλιά', lat: 34.765, lon: 32.95, spd: 24, t: at(95) }, { name: 'Χωρίς ώρα', lat: 34.765, lon: 32.96, spd: 24 }, { name: '25 km', lat: 34.95, lon: 32.95, spd: 24, t: at() }] }); assert.equal(W.obsNear(34.72, 32.95), null);
});
test('δεν έμεινε κανένας δρόμος από μέτρηση προς πρόγνωση', () => {
  assert.ok(!/obsAdj|obsList|OBS_S\b/.test(S)); assert.ok(!/wind\.obs/.test(rd('seastate.js'))); assert.ok(!/\bv\.obs\b/.test(rd('v4/map-view.js')));
});
