/* Alkyon · Cloudflare Worker για το alkyonfishing.com.
   Τα αρχεία της εφαρμογής σερβίρονται ως static assets (φάκελος dist/web, από το tools/build-web.mjs).
   Ο Worker τρέχει πρώτος μόνο για:
   - /.well-known/assetlinks.json: σωστό Content-Type, για την επαλήθευση των App Links του Android
   - /.well-known/apple-app-site-association: το ίδιο για τα Universal Links του iOS
   (Το /privacy το σερβίρουν μόνα τους τα assets από το privacy.html· το html_handling στέλνει το /privacy.html → /privacy.)
   Όλα τα υπόλοιπα πάνε κατευθείαν στα αρχεία (env.ASSETS). */
export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    /* 1.13.0: και το apple-app-site-association (Universal Links του iOS), χωρίς κατάληξη αρχείου → πάντα application/json */
    if (u.pathname === '/.well-known/assetlinks.json' || u.pathname === '/.well-known/apple-app-site-association') {
      const r = await env.ASSETS.fetch(req);
      const h = new Headers(r.headers); h.set('Content-Type', 'application/json'); h.set('Access-Control-Allow-Origin', '*');
      return new Response(r.body, { status: r.status, headers: h });
    }
    return env.ASSETS.fetch(req);
  },
  /* 1.12.12: κάθε 15′ ξεκινά τη μετατροπή του ραντάρ του ΤΜ Κύπρου στο GitHub (radar-sync.yml).
     Το χρονόμετρο του GitHub τρέχει στην πράξη περίπου μία φορά την ώρα· αυτό κάνει τις εικόνες πιο φρέσκες.
     Χρειάζεται το secret GH_DISPATCH_TOKEN (fine-grained token μόνο για το Alkyon, δικαίωμα Actions: read and write). */
  async scheduled(event, env, ctx) {
    if (!env.GH_DISPATCH_TOKEN) return;
    ctx.waitUntil(dispatch(env, 'radar-sync.yml').then(r => { if (r.status !== 204) return r.text().then(t => console.log('dispatch', r.status, t.slice(0, 200))); }).catch(e => console.log('dispatch error', String(e))));
    /* m-wind-fresh: και ο άνεμος Κύπρου, κάθε 3 ώρες (00:45, 03:45 … UTC). Το χρονόμετρο του GitHub άφηνε κενά ως 10,7 ώρες.
       Χωριστή κλήση: αν αποτύχει, το ραντάρ δεν το καταλαβαίνει. Μία νέα προσπάθεια μετά από 20″. */
    if (windTurn(event && event.scheduledTime)) ctx.waitUntil(windDispatch(env));
  }
};
/* για τα tests: η ώρα του ανέμου και η κλήση του με τη μία επανάληψη */
export function windTurn(ms) { if (!Number.isFinite(ms)) return false; const d = new Date(ms); return d.getUTCHours() % 3 === 0 && d.getUTCMinutes() === 45; }
export async function windDispatch(env, wait = 20000) {
  for (let i = 0; i < 2; i++) {
    let why = '';
    try { const r = await dispatch(env, 'wind-sync.yml'); if (r.ok) return true; why = r.status + ' ' + (await r.text().catch(() => '')).slice(0, 200); } catch (e) { why = String(e); }
    console.log('wind dispatch', i + 1, why);
    if (!i) await new Promise(z => setTimeout(z, wait));
  }
  return false;
}
function dispatch(env, file) {
  return fetch('https://api.github.com/repos/dinospapani/Alkyon/actions/workflows/' + file + '/dispatches', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + env.GH_DISPATCH_TOKEN, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'alkyon-radar-cron', 'Content-Type': 'application/json' },
    body: JSON.stringify({ ref: 'main' })
  });
}
