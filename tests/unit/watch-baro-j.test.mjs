/* watch-baro-j (Dinos 9/12 17:43, brief claude/alkyon-watch-pos-baro-brief-2026-12-09.md, J): πίεση ρολογιού χωρίς καμία ρύθμιση χρήστη.
   Από το ρολόι μόνο οι αλλαγές σε κομμάτια χωρίς άλμα· επίπεδο από μοντέλο/σταθμό· κανένα υψόμετρο· παλιά σειρά άκυρη. Ο Δείκτης δεν αλλάζει. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const g = { navigator: {} }; vm.runInNewContext(SRC('v4/pdyn.js'), Object.assign(g, { window: g, globalThis: g }));
const P = g.AlkyonPdyn, H = 3600e3, Q = 900e3, T0 = Date.parse('2026-12-09T12:30:00Z');

test('segments: a step > 1.5 hPa in 15′ (car, stairs, lift, recalibration) or a gap > 45′ starts a new segment; segments never joined', () => {
  const pts = []; for (let k = 0; k < 12; k++) pts.push([T0 + k * Q, 1042 + (k >= 6 ? -7 : 0) + k * 0.02]);
  pts.push([T0 + 14 * Q, 1035.3]); pts.push([T0 + 15 * Q, 1035.3]);
  const s = P.wSegs(pts); assert.equal(s.length, 2, 'jump of 7 hPa cut; the 30′ gap is not a cut'); assert.equal(s[0].length, 6);
  const s2 = P.wSegs([[T0, 1019], [T0 + Q, 1019.1], [T0 + 2 * H, 1019.2], [T0 + 2 * H + Q, 1019.3]]); assert.equal(s2.length, 2, 'gap of > 45′');
});

test('anchor: watch change + station/model level → the station level (no altitude anywhere)', () => {
  const pts = []; for (let k = 0; k < 13; k++) pts.push([T0 - 3 * H + k * Q, 1042.2 - k * 0.1]);   /* +23 hPa, falls 1.2 hPa in 3 h */
  const model = [[T0 - 4 * H, 1019.6], [T0 - 3 * H, 1019.6], [T0 - 2 * H, 1019.2], [T0 - H, 1018.8], [T0, 1018.4], [T0 + H, 1018]];
  const a = P.wAnchor(pts, P.refFrom(model));
  assert.ok(Math.abs(a.pts[0][1] - 1019.6) < 0.2 && Math.abs(a.pts[12][1] - 1018.4) < 0.2, JSON.stringify([a.pts[0], a.pts[12]]));
  assert.ok(a.pts.every(q => q[1] < 1025), 'never at the +23 hPa level');
  const b = P.wAnchor(pts, P.refFrom(model, 0.6)); assert.ok(Math.abs(b.pts[0][1] - a.pts[0][1] - 0.6) < 0.05, 'station bias');
  assert.ok(!/0\.0065|5\.255|\balt\b/.test(SRC('v4/pdyn.js').slice(SRC('v4/pdyn.js').indexOf('watch-baro-j'), SRC('v4/pdyn.js').indexOf('/* ---------- μετρημένη τάση'))), 'no altitude in the phone logic');
});

test('replay of 6–9/12 (watch +23 hPa, Auto steps 7–9 hPa, METAR Q1019 NOSIG) → ~1019 with no false turns; measured trend «steady»', () => {
  const pts = [], steps = { 8: -7.0, 20: 9.0, 31: 2.6 }; let lv = 1042.2;
  for (let k = 0; k < 48; k++) { if (steps[k]) lv += steps[k]; pts.push([T0 - 12 * H + k * Q, Math.round((lv + 0.05 * Math.sin(k)) * 10) / 10]); }
  const model = []; for (let h = -14; h <= 2; h++) model.push([T0 + h * H, 1019.2]);
  const a = P.wAnchor(pts, P.refFrom(model));
  assert.ok(a.pts.every(q => Math.abs(q[1] - 1019.2) <= 0.3), 'all within 0.3 hPa of 1019: ' + Math.min(...a.pts.map(q => q[1])) + '…' + Math.max(...a.pts.map(q => q[1])));
  assert.equal(a.qa.segs, 4); assert.equal(a.pts.filter(q => q[2] === 1).length, 3, 'line breaks at the 3 jumps');
  const r = P.ptmOf({ wbaro: { pts, v: 2, src: 'garmin' } }, T0 - Q); assert.ok(r, 'trend from the last segment'); assert.equal(r.v, 'stable', JSON.stringify(r));
});

test('Garmin in «Auto» mode with a slow weather fall: the change is still seen (raw changes are not cut)', () => {
  const pts = []; for (let k = 0; k <= 16; k++) pts.push([T0 - 4 * H + k * Q, 1018.0 - k * 0.15]);   /* −0,6 hPa/h */
  assert.equal(P.wSegs(pts).length, 1);
  const r = P.ptmOf({ wbaro: { pts, v: 2, src: 'garmin' } }, T0); assert.equal(r.v, 'slow'); assert.ok(r.d3 <= -1.6 && r.d3 >= -2.0, String(r.d3));
});

test('invalid: watch series without v:2 (or inv) never counts: no trend, no pressure-wave tuning; phone series unaffected', () => {
  const pts = []; for (let k = 0; k <= 16; k++) pts.push([T0 - 4 * H + k * Q, 1042 - k * 0.3]);
  assert.equal(P.ptmOf({ wbaro: { pts } }, T0), null);
  assert.equal(P.ptmOf({ wbaro: { pts, v: 2, inv: 'alt2' } }, T0), null);
  assert.equal(P.ptmOf({ pbaro: { pts } }, T0).src, 'phone');
  assert.equal(P.ptmOf({ wbaro: { pts, v: 2, src: 'wearos' } }, T0).src, 'wearos');
  const pd = SRC('v4/pdyn.js'); assert.match(pd, /if\(wOk\(b\.wbaro\)\) wSegs\(b\.wbaro\.pts\)\.forEach/, 'tuning uses only valid watch segments');
  assert.match(pd, /function wFix\(\)/); assert.match(pd, /nb\.wbaro=Object\.assign\(\{\},w,\{inv:'alt2'\}\)/, 'marked, not deleted');
});

test('the Index / AlkyonScore / Best Spots do not read the watch series', () => {
  for (const f of ['score-core.js', 'score-config.js', 'forecast.js', 'v4/bestspot.js']) assert.ok(!SRC(f).includes('wbaro') && !SRC(f).includes('wAnchor'), f);
});

test('«What\'s new» 1.14.231 ΕΛ/EN, no user setting, version', () => {
  const Hh = SRC('v4/help.js'); assert.match(Hh, /\['1\.14\.231',\[T\('Πίεση ρολογιού/); assert.match(Hh, /Watch pressure/);
  assert.ok(!/βαθμονόμ|QNH|calibrat/i.test(Hh.slice(Hh.indexOf("['1.14.231'"), Hh.indexOf("['1.14.230'"))), 'nothing about calibration / QNH for users');
  const v = SRC('version.js').match(/ALKYON_VERSION='([\d.]+)'/)[1], n = v.split('.').map(Number); assert.ok(n[0] > 1 || n[1] > 14 || n[2] >= 231, v); assert.ok(SRC('v4/sw.js').includes("'alkyon4-" + v + "'"));
});
