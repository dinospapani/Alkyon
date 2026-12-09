/* hab-unified 1.14.225 (Dinos 9/12 12:21–12:25): ενιαίο υπόμνημα· μία συνάρτηση χρώμα → κατηγορία για όλες τις πηγές (στρώση + Τομή) */
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm';
const src = fs.readFileSync('v4/habitat.js', 'utf8');
function load() {
  const AK = { T: (a, b) => a, ls: { get: () => false, set() {} }, h: () => ({}) };
  const ctx = { window: { AK }, document: { body: {}, createElement: () => ({}) }, setTimeout: () => 0, navigator: {}, localStorage: { getItem: () => null }, MutationObserver: function () { this.observe = () => {}; }, console };
  ctx.window.window = ctx.window; vm.createContext(ctx); vm.runInContext(src.replace(/window\.AK/g, 'window.AK'), ctx); return AK;
}
test('hab-unified: χρώμα → κατηγορία για ΤΑΘΕ / ΕΛΚΕΘΕ / EUSeaMap', () => {
  const B = load(), c = B.habCat, x = h => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), 255];
  assert.equal(c('cy', ...x('007926')), 'posi'); assert.equal(c('cy', ...x('F2F200')), 'grass'); assert.equal(c('cy', ...x('919191')), 'rock'); assert.ok(!['posi','grass','sand','mud','coarse','rock'].includes(c('cy', ...x('88E3B6'))), 'ανοιχτή θάλασσα ΤΑΘΕ: χωρίς χρώμα στο υπόμνημα');
  assert.equal(c('gr', 170, 170, 170, 255), 'posi'); assert.equal(c('gr', 0, 0, 0, 0), null);
  const eu = { BDBDBD: 'rock', A1D99B: 'grass', '9ECAE1': 'coarse', BCBDDC: 'coarse', FC9272: 'sand', FEC44F: 'mud', D9D9D9: 'rock', '41AB5D': 'grass', FB6A4A: 'sand', FE9929: 'mud' };
  for (const [h, k] of Object.entries(eu)) assert.equal(c('eu', ...x(h)), k, h);
  assert.equal(c('eu', 10, 200, 10, 255), null, 'άγνωστο χρώμα = χωρίς δεδομένο');
});
test('hab-unified: σειρά πηγών (Κύπρος → ΤΑΘΕ, Ελλάδα → ΕΛΚΕΘΕ + EUSeaMap, αλλού EUSeaMap) και ίδιες κατηγορίες υπομνήματος', () => {
  const B = load(); assert.equal(B.habitat.region(34.77, 32.42), 'cy'); assert.equal(B.habitat.region(36.2, 28.1), 'gr'); assert.equal(B.habitat.region(37.5, 15.1), 'eu');
  assert.deepEqual(Object.keys(B.habitat.cat), ['posi', 'grass', 'sand', 'mud', 'coarse', 'rock']);
  assert.ok(src.includes('doi:10.17882/87740') && src.includes('Panayotidis') && src.includes('CC-BY 4.0'));
});
test('hab-unified: η Τομή χρησιμοποιεί την ίδια συνάρτηση (B.habCat) και κανένας βαθμός δεν διαβάζει τον βιότοπο', () => {
  const s = fs.readFileSync('v4/section.js', 'utf8'); assert.match(s, /B\.habCat\(src,r,g,b,a\)/); assert.match(s, /return 'posi'; \} \}/);
  for (const f of ['score-core.js', 'forecast.js', 'personal.js', 'v4/bestspot.js', 'v4/species-spots.js']) assert.ok(!/habCat|greek_seagrass/.test(fs.readFileSync(f, 'utf8')), f);
});
