/* route-safe (Dinos 3/12/2026, μετά τον έλεγχο Πάφος → Λατσί): ακτογραμμή OSM σε πλακίδια, μπαινοβγαίνει στο λιμάνι χωρίς να κόψει
   κυματοθραύστη/μώλο, ξέρες με άγνωστο βάθος 150 m (200 m όσες σκεπάζονται), προειδοποίηση όταν λείπει η ακτογραμμή. Χωρίς δίκτυο. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

function load(gridFn) {
  const win = { AlkyonBathy: { fetchGrid: () => Promise.resolve(gridFn ? gridFn() : null) } };
  const ctx = vm.createContext({ window: win, console, Response, setTimeout, clearTimeout,
    fetch: (u) => { const f = path.join(ROOT, String(u).replace(/^(\.\.\/)+/, '')); return fs.existsSync(f) ? Promise.resolve(new Response(fs.readFileSync(f))) : Promise.resolve(new Response('', { status: 404 })); } });
  vm.runInContext(SRC('route.js'), ctx); return win.AlkyonRoute;
}
const xs = (p1, p2, p3, p4) => { const d = (p2[1] - p1[1]) * (p4[0] - p3[0]) - (p2[0] - p1[0]) * (p4[1] - p3[1]); if (!d) return false; const ua = ((p4[1] - p3[1]) * (p1[0] - p3[0]) - (p4[0] - p3[0]) * (p1[1] - p3[1])) / d, ub = ((p2[1] - p1[1]) * (p1[0] - p3[0]) - (p2[0] - p1[0]) * (p1[1] - p3[1])) / d; return ua > 0 && ua < 1 && ub > 0 && ub < 1; };
function crossings(pts, L, from = 0) { let n = 0; for (let k = from + 1; k < pts.length; k++) for (const ln of L) for (let i = 1; i < ln.length; i++) if (xs(pts[k - 1], pts[k], ln[i - 1], ln[i])) n++; return n; }

test('πλακίδια ακτογραμμής: Κύπρος (Πάφος, Λατσί) με τους λιμενοβραχίονες, index και αρχεία', async () => {
  const ix = JSON.parse(SRC('coast/index.json')); assert.ok(ix.tiles.includes('c_34_32') && ix.tiles.includes('c_35_32')); assert.match(ix.src, /ODbL/);
  const R = load(); const L = await R._coastLines({ s: 35.03, n: 35.05, w: 32.38, e: 32.41 });
  assert.ok(L.length > 0);
  /* ο κυματοθραύστης του Λατσιού (35.0424, 32.395–32.3975) υπάρχει στην ακτογραμμή */
  assert.ok(L.some(ln => ln.some(p => Math.abs(p[0] - 35.0424) < 0.0003 && p[1] > 32.395 && p[1] < 32.3976)));
});

test('Λατσί: από τη λεκάνη βγαίνει από την είσοδο (ανατολικά), όχι πάνω από τον κυματοθραύστη', async () => {
  const R = load(); const p = [35.0413, 32.3953], q = [35.047, 32.39];
  const L = await R._coastLines({ s: 35.02, n: 35.06, w: 32.37, e: 32.42 });
  const pts = R._fineLeg(p, q, L, 250); assert.ok(pts, 'βρέθηκε δρόμος');
  assert.equal(crossings([p, q], L) > 0, true, 'η ευθεία κόβει τον κυματοθραύστη');
  assert.equal(crossings(pts, L), 0, JSON.stringify(pts));
  assert.ok(pts.some(x => x[1] > 32.3976), 'περνά από την ανατολική άκρη');
});

test('Πάφος: από το λιμάνι (θέση πάνω στην προβλήτα) βγαίνει από την είσοδο γύρω από τον μόλο', async () => {
  const R = load(); const p = [34.7548, 32.4072], q = [34.752, 32.398];
  const L = await R._coastLines({ s: 34.73, n: 34.78, w: 32.38, e: 32.43 });
  const pts = R._fineLeg(p, q, L, 250); assert.ok(pts);
  assert.equal(crossings(pts, L, 1), 0, 'μετά το πρώτο βήμα (από την προβλήτα στο νερό) δεν κόβει ακτή ή μόλο');
  assert.ok(pts.some(x => x[1] > 32.4093), 'γύρω από την άκρη του μόλου');
});

test('ξέρες με άγνωστο βάθος: 150 m (200 m όσες σκεπάζονται)· χωρίς opt.wide 50 m όπως πριν', () => {
  const R = load(); const N = 120, g = { x0: 33, y0: 34.5, dx: 1 / 2000, dy: 1 / 2000, w: N, h: N, data: new Float32Array(N * N).fill(20) };
  const P = R._prep(g, []), bb = { s: 34.5, n: 34.56, w: 33, e: 33.06 }, c = [34.53, 33.03];
  const area = (b) => b.reduce((a, v) => a + (v ? 1 : 0), 0);
  const old = area(R._safety(P, { minDepth: 3, shoals: [[c[0], c[1], null, 'R', '']] }, bb).blk);
  const wide = area(R._safety(P, { minDepth: 3, wide: true, shoals: [[c[0], c[1], null, 'R', '']] }, bb).blk);
  const awash = area(R._safety(P, { minDepth: 3, wide: true, shoals: [[c[0], c[1], null, 'c', '']] }, bb).blk);
  assert.ok(old > 0 && wide > old * 3 && awash > wide, [old, wide, awash].join(','));
  const deep = area(R._safety(P, { minDepth: 3, wide: true, shoals: [[c[0], c[1], 17, 'w', '']] }, bb).blk);
  assert.equal(deep, 0, 'ναυάγιο στα 17 m δεν εμποδίζει');
});

test('μπάρα: προειδοποίηση όταν λείπει η ακτογραμμή ή ο δρόμος του λιμανιού (ΕΛ/EN)', () => {
  const run = (en) => { const ctx = vm.createContext({ window: { AK: { T: (a, b) => (en ? b : a), ls: { get: (k, d) => d } } } }); vm.runInContext(SRC('v4/navsafe.js'), ctx); return ctx.window.AK.navSafe; };
  const el = run(false), en = run(true);
  assert.match(el.status({ pts: [[0, 0], [1, 1]], coast: 'grid' }, 200, 3).txt, /Χωρίς ακριβή ακτογραμμή/);
  assert.match(en.status({ pts: [[0, 0], [1, 1]], harbour: 'fail' }, 200, 3).txt, /harbour/);
  assert.ok(!/[α-ω]/i.test(en.status({ coast: 'grid' }, 200, 3).txt));
  assert.equal(el.status({ pts: [[0, 0], [1, 1]], coast: 'osm', safety: { shallow: 0, shoals: 0 } }, 200, 3), null);
});

test('route-safe: ο AlkyonScore και ο βαθμός τόπου δεν αγγίζουν τη διαδρομή· τα πλακίδια ακτής χτίζονται στο coastline-sync', () => {
  for (const f of ['score-core.js', 'score-config.js', 'v4/bestspot.js']) assert.ok(!/AlkyonRoute|coast\/c_/.test(SRC(f)), f);
  assert.match(SRC('.github/workflows/coastline-sync.yml'), /coast_tiles_build\.py/);
});
