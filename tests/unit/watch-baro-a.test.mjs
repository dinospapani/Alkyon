/* watch-baro-a 1.14.240 (Dinos 10/12 07:27 «Πάμε με την Α», brief claude/alkyon-watch-baro-steps-brief-2026-12-10.md):
   πίεση ρολογιού μόνο μέσα σε έξοδο (±15′), server μόνο raw:1, λειασμένη γραμμή, κόψιμο μονής ακίδας > 2 hPa. Δείκτης/βάρη/ML ίδια. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const H = 3600e3, Q = 900e3, T0 = Date.parse('2026-12-10T10:00:00Z');
function load(trips, safe) {
  const g = { navigator: {} };
  g.AK = { store: { raw: k => k === 'trips' ? trips : [] }, ls: { get: (k, d) => k === 'alkyon-safe' ? (safe || d) : d } };
  vm.runInNewContext(SRC('v4/pdyn.js'), Object.assign(g, { window: g, globalThis: g })); return g.AlkyonPdyn;
}
const trip = { startMs: T0 - 4 * H, endMs: T0 }, pts = [];
for (let k = -32; k <= 8; k++) pts.push([T0 + k * Q, 1019 - k * 0.05]);   /* 8 ώρες: 4 πριν/μέσα στην έξοδο, 2 μετά */

test('out-of-trip points are dropped (±15′ margin); an active trip counts until now', () => {
  const P = load([trip]); const a = P.tripOnly(pts);
  assert.ok(a.every(q => q[0] >= trip.startMs - 15 * 60e3 && q[0] <= trip.endMs + 15 * 60e3)); assert.equal(a.length, 19);
  assert.equal(load([]).tripOnly(pts).length, 0, 'no trip → no watch line');
  assert.equal(load([Object.assign({}, trip, { deleted: 1 })]).tripOnly(pts).length, 0, 'deleted trip does not count');
  assert.ok(load([], { active: true, start: T0 - H }).tripOnly(pts).length >= 5, 'active trip');
});

test('measured trend (ptm) uses only in-trip watch points; no trip → no measured trend from the watch', () => {
  const b = { wbaro: { pts, v: 2, src: 'garmin' } };
  assert.ok(load([trip]).ptmOf(b, T0 - Q)); assert.equal(load([]).ptmOf(b, T0 - Q), null);
});

test('single-point spike > 2 hPa (−3 hPa) is removed; a real step (2 points) and a 1.5 hPa wobble stay', () => {
  const P = load([trip]), s = [[T0, 1019], [T0 + Q, 1019.1], [T0 + 2 * Q, 1016.1], [T0 + 3 * Q, 1019.2], [T0 + 4 * Q, 1019.2]];
  assert.equal(P.despike(s).length, 4); assert.ok(!P.despike(s).some(q => q[1] < 1018));
  assert.equal(P.despike([[T0, 1019], [T0 + Q, 1017.5], [T0 + 2 * Q, 1019]]).length, 3, '1.5 hPa kept');
  assert.equal(P.despike([[T0, 1019], [T0 + Q, 1016], [T0 + 2 * Q, 1016], [T0 + 3 * Q, 1016]]).length, 4, 'step kept');
});

test('1018.9/1019.9 alternating series (1 hPa resolution) → smoothed line with no vertical steps ≥ 0.5 hPa', () => {
  const P = load([trip]), s = []; for (let k = 0; k < 16; k++) s.push([T0 - 4 * H + k * Q, k % 3 === 0 ? 1019.9 : 1018.9]);
  const m = P.smoothLine(s); for (let i = 1; i < m.length; i++) assert.ok(Math.abs(m[i][1] - m[i - 1][1]) < 0.5, JSON.stringify(m));
  assert.ok(/PD\.smoothLine\(/.test(SRC('v4/forecast-view.js')) && /PD\.tripOnly\(a\)/.test(SRC('v4/forecast-view.js')), 'chart line (wbPick) uses trip filter + smoothing');
});

test('server: baro stored only with raw:1, otherwise 200 skip (no 4xx); edge copy in sync; watches send raw:1', () => {
  for (const f of ['watch-index.ts', 'watch-edge-index.ts']) assert.ok(/if \(\+b\.raw !== 1\) return J\(\{ ok: 1, n: 0, skip: 'notrip' \}\)/.test(SRC(f)), f);
  assert.ok(/put\("raw", 1\)/.test(SRC('android/wear/src/main/java/com/alkyonfishing/app/wear/Core.kt')));
  assert.ok(/"raw": 1\]/.test(SRC('ios/App/AlkyonWatch/Core.swift')));
});

test('index, weights and ML untouched', () => {
  for (const f of ['v4/score.js', 'v4/weights.js']) if (fs.existsSync(path.join(ROOT, f))) assert.ok(!/watch-baro-a/.test(SRC(f)), f);
});
