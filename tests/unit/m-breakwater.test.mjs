/* m-breakwater (Dinos 26/12/2026 01:20): η διαδρομή δεν περνά ποτέ μέσα από κυματοθραύστη που ξέρει το ΤΚΧ. Χωρίς δίκτυο. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const BW = JSON.parse(SRC('coast/bw_cy.json'));
const LINES = BW.l.map(a => { const p = []; for (let i = 1; i < a.length; i += 2) p.push([a[i], a[i + 1]]); return { k: a[0], p }; });
const X = (a, b, c, d) => { const o = (p, q, r) => Math.sign((q[1] - p[1]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[1] - p[1])); return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b); };
const crosses = pts => pts.some((p, i) => i && LINES.some(l => l.p.some((q, j) => j && X(pts[i - 1], p, l.p[j - 1], q))));
/* απόσταση γραμμής από τους αυστηρούς, με πυκνό δείγμα (ανεξάρτητα από τον κώδικα της διαδρομής) */
function gap(pts) { const K = 111320, kx = K * Math.cos(pts[0][0] * Math.PI / 180); let m = 1e9;
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(Math.hypot((b[0] - a[0]) * K, (b[1] - a[1]) * kx) / 4));
    for (let s = 0; s <= n; s++) { const y = a[0] + (b[0] - a[0]) * s / n, x = a[1] + (b[1] - a[1]) * s / n;
      for (const l of LINES) { if (!l.k || Math.abs(l.p[0][0] - y) > 0.004 || Math.abs(l.p[0][1] - x) > 0.004) continue;
        for (let j = 1; j < l.p.length; j++) { const c = l.p[j - 1], d = l.p[j], u = (d[1] - c[1]) * kx, v = (d[0] - c[0]) * K, px = (x - c[1]) * kx, py = (y - c[0]) * K, L = u * u + v * v, t = L ? Math.max(0, Math.min(1, (px * u + py * v) / L)) : 0; m = Math.min(m, Math.hypot(px - u * t, py - v * t)); } } } }
  return m; }
function load({ bw = 'ok', depth = 12 } = {}) {
  const win = { AlkyonBathy: { fetchGrid: (b, res) => { const W = Math.ceil((b.e - b.w) / res), H = Math.ceil((b.n - b.s) / res); return Promise.resolve({ w: W, h: H, data: new Float32Array(W * H).fill(depth), x0: b.w, y0: b.n, dx: res, dy: -res, res, nodata: null }); } } };
  const ctx = vm.createContext({ window: win, console, Response, setTimeout, clearTimeout, fetch: (u) => { const n = String(u).replace(/^(\.\.\/)+/, '');
    if (/bw_cy/.test(n) && bw !== 'ok') return Promise.resolve(bw === 'bad' ? new Response('{"l":[[1,34.7,"x"]]}') : new Response('', { status: 404 }));
    const f = path.join(ROOT, n); return Promise.resolve(fs.existsSync(f) ? new Response(fs.readFileSync(f)) : new Response('', { status: 404 })); } });
  vm.runInContext(SRC('route.js'), ctx); return win.AlkyonRoute; }
const plan = (R, a, b) => R.plan({ lat: a[0], lon: a[1] }, { lat: b[0], lon: b[1] }, 200, 1, { minDepth: 3, shoals: [] }).then(r => JSON.parse(JSON.stringify(r)));
/* αποκομμένοι κυματοθραύστες που λείπουν από το OSM: ένα δείγμα σε όλη τη νότια ακτή */
const DET = LINES.filter(l => l.k && l.p.length > 6 && l.p[0][0] < 35.1).filter((_, i) => i % 9 === 0).map(l => { const n = l.p.length; return [l.p.reduce((a, p) => a + p[0], 0) / n, l.p.reduce((a, p) => a + p[1], 0) / n]; });

test('αρχείο: πηγή, άδεια, αλλαγές, μέγεθος, όρια· στο SHELL', () => {
  assert.match(BW.src, /Lands and Surveys/); assert.equal(BW.lic, 'CC BY 4.0'); assert.ok(BW.mod);
  assert.ok(LINES.filter(l => l.k).length >= 168); assert.ok(fs.statSync(path.join(ROOT, 'coast/bw_cy.json')).size < 260000);
  assert.ok(LINES.every(l => l.p.length > 1 && l.p.every(p => p[0] > 34.5 && p[0] < 35.75 && p[1] > 32.2 && p[1] < 34.65)));
  assert.match(SRC('v4/sw.js'), /'\.\.\/coast\/bw_cy\.json'/);
});

test('καμία διαδρομή δεν κόβει κυματοθραύστη και μένει ≥ 24 m, και στις δύο φορές', async () => {
  const R = load(); let n = 0, ok = 0; assert.ok(DET.length >= 12);
  for (const c of DET) for (const h of [180, 90]) { const r = h * Math.PI / 180, at = d => [c[0] + d * Math.cos(r) / 111320, c[1] + d * Math.sin(r) / 91000], A = at(1200), B = at(-70);
    for (const [p, q] of [[A, B], [B, A]]) { const x = await plan(R, p, q); n++; if (x.err) continue; const pts = x.pts || [p, q]; ok++;
      assert.equal(crosses(pts), false, JSON.stringify([p, q])); assert.ok(gap(pts) >= 24, gap(pts) + ' ' + JSON.stringify([p, q]));
      const e = pts[pts.length - 1], miss = Math.hypot((e[0] - q[0]) * 111320, (e[1] - q[1]) * 91000); if (miss > 3) assert.ok(x.cut && Math.abs(x.cut.d - miss) < 3, 'κομμένη χωρίς σημάδι'); } }
  assert.ok(ok > n * 0.6, ok + '/' + n);
});

test('προορισμός 10 m από κυματοθραύστη: σταματά πριν και το λέει', async () => {
  const R = load(), l = LINES.find(x => x.k && x.p.length > 6 && x.p[0][0] < 34.8), s = l.p.reduce((a, p) => p[0] < a[0] ? p : a), q = [s[0] - 10 / 111320, s[1]];
  const x = await plan(R, [q[0] - 0.012, q[1]], q); assert.ok(x.cut && x.cut.bw, JSON.stringify(x.cut)); assert.ok(x.cut.d >= 12 && x.cut.d < 120, x.cut.d); assert.equal(x.nearBw, true); });

test('λείπει ή χάλασε το αρχείο: ποτέ σιωπηλά· έξω από την Κύπρο δεν ζητείται', async () => {
  for (const bw of ['404', 'bad']) { const x = await plan(load({ bw }), [34.66, 33.06], [34.655, 33.09]); assert.equal(x.bw, 'fail', bw); }
  const g = await plan(load({ bw: '404' }), [37.2, 24.6], [37.25, 24.65]); assert.equal(g.bw, undefined);
});

test('αρχή πίσω από κυματοθραύστη: το λέει και για 34 m (εύρημα ελέγχου)', async () => {
  const x = await load().plan({ lat: 34.952874, lon: 33.654019 }, { lat: 34.721122, lon: 33.302997 }, 100, 1, { minDepth: 1, shoals: [] });
  assert.ok(x.pts); const d = Math.hypot((x.pts[0][0] - 34.952874) * 111320, (x.pts[0][1] - 33.654019) * 91000); if (d > 1.5 && crosses([[34.952874, 33.654019], x.pts[0]])) assert.ok(x.startGap, d); assert.ok(x.pts.length >= 2 && x.len > 0);
});

test('ευθεία χωρίς διαδρομή: nearBw ξέρει, loadBw φορτώνει', async () => {
  const R = load(), l = LINES.find(x => x.k && x.p.length > 6), c = l.p[0]; assert.equal(R.nearBw([c[0] - .01, c[1]], [c[0] + .01, c[1]]), null);
  assert.equal(await R.loadBw([c[0] - .01, c[1]], [c[0] + .01, c[1]]), true); assert.equal(R.nearBw([c[0] - .01, c[1]], [c[0] + .01, c[1]]), true); assert.equal(R.nearBw([34.4, 33], [34.45, 33.1]), false);
  assert.equal(await R.loadBw([37, 24], [37.1, 24.1]), null); });

test('μηνύματα ΕΛ/EN: κομμένη, αρχή, λείπουν, ευθεία, κοντά· ποτέ «ασφαλής»', () => {
  for (const en of [false, true]) { const ctx = vm.createContext({ window: { AK: { T: (a, b) => (en ? b : a), ls: { get: (k, d) => d } } } }); vm.runInContext(SRC('v4/navsafe.js'), ctx); const S = ctx.window.AK.navSafe.status, P = [[0, 0], [1, 1]];
    const t = (r, ln) => S(r, 200, 3, ln);
    const all = [t({ pts: P, cut: { d: 91, bw: true } }), t({ pts: P, cut: { d: 300 } }), t({ pts: P, startGap: 60 }), t({ pts: P, bw: 'fail' }), t({ err: 'nopath' }, true)];
    for (const x of all) { assert.equal(x.lvl, 'warn'); assert.doesNotMatch(x.txt, /ασφαλ|safe/i); }
    assert.match(all[0].txt, en ? /stops 90 m short/ : /σταματά 90 m πριν/); assert.match(all[4].txt, en ? /Do not go straight/ : /Μην πας ευθεία/);
    assert.equal(t({ pts: P, nearCoast: true }).lvl, 'info'); assert.match(t({ pts: P, nearBw: true }).txt, en ? /swimmers/ : /λουόμενοι/); assert.equal(t({ pts: P, coast: 'osm' }), null);
    const u = t({ pts: P, unsafe: true, bad: [[0, 1]], cut: { d: 50, bw: true }, startGap: 60, bw: 'fail' }); assert.match(u.txt, en ? /red dashed/ : /κόκκινη διακεκομμένη/); assert.match(u.txt, /50 m/); assert.ok(u.more.some(x => /60 m/.test(x))); assert.ok(u.more.length >= 2);
    assert.match(S({ pts: P, cut: { d: 91, bw: true } }, 200, 3, false, true).txt, en ? /End of route/ : /Τέλος διαδρομής/); assert.equal(all[4].more.length, 1); assert.match(S({ bw: 'fail' }, 0, 3).txt, en ? /did not load/ : /Δεν φορτώθηκαν/);
    ctx.window.AlkyonUnits = { cfg: { dist: 'nm' }, dist: k => (k / 1.852).toFixed(1) + ' nm' }; assert.match(t({ pts: P, cut: { d: 91, bw: true } }).txt, /90 m/); ctx.window.AlkyonUnits.cfg.dist = 'mi'; assert.match(t({ pts: P, cut: { d: 91, bw: true } }).txt, /100 yd/); } });

test('όσο υπολογίζει ή με κλειστό έλεγχο: δεν λέει «Δεν βρέθηκε διαδρομή»· τέλος δρόμου πρώτο', () => {
  const ctx = vm.createContext({ window: { AK: { T: a => a, ls: { get: (k, d) => d } } } }); vm.runInContext(SRC('v4/navsafe.js'), ctx); const S = ctx.window.AK.navSafe.status, P = [[0, 0], [1, 1]];
  assert.match(S(null, 200, 3, true).txt, /Υπολογίζω/); assert.match(S(null, 0, 3, true).txt, /Χωρίς έλεγχο στεριάς/); assert.match(S({ err: 'nopath' }, 200, 3, true).txt, /Δεν βρέθηκε/);
  assert.match(S({ pts: P, unsafe: true, bad: [[0, 1]], cut: { d: 1040, bw: true } }, 200, 3, false, true).txt, /^⚠ Τέλος διαδρομής, 1,0 km/);
});
