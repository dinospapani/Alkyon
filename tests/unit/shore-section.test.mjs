// shore-section 1.14.214 (Dinos 9/12 00:34, Κ6.5): «Τομή βυθού»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const R = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
function load() {
  const W = { AK: { h: () => ({}), T: (a) => a, EN: false, ls: { get: (k, d) => d, set() {} } }, addEventListener() {}, location: { hash: '' } };
  new Function('window', 'location', R('v4/section.js').replace('(function(){', '(function(){ var screen={};'))(W, W.location);
  return W.AK.section;
}
/* ψεύτικο πλέγμα: θάλασσα που βαθαίνει 1 m ανά 10 m προς τα ανατολικά (θετικό = θάλασσα, όπως μετά το ensureSign) */
function grid() { const w = 400, h = 400, d = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d[y * w + x] = x < 200 ? -5 : (x - 200) * 0.0011 * 111320 * 0.1;
  return { w, h, data: d, x0: 33 - 200 / 960, y0: 35 + 200 / 960, dx: 1 / 960, dy: -1 / 960, nodata: null }; }
test('τομή: 0 m στην ακτή, ομαλή άνοδος, βαθαίνει προς τα ανοιχτά· διαγράμμιση όπου ο χάρτης λέει στεριά', () => {
  const S = load(), g = grid();
  const P = S._profile({ lat: 35, lon: 33.0002, brg: 90, L: 150, grid: g, hab: null, mine: null });
  assert.equal(P.length, 151); assert.equal(P[0].z, 0); assert.ok(P[30].z < P[60].z && P[60].z < P[150].z);
  const U = S._profile({ lat: 35, lon: 33.0002, brg: 270, L: 150, grid: g, hab: null, mine: null });
  assert.ok(U.slice(30).every(q => q.unk), 'προς τη στεριά = άγνωστο βάθος');
});
test('τα δικά σου βάθη (Ο βυθός μου / Μέτρησα εδώ) υπερισχύουν κοντά στη γραμμή', () => {
  const S = load(), g = grid(), base = { lat: 35, lon: 33.0002, brg: 90, L: 150, grid: g, hab: null };
  const P0 = S._profile(Object.assign({ mine: null }, base)); const p60 = P0[60];
  const P1 = S._profile(Object.assign({ mine: { cells: [{ lat: p60.lat, lon: p60.lon, d: 2 }] } }, base));
  assert.equal(P1[60].src, 'mine'); assert.ok(Math.abs(P1[60].z - 2) < 0.3); assert.equal(P1[140].src, 'emod');
});
test('χρώματα ΤΑΘΕ → τύπος βυθού', () => {
  const S = load();
  assert.equal(S._cyKind(0, 0x79, 0x26, 255), 'posi'); assert.equal(S._cyKind(0x91, 0x91, 0x91, 255), 'rock');
  assert.equal(S._cyKind(0xF2, 0xF2, 0, 255), 'cymo'); assert.equal(S._cyKind(0x88, 0xE3, 0xB6, 255), 'other'); assert.equal(S._cyKind(0, 0, 0, 0), 'none');
});
test('συνδέσεις: Χάρτης (Εργαλεία + κάρτα σημείου), Πρόγνωση, φόρτωση, ΕΛ/EN «Τι νέο»· δεν το διαβάζουν βαθμός/Καλύτερα σημεία', () => {
  const mv = R('v4/map-view.js'); assert.match(mv, /act\('sect',T\('Τομή βυθού','Seabed section'\)/); assert.match(mv, /class:'wcsect'/);
  assert.match(R('v4/forecast-view.js'), /B\.openSection\(p\.lat,p\.lon\)/);
  assert.match(R('v4/lazy.js'), /'section\.js'/); assert.match(R('v4/sw.js'), /'section\.js'/);
  const hp = R('v4/help.js'), i = hp.indexOf("['1.14.214'"); assert.ok(i > 0); assert.match(hp.slice(i, i + 1600), /Seabed section/);
  for (const f of ['forecast.js', 'score-core.js', 'v4/bestspot.js']) assert.doesNotMatch(R(f), /section\.js|AK\.section|B\.section/);
});
