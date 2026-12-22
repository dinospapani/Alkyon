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
  vm.runInContext(av.slice(a, b) + '\nwindow.__lm=landMask; window.__lu=landUnsure;', w);
  const N = w.AlkyonExposure.names(), nm = m => N.filter((_, i) => (m >> i) & 1);
  return { w, names: (lat, lon) => { const m = w.__lm({ lat, lon }); return m == null ? null : nm(m); }, unsure: (lat, lon) => nm(w.__lu({ lat, lon })), mask: (lat, lon) => w.__lm({ lat, lon }), su: (lat, lon) => w.__lu({ lat, lon }) };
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
  const fu = W.unsure(34.68, 32.31); assert.ok(has(fu, ['Β', 'Α']), '12 km out: north and east are borderline, not «onshore», got ' + fu);
});

test('the rule on other coasts: Latchi and Kyrenia (sea to the north), Larnaca (sea to the east), Protaras (sea to the east)', () => {
  const W = world();
  const lat = W.names(35.040, 32.395); assert.ok(has(lat, ['ΝΝΑ', 'Ν', 'ΝΝΔ']) && none(lat, ['Β', 'ΒΒΑ', 'ΒΒΔ', 'ΒΔ']), 'Latchi ' + lat);
  const ky = W.names(35.345, 33.32); assert.ok(has(ky, ['ΝΝΑ', 'Ν', 'ΝΝΔ']) && none(ky, ['Β', 'ΒΒΑ', 'ΒΒΔ']), 'Kyrenia ' + ky);
  const la = W.names(34.915, 33.640); assert.ok(has(la, ['Δ', 'ΔΒΔ', 'ΒΔ']) && none(la, ['Α', 'ΑΝΑ', 'ΝΑ']), 'Larnaca ' + la);
  const pr = W.names(35.012, 34.060); assert.ok(has(pr, ['ΝΔ', 'ΔΝΔ', 'Δ']) && none(pr, ['Α', 'ΑΒΑ', 'ΑΝΑ']), 'Protaras ' + pr);
});

test('borderline sectors (ChatGPT P1): a sector where only some of the three rays qualify is «unsure», never both, and a bay does not turn an offshore wind into an onshore one', () => {
  const W = world();
  for (const [la, lo] of [[34.752, 32.405], [34.741, 32.392], [34.68, 32.31], [35.040, 32.395], [35.076, 32.395], [34.672, 33.045], [34.915, 33.640], [35.345, 33.32], [34.726, 33.338]]) {
    const m = W.mask(la, lo), u = W.su(la, lo); assert.ok(Number.isInteger(m) && Number.isInteger(u)); assert.equal(m & u, 0, 'a sector is either from the land or unsure, not both');
  }
  /* Λεμεσός, μόλος: ο βοριάς σε απομακρύνει από την ακτή ακόμη κι αν απέναντι (Ακρωτήρι) υπάρχει στεριά σε λίγα km */
  const a = W.names(34.672, 33.045), u = W.unsure(34.672, 33.045);
  assert.ok(has(a, ['Β', 'ΒΒΔ', 'ΒΔ']), 'north to north-west is from the land, got ' + a);
  assert.ok(a.includes('ΒΑ') || u.includes('ΒΑ'), 'north-east is from the land or at least borderline (it used to be dropped because Akrotiri is 8 km downwind), got ' + a + ' / ' + u);
  assert.ok(none(a.concat(u), ['ΝΑ', 'ΝΝΑ']), 'the open-sea side is neither, got ' + a + ' / ' + u);
  assert.match(av, /LAND_DN=3,/, 'the opposite shore only needs to be 3 km away, not 10');
  assert.match(av, /if\(n===3\) m\|=\(1<<i\); else if\(n>0\) u\|=\(1<<i\);/);
});

test('server: in an unsure sector the stricter of the two limits applies; old payloads without su behave exactly as before', async () => {
  const { loadNew } = await import('./score-load.mjs'); const { PF } = loadNew({ now: '2026-11-09T04:00:00Z', storage: null });
  const gd = PF.goodCfg({ gd: { m: 'sea', hs: 0, he: 24, n: 3 } }), T0 = '2026-11-08T23:00';
  const hours = f => Array.from({ length: 24 }, (_, hr) => Object.assign({ hr, t: '2026-11-09T' + String(hr).padStart(2, '0') + ':00', safe: true, wind: 12, gust: 16, code: 1, wave: 0.2 }, f(hr)));
  const d = { date: '2026-11-09', rise: 6.3, set: 16.8, hours: hours(hr => ({ dir: hr < 8 ? 0 : hr < 16 ? 90 : 180 })) }; /* 00–07 από Β (τομέας 0), 08–15 από Α (τομέας 4), 16–23 από Ν (τομέας 8) */
  const win = pl => { const r = PF.seaWindow(d, gd, T0, { pl }); return r ? [r.s, r.e] : null; };
  const sh = 0b1, su = 1 << 4; /* Β = από στεριά, Α = οριακό, Ν = προς στεριά */
  assert.deepEqual(win({ sh, su, on: 15, off: 8 }), [16, 23], 'off 8 blocks the north; the east is unsure so the stricter (8) blocks it too; the south uses on 15');
  assert.deepEqual(win({ sh, on: 15, off: 8 }), [8, 23], 'without su the east counts as onshore, as before');
  assert.deepEqual(win({ sh, su, on: 8, off: 15 }), [0, 7], 'the other way round: the unsure sector takes the stricter «on» 8');
  assert.deepEqual(win({ sh, su, off: 8 }), [16, 23], 'only «off» set: it is the stricter one available in the unsure sector');
  assert.deepEqual(win({ sh, su, on: 15, off: 15 }), [0, 23]);
  assert.deepEqual(JSON.parse(JSON.stringify(PF.placeLim({ pl: { wind: 15, sh, su, off: 8 } }))), { wind: 15, off: 8, sh, su });
  assert.equal(PF.placeLim({ pl: { wind: 15, sh, su: 70000, off: 8 } }).su, undefined, 'a bad su is dropped');
  assert.equal(PF.placeLim({ pl: { wind: 15, su, off: 8 } }).su, undefined, 'su never travels without sh');
});

test('only borderline sectors (ChatGPT round 2, P1): sh = 0 with su ≠ 0 is kept, sent, and applied by the server; nothing at all is still «cannot tell»', async () => {
  /* ψεύτικος χάρτης: μια λεπτή λωρίδα στεριάς ακριβώς στον βορρά (±2°), 1–2 km από το σημείο → μόνο η κεντρική ακτίνα του τομέα Β τη βρίσκει */
  const a = av.indexOf('/*@@LANDMASK*/'), b = av.indexOf('/*@@LANDMASKEND*/'), D = Math.PI / 180, O = { lat: 34.5, lon: 32.0 };
  const mk = wedge => { const w = {}; w.window = w; w.AlkyonExposure = { computeCached: () => ({ lat: O.lat, lon: O.lon, dirs: Array.from({ length: 16 }, (_, i) => ({ i })) }),
      isLand: (la, lo) => { const dy = (la - O.lat) * D * 6371, dx = (lo - O.lon) * D * 6371 * Math.cos(O.lat * D), r = Math.hypot(dx, dy), br = (Math.atan2(dx, dy) / D + 360) % 360, off = Math.min(br, 360 - br); return wedge && r >= 1 && r <= 2 && off <= 2 ? 1 : 0; } };
    vm.createContext(w); vm.runInContext(av.slice(a, b) + '\nwindow.__c=landCalc; window.__m=landMask; window.__u=landUnsure;', w); return w; };
  const w = mk(true); assert.equal(w.__m(O), 0, 'no sector is clearly from the land'); assert.equal(w.__u(O), 1, 'the north is borderline'); assert.notEqual(w.__c(O), null);
  const none0 = mk(false); assert.equal(none0.__c(O), null, 'no land anywhere: still no mask, the section stays hidden'); assert.equal(none0.__u(O), 0);
  assert.match(av, /\(m===65535\|\|\(m===0&&u===0\)\)\?null:\{sh:m,su:u\}/);
  assert.match(av, /Καμία κατεύθυνση δεν είναι καθαρά από στεριά εδώ\./, 'the sheet has a sentence for the empty list');
  const { loadNew } = await import('./score-load.mjs'); const { PF } = loadNew({ now: '2026-11-09T04:00:00Z', storage: null });
  assert.deepEqual(JSON.parse(JSON.stringify(PF.placeLim({ pl: { wind: 15, sh: 0, su: 1, off: 8 } }))), { wind: 15, off: 8, sh: 0, su: 1 }, 'the server accepts sh = 0');
  const gd = PF.goodCfg({ gd: { m: 'sea', hs: 0, he: 24, n: 3 } }), d = { date: '2026-11-09', rise: 6.3, set: 16.8, hours: Array.from({ length: 24 }, (_, hr) => ({ hr, t: '2026-11-09T' + String(hr).padStart(2, '0') + ':00', safe: true, wind: 12, gust: 16, code: 1, wave: 0.2, dir: hr < 12 ? 0 : 180 })) };
  const r = PF.seaWindow(d, gd, '2026-11-08T23:00', { pl: { sh: 0, su: 1, off: 8 } }); assert.deepEqual([r.s, r.e], [12, 23], 'the north (borderline) takes «off» 8; the south has no extra limit');
});

test('no mask where it cannot tell: far out at sea, outside the coast map, and with a bad place; the number is a 16-bit integer otherwise', () => {
  const W = world();
  assert.equal(W.mask(33.6, 31.0), null, 'about 150 km from any shore: no land within reach');
  assert.equal(W.mask(52.0, 4.0), null, 'outside the coast map');
  assert.equal(W.w.__lm(null), null); assert.equal(W.w.__lm({}), null);
  const m = W.mask(34.752, 32.405); assert.ok(Number.isInteger(m) && m > 0 && m < 65535, String(m));
  assert.equal(W.mask(34.752, 32.405), m, 'cached, same answer');
});

test('the wire: on / off still travel only together with sh; su is added only when there are unsure sectors; the 5 km rule is gone', () => {
  assert.match(av, /var sh=landMask\(p\); if\(sh==null\)\{ delete L\.on; delete L\.off; \} else L\.sh=sh; if\(sh!=null&&landUnsure\(p\)\) L\.su=landUnsure\(p\);/);
  const fj = rd('forecast.js'); assert.match(fj, /lim=\(\(P\.sh>>sec\)&1\)\?P\.off:P\.on/, 'bit = sector, as before');
  assert.doesNotMatch(av, /d\.km<=LAND_KM/, 'the 5 km effective-fetch rule is gone');
  assert.match(av, /up<=LAND_UP&&dn>=Math\.max\(LAND_RAT\*up,LAND_DN\)/);
  assert.match(av, /T\(' Οριακά: ',' Borderline: '\)/, 'the sheet names the unsure sectors and says the stricter limit applies');
});

test('«My location» gets its own limits, kept on the device inside alkyon-notify and sent like any other place', () => {
  assert.match(av, /if\(q\.gpsLim&&typeof q\.gpsLim==='object'\) G0\.lim=q\.gpsLim;/);
  assert.match(av, /if\(p\.id==='gps'\)\{ var q=nt\(\); if\(v\) q\.gpsLim=v; else delete q\.gpsLim; setNt\(q\); \}/);
  assert.doesNotMatch(av, /if\(p\.id==='gps'\)\{ c3\.append\(lab\); return; \}/, 'the row for «My location» no longer stops before the button');
  assert.match(av, /class:'gdmplb'\+\(p\.id==='gps'\?' gdmplg':''\)/);
  assert.match(av, /gdmcog/, 'the sheet says which position the directions are for'); assert.match(av, /function gpsWhen\(\)/, 'with the time of that position');
});

test('the button says «Limits», marks a shore limit, and a line under the title says what it does', () => {
  /* ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ m-notif-ux1 (Dinos 22/12 16:54): η γραμμή ορίων είναι πλέον κάτω από κάθε τοποθεσία, με τα όρια γραμμένα και «Αλλαγή ›»· το όριο στεριάς φαίνεται με την τιμή του */
  assert.match(av, /T\('Δικά της όρια','Custom limits'\):T\('Γενικά όρια','Default limits'\)/); assert.match(av, /T\('Αλλαγή ›','Edit ›'\)/);
  assert.match(av, /T\('Από στεριά: έως ','Wind from land: up to '\)\+wtx\(own\.off\)/);
  assert.match(av, /gdmplh/); assert.match(av, /τι ισχύει όταν φυσά από στεριά/); assert.match(av, /when the wind blows from land out to sea/);
  assert.doesNotMatch(av.slice(av.indexOf('gdmplh'), av.indexOf('gdmplh') + 400), /ασφαλ|\bsafe/i);
});

test('preview: the name you see in the list, and one line per day for places within 15 km of each other with the same hours (as one message would come)', () => {
  assert.match(av, /place:plName\(x\.p\),lat:\+x\.p\.lat,lon:\+x\.p\.lon,ord:xi/);
  assert.match(av, /var PV_NEAR_KM=15;/); const fj = rd('forecast.js'); assert.match(fj, /const SEA_NEAR_KM=15;/, 'same distance as the server');
  /* ο ίδιος ο κώδικας της συνένωσης, πάνω σε γραμμές */
  const a = av.indexOf('var kept=[]; rows.forEach('), b = av.indexOf('rows=kept;', a); assert.ok(a > 0 && b > a);
  const run = new Function('rows', 'PV_NEAR_KM', 'pvKm', av.slice(a, b) + 'return kept;');
  const km = (x, y) => { const R = Math.PI / 180, dx = (y.lon - x.lon) * R * Math.cos((x.lat + y.lat) / 2 * R), dy = (y.lat - x.lat) * R; return Math.sqrt(dx * dx + dy * dy) * 6371; };
  const D = { s: 6, e: 17 }, rows = [
    { date: '2026-12-22', place: 'Η θέση μου', lat: 34.75, lon: 32.41, ord: 0, win: D }, { date: '2026-12-22', place: 'Κοντά: Πάφος', lat: 34.76, lon: 32.40, ord: 1, win: { s: 6, e: 17 } }, { date: '2026-12-22', place: 'Κοντά: Γεροσκήπου', lat: 34.73, lon: 32.45, ord: 2, win: D, turb: true },
    { date: '2026-12-22', place: 'Λάτσι', lat: 35.04, lon: 32.39, ord: 3, win: D },
    { date: '2026-12-23', place: 'Κοντά: Πάφος', lat: 34.76, lon: 32.40, ord: 1, win: D },
    /* έλεγχος ChatGPT (P1): κοντινή τοποθεσία με ΑΛΛΕΣ ώρες μένει χωριστή γραμμή */
    { date: '2026-12-23', place: 'Κοντά: Γεροσκήπου', lat: 34.73, lon: 32.45, ord: 2, win: { s: 14, e: 17 } }];
  const k = run(rows, 15, km);
  assert.deepEqual(k.map(r => [r.date, r.place, r.more || 0]), [['2026-12-22', 'Η θέση μου', 2], ['2026-12-22', 'Λάτσι', 0], ['2026-12-23', 'Κοντά: Πάφος', 0], ['2026-12-23', 'Κοντά: Γεροσκήπου', 0]]);
  assert.equal(k[0].turb, true, 'a murky-water note on a merged place is kept on the line');
  assert.match(av, /' \+'\+r\.more\+\(r\.more===1\?' κοντινή':' κοντινές'\)/);
});
