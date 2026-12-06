/* pdyn-tune (6/12/2026, 1.14.160, Κ1.27α): το καθημερινό κύμα κουρδίζεται ανά κελί 1° από τις μετρήσεις. Τρέχει το πραγματικό pdyn.js σε vm. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const load = () => { const g = {}; g.window = g; vm.createContext(g); vm.runInContext(SRC('v4/pdyn.js'), g); return g.AlkyonPdyn; };
const H = 3600000, LAT = 34.7, LON = 33.0;
/* μετρήσεις κάθε 10′ για 12 ώρες: καιρός (γραμμή) + κύμα με πλάτος A και κορυφή pk (τοπική ηλιακή ώρα) + λίγος θόρυβος */
function win(P, t0, A, pk, slope, seed) { let r = seed; const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280 - 0.5) * 0.06, pts = [];
  for (let k = 0; k <= 72; k++) { const t = t0 + k * 10 * 60000, L = ((t / H + LON / 15) % 24 + 24) % 24; pts.push([t, 1013 + slope * (t - t0) / H + A * Math.cos(2 * Math.PI * (L - pk) / 12) + rnd()]); }
  return { lat: LAT, lon: LON, pts }; }
test('fitWin recovers amplitude and peak time from one 12-hour window under a weather trend', () => {
  const P = load(), w = win(P, Date.UTC(2026, 11, 1, 3), 0.9, 9.5, -0.25, 7), f = P.fitWin(w.pts, LON);
  const A = Math.hypot(f.c, f.d), pk = ((Math.atan2(f.d, f.c) / (2 * Math.PI / 12)) % 12 + 12) % 12;
  assert.ok(Math.abs(A - 0.9) < 0.08, A); assert.ok(Math.abs(pk - 9.5) < 0.25, pk);
});
test('learnS2: < 6 windows → average S2 stays; ≥ 6 → tuned towards the measurement with K = 6 pull; s2/diAt/diTxt use it', () => {
  const P = load(), base = P.s2P(LAT, LON); assert.equal(base.pk, 10); assert.equal(base.n, 0);
  const ws = []; for (let i = 0; i < 12; i++) ws.push(win(P, Date.UTC(2026, 11, 1 + i, 2), 0.9, 9.0, (i % 3 - 1) * 0.2, i + 3));
  let t = P.learnS2(ws.slice(0, 5)); P.setTune(t); assert.equal(P.s2P(LAT, LON).n, 0, '5 windows: not yet');
  t = P.learnS2(ws); P.setTune(t); const s = P.s2P(LAT, LON), A0 = P.s2Amp(LAT);
  assert.equal(s.n, 12); assert.ok(s.amp > A0 && s.amp < 0.9, s.amp); assert.ok(s.pk < 10 && s.pk > 9.0, s.pk);
  const ms = Date.UTC(2026, 11, 3, 6, 50); assert.ok(Math.abs(P.s2(ms, LAT, LON) - s.amp * Math.cos(2 * Math.PI / 12 * (((ms / H + LON / 15) % 24) - s.pk))) < 1e-9);
  assert.match(P.diTxt(P.diAt(ms, LAT, LON)), /κουρδισμένο από 12 μετρήσεις σου/); assert.equal(P.s2P(40.5, 22.9).pk, 10, 'other cell untouched');
});
test('limits: noise outside 0.3–2 × average or peak beyond ±2.5 h is not used', () => {
  const P = load(), ws = []; for (let i = 0; i < 8; i++) ws.push(win(P, Date.UTC(2026, 11, 1 + i, 2), 0.8, 4.0, 0, i + 1));
  const t = P.learnS2(ws), k = Object.keys(t)[0]; assert.equal(t[k].ok, 0); assert.equal(t[k].amp, null); P.setTune(t); assert.equal(P.s2P(LAT, LON).pk, 10);
});
test('no tuning: texts and values identical to before (10:00/22:00, 04:00/16:00)', () => {
  const P = load(), d = P.diAt(Date.UTC(2026, 11, 3, 6), LAT, LON); assert.ok(!('pk' in d)); assert.match(P.diTxt(d), /κορυφές ~10:00\/22:00, πάτοι ~04:00\/16:00\)$/);
});
test('app: local job (no network) once a day, not under webdriver; Statistics line; What’s new 1.14.160', () => {
  const S = SRC('v4/pdyn.js'); /* s2-all 1.14.166 (δηλωμένη αλλαγή, Dinos 17:26 «(β)»): πριν το κούρδισμα διαβάζεται μία φορά τη μέρα και το κύμα της κοινότητας (s2_cells) */
  /* s2-model 1.14.168 (δηλωμένη αλλαγή): + κύμα του μοντέλου (/wx/s2) και αυτόματη δημοσίευση στο κινητό του διαχειριστή */
  assert.match(S, /if\(!navigator\.webdriver\) setTimeout\(function\(\)\{ Promise\.all\(\[commFetch\(\),modelFetch\(\)\]\)\.then\(function\(\)\{ B\.pdynTune\(true\); \}\); adminDaily\(\); \},40000\);/);
  assert.match(SRC('v4/log-view.js'), /c\.append\(h\('p',\{class:'foot s2tune',text:txt\}\)\);/);
  assert.match(SRC('v4/help.js'), /\['1\.14\.160',\[T\('Πίεση: το καθημερινό κύμα \(κορυφές ~10:00\/22:00\) κουρδίζεται/);
  const v = SRC('version.js').match(/ALKYON_VERSION='([\d.]+)'/)[1]; assert.ok(SRC('v4/sw.js').includes("'alkyon4-" + v + "'"));
});
