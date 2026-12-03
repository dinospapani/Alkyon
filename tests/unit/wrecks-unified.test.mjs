/* wrecks-unified (3/12/2026): ένα σημάδι για όλα τα ναυάγια, ένα ναυάγιο από πολλές πηγές = ένα σημάδι, άγνωστο βάθος,
   τα Καλύτερα σημεία μετρούν μόνο ναυάγια με γνωστό βάθος, ο AlkyonScore / βαθμός τόπου δεν αλλάζουν. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

function wrecks(extra = {}) {
  const ctx = { window: Object.assign({ AK: Object.assign({ h: () => ({ append() {} }), T: (a) => a }, extra.AK || {}), addEventListener: () => {} }, extra.win || {}),
    document: { body: { classList: { contains: () => false } } }, setTimeout: () => 0, clearTimeout: () => {}, MutationObserver: function () { this.observe = () => {}; },
    fetch: () => Promise.reject(new Error('net')) };
  ctx.window.window = ctx.window; vm.createContext(ctx); vm.runInContext(rd('v4/wrecks.js'), ctx); return ctx.window.AK.wrecks;
}

test('ένα ναυάγιο από EMODnet και OpenStreetMap = ένα σημάδι· το όνομα και το βάθος συμπληρώνονται', () => {
  const W = wrecks();
  const m = W._merge([
    { lat: 34.73268, lon: 32.4149, d: null, wd: 40, name: '', type: 'cargo', yr: 1980, src: ['e'] },
    { lat: 34.7330, lon: 32.4152, d: 25, name: 'White Stars', src: ['o'] },     /* ~45 m */
    { lat: 34.73269, lon: 32.41491, d: null, name: 'WHITE STARS', src: ['s'] },
    { lat: 34.7340, lon: 32.4150, d: 12, name: 'Vera K', src: ['o'] },          /* ~150 m αλλά άλλο όνομα: χωριστό */
    { lat: 34.80, lon: 32.50, d: 30, name: 'Far', src: ['e'] }], []);
  assert.equal(m.length, 3, JSON.stringify(m));
  const ws = m.find(x => x.name === 'White Stars');
  assert.ok(ws, 'όνομα από το OSM'); assert.equal(ws.d, 25); assert.equal(ws.wd, 40); assert.equal(ws.yr, 1980); assert.deepEqual([...ws.src].sort(), ['e', 'o', 's']);
  assert.ok(m.some(x => x.name === 'Vera K'));
});

test('ίδιο όνομα με κοινή λέξη (EMODnet «White Star (Ivana Ivanova)» = OSM «White Stars»), όχι με κοινό «Agios»', () => {
  const W = wrecks();
  assert.equal(W._merge([{ lat: 34.73235, lon: 32.41437, d: 12.8, name: 'White Star (Ivana Ivanova)', src: ['e'] }, { lat: 34.73268, lon: 32.4149, d: null, name: 'White Stars', src: ['s'] }], []).length, 1);
  assert.equal(W._merge([{ lat: 35, lon: 33, d: 10, name: 'Agios Georgios', src: ['e'] }, { lat: 35.0005, lon: 33, d: 10, name: 'Agios Nikolaos', src: ['o'] }], []).length, 2);
});

test('όπου έχεις δικό σου σημείο «ναυάγιο», το δημόσιο δεν φαίνεται', () => {
  const W = wrecks();
  const m = W._merge([{ lat: 34.9, lon: 33.6, d: 14, name: 'Zenobia', src: ['e'] }, { lat: 35.0, lon: 33.0, d: 9, name: '', src: ['e'] }], [{ lat: 34.9005, lon: 33.6003 }]);
  assert.equal(m.length, 1); assert.equal(m[0].lat, 35.0);
});

test('gather: EMODnet + shoals.js, χωρίς δίκτυο, μέσα στα όρια', () => {
  const ctx = { window: {} }; vm.createContext(ctx); vm.runInContext(rd('shoals.js'), ctx);
  const W = wrecks({ win: { ALKYON_SHOALS: ctx.window.ALKYON_SHOALS } });
  W._put('30_30', [[34.73268, 32.4149, null, 38, '', 'unknown', null]]);
  const g = W._gather({ s: 34.72, n: 34.74, w: 32.40, e: 32.43 });
  const ws = g.filter(x => Math.abs(x.lat - 34.73268) < 0.001);
  assert.equal(ws.length, 1, JSON.stringify(g)); assert.equal(ws[0].name, 'White Stars'); assert.deepEqual([...ws[0].src].sort(), ['e', 's']);
  assert.ok(g.every(x => x.lat >= 34.72 && x.lat <= 34.74));
});

test('ίδιο σχήμα για δικά σου και δημόσια· όχι ⚓· γραμμές στο Υπόμνημα ΕΛ/EN', () => {
  const W = wrecks(), mv = rd('v4/map-view.js');
  const g = mv.match(/var WGLYPH='([^']+)'/)[1]; assert.equal(g, W.glyph);
  assert.ok(!/⚓/.test(rd('v4/wrecks.js').split('\n').filter(l => !l.trim().startsWith('/*') && !l.trim().startsWith('-') && !l.includes('όχι ⚓')).join('\n')), 'όχι ⚓ στο σημάδι');
  assert.ok(mv.includes("T('Ναυάγιο (δημόσια δεδομένα)','Wreck (public data)')") && mv.includes("T('Σημείο: ναυάγιο (δικό σου)','Spot: wreck (yours)')"));
  assert.ok(rd('v4/wrecks.js').includes('Depth: unknown') && rd('v4/wrecks.js').includes('ODbL 1.0') && rd('v4/wrecks.js').includes('Not for navigation'));
});

test('Καλύτερα σημεία: μόνο ναυάγια με γνωστό βάθος· AlkyonScore και βαθμός τόπου δεν διαβάζουν ναυάγια', () => {
  const bs = rd('v4/bestspot.js');
  assert.ok(bs.includes('w.d!=null&&w.d<=TP.d[2]'));
  for (const f of ['score-core.js', 'score-config.js', 'forecast.js', 'personal.js', 'v4/species-spots.js'])
    assert.ok(!/B\.wrecks|AK\.wrecks|seabed\/wr_|ALKYON_SHOALS/.test(rd(f)), f);
  /* εργαλείο: άγνωστο βάθος μπαίνει, πολεμικά/προστατευόμενα και > 300 m μένουν έξω */
  const tb = rd('tools/seabed_build.py');
  assert.ok(/if d is not None and \(d<=0 or d>300\)/.test(tb) && /BAD\.search/.test(tb) && /MIL\.search/.test(tb));
});
