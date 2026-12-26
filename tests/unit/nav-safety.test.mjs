/* nav-safety (§19, 3/12/2026): «Πήγαινε εκεί» — αποφυγή ρηχών και ξερών OSM, προειδοποιήσεις, απόκλιση, «Στρίψε 15° δεξιά».
   route.js τρέχει με ψεύτικο πλέγμα βάθους (χωρίς δίκτυο). Χωρίς opt η διαδρομή μένει ακριβώς όπως πριν (κλασική εφαρμογή). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const J = x => JSON.parse(JSON.stringify(x));

/* πλέγμα 200×200 κελιών 1/960° (~100 m), όλο θάλασσα 20 m· fn(lat,lon) → βάθος για να βάλουμε ρηχά */
function grid(fn) {
  const N = 200, g = { x0: 33.0, y0: 34.5, dx: 1 / 960, dy: 1 / 960, w: N, h: N, data: new Float32Array(N * N) };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const lat = g.y0 + g.dy * (j + .5), lon = g.x0 + g.dx * (i + .5); g.data[j * N + i] = fn ? fn(lat, lon) : 20; }
  return g;
}
function route(g) {
  const win = { AlkyonBathy: { fetchGrid: () => Promise.resolve(g) } };
  const ctx = vm.createContext({ window: win, Math, Promise, Float32Array, Uint8Array, Int32Array, Array, Object, Error, isFinite, Date });
  vm.runInContext(SRC('route.js'), ctx);
  return win.AlkyonRoute;
}
const FROM = { lat: 34.6, lon: 33.05 }, TO = { lat: 34.6, lon: 33.15 };
/* ρηχή λωρίδα 1,5 m στο lon 33.10, από 34.5 ως 34.66 (πέρασμα βόρεια) — ή σε όλο το ύψος */
const strip = (full) => (lat, lon) => (Math.abs(lon - 33.10) < 0.002 && (full || lat < 34.66)) ? 1.5 : 20;
function crosses(pts, f) { for (let k = 1; k < pts.length; k++) for (let s = 0; s <= 40; s++) { const lat = pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * s / 40, lon = pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * s / 40; if (f(lat, lon) < 3) return true; } return false; }

test('nav-safety route: without opt the route is unchanged (straight over a shallow strip)', async () => {
  const R = route(grid(strip(false)));
  assert.deepEqual(J(await R.plan(FROM, TO, 200)), { straight: true });
});

test('nav-safety route: minDepth 3 m → goes around the shallow strip, safe', async () => {
  const R = route(grid(strip(false)));
  const r = J(await R.plan(FROM, TO, 200, 1, { minDepth: 3, shoals: [] }));
  assert.ok(r.pts && r.pts.length > 2, 'a route with turns'); assert.ok(!r.unsafe);
  assert.ok(!crosses(r.pts, strip(false)), 'does not cross the shallow strip');
  assert.ok(Math.max(...r.pts.map(p => p[0])) > 34.66, 'goes north of the strip');
  assert.ok(r.safety.shallow > 0);
});

test('nav-safety route: no way around the shallows → land-only route marked unsafe (for the warning)', async () => {
  const R = route(grid(strip(true)));
  const r = J(await R.plan(FROM, TO, 200, 1, { minDepth: 3, shoals: [] }));
  assert.equal(r.straight, true); assert.equal(r.unsafe, true);
});

test('nav-safety route: OSM rock with unknown depth is avoided; wreck at 17 m is not', async () => {
  const R = route(grid());
  const rock = [[34.6, 33.10, null, 'R', '']], wreck = [[34.6, 33.10, 17.2, 'w', '']];
  const a = J(await R.plan(FROM, TO, 200, 1, { minDepth: 3, shoals: rock }));
  assert.ok(a.pts && !a.unsafe, 'route around the rock');
  const near = Math.min(...a.pts.flatMap((p, k) => k ? Array.from({ length: 41 }, (_, s) => { const q = a.pts[k - 1]; const lat = q[0] + (p[0] - q[0]) * s / 40, lon = q[1] + (p[1] - q[1]) * s / 40; return Math.hypot((lat - 34.6) * 111320, (lon - 33.10) * 111320 * Math.cos(34.6 * Math.PI / 180)); }) : []));
  assert.ok(near >= 45, 'keeps ~50 m from the rock: ' + near);
  assert.equal(a.safety.shoals, 1);
  assert.deepEqual(J(await R.plan(FROM, TO, 200, 1, { minDepth: 3, shoals: wreck })), { straight: true, bw: 'fail', safety: { shallow: 0, shoals: 0 } }); /* m-breakwater: στην Κύπρο χωρίς το αρχείο κυματοθραυστών (εδώ δεν φορτώνεται) η διαδρομή το λέει */
});

test('nav-safety route: shallows near the start (port) are allowed', async () => {
  const f = (lat, lon) => Math.hypot(lat - FROM.lat, (lon - FROM.lon) * 0.82) < 0.0015 ? 1.5 : 20; /* ~150 m ρηχά γύρω από το λιμάνι */
  const R = route(grid(f));
  const r = J(await R.plan(FROM, TO, 200, 1, { minDepth: 3, shoals: [] }));
  assert.ok(r.straight && !r.unsafe, JSON.stringify(r));
});

function navsafe(ls = {}) {
  const B = { T: (a) => a, ls: { get: (k, d) => (k in ls ? ls[k] : d) } };
  const ctx = vm.createContext({ window: { AK: B }, Math, isFinite });
  vm.runInContext(SRC('v4/navsafe.js'), ctx);
  return B.navSafe;
}
const PTS = [[34.6, 33.05], [34.6, 33.10], [34.65, 33.10]]; /* ανατολικά, μετά βόρεια */
test('nav-safety: cross-track distance and next waypoint', () => {
  const N = navsafe();
  const x = J(N.xte(PTS, { lat: 34.601, lon: 33.07 }));
  assert.ok(Math.abs(x.d - 111) < 3, 'about 111 m off: ' + x.d); assert.equal(x.seg, 0); assert.deepEqual(x.next, [34.6, 33.10]);
  /* πάνω στη γωνία → στόχος το επόμενο σκέλος */
  assert.deepEqual(J(N.xte(PTS, { lat: 34.6001, lon: 33.0999 })).next, [34.65, 33.10]);
});

test('nav-safety: «Στρίψε 15° δεξιά» / «Στην πορεία» from GPS course, only when moving', () => {
  const N = navsafe(), f = { lat: 34.6, lon: 33.07 };
  /* routefix 8 (αλλαγή test, δηλωμένη): ετικέτα «ενδεικτική οδηγία» */
  assert.equal(N.cue(PTS, f, 90, 3).txt, 'Στην πορεία · ενδεικτική οδηγία');
  assert.deepEqual(J(N.cue(PTS, f, 75, 3)), { turn: 15, want: 90, txt: 'Στρίψε 15° δεξιά · ενδεικτική οδηγία' });
  assert.deepEqual(J(N.cue(PTS, f, 130, 3)), { turn: -40, want: 90, txt: 'Στρίψε 40° αριστερά · ενδεικτική οδηγία' });
  assert.equal(N.cue(PTS, f, 75, 0.3), null, 'too slow: GPS course not reliable');
  assert.equal(N.cue(PTS, f, null, 3), null);
});

test('nav-safety: warnings — never a silent pass', () => {
  const N = navsafe();
  assert.match(N.status(null, 0, 3).txt, /Ευθεία γραμμή χωρίς έλεγχο στεριάς και βάθους/);
  assert.match(N.status({ err: 'outside' }, 200, 3).txt, /Χωρίς δεδομένα βάθους εδώ/);
  assert.match(N.status({ err: 'fetch' }, 200, 3).txt, /Χωρίς δεδομένα βάθους εδώ/);
  assert.match(N.status({ err: 'nopath' }, 200, 3).txt, /Δεν βρέθηκε διαδρομή/);
  assert.match(N.status({ straight: true, unsafe: true }, 200, 3).txt, /Δεν βρέθηκε διαδρομή μακριά από ρηχά/); /* routefix 5 (αλλαγή test, δηλωμένη) */
  assert.equal(N.status({ pts: [], safety: { shallow: 4, shoals: 1 } }, 200, 3).lvl, 'info'); /* routefix 8 (αλλαγή test, δηλωμένη): ουδέτερο, όχι πράσινο */
  assert.equal(N.status({ straight: true, safety: { shallow: 0, shoals: 0 } }, 200, 3), null);
  assert.match(N.NOTE, /δεν αντικαθιστά ναυτικούς χάρτες/);
  assert.deepEqual(J(N.cfg()), { md: 3, dev: 100 }, 'defaults 3 m / 100 m');
  assert.deepEqual(J(navsafe({ 'alkyon-route-md': 0, 'alkyon-route-dev': 200 }).cfg()), { md: 0, dev: 200 });
});

test('nav-safety: wired into the map bar, trip panel, Boat settings, help ΕΛ/EN', () => {
  const m = SRC('v4/map-view.js'), bv = SRC('v4/boat-view.js'), ix = SRC('v4/index.html'), sw = SRC('v4/sw.js'), hp = SRC('v4/help.js');
  assert.match(m, /AlkyonRoute\.plan\(fr,\{lat:t\.lat,lon:t\.lon\},clr,1,NS\?\{minDepth:cf\.md,shoals:sh\}:undefined\)/);
  assert.match(m, /B\.say\(T\('Εκτός διαδρομής','Off route'\),'nav','dev'\+key,120000\); dtPlan\.from=null;/);
  assert.match(m, /h\('span',\{class:'dtcue',hidden:true\}\),h\('span',\{class:'dtwarn',hidden:true\}\),h\('button',\{class:'btn sm dtack'/); /* routefix 5 (αλλαγή test, δηλωμένη): κουμπί «Το κατάλαβα, δείξε τη» */
  assert.match(m, /md\.el\.append\(navRow\(t,f,!!t\.mob\),navSafeRow\(\)\)/); /* m-mob-clear (δηλωμένη αλλαγή): προς MOB η απόσταση και σε μέτρα */
  assert.match(bv, /ls\.get\('alkyon-route-md',3\)/); assert.match(bv, /ls\.get\('alkyon-route-dev',100\)/);
  assert.match(ix, /<script src="navsafe\.js"><\/script>/); assert.match(sw, /'navsafe\.js', /);
  assert.match(hp, /«Πήγαινε εκεί» \(πλοήγηση\)/); assert.match(hp, /“Go there” \(navigation\)/);
});
