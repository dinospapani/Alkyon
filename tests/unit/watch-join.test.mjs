/* watch-join (1/12/2026): Apple Watch και Wear OS μπαίνουν στην ενεργή έξοδο του κινητού, όπως το Garmin 1.12.27 (trip-one). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const WEAR = 'android/wear/src/main/java/com/alkyonfishing/app/wear/', IOS = 'ios/App/AlkyonWatch/';

test('watch-join Wear OS: pt joins the phone trip (same id/start), ptDone blocks re-join, tstart only with tv, refresh 5′ in trip / 2′ outside', () => {
  const e = SRC(WEAR + 'Engine.kt'), c = SRC(WEAR + 'Core.kt');
  assert.match(c, /fun join\(id: String, s: Long\) \{ begin\(\); tid = id/);
  assert.match(e, /optJSONObject\("pt"\)/); assert.match(e, /nowS\(\) - f\.optLong\("got", 0\) > 600/);
  assert.match(e, /id == P\.s\("ptDone"\)/); assert.match(e, /P\.setS\("ptDone", trip\.tid\)/);
  assert.match(e, /if \(pt == null && fc\?\.optInt\("tv", 0\) == 1\)/); assert.match(e, /put\("k", "tstart"\)/);
  assert.match(e, /if \(trip\.active\) 300 else 120/); assert.match(e, /"TripJoin"/);
  assert.match(e, /if \(!visible \|\| trip\.active/);
});
test('watch-join Apple Watch: same rules as Wear OS', () => {
  const e = SRC(IOS + 'Engine.swift'), c = SRC(IOS + 'Core.swift');
  assert.match(c, /func join\(_ id: String, _ s: Int\) \{ begin\(\); tid = id/);
  assert.match(e, /f\["pt"\] as\? JO/); assert.match(e, /nowS\(\) - \(ji\(f, "got"\) \?\? 0\) <= 600/);
  assert.match(e, /forKey: "ptDone"\) \?\? ""/); assert.match(e, /P\.ud\.set\(trip\.tid, forKey: "ptDone"\)/);
  assert.match(e, /if pt == nil, ji\(fc, "tv"\) == 1/); assert.match(e, /"k": "tstart"/);
  assert.match(e, /trip\.active \? 300 : 120/); assert.match(e, /"TripJoin"/);
  assert.match(e, /guard visible, !trip\.active/);
});
test('watch-join server: GET gives pt and tv, POST tstart exists (the watches rely on them)', () => {
  const w = SRC('watch-index.ts');
  assert.match(w, /pt: \{ id: tripId\(pt\.id\)/); assert.match(w, /tv: 1/); assert.match(w, /b\.kind === 'tstart'/);
  for (const f of [WEAR + 'S.kt', 'ios/App/AlkyonShared/Strings.swift']) assert.ok(SRC(f).includes('TripJoin'), f);
});
