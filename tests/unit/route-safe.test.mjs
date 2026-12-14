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

/* routefix (Dinos 13/12 13:20 «Ναι όλα», brief claude/alkyon-routefix-brief-2026-12-13.md): διορθώσεις 1–6 με αποθηκευμένα πλέγματα */
const sea = (N, d) => ({ x0: 33, y0: 34.5, dx: 1 / 2000, dy: 1 / 2000, w: N, h: N, data: new Float32Array(N * N).fill(d || 20) });
const near = (pts, c, m) => pts.some(p => Math.hypot((p[0] - c[0]) * 111320, (p[1] - c[1]) * 111320 * Math.cos(c[0] * Math.PI / 180)) < m);
test('routefix 1: ξέρα 150 m από την αφετηρία → η διαδρομή την αποφεύγει (όχι πια «ελεύθερα» τα 300 m των άκρων) και φαίνεται ⚠', async () => {
  const R = load(() => sea(140)); const from = { lat: 34.53, lon: 33.02 }, to = { lat: 34.53, lon: 33.05 };
  const rock = [34.53, 33.02 + 150 / (111320 * Math.cos(34.53 * Math.PI / 180))];
  const r = await R.plan(from, to, 50, 1, { minDepth: 3, shoals: [[rock[0], rock[1], null, 'R', '']], osm: false });
  assert.ok(r.pts && !r.unsafe, JSON.stringify(r).slice(0, 200));
  const dense = []; for (let i = 1; i < r.pts.length; i++) for (let s = 0; s <= 20; s++) dense.push([r.pts[i - 1][0] + (r.pts[i][0] - r.pts[i - 1][0]) * s / 20, r.pts[i - 1][1] + (r.pts[i][1] - r.pts[i - 1][1]) * s / 20]);
  assert.ok(!near(dense, rock, 100), 'περνά πάνω από τη ξέρα');
  assert.ok(r.endHaz && r.endHaz.length === 1, 'σημάδι ⚠ κοντά στην αρχή');
});
test('routefix 2: κυματοθραύστης δύο κόμβων με τα άκρα έξω από το πλαίσιο → λαμβάνεται υπόψη, καμία διάσχιση (γύρω από την άκρη)', () => {
  const R = load(); const p = [34.5300, 33.0200], q = [34.5300, 33.0260];
  const bw = [[34.5200, 33.0230], [34.5335, 33.0230]]; /* κάθετος· και τα δύο άκρα έξω από το πλαίσιο των 250 m */
  const s = 34.5300 - 250 / 111320, n = 34.5300 + 250 / 111320;
  assert.ok(bw.every(x => x[0] < s || x[0] > n), 'καμία κορυφή μέσα (το παλιό φίλτρο θα τον πετούσε)');
  assert.ok(R._segHit(bw, s, n, 33.017, 33.029), 'το τμήμα τέμνει το πλαίσιο');
  const pts = R._fineLeg(p, q, [bw], 700); assert.ok(pts, 'βρέθηκε δρόμος');
  assert.equal(crossings(pts, [bw]), 0, JSON.stringify(pts));
  assert.ok(pts.some(x => x[0] > 34.5335), 'γύρω από τη βόρεια άκρη');
});
test('routefix 3: πλακίδιο coast/ μαζί με περιοχή έξω από την κάλυψη → .gap (προειδοποίηση «λείπει ακτογραμμή»), όχι σιωπηλά «osm»', async () => {
  const tile = { l: [[35.04, 32.39, 35.05, 32.40]] };
  const win = { AlkyonBathy: { fetchGrid: () => Promise.resolve(null) } };
  const ctx = vm.createContext({ window: win, console, Response, setTimeout, clearTimeout,
    fetch: (u) => { u = String(u); if (/index\.json$/.test(u)) return Promise.resolve(new Response(JSON.stringify({ tiles: ['c_34_32', 'c_35_32'] }))); if (/coast\/c_35_32/.test(u)) return Promise.resolve(new Response(JSON.stringify(tile))); return Promise.reject(new Error('net')); } });
  vm.runInContext(SRC('route.js'), ctx); const R = win.AlkyonRoute;
  const inC = await R._coastLines({ s: 35.0, n: 35.1, w: 32.3, e: 32.5 }); assert.ok(inC && inC.length === 1 && !inC.gap, 'μέσα στην κάλυψη');
  const edge = await R._coastLines({ s: 35.9, n: 36.1, w: 32.3, e: 32.5 }).catch(() => null); assert.ok(edge === null || edge.gap === true || edge.length === 0, 'μόνο έξω: Overpass (χωρίς δίκτυο → τίποτα)');
  const mix = await R._coastLines({ s: 35.0, n: 36.2, w: 32.3, e: 32.5 }); assert.ok(mix && mix.gap === true && mix.length === 1, 'μισό μέσα/μισό έξω: οι γραμμές + κενό');
  const nav = () => { const c2 = vm.createContext({ window: { AK: { T: (a) => a, ls: { get: (k, d) => d } } } }); vm.runInContext(SRC('v4/navsafe.js'), c2); return c2.window.AK.navSafe; };
  assert.match(nav().status({ pts: [[0, 0], [1, 1]], coast: 'partial' }, 200, 3).txt, /Λείπει ακτογραμμή/);
});
test('routefix 4: το ίδιο αίτημα πριν και μετά από άλλο (μεγαλύτερο) πλαίσιο στη μνήμη → ίδια διαδρομή', async () => {
  let n = 0; const R = load(() => { n++; const g = sea(400); for (let j = 150; j < 250; j++) for (let i = 180; i < 190; i++) g.data[j * 400 + i] = -5; return g; });
  const A = { lat: 34.58, lon: 33.07 }, B = { lat: 34.58, lon: 33.12 };
  const r1 = await R.plan(A, B, 50, 1, { minDepth: 3, shoals: [], osm: false });
  await R.plan({ lat: 34.52, lon: 33.02 }, { lat: 34.66, lon: 33.18 }, 50, 1, { minDepth: 3, shoals: [], osm: false });
  const r2 = await R.plan(A, B, 50, 1, { minDepth: 3, shoals: [], osm: false });
  assert.equal(JSON.stringify(r1.pts || r1), JSON.stringify(r2.pts || r2));
});
test('routefix 5: καμία διαδρομή με τα όρια → unsafe με κομμάτια σημαδεμένα (r.bad) και μήνυμα για το τι λείπει', async () => {
  const R = load(() => { const g = sea(140, 1.5); return g; }); /* όλα ρηχά 1,5 m < 3 m */
  const r = await R.plan({ lat: 34.53, lon: 33.01 }, { lat: 34.55, lon: 33.06 }, 50, 1, { minDepth: 3, shoals: [], osm: false });
  assert.ok(r.unsafe, JSON.stringify(r).slice(0, 200));
  const ctx = vm.createContext({ window: { AK: { T: (a) => a, ls: { get: (k, d) => d } } } }); vm.runInContext(SRC('v4/navsafe.js'), ctx);
  assert.match(ctx.window.AK.navSafe.status({ pts: [[0, 0], [1, 1]], unsafe: true, bad: [[0, 1]] }, 200, 3).txt, /μακριά από ρηχά/);
  const m = SRC('v4/map-view.js'); assert.match(m, /dashArray:'10 8'/); assert.match(m, /Δείξε τη χωρίς οδηγίες/); assert.match(m, /needAck/);
});
test('routefix 6: μετακίνηση 400 m χωρίς εκτροπή → κανένας νέος υπολογισμός (μόνο εκτροπή, αλλαγή στόχου/ρυθμίσεων ή κάθε 10′)', () => {
  const m = SRC('v4/map-view.js');
  assert.ok(!/hav\(dtPlan\.from,f\)>300/.test(m), 'όχι πια κάθε 300 m');
  assert.match(m, /Date\.now\(\)-\(dtPlan\.at\|\|0\)>600000/);
});
test('routefix (review R1): «Πήγαινε εκεί» προς ναυάγιο/ξέρα με άγνωστο βάθος → κανονική διαδρομή (όχι unsafe)', async () => {
  const R = load(() => sea(140)); const wreck = [34.53, 33.05];
  const r = await R.plan({ lat: 34.53, lon: 33.01 }, { lat: wreck[0], lon: wreck[1] }, 50, 1, { minDepth: 3, shoals: [[wreck[0], wreck[1], null, 'w', '']], osm: false });
  assert.ok((r.pts || r.straight) && !r.unsafe, JSON.stringify(r).slice(0, 200));
});
