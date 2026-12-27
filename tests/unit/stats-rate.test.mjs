/* stats-rate (6/12/2026, 1.14.154, Dinos 12:45 (3), 12:48 (δ), 12:51): ψάρια ανά ώρα ψαρέματος ανά συνθήκη και είδος, με φρένα.
   Τρέχουν τα πραγματικά v4/pdyn.js, cdyn.js, effort.js, rate.js σε Node vm. Ο έλεγχος στον browser: tests/run.py «stats-rate». */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const ver = s => s.split('.').map(Number), atLeast = (v, w) => { const a = ver(v), b = ver(w); for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i]; return true; };
const H = 3600000, T0 = Date.parse('2026-11-01T04:00:00Z');
const g = { AK: undefined }; vm.createContext(g); for (const f of ['v4/pdyn.js', 'v4/cdyn.js', 'v4/spgroup.js', 'v4/effort.js', 'v4/rate.js']) vm.runInContext(SRC(f), g);
g.AK = { biteMs: b => b._ms }; const R = g.AlkyonRate;
/* 8 έξοδοι των 3 ωρών: η 1η ώρα «πέφτει μετά από κορυφή», οι άλλες «σταθερή»· 2 ψάρια στην 1η ώρα, 0–1 στις άλλες */
const trips = [], bites = [];
for (let i = 0; i < 8; i++) { const a = T0 + i * 86400000; trips.push({ sid: 's' + i, startMs: a, endMs: a + 3 * H, hc: { v: 1, h: [0, 1, 2].map(k => ({ t: a + k * H, dh: 1, f: k === 0 ? 'fallPeak' : 'steady', w: k === 2 ? 16 : 6, mq: i % 4, mu: k === 1 ? 1 : 0, ws: 0 })) } });
  bites.push({ trip: 's' + i, species: 'Σαργός', _ms: a + 10 * 60000 }, { trip: 's' + i, species: i < 6 ? 'Λυθρίνι' : 'Σαργός', _ms: a + 40 * 60000 }); if (i % 2) bites.push({ trip: 's' + i, species: 'Σαργός', _ms: a + 2.5 * H }); }
trips.push({ sid: 'z', startMs: T0 - 86400000, endMs: T0 - 86400000 + 3 * H, hc: { v: 1, h: [0, 1, 2].map(k => ({ t: T0 - 86400000 + k * H, dh: 1, f: 'steady', w: 6 })) } });   /* χωρίς ψάρι: ώρες με 0 */
trips.push({ sid: 'u', startMs: T0, endMs: T0 + 5 * H, fish0: 'unlogged', hc: { v: 1, h: [{ t: T0, dh: 5, f: 'steady' }] } });

test('rate per condition = fish in those hours / those hours; zero-catch trips are in the hours, «not logged» trips are not', () => {
  const t = R.table(trips, bites); assert.equal(t.all.trips, 9); assert.equal(t.all.h, 27); assert.equal(t.all.fish, 20); assert.ok(t.ok);
  const fp = t.dims.press.fallPeak, sd = t.dims.press.steady; assert.equal(fp.h, 8); assert.equal(fp.fish, 16); assert.equal(sd.h, 19); assert.equal(sd.fish, 4);
  assert.equal(t.dims.wind[2].h, 8); assert.equal(t.dims.mup[1].h, 8);
});
test('brakes as personal.js: shrink with 4 virtual hours towards the average; < 2 h hidden; «few» under 5 fish or 5 h; card needs 15 h, 6 trips, 10 fish', () => {
  const t = R.table(trips, bites), b = R.bins(t, 'press'), fp = b.find(x => x.k === 'fallPeak'), avg = 20 / 27;
  assert.equal(Math.round(fp.s * 1000), Math.round((16 + 4 * avg) / (8 + 4) * 1000)); assert.ok(fp.x > 1.15 && fp.r === 2);
  assert.equal(R.K, 4); assert.deepEqual(JSON.parse(JSON.stringify(R.NEED)), { hours: 15, sessions: 6, catches: 10 }); assert.match(SRC('personal.js'), /K=4;/); assert.match(SRC('personal.js'), /const NEED=\{hours:15,sessions:6,catches:10\};/);
  assert.equal(R.table(trips.slice(0, 3), bites).ok, false);
  const one = R.bins({ rate: 1, dims: { x: { a: { h: 1.5, fish: 9 }, b: { h: 3, fish: 4 } } } }, 'x'); assert.equal(one.length, 1); assert.equal(one[0].few, true);
});
test('per species: only species with ≥ 12 catches; numerator = that species, hours = all fishing hours', () => {
  const t = R.table(trips, bites); assert.deepEqual(JSON.parse(JSON.stringify(t.species)), ['Σαργός']);
  const s = R.table(trips, bites, 'Σαργός'); assert.equal(s.all.h, 27); assert.equal(s.all.fish, 14);
});
test('hour conditions from the same hourly series (pdyn/cdyn): pressure form, wind, shift, water 24 h, current, moon', () => {
  const S = { t: [], pressure_msl: [], wind_speed_10m: [], wind_direction_10m: [], sea_surface_temperature: [], ocean_current_velocity: [], ocean_current_direction: [] };
  for (let k = -30; k <= 4; k++) { S.t.push(T0 + k * H); S.pressure_msl.push(1013 + g.AlkyonPdyn.s2(T0 + k * H, 35, 33)); S.wind_speed_10m.push(9); S.wind_direction_10m.push(90); S.sea_surface_temperature.push(21 + k * 0.02); S.ocean_current_velocity.push(0.9); S.ocean_current_direction.push(45); }
  const hc = R.hcOf(S, [{ t: T0, dh: 1 }, { t: T0 + H, dh: 0.5 }], 35, 33); assert.equal(hc.v, 1); assert.equal(hc.h.length, 2);
  const c = hc.h[0]; assert.equal(c.f, 'steady'); assert.equal(c.w, 9); assert.equal(c.ws, 0); assert.equal(c.s24, 0.5); assert.ok(c.c > 0.4 && c.c < 0.6); assert.ok(c.mq >= 0 && c.mq <= 3);
  assert.equal(R.cls('sst', c), 2); assert.equal(R.cls('wind', c), 1); assert.equal(R.cls('cur', c), 1); assert.equal(R.hcOf(null, []).na, 1);
});
test('Stats card + Forecast tip + pressure counts replaced by rate (12:45, 3); What’s new 1.14.154; version; sw; Index untouched', () => {
  const L = SRC('v4/log-view.js'); assert.match(L, /B\.rateCard\(ts,S\(\)\.raw\('bites'\),window\.spKeyB\|\|null,window\.dataNameB\|\|null\)/); assert.ok(!/bars\(c,PD\.FORMS/.test(L), 'no plain counts of pressure forms');
  assert.match(SRC('v4/forecast-view.js'), /B\.rateTip\?B\.rateTip\('press',pf\.form\):''/);
  const Hh = SRC('v4/help.js'); assert.match(Hh, /\['1\.14\.154',\[T\('Ημερολόγιο › Στατιστικά › νέα κάρτα «Ψάρια ανά ώρα ψαρέματος»/); assert.match(Hh, /Catches per fishing hour/);
  const v = SRC('version.js').match(/ALKYON_VERSION='([\d.]+)'/)[1]; assert.ok(atLeast(v, '1.14.154'), v); assert.ok(SRC('v4/sw.js').includes("'alkyon4-" + v + "'")); assert.ok(SRC('v4/sw.js').includes("'rate.js'"));
  for (const f of ['score-core.js', 'score-config.js', 'forecast.js', 'personal.js']) assert.ok(!/AlkyonRate|rateCard|\bhc\.h\b/.test(SRC(f)), f);
  assert.match(SRC('v4/rate.js'), /if\(!navigator\.webdriver\) tm=setTimeout\(step,60000\);/);
});
