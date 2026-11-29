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
test('spdepth-fb (29/11/2026): FishBase range kept for reference only; Latin names fixed; the four decided species keep the guide depth', () => {
  const D = spdepth();
  for (const [k, o] of Object.entries(D)) { if (k.endsWith(' sp.')) continue; assert.ok(Array.isArray(o.fb) && o.fb[1] > o.fb[0] && o.fb[0] >= 0, k + ' fb'); if (o.fbu) assert.ok(o.fbu[1] <= o.fb[1], k + ' fbu inside fb'); }
  assert.ok(D['sparisoma cretense'] && D['scyliorhinus canicula'] && !D['sparisome cretense'] && !D['schyliorhinus canicula'], 'Latin names fixed');
  assert.equal(D['helicolenus dactylopterus'].n, 'Σκορπιός βαθέων');
  const names = Object.values(D).map(o => o.n); assert.equal(new Set(names).size, names.length, 'Greek names unique');
  const J = x => JSON.stringify(x); assert.equal(J(D['sarda sarda'].d), '[0,50]'); assert.equal(J(D['spicara maena'].u), '[5,150]'); assert.equal(J(D['siganus rivulatus'].d), '[1,60]'); assert.equal(J(D['solea solea'].d), '[0,200]');
  assert.ok(!/\.fbu?\b/.test(SRC('v4/seafloor.js')), 'the map reads only the guide depth');
});
