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
const HOSTS = { 'api': 'forecast', 'archive-api': 'archive', 'marine-api': 'marine' };
const TTL = { forecast: 1800, marine: 3600, archive: 30 * 86400 };
const STALE = 12 * 3600;
const GRID = 0.05;
const PARAMS = ['latitude', 'longitude', 'hourly', 'daily', 'current', 'timezone', 'past_days', 'forecast_days', 'past_hours', 'forecast_hours', 'start_date', 'end_date', 'wind_speed_unit', 'cell_selection', 'models'];
/* wx-grid (1.14.163): πλέγματα του χάρτη (πολλά σημεία). Η εφαρμογή «κουμπώνει» ήδη τα όρια σε σταθερό πλέγμα (βροχή, θάλασσα, νερό), άρα όσοι βλέπουν
   την ίδια περιοχή στέλνουν ΙΔΙΑ λίστα σημείων → ίδιο κλειδί. Οι λίστες δεν στρογγυλεύονται (θα άλλαζε το πλέγμα)· έως MAXPTS σημεία. */
const MAXPTS = 300, HOTN = 60;
const inflight = new Map(), hits = { req: 0, mem: 0, up: 0, stale: 0, bad: 0 }, ipc = new Map();
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, OPTIONS', 'Access-Control-Max-Age': '86400' };
const snap = v => { const n = Number(v); if (!isFinite(n)) return null; return (Math.round(n / GRID) * GRID).toFixed(2); };

export function key(u) {
  const m = /^\/wx\/om\/(api|archive-api|marine-api)\/v1\/(forecast|archive|marine)$/.exec(u.pathname);
  if (!m || HOSTS[m[1]] !== m[2]) return null;
  const q = [];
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
  return omKey ? `https://customer-${k.host}.open-meteo.com/v1/${k.kind}?${k.qs}&apikey=${encodeURIComponent(omKey)}` : `https://${k.host}.open-meteo.com/v1/${k.kind}?${k.qs}`;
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
function hotHit(k, env, ctx) { if (k.kind === 'archive' || !env.WXHOT) return; if (hot.size > 2000) hot.clear(); const id = k.host + '/' + k.kind + '?' + k.qs; hot.set(id, (hot.get(id) || 0) + 1);
  if (!env.WXHOT || Date.now() - hotFlush < 10 * 60000) return; hotFlush = Date.now();
  ctx.waitUntil((async () => { let old = {}; try { old = JSON.parse(await env.WXHOT.get('hot') || '{}'); } catch (e) {} for (const [id2, n] of hot) old[id2] = (old[id2] || 0) * 0.5 + n; hot.clear();
    const top = Object.entries(old).sort((x, y) => y[1] - x[1]).slice(0, HOTN); await env.WXHOT.put('hot', JSON.stringify(Object.fromEntries(top))); })().catch(() => {})); }
export async function prewarm(env, F = fetch, cache = caches.default) {
  if (!env.WXHOT) return 0; let list = {}; try { list = JSON.parse(await env.WXHOT.get('hot') || '{}'); } catch (e) { return 0; } let n = 0;
  for (const id of Object.keys(list)) { const m = /^(api|marine-api)\/(forecast|marine)\?(.*)$/.exec(id); if (!m) continue; const k = { host: m[1], kind: m[2], qs: m[3] };
    try { const r = await F(upstream(k, env.OM_KEY)); if (!r.ok) continue; const t = await r.text(); JSON.parse(t);
      await cache.put(new Request('https://wx.cache/' + k.host + '/' + k.kind + '?' + k.qs), new Response(t, { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=' + (TTL[k.kind] + STALE), 'x-wx-at': String(Date.now()) } })); n++; hits.warm = (hits.warm || 0) + 1; } catch (e) {} }
  return n; }
function limited(ip) { const now = Date.now(), m = Math.floor(now / 60000), e = ipc.get(ip); if (!e || e.m !== m) { ipc.set(ip, { m, n: 1 }); if (ipc.size > 5000) ipc.clear(); return false; } return ++e.n > 120; }
function out(body, status, extra) { return new Response(body, { status, headers: Object.assign({ 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=300' }, cors, extra || {}) }); }

export default {
  async fetch(req, env, ctx) {
    const u = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (u.pathname === '/wx/health') return out(JSON.stringify(Object.assign({ ok: true }, hits)), 200, { 'Cache-Control': 'no-store' });
    if (req.method !== 'GET') return out('{"error":"method"}', 405);
    hits.req++;
    const k = key(u); if (!k) { hits.bad++; return out('{"error":"not allowed"}', 400); }
    const fmt = u.searchParams.get('fmt') === 'c' ? compact : (t => t); hotHit(k, env, ctx);
    if (limited(req.headers.get('cf-connecting-ip') || '')) return out('{"error":"rate"}', 429, { 'Retry-After': '60' });
    const ck = new Request('https://wx.cache/' + k.host + '/' + k.kind + '?' + k.qs), cache = caches.default, ttl = TTL[k.kind];
    const hit = await cache.match(ck);
    if (hit) { const age = (Date.now() - Number(hit.headers.get('x-wx-at') || 0)) / 1000; if (age < ttl) { hits.mem++; return out(fmt(await hit.text()), 200, { 'x-wx': 'mem' }); } }
    let p = inflight.get(ck.url);
    if (!p) {
      p = fetch(upstream(k, env.OM_KEY), { cf: { cacheTtl: 0 } }).then(async r => { if (!r.ok) throw new Error('up ' + r.status); const t = await r.text(); JSON.parse(t); return t; });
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
  async scheduled(event, env, ctx) { ctx.waitUntil(prewarm(env)); }
};
