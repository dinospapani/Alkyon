/* cond-turns (6/12/2026, 1.14.152, Dinos 12:51 «Ναι όλα», 13:05 γράφημα με 10 στρώσεις): καμπές ανέμου / νερού / ρεύματος, στρώσεις γραφήματος.
   Τρέχει τα πραγματικά v4/pdyn.js + v4/cdyn.js σε Node vm. Ο έλεγχος στον browser: tests/run.py «cond-turns». */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const ver = s => s.split('.').map(Number), atLeast = (v, w) => { const a = ver(v), b = ver(w); for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i]; return true; };
const g = {}; vm.createContext(g); vm.runInContext(SRC('v4/pdyn.js'), g); vm.runInContext(SRC('v4/cdyn.js'), g); const CD = g.AlkyonCdyn;
const H = 3600000, T0 = Date.parse('2026-12-05T12:00:00Z');
const S = f => { const o = { t: [], wind_speed_10m: [], wind_direction_10m: [], sea_surface_temperature: [], ocean_current_velocity: [], ocean_current_direction: [] }; for (let k = -30; k <= 3; k++) { o.t.push(T0 + k * H); const x = f(k); Object.keys(x).forEach(n => o[n].push(x[n])); } return o; };

test('wind: shift ≥ 45° in the 3 h before (wind ≥ 4 kn) with time; turn in strength (≥ 4 kn before, ≥ 2 kn after); 3-hour change', () => {
  const c = CD.cdynOf(S(k => ({ wind_speed_10m: k <= -2 ? Math.max(4, 17.2 - (-2 - k) * 1) : 17.2 - (k + 2) * 2.5, wind_direction_10m: k < -1 ? 300 : 20, sea_surface_temperature: 21, ocean_current_velocity: 0.5, ocean_current_direction: 90 })), T0);
  assert.equal(c.wind.shift.deg, 80); assert.equal(c.wind.shift.ago, 60); assert.equal(CD.dn(c.wind.shift.from), 'ΒΔ'); assert.equal(CD.dn(c.wind.shift.to), 'Β');
  assert.equal(c.wind.turn.k, 'peak'); assert.ok(c.wind.turn.d <= -2); assert.ok(c.wind.d3 < 0);
  assert.match(CD.windTxt(c.wind, 0), /^γύρισε 80° ΒΔ → Β στις 11:00 \(πριν 1 ώρα\)/);
});
test('weak wind does not count as a shift (< 4 kn), small direction changes neither', () => {
  assert.equal(CD.cdynOf(S(k => ({ wind_speed_10m: 2, wind_direction_10m: k < -1 ? 300 : 20 })), T0).wind.shift, null);
  assert.equal(CD.cdynOf(S(k => ({ wind_speed_10m: 10, wind_direction_10m: k < -1 ? 300 : 330 })), T0).wind.shift, null);
});
test('water: 24- and 3-hour change, turn ≥ 0.3 / 0.1 °C', () => {
  const c = CD.cdynOf(S(k => ({ wind_speed_10m: 5, wind_direction_10m: 0, sea_surface_temperature: k <= -3 ? Math.max(20, 20.8 - (-3 - k) * 0.06) : 20.8 - (k + 3) * 0.1 })), T0);
  assert.ok(c.sst.d24 > 0 && c.sst.d24 < 1, c.sst.d24); assert.equal(c.sst.d3, -0.3); assert.equal(c.sst.turn.k, 'peak');
  assert.match(CD.sstTxt(c.sst, 0), /^24 ώρες \+0,\d °C · 3 ώρες −0,3 °C/);
});
test('current: km/h → kn, shift ≥ 45° with ≥ 0.2 kn; none where the marine model has no current', () => {
  const c = CD.cdynOf(S(k => ({ wind_speed_10m: 5, wind_direction_10m: 0, ocean_current_velocity: 1.852, ocean_current_direction: k < -1 ? 90 : 180 })), T0);
  assert.equal(c.cur.kn, 1); assert.equal(c.cur.shift.deg, 90);
  const n = CD.cdynOf(S(() => ({ wind_speed_10m: 5, wind_direction_10m: 0, ocean_current_velocity: null, ocean_current_direction: null })), T0); assert.equal(n.cur, null);
  assert.equal(CD.cdynOf({ t: [] }, T0).na, 1);
});
test('a catch between two hours: the value of the last hour before it (≤ 1 h), not «no data»', () => {
  const c = CD.cdynOf(S(() => ({ wind_speed_10m: 9, wind_direction_10m: 90, sea_surface_temperature: 21, ocean_current_velocity: 1.852, ocean_current_direction: 0 })), T0 + 30 * 60000);
  assert.equal(c.wind.w, 9); assert.equal(c.sst.c, 21); assert.equal(c.cur.kn, 1);
});
test('only values up to the catch count', () => {
  const c = CD.cdynOf(S(k => ({ wind_speed_10m: 8, wind_direction_10m: k <= 0 ? 0 : 180 })), T0); assert.equal(c.wind.shift, null);
});
test('Forecast per hour: wind/water from the model only, cached per forecast', () => {
  const days = [{ hours: [] }]; for (let k = -10; k <= 10; k++) days[0].hours.push({ t: new Date(T0 + k * H).toISOString().slice(0, 16), wind: 8, dir: k < 0 ? 90 : 200, sst: 20 });
  const fc = { tz: 0, days }, f = CD.fcCond(fc); assert.equal(f[T0 + H].wind.shift.deg, 110); assert.equal(CD.fcCond(fc), f);
  assert.match(SRC('v4/forecast-view.js'), /\[T\('Αλλαγές','Changes'\)/);
});
test('background recompute: same call as pressure + marine; cdyn needed for every catch; recompute groups include wind/water/current', () => {
  const C = SRC('v4/cdyn.js'), P = SRC('v4/pdyn.js');
  assert.match(C, /B\.pdynVars\(\['wind_speed_10m','wind_direction_10m'\],\['sea_surface_temperature','ocean_current_velocity','ocean_current_direction'\]\);/);
  assert.match(C, /B\.pdynNeed\(function\(b\)\{ return !\(b\.cdyn&&b\.cdyn\.v===V\); \}\);/);
  assert.match(P, /marine-api\.open-meteo\.com\/v1\/marine\?'\+pos\+'&hourly='\+MV\.join\(','\)/);
});
test('chart layers (13:05): 12 buttons; on by default pressure, wind, day/night, trip catches; kept; grey when no data; Forecast chart unchanged (no cfg.layers)', () => {
  const BW = SRC('bitewx.js'), PW = SRC('v4/pwchart.js');
  assert.match(BW, /var LKEY='alkyon-v4-chlayers', LDEF=\{press:1,wind:1,dn:1,trip:1\};/);
  for (const k of ['press', 'wind', 'dn', 'trip', 'pw', 'wshift', 'sst', 'cur', 'wave', 'moon', 'sky', 'boat']) assert.ok(BW.includes("['" + k + "',"), k);
  assert.match(PW, /var LY=cfg\.layers\|\|null, on=function\(k\)\{ return !LY\|\|!!LY\[k\]; \}/);
  assert.match(PW, /mH=LY\?\(shM\?30:0\):30/, 'Forecast keeps the moon band');
  for (const c of ["'dn'+z.c", "'pwx'", "class:'wsh'", "class:'mtr'", "'stl'", "'cvl'", "class:'wvh'", "class:'cc'", "class:'rn'", "'bsp'", "'bdp'", "'evl '+e.k"]) assert.ok(PW.includes(c), c);
  /* fc-layers (1.14.170, Dinos 18:59/21:51): δηλωμένη αλλαγή test — η Πρόγνωση έχει πλέον δικά της κουμπιά στρώσεων, με χωριστή αποθήκευση (όχι του ψαριού) */
  const FV = SRC('v4/forecast-view.js'); assert.ok(FV.includes("FCLKEY='alkyon-v4-fclayers'") && !FV.includes('alkyon-v4-chlayers'), 'Forecast layers kept apart from the catch chart');
  assert.match(SRC('v4/forecast.css'), /\.chl button\{[^}]*min-height:44px/);
});
test('sun altitude (day/night layer) ~ correct: Cyprus 5/12 noon high, midnight below −6°', () => {
  const PW = SRC('v4/pwchart.js'), i = PW.indexOf('function sunAlt('); let d = 0, j = PW.indexOf('{', i); for (; j < PW.length; j++) { if (PW[j] === '{') d++; else if (PW[j] === '}') { d--; if (!d) break; } }
  const c = vm.createContext({}); vm.runInContext(PW.slice(i, j + 1), c);
  const noon = c.sunAlt(Date.parse('2026-12-05T09:40:00Z'), 35, 33.3), mid = c.sunAlt(Date.parse('2026-12-05T22:00:00Z'), 35, 33.3);
  assert.ok(noon > 28 && noon < 35, noon); assert.ok(mid < -6, mid);
});
test('the Index is not touched; What’s new 1.14.152 ΕΛ/EN; version; service worker; index', () => {
  for (const f of ['score-core.js', 'score-config.js', 'forecast.js', 'personal.js']) assert.ok(!/cdyn/.test(SRC(f)), f);
  const Hh = SRC('v4/help.js'); assert.match(Hh, /\['1\.14\.152',\[T\('Γράφημα ψαριού: κουμπιά στρώσεων πάνω από το γράφημα/); assert.match(Hh, /Catch chart: layer buttons above the chart/);
  assert.match(Hh, /κουμπιά στρώσεων: πατάς για να δείξεις ή να κρύψεις/);
  const v = SRC('version.js').match(/ALKYON_VERSION='([\d.]+)'/)[1]; assert.ok(atLeast(v, '1.14.152'), v); assert.ok(SRC('v4/sw.js').includes("'alkyon4-" + v + "'"));
  assert.ok(SRC('v4/sw.js').includes("'cdyn.js'")); assert.match(SRC('v4/index.html'), /<script src="pdyn\.js"><\/script>\n<script src="cdyn\.js"><\/script>/);
});
