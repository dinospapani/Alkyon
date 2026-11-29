/* depth-list (29/11/2026): η λίστα της «Ζώνης βάθους» μεγαλώνει από χωριστό πίνακα (spdepth.js). Ο βαθμός πρέπει να μένει ΑΚΡΙΒΩΣ ίδιος. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
import { loadNew, plain, fakeMeteo } from './score-load.mjs';

const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const NOW = '2026-11-09T04:00:00Z';
function spdepth() { const c = vm.createContext({ window: {} }); vm.runInContext(SRC('spdepth.js'), c); return c.window.SPDEPTH; }

test('depth-list: SPDEPTH has the Cyprus guide species with depth, each with the guide phrase as source; SPKB is not touched', () => {
  const D = spdepth(), ks = Object.keys(D); assert.ok(ks.length >= 85, 'at least 85 species: ' + ks.length);
  for (const k of ks) { const o = D[k], d = o.u || o.d; assert.ok(o.n && d && d[1] > d[0] && d[0] >= 0, k); assert.equal(o.s, 'cy100'); assert.ok(o.q && /μέτρ|μ\b/.test(o.q), k + ' phrase'); if (o.u && o.d) assert.ok(o.u[0] >= o.d[0] && o.u[1] <= o.d[1], k + ' usual inside full'); }
  for (const f of ['knowledge.js', 'forecast.js', 'score-core.js', 'score-config.js', 'v4/alerts-view.js', 'v4/contrib.js']) assert.ok(!SRC(f).includes('SPDEPTH'), f + ' must not read SPDEPTH');
});
test('depth-list: with SPDEPTH present the score (getForecast, all hours) is exactly the same', async () => {
  const run = async extra => { const U = loadNew({ now: NOW, storage: { 'alkyon-fprof': 'boat' }, extra }); const fc = await U.PF.getForecast(34.66, 33.04, fakeMeteo(321, { holes: true }), { days: 3 }); return plain(fc.days.map(d => [d.date, d.best, d.win, d.bite, d.hours.map(h => [h.hr, h.score, h.bite])])); };
  const a = await run({}), b = await run({ SPDEPTH: spdepth() }); assert.deepStrictEqual(b, a);
});
