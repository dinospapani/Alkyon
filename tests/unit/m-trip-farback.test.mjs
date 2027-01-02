// m-trip-farback (Dinos 2/1/2027 16:28, ⚠ ασφάλεια): επιστροφή πάνω από 10 ώρες μακριά → ερώτηση πριν την έναρξη
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const s = fs.readFileSync(path.join(ROOT, 'v4/trip.js'), 'utf8'), f = new Function(s.match(/function farBack\(.*\}/)[0] + ';return farBack;')(), H = 3600000, n = Date.parse('2027-01-02T14:02:00Z');
test('όριο: ακριβώς 10 ώρες όχι, από πάνω ναι· χωρίς ώρα ποτέ', () => {
  assert.equal(f(n + 10 * H, n), false); assert.equal(f(n + 10 * H + 1, n), true); assert.equal(f(n + 8 * H, n), false);
  for (const x of [0, null, undefined, NaN]) assert.equal(f(x, n), false);
});
test('η ερώτηση είναι πριν από την εγγραφή της εξόδου', () => { const a = s.indexOf('farBack(far9'); assert.ok(a > 0 && a < s.indexOf('var dueA=dueNow()')); });
