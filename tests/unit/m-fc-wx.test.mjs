// m-fc-wx1 (Dinos 17/12/2026, mockup «ναι» 10:07): καιρός για το «πάω ή όχι» — κανόνες του PFwx (forecast.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const R = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const ctx = { self: {}, console }; ctx.self = ctx; vm.createContext(ctx);
for (const f of ['score-config.js', 'score-config2.js', 'score-core.js', 'forecast.js']) { try { vm.runInContext(R(f), ctx); } catch (e) { if (f === 'forecast.js') throw e; } }
const X = ctx.PFwx;
const H = (o) => Object.assign({ hr: 12, wind: 8, gust: 12, mm: 0, rain: 0, code: 1, vis: 20000, cape: 0, atp: 15, temp: 16, pres: 1015 }, o);
test('βροχή: ένταση από τη μέγιστη ωριαία (0,3 ελαφριά · 3 μέτρια · 9 δυνατή), σύνολο χωριστά, μόνο με πιθανότητα ≥ 30% και ≥ 0,2 mm', () => {
  assert.equal(X.lvl(0.3), 1); assert.equal(X.lvl(3), 2); assert.equal(X.lvl(9), 3); assert.equal(X.lvl(0.1), 0);
  const r = X.rain([H({ hr: 15, mm: 3, rain: 80 }), H({ hr: 16, mm: 9, rain: 80, shw: 8, rmm: 1 }), H({ hr: 17, mm: 0.3, rain: 60 })]);
  assert.equal(r.lvl, 3); assert.equal(r.tot, 12.3); assert.equal(r.max, 9); assert.ok(r.shw, 'μπόρες > βροχή → «μπόρες»');
  assert.equal(X.rain([H({ mm: 3, rain: 20 })]), null, 'πιθανότητα < 30% → τίποτα'); assert.equal(X.rain([H({ mm: 0.1, rain: 90 })]), null, '< 0,2 mm → τίποτα');
});
test('καταιγίδα: πάντα «πιθανή»· κόκκινη μόνο με CAPE > 800 μέσα στο παράθυρο', () => {
  const hs = [H({ hr: 14 }), H({ hr: 15, code: 95, cape: 1200, mm: 4, gust: 30 }), H({ hr: 16, code: 96, cape: 900, mm: 9 }), H({ hr: 17 })];
  const inW = q => q.hr >= 15 && q.hr <= 16, outW = q => q.hr >= 20;
  const a = X.storm(hs, inW); assert.ok(a.inWin && a.red); assert.equal(a.first.hr, 15); assert.equal(a.last.hr, 16); assert.equal(a.mm, 9); assert.equal(a.gust, 30);
  assert.ok(!X.storm(hs, outW).red, 'εκτός παραθύρου → κεχριμπαρί');
  assert.ok(!X.storm([H({ code: 95, cape: 300 })], () => true).red, 'χωρίς CAPE > 800 → κεχριμπαρί');
  assert.ok(!X.storm([H({ code: 95, cape: null })], () => true).red, 'CAPE null → κεχριμπαρί');
  assert.equal(X.storm([H({ code: 80 })], () => true), null); assert.equal(X.C.capeRed, 800);
});
test('ομίχλη ανά τρόπο: σκάφος κεχριμπαρί < 1 km / κόκκινο < 200 m · ακτή πληροφορία · ψαροντούφεκο κεχριμπαρί· null ορατότητα → τίποτα', () => {
  assert.equal(X.fog([H({ vis: 800 })], 'boat').lv, 'amb'); assert.equal(X.fog([H({ vis: 150 })], 'boat').lv, 'red');
  assert.equal(X.fog([H({ vis: 150 })], 'shore').lv, 'info'); assert.equal(X.fog([H({ vis: 800 })], 'spear').lv, 'amb');
  assert.equal(X.fog([H({ vis: 400 })], 'boat').txt, '< 500 m'); assert.equal(X.fog([H({ code: 45, vis: null })], 'boat').txt, null);
  assert.equal(X.fog([H({ vis: null })], 'boat'), null); assert.equal(X.fog([H({ vis: 5000 })], 'boat'), null);
});
test('μπουρίνι: ριπές ≥ μέσος + 2 Bft ή λόγος ≥ 1,5 (ριπές ≥ 4 Bft) ή πτώση πίεσης ≥ 3 hPa σε 3 ώρες', () => {
  assert.equal(X.squall([H({ wind: 8, gust: 22 })]).kind, 'gust');
  assert.equal(X.squall([H({ wind: 4, gust: 8 })]), null, 'ριπές < 4 Bft → τίποτα');
  assert.equal(X.squall([H({ wind: 14, gust: 18 })]), null);
  const p = X.squall([H({ pres: 1015, gust: 9 }), H({ pres: 1014, gust: 9 }), H({ pres: 1013, gust: 9 }), H({ pres: 1011.5, gust: 9 })]); assert.equal(p.kind, 'pres'); assert.equal(p.drop, 3.5);
});
test('«αισθάνεσαι» στην πιο κρύα ώρα· «σε κίνηση» με άνεμο + 15 kn μόνο ως ≤ 10 °C', () => {
  const f = X.feel([H({ hr: 21, atp: 11 }), H({ hr: 1, atp: 8, temp: 10, wind: 6 }), H({ hr: 3, atp: 9 })]);
  assert.equal(f.cold, 8); assert.equal(f.lo.hr, 1); assert.ok(f.move != null && f.move < 8);
  assert.equal(X.feel([H({ atp: null })]), null); assert.equal(X.chill(20, 10), null);
});
test('δεδομένα: τα νέα hourly ζητούνται και περνούν στις ώρες (όχι στις legacy)· ο Δείκτης δεν τα διαβάζει', () => {
  const F = R('forecast.js');
  assert.match(F, /weather_code,rain,showers,visibility,apparent_temperature,cape&wind_speed_unit=kn/);
  assert.match(F, /rmm:nn\(at\('rain',i\)\),shw:nn\(at\('showers',i\)\),vis:nn\(at\('visibility',i\)\),atp:nn\(at\('apparent_temperature',i\)\),cape:nn\(at\('cape',i\)\)/);
  assert.doesNotMatch(R('score-core.js'), /\.cape|\.atp|\.vis\b/);
});
test('Ημέρες: μία θέση + «+N ακόμα» (≥ 44 px), σειρά προτεραιότητας, ⛔ στη μέρα με κόκκινη καταιγίδα, όχι 4ο πλακίδιο', () => {
  const V = R('v4/forecast-view.js'), C = R('v4/refine.css');
  assert.match(V, /wxIt\.sort\(function\(a,b\)\{ return a\.p-b\.p; \}\)/);
  assert.match(V, /p:1,g:'warn',lv:stRed\?'red':'amb',ic:'⚡'/); assert.match(V, /p:2,g:'warn'/); assert.match(V, /p:3,g:'warn',lv:'amb',ic:'≋'/); assert.match(V, /p:4,g:WXF\.lv==='info'/);
  assert.match(C, /\.fca \.fcamore\{[^}]*min-height:44px/);
  assert.match(V, /d\.safe&&stormRedDay\(d\)\?h\('b',\{class:'dsc no'/);
  assert.match(V, /tiles=h\('div',\{class:'fcatiles',role:'group'\},tl1,tl2,tl3\)/);
});
