/* Alkyon · Worker καιρού «wx» (6/12/2026, wx-worker 1.14.161, Κ1.2 / Κ1.27β). ΔΕΝ έχει γίνει deploy (μόνο με εντολή Dinos).
   Πλάνο: claude/alkyon-weather-cache-plan-2026-12-05.md (Φάση 1). Κοινή μνήμη απαντήσεων Open-Meteo, ώστε κινητά της ίδιας περιοχής
   να μη ζητούν το ίδιο ξανά και ξανά. Πρώτος χρήστης: ο ξαναϋπολογισμός ψαριών/εξόδων (v4/pdyn.js fetchH, v4/rate.js).
   Διεύθυνση: /wx/om/<api|archive-api|marine-api>/v1/<forecast|archive|marine>?…
   - Λίστα επιτρεπτών: μόνο αυτοί οι 3 servers και αυτά τα 3 endpoints · επιτρεπτές παράμετροι μόνο από τη λίστα PARAMS.
   - Θέση στρογγυλεμένη σε πλέγμα 0,05° (≈ 5 km, κάτω από το πλέγμα των μοντέλων) · παράμετροι ταξινομημένες → ίδιο κλειδί μνήμης.
   - Χρόνος ζωής: forecast 30′ · marine 60′ · archive 30 μέρες. Αν το Open-Meteo δεν απαντά: παλιά απάντηση έως 12 ώρες (κεφαλίδα x-wx-stale: 1).
   - Όσοι ζητούν το ίδιο την ίδια στιγμή περιμένουν την ίδια απάντηση (ανά isolate). Όριο ανά IP: 120 αιτήματα/λεπτό (ανά isolate).
   - Εμπορικό κλειδί (secret OM_KEY): αν υπάρχει → customer-*.open-meteo.com με &apikey=. Το κλειδί ΔΕΝ μπαίνει ποτέ στην εφαρμογή.
   - ΚΑΜΙΑ καταγραφή θέσεων (κανένα console.log με διεύθυνση). Μετρητές μόνο (GET /wx/health). */
/* wx-proxy-worker (1.14.191, Κ5.1 + Κ1.40, Dinos 7/12 16:39–16:41): (1) και η αναζήτηση τόπου (geocoding /v1/search, όνομα — όχι θέση)·
   (2) δύο όρια ανά IP: 1.200 αιτήματα/λεπτό συνολικά (πολλοί χρήστες κινητών μοιράζονται IP) και έως 300/λεπτό ΝΕΕΣ κλήσεις προς Open-Meteo
   (ό,τι βγαίνει από τη μνήμη δεν κοστίζει)· (3) ο server μας (Supabase functions, GitHub Actions) με κεφαλίδα x-alkyon-srv = secret SRV_KEY
   χωρίς όρια IP· (4) μέτρηση κλήσεων προς Open-Meteo με το βάρος του Open-Meteo (> 10 μεταβλητές ή > 2 εβδομάδες → πολλαπλές, × σημεία),
   ανά μέρα/μήνα στο KV (μία εγγραφή ανά 10′ ανά isolate, όχι ανά αίτημα) → /wx/health «om»: σήμερα / μήνας / εκτίμηση μήνα (κατά προσέγγιση). */
export const LIM_ALL = 1200, LIM_UP = 300;
const HOSTS = { 'api': 'forecast', 'archive-api': 'archive', 'marine-api': 'marine', 'geocoding-api': 'search' };
const GPARAMS = ['name', 'count', 'format', 'language', 'countryCode'];
const TTL = { forecast: 1800, marine: 3600, archive: 30 * 86400, search: 86400 };
const STALE = 12 * 3600;
const GRID = 0.05;
const PARAMS = ['latitude', 'longitude', 'hourly', 'daily', 'current', 'timezone', 'past_days', 'forecast_days', 'past_hours', 'forecast_hours', 'start_date', 'end_date', 'wind_speed_unit', 'cell_selection', 'models'];
/* wx-grid (1.14.163): πλέγματα του χάρτη (πολλά σημεία). Η εφαρμογή «κουμπώνει» ήδη τα όρια σε σταθερό πλέγμα (βροχή, θάλασσα, νερό), άρα όσοι βλέπουν
   την ίδια περιοχή στέλνουν ΙΔΙΑ λίστα σημείων → ίδιο κλειδί. Οι λίστες δεν στρογγυλεύονται (θα άλλαζε το πλέγμα)· έως MAXPTS σημεία. */
const MAXPTS = 300, HOTN = 60;
/* wx-chunk100 (Dinos 8/12 10:19, απάντηση Open-Meteo 8/12: μέγιστο 100 τοποθεσίες ανά αίτημα): προς το Open-Meteo κομμάτια ≤ OM_MAX */
export const OM_MAX = 100;
const inflight = new Map(), hits = { req: 0, mem: 0, up: 0, stale: 0, bad: 0 }, ipc = new Map();
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, x-alkyon-srv', 'Access-Control-Expose-Headers': 'x-wx, x-wx-stale', 'Access-Control-Max-Age': '86400' };   /* wx-expose (26/12/2026): οι εφαρμογές κινητού ζητούν από άλλη προέλευση· χωρίς Expose δεν έβλεπαν το x-wx-stale και μια παλιά απάντηση περνούσε για φρέσκια */
const snap = v => { const n = Number(v); if (!isFinite(n)) return null; return (Math.round(n / GRID) * GRID).toFixed(2); };

export function key(u) {
  const m = /^\/wx\/om\/(api|archive-api|marine-api|geocoding-api)\/v1\/(forecast|archive|marine|search)$/.exec(u.pathname);
  if (!m || HOSTS[m[1]] !== m[2]) return null;
  const q = [];
  if (m[1] === 'geocoding-api') { for (const [k, v] of u.searchParams) { if (!GPARAMS.includes(k) || v.length > 100) return null; q.push([k, v]); }
    if (!q.some(x => x[0] === 'name')) return null; q.sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
    return { host: m[1], kind: m[2], qs: q.map(([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(v)).join('&') }; }
  for (const [k, v] of u.searchParams) { if (k === 'fmt') continue; if (!PARAMS.includes(k)) return null; q.push([k, v]); }
  const la = q.find(x => x[0] === 'latitude'), lo = q.find(x => x[0] === 'longitude');
  if (!la || !lo) return null;
  const A = la[1].split(','), O = lo[1].split(',');
  if (A.length > 1 || O.length > 1) {
    if (A.length !== O.length || A.length > MAXPTS) return null;
    if (!A.every(v => /^-?\d{1,2}(\.\d{1,4})?$/.test(v) && Math.abs(+v) <= 90) || !O.every(v => /^-?\d{1,3}(\.\d{1,4})?$/.test(v) && Math.abs(+v) <= 180)) return null;
  } else { la[1] = snap(la[1]); lo[1] = snap(lo[1]); if (la[1] == null || lo[1] == null || Math.abs(+la[1]) > 90 || Math.abs(+lo[1]) > 180) return null; }
  q.sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
  return { host: m[1], kind: m[2], qs: q.map(([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(v)).join('&') };
}
export function upstream(k, omKey) {
  if (k.kind === 'search') return `https://geocoding-api.open-meteo.com/v1/search?${k.qs}`;   /* αναζήτηση τόπου: χωρίς κλειδί (να επιβεβαιωθεί με το Open-Meteo αν θέλει customer-) */
  return omKey ? `https://customer-${k.host}.open-meteo.com/v1/${k.kind}?${k.qs}&apikey=${encodeURIComponent(omKey)}` : `https://${k.host}.open-meteo.com/v1/${k.kind}?${k.qs}`;
}
/* wx-chunk100: λίστα > OM_MAX σημείων → κομμάτια ≤ OM_MAX (ίδιες οι άλλες παράμετροι, ίδια σειρά), ταυτόχρονα· οι απαντήσεις ενώνονται με τη σειρά
   σε ΕΝΑΝ πίνακα, ακριβώς όπως θα την έδινε μία κλήση (κομμάτι με 1 σημείο: το Open-Meteo δίνει αντικείμενο → μπαίνει στον πίνακα).
   Ένα κομμάτι αποτυγχάνει → αποτυγχάνει όλο (ποτέ μισή απάντηση). ≤ OM_MAX: μία κλήση, ακριβώς όπως πριν. */
export function parts(k) {
  if (k.kind === 'search') return [k]; const p = new URLSearchParams(k.qs), A = (p.get('latitude') || '').split(','), O = (p.get('longitude') || '').split(',');
  if (A.length <= OM_MAX) return [k];
  const out = []; for (let i = 0; i < A.length; i += OM_MAX) { const q = new URLSearchParams(k.qs); q.set('latitude', A.slice(i, i + OM_MAX).join(',')); q.set('longitude', O.slice(i, i + OM_MAX).join(','));
    out.push({ host: k.host, kind: k.kind, qs: [...q].map(([a, b]) => encodeURIComponent(a) + '=' + encodeURIComponent(b)).join('&') }); }
  return out; }
export async function fetchUp(k, omKey, F = fetch, init) {
  const ps = parts(k);
  const one = async x => { const r = await F(upstream(x, omKey), init); if (!r.ok) throw new Error('up ' + r.status); const t = await r.text(); JSON.parse(t); return t; };
  if (ps.length === 1) return one(ps[0]);
  const ts = await Promise.all(ps.map(one)), all = [];
  for (const t of ts) { const j = JSON.parse(t); if (Array.isArray(j)) all.push(...j); else all.push(j); }
  return JSON.stringify(all); }
/* βάρος μιας κλήσης όπως το μετρά το Open-Meteo (FAQ «How is one API call defined?»): > 10 μεταβλητές ή > 2 εβδομάδες → πολλαπλάσιο, × σημεία */
export function weight(k) {
  if (k.kind === 'search') return 1;
  const p = new URLSearchParams(k.qs), n = ['hourly', 'daily', 'current', 'minutely_15'].reduce((a, s) => a + (p.get(s) ? p.get(s).split(',').filter(Boolean).length : 0), 0);
  let days = 0; const sd = p.get('start_date'), ed = p.get('end_date');
  if (sd && ed) days = Math.max(1, (Date.parse(ed) - Date.parse(sd)) / 86400000 + 1);
  else days = (+p.get('past_days') || 0) + (p.has('forecast_days') ? +p.get('forecast_days') : (p.has('forecast_hours') || p.has('past_hours') ? Math.ceil(((+p.get('forecast_hours') || 0) + (+p.get('past_hours') || 0)) / 24) : 7));
  const locs = (p.get('latitude') || '').split(',').length || 1;
  return Math.round(Math.max(1, n / 10) * Math.max(1, days / 14) * locs * 100) / 100;
}
const acc = { d: '', n: 0 }; let accFlush = 0;
function count(w, env, ctx, force) { const d = new Date().toISOString().slice(0, 10); if (acc.d !== d) { if (acc.n && env && env.WXHOT && ctx) flushCount(env, ctx, acc.d, acc.n); acc.d = d; acc.n = 0; }
  acc.n += w; hits.omw = Math.round(((hits.omw || 0) + w) * 100) / 100;
  if (!env || !env.WXHOT || !ctx || (!force && Date.now() - accFlush < 10 * 60000)) return; accFlush = Date.now(); const n = acc.n; acc.n = 0; flushCount(env, ctx, d, n); }
function flushCount(env, ctx, d, n) { const mk = 'cnt:' + d.slice(0, 7);
  ctx.waitUntil((async () => { let o = {}; try { o = JSON.parse(await env.WXHOT.get(mk) || '{}'); } catch (e) {} o[d] = Math.round(((o[d] || 0) + n) * 100) / 100; await env.WXHOT.put(mk, JSON.stringify(o), { expirationTtl: 400 * 86400 }); })().catch(() => {})); }
export async function omStats(env, now = new Date()) {
  if (!env || !env.WXHOT) return null; const d = now.toISOString().slice(0, 10), mk = 'cnt:' + d.slice(0, 7); let o = {}; try { o = JSON.parse(await env.WXHOT.get(mk) || '{}'); } catch (e) {}
  const month = Object.values(o).reduce((a, x) => a + x, 0), day = now.getUTCDate(), dim = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0)).getUTCDate();
  return { today: Math.round((o[d] || 0) + (acc.d === d ? acc.n : 0)), month: Math.round(month + (acc.d === d ? acc.n : 0)), est: Math.round((month + (acc.d === d ? acc.n : 0)) / Math.max(1, day - 1 + now.getUTCHours() / 24) * dim), approx: true };
}
/* μικρή μορφή (fmt=c): ο χρόνος μία φορά, οι τιμές ανά σημείο· η εφαρμογή (v4/wxsrc.js expand) την ξαναφτιάχνει ακριβώς όπως του Open-Meteo */
export function compact(text) {
  let j; try { j = JSON.parse(text); } catch (e) { return text; }
  const one = !Array.isArray(j), a = one ? [j] : j; if (!a.length || !a[0] || typeof a[0] !== 'object') return text;
  const out = { c: 1, one, loc: [] };
  for (const sec of ['hourly', 'daily']) {
    const f = a[0][sec]; if (!f || !Array.isArray(f.time)) continue; const t = JSON.stringify(f.time);
    if (!a.every(p => p && p[sec] && JSON.stringify(p[sec].time) === t)) return text;
    out[sec] = { time: f.time, v: {} }; for (const k of Object.keys(f)) if (k !== 'time') out[sec].v[k] = a.map(p => p[sec][k]);
    if (a[0][sec + '_units']) out[sec + '_units'] = a[0][sec + '_units'];
  }
  out.loc = a.map(p => { const o = {}; for (const k of Object.keys(p)) if (k !== 'hourly' && k !== 'daily' && k !== 'hourly_units' && k !== 'daily_units') o[k] = p[k]; return o; });
  return JSON.stringify(out);
}
/* «ζεστές» περιοχές: ό,τι ζητιέται συχνά ξαναφρεσκάρεται κάθε ώρα από τον Worker (cron), ώστε ο χάρτης να ανοίγει αμέσως για όλους και οι κλήσεις
   στο Open-Meteo να είναι σταθερές όσοι χρήστες κι αν έρθουν. Χρειάζεται KV «WXHOT» (προαιρετικό: χωρίς αυτό απλώς δεν γίνεται προθέρμανση). */
const hot = new Map(); let hotFlush = 0;
function hotHit(k, env, ctx) { if (k.kind === 'archive' || k.kind === 'search' || !env.WXHOT) return; if (hot.size > 2000) hot.clear(); const id = k.host + '/' + k.kind + '?' + k.qs; hot.set(id, (hot.get(id) || 0) + 1);
  if (!env.WXHOT || Date.now() - hotFlush < 10 * 60000) return; hotFlush = Date.now();
  ctx.waitUntil((async () => { let old = {}; try { old = JSON.parse(await env.WXHOT.get('hot') || '{}'); } catch (e) {} for (const [id2, n] of hot) old[id2] = (old[id2] || 0) * 0.5 + n; hot.clear();
    const top = Object.entries(old).sort((x, y) => y[1] - x[1]).slice(0, HOTN); await env.WXHOT.put('hot', JSON.stringify(Object.fromEntries(top))); })().catch(() => {})); }
export async function prewarm(env, F = fetch, cache = caches.default) {
  if (!env.WXHOT) return 0; let list = {}; try { list = JSON.parse(await env.WXHOT.get('hot') || '{}'); } catch (e) { return 0; } let n = 0;
  for (const id of Object.keys(list)) { const m = /^(api|marine-api)\/(forecast|marine)\?(.*)$/.exec(id); if (!m) continue; const k = { host: m[1], kind: m[2], qs: m[3] };
    try { count(weight(k), env, null); const t = await fetchUp(k, env.OM_KEY, F);
      await cache.put(new Request('https://wx.cache/' + k.host + '/' + k.kind + '?' + k.qs), new Response(t, { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=' + (TTL[k.kind] + STALE), 'x-wx-at': String(Date.now()) } })); n++; hits.warm = (hits.warm || 0) + 1; } catch (e) {} }
  return n; }
/* s2-model (1.14.168, Dinos 19:41–20:17): το καθημερινό κύμα πίεσης από τα ΔΕΔΟΜΕΝΑ ΚΑΙΡΟΥ, για ΚΑΘΕ σημείο του κόσμου, όποτε ζητηθεί.
   GET /wx/s2?cell=<lat0.5>|<lon0.5> (κουτάκι 0,5° ≈ 50 km, όχι θέση χρήστη). Αν ο Worker δεν το έχει (ή είναι > 1 μέρα παλιό), μία κλήση
   Open-Meteo: ωριαία πίεση των ΤΕΛΕΥΤΑΙΩΝ 60 ΗΜΕΡΩΝ (όχι πρόγνωση) → κάθε 24ωρο: γραμμή καιρού + κύμα 12 ωρών (S2) + κύμα 24 ωρών (S1).
   Ο μέσος όρος των 24ώρων αφήνει μόνο ό,τι επαναλαμβάνεται κάθε μέρα. Βεβαιότητα: η διασπορά μεταξύ ημερών· αβέβαιο κύμα → null
   (η εφαρμογή γυρίζει στον μέσο τύπο). Κρατιέται στο KV («s2c:<κελί>»)· ανανεώνεται το πολύ μία φορά τη μέρα (ακολουθεί την εποχή). */
const W12 = 2 * Math.PI / 12, W24 = 2 * Math.PI / 24, H = 3600000;
const lstH = (ms, lon) => (((ms / H + lon / 15) % 24) + 24) % 24;
function solve(M, v) { const n = v.length; for (let c = 0; c < n; c++) { let pv = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[pv][c])) pv = r; if (Math.abs(M[pv][c]) < 1e-9) return null;
    [M[c], M[pv]] = [M[pv], M[c]]; [v[c], v[pv]] = [v[pv], v[c]];
    for (let r = 0; r < n; r++) { if (r === c) continue; const f = M[r][c] / M[c][c]; for (let k = c; k < n; k++) M[r][k] -= f * M[c][k]; v[r] -= f * v[c]; } }
  return v.map((x, i) => x / M[i][i]); }
/* ένα 24ωρο → [c2, d2, c1, d1] (κύμα 12 και 24 ωρών) με την τάση του καιρού (σταθερά + γραμμή) */
export function fitDay(pts, lon) {
  if (!pts || pts.length < 20 || pts[pts.length - 1][0] - pts[0][0] < 20 * H) return null;
  const t0 = pts[0][0], M = Array.from({ length: 6 }, () => [0, 0, 0, 0, 0, 0]), v = [0, 0, 0, 0, 0, 0];
  for (const q of pts) { const L = lstH(q[0], lon), x = [1, (q[0] - t0) / H, Math.cos(W12 * L), Math.sin(W12 * L), Math.cos(W24 * L), Math.sin(W24 * L)];
    for (let i = 0; i < 6; i++) { v[i] += x[i] * q[1]; for (let j = 0; j < 6; j++) M[i][j] += x[i] * x[j]; } }
  const r = solve(M, v); if (!r || r.slice(2).some(x => !isFinite(x) || Math.abs(x) > 5)) return null; return r.slice(2); }
const r2 = x => Math.round(x * 100) / 100;
function wave(c, d, w) { return { amp: r2(Math.hypot(c, d)), pk: r2(((Math.atan2(d, c) / w) % (2 * Math.PI / w) + (2 * Math.PI / w)) % (2 * Math.PI / w)) }; }
/* σειρά [[ms, hPa]] → κύμα του μοντέλου: S2 (πάντα, αν είναι βέβαιο) και S1 (μόνο αν είναι βέβαιο) */
export function modelS2(series, lat, lon) {
  const s = (series || []).filter(q => isFinite(q[0]) && isFinite(q[1]) && q[1] > 870 && q[1] < 1090).sort((a, b) => a[0] - b[0]); if (s.length < 24 * 20) return null;
  const F = []; for (let t = s[0][0]; t + 24 * H <= s[s.length - 1][0] + H; t += 24 * H) { const f = fitDay(s.filter(q => q[0] >= t && q[0] < t + 24 * H), lon); if (f) F.push(f); }
  const n = F.length; if (n < 20) return null;
  const mean = i => F.reduce((a, f) => a + f[i], 0) / n, sd = (i, m) => Math.sqrt(F.reduce((a, f) => a + (f[i] - m) * (f[i] - m), 0) / (n - 1));
  const m = [0, 1, 2, 3].map(mean), se = m.map((x, i) => sd(i, x) / Math.sqrt(n));
  const amp2 = Math.hypot(m[0], m[1]), se2 = Math.hypot(se[0], se[1]), amp1 = Math.hypot(m[2], m[3]), se1 = Math.hypot(se[2], se[3]);
  if (!(amp2 >= 0.1 && amp2 <= 3 && amp2 >= 3 * se2)) return null;   /* βεβαιότητα: το κύμα ≥ 3 φορές το σφάλμα του */
  const out = Object.assign({ src: 'model', n, se: r2(se2), base: r2(1.16 * Math.pow(Math.cos(lat * Math.PI / 180), 3)) }, wave(m[0], m[1], W12));
  if (amp1 >= 0.1 && amp1 <= 4 && amp1 >= 3 * se1) out.s1 = Object.assign(wave(m[2], m[3], W24), { se: r2(se1) });
  return out;
}
export function cellOf(q) { const m = /^(-?\d{1,2}(?:\.5)?)\|(-?\d{1,3}(?:\.5)?)$/.exec(q || ''); if (!m) return null; const a = +m[1], b = +m[2];
  if (Math.abs(a) > 89.5 || Math.abs(b) > 180 || a * 2 % 1 || b * 2 % 1) return null; return { k: a + '|' + b, lat: a + 0.25, lon: b + 0.25 }; }
const s2fly = new Map();
export async function s2Cell(c, env, F = fetch) {
  let old = null; try { old = env.WXHOT ? JSON.parse(await env.WXHOT.get('s2c:' + c.k) || 'null') : null; } catch (e) {}
  if (old && Date.now() - old.at < 86400000) { hits.s2mem = (hits.s2mem || 0) + 1; return old; }
  if (s2fly.has(c.k)) return s2fly.get(c.k);
  const p = (async () => { const u = upstream({ host: 'api', kind: 'forecast', qs: 'hourly=pressure_msl&latitude=' + c.lat.toFixed(2) + '&longitude=' + c.lon.toFixed(2) + '&past_days=60&forecast_days=1&timezone=GMT' }, env.OM_KEY);
    const r = await F(u); count(Math.ceil(61 / 14), env, null); if (!r.ok) throw new Error('up'); const j = await r.json(), hh = j && j.hourly; if (!hh || !hh.time) throw new Error('bad');
    const now = Date.now(), ser = hh.time.map((t, i) => [Date.parse(t + 'Z'), hh.pressure_msl[i]]).filter(q => q[0] <= now);   /* μόνο ό,τι έχει ήδη γίνει */
    const o = { cell: c.k, at: Date.now(), w: modelS2(ser, c.lat, c.lon) }; hits.s2 = (hits.s2 || 0) + 1;
    if (env.WXHOT) await env.WXHOT.put('s2c:' + c.k, JSON.stringify(o), { expirationTtl: 40 * 86400 }); return o; })();
  s2fly.set(c.k, p); p.finally(() => s2fly.delete(c.k)).catch(() => {});
  try { return await p; } catch (e) { if (old) return old; throw e; }
}
/* voice-auto (1.14.186, Κ1.19, Dinos 7/12 11:42 «ναι»): φωνητική σημείωση (ηχογράφηση της θάλασσας χωρίς σήμα) → κείμενο, μόλις έρθει σήμα.
   POST /wx/stt?lang=el|en, σώμα = ο ήχος (έως 1 MB). Cloudflare Workers AI Whisper (binding «AI», wrangler.toml)· τίποτα δεν κρατιέται εδώ,
   καμία καταγραφή. Όριο ανά IP: 20 ηχογραφήσεις/λεπτό (ανά isolate). Χωρίς binding → 503 και η εφαρμογή κρατά την υπενθύμιση όπως πριν. */
export const STT_MAX = 1024 * 1024, STT_MODEL = '@cf/openai/whisper-large-v3-turbo';
const sttc = new Map();
function sttLimited(ip) { const m = Math.floor(Date.now() / 60000), e = sttc.get(ip); if (!e || e.m !== m) { sttc.set(ip, { m, n: 1 }); if (sttc.size > 5000) sttc.clear(); return false; } return ++e.n > 20; }
export function b64(buf) { const a = new Uint8Array(buf); let s = ''; for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000)); return btoa(s); }
export async function stt(req, env) {
  const nc = { 'Cache-Control': 'no-store' };
  if (req.method !== 'POST') return out('{"error":"method"}', 405, nc);
  if (!env.AI) return out('{"error":"off"}', 503, nc);
  if (sttLimited(req.headers.get('cf-connecting-ip') || '')) return out('{"error":"rate"}', 429, Object.assign({ 'Retry-After': '60' }, nc));
  const lang = new URL(req.url).searchParams.get('lang'), buf = await req.arrayBuffer();
  if (!buf.byteLength || buf.byteLength > STT_MAX) return out('{"error":"size"}', 413, nc);
  try { const inp = { audio: b64(buf) }; if (lang === 'el' || lang === 'en') inp.language = lang;
    const r = await env.AI.run(STT_MODEL, inp); hits.stt = (hits.stt || 0) + 1;
    return out(JSON.stringify({ text: String((r && r.text) || '').trim().slice(0, 500) }), 200, nc);
  } catch (e) { return out('{"error":"stt"}', 502, nc); }
}
function lim(map, ip, max) { const m = Math.floor(Date.now() / 60000), e = map.get(ip); if (!e || e.m !== m) { map.set(ip, { m, n: 1 }); if (map.size > 5000) map.clear(); return false; } return ++e.n > max; }
const ipu = new Map();
function srv(req, env) { const s = req.headers.get('x-alkyon-srv'); return !!(s && env && env.SRV_KEY && s === env.SRV_KEY); }
function limited(ip, req, env) { return !srv(req, env) && lim(ipc, ip, LIM_ALL); }
function limitedUp(ip, req, env) { return !srv(req, env) && lim(ipu, ip, LIM_UP); }
function out(body, status, extra) { return new Response(body, { status, headers: Object.assign({ 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=300' }, cors, extra || {}) }); }

export default {
  async fetch(req, env, ctx) {
    const u = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (u.pathname === '/wx/s2') { const c = cellOf(u.searchParams.get('cell')); if (!c) return out('{"error":"cell"}', 400);
      if (limited(req.headers.get('cf-connecting-ip') || '', req, env)) return out('{"error":"rate"}', 429, { 'Retry-After': '60' });
      try { return out(JSON.stringify(await s2Cell(c, env)), 200, { 'Cache-Control': 'public, max-age=3600' }); } catch (e) { return out('{"error":"upstream"}', 502); } }
    if (u.pathname === '/wx/stt') return stt(req, env);
    if (u.pathname === '/wx/health') { let om = null; try { om = await omStats(env); } catch (e) {} return out(JSON.stringify(Object.assign({ ok: true }, hits, om ? { om } : {})), 200, { 'Cache-Control': 'no-store' }); }
    if (req.method !== 'GET') return out('{"error":"method"}', 405);
    hits.req++;
    const k = key(u); if (!k) { hits.bad++; return out('{"error":"not allowed"}', 400); }
    const fmt = u.searchParams.get('fmt') === 'c' ? compact : (t => t); hotHit(k, env, ctx);
    const ip = req.headers.get('cf-connecting-ip') || '';
    if (limited(ip, req, env)) return out('{"error":"rate"}', 429, { 'Retry-After': '60' });
    const ck = new Request('https://wx.cache/' + k.host + '/' + k.kind + '?' + k.qs), cache = caches.default, ttl = TTL[k.kind];
    const hit = await cache.match(ck);
    if (hit) { const age = (Date.now() - Number(hit.headers.get('x-wx-at') || 0)) / 1000; if (age < ttl) { hits.mem++; return out(fmt(await hit.text()), 200, { 'x-wx': 'mem' }); } }
    let p = inflight.get(ck.url);
    if (!p) {
      if (limitedUp(ip, req, env)) { if (hit) { hits.stale++; return out(fmt(await hit.text()), 200, { 'x-wx': 'stale', 'x-wx-stale': '1' }); } return out('{"error":"rate"}', 429, { 'Retry-After': '60' }); }
      count(weight(k), env, ctx);
      p = fetchUp(k, env.OM_KEY, fetch, { cf: { cacheTtl: 0 } });
      inflight.set(ck.url, p); p.finally(() => inflight.delete(ck.url)).catch(() => {});
    }
    try {
      const t = await p; hits.up++;
      ctx.waitUntil(cache.put(ck, new Response(t, { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=' + (ttl + STALE), 'x-wx-at': String(Date.now()) } })));
      return out(fmt(t), 200, { 'x-wx': 'up' });
    } catch (e) {
      if (hit) { const age = (Date.now() - Number(hit.headers.get('x-wx-at') || 0)) / 1000; if (age < ttl + STALE) { hits.stale++; return out(fmt(await hit.text()), 200, { 'x-wx': 'stale', 'x-wx-stale': '1' }); } }
      return out('{"error":"upstream"}', 502);
    }
  },
  async scheduled(event, env, ctx) { ctx.waitUntil(prewarm(env).then(() => { if (acc.n) count(0, env, ctx, true); })); }
};
