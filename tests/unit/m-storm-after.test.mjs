// m-storm-after (Μ2.34, Ε2.6, ασφάλεια): καταιγίδα ως 3 ώρες μετά την επιστροφή ή την ώρα πριν από την έναρξη → η Έναρξη το γράφει αντί για το πράσινο.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const S = fs.readFileSync(path.join(ROOT, 'v4/trip.js'), 'utf8'), line = re => { const m = S.match(re); assert.ok(m, String(re)); return m[0]; };
const { near, scan } = new Function([line(/^var STORM=95;.*$/m), line(/^function stormCode\(.*$/m), line(/^function stormScan\(.*$/m), line(/^function stormNear\(.*$/m), 'return {near:stormNear,scan:stormScan};'].join('\n'))();
const H = 3600000, M = 60000, T0 = Date.parse('2026-12-26T10:00:00Z'), ms = q => q.ms;
const row = (o = {}) => Array.from({ length: 14 }, (_, i) => Object.assign({ ms: T0 + (i - 3) * H, h: i - 3, code: 1 }, o[i - 3] || {})); // h = ώρες από την τωρινή
const run = (o, due) => { const r = near(row(o), ms, T0, due + 15 * M, due); return [r.before && r.before.h, r.after && r.after.h]; };
test('μετά την επιστροφή: ως 3 ώρες ναι, μετά όχι· η πρώτη ώρα κερδίζει', () => {
  const due = T0 + 4 * H; // επιστροφή 14:00, end 14:15
  for (const h of [5, 6, 7]) assert.deepEqual(run({ [h]: { code: 95 } }, due), [null, h], '+' + h);
  assert.deepEqual(run({ 8: { code: 99 } }, due), [null, null]);
  assert.deepEqual(run({ 6: { code: 96 }, 7: { code: 95 } }, due), [null, 6]);
});
test('κάθε ώρα από τώρα ως 3 ώρες μετά την επιστροφή την πιάνει ακριβώς ένας από τους δύο ελέγχους (stormScan, stormNear), σε κάθε λεπτό επιστροφής', () => {
  for (const mm of [0, 15, 44, 45, 46, 59]) { const due = T0 + 4 * H + mm * M, end = due + 15 * M;
    for (let h = 0; h <= 8; h++) { const r = row({ [h]: { code: 95 } }), a = !!scan(r.filter(q => q.ms >= T0), ms, T0, end).storm, b = !!near(r, ms, T0, end, due).after, inWin = T0 + h * H <= due + 3 * H;
      assert.equal(a && b, false, mm + '/' + h); assert.equal(a || b, inWin, mm + '/' + h); } }
});
test('πριν: μόνο η αμέσως προηγούμενη ώρα', () => {
  const due = T0 + 4 * H;
  assert.deepEqual(run({ '-1': { code: 95 } }, due), [-1, null]); assert.deepEqual(run({ '-2': { code: 95 } }, due), [null, null]);
  assert.deepEqual(run({ 0: { code: 95 } }, due), [null, null]); assert.deepEqual(run({ '-1': { code: 95 }, 5: { code: 95 } }, due), [-1, 5]);
});
test('κωδικός που λείπει ή είναι κάτω από 95 δεν μετρά· άδεια λίστα δεν σκάει· αλλαγή ημέρας', () => {
  const due = T0 + 4 * H;
  assert.deepEqual(run({ 5: { code: null }, 6: { code: 82 }, '-1': { code: undefined } }, due), [null, null]);
  assert.deepEqual(near([], ms, T0, due, due), { before: null, after: null });
  const N = Date.parse('2026-12-26T21:00:00Z'), r = Array.from({ length: 8 }, (_, i) => ({ ms: N + i * H, code: i === 5 ? 95 : 1 }));
  assert.equal(new Date(near(r, ms, N, N + 3 * H + 15 * M, N + 3 * H).after.ms).toISOString(), '2026-12-27T02:00:00.000Z');
});
