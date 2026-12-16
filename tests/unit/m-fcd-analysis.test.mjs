// m-fcd-analysis (1.14.302, Dinos 16/12 19:44 «Ναι»): «Ανάλυση» = σελίδα με ‹ πίσω, γραμμή μέρας, σελήνη 14 ημερών, chip μετά τα μεσάνυχτα.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const R = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const fn = (src, name) => { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name); let d = 0, j = src.indexOf('{', i); for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}') { d--; if (!d) break; } } return src.slice(i, j + 1); };
const F = R('v4/forecast-view.js'), SH = R('v4/shell.js');

test('η διεύθυνση #forecast/analysis… μένει στην Πρόγνωση (δεν πάει στον Χάρτη) και το «Πρόγνωση» της κάτω μπάρας την κλείνει', () => {
  assert.match(SH, /if\(\/\^forecast\\\/\/\.test\(name\)\) name='forecast';/);
  assert.match(SH, /!\/\^#forecast\\\/\/\.test\(location\.hash\|\|''\)/);
  assert.match(F, /window\.addEventListener\('popstate',anNav\); window\.addEventListener\('hashchange',anNav\);/);
});

test('το «Ανάλυση ›» ανοίγει τη σελίδα (όχι φύλλο)· η Πρόγνωση από κάτω ξαναζωγραφίζεται για τη μέρα που κοιτάς', () => {
  const ds = fn(F, 'detSheet'); assert.doesNotMatch(ds, /B\.sheet/); assert.match(ds, /anOpen\(/);
  assert.match(fn(F, 'anGo'), /st\.day=ds;[^]*draw\(\)/);
  assert.match(F, /if\(AN\.on\) anPaint\(\);/);
  assert.match(fn(F, 'anPaint'), /role:'tablist'/); assert.doesNotMatch(fn(F, 'anPaint'), /fcanmenu',role:'tablist'/);
});

test('σελήνη: αθροίσματα ώρας/διάρκειας, 14 μέρες από σήμερα', () => {
  const ctx = { B: { pad: n => String(n).padStart(2, '0') }, T: (a) => a };
  const anHm = vm.runInNewContext('(' + fn(F, 'anHm') + ')', ctx); ctx.anHm = anHm;
  assert.equal(anHm(1520), '01:20'); assert.equal(anHm(-30), '23:30');
  const anDur = vm.runInNewContext('(' + fn(F, 'anDur') + ')', ctx); assert.equal(anDur(290), '4 ώ 50′'); assert.equal(anDur(120), '2 ώ');
  const anAdd = vm.runInNewContext('(' + fn(F, 'anAdd') + ')', {}); assert.equal(anAdd('2026-12-30', 3), '2027-01-02');
  assert.match(fn(F, 'anMoon'), /for\(var k=0;k<14;k\+\+\)/); assert.match(fn(F, 'anMoon'), /PF\.darkWin/);
});

test('chip μετά τα μεσάνυχτα: μόνο ώρες πριν την ανατολή της επόμενης μέρας, Δείκτης ≥ 55 (όχι «μέσες συνθήκες») και πάνω από τον Δείκτη της μέρας', () => {
  const mk = (sc, rise) => ({ rise, hours: [0, 1, 2, 3, 4, 5, 6, 7, 8].map(hr => ({ hr, safe: true, score: hr < 3 ? sc : 40 })) });
  const D = { rise: 400, hours: [] }, N = mk(72, 400);
  const ctx = { anDays: () => [D, N], anSc: () => 55, LVS: () => ({ fair: 50, good: 70 }), Math };
  ctx.bestRun = vm.runInNewContext('(' + fn(F, 'bestRun') + ')', ctx);
  const anNight = vm.runInNewContext('(' + fn(F, 'anNight') + ')', ctx);
  const r = anNight(D); assert.equal(r.d, N); assert.equal(r.s, 0); assert.equal(r.e, 2); assert.equal(r.sc, 72);
  ctx.anSc = () => 80; assert.equal(anNight(D), null);
  ctx.anSc = () => null; N.hours.forEach(q => q.score = 50); assert.equal(anNight(D), null);
});
