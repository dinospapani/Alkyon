// Alkyon · Worker «depth» (1.14.266): σερβίρει τα πακέτα βάθους από το R2 στο alkyonfishing.com/depth/<κλειδί>.
//   depthpacks/index.json · depthpacks/<περιοχή>/<πλακίδιο>.png · sdb/<χώρα>/<κελί>.png · health
// CORS για όλους (η εφαρμογή διαβάζει τα PNG σε καμβά). Μνήμη Cloudflare: index.json 6 ώρες, PNG 1 ημέρα (+ stale-while-revalidate).
// Πηγές/άδειες (και στο index.json → sources): «Generated using E.U. Copernicus Marine Service Information» ·
// «Contains modified Copernicus Sentinel-2 data · NASA ICESat-2 ATL24». Όχι για πλοήγηση.
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS', 'Access-Control-Max-Age': '86400' };
const OK_KEY = /^(depthpacks\/index\.json|depthpacks\/[a-z0-9_-]+\/[a-z0-9_]+\.png|sdb\/[a-z]{2,4}\/[a-z0-9_]+\.(png|json)|sdb\/[a-z]{2,4}\/index\.json)$/;
export function keyOf(pathname) {
  let k; try { k = decodeURIComponent(pathname).replace(/^\/depth\/?/, ''); } catch (e) { return null; } /* review D5 */
  return OK_KEY.test(k) && k.indexOf('..') < 0 ? k : null;
}
export function cacheCtl(key) {
  return /index\.json$/.test(key) ? 'public, max-age=21600, stale-while-revalidate=86400' : 'public, max-age=86400, stale-while-revalidate=604800';
}
export default {
  async fetch(req, env, ctx) {
    const u = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('method', { status: 405, headers: CORS });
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
    if (!obj) return new Response('not found', { status: 404, headers: { ...CORS, 'cache-control': 'public, max-age=300' } });
    const h = new Headers(CORS);
    h.set('content-type', /\.png$/.test(key) ? 'image/png' : 'application/json; charset=utf-8');
    h.set('cache-control', cacheCtl(key));
    if (obj.httpEtag) h.set('etag', obj.httpEtag);
    r = new Response(req.method === 'HEAD' ? null : obj.body, { status: 200, headers: h });
    if (req.method === 'GET') ctx.waitUntil(cache.put(ck, r.clone()));
    return r;
  }
};
