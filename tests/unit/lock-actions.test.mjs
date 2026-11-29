/* lock-actions (29/11/2026, θέλει έγκριση πριν από store): κουμπιά «Ψάρι» / «Άλλαξα» στην ειδοποίηση εξόδου. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const A = 'android/app/src/main/java/com/alkyonfishing/app/';

test('lock-actions Android: the trip service notification gets the two actions, handled by a non-exported receiver that only queues locally', () => {
  const s = SRC(A + 'AlkTripService.java'), r = SRC(A + 'AlkActReceiver.java'), p = SRC(A + 'AlkTripPlugin.java'), m = SRC('android/app/src/main/AndroidManifest.xml');
  assert.match(s, /addActions\(this, b\)/); assert.match(s, /PendingIntent\.getBroadcast\(c, 41/); assert.match(s, /FLAG_IMMUTABLE/);
  assert.match(m, /<receiver android:name="\.AlkActReceiver" android:exported="false" \/>/);
  assert.ok(!/HttpURLConnection|URL\(/.test(r), 'the receiver sends nothing over the network');
  assert.match(p, /public void label\(/); assert.match(p, /public void actions\(/); assert.match(p, /notifyListeners\("tripAction"/);
});
test('lock-actions: the web app has no new lock-screen code paths in the score, contributions or server', () => {
  for (const f of ['forecast.js', 'score-core.js', 'v4/contrib.js', 'quick-processor-index.ts']) assert.ok(!SRC(f).includes('lockAct'), f);
  assert.match(SRC('v4/lock-actions.js'), /ΘΕΛΕΙ ΕΓΚΡΙΣΗ/);
});
