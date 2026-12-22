// m-notif-d2c (Dinos 22/12/2026 15:26 «Δες και διόρθωσε», μετά τη δοκιμή του 1.14.360 στο κινητό):
// 1) κανόνας «από στεριά»: ο πρώτος (ενεργό fetch έως 5 km) έβγαζε έναν μόνο τομέα λίγο έξω από την Πάφο.
//    Νέος: στεριά από εκεί που φυσά (έως 25 km, και στις τρεις ακτίνες) ΚΑΙ ανοιχτή θάλασσα προς τα εκεί που φυσά.
// 2) προεπισκόπηση: μία γραμμή ανά μέρα για κοντινές τοποθεσίες, με το όνομα που βλέπεις στη λίστα.
// 3) το κουμπί γράφει «Όρια», υπάρχει και στο «Η θέση μου», και μια γραμμή λέει τι κάνει.
// Μόνο εφαρμογή: ο server παίρνει τον ίδιο αριθμό 16 bit (p.pl.sh) όπως πριν. Ο Δείκτης δεν αλλάζει.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';

const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const av = rd('v4/alerts-view.js');

/* ο πραγματικός κώδικας του κανόνα (ανάμεσα στους δείκτες) πάνω στον πραγματικό χάρτη ακτής */
function world() {
  const w = { LANG: 'el' }; w.window = w; w.atob = s => Buffer.from(s, 'base64').toString('binary');
  w.addEventListener = () => {}; w.document = { addEventListener() {}, getElementById() { return null; } }; w.localStorage = { getItem() { return null; }, setItem() {} };
  vm.createContext(w); vm.runInContext(rd('coastgrid.js'), w); vm.runInContext(rd('exposure.js'), w);
  const a = av.indexOf('/*@@LANDMASK*/'), b = av.indexOf('/*@@LANDMASKEND*/'); assert.ok(a > 0 && b > a, 'markers');
  vm.runInContext(av.slice(a, b) + '\nwindow.__lm=landMask;', w);
  const N = w.AlkyonExposure.names();
  return { w, names: (lat, lon) => { const m = w.__lm({ lat, lon }); return m == null ? null : N.filter((_, i) => (m >> i) & 1); }, mask: (lat, lon) => w.__lm({ lat, lon }) };
}
const has = (a, list) => list.every(x => a.includes(x)), none = (a, list) => list.every(x => !a.includes(x));

test('«from the land» off Paphos: north through east at the harbour and 2, 5 km out (the first rule gave a single sector there)', () => {
  const W = world();
  for (const [n, la, lo] of [['harbour', 34.752, 32.405], ['2 km SW', 34.741, 32.392], ['5 km SW', 34.722, 32.368]]) {
    const a = W.names(la, lo); assert.ok(a, n + ': a mask');
    assert.ok(has(a, ['Β', 'ΒΒΑ', 'ΒΑ', 'ΑΒΑ', 'Α']), n + ': N to E are from the land, got ' + a);
    assert.ok(none(a, ['ΝΑ', 'ΝΝΑ', 'Ν', 'ΝΝΔ', 'ΝΔ', 'ΔΝΔ', 'Δ']), n + ': the open-sea side is never «from the land», got ' + a);
  }
  const far = W.names(34.68, 32.31); assert.ok(far && has(far, ['ΒΒΑ', 'ΒΑ', 'ΑΒΑ']) && none(far, ['Ν', 'ΝΔ', 'Δ']), '12 km out: still the north-east, got ' + far);
});

test('the rule on other coasts: Latchi and Kyrenia (sea to the north), Larnaca (sea to the east), Protaras (sea to the east)', () => {
  const W = world();
  const lat = W.names(35.040, 32.395); assert.ok(has(lat, ['ΝΝΑ', 'Ν', 'ΝΝΔ']) && none(lat, ['Β', 'ΒΒΑ', 'ΒΒΔ', 'ΒΔ']), 'Latchi ' + lat);
  const ky = W.names(35.345, 33.32); assert.ok(has(ky, ['ΝΝΑ', 'Ν', 'ΝΝΔ']) && none(ky, ['Β', 'ΒΒΑ', 'ΒΒΔ']), 'Kyrenia ' + ky);
  const la = W.names(34.915, 33.640); assert.ok(has(la, ['Δ', 'ΔΒΔ', 'ΒΔ']) && none(la, ['Α', 'ΑΝΑ', 'ΝΑ']), 'Larnaca ' + la);
  const pr = W.names(35.012, 34.060); assert.ok(has(pr, ['ΝΔ', 'ΔΝΔ', 'Δ']) && none(pr, ['Α', 'ΑΒΑ', 'ΑΝΑ']), 'Protaras ' + pr);
});

test('a wind that takes you to the opposite shore is not «from the land»: Limassol with a north-easterly (Akrotiri is downwind)', () => {
  const W = world(), a = W.names(34.672, 33.045);
  assert.ok(has(a, ['ΒΒΔ', 'ΒΔ']), 'north-west is from the land, got ' + a);
  assert.ok(none(a, ['ΒΑ', 'ΑΒΑ']), 'north-east blows towards Akrotiri, not out to sea, got ' + a);
  assert.ok(none(a, ['ΝΑ', 'ΝΝΑ', 'Ν']), 'the sea side, got ' + a);
});

test('no mask where it cannot tell: far out at sea, outside the coast map, and with a bad place; the number is a 16-bit integer otherwise', () => {
  const W = world();
  assert.equal(W.mask(33.6, 31.0), null, 'about 150 km from any shore: no land within reach');
  assert.equal(W.mask(52.0, 4.0), null, 'outside the coast map');
  assert.equal(W.w.__lm(null), null); assert.equal(W.w.__lm({}), null);
  const m = W.mask(34.752, 32.405); assert.ok(Number.isInteger(m) && m > 0 && m < 65535, String(m));
  assert.equal(W.mask(34.752, 32.405), m, 'cached, same answer');
});

test('the server contract is unchanged: the app still sends on / off only together with sh, and forecast.js still reads bit = sector', () => {
  assert.match(av, /var sh=landMask\(p\); if\(sh==null\)\{ delete L\.on; delete L\.off; \} else L\.sh=sh;/);
  const fj = rd('forecast.js'); assert.match(fj, /\(\(P\.sh>>sec\)&1\)\?P\.off:P\.on/, 'the server rule did not change');
  assert.doesNotMatch(av, /d\.km<=LAND_KM/, 'the 5 km effective-fetch rule is gone');
  assert.match(av, /up<=LAND_UP&&dn>=Math\.max\(LAND_RAT\*up,LAND_DN\)/);
});

test('«My location» gets its own limits, kept on the device inside alkyon-notify and sent like any other place', () => {
  assert.match(av, /if\(q\.gpsLim&&typeof q\.gpsLim==='object'\) G0\.lim=q\.gpsLim;/);
  assert.match(av, /if\(p\.id==='gps'\)\{ var q=nt\(\); if\(v\) q\.gpsLim=v; else delete q\.gpsLim; setNt\(q\); \}/);
  assert.doesNotMatch(av, /if\(p\.id==='gps'\)\{ c3\.append\(lab\); return; \}/, 'the row for «My location» no longer stops before the button');
  assert.match(av, /class:'gdmplb'\+\(p\.id==='gps'\?' gdmplg':''\)/);
  assert.match(av, /gdmcog/, 'the sheet says which position the directions are for');
});

test('the button says «Limits», marks a shore limit, and a line under the title says what it does', () => {
  assert.match(av, /T\('Όρια: γενικά','Limits: general'\)/); assert.doesNotMatch(av, /T\('Γενικά όρια','General limits'\)/);
  assert.match(av, /\(co\?T\(' · ακτή',' · shore'\):''\)/);
  assert.match(av, /gdmplh/); assert.match(av, /πιο χαμηλό όριο όταν φυσά από στεριά/); assert.match(av, /a lower one for wind off the land/);
  assert.doesNotMatch(av.slice(av.indexOf('gdmplh'), av.indexOf('gdmplh') + 400), /ασφαλ|\bsafe/i);
});

test('preview: the name you see in the list, and one line per day for places within 15 km of each other (as one message would come)', () => {
  assert.match(av, /place:plName\(x\.p\),lat:\+x\.p\.lat,lon:\+x\.p\.lon,ord:xi/);
  assert.match(av, /var PV_NEAR_KM=15;/); const fj = rd('forecast.js'); assert.match(fj, /const SEA_NEAR_KM=15;/, 'same distance as the server');
  /* ο ίδιος ο κώδικας της συνένωσης, πάνω σε γραμμές */
  const a = av.indexOf('var kept=[]; rows.forEach('), b = av.indexOf('rows=kept;', a); assert.ok(a > 0 && b > a);
  const run = new Function('rows', 'PV_NEAR_KM', 'pvKm', av.slice(a, b) + 'return kept;');
  const km = (x, y) => { const R = Math.PI / 180, dx = (y.lon - x.lon) * R * Math.cos((x.lat + y.lat) / 2 * R), dy = (y.lat - x.lat) * R; return Math.sqrt(dx * dx + dy * dy) * 6371; };
  const rows = [
    { date: '2026-12-22', place: 'Η θέση μου', lat: 34.75, lon: 32.41, ord: 0 }, { date: '2026-12-22', place: 'Κοντά: Πάφος', lat: 34.76, lon: 32.40, ord: 1 }, { date: '2026-12-22', place: 'Κοντά: Γεροσκήπου', lat: 34.73, lon: 32.45, ord: 2, turb: true },
    { date: '2026-12-22', place: 'Λάτσι', lat: 35.04, lon: 32.39, ord: 3 },
    { date: '2026-12-23', place: 'Κοντά: Πάφος', lat: 34.76, lon: 32.40, ord: 1 }];
  const k = run(rows, 15, km);
  assert.deepEqual(k.map(r => [r.date, r.place, r.more || 0]), [['2026-12-22', 'Η θέση μου', 2], ['2026-12-22', 'Λάτσι', 0], ['2026-12-23', 'Κοντά: Πάφος', 0]]);
  assert.equal(k[0].turb, true, 'a murky-water note on a merged place is kept on the line');
  assert.match(av, /' \+'\+r\.more\+\(r\.more===1\?' κοντινή':' κοντινές'\)/);
});
