/* watch-lure (29/11/2026, θέλει έγκριση/deploy/upload): «Άλλαξα» από το ρολόι και τεχνητό στο νερό στο ρολόι. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('watch-lure server: kind lure writes a private wact record for the same user; GET shows the phone’s own lure line; the edge copy is regenerated', () => {
  const w = SRC('watch-index.ts'), e = SRC('watch-edge-index.ts');
  assert.match(w, /if \(b\.kind === 'lure'\)/); assert.match(w, /kind: 'wact'/); assert.match(w, /lw: \{ n:/);
  assert.ok(e.includes("kind: 'wact'"), 'watch-edge-index.ts must be rebuilt with build_edge.py');
});
test('watch-lure privacy: friends never get wact records or the lure line (friend policies list bites/spots only)', () => {
  const f = SRC('sql/2026-11-28-stage2-friends.sql');
  assert.ok(!/wact|alkyon-lure-watch/.test(f));
  assert.ok(!SRC('v4/contrib.js').includes('lure-watch'));
});
test('watch-lure apps: Apple Watch and Wear OS have «Changed lure» that queues kind lure; strings come from the generator', () => {
  assert.match(SRC('ios/App/AlkyonWatch/Engine.swift'), /"k": "lure"/); assert.match(SRC('ios/App/AlkyonWatch/Menus.swift'), /e\.logLure\(\)/);
  assert.match(SRC('android/wear/src/main/java/com/alkyonfishing/app/wear/Engine.kt'), /put\("k", "lure"\)/); assert.match(SRC('android/wear/src/main/java/com/alkyonfishing/app/wear/ui/Menus.kt'), /E\.logLure\(\)/);
  for (const f of ['ios/App/AlkyonShared/Strings.swift', 'android/wear/src/main/java/com/alkyonfishing/app/wear/S.kt']) assert.ok(SRC(f).includes('LureChg'), f);
});
