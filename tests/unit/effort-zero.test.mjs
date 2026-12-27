/* effort-zero (6/12/2026, 1.14.153, Dinos 12:48 (α) / 12:51): έξοδοι χωρίς ψάρι = ώρες με μηδέν· «Χάθηκε» = τσιμπήματα· χαμένος εξοπλισμός χωριστά.
   Τρέχει το πραγματικό v4/effort.js σε Node vm. Ο έλεγχος στον browser: tests/run.py «effort-zero». */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const ver = s => s.split('.').map(Number), atLeast = (v, w) => { const a = ver(v), b = ver(w); for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i]; return true; };
const g = {}; vm.createContext(g); vm.runInContext(SRC('v4/spgroup.js') + '\n' + SRC('v4/effort.js'), g); const E = g.AlkyonEffort, H = 3600000, T0 = Date.parse('2026-12-05T05:00:00Z');
const trip = (sid, h, x) => Object.assign({ sid, startMs: T0, endMs: T0 + h * H }, x || {});
const bites = [{ trip: 'a', cnt: 3 }, { trip: 'a', miss: true }, { trip: 'a' }, { trip: 'z', miss: true }, { trip: 'n', gear: 'N1' }, { trip: 'a', deleted: true }];

test('trip with catches: hours, fish (cnt counts), lost = bites, tackle loss separate (not a bite)', () => {
  const x = E.info(trip('a', 4, { tkLoss: [{ t: T0 + H }] }), bites);
  assert.equal(x.h, 4); assert.equal(x.fish, 4); assert.equal(x.lost, 1); assert.equal(x.bites, 5); assert.equal(x.snag, 1); assert.equal(x.zero, false); assert.ok(x.ok);
});
test('trip without fish: «Δεν έπιασα τίποτα» = real zero hours; only «Χάθηκε» = still zero fish but bites; unanswered old trips count as zero', () => {
  assert.equal(E.info(trip('z0', 3, { fish0: 'none' }), bites).zero, true);
  const z = E.info(trip('z', 2), bites); assert.equal(z.zero, true); assert.equal(z.bites, 1); assert.ok(z.ok);
});
test('«Έπιασα, αλλά δεν θα τα γράψω» and «θα τα γράψω» without a fish are not counted (same rule as score-core session); nets are not effort hours', () => {
  assert.equal(E.info(trip('u', 3, { fish0: 'unlogged' }), bites).excl, true);
  assert.equal(E.info(trip('l', 3, { fish0: 'log' }), bites).excl, true);
  assert.equal(E.info(trip('a', 3, { fish0: 'log' }), bites).excl, false, 'log + fish logged later = counts');
  assert.equal(E.info(trip('g', 3, { gear: 'N1' }), bites).excl, true);
  assert.match(SRC('score-core.js'), /t\.fish0==='unlogged'\|\|\(t\.fish0==='log'&&!\(cnt>0\)\)/);
});
test('sum: fish per fishing hour includes zero trips; excluded and no-duration trips out; hour slots cover the trip', () => {
  const L = E.list([trip('a', 4), trip('z', 2), trip('u', 3, { fish0: 'unlogged' }), { sid: 'old', date: '2026-01-01' }], bites);
  const s = E.sum(L); assert.equal(s.trips, 2); assert.equal(s.h, 6); assert.equal(s.fish, 4); assert.equal(s.zero, 1); assert.equal(s.excl, 1); assert.equal(s.noH, 1);
  assert.equal(Math.round(s.fph * 100) / 100, 0.67); assert.equal(s.bph, 1);
  const sl = E.slots(E.info(trip('x', 2.5, { startMs: T0 + 30 * 60000, endMs: T0 + 3 * H }), [])); assert.deepEqual(JSON.parse(JSON.stringify(sl.map(q => Math.round(q.dh * 100) / 100))), [0.5, 1, 1]);
});
test('Stats KPI and line, trip «Activity» + answer card; What’s new 1.14.153; version; service worker', () => {
  const L = SRC('v4/log-view.js'); assert.match(L, /\[B\.num\(O\.fph,2\),T\('ψάρια ανά ώρα','catches per hour'\)\]/);   /* m-log-stats (δηλωμένη αλλαγή): η Σύνοψη βγαίνει από το effort.js summary */
  assert.match(L, /class:'effln',text:T\('Τσιμπήματα ανά ώρα: '/); assert.match(L, /T\('Έπιασες κάτι σε αυτή την έξοδο;'/); assert.match(L, /B\.tripZero\(t\.id,t\.sid,null,null,null\)/);
  const Hh = SRC('v4/help.js'); assert.match(Hh, /\['1\.14\.153',\[T\('Στατιστικά: τα «ψάρια ανά ώρα» είναι πλέον ψάρια ανά ώρα ψαρέματος/); assert.match(Hh, /catches per fishing hour/);
  const v = SRC('version.js').match(/ALKYON_VERSION='([\d.]+)'/)[1]; assert.ok(atLeast(v, '1.14.153'), v); assert.ok(SRC('v4/sw.js').includes("'alkyon4-" + v + "'")); assert.ok(SRC('v4/sw.js').includes("'effort.js'"));
  for (const f of ['score-core.js', 'score-config.js', 'forecast.js']) assert.ok(!/effort/.test(SRC(f)), f);
});
