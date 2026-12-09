/* catch-baro3 (6/12/2026, 1.14.151, Dinos 11:33–12:51): πίεση 3 πηγών, καιρός ↔ καθημερινό κύμα, καμπές, μετρημένη τάση, ξαναϋπολογισμός.
   Τρέχει το πραγματικό v4/pdyn.js σε Node vm (χωρίς DOM: μόνο ο πυρήνας). Ο έλεγχος στον browser: tests/run.py «catch-baro3». */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const ver = s => s.split('.').map(Number), atLeast = (v, w) => { const a = ver(v), b = ver(w); for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i]; return true; };
const g = {}; vm.createContext(g); vm.runInContext(SRC('v4/pdyn.js'), g); const P = g.AlkyonPdyn;
const H = 3600000, lat = 35, lon = 33.3, T0 = Date.parse('2026-12-05T12:00:00Z');
const model = f => { const s = []; for (let k = -30; k <= 1; k++) { const t = T0 + k * H; s.push([t, f(k) + P.s2(t, lat, lon)]); } return s; };

test('daily wave (S2): peaks ~10:00/22:00, lows ~04:00/16:00 local solar time, amplitude 1.16·cos³(lat)', () => {
  const at = h => P.s2(Date.UTC(2026, 11, 5, h) - lon / 15 * H, lat, lon);
  assert.ok(at(10) > 0.6 && at(22) > 0.6 && at(4) < -0.6 && at(16) < -0.6);
  assert.equal(Math.round(P.s2Amp(35) * 100) / 100, 0.64);
  assert.equal(P.diAt(Date.UTC(2026, 11, 5, 10) - lon / 15 * H, lat, lon).ph, 'peak');
  assert.equal(P.diAt(Date.UTC(2026, 11, 5, 16) - lon / 15 * H, lat, lon).ph, 'low');
});
test('pressure that only follows the daily wave → «steady» weather; the raw turn is marked as the daily wave (dturn), not a weather turn', () => {
  const a = P.analyze(model(() => 1013), T0, { lat, lon });
  assert.equal(a.form, 'steady'); assert.equal(a.turn, undefined); assert.ok(a.dturn, 'raw turn = daily wave'); assert.equal(a.d24, 0);
});
test('weather peak 2 h before, then −0.5 hPa → «fallPeak», turn {k:peak, ago:120, d:−0.6}; texts ΕΛ', () => {
  const a = P.analyze(model(k => k <= -2 ? 1010 + (k + 30) * 0.15 : 1010 + 4.2 - (k + 2) * 0.35), T0, { lat, lon });
  assert.equal(a.form, 'fallPeak'); assert.equal(a.turn.k, 'peak'); assert.equal(a.turn.ago, 120); assert.equal(a.turn.d, -0.6);
  assert.equal(P.formTxt('fallPeak'), 'πέφτει μετά από κορυφή');
  assert.equal(P.turnTxt(a.turn, 120), 'έπεσε 0,6 hPa από την κορυφή των 12:00 (πριν 2 ώρες)');
});
test('rule = alerts rule: rise < 0.3 before the peak is not a turn; reversal < 0.1 after is not a turn', () => {
  const small = P.analyze(model(k => k <= -2 ? 1010 + (k + 30) * 0.008 : 1010.22 - (k + 2) * 0.35), T0, { lat, lon });
  assert.notEqual(small.form, 'fallPeak');
  const s = [[0, 1], [H, 1.3], [2 * H, 1.25], [3 * H, 1.25]].map(q => [q[0], 1000 + q[1]]);
  assert.equal(P.turns(s, { win: 2 * H }).length, 0, 'reversal 0.05 < 0.1');
  const s2 = [[0, 1], [H, 1.3], [2 * H, 1.2], [3 * H, 1.15]].map(q => [q[0], 1000 + q[1]]);
  assert.equal(P.turns(s2, { win: 2 * H })[0].k, 'peak');
});
test('steady fall / rise without a turn; possible front = weather low after a ≥ 2 hPa fall in 12 h', () => {
  assert.equal(P.analyze(model(k => 1015 - (k + 30) * 0.3), T0, { lat, lon }).form, 'fall');
  assert.equal(P.analyze(model(k => 1005 + (k + 30) * 0.3), T0, { lat, lon }).form, 'rise');
  const f = P.analyze(model(k => k <= -3 ? 1012 - (k + 30) * 0.3 : 1012 - 27 * 0.3 + (k + 3) * 0.4), T0, { lat, lon });
  assert.equal(f.form, 'riseLow'); assert.ok(f.front && f.front.drop >= 2);
});
test('only values up to the catch are used (what happened after does not «explain» the fish)', () => {
  const a = P.analyze(model(k => k <= 0 ? 1012 : 1030), T0, { lat, lon });
  assert.equal(a.form, 'steady');
});
test('measured trend ptm: thresholds −3/−1/+1, source with the best 3-hour cover; both → the one with more readings; none → null (model stays)', () => {
  const ph = []; for (let m = -360; m <= 0; m += 2) ph.push([T0 + m * 60000, 1012 + m / 180 * 1.4]);   /* −1.4 hPa in the last 3 h (falls towards the catch: m<0) */
  const gm = []; for (let m = -360; m <= 0; m += 15) gm.push([T0 + m * 60000, 1012 + m / 180 * 3.2]);
  let r = P.ptmOf({ pbaro: { pts: ph } }, T0); assert.equal(r.src, 'phone'); assert.equal(r.v, 'rise'); assert.equal(r.d3, 1.4);
  const down = ph.map(q => [q[0], 2024 - q[1]]); r = P.ptmOf({ pbaro: { pts: down } }, T0); assert.equal(r.v, 'slow'); assert.equal(r.d3, -1.4);
  r = P.ptmOf({ pbaro: { pts: ph }, wbaro: { pts: gm, v: 2 } }, T0); assert.equal(r.src, 'phone', 'phone has more readings');
  r = P.ptmOf({ wbaro: { pts: gm.map(q => [q[0], 2024 - q[1]]), v: 2 } }, T0); assert.equal(r.src, 'garmin'); assert.equal(r.v, 'fast');
  /* ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ (watch-baro-j 9/12): σειρά ρολογιού χωρίς v:2 (διπλό υψόμετρο) δεν μετρά */
  assert.equal(P.ptmOf({ wbaro: { pts: gm.map(q => [q[0], 2024 - q[1]]) } }, T0), null, 'old watch series ignored');
  const short = ph.filter(q => q[0] >= T0 - 60 * 60000); assert.equal(P.ptmOf({ pbaro: { pts: short } }, T0), null, '< 60 % of 3 h');
  const old = ph.filter(q => q[0] <= T0 - 45 * 60000); assert.equal(P.ptmOf({ pbaro: { pts: old } }, T0), null, 'last reading > 30′ before the catch');
  assert.equal(P.ptmOf({}, T0), null);
});
test('measured smoothing: 10′ median + 30′ mean removes a spike (door, wave, hand)', () => {
  const p = []; for (let m = -120; m <= 0; m += 2) p.push([T0 + m * 60000, 1012]); p[30][1] = 1018;
  assert.ok(P.smooth(p).every(q => Math.abs(q[1] - 1012) < 0.01));
});
test('measPatch: keeps the old fields, adds ptm and pdyn.meas (src), keeps pdyn.model; nothing for no measurement', () => {
  const ph = []; for (let m = -360; m <= 0; m += 2) ph.push([T0 + m * 60000, 1012 - m / 180 * 1.2]);
  const b = { lat, lon, press: 1012, ptrend: 'stable', pbaro: { pts: ph }, pdyn: { v: 1, model: { form: 'steady' }, meas: null } };
  const p = P.measPatch(b, T0); assert.equal(p.ptm.src, 'phone'); assert.equal(p.pdyn.model.form, 'steady'); assert.equal(p.pdyn.meas.src, 'phone');
  assert.equal(p.press, undefined); assert.equal(p.ptrend, undefined, 'old fields untouched');
  assert.deepEqual(JSON.parse(JSON.stringify(P.measPatch({ lat, lon }, T0))), {});
  const full = P.pdynOf(b, model(() => 1013), T0); assert.equal(full.v, P.V); assert.equal(full.model.form, 'steady'); assert.equal(full.meas.src, 'phone'); assert.ok(P.done(full.model ? { pdyn: full } : {}));
});
test('Forecast forms per hour: model only (like with like, Β2), cached per forecast object', () => {
  const days = [{ hours: [] }]; for (let k = -30; k <= 30; k++) { const t = new Date(T0 + k * H).toISOString().slice(0, 16); days[0].hours.push({ t, pres: 1013 + P.s2(T0 + k * H, lat, lon) + (k > 0 ? -k * 0.4 : k * 0.1) }); }
  const fc = { tz: 0, days }, f = P.fcForms(fc, lat, lon); assert.ok(Object.keys(f).length > 40); assert.equal(f[T0 + 3 * H].form, 'fallPeak'); assert.equal(f[T0 + 8 * H].form, 'fall', 'turn > 6 h ago'); assert.equal(P.fcForms(fc, lat, lon), f);
});
test('bitewx: phone readings ±6 h thinned to 10′ medians (≤ ~75) with the offset; 8 hPa model check; legend «📱 Μετρημένη (κινητό)»; ▲▼ weather turns', () => {
  const BW = SRC('bitewx.js'), fn = (src, name) => { const i = src.indexOf('function ' + name + '('); let d = 0, j = src.indexOf('{', i); for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}') { d--; if (!d) return src.slice(i, j + 1); } } };
  const c = vm.createContext({}); vm.runInContext('var HOUR=3600000, MIN=60000;' + fn(BW, 'pbThin') + fn(BW, 'pbAround') + fn(BW, 'wbModelOk'), c);
  const ser = []; for (let m = -600; m <= 600; m += 2) ser.push([T0 + m * 60000, 1010 + (m % 10 === 0 ? 0.1 : 0)]);
  const a = c.pbAround(ser, 1.5, T0); assert.ok(a.length <= 75 && a.length >= 70, a.length); assert.ok(a.every(q => Math.abs(q[0] - T0) <= 6 * H && q[1] >= 1011.5));
  assert.ok(c.wbModelOk(a, T0, 1015)); assert.ok(!c.wbModelOk(a, T0, 1020));
  assert.match(BW, /\['k7',T\('📱 Μετρημένη \(κινητό\)','📱 Measured \(phone\)'\)\]/);
  assert.match(BW, /if\(m\.length<=old\.length\) return;\n    var pb=\{pts:m,src:'phone'\};/);
  assert.match(SRC('v4/pwchart.js'), /class:'pml2'/); assert.match(SRC('v4/pwchart.js'), /'ptk '\+z\.k/);
});
test('the Index is not touched (AlkyonScore «Όχι ακόμα» 12:17); absolute pressure in Insights stays model; old fields not deleted', () => {
  for (const f of ['score-core.js', 'score-config.js', 'forecast.js', 'personal.js', 'v4/advise.js', 'v4/insights.js']) { const s = SRC(f); assert.ok(!/pdyn|ptm\b/.test(s), f); }
  const PD = SRC('v4/pdyn.js'); assert.ok(!/delete\s+\w+\.(press|ptrend)/.test(PD)); assert.ok(!/score/i.test(PD.replace(/AlkyonScore|Δείκτης|Index/g, '')));
});
test('background recompute: limited (4 groups per run, 80 calls per day), same day + area share one call, not for nets, not in webdriver', () => {
  const PD = SRC('v4/pdyn.js');
  assert.match(PD, /var MAXDAY=80, PER=4;/); assert.match(PD, /iso\(ms\)\+'\|'\+Math\.round\(b\.lat\*2\)\/2\+'\|'\+Math\.round\(b\.lon\*2\)\/2/);
  assert.match(PD, /return !b\.gear&&typeof b\.lat==='number'/); assert.match(PD, /if\(!G\.__pdynNoJob&&!navigator\.webdriver\) start\(\);/);
  assert.match(PD, /t0=Math\.min\.apply\(null,ms\)-30\*H/);
});
test('form checks (12:45, 4): land > 1.5 km, likely wrong sign, no position → «Σίγουρα;» (does not block); future time still blocked', () => {
  const F = SRC('v4/bite-form.js');
  /* weight-sure 1.14.195 (ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ): η ίδια ερώτηση ενώνει και το «Σίγουρα;» βάρους/μήκους (sizeQ)· ο έλεγχος θέσης μένει ίδιος */
  assert.match(F, /if\(!sure\)\{ var sq=sureQ\(lat,lon,w,miss\.checked,e\), zq=sizeQ\([^;]*; if\(zq\) sq=sq\?\{q:sq\.q\+'\\n\\n'\+zq\.q\}:zq; if\(sq\)\{ B\.ask\(sq\.q,\[T\('Ναι, αποθήκευση'/);
  assert.match(F, /Η θέση είναι στη στεριά, πάνω από 1,5 km από τη θάλασσα/); assert.match(F, /Μήπως λείπει ή περισσεύει ένα «−»/); assert.match(F, /Το ψάρι δεν έχει θέση/);
  assert.match(F, /if\(!isNaN\(dtMs\)&&dtMs>Date\.now\(\)\+60000\)\{ err\.textContent=T\('Η ώρα είναι στο μέλλον\.'/);
});
test('What’s new 1.14.151 ΕΛ/EN + How it works, version, service worker', () => {
  const Hh = SRC('v4/help.js'); assert.match(Hh, /\['1\.14\.151',\[T\('Ψάρι › «Καιρός γύρω από το πιάσιμο»: στο ίδιο γράφημα και οι τρεις πηγές πίεσης/); assert.match(Hh, /all three pressure sources on one chart/);
  assert.match(Hh, /«Πίεση καιρού» = η πίεση χωρίς το καθημερινό κύμα/);
  const v = SRC('version.js').match(/ALKYON_VERSION='([\d.]+)'/)[1]; assert.ok(atLeast(v, '1.14.151'), v); assert.ok(SRC('v4/sw.js').includes("'alkyon4-" + v + "'"));
  assert.ok(SRC('v4/sw.js').includes("'pdyn.js'")); assert.match(SRC('v4/index.html'), /<script src="baro\.js"><\/script>\n<script src="pdyn\.js"><\/script>/);
});
