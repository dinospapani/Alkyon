/* species-spots (29/11/2026): σημεία ανά είδος και πιθανός βιότοπος. Ο βαθμός, ο βαθμός τόπου των Καλύτερων σημείων και το SPKB δεν αλλάζουν. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('species-spots: score, server alerts, SPKB and ML never read the habitat layer', () => {
  for (const f of ['forecast.js', 'score-core.js', 'score-config.js', 'knowledge.js', 'personal.js', 'snapshot.js', 'quick-processor-index.ts', 'watch-index.ts', 'v4/contrib.js'])
    for (const k of ['spHab', 'habRange', 'bsSpNote', 'speciesSpots', 'fishableToday', 'sptags']) assert.ok(!SRC(f).includes(k), f + ' must not use ' + k);
  assert.ok(!/SPKB\s*(\.push|\[[^\]]*\]\s*=|=)/.test(SRC('v4/species-spots.js')), 'species-spots.js only reads SPKB');
});
test('species-spots: Best Spots place score and ranking are untouched (notes only, outside score())', () => {
  const s = SRC('v4/bestspot.js'), sc = s.slice(s.indexOf('function score('), s.indexOf('function detail('));
  for (const k of ['bsSpNote', 'bsForWhich', 'alkyon-v4-bssp']) assert.ok(!sc.includes(k), 'score() must not use ' + k);
});
test('species-spots: no new external data source (only the existing Open-Meteo forecast/marine APIs)', () => {
  const urls = [...new Set((SRC('v4/species-spots.js').match(/https?:\/\/[^'"\s?)]+/g) || []))].sort();
  assert.deepEqual(urls, ['https://api.open-meteo.com/v1/forecast', 'https://marine-api.open-meteo.com/v1/marine']);
  for (const k of ['emodnet-seabedhabitats', 'humanactivities', 'posidonia']) assert.ok(!SRC('v4/species-spots.js').toLowerCase().includes(k), k);
});
test('species-spots: habitat is never called «fish here»; fishable-today only compares with the user’s own limits (no automatic cap)', () => {
  const s = SRC('v4/species-spots.js');
  assert.match(s, /Δεν σημαίνει «ψάρια εδώ»/); assert.match(s, /B\.limits/); assert.match(s, /Η απόφαση είναι δική σου/);
  assert.ok(!/safe\s*=\s*false|\.safe=false/.test(s), 'no hidden penalty/cap');
});
