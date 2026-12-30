/* m-admin-cond (30/12/2026, Dinos 17:31 «Ναι»): σελίδα διαχειριστών «Συνθήκες ψαριών (όλοι οι testers)».
   Λέξεις αντί για 0/1, σκέτη διαίρεση (0 ψάρια = 0, όχι 0,13), κεφαλόποδα έξω όπως στα Στατιστικά, οι έξοδοι χωρίς sid χωριστά. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), H = 3600000, T0 = Date.UTC(2026, 9, 5, 5);
function app() { const ms = b => Date.parse(b.date + 'T' + b.time + ':00Z') - (typeof b.tz === 'number' ? b.tz : 0) * 60000;
  const g = { AK: { h: () => ({}), T: a => a, biteMs: ms } }; g.window = g; g.globalThis = g; vm.createContext(g);
  ['v4/spgroup.js', 'v4/effort.js', 'v4/rate.js', 'v4/admin-cond.js'].forEach(f => vm.runInContext(SRC(f), g)); return g; }
const hc = (a, n, x) => ({ v: 1, h: Array.from({ length: n }, (_, i) => ({ t: a + i * H, dh: 1, w: 5, f: 'steady' })), ...x });
const trip = (u, id, a, n, x) => ({ u, id, startMs: a, endMs: a + n * H, hc: hc(a, n), ...x });
const fish = (u, id, time, x) => ({ u, id, date: '2026-10-05', time, species: 'Σαργός', lat: 35, lon: 33, ...x });
const table = (g, ts, bs) => { const J = g.AK.adminCond._joined(ts, bs), E = g.AlkyonEffort; return { J, t: g.AlkyonRate.table(J.trips, J.bites, null, null, b => !E.isCeph(b)) }; };

test('trips without sid (added afterwards, around the catches) are kept apart, never in the average; server data untouched', () => {
  const g = app(), ts = [trip('a', 't1', T0, 2), trip('a', 't2', T0 + 9 * H, 2, { sid: 's2' })], bs = [fish('a', 'b1', '05:30')], was = JSON.stringify([ts, bs]);
  const { J, t } = table(g, ts, bs); assert.equal(t.all.h, 2); assert.equal(t.all.fish, 0); assert.equal(J.old.length, 1); assert.equal(J.trips.length, 1); assert.equal(JSON.stringify([ts, bs]), was);
});
test('never to another tester’s trip, never to two trips, nearest one wins', () => {
  const g = app(), ts = [trip('a', 't1', T0, 2, { sid: 's1' }), trip('b', 't2', T0, 2, { sid: 's2' }), trip('a', 't3', T0 + 2 * H, 2, { sid: 's3' })];
  const { J, t } = table(g, ts, [fish('b', 'b1', '05:30'), fish('a', 'b2', '07:04'), fish('c', 'b3', '05:30')]);
  assert.deepEqual(J.bites.map(b => b.trip), ['b|t2', 'a|t3', null]); assert.equal(t.all.fish, 2);
});
test('b.trip whose trip is missing: in none; more than 10′ away or without a time: in none', () => {
  const g = app(), { J } = table(g, [trip('a', 't1', T0, 2, { sid: 's1' })], [fish('a', 'b1', '05:30', { trip: 'gone' }), fish('a', 'b2', '07:11'), fish('a', 'b3', ''), fish('a', 'b4', '07:10'), fish('a', 'b5', '03:00', { trip: 's1' })]);
  assert.deepEqual(J.bites.map(b => b.trip), [null, null, null, 'a|t1', 'a|t1']);
});
test('same ids in two accounts and the same trip from phone and watch count once', () => {
  const g = app(), ts = [trip('a', 't1', T0, 2, { sid: 's1' }), trip('a', 'w1', T0, 2, { sid: 's1' }), trip('b', 't1', T0, 2, { sid: 's1' })];
  const { t } = table(g, ts, [fish('a', 'b1', '05:30', { trip: 's1' }), fish('b', 'b1', '05:30', { trip: 's1' })]);
  assert.equal(t.all.h, 4); assert.equal(t.all.fish, 2);
  const w = trip('a', 'w1', T0, 2, { sid: 's1' }); delete w.hc;   /* του ρολογιού, χωρίς συνθήκες, ήρθε πρώτη· το ψάρι δείχνει στο δικό της id */
  const r = table(g, [w, trip('a', 't1', T0, 2, { sid: 's1' })], [fish('a', 'b1', '05:30', { trip: 'w1' })]).t; assert.equal(r.all.h, 2); assert.equal(r.all.fish, 1);
});
test('a trip that says it has fish but none arrived is not a false zero; a real zero counts', () => {
  const g = app(); assert.equal(table(g, [trip('a', 't1', T0, 2, { sid: 's1', count: 5 })], []).t.all.h, 0); assert.equal(table(g, [trip('a', 't1', T0, 2, { sid: 's1', count: 0 })], []).t.all.h, 2);
});
test('no fish and no answer: still a zero, but counted apart so that the page says it; “nothing caught” is a known zero', () => {
  const g = app(), ts = [trip('a', 't1', T0, 2, { sid: 's1' }), trip('a', 't2', T0 + 9 * H, 3, { sid: 's2', fish0: 'none' }), trip('a', 't3', T0 + 20 * H, 1, { sid: 's3' })];
  const { J, t } = table(g, ts, [fish('a', 'b1', '05:30', { trip: 's1' })]), o = g.AK.adminCond._totals(J.trips, J.bites, g.AlkyonEffort);
  assert.equal(t.all.h, 6); assert.equal(o.unk, 1); assert.equal(o.unkH, 1);
});
test('squid, cuttlefish and octopus are out of the rate, their hours count', () => {
  const g = app(), { t } = table(g, [trip('a', 't1', T0, 2, { sid: 's1' })], [fish('a', 'b1', '05:30', { trip: 's1', species: 'European squid', cnt: 9 }), fish('a', 'b2', '05:40', { trip: 's1' })]);
  assert.equal(t.all.fish, 1); assert.equal(t.all.h, 2);
});
test('page: words of the Logbook stats, plain numbers, no smoothed value, no bars or “Hint”', () => {
  const A = SRC('v4/admin-cond.js'); assert.match(A, /lab:RT\.lab\(dim,k\)/); assert.match(A, /\{plain:1\}/); assert.ok(!/RT\.bins\(/.test(A)); assert.match(A, /keep=function\(b\)\{ return !E\.isCeph\(b\); \}/); assert.match(SRC('v4/rate.js'), /API\.lab=LBL;/);
});
