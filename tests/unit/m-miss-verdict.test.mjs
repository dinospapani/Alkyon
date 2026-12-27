// m-miss-verdict (Dinos 26/12/2026 14:50, ασφάλεια): λείπει κύμα ή ριπές → ποτέ «✓ Μέσα στα όριά σου».
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), W = rd('v4/waveat.js');
const B = { T: a => a }; new Function('B', W.slice(W.indexOf('B.limMiss='), W.indexOf('\nB.waveDay=')))(B);
const q = (o = {}) => Object.assign({ wind: 8, gust: 11, wave: 0.3 }, o);
test('όλα εδώ → null· και με μηδέν (το 0 δεν λείπει)', () => { assert.equal(B.limMiss([q(), q({ gust: 0, wave: 0 })], false), null); assert.equal(B.limMiss([], false), null); });
test('μία ώρα χωρίς κύμα ή ριπές φτάνει· null, undefined και NaN λείπουν', () => {
  assert.deepEqual(B.limMiss([q(), q({ wave: null })], false), { wave: true, gust: false }); assert.deepEqual(B.limMiss([q({ gust: undefined })], false), { wave: false, gust: true });
  assert.deepEqual(B.limMiss([q({ wave: NaN, gust: NaN })], false), { wave: true, gust: true });
});
test('λίμνη: το κύμα δεν λείπει, οι ριπές ναι', () => { assert.equal(B.limMiss([q({ wave: null })], true), null); assert.deepEqual(B.limMiss([q({ wave: null, gust: null })], true), { wave: false, gust: true }); });
test('κύμα από εκτίμηση ακτής μετρά· αν λείπει και εκεί, λείπει', () => { assert.equal(B.limMiss([q({ wave: null })], false, () => 0.4), null); assert.deepEqual(B.limMiss([q({ wave: null })], false, () => null), { wave: true, gust: false }); });
test('με διάστημα: ώρα που λείπει ολόκληρη, κενός πίνακας ή πρόγνωση που τελειώνει νωρίτερα → λείπει', () => {
  const H = 3600000, f = (hs, to) => B.limMiss(hs.map(k => q({ k })), false, null, { ms: x => x.k * H, from: 1.5 * H, to: to * H });
  assert.equal(f([1, 2, 3, 4], 5), null); assert.equal(f([1, 3, 4], 5).hrs, true); assert.equal(f([1, 2, 3], 5).hrs, true); assert.equal(f([2, 3, 4], 5).hrs, true); assert.equal(f([], 5).hrs, true);
  assert.equal(B.limMissWhat(f([1, 3, 4], 5)), 'λείπουν ώρες της πρόγνωσης');
});
test('λέει τι λείπει', () => { assert.equal(B.limMissWhat({ wave: true, gust: true }), 'λείπουν το κύμα και οι ριπές'); assert.equal(B.limMissWhat({ wave: true }), 'λείπει το κύμα'); assert.equal(B.limMissWhat({ gust: true }), 'λείπουν οι ριπές'); });
test('κάθε οθόνη με «Μέσα στα όριά σου» ρωτά το limMiss· το forecast.js (server, Δείκτης) δεν άλλαξε', () => {
  for (const f of ['forecast-view', 'trip', 'plan', 'map-view', 'species-spots']) assert.match(rd('v4/' + f + '.js'), /B\.limMiss\(/, f);
  assert.match(rd('v4/wxtop.js'), /else if\(L0\.miss\)[^\n]*\n\s*else if\(L0\.near\)[^\n]*\n\s*else if\(L0\.at\)/); assert.doesNotMatch(rd('forecast.js'), /limMiss/);
  assert.equal(B.limMissTxt({ wave: true }), 'Δεν ξέρουμε αν είναι μέσα στα όριά σου: λείπει το κύμα'); assert.match(B.limMissTxt({ wave: true }, true), /Δες το επίσημο δελτίο$/);
  assert.match(rd('v4/plan.js'), /bad\?'⚠ '[^\n]*:old\?[^\n]*:mis\?'ⓘ '[^\n]*:'✓ '/); assert.match(rd('v4/trip.js'), /:mis\?'ⓘ '\+B\.limMissTxt\(mis,true\)[^\n]*:'✓ '\+T\('Μέσα στα όριά σου όλη την έξοδο'/);
});
test('σε έξοδο (B.meLimits): λείπει ως την επιστροφή → miss· μετά την επιστροφή ή με υπέρβαση τώρα → όχι· η υπέρβαση μένει', () => {
  const M = rd('v4/map-view.js'), i = M.indexOf('B.meLimits=function'), src = M.slice(i, M.indexOf('\nvar mcBarT=', i)), H = 3600000, n0 = Math.floor(Date.now() / H) * H;
  const run = (ov, dueH, lake) => { const hs = Array.from({ length: 12 }, (_, k) => Object.assign({ t: new Date(n0 + k * H).toISOString().slice(0, 16), wind: 8, gust: 11, wave: 0.3, safe: true }, ov[k] || {}));
    const A = { limMiss: B.limMiss, prof: () => lake ? 'lake' : 'boat', trip: { state: () => dueH ? { active: true, due: n0 + dueH * H } : null } }; new Function('B', 'meWxFc', 'meHours', 'meOver', 'meBad', src)(A, () => ({ tz: 0 }), () => hs, () => '6 Bft', q => q.safe === false /* m-open-wave (δηλωμένη) */); return A.meLimits(); };
  assert.equal(run({}, 6).miss, null); assert.deepEqual(run({ 3: { wave: null } }, 6).miss, { wave: true, gust: false }); assert.equal(run({}, 14).miss.hrs, true); assert.equal(run({ 8: { wave: null } }, 6).miss, null); assert.deepEqual(run({ 8: { gust: null } }).miss, { wave: false, gust: true });
  assert.equal(run({ 3: { wave: null } }, 6, true).miss, null); const o = run({ 0: { safe: false, wave: null } }, 6); assert.equal(o.now, true); assert.equal(o.miss, null);
  const a = run({ 2: { gust: null }, 5: { safe: false } }, 9); assert.equal(a.beforeDue, true); assert.deepEqual(a.miss, { wave: false, gust: true });
});
