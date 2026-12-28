// m-storm-start (Dinos 26/12/2026 04:34, ασφάλεια): η Έναρξη δεν γράφει ποτέ «Μέσα στα όριά σου» με πρόγνωση καταιγίδας ή χωρίς κωδικό καιρού.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const S = fs.readFileSync(path.join(ROOT, 'v4/trip.js'), 'utf8'), line = re => { const m = S.match(re); assert.ok(m, String(re)); return m[0]; };
const API = new Function('VS', [line(/^var STORM=95;.*$/m), line(/^function stormCode\(.*$/m), line(/^function stormScan\(.*$/m), "var tProf='boat',zP=null;function frOn(){return false;}", line(/^ {2}function sBoat\(.*$/m) /* m-open-wave (δηλωμένη) */, line(/^ {2}function vOv0\(.*$/m), line(/^ {2}function vOver\(.*$/m), 'return {stormCode,stormScan,vOver};'].join('\n'));
const LIM = (w, g) => ({ wind: w, gust: g, wave: 1 }), A = star => API({ main: () => ({ limits: star }), limOf: x => x, baseLimits: () => star /* m-start-noboat (δηλωμένη) */ });
const H = 3600000, T0 = Date.parse('2026-12-26T10:00:00Z'), ms = q => q.ms, row = (n, o = {}) => Array.from({ length: n }, (_, i) => Object.assign({ ms: T0 + i * H, code: 1 }, o[i] || {}));
test('όριο καταιγίδας ίδιο με το score-config.js', () => { assert.match(fs.readFileSync(path.join(ROOT, 'score-config.js'), 'utf8'), /storm:\{code:95,/); });
test('μέσο πιο χαλαρό από το ★ και κωδικός 95–99 → εκτός· με κωδικό 3 → μέσα', () => {
  const q = c => ({ wind: 16, gust: 20, wave: 0.3, code: c, safe: false }), a = A(LIM(14, 24));
  for (const c of [95, 96, 97, 99]) assert.equal(a.vOver(q(c), LIM(18, 28)), true, 'κωδικός ' + c);
  assert.equal(a.vOver(q(3), LIM(18, 28)), false); assert.equal(A(LIM(14, 24)).vOver({ wind: 10, gust: 26, wave: 0.3, code: 95, safe: false }, LIM(20, 30)), true);
});
test('καταιγίδα: βρίσκεται και μετά από ώρα εκτός ορίων, ως την επιστροφή + 15′, όχι μετά', () => {
  const s = A(LIM(14, 24)).stormScan;
  assert.equal(s(row(8, { 3: { code: 95 } }), ms, T0, T0 + 5 * H).storm.ms, T0 + 3 * H);
  assert.equal(s(row(8, { 4: { code: 95 } }), ms, T0, T0 + 4 * H + 15 * 60000).storm.ms, T0 + 4 * H);
  assert.equal(s(row(8, { 5: { code: 95 } }), ms, T0, T0 + 4 * H + 15 * 60000).storm, null);
  assert.equal(s(row(8, { 0: { code: 95 } }), ms, T0, T0 + 4 * H).now, true); assert.equal(s(row(8, { 1: { code: 95 } }), ms, T0, T0 + 4 * H).now, false);
});
test('λείπει κωδικός, ώρα στη μέση, η πρώτη ώρα ή το τέλος → ελλιπής· πλήρης → όχι', () => {
  const s = A(LIM(14, 24)).stormScan, end = T0 + 4 * H + 15 * 60000, g = a => s(a, ms, T0, end).gap;
  assert.equal(g(row(8)), false); assert.equal(g(row(8, { 2: { code: null } })), true); assert.equal(g(row(8, { 6: { code: null } })), false);
  assert.equal(g(row(8).filter((_, i) => i !== 2)), true); assert.equal(g(row(8).slice(1)), true); assert.equal(g(row(3)), true); assert.equal(g([]), true);
});
test('έξοδος που περνά τα μεσάνυχτα και καταιγίδα στην ώρα του +15′ → πιάνεται· καταιγίδα υπερισχύει με κενά· άκυρος κωδικός = ελλιπής', () => {
  const s = A(LIM(14, 24)).stormScan, N = Date.parse('2026-12-26T22:00:00Z'), r = Array.from({ length: 8 }, (_, i) => ({ ms: N + i * H, code: i === 4 ? 96 : 1 }));
  assert.equal(new Date(s(r, ms, N, N + 4 * H + 15 * 60000).storm.ms).toISOString(), '2026-12-27T02:00:00.000Z');
  const g = s(row(8, { 1: { code: null }, 3: { code: 99 } }), ms, T0, T0 + 5 * H); assert.equal(g.gap, true); assert.equal(g.storm.ms, T0 + 3 * H);
  assert.equal(s(row(8, { 1: { code: '1' } }), ms, T0, T0 + 5 * H).gap, true); assert.equal(s(row(8, { 1: { code: NaN } }), ms, T0, T0 + 5 * H).gap, true);
});
