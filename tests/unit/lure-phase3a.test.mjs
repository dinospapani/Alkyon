/* lure-phase3a (29/11/2026): προχωρημένα τεχνητά χωρίς server/native. Τίποτα δεν πάει σε server της εφαρμογής, στα ανώνυμα δεδομένα ή στον βαθμό. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('lure-phase3a: no app server, no contributions, no snapshots; the only network call is the existing AI recognition with the user\'s own key', () => {
  const s = SRC('v4/lure-adv.js');
  for (const k of ['supabase', 'SUPA', 'contrib', 'trip_snaps', 'cloud.rest', 'functions/v1']) assert.ok(!s.includes(k), 'lure-adv.js must not use ' + k);
  const urls = s.match(/https?:\/\/[^'"\s)]+/g) || []; assert.deepEqual([...new Set(urls)], ['https://api.anthropic.com/v1/messages']);
  assert.match(s, /alkyon-akey/); assert.match(s, /γράφεται μόνο αν πατήσεις «Ναι»/);
});
test('lure-phase3a: score, server alerts and Best Spots never read the advanced lure features', () => {
  for (const f of ['forecast.js', 'score-core.js', 'personal.js', 'quick-processor-index.ts', 'watch-index.ts', 'v4/bestspot.js', 'v4/contrib.js', 'snapshot.js'])
    for (const k of ['lureAdv', 'lure-adv', 'squidArrival', 'lureVoice', 'lureSink']) assert.ok(!SRC(f).includes(k), f + ' must not use ' + k);
});
/* watch-lure (29/11/2026): ο έλεγχος «καμία αλλαγή ρολογιού σε αυτό το branch» ίσχυε μόνο για το lure-phase3a· τα κουμπιά οθόνης κλειδώματος
   και το ρολόι ζουν στα χωριστά branches lock-actions / watch-lure (θέλουν έγκριση). Εδώ ελέγχεται ότι το lure-adv.js δεν τα αγγίζει. */
test('lure-phase3a: lure-adv.js itself adds no lock-screen or watch code (those live in lock-actions / watch-lure, which need approval)', () => {
  const s = SRC('v4/lure-adv.js'); for (const k of ['AKN', 'LocalNotifications', 'kind:\'lure\'', 'wact', 'AlkTrip']) assert.ok(!s.includes(k), k);
  assert.ok(!SRC('native.js').includes('lureChange'));
});
