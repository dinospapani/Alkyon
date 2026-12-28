// m-storm-limline (Dinos 28/12/2026 10:50, ασφάλεια): σε έξοδο, καταιγίδα και κύμα 3,1 m με όριο 2,5 m· η πάνω κάρτα έγραφε μόνο την καταιγίδα.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), M = rd('v4/map-view.js'), H = 3600000, n0 = Math.floor(Date.now() / H) * H;
const fn = M.slice(M.indexOf('function meOver('), M.indexOf('function meDirName(')), i = M.indexOf('B.meLimits=function'), src = M.slice(i, M.indexOf('\nvar mcBarT=', i));
function run(ov, L, dueH = 6, prof = 'boat') {
  const hs = Array.from({ length: 12 }, (_, k) => Object.assign({ t: new Date(n0 + k * H).toISOString().slice(0, 16), wind: 8, gust: 11, wave: 0.3, code: 1 }, ov[k] || {}));
  const B = { fromBoat: () => true, limWave: q => q.waveOff != null ? q.waveOff : q.wave, num: (v, d) => v.toFixed(d).replace('.', ','), prof: () => prof, trip: { state: () => ({ active: true, due: n0 + dueH * H }) } };
  const bad = q => q.code >= 95 || q.wind > L.wind || q.gust > L.gust || (prof !== 'lake' && B.limWave(q) > L.wave);
  new Function('B', 'window', 'T', 'PF', 'meWxFc', 'meHours', 'meBad', fn + src)(B, { PF: { lims: () => L } }, a => a, { lims: () => L }, () => ({ tz: 0 }), () => hs, bad); return B.meLimits();
}
const L = { wind: 30, gust: 40, wave: 2.5 };
test('καταιγίδα και κύμα πάνω από το όριο την ίδια ώρα: η αιτία μένει καταιγίδα, και το κύμα δίνεται χωριστά', () => {
  const r = run({ 0: { code: 95, waveOff: 3.1 } }, L); assert.equal(r.what, 'καταιγίδα'); assert.deepEqual([r.sea.now, r.sea.what], [true, 'κύμα 3,1\u00a0m']);
});
test('καταιγίδα τώρα, άνεμος πάνω από το όριο αργότερα: πριν και μετά την επιστροφή', () => {
  let r = run({ 0: { code: 95 }, 3: { wind: 34 } }, L); assert.deepEqual([r.sea.now, r.sea.beforeDue, r.sea.what], [false, true, '34\u00a0kn']); r = run({ 0: { code: 95 }, 8: { wind: 34 } }, L); assert.equal(r.sea.beforeDue, false);
});
test('μόνο καταιγίδα, ήρεμη θάλασσα → τίποτα χωριστό· λίμνη → το κύμα δεν κρίνεται· χωρίς καταιγίδα ίδιο με πριν', () => {
  assert.equal(run({ 0: { code: 95 } }, L).sea, null); assert.equal(run({ 0: { code: 95, wave: 3.1 } }, L, 6, 'lake').sea, null);
  const r = run({ 0: { waveOff: 3.1 } }, L); assert.equal(r.what, 'κύμα 3,1 m'); assert.equal(run({}, L).ok, true);
});
test('άνεμος, ριπές και κύμα μαζί πάνω από το όριο → γράφονται όλα· χωρίς καταιγίδα η αιτία μένει μία, όπως πριν', () => {
  const q = { wind: 34, gust: 45, waveOff: 3.1 }; assert.equal(run({ 0: Object.assign({ code: 95 }, q) }, L).sea.what, '34\u00a0kn · ριπές 45\u00a0kn · κύμα 3,1\u00a0m'); assert.equal(run({ 0: q }, L).what, '34 kn');
});
test('υπέρβαση ακριβώς την ώρα της επιστροφής μετρά ως πριν από την επιστροφή (το συντηρητικό)', () => { assert.equal(run({ 0: { code: 95 }, 6: { wind: 34 } }, L).sea.beforeDue, true); assert.equal(run({ 0: { code: 95 }, 7: { wind: 34 } }, L).sea.beforeDue, false); });
