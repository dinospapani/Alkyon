/* B9 (1.14.118, ΠΡΟΣΧΕΔΙΟ για έγκριση): μέτρηση χρήσης τεχνητών, μόνο συνολικοί αριθμοί μία φορά τη μέρα, μόνο με «Βοήθησε την πρόγνωση». */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
function mk(st, sess, post) {
  const B = { h: () => ({}), T: a => a, on: () => {}, ls: { get: (k, d) => (k in st ? st[k] : d), set: (k, v) => { st[k] = JSON.parse(JSON.stringify(v)); } },
    cloud: { session: () => sess, rest: (p, o) => { post.push([p, JSON.parse(o.body)]); return Promise.resolve({ ok: true }); } }, store: { raw: () => [] } };
  const c = { window: { AK: B, ALKYON_VERSION: '1.14.118' }, navigator: { userAgent: 'x' }, setTimeout: () => 0, console }; c.window.window = c.window;
  vm.createContext(c); vm.runInContext(rd('v4/lure.js'), c); return B;
}
test('γραμμή: μόνο μέρα/έκδοση/πλατφόρμα και 6 αριθμοί (διαφορά από την προηγούμενη αποστολή), με όρια· τίποτα νέο → τίποτα', () => {
  const B = mk({}, null, []);
  const r = B.lureUsageRow({ trips: 5, tripsLure: 3, changes: 900, fixes: 1, lockActs: 2, watchActs: 1 }, { trips: 4, changes: 100 }, '2026-12-02', '1.14.118', 'android');
  assert.deepEqual(Object.keys(r).sort(), ['app', 'changes', 'day', 'fixes', 'lock_acts', 'plat', 'trips', 'trips_lure', 'watch_acts']);
  assert.equal(r.trips, 1); assert.equal(r.changes, 500); assert.equal(r.trips_lure, 3);
  assert.equal(B.lureUsageRow({ trips: 2 }, { trips: 2 }, 'd', 'a', 'web'), null);
});
test('στέλνεται μόνο με «Βοήθησε την πρόγνωση» και λογαριασμό, μία φορά τη μέρα', async () => {
  let post = []; let st = { 'alkyon-lure-usage': { trips: 2, changes: 4 } };
  let B = mk(st, null, post); assert.equal(await B.lureUsageSend(), false); assert.equal(post.length, 0);
  st['alkyon-contrib'] = true; B = mk(st, null, post); assert.equal(await B.lureUsageSend(), false);
  B = mk(st, { uid: 'u' }, post); assert.equal(await B.lureUsageSend(), true);
  assert.equal(post.length, 1); assert.equal(post[0][0], 'lure_usage_daily'); assert.ok(!('user_id' in post[0][1]) && !('lat' in post[0][1]));
  assert.equal(await B.lureUsageSend(), false, 'δεύτερη φορά την ίδια μέρα: τίποτα'); assert.equal(post.length, 1);
});
test('κείμενα συναίνεσης/απορρήτου ΕΛ/EN και migration χωρίς στήλη ταυτότητας', () => {
  assert.ok(rd('v4/contrib.js').includes('μόνο αριθμοί για τα τεχνητά') && rd('v4/contrib.js').includes('only numbers about lures'));
  const p = rd('privacy.html'); assert.ok(p.includes('Lure usage numbers') && p.includes('Αριθμοί χρήσης τεχνητών'));
  const q = rd('sql/2026-12-02-lure-usage.sql').replace(/--.*$/gm, '').replace(/comment on table[^;]*;/i, ''); assert.ok(!/user_id|\blat\b|\blon\b/.test(q));
});
