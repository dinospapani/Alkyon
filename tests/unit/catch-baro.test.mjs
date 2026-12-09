/* catch-baro (6/12/2026, 1.14.147, παρτίδα σημείο 5): πίεση Garmin στο γράφημα του ψαριού + αποθήκευση ±6 ώρες στο ψάρι.
   Τρέχουν οι πραγματικές wbAround / wbModelOk του bitewx.js σε Node vm. Ο έλεγχος στον browser: tests/run.py «catch-baro». */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const BW = SRC('bitewx.js');
const ver = s => s.split('.').map(Number), atLeast = (v, w) => { const a = ver(v), b = ver(w); for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i]; return true; };
function fn(src, name) { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name); let d = 0, j = src.indexOf('{', i);
  for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}') { d--; if (!d) return src.slice(i, j + 1); } } throw new Error(name); }
const ctx = vm.createContext({}); const T0 = Date.parse('2026-12-06T05:00:00Z');
vm.runInContext('var HOUR=3600000, MIN=60000, RD=Math.PI/180; var C={biteMs:function(b){ return b._ms; }};' + fn(BW, 'wbKm') + fn(BW, 'wbAround'), ctx);
const rec = (lat, lon) => ({ lat, lon, src: 'garmin', v: 2, pts: Array.from({ length: 64 }, (_, k) => [T0 - 8 * 3600000 + k * 900000, 1012 + k * 0.05]) });
const fish = { _ms: T0, lat: 35.0, lon: 33.3 };

test('catch-baro: keeps only the readings ±6 hours around the catch, rounded to 0.1 hPa, in time order', () => {
  const a = ctx.wbAround(rec(35.01, 33.31), fish, null);
  assert.ok(a && a.length > 40);
  assert.ok(a.every(q => Math.abs(q[0] - T0) <= 6 * 3600000));
  for (let i = 1; i < a.length; i++) assert.ok(a[i][0] > a[i - 1][0]);
  assert.ok(a.every(q => Math.round(q[1] * 10) / 10 === q[1]));
});
/* ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ (watch-baro-j 9/12): όχι πια κόψιμο «> 8 hPa από το μοντέλο» (το επίπεδο το δίνει το μοντέλο στο γράφημα)· σειρά χωρίς v:2 (διπλό υψόμετρο) → τίποτα */
test('catch-baro: watch > 60 km away → nothing; no ±8 hPa cut any more (level from the model); a series without v:2 → nothing', () => {
  assert.equal(ctx.wbAround(rec(36.0, 33.3), fish, null), null, '~111 km');
  const a = ctx.wbAround(rec(35.0, 33.3), fish, null), atCatch = a.find(q => q[0] === T0)[1];
  assert.ok(ctx.wbAround(rec(35.0, 33.3), fish, atCatch + 23), 'a series 23 hPa off is kept: only its changes are used');
  assert.equal(ctx.wbAround(Object.assign(rec(35.0, 33.3), { v: undefined }), fish, null), null, 'old series (double altitude) not used');
  assert.equal(ctx.wbAround({ pts: [], v: 2 }, fish, null), null);
  assert.equal(ctx.wbAround({ pts: [[T0, 500]], v: 2 }, fish, null), null, 'impossible values are dropped');
});
test('catch-baro: only within 48 hours of the catch, not for nets/longlines; merges, saves only when there are more points; chart gets meas + legend', () => {
  const k = fn(BW, 'wbKeep');
  assert.match(k, /if\(b\.gear\|\|!\(ms>Date\.now\(\)-48\*HOUR\)/);
  assert.match(k, /if\(m\.length<=old\.length\) return;/);
  assert.match(k, /var wb=\{pts:m,src:d\.src\|\|'garmin',v:2\};.*return save\(cur,Object\.assign\(\{wbaro:wb\},measFor\(/);   /* ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ watch-baro-j: src ανά ρολόι, v:2 */   /* catch-baro3: μαζί η μετρημένη τάση */
  assert.match(BW, /function ensure\(b\)\{ if\(b&&eligible\(b\)\) enqueue\(b,true\); if\(b&&!b\.gear\)\{ wbKeep\(b\); pbKeep\(b\); \} \}/);
  assert.match(BW, /if\(!b\.gear\)\{ wbKeep\(b\); pbKeep\(b\); \}   \/\* catch-baro, catch-baro3 \*\//);
  assert.match(BW, /rk:'catch',nowI:-1,sel:ci,marks:marks,shade:shade,meas:wm,meas2:pm,pturns:pt0,/);
  assert.match(BW, /CH\.hasMeas\?\[\['k6',T\('⌚ Μετρημένη \(','⌚ Measured \('\)\+wName\(b\.wbaro&&b\.wbaro\.src\)\+'\)'\]\]:\[\]/);   /* ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ: όνομα ρολογιού */
  assert.doesNotMatch(k, /score|Score|AlkyonScore/, 'the Index is not touched');
});
test('catch-baro: «What\'s new» 1.14.147 ΕΛ/EN + How it works, version', () => {
  const H = SRC('v4/help.js'); assert.match(H, /\['1\.14\.147',\[T\('Γράφημα ψαριού: φαίνεται πλέον και η πίεση του ρολογιού Garmin/); assert.match(H, /Catch chart: the Garmin watch pressure now shows too/);
  assert.match(H, /Catch › «Weather around the catch»: if you have a Garmin watch/);
  const v = SRC('version.js').match(/ALKYON_VERSION='([\d.]+)'/)[1]; assert.ok(atLeast(v, '1.14.147'), v); assert.ok(SRC('v4/sw.js').includes("'alkyon4-" + v + "'"));
});
