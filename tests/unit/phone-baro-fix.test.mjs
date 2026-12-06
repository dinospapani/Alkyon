/* phone-baro-fix (6/12/2026, 1.14.159, Dinos 14:32 εύρημα 7: iPhone 1026,7 έναντι 1011,5 hPa μοντέλου, μία τιμή αντί γραμμής).
   Τρέχουν τα πραγματικά baro.js (σε vm, με ψεύτικο αισθητήρα/θέση/έξοδο) και pbAlign του bitewx.js. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const BW = SRC('bitewx.js');
const fn = (s, name) => { const i = s.indexOf('function ' + name + '('); assert.ok(i >= 0, name); let d = 0; for (let k = s.indexOf('{', i); k < s.length; k++) { if (s[k] === '{') d++; else if (s[k] === '}' && --d === 0) return s.slice(i, k + 1) + '\n'; } };
function baro() {
  const store = {}, env = { pos: { lat: 34.80, lon: 33.20, t: Date.now() }, trip: null };
  const ls = { get: (k, d) => (k in store ? JSON.parse(store[k]) : d), set: (k, v) => { store[k] = JSON.stringify(v); }, raw: k => store[k] };
  const AK = { T: (a) => a, ls, lastPos: () => env.pos, trip: { state: () => env.trip || {}, active: () => !!(env.trip && env.trip.active) }, toast() {}, EN: false };
  const ctx = vm.createContext({ window: { AK }, document: { visibilityState: 'visible', addEventListener() {} }, setTimeout() {}, clearTimeout() {}, CustomEvent: function () {}, Date, Math, JSON });
  ctx.window.dispatchEvent = () => {}; vm.runInContext(SRC('v4/baro.js'), ctx); const BR = AK.baro; BR._test({});
  return { BR, env, store };
}
test('offset made at home (+15 hPa) does not apply at sea (> 1 km) nor in a trip that started after it', () => {
  const { BR, env } = baro(), now = Date.now();
  BR._save({ t: now - 60000, hpa: 996.5 }); BR.calib(1011.5, 'model', { lat: 34.81, lon: 33.21 });
  assert.equal(BR.offset(), 15); assert.equal(Math.round(BR.last().hpa * 10) / 10, 1011.5);
  env.pos = { lat: 34.70, lon: 33.05, t: now }; BR._save({ t: now, hpa: 1011.7 });
  assert.equal(BR.offset(), 0, 'at sea, 17 km away'); assert.equal(BR.last().hpa, 1011.7);
  env.pos = { lat: 34.80, lon: 33.20, t: now }; env.trip = { active: true, start: now + 1000 };
  assert.equal(BR.offset(), 0, 'trip started after the calibration');
});
test('calibration needs the phone position and a nearby reference (≤ 30 km); old offset without position only if small', () => {
  const { BR, env, store } = baro(), now = Date.now();
  BR._save({ t: now, hpa: 1010 }); env.pos = null; BR.calib(1012, 'model', { lat: 34.8, lon: 33.2 }); assert.equal(BR.offset(), 0);
  env.pos = { lat: 34.8, lon: 33.2, t: now }; BR.calib(1012, 'model', { lat: 35.8, lon: 33.2 }); assert.equal(BR.offset(), 0, '111 km away');
  BR.calib(1012, 'model', { lat: 34.9, lon: 33.2 }); assert.equal(BR.offset(), 2);
  store['alkyon-v4-barooff'] = JSON.stringify({ v: 15, t: now, src: 'model' }); assert.equal(BR.offset(), 0, 'old +15 without position');
  store['alkyon-v4-barooff'] = JSON.stringify({ v: 1.2, t: now, src: 'model' }); assert.equal(BR.offset(), 1.2);
});
test('catch chart: phone series aligned to the model at the catch (trend kept), > 25 hPa dropped, < 0.5 untouched', () => {
  const c = vm.createContext({}); vm.runInContext(fn(BW, 'pbAlign'), c); const T0 = 1795000000000;
  const a = [[T0 - 600000, 1027.0], [T0, 1026.7], [T0 + 600000, 1026.2]];
  const r = c.pbAlign(a, T0, 1011.5); assert.equal(r.sh, -15.2); assert.deepEqual(JSON.parse(JSON.stringify(r.pts)), [[T0 - 600000, 1011.8], [T0, 1011.5], [T0 + 600000, 1011]]);
  assert.equal(c.pbAlign(a, T0, 1000), null); assert.equal(c.pbAlign(a, T0, 1026.5).sh, 0); assert.equal(c.pbAlign(a, T0, null).sh, 0);
  assert.match(BW, /al=pbAlign\(a,ms,model\); if\(!al\) return; a=al\.pts;/); assert.match(BW, /if\(pm\)\{ var pmA=pbAlign\(pm,ms,pts\[ci\]\.p\); pm=pmA\?pmA\.pts:null; \}/);
});
test('Forecast passes the reference position to calib; What’s new 1.14.159', () => {
  const F = SRC('v4/forecast-view.js'); assert.match(F, /B\.baro\.calib\(modelNow,'model',p\)/); assert.match(F, /B\.baro\.calib\(r\.s\.pres,'station',\{lat:r\.s\.lat,lon:r\.s\.lon\}\)/);
  assert.match(SRC('v4/help.js'), /\['1\.14\.159',\[T\('Βαρόμετρο κινητού: η διόρθωση της τιμής ισχύει μόνο κοντά/);
  const v = SRC('version.js').match(/ALKYON_VERSION='([\d.]+)'/)[1]; assert.ok(SRC('v4/sw.js').includes("'alkyon4-" + v + "'"));
});
