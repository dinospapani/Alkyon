// Alkyon · Worker «depth» (1.14.266): σερβίρει τα πακέτα βάθους από το R2 στο alkyonfishing.com/depth/<κλειδί>.
//   depthpacks/index.json · depthpacks/<περιοχή>/<πλακίδιο>.png · sdb/<χώρα>/<κελί>.png · health
// CORS για όλους (η εφαρμογή διαβάζει τα PNG σε καμβά). Μνήμη Cloudflare: index.json 6 ώρες, PNG 1 ημέρα (+ stale-while-revalidate).
// Πηγές/άδειες (και στο index.json → sources): «Generated using E.U. Copernicus Marine Service Information» ·
// «Contains modified Copernicus Sentinel-2 data · NASA ICESat-2 ATL24». Όχι για πλοήγηση.
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS', 'Access-Control-Max-Age': '86400' };
const OK_KEY = /^(depthpacks\/index\.json|depthpacks\/[a-z0-9_-]+\/[a-z0-9_]+\.png|sdb\/[a-z]{2,4}\/[a-z0-9_]+\.(png|json)|sdb\/[a-z]{2,4}\/index\.json)$/;
/* m-protect-data (Dinos 19/12): ραντάρ ΤΜ Κύπρου και άνεμος Κύπρου (αντί για raw.githubusercontent) → alkyonfishing.com/live/… από το ίδιο R2, πρόθεμα live/ */
const OK_LIVE = /^live\/(radar\/radar\.json|radar\/radar_\d{12}\.png|wind\/cy-wind\.json)$/;
export function keyOf(pathname) {
  let p; try { p = decodeURIComponent(pathname); } catch (e) { return null; } /* review D5 */
  if (p.indexOf('..') >= 0) return null;
  if (/^\/live\//.test(p)) { const k = p.slice(1); return OK_LIVE.test(k) ? k : null; }
  const k = p.replace(/^\/depth\/?/, '');
  return OK_KEY.test(k) ? k : null;
}
export function cacheCtl(key) {
  if (/^live\/radar\/radar\.json$/.test(key)) return 'public, max-age=60';   /* νέο κάθε ~20′, το αρχείο μικρό */
  if (/^live\/radar\/radar_\d{12}\.png$/.test(key)) return 'public, max-age=86400, immutable';
  if (/^live\/wind\//.test(key)) return 'public, max-age=600';   /* νέο κάθε 3 ώρες */
  return /index\.json$/.test(key) ? 'public, max-age=21600, stale-while-revalidate=86400' : 'public, max-age=86400, stale-while-revalidate=604800';
}
export default {
  async fetch(req, env, ctx) {
    const u = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('method', { status: 405, headers: CORS });
    if (u.pathname === '/live/health') {   /* m-protect-data: ηλικία ραντάρ/ανέμου στο R2 */
      const r1 = env.DEPTH && await env.DEPTH.head('live/radar/radar.json'), w1 = env.DEPTH && await env.DEPTH.head('live/wind/cy-wind.json');
      const age = o => (o && o.uploaded ? Math.round((Date.now() - new Date(o.uploaded).getTime()) / 60000) : null);
      const body = { radarMin: age(r1), windMin: age(w1) }; body.ok = body.radarMin != null && body.radarMin < 90 && body.windMin != null && body.windMin < 6 * 60;
      return new Response(JSON.stringify(body), { status: body.ok ? 200 : 503, headers: { ...CORS, 'content-type': 'application/json', 'cache-control': 'no-store' } });
    }
    if (u.pathname === '/depth/health') {
      const ok = !!(env.DEPTH && await env.DEPTH.head('depthpacks/index.json'));
      return new Response(JSON.stringify({ ok }), { status: ok ? 200 : 503, headers: { ...CORS, 'content-type': 'application/json', 'cache-control': 'no-store' } });
    }
    const key = keyOf(u.pathname);
    if (!key) return new Response('not found', { status: 404, headers: CORS });
    const cache = caches.default, ck = new Request(u.origin + u.pathname);
    let r = await cache.match(ck);
    if (r) return r;
    const obj = env.DEPTH ? await env.DEPTH.get(key) : null;
    if (!obj) return new Response('not found', { status: 404, headers: { ...CORS, 'cache-control': /^live\//.test(key) ? 'no-store' : 'public, max-age=300' } });
    const h = new Headers(CORS);
    h.set('content-type', /\.png$/.test(key) ? 'image/png' : 'application/json; charset=utf-8');
    h.set('cache-control', cacheCtl(key));
    if (obj.httpEtag) h.set('etag', obj.httpEtag);
    r = new Response(req.method === 'HEAD' ? null : obj.body, { status: 200, headers: h });
    if (req.method === 'GET') ctx.waitUntil(cache.put(ck, r.clone()));
    return r;
  }
};
