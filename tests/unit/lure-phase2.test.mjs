/* lure-phase2 (29/11/2026): προτάσεις τεχνητού μόνο από προσωπικά δεδομένα. Ο βαθμός, οι ειδοποιήσεις του server, τα ανώνυμα δεδομένα και τα στιγμιότυπα δεν τις διαβάζουν. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';

const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('lure-phase2: score, alerts, Best Spots, ML snapshot and anonymous contributions never read the lure suggestions', () => {
  for (const f of ['forecast.js', 'score-core.js', 'score-config.js', 'personal.js', 'snapshot.js', 'quick-processor-index.ts', 'watch-index.ts', 'v4/bestspot.js', 'v4/alerts-view.js', 'v4/contrib.js', 'v4/trip-extra.js'])
    for (const k of ['lureSug', 'lure-sug', 'lureClr', 'lureTick', 'lureWorks']) assert.ok(!SRC(f).includes(k), f + ' must not use ' + k);
});
test('lure-phase2: anonymous contribution row has no clarity band, boat light or lure test marker', () => {
  const c = SRC('v4/contrib.js'); const row = c.slice(c.indexOf('function rowOf'), c.indexOf('function rowOf') + 4000);
  for (const k of ['.clr', '.lure.light', '.test', 'lit']) assert.ok(!row.includes(k), 'contrib row must not send ' + k);
});
test('lure-phase2: suggestions are labelled honestly (little data under 5 bites, common practice with source) and blend species ← group with K = 4', () => {
  const s = SRC('v4/lure-sug.js');
  assert.match(s, /var K=4, MIN_BITES=5/); assert.match(s, /λίγα δεδομένα/); assert.match(s, /Συνήθης πρακτική/); assert.match(s, /πηγή: /);
  assert.match(s, /\(o\.fish\+K\*\(rg\|\|0\)\)\/\(hr\+K\)/, 'blend formula'); assert.match(s, /PASSIVE_RE/); assert.match(s, /'spear'/);
  assert.match(s, /function quietNow/, 'no-bite and light alerts respect quiet hours');
});
test('lure-phase2: notification texts are in the translation table (notif-i18n), Greek and English', () => {
  const n = SRC('v4/notif-i18n.js');
  for (const k of ['′ χωρίς τσίμπημα. Δοκίμασε κάτι σε αντίθεση: ', 'Το φεγγάρι ανέβηκε.', 'άλλαξε το φως']) assert.ok(n.includes(k), k);
});
