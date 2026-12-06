/* replay-time (6/12/2026, 1.14.143, παρτίδα σημείο 1): στην «Επανάληψη εξόδου» η βάρκα και τα ψάρια πάνε με τον ΙΔΙΟ άξονα χρόνου.
   Πριν: η βάρκα με την απόσταση (f × συνολικά μέτρα), τα ψάρια με την ώρα → μετά από μεγάλη στάση το ψάρι εμφανιζόταν μακριά από τη βάρκα.
   Εδώ τρέχουν οι πραγματικές συναρτήσεις του v4/trip.js (trackTimes) και του v4/map-view.js (rpKnots, rpDist, rpFrac) σε Node vm. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const ver = s => s.split('.').map(Number), atLeast = (v, w) => { const a = ver(v), b = ver(w); for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i]; return true; };
const TRIP = rd('v4/trip.js'), MAP = rd('v4/map-view.js');
/* η πηγή μιας function (ως το κλείσιμο της αγκύλης της) */
function fn(src, name) { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name); let d = 0, j = src.indexOf('{', i);
  for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}') { d--; if (!d) return src.slice(i, j + 1); } } throw new Error(name); }
const ctx = vm.createContext({});
vm.runInContext(['var STOP_R=25, STOP_MS=120000;', fn(TRIP, 'dist'), fn(TRIP, 'simplify'), fn(TRIP, 'dwell'), fn(TRIP, 'trackTimes'),
  fn(MAP, 'rpKnots'), fn(MAP, 'rpDist'), fn(MAP, 'rpFrac')].join('\n'), ctx);
const { dist, simplify, dwell, trackTimes, rpKnots, rpDist, rpFrac } = ctx;

/* έξοδος: 10′ κίνηση ανατολικά (~1 km), ΣΤΑΣΗ 60′ (ψάρι στη μέση της στάσης), μετά 5′ γρήγορα άλλα ~2 km (ψάρι στο τέλος) */
const ST = Date.parse('2026-12-06T06:00:00Z');
function makeRaw() { const raw = []; let t = ST;
  for (let i = 0; i <= 10; i++) { raw.push([34.7, 33.0 + i * 0.0011, t, 5]); t += 60000; }           /* 0–10′: 0 → ~1 km */
  const sx = 33.0 + 10 * 0.0011; for (let i = 0; i < 60; i++) { raw.push([34.7 + (i % 3) * 0.00003, sx + (i % 2) * 0.00003, t, 5]); t += 60000; }   /* 11–70′: στάση (τρέμουλο GPS) */
  for (let i = 1; i <= 5; i++) { raw.push([34.7 + i * 0.0036, sx, t, 5]); t += 60000; }              /* 71–75′: βόρεια ~2 km */
  return raw; }

test('replay-time: trackTimes gives one time per saved point, monotonic, and the departure time of the stop', () => {
  const raw = makeRaw(), dw = dwell(raw); assert.ok(dw.stops >= 1, 'the stop is found');
  const tr = simplify(dw.pts, 6), tm = trackTimes(dw.pts, tr, raw, ST);
  assert.ok(tm && tm.t.length === tr.length, 'same length as the track');
  for (let i = 1; i < tm.t.length; i++) assert.ok(tm.t[i] >= tm.t[i - 1], 'monotonic');
  assert.ok(tm.w && Object.keys(tm.w).length >= 1, 'stop departure recorded');
  const k = +Object.keys(tm.w)[0]; assert.ok(tm.w[k] - tm.t[k] >= 55 * 60, 'the stop lasts ~60′ (' + (tm.w[k] - tm.t[k]) + ' s)');
});

test('replay-time: each catch appears where the boat is (long stop, then fast movement)', () => {
  const raw = makeRaw(), dw = dwell(raw), tr = simplify(dw.pts, 6), tm = trackTimes(dw.pts, tr, raw, ST);
  const track = tr.map(p => [+p[0].toFixed(5), +p[1].toFixed(5)]), seg = [0]; let tot = 0;
  for (let i = 1; i < track.length; i++) { tot += dist(track[i - 1], track[i]); seg.push(tot); }
  const t0 = ST, t1 = raw[raw.length - 1][2], K = rpKnots({ trackT: tm.t, trackW: tm.w }, seg, t0, t1);
  assert.ok(K, 'knots built');
  const posAt = ms => { const d = rpDist(K, ms); let i = 1; while (i < seg.length - 1 && seg[i] < d) i++; const a = seg[i - 1], b = seg[i], k = b > a ? (d - a) / (b - a) : 0;
    return [track[i - 1][0] + (track[i][0] - track[i - 1][0]) * k, track[i - 1][1] + (track[i][1] - track[i - 1][1]) * k]; };
  /* ψάρι 1: 40′ (μέσα στη στάση) · ψάρι 2: 75′ (τέλος) · ψάρι 3: 5′ (στη μέση της πρώτης κίνησης) */
  for (const [ms, where] of [[ST + 40 * 60000, raw[40]], [t1, raw[raw.length - 1]], [ST + 5 * 60000, raw[5]]]) {
    const p = posAt(ms), d = dist(p, where);
    assert.ok(d < 80, 'boat within 80 m of the catch at ' + new Date(ms).toISOString() + ' (' + Math.round(d) + ' m)');
  }
  /* ο ΠΑΛΙΟΣ τρόπος (απόσταση) θα έβαζε τη βάρκα στη μέση της στάσης ~>1 km μακριά */
  const f = (40 * 60000) / (t1 - t0), dOld = f * tot; let i = 1; while (i < seg.length - 1 && seg[i] < dOld) i++;
  assert.ok(dOld > seg[1] + 500 || dist(track[i], raw[40]) > 500, 'the old distance-based position was far from the catch');
  /* rpFrac: ένα ψάρι χωρίς ώρα στο σημείο της στάσης → εμφανίζεται όταν η βάρκα ΦΤΑΝΕΙ στη στάση */
  const kStop = +Object.keys(tm.w)[0], fr = rpFrac(K, seg[kStop], t0, t1);
  assert.ok(Math.abs(t0 + fr * (t1 - t0) - (t0 + tm.t[kStop] * 1000)) < 1000);
});

test('replay-time: old trips (no trackT) or bad times → no knots (fallback: catches appear when the boat passes their spot)', () => {
  const seg = [0, 100, 200];
  assert.equal(rpKnots({}, seg, ST, ST + 3600e3), null);
  assert.equal(rpKnots({ trackT: [0, 10] }, seg, ST, ST + 3600e3), null, 'length mismatch');
  assert.equal(rpKnots({ trackT: [0, 20, 10] }, seg, ST, ST + 3600e3), null, 'going back in time');
  assert.equal(rpKnots({ trackT: [0, 10, 20] }, seg, null, null), null, 'no start/end');
  assert.equal(trackTimes([], [[1, 2], [3, 4]], [], ST), null, 'points without time → nothing saved');
  assert.match(MAP, /x\.f=K\?rpFrac\(K,seg\[bi\],t0,t1\):\(tot\?seg\[bi\]\/tot:0\)/);
  assert.match(MAP, /return \{b:b,f:K&&m!=null\?/, 'catch times are used only when the boat also moves by time');
});

test('replay-time: the trip record keeps trackT/trackW; the track itself stays [lat,lon]', () => {
  assert.match(TRIP, /if\(tk\.trackT\)\{ rec\.trackT=tk\.trackT; if\(tk\.trackW\) rec\.trackW=tk\.trackW; \}/);
  assert.match(TRIP, /track:tr\.map\(function\(p\)\{ return \[\+p\[0\]\.toFixed\(5\),\+p\[1\]\.toFixed\(5\)\]; \}\)/);
});

test('replay-time: «What\'s new» 1.14.143 ΕΛ/EN, How it works, version', () => {
  const H = rd('v4/help.js'); assert.match(H, /\['1\.14\.143',\[T\('Επανάληψη εξόδου: η βάρκα και τα ψάρια/); assert.match(H, /Logbook › Trip › «▶ Replay trip»: the boat moves with the clock/);
  const v = rd('version.js').match(/ALKYON_VERSION='([\d.]+)'/)[1]; assert.ok(atLeast(v, '1.14.143'), v); assert.ok(rd('v4/sw.js').includes("'alkyon4-" + v + "'"));
});
