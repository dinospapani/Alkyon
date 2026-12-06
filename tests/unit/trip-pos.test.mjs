/* trip-pos (5/12/2026, 1.14.138, από τη δοκιμή στο Galaxy A56): «Ψάρι εδώ» με φρέσκια θέση, αλλιώς σημείο της διαδρομής, αλλιώς παλιά θέση
   με σημάδι· αρχή διαδρομής από την πρώτη ακριβή θέση· διάγνωση που ξεχωρίζει «χωρίς GPS» από «σταμάτησε η υπηρεσία». */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
function fn(src, name) { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, 'function ' + name); let d = 0, j = src.indexOf('{', i);
  for (let k = j; k < src.length; k++) { const c = src[k]; if (c === '{') d++; else if (c === '}') { d--; if (!d) return src.slice(i, k + 1); } } throw new Error('unbalanced ' + name); }
const BF = rd('v4/bite-form.js'), TRIP = rd('v4/trip.js');

function posKit(track, lastPos) {
  const ls = { get: (k, d) => (k === 'alkyon-track' ? track : d) }, B = { lastPos: () => lastPos };
  return new Function('ls', 'B', 'var POS_LIVE=5000, POS_NOW=120000, POS_OLD=180000;\n' + fn(BF, 'trackAt') + '\n' + fn(BF, 'posFor') + '\nreturn posFor;')(ls, B);
}
const NOW = Date.now(), HOME = { lat: 34.95, lon: 33.40, t: NOW - 3600000 }, SEA = [34.70, 33.05];

test('trip-pos: a fresh trip fix (≤ 5″) is used as is', () => {
  const r = posKit({ pts: [[...SEA, NOW - 60000, 8]] }, HOME)(null, null, { lat: 34.71, lon: 33.06, t: NOW - 2000 });
  assert.equal(r.q, 'live'); assert.equal(r.p.lat, 34.71);
});
test('trip-pos: stale fix → the track point near «now» (≤ 2′), not the home position', () => {
  const r = posKit({ pts: [[34.95, 33.40, NOW - 3600000, 20], [...SEA, NOW - 40000, 6]] }, HOME)(null, null, { lat: 34.95, lon: 33.40, t: NOW - 3600000 });
  assert.equal(r.q, 'track'); assert.deepEqual([r.p.lat, r.p.lon], SEA);
});
test('trip-pos: locked-screen press (tms = now) with only old track points → old position marked, never silently home', () => {
  const r = posKit({ pts: [[34.95, 33.40, NOW - 25 * 60000, 20]] }, HOME)(null, NOW, null);
  assert.equal(r.q, 'old'); assert.equal(r.p, HOME);
});
test('trip-pos: anchored boat — fix 2′ old and no new track point → still the trip fix (as before, ≤ 3′)', () => {
  const r = posKit({ pts: [[...SEA, NOW - 30 * 60000, 5]] }, HOME)(null, null, { lat: 34.7, lon: 33.05, t: NOW - 120000 });
  assert.equal(r.q, 'live');
});
test('trip-pos: catch with its own older time (watch, minutes late) → track point within 15′', () => {
  const r = posKit({ pts: [[...SEA, NOW - 10 * 60000, 5]] }, HOME)(null, NOW - 9 * 60000, { lat: 34.95, lon: 33.4, t: NOW - 1000 });
  assert.equal(r.q, 'track'); assert.deepEqual([r.p.lat, r.p.lon], SEA);
});
test('trip-pos: map pick wins; quickRec stores posq/posOld and refines from the background service', () => {
  assert.equal(posKit(null, HOME)({ lat: 1, lon: 2 }, null, null).q, 'map');
  assert.match(BF, /pf=posFor\(at,tms,f\), p=pf\.p,/);
  assert.match(BF, /if\(!at&&pf\.q!=='map'\)\{ rec\.posq=pf\.q; if\(pf\.q==='old'\) rec\.posOld=1; \}/);
  assert.match(BF, /if\(pf\.q!=='live'&&pf\.q!=='map'\) posRefine\(id,tms\);/);
  assert.match(BF, /B\.trip\.mergeNow\(\)\.then\(function\(\)\{ var S=st\(\), r=S\.get\('bites',id\);/);
  assert.match(TRIP, /mergeNow:function\(\)\{ return NT\(\)&&load\(\)\.active\?mergeQ\(\):Promise\.resolve\(0\); \}/);
  const LV = rd('v4/log-view.js'); assert.match(LV, /if\(b\.posOld&&typeof b\.lat==='number'\)/); assert.match(LV, /delete nx\.posOld; if\(nx\.posq\) nx\.posq='map';/);
});
test('trip-pos: track starts at the first fix with accuracy ≤ 30 m (blurry fixes in the first 2′ skipped)', () => {
  const st = { start: NOW };
  const startBad = new Function('load', 'var START_ACC=30, START_WAIT=120000;\n' + fn(TRIP, 'startBad') + '\nreturn startBad;')(() => st);
  assert.equal(startBad([0, 0, NOW + 10000, 45]), true, 'Wi-Fi/cell fix at home');
  assert.equal(startBad([0, 0, NOW + 10000, 12]), false, 'real GPS');
  assert.equal(startBad([0, 0, NOW + 180000, 45]), false, 'after 2′ accept ≤ 60 m as before');
  assert.match(TRIP, /if\(!last&&startBad\(pt\)\)\{ dgm\('jsStart'\);/);
  assert.match(TRIP, /if\(!last&&startBad\(p\)\)\{ sb\+\+; return; \}/);
});
test('trip-pos: diagnosis «nogps» (service ran, no GPS) vs «recording» (service stopped / never reported)', () => {
  const V = new Function('NT', 'navigator', fn(TRIP, 'gpsVerdict') + '\nreturn gpsVerdict;')(() => null, { userAgent: '' });
  const H = 3600000, t0 = 1e12, n = o => Object.assign({ raw: 100, acc: 0, kept: 50, t0, t1: t0 + H / 5, every: 5 }, o);
  assert.equal(V({ src: 'android', nat: 50, end: 'ok', n: n(), svcOn: t0 + H - 60000 }, H).code, 'nogps', 'service seen running 47′ after the last fix');
  assert.equal(V({ src: 'android', nat: 50, end: 'ok', n: n(), svcOn: t0 + H - 60000, svcOff: t0 + H / 2 }, H).code, 'recording', 'found stopped once → stopped');
  assert.equal(V({ src: 'android', nat: 50, end: 'ok', n: n() }, H).code, 'recording', 'no status seen → as before');
  assert.equal(V({ src: 'android', nat: 0, end: 'ok', n: { raw: 0, t0 }, svcOn: t0 + H }, H).code, 'nogps', 'service ran, GPS never gave a position');
  assert.match(TRIP, /if\(r\.running\) q\.d\.svcOn=Date\.now\(\); else if\(q\.d\.ns==='ok'&&!q\.d\.svcOff\) q\.d\.svcOff=Date\.now\(\);/);
  const PV = rd('v4/profile-view.js'); assert.match(PV, /nogps:T\('Η υπηρεσία έτρεχε, αλλά το GPS δεν έδινε θέση/); assert.match(PV, /The service was running, but GPS gave no position/);
});
test('trip-pos: «What\'s new» 1.14.138 ΕΛ/EN', () => {
  const H = rd('v4/help.js'); assert.match(H, /\['1\.14\.138',\[T\('«Ψάρι εδώ»/); assert.match(H, /“Catch here”/);
});
