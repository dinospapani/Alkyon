/* Έλεγχος διαδρομής «Πήγαινε εκεί» έξω από την εφαρμογή (Dinos 3/12/2026: Λιμάνι Κάτω Πάφου → Λιμάνι Λατσιού).
   Τρέχει τα ίδια αρχεία της εφαρμογής (bathy-lines.js, seastate.js landRings, route.js, shoals.js) σε Node,
   με τις ίδιες ρυθμίσεις με το v4/map-view.js (απόσταση από ακτή 200 m, ελάχιστο βάθος 3 m, ξέρες OSM).
   Γράφει route_check/<όνομα>.json: σημεία, μήκος, ελάχιστο βάθος κατά μήκος, απόσταση από ακτή, ξέρες/βράχια/ναυάγια κοντά στη γραμμή. */
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
const ROOT = process.cwd();
const any = () => { const f = function () { return P; }; const P = new Proxy(f, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : P, apply: () => P, construct: () => P }); return P; };
const store = {};
const UA = 'Alkyon-route-check/1.0 (+https://alkyonfishing.com; info@alkyonfishing.com)';
const realFetch = (u, o = {}) => globalThis.fetch(u, Object.assign({}, o, { headers: Object.assign({ 'User-Agent': UA }, o.headers || {}) }));  /* οι browsers στέλνουν User-Agent μόνοι τους· το Node όχι */
const win = { LANG: 'el', AlkyonCore: { map: () => any(), lsGet: (k, d) => (k in store ? store[k] : d), lsSet: (k, v) => { store[k] = v; } }, addEventListener() {} };
const ctx = { window: win, L: any(), document: any(), console, setTimeout, clearTimeout, Response, TextDecoder, AbortController, navigator: {},
  fetch: (u, o) => { u = String(u); if (/^https?:/.test(u)) return realFetch(u, o); const f = path.join(ROOT, u.replace(/^(\.\.\/|\.\/)+/, '').split('?')[0]); return Promise.resolve(new Response(fs.readFileSync(f))); } };
win.window = win; win.fetch = ctx.fetch; vm.createContext(ctx);
for (const f of ['bathy-lines.js', 'seastate.js', 'route.js', 'shoals.js']) { try { vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }); } catch (e) { console.log('load', f, String(e).slice(0, 200)); } }
const R = win.AlkyonRoute, SH = win.ALKYON_SHOALS || [];
const hav = (a, b, c, d) => { const r = Math.PI / 180, dl = (c - a) * r, dn = (d - b) * r, x = Math.sin(dl / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(dn / 2) ** 2; return 12742000 * Math.asin(Math.min(1, Math.sqrt(x))); };
const TRIPS = [
  { name: 'paphos-latchi', from: { lat: 34.7548, lon: 32.4072, name: 'Λιμάνι Κάτω Πάφου' }, to: { lat: 35.0413, lon: 32.3953, name: 'Λιμάνι Λατσιού (λεκάνη)' } },
  { name: 'latchi-paphos', from: { lat: 35.0413, lon: 32.3953, name: 'Λιμάνι Λατσιού (λεκάνη)' }, to: { lat: 34.7548, lon: 32.4072, name: 'Λιμάνι Κάτω Πάφου' } },
  { name: 'paphos-latchi-b', from: { lat: 34.7548, lon: 32.4072, name: 'Λιμάνι Κάτω Πάφου' }, to: { lat: 35.0392, lon: 32.3958, name: 'Λατσί (σημείο 250 m νότια, όπως η 1η δοκιμή)' } },
];
fs.mkdirSync(path.join(ROOT, 'route_check'), { recursive: true });
/* διάγνωση Overpass */
for (const u of ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter']) {
  const t0 = Date.now();
  try { const q = '[out:json][timeout:25];(way["natural"="coastline"](34.70,32.20,35.15,32.45);way["man_made"~"^(breakwater|groyne|pier)$"](34.70,32.20,35.15,32.45););out geom;';
    const r = await realFetch(u, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
    const tx = await r.text(); console.log('OVP', u, r.status, tx.length, Date.now() - t0, 'ms', (tx.match(/<strong[^>]*>[^<]*<\/strong>[^<]*/g) || [tx.slice(0, 160)]).join(' | ').replace(/\s+/g, ' ')); }
  catch (e) { console.log('OVP', u, 'ERR', String(e).slice(0, 200), Date.now() - t0, 'ms'); } }
for (const t of TRIPS) {
  const out = { trip: t, opt: { clr: 200, minDepth: 3 }, at: new Date().toISOString() };
  try {
    const r = await R.plan(t.from, t.to, 200, 1, { minDepth: 3, shoals: SH });
    out.coast = r.coast || null; out.harbour = r.harbour || null;
    out.result = { err: r.err || null, straight: !!r.straight, unsafe: !!r.unsafe, len: r.len || null, direct: r.direct || hav(t.from.lat, t.from.lon, t.to.lat, t.to.lon), safety: r.safety || null, n: r.pts ? r.pts.length : 0 };
    out.pts = r.pts || (r.straight ? [[t.from.lat, t.from.lon], [t.to.lat, t.to.lon]] : []);
    /* ανάλυση κατά μήκος: δείγμα ανά ~50 m, βάθος (EMODnet), απόσταση από στεριά, ξέρες OSM σε ≤ 400 m */
    const lats = out.pts.map(p => p[0]), lons = out.pts.map(p => p[1]);
    const bb = { s: Math.min(...lats) - 0.03, n: Math.max(...lats) + 0.03, w: Math.min(...lons) - 0.03, e: Math.max(...lons) + 0.03 };
    const g = await win.AlkyonBathy.fetchGrid(bb, 1 / 960);
    const rings = await win.AlkyonSeaState.landRings(bb).catch(() => []);
    const P = R._prep(g, rings);
    const depthAt = (la, lo) => { const i = Math.floor((lo - g.x0) / g.dx), j = Math.floor((la - g.y0) / g.dy); if (i < 0 || j < 0 || i >= g.w || j >= g.h) return null; return g.data[j * g.w + i]; };
    const coastAt = (la, lo) => { const i = Math.floor((lo - g.x0) / g.dx), j = Math.floor((la - g.y0) / g.dy); if (i < 0 || j < 0 || i >= g.w || j >= g.h) return null; return P.dist[j * g.w + i]; };
    const samples = []; let along = 0;
    for (let k = 1; k < out.pts.length; k++) { const [a, b] = [out.pts[k - 1], out.pts[k]], L = hav(a[0], a[1], b[0], b[1]), n = Math.max(1, Math.ceil(L / 50));
      for (let s = 0; s < n; s++) { const f = s / n, la = a[0] + (b[0] - a[0]) * f, lo = a[1] + (b[1] - a[1]) * f; samples.push({ km: +((along + L * f) / 1000).toFixed(2), lat: +la.toFixed(5), lon: +lo.toFixed(5), depth: depthAt(la, lo), coast: coastAt(la, lo) }); }
      along += L; }
    const SKIP = 600; /* τα πρώτα/τελευταία 600 m είναι μέσα/έξω από λιμάνι */
    const mid = samples.filter(s => s.km * 1000 > SKIP && s.km * 1000 < along - SKIP);
    out.minDepth = mid.reduce((m, s) => (s.depth != null && (m == null || s.depth < m.depth) ? s : m), null);
    out.minCoast = mid.reduce((m, s) => (s.coast != null && (m == null || s.coast < m.coast) ? s : m), null);
    out.shallow = mid.filter(s => s.depth != null && s.depth < 5);
    const near = [];
    for (const x of SH) { if (x[0] < bb.s || x[0] > bb.n || x[1] < bb.w || x[1] > bb.e) continue; let best = 1e9, bkm = 0;
      for (const s of samples) { const d = hav(s.lat, s.lon, x[0], x[1]); if (d < best) { best = d; bkm = s.km; } }
      if (best <= 400) near.push({ lat: x[0], lon: x[1], depth: x[2], kind: x[3], name: x[4], dist: Math.round(best), km: bkm }); }
    out.nearShoals = near.sort((a, b) => a.km - b.km);
    /* πραγματική απόσταση από την ακτή OSM και διασταυρώσεις με ακτή/κυματοθραύστες/μώλους */
    try {
      const OL = await R._coastLines({ s: Math.floor(bb.s / 0.05) * 0.05, n: Math.ceil(bb.n / 0.05) * 0.05, w: Math.floor(bb.w / 0.05) * 0.05, e: Math.ceil(bb.e / 0.05) * 0.05 });
      const kx = 111320 * Math.cos(35 * Math.PI / 180), ky = 111320;
      const segD = (p, a, b) => { const ax = (a[1] - p.lon) * kx, ay = (a[0] - p.lat) * ky, bx = (b[1] - p.lon) * kx, by = (b[0] - p.lat) * ky, vx = bx - ax, vy = by - ay, L2 = vx * vx + vy * vy, t = L2 ? Math.max(0, Math.min(1, -(ax * vx + ay * vy) / L2)) : 0; return Math.hypot(ax + vx * t, ay + vy * t); };
      for (const sm of samples) { let m = 1e9; for (const L of OL) for (let i = 1; i < L.length; i++) { if (Math.abs(L[i][0] - sm.lat) > 0.02 || Math.abs(L[i][1] - sm.lon) > 0.025) continue; const d = segD(sm, L[i - 1], L[i]); if (d < m) m = d; } sm.osm = Math.round(m); }
      const xs = (p1, p2, p3, p4) => { const d = (p2[1] - p1[1]) * (p4[0] - p3[0]) - (p2[0] - p1[0]) * (p4[1] - p3[1]); if (!d) return false; const ua = ((p4[1] - p3[1]) * (p1[0] - p3[0]) - (p4[0] - p3[0]) * (p1[1] - p3[1])) / d, ub = ((p2[1] - p1[1]) * (p1[0] - p3[0]) - (p2[0] - p1[0]) * (p1[1] - p3[1])) / d; return ua > 0 && ua < 1 && ub > 0 && ub < 1; };
      const cr = []; for (let k = 1; k < out.pts.length; k++) for (const L of OL) for (let i = 1; i < L.length; i++) if (xs(out.pts[k - 1], out.pts[k], L[i - 1], L[i])) cr.push({ seg: k, at: L[i] });
      out.crossings = cr;
      const mo = samples.filter(sm => sm.km * 1000 > SKIP && sm.km * 1000 < along - SKIP && sm.osm < 1e9);
      out.minOsmCoast = mo.reduce((m, sm) => (m == null || sm.osm < m.osm ? sm : m), null);
      out.under200 = mo.filter(sm => sm.osm < 200).map(sm => [sm.km, sm.osm]);
    } catch (e) { out.osmErr = String(e).slice(0, 200); }
    out.samples = samples.filter((s, i) => i % 4 === 0);
  } catch (e) { out.error = String(e && e.stack || e).slice(0, 500); }
  fs.writeFileSync(path.join(ROOT, 'route_check', t.name + '.json'), JSON.stringify(out, null, 1));
  console.log(t.name, JSON.stringify({ result: out.result, coast: out.coast, harbour: out.harbour, error: out.error, minDepth: out.minDepth, minOsmCoast: out.minOsmCoast, under200: out.under200, crossings: out.crossings, shallow: (out.shallow || []).length, near: (out.nearShoals || []).map(x => x.dist) }));
}
