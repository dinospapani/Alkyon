// @ts-nocheck
// Supabase Edge Function «watch» (v31z552, v31z553): η εφαρμογή Alkyon στο ρολόι Garmin.
//   GET  /functions/v1/watch?lat=34.9&lon=32.4[&code=ABC123]  → σύντομη πρόγνωση (ίδιος βαθμός με την εφαρμογή, από το forecast.js)
//   POST /functions/v1/watch  {code, t, lat, lon, kind:'fish'|'miss'|'pest', n, trip}  → γράφει το ψάρι στο Ημερολόγιο του χρήστη
//   GET  /functions/v1/watch?grid=1&lat=..&lon=..[&code=..]  → 1.9.72: χάρτης βυθού γύρω από το σημείο (συρτή βυθού στο ρολόι)
//   POST /functions/v1/watch  {code, kind:'undo'|'upd', cid[, miss, sp]}  → 1.9.75: αναίρεση/αλλαγή ψαριού από το ρολόι
//   POST /functions/v1/watch  {code, kind:'trip', ts, te, tz, tid, n, pts:[[lat,lon,ts],…]}  → 1.1.0: έξοδος από το ρολόι
//   POST /functions/v1/watch  {code, kind:'lure', ts, act:'next'}  → watch-lure (29/11/2026, ΘΕΛΕΙ ΕΓΚΡΙΣΗ/DEPLOY): «Άλλαξα» από το ρολόι, ιδιωτική εγγραφή kind 'wact' που την περνά το κινητό στην έξοδο και τη σβήνει
//   POST /functions/v1/watch  {code, kind:'tstart', tid, ts}  → trip-one (1/12/2026, ΘΕΛΕΙ ΕΓΚΡΙΣΗ/DEPLOY): έξοδος ξεκίνησε στο ρολόι → ιδιωτική εγγραφή kind 'wlive' (id 'main'), για να την ξεκινήσει και το κινητό
//   GET  …&code=…  → και pt:{id, s} (trip-one): η ενεργή έξοδος του κινητού (alkyon-trip-live), για να μπει το ρολόι στην ίδια έξοδο
//   GET  …&code=…  → και pe:{id} (watch-sync): η έξοδος του κινητού που τελείωσε (12 ώρες), για να σταματήσει και το ρολόι
//   POST /functions/v1/watch  {code, kind:'baro', pts:[[ts,hPa],…], lat, lon, dev}  (alt αγνοείται, watch-baro-j 9/12) → garmin-baro (6/12/2026, ΘΕΛΕΙ ΕΓΚΡΙΣΗ/DEPLOY): ιστορικό βαρομέτρου του ρολογιού (ένα σημείο/15′), ιδιωτική εγγραφή kind 'wbaro' (48 ώρες)
//   GET  …&code=…&lite=1  → garmin-baro: μόνο ό,τι χρειάζεται η έξοδος (pt, pe, lw, ua), χωρίς πρόγνωση· το Garmin ρωτά κάθε ~60″ όσο τρέχει έξοδος
//   GET  …&code=…  → και ua: οι 4 πρώτοι χαρακτήρες του λογαριασμού (garmin-baro), για να φαίνεται στο ρολόι σε ποιον λογαριασμό γράφει
//   GET  …&code=…  → και lw:{n, s, x} (τι είναι στο νερό, πρόταση, επόμενο) από τις ρυθμίσεις του κινητού (alkyon-lure-watch), μόνο για τον ίδιο χρήστη
// Τα ρολόγια Apple Watch και Wear OS χρησιμοποιούν την ίδια function και στέλνουν επιπλέον dev = 'applewatch' | 'wearos'.
// Το «code» είναι ο κωδικός σύνδεσης ρολογιού (Προφίλ › Ρολόι Garmin στην εφαρμογή, πίνακας watch_links, βλ. watch-link.sql).
// Χρειάζεται: Verify JWT = off. Τα SUPABASE_URL και SUPABASE_SERVICE_ROLE_KEY υπάρχουν ήδη σε κάθε Edge Function.
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' };
const J = (o, status = 200, cache = 'no-store') => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': cache, ...CORS } });
/* 1.14.83 (P0.5): ο κώδικας της πρόγνωσης (forecast.js) και τα ελληνικά ονόματα ειδών μπαίνουν στη function κατά το χτίσιμο
   (build_edge.py → watch-edge-index.ts). Τίποτα δεν κατεβαίνει πια από το GitHub την ώρα που τρέχει. */
const mem = { pf: null, pfAt: 0, fc: new Map(), codes: new Map(), el: null, elAt: 0 };
/* 1.10.10: ελληνικά ονόματα για είδη που γράφτηκαν στα αγγλικά (ίδιος πίνακας με την εφαρμογή, v4/data-el.js) */
export async function elNames(F, now) { return globalThis.__ALKYON_EL || {}; }
export function elName(M, n) { const s = String(n || ''); if (!/[A-Za-z]{3}/.test(s)) return s; const k = s.trim().toLowerCase(), v = M[k];
  if (v) return /^[A-Z]/.test(s.trim()) ? v.charAt(0).toUpperCase() + v.slice(1) : v;
  const g = k.match(/^(longline|net|pot|trap) (\d+)$/); return g ? ({ longline: 'Παραγάδι', net: 'Δίχτυ', pot: 'Κλουβί', trap: 'Κλουβί' })[g[1]] + ' ' + g[2] : s; }
const env = (k) => (typeof Deno !== 'undefined' ? Deno.env.get(k) : (globalThis.process && process.env[k])) || '';
/* κωδικός εξόδου/ψαριού: γράμματα, αριθμοί και «-» (trip-one: οι έξοδοι του κινητού είναι «trip-…») */
export const tripId = (v) => String(v || '').replace(/[^A-Za-z0-9-]/g, '').slice(0, 32);

export async function loadPF(F = fetch, now = Date.now()) {
  if (globalThis.__ALKYON_PF) return globalThis.__ALKYON_PF;
  throw new Error('forecast bundle missing (deploy watch-edge-index.ts from build_edge.py)');
}
/* 1.14.87 (P1.3a) · 1.14.88: οι ρυθμίσεις του χρήστη (προφίλ ψαρέματος, είδος-στόχος, όρια) με τον ΕΝΑ κανόνα PF.userPrefs. Η ίδια συνάρτηση δίνει
   το προφίλ και στις καταγραφές που γράφει το ρολόι (έξοδος, ψάρι, εργαλείο), ώστε να μη γράφονται πάντα ως «σκάφος». Αν κάτι αποτύχει: κενά (σκάφος). */
/* m-watch-bestthr (Ε10.6, Dinos 24/12/2026 18:21): το όριο «Καλή μέρα» του κινητού (push_subs.threshold, η πιο πρόσφατα ενημερωμένη γραμμή, όπως στις
   ειδοποιήσεις του κινητού) για την ειδοποίηση «καλύτερη ώρα σε λίγο» του ρολογιού. out.ps = 1 μόνο όταν η ανάγνωση πέτυχε· out.row = υπάρχει γραμμή. */
export function athOf(o) {
  if (!o || !o.ps) return undefined;                 // η ανάγνωση απέτυχε: κανένα ath, το ρολόι κρατά το τελευταίο που ξέρει
  if (!o.row) return 0;                              // καμία γραμμή (ειδοποιήσεις κινητού κλειστές ή ποτέ ανοιχτές): 0 = «κανένα», το ρολόι πάει στο 56
  const A = globalThis.AlkyonScore; let t = NaN;
  try { t = A && A.alertThr ? +A.alertThr(o.thr) : +o.thr; } catch (e) {}
  if (!Number.isFinite(t)) return undefined;
  if (!(A && A.alertThr) && (t < 50 || t > 62)) return undefined;   // χωρίς τον κανόνα μετατροπής δεν μαντεύουμε
  return Math.max(50, Math.min(62, Math.round(t)));                  // όπως θα ειδοποιούσε το κινητό, μέσα στα όρια της επιλογής του
}
/* m-watch-quiet (Μ10.22, Dinos 24/12/2026 22:09): ο διακόπτης «Ησυχία τη νύχτα» του κινητού (places[].quiet της ίδιας, πιο πρόσφατης γραμμής push_subs,
   ίδιος κανόνας με το safety-job: κλειστή όταν κάποια τοποθεσία γράφει 'off') για τις ειδοποιήσεις παρασκηνίου του ρολογιού.
   0 = κλειστή · 1 = ανοιχτή, και όταν δεν υπάρχει γραμμή · undefined = η ανάγνωση απέτυχε (το ρολόι κρατά ό,τι ήξερε· άγνωστο = ανοιχτή). */
export function aqOf(o) {
  if (!o || !o.qs) return undefined;
  if (!o.qrow) return 1;
  return o.q ? 0 : 1;
}
const quietSeen = (out, a) => { if (!Array.isArray(a)) return; out.qs = 1; out.qrow = a.length > 0; out.q = !!(a[0] && Array.isArray(a[0].places) && a[0].places.find((p) => p && p.quiet === 'off')); };
async function prefsOf(F, us, PF, out = null) {
  let up = { prof: null, sp: null, limits: null };
  if (!us || !PF || !PF.userPrefs) return up;
  try { const jj = async (pth) => { const r = await sb(F, pth); if (out && pth.indexOf('push_subs?') === 0) { if (!r.ok) { /* αν η στήλη threshold δεν διαβάζεται, τα όρια του χρήστη (places) δεν χάνονται: ξανά χωρίς αυτήν */ const r2 = await sb(F, pth.replace('select=places,threshold,updated_at', 'select=places,updated_at')); const a2 = r2.ok ? await r2.json() : []; if (r2.ok) quietSeen(out, a2); return a2; } const a = await r.json(); quietSeen(out, a); if (Array.isArray(a)) { out.ps = 1; out.row = a.length > 0; out.thr = a[0] ? a[0].threshold : null; } return a; } return r.ok ? await r.json() : []; };
    const [st, ps, lr] = await Promise.all([jj('records?user_id=eq.' + us.user_id + '&kind=eq.settings&id=eq.main&select=data&limit=1').catch(() => []), jj('push_subs?user_id=eq.' + us.user_id + '&select=places,threshold,updated_at&order=updated_at.desc.nullslast&limit=1').catch(() => []), jj('records?user_id=eq.' + us.user_id + '&kind=in.(trips,bites)&deleted=eq.false&select=p:data->>prof,s:data->>src&order=updated_at.desc&limit=8').catch(() => [])]);
    up = PF.userPrefs({ places: (ps && ps[0] && ps[0].places) || [], settings: st && st[0] && st[0].data, lastProf: ((lr || []).find((x) => x && x.p && x.s !== 'watch') || {}).p || null }); } catch (e) {}
  return up;
}
/* watch-pos-f: η τελευταία θέση του κινητού ΤΟΥ ΙΔΙΟΥ λογαριασμού (ιδιωτική εγγραφή ppos, τη γράφει η εφαρμογή ανά ~10′ όταν υπάρχει ρολόι). ≤ 2 ώρες αλλιώς null. */
export async function phonePos(F, us, now) { if (!us || !us.user_id) return null;
  try { const r = await sb(F, 'records?user_id=eq.' + us.user_id + '&kind=eq.ppos&id=eq.main&deleted=eq.false&select=data&limit=1'); const a = r.ok ? await r.json() : []; const d = a && a[0] && a[0].data;
    if (!d || !Number.isFinite(+d.lat) || !Number.isFinite(+d.lon) || Math.abs(+d.lat) > 90 || Math.abs(+d.lon) > 180 || !(+d.t > now - 2 * 3600e3) || +d.t > now + 600e3) return null;
    return { lat: +d.lat, lon: +d.lon, t: +d.t }; } catch (e) { return null; } }
async function sb(F, path, opt = {}) {
  const url = env('SUPABASE_URL'), key = env('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) throw new Error('service key');
  const r = await F(url + '/rest/v1/' + path, { ...opt, headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', ...(opt.headers || {}) } });
  return r;
}
/* 1.14.83 (P0.5): κωδικοί ρολογιού με λήξη (180 μέρες χωρίς χρήση· κάθε χρήση την ανανεώνει), ανάκληση (revoked_at ή διαγραφή από την εφαρμογή)
   και όριο αποτυχημένων προσπαθειών: από την ίδια IP έως 20 λάθος κωδικούς ανά 15′, μετά 429. Η μνήμη κρατά έναν σωστό κωδικό έως 60″,
   οπότε μια αποσύνδεση ρολογιού ισχύει μέσα σε ένα λεπτό. */
export const WATCH_TTL_DAYS = 180, FAIL_MAX = 20, FAIL_WIN_MS = 15 * 60e3, CODE_CACHE_MS = 60e3;
export function normCode(code) { return String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
export async function rateLimited(F, ip, now = Date.now()) {
  if (!ip) return false;
  try { const r = await sb(F, 'watch_auth_fail?select=at&ip=eq.' + encodeURIComponent(ip) + '&at=gt.' + encodeURIComponent(new Date(now - FAIL_WIN_MS).toISOString()) + '&limit=' + FAIL_MAX);
    if (!r.ok) return false; const a = await r.json(); return Array.isArray(a) && a.length >= FAIL_MAX; } catch (e) { return false; }
}
export async function userOf(F, code, now = Date.now(), ip = '') {
  code = normCode(code); if (code.length < 6) return null;
  const c = mem.codes.get(code); if (c && c.v && now - c.at < CODE_CACHE_MS) return c.v;
  if (await rateLimited(F, ip, now)) return { limited: true };
  const nowIso = new Date(now).toISOString();
  const r = await sb(F, 'watch_links?select=user_id,lang,last_used_at&code=eq.' + code + '&revoked_at=is.null&or=' + encodeURIComponent('(expires_at.is.null,expires_at.gt.' + nowIso + ')') + '&limit=1'); if (!r.ok) return null;
  const a = await r.json(); const v = a && a[0] ? { user_id: a[0].user_id, lang: a[0].lang } : null;
  if (!v) { mem.codes.delete(code); if (ip) sb(F, 'watch_auth_fail', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify([{ ip, at: nowIso }]) }).catch(() => {}); return null; }
  mem.codes.set(code, { at: now, v });
  /* ανανέωση λήξης το πολύ μία φορά την ώρα */
  const lu = a[0].last_used_at ? Date.parse(a[0].last_used_at) : 0;
  if (!(now - lu < 3600e3)) sb(F, 'watch_links?code=eq.' + code, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ last_used_at: nowIso, expires_at: new Date(now + WATCH_TTL_DAYS * 864e5).toISOString() }) }).catch(() => {});
  return v;
}
/* 27/11/2026: κλήσεις στο Open-Meteo με όριο 5″ ανά προσπάθεια και μία ξαναδοκιμή (νέα σύνδεση). Όταν η function τρέχει στις ΗΠΑ (us-west-2),
   η κλήση καιρού κάποιες φορές κολλούσε ως το όριο των 12″ του forecast.js → 502. Το εξωτερικό όριο (12″) του forecast.js μένει και ισχύει πάντα.
   Μόνο για open-meteo.com· όλες οι άλλες κλήσεις (βάση, EMODnet) περνούν όπως πριν. */
export const OM_TRY_MS = [5000, 5000];
export function omFetch(F, log = null) {
  return async (url, opt = {}) => {
    if (!/open-meteo\.com/.test(String(url))) return F(url, opt);
    const outer = opt && opt.signal; let last = null;
    for (let i = 0; i < OM_TRY_MS.length; i++) {
      if (outer && outer.aborted) break;
      const ac = new AbortController(), t0 = Date.now(), stop = () => ac.abort();
      if (outer) outer.addEventListener('abort', stop, { once: true });
      const tm = setTimeout(stop, OM_TRY_MS[i]);
      try { const r = await F(url, { ...opt, signal: ac.signal }); clearTimeout(tm); if (outer) outer.removeEventListener('abort', stop); return r; }
      catch (e) { clearTimeout(tm); if (outer) outer.removeEventListener('abort', stop); last = e; if (log) log(i + 1, Date.now() - t0, e); }
    }
    throw last || new Error('aborted');
  };
}
/* 27/11/2026: τελευταία καλή πρόγνωση ανά θέση (έως 6 ώρες), για όταν αποτύχει η κλήση καιρού: το ρολόι παίρνει αυτήν (st: 1) αντί για σφάλμα. */
export const STALE_MS = 6 * 3600e3;
/* 27/11/2026: η function τρέχει πάντα δίπλα στη βάση (eu-west-1). Το Supabase την εκτελεί στην περιοχή πιο κοντά στο ρολόι· από τις δυτικές ΗΠΑ
   η κλήση καιρού κολλούσε (51 σφάλματα σε 84 αιτήματα), από την Ευρώπη 0 σε 221. Όταν ένα αίτημα φτάνει σε άλλη περιοχή, προωθείται στην eu-west-1
   (Regional Invocations: forceFunctionRegion + x-region). Αν η προώθηση αποτύχει γρήγορα (ή είναι GET), εξυπηρετείται τοπικά όπως πριν.
   Η διεύθυνση του ρολογιού περνά με υπογραφή (x-alk-ip + x-alk-fwd), ώστε το όριο λάθος κωδικών να μετρά το ρολόι και όχι τον server. */
export const HOME_REGION = 'eu-west-1';
async function fwdKey() {
  const k = env('SUPABASE_SERVICE_ROLE_KEY'); if (!k) return '';
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('alk-watch-fwd:' + k));
  return Array.from(new Uint8Array(h)).slice(0, 16).map(b => b.toString(16).padStart(2, '0')).join('');
}
const rawIp = (req) => String(req.headers.get('cf-connecting-ip') || (req.headers.get('x-forwarded-for') || '').split(',')[0] || '').trim().slice(0, 64);
export async function ipOfReq(req) {
  const f = req.headers.get('x-alk-fwd'), k = f ? await fwdKey() : '';
  if (f && k && f === k && req.headers.get('x-alk-ip')) return String(req.headers.get('x-alk-ip')).trim().slice(0, 64);
  return rawIp(req);
}
export async function regionProxy(req, F, region = env('SB_REGION'), now = Date.now) {
  if (!region || region === HOME_REGION || req.method === 'OPTIONS' || req.headers.get('x-alk-fwd')) return null;
  const base = env('SUPABASE_URL'), key = await fwdKey(); if (!base || !key) return null;
  const u = new URL(req.url), t = new URL(base.replace(/\/$/, '') + '/functions/v1/watch' + u.search); t.searchParams.set('forceFunctionRegion', HOME_REGION);
  const h = { 'x-region': HOME_REGION, 'x-alk-fwd': key, 'x-alk-ip': rawIp(req) };
  for (const k of ['content-type', 'apikey', 'authorization']) { const v = req.headers.get(k); if (v) h[k] = v; }
  const body = req.method === 'POST' ? await req.clone().text() : undefined;
  const t0 = now();
  try {
    const r = await F(t.toString(), { method: req.method, headers: h, body, signal: tmo(11000) });
    if (r.status >= 500 && req.method === 'GET') { try { console.log('watch fwd ' + region + ' → ' + r.status + ', local'); } catch (x) {} return null; }
    const out = { ...CORS, 'Content-Type': r.headers.get('content-type') || 'application/json', 'x-alk-via': region };
    const cc = r.headers.get('cache-control'); if (cc) out['Cache-Control'] = cc;
    return new Response(await r.arrayBuffer(), { status: r.status, headers: out });
  } catch (e) {
    try { console.log('watch fwd fail ' + region + ' ' + (now() - t0) + 'ms ' + String(e && e.message || e).slice(0, 60)); } catch (x) {}
    /* GET: πάντα τοπικά. POST: τοπικά μόνο αν απέτυχε γρήγορα (δεν έφτασε), αλλιώς 504 ώστε να μη γραφτεί δύο φορές */
    if (req.method === 'GET' || now() - t0 < 2500) return null;
    return J({ ok: 0, err: 'fwd' }, 504);
  }
}
const DAYS_EL = ['Κυρ', 'Δευ', 'Τρι', 'Τετ', 'Πεμ', 'Παρ', 'Σαβ'], DAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const bft = (kn) => kn == null ? null : [1, 4, 7, 11, 17, 22, 28, 34, 41, 48, 56, 64].findIndex(x => kn < x) === -1 ? 12 : [1, 4, 7, 11, 17, 22, 28, 34, 41, 48, 56, 64].findIndex(x => kn < x);
const r1 = (x) => x == null ? null : Math.round(x * 10) / 10;
/* σύντομη μορφή για το ρολόι (μικρή μνήμη): ως 6 μέρες + οι επόμενες 12 ώρες + πίεση */
export function compact(PF, fc, en, lat = null, lon = null) {
  const now = fc.nowLocal.slice(0, 13) + ':00', today = fc.nowLocal.slice(0, 10);
  const days = fc.days.filter(d => d.date >= today).slice(0, 6).map(d => {
    const dt = new Date(d.date + 'T12:00:00Z');
    return { n: d.date === today ? (en ? 'Today' : 'Σήμερα') : (en ? DAYS_EN : DAYS_EL)[dt.getUTCDay()] + ' ' + dt.getUTCDate(), s: d.safe ? d.best : null,
      w: d.safe && d.win ? String(d.win.s).padStart(2, '0') + '-' + String((d.win.e + 1) % 24).padStart(2, '0') : '', b: bft(d.wx && d.wx.windMax != null ? d.wx.windMax : d.avgWind), v: r1(d.wx && d.wx.waveMax != null ? d.wx.waveMax : d.avgWave), x: d.safe ? 0 : 1 };
  });
  const hrs = []; fc.days.forEach(d => d.hours.forEach(h => { if (h.t >= now && hrs.length < 12) hrs.push({ h: h.hr, s: h.score != null ? Math.round(h.score) : null, b: bft(h.wind), v: r1(h.wave), p: h.pres != null ? r1(h.pres) : null }); }));   // 1.2.0: με ένα δεκαδικό, για ομαλό γράφημα στο ρολόι
  let pr = null; try { const ev = PF.pressureEvent(fc); if (ev) pr = { d: r1(ev.d), h: ev.hours, t: ev.t.slice(11, 16), from: Math.round(ev.from), to: Math.round(ev.to) }; } catch (e) {}
  const cur = hrs[0] || {};
  /* 1.2.0: σημερινές 24 ώρες για το δαχτυλίδι του ρολογιού: βαθμός ανά ώρα (-1 = όχι ασφαλής), ανατολή/δύση σε λεπτά από τα μεσάνυχτα, καλύτερο παράθυρο */
  let td = null; const d0 = fc.days.find(d => d.date === today);
  if (d0) { const h = new Array(24).fill(-1); d0.hours.forEach(x => { if (x.hr >= 0 && x.hr < 24) h[x.hr] = x.safe && x.score != null ? Math.round(x.score) : -1; });
    td = { h, r: d0.rise != null ? Math.round(d0.rise) : null, st: d0.set != null ? Math.round(d0.set) : null, ws: d0.safe && d0.win ? d0.win.s : null, we: d0.safe && d0.win ? d0.win.e : null };
    /* 1.2.2: ηλιοσεληνιακές περίοδοι σήμερα (κέντρο, λεπτά από τα μεσάνυχτα): ma = κύριες, mi = δευτερεύουσες */
    try { if (lat != null && lon != null && PF.sunMoon) { const sm = PF.sunMoon(today, lat, lon, Number.isFinite(+fc.tz) ? +fc.tz : 120), inDay = (m) => m >= 0 && m < 1440;
      td.ma = (sm.maj || []).filter(inDay).map(Math.round); td.mi = (sm.min || []).filter(inDay).map(Math.round); } } catch (e) {} }
  /* 1.9.92: αύριο, για το δαχτυλίδι του ρολογιού όταν σήμερα δεν βγαίνει (ή πέρασε): ίδια μορφή με το td, χωρίς ηλιοσεληνιακά */
  let t2 = null; try { const d1 = fc.days.find(d => d.date > today);
    if (d1) { const h = new Array(24).fill(-1); d1.hours.forEach(x => { if (x.hr >= 0 && x.hr < 24) h[x.hr] = x.safe && x.score != null ? Math.round(x.score) : -1; });
      t2 = { h, r: d1.rise != null ? Math.round(d1.rise) : null, st: d1.set != null ? Math.round(d1.set) : null, ws: d1.safe && d1.win ? d1.win.s : null, we: d1.safe && d1.win ? d1.win.e : null }; } } catch (e) {}
  /* 1.2.2: επόμενο καλό παράθυρο (σήμερα ή αύριο) για την ειδοποίηση «σε 30′» στο ρολόι: ts σε δευτερόλεπτα UTC */
  let bw = null; try { const tz = Number.isFinite(+fc.tz) ? +fc.tz : 120, nowS = Date.now() / 1000;
    for (const d of fc.days.filter(x => x.date >= today).slice(0, 2)) { if (!d.safe || !d.win) continue; const ts = Math.round((Date.parse(d.date + 'T' + String(d.win.s).padStart(2, '0') + ':00:00Z') - tz * 60000) / 1000);
      if (ts > nowS) { bw = { ts, s: Math.round(d.best), w: String(d.win.s).padStart(2, '0') + '-' + String((d.win.e + 1) % 24).padStart(2, '0') }; break; } } } catch (e) {}
  /* 1.9.69: καλαμάρι για τη σελίδα του ρολογιού: il = φωτισμός φεγγαριού %, nd = μέρες ως τη νέα σελήνη, dk = σκοτάδι απόψε [αρχή, τέλος σε λεπτά, 1 = ως το πρωί],
     ev = τα καλύτερα βράδια γύρω από τη νέα σελήνη (έως 3: όνομα μέρας, ώρα, βαθμός) */
  let sq = null; try { const tz = Number.isFinite(+fc.tz) ? +fc.tz : 120, nowMs = Date.now(), nm = PF.nextMoon ? PF.nextMoon(nowMs) : {}, il = PF.moonPhase ? Math.round(PF.moonPhase(nowMs).illum * 100) : null;
    const d0 = fc.days.find(d => d.date === today); let dk = null;
    if (d0 && lat != null && PF.darkWin) { const w = PF.darkWin(today, d0.set, d0.rise, lat, lon, tz); if (w) dk = [Math.round(w.s), Math.round(w.e), w.why === 'dawn' ? 1 : 0]; }
    const dn = (date) => { if (date === today) return en ? 'Today' : 'Σήμερα'; const dt = new Date(date + 'T12:00:00Z'); return (en ? DAYS_EN : DAYS_EL)[dt.getUTCDay()] + ' ' + dt.getUTCDate(); };
    const nwNear = (PF.nextMoon(nowMs - 3.5 * 864e5) || {}).nw;   // 1.9.70: η νέα σελήνη που πέρασε ως 3,5 μέρες πριν (όπως στην εφαρμογή), όχι η επόμενη του μήνα
    const ev = PF.squidEves ? PF.squidEves(fc.days.filter(d => d.date >= today), nwNear, { now: fc.nowLocal.slice(0, 13) + ':00', lat, lon, tz }).slice(0, 3).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)).map(e => ({ n: dn(e.date), h: e.hr, s: Math.round(e.score), ss: e.set != null ? Math.round(e.set) : null })) : [];   // 1.9.70: ss = δύση (λεπτά)
    /* αν η νέα σελήνη πέρασε τις τελευταίες 4 μέρες, nd < 0 («πριν 2 μέρες»): είναι ακόμα καλή περίοδος */
    let nd = nm.nw ? (nm.nw - nowMs) / 864e5 : null; try { const pm = PF.nextMoon(nowMs - 4 * 864e5).nw; if (pm && pm <= nowMs) nd = -(nowMs - pm) / 864e5; } catch (e) {}
    /* 1.9.70: wx = 1 όταν το φεγγάρι μεγαλώνει (αύξουσα), για τη φάση και το σχέδιο στο ρολόι */
    let wx = null; try { if (nd != null) wx = nd < 0 || nd > 14.8 ? 1 : 0; } catch (e) {}
    sq = { il, nd: nd == null ? null : Math.round(nd * 10) / 10, dk, ev, wx }; } catch (e) {}
  /* 1.10.9: για τη σελίδα «Έξοδος» του ρολογιού: θερμοκρασία νερού (wt) και αλλαγή πίεσης στις τελευταίες 3 ώρες (pd, hPa) */
  let wt = null, pd = null; try { const all = []; fc.days.forEach(d => d.hours.forEach(h => all.push(h))); let ci = -1; all.forEach((h, i) => { if (h.t <= now) ci = i; });
    if (ci < 0) ci = 0; const hc = all[ci]; if (hc) { if (hc.sst != null) wt = r1(hc.sst); const h3 = all[ci - 3]; if (h3 && hc.pres != null && h3.pres != null) pd = r1(hc.pres - h3.pres); } } catch (e) {}
  return { ok: 1, now: { s: cur.s, b: cur.b, v: cur.v, p: cur.p, wt, pd }, days, hrs, pr, tn: turns(PF, fc), at: fc.nowLocal.slice(11, 16), td, t2, bw, sq };
}
/* v31z553: καμπές πίεσης (ίδιες με την ειδοποίηση της εφαρμογής, PF.pressureTurns): k = 'peak' (κορυφή → μετά πέφτει) ή 'low' (πάτος → μετά ανεβαίνει),
   ts = ώρα σε δευτερόλεπτα UTC, t = τοπική ώρα ΩΩ:ΛΛ, p = hPa. Μόνο από 1 ώρα πριν ως 24 ώρες μετά. */
export function turns(PF, fc) {
  const out = []; let a = []; try { a = PF.pressureTurns(fc) || []; } catch (e) { a = []; }
  const tz = Number.isFinite(+fc.tz) ? +fc.tz : 120, now = Date.now() / 1000;
  for (const e of a) {
    const ts = Math.round((Date.parse(e.t + ':00Z') - tz * 60000) / 1000);
    if (!Number.isFinite(ts) || ts < now - 3600 || ts > now + 24 * 3600) continue;
    out.push({ k: /^peak/.test(e.kind) ? 'peak' : 'low', ts, t: e.t.slice(11, 16), p: Math.round(e.p) });
  }
  return out.slice(0, 4);
}
/* Apple Watch / Wear OS (dev): ίδια function με το Garmin· αλλάζει μόνο το κείμενο της σημείωσης */
function recNote(en, dev) { const n = dev === 'applewatch' ? 'Apple Watch' : dev === 'wearos' ? 'Wear OS' : 'Garmin'; return en ? 'Recorded on the ' + n + ' watch' : 'Καταγράφηκε στο ρολόι ' + n; }
function rid() { return 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function localParts(ms, tzMin) { const d = new Date(ms + tzMin * 60000); const iso = d.toISOString(); return { date: iso.slice(0, 10), time: iso.slice(11, 16) }; }
/* ώρα Κύπρου (ή της ζώνης που στέλνει το ρολόι) */
function tzOf(ms) { try { const s = new Date(ms).toLocaleString('en-GB', { timeZone: 'Asia/Nicosia', hour12: false }); const m = s.match(/(\d+)\/(\d+)\/(\d+),? (\d+):(\d+)/); const loc = Date.UTC(+m[3], +m[2] - 1, +m[1], +m[4] % 24, +m[5]); return Math.round((loc - ms) / 60000); } catch (e) { return 120; } }


/* ---------- 1.9.72: χάρτης βυθού για τη συρτή βυθού στο ρολόι ----------
   GET /functions/v1/watch?grid=1&lat=..&lon=..[&code=..] → πλέγμα EMODnet (~115 m) ±1,3 km γύρω από το σημείο, βάθος σε μέτρα (0 = στεριά/κενό).
   Με code: μπαίνουν και οι διορθώσεις βυθομέτρου του χρήστη (alkyon-dcorr από τις ρυθμίσεις της εφαρμογής), όπως στο κινητό.
   Κελί (i, j): κέντρο lon = x0 + i·dx, lat = y0 − j·dy (πρώτη γραμμή = βόρεια). */
const WCS = 'https://ows.emodnet-bathymetry.eu/wcs', CELL = 1 / 960;
export function parseTiff(buf) {
  const dv = new DataView(buf), le = dv.getUint16(0) === 0x4949; if (!le && dv.getUint16(0) !== 0x4d4d) throw new Error('tiff');
  if (dv.getUint16(2, le) !== 42) throw new Error('tiff magic');
  const ifd = dv.getUint32(4, le), n = dv.getUint16(ifd, le), tg = {}, SZ = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 7: 1, 8: 2, 9: 4, 10: 8, 11: 4, 12: 8, 16: 8 };
  for (let i = 0; i < n; i++) {
    const o = ifd + 2 + i * 12, tag = dv.getUint16(o, le), typ = dv.getUint16(o + 2, le), cnt = dv.getUint32(o + 4, le), size = (SZ[typ] || 1) * cnt, p = size <= 4 ? o + 8 : dv.getUint32(o + 8, le); let vals = [];
    if (typ === 3) for (let k = 0; k < cnt; k++) vals.push(dv.getUint16(p + k * 2, le));
    else if (typ === 4) for (let k = 0; k < cnt; k++) vals.push(dv.getUint32(p + k * 4, le));
    else if (typ === 12) for (let k = 0; k < cnt; k++) vals.push(dv.getFloat64(p + k * 8, le));
    else if (typ === 2) { let s = ''; for (let k = 0; k < cnt; k++) { const ch = dv.getUint8(p + k); if (ch) s += String.fromCharCode(ch); } vals = [s]; }
    else if (typ === 16) for (let k = 0; k < cnt; k++) vals.push(Number(dv.getBigUint64(p + k * 8, le)));
    tg[tag] = vals;
  }
  const w = tg[256][0], h = tg[257][0], bits = (tg[258] || [32])[0], comp = (tg[259] || [1])[0], fmt = (tg[339] || [3])[0];
  if (comp !== 1 || bits !== 32 || fmt !== 3) throw new Error('tiff format');
  const data = new Float32Array(w * h);
  if (tg[324]) { const tw = tg[322][0], th = tg[323][0], tx = Math.ceil(w / tw), offs = tg[324];
    for (let t = 0; t < offs.length; t++) { const ox = (t % tx) * tw, oy = Math.floor(t / tx) * th; for (let y = 0; y < th && oy + y < h; y++) for (let x = 0; x < tw && ox + x < w; x++) data[(oy + y) * w + ox + x] = dv.getFloat32(offs[t] + (y * tw + x) * 4, le); } }
  else { const rps = (tg[278] || [h])[0], so = tg[273]; let row = 0; for (let si = 0; si < so.length; si++) for (let r = 0; r < rps && row < h; r++, row++) for (let x = 0; x < w; x++) data[row * w + x] = dv.getFloat32(so[si] + (r * w + x) * 4, le); }
  let x0, y0, dx, dy; const M = tg[34264], S = tg[33550], P = tg[33922];
  if (M && M.length >= 8) { dx = M[0]; x0 = M[3]; dy = M[5]; y0 = M[7]; } else if (S && P) { dx = S[0]; dy = -S[1]; x0 = P[3]; y0 = P[4]; } else throw new Error('georef');
  return { w, h, data, x0, y0, dx, dy };
}
/* bathy-wcs2 1.14.208: η EMODnet σταμάτησε το WCS 1.0.0· WCS 2.0.1 στη φυσική ανάλυση 1/960° (= CELL) */
const wcsUrl = (b, _interp = 'bilinear') => WCS + '?service=WCS&version=2.0.1&request=GetCoverage&coverageId=emodnet__mean&subset=Lat(' + b.s + ',' + b.n + ')&subset=Long(' + b.w + ',' + b.e + ')&format=image/tiff';
const tmo = (ms) => { try { return AbortSignal.timeout(ms); } catch (e) { return undefined; } };
/* το WCS μπορεί να δίνει υψόμετρο (θάλασσα < 0) ή βάθος (θάλασσα > 0): ένα σημείο βαθιάς θάλασσας νότια της Κύπρου το ξεκαθαρίζει (όπως η εφαρμογή) */
async function dSign(F) {
  if (mem.dsign) return mem.dsign;
  const r = await F(wcsUrl({ w: 33.19, s: 34.19, e: 33.21, n: 34.21 }, 'nearest'), { signal: tmo(12000) }); if (!r.ok) throw new Error('wcs ' + r.status);
  const g = parseTiff(await r.arrayBuffer()); let sum = 0; for (const v of g.data) sum += v; mem.dsign = sum < 0 ? -1 : 1; return mem.dsign;
}
function distM(a1, o1, a2, o2) { const R = 6371000, dl = (a2 - a1) * Math.PI / 180, dn = (o2 - o1) * Math.PI / 180, x = Math.sin(dl / 2) ** 2 + Math.cos(a1 * Math.PI / 180) * Math.cos(a2 * Math.PI / 180) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); }
/* ίδιος τύπος με το corrAt της εφαρμογής (v4/troll.js): σταθμισμένος μέσος των διορθώσεων ως 2 km, που σβήνει μακριά από τις μετρήσεις */
export function corrAt(cs, lat, lon) { let sw = 0, sv = 0; for (const c of cs) { const d = distM(lat, lon, c[0], c[1]); if (d > 2000) continue; const w = 1 / Math.max(d, 60) ** 2; sw += w; sv += w * c[2]; }
  if (!sw) return 0; return sv / sw * Math.min(1, sw * 300 ** 2); }
/* έκταση του EMODnet DTM: 36°Δ–43°Α, 15°Β–90°Β */
export const emodCovers = (lat, lon) => lat >= 15 && lat <= 90 && lon >= -36 && lon <= 43;
export async function depthGrid(F, lat, lon, cs = [], rad = 1300) {
  const dla = rad / 111320, dlo = rad / (111320 * Math.cos(lat * Math.PI / 180));
  const b = { w: +(lon - dlo).toFixed(4), e: +(lon + dlo).toFixed(4), s: +(lat - dla).toFixed(4), n: +(lat + dla).toFixed(4) };
  const sg = await dSign(F);
  const r = await F(wcsUrl(b), { signal: tmo(12000) }); if (!r.ok) throw new Error('wcs ' + r.status);
  const g = parseTiff(await r.arrayBuffer());
  const x0 = g.x0 + g.dx / 2, y0 = g.y0 + g.dy / 2, ddy = -g.dy, d = new Array(g.w * g.h);
  for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) { let v = g.data[j * g.w + i] * sg;
    if (!(v > 0) || v > 6000) { d[j * g.w + i] = 0; continue; }
    if (cs.length) v = Math.max(1, v + corrAt(cs, y0 - j * ddy, x0 + i * g.dx));
    d[j * g.w + i] = Math.round(v); }
  const r6 = (x) => Math.round(x * 1e6) / 1e6;
  return { ok: 1, x0: r6(x0), y0: r6(y0), dx: r6(g.dx), dy: r6(ddy), w: g.w, h: g.h, d, c: cs.length ? 1 : 0 };
}

/* 1.9.75: τα 4 είδη που πιάνεις πιο συχνά στη συρτή, συμπληρωμένα με τα γενικά: rows = [{sp, tech, w, m}] */
export function trollSpecies(rows) {
  const top = (rr) => { const c = new Map(); rr.forEach(x => { const n = String(x.sp || '').trim(); if (n && x.m !== 'true') c.set(n, (c.get(n) || 0) + 1); }); return [...c.entries()].sort((p, q) => q[1] - p[1]).map(e => e[0].slice(0, 30)); };   /* 1.9.93: 30 (με 18 έκοβε «Silver-cheeked toadfish»· το ρολόι μικραίνει τα γράμματα) */
  const tr = top(rows.filter(x => x.w || /συρτ|troll/i.test(String(x.tech || '')))), al = top(rows);
  return [...tr, ...al.filter(n => !tr.includes(n))].slice(0, 4);
}
/* 1.9.77: τα σημεία όπου έπιασες ψάρι με συρτή, ως 20 km από τη βάρκα (τα 40 κοντινότερα): [lat, lon, μολύβια|null, βυθός οργ.|null] */
export function trollSpots(rows, lat, lon) {
  return rows.filter(x => x.m !== 'true' && (x.w || /συρτ|troll/i.test(String(x.tech || ''))) && Number.isFinite(+x.la) && Number.isFinite(+x.lo) && (Math.abs(+x.la) > 0.01 || Math.abs(+x.lo) > 0.01))
    .map(x => ({ la: +x.la, lo: +x.lo, w: x.w && typeof x.w === 'object' ? x.w : {}, d: distM(lat, lon, +x.la, +x.lo) })).filter(x => x.d < 20000)
    .sort((p, q) => p.d - q.d).slice(0, 40)
    .map(x => [Math.round(x.la * 1e5) / 1e5, Math.round(x.lo * 1e5) / 1e5, Number.isFinite(+x.w.n) && +x.w.n > 0 ? Math.round(+x.w.n) : null, Number.isFinite(+x.w.bd) && +x.w.bd > 0 ? Math.round(+x.w.bd) : null]);
}
/* watch-sync (1/12/2026, ΘΕΛΕΙ ΕΓΚΡΙΣΗ/DEPLOY): ειδοποίηση στις συσκευές του χρήστη (push_subs), όπως ο quick-processor.
   Η αποστολή (web push / FCM / APNs) μπαίνει στη function από το build_edge.py (globalThis.__ALKYON_PUSH)· χωρίς αυτήν δεν στέλνεται τίποτα.
   Τρέχει μετά την απάντηση στο ρολόι (EdgeRuntime.waitUntil), ώστε το ρολόι να μην περιμένει. */
export async function notifyPhone(F, uid, msg, ttl) {
  const px = globalThis.__ALKYON_PUSH; if (!px || !uid) return 0; let n = 0;
  try { const r = await sb(F, 'push_subs?user_id=eq.' + encodeURIComponent(uid) + '&select=id,sub'); const subs = r.ok ? await r.json() : [];
    for (const x of subs || []) { try { await px.sendNotification(x.sub, JSON.stringify(msg), { TTL: ttl || 3600, urgency: 'high' }); n++; }
      catch (e) { if (e && (e.statusCode === 404 || e.statusCode === 410)) await sb(F, 'push_subs?id=eq.' + encodeURIComponent(x.id), { method: 'DELETE' }).catch(() => {}); } } } catch (e) {}
  try { console.log('watch push ' + (msg && msg.id || '') + ' ' + n); } catch (x) {}
  return n;
}
function later(p) { try { if (typeof EdgeRuntime !== 'undefined' && EdgeRuntime && typeof EdgeRuntime.waitUntil === 'function') { EdgeRuntime.waitUntil(p); return Promise.resolve(); } } catch (e) {} return p; }
export async function health(F = fetch, now = Date.now()) {
  try {
    const url = env('SUPABASE_URL'), key = env('SUPABASE_SERVICE_ROLE_KEY');
    const r = await F(url + '/storage/v1/object/backups/_system/heartbeat.json', { headers: { apikey: key, Authorization: 'Bearer ' + key } });
    const hb = r.ok ? await r.json() : null, at = hb && hb.at ? Date.parse(hb.at) : 0, age = at ? Math.round((now - at) / 60000) : null;
    const sf = hb && +hb.safeFails || 0, ok = !!at && age <= 30 && sf < 3;
    return J({ ok: ok ? 1 : 0, watch: 1, hb: age, safeFails: sf }, ok ? 200 : 503);
  } catch (e) { return J({ ok: 0, watch: 1, hb: null, err: 'read' }, 503); }
}
export async function handle(req, F = fetch, now = Date.now()) {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  /* small-1203 (5/12/2026): ?health=1 για εξωτερικό έλεγχο (UptimeRobot) και το watchdog. 200 όταν ο quick-processor έγραψε heartbeat
     τα τελευταία 30′ και ο έλεγχος ασφαλείας δεν απέτυχε 3 φορές στη σειρά· αλλιώς 503. Μόνο ηλικία και μετρητής, κανένα στοιχείο χρήστη. */
  if (req.method === 'GET' && new URL(req.url).searchParams.get('health') === '1') return health(F, now);
  /* m-edge-ci (15/12): ποιος κώδικας τρέχει (αποτύπωμα του build_edge.py) — το edge-deploy.yml το συγκρίνει μετά το deploy */
  if (req.method === 'GET' && new URL(req.url).searchParams.has('build')) return new Response(JSON.stringify({ ok: true, build: globalThis.__ALKYON_EDGE_BUILD || null }), { headers: { 'Content-Type': 'application/json' } });
  const via = await regionProxy(req, F); if (via) return via;
  const u = new URL(req.url), q = u.searchParams, ip = await ipOfReq(req);
  const user = async (code) => { const v = await userOf(F, code, now, ip).catch(() => null); return v && v.limited ? null : v; };
  try {
    if (req.method === 'GET') {
      let lat = parseFloat(q.get('lat')), lon = parseFloat(q.get('lon'));
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return J({ ok: 0, err: 'pos' }, 400);
      if (q.get('grid') === '1') {   // 1.9.72: χάρτης βυθού για το ρολόι
        let cs = [];
        if (q.get('code')) { const us = await user(q.get('code'));
          if (us) try { const r = await sb(F, 'records?user_id=eq.' + us.user_id + '&kind=eq.settings&id=eq.main&select=data&limit=1'); const a = r.ok ? await r.json() : [];
            const dc = a && a[0] && a[0].data ? a[0].data['alkyon-dcorr'] : null; if (Array.isArray(dc)) cs = dc.filter(c => Array.isArray(c) && Number.isFinite(+c[0]) && Number.isFinite(+c[1]) && Number.isFinite(+c[2]) && Math.abs(+c[2]) <= 60 && distM(lat, lon, +c[0], +c[1]) < 4000).map(c => [+c[0], +c[1], +c[2]]); } catch (e) {} }
        /* 29/11/2026 (v34: 7 × 502 από 37.42,-122.08): το EMODnet καλύπτει μόνο ευρωπαϊκές θάλασσες. Έξω από την κάλυψη (ή αν δεν έρθει πλέγμα) απαντά
           404 «nodata» αντί για 502: τα ρολόγια το χειρίζονται όπως πριν (χωρίς χάρτη βυθού), χωρίς προώθηση/επανάληψη και χωρίς ψεύτικο σφάλμα server. */
        if (!emodCovers(lat, lon)) return J({ ok: 0, err: 'nodata' }, 404, 'private, max-age=3600');
        const gk = 'g' + lat.toFixed(3) + ',' + lon.toFixed(3) + ':' + JSON.stringify(cs).length + ':' + cs.length;
        const gh = mem.fc.get(gk); if (gh && now - gh.at < 6 * 3600e3) return gh.none ? J({ ok: 0, err: 'nodata' }, 404, 'private, max-age=3600') : J(gh.v, 200, 'private, max-age=3600');
        let v;
        try { v = await depthGrid(F, lat, lon, cs); }
        catch (e) { const m = String(e && e.message || e); if (!/^tiff|^wcs 4/.test(m)) throw e;
          try { console.log('watch grid none ' + lat.toFixed(1) + ',' + lon.toFixed(1) + ' ' + m.slice(0, 30)); } catch (x) {}
          mem.fc.set(gk, { at: now, none: 1 }); return J({ ok: 0, err: 'nodata' }, 404, 'private, max-age=3600'); }
        mem.fc.set(gk, { at: now, v });
        return J(v, 200, 'private, max-age=3600');
      }
      let en = q.get('lang') === 'en', lim = null, us = null;
      if (q.get('code')) { us = await user(q.get('code')); if (us && us.lang && !q.get('lang')) en = us.lang === 'en'; }   // η γλώσσα του ρολογιού (lang) έχει προτεραιότητα
      /* garmin-baro (6/12/2026): το κομμάτι της απάντησης που αφορά την έξοδο (τεχνητό στο νερό, έξοδος του κινητού, λογαριασμός),
         κοινό για την πλήρη απάντηση και το ελαφρύ ρώτημα (lite=1) που κάνει το Garmin κάθε ~60″ όσο τρέχει έξοδος */
      const syncOf = async (us, o) => {
        o = { ...o, ua: String(us.user_id || '').replace(/[^0-9a-f]/gi, '').slice(0, 4) };
        /* watch-lure: τεχνητό στο νερό / πρόταση / επόμενο, όπως τα έγραψε το κινητό του ίδιου χρήστη στις ρυθμίσεις του (μόνο όσο η έξοδος είναι ενεργή) */
        /* trip-one (1/12/2026): και η ενεργή έξοδος του κινητού (pt), ώστε το ρολόι να γράφει στην ίδια έξοδο και όχι σε δεύτερη */
        try { const r = await sb(F, 'records?user_id=eq.' + us.user_id + '&kind=eq.settings&id=eq.main&select=lw:data->alkyon-lure-watch,pt:data->alkyon-trip-live&limit=1'); const a = r.ok ? await r.json() : [];
          const lw = a && a[0] && a[0].lw; if (lw && typeof lw === 'object' && +lw.t > now - 12 * 3600e3) o = { ...o, lw: { n: String(lw.n || '').slice(0, 24), s: String(lw.s || '').slice(0, 40), x: String(lw.x || '').slice(0, 24) } };
          const pt = a && a[0] && a[0].pt; if (pt && typeof pt === 'object' && pt.on && tripId(pt.id) && +pt.s > now - 24 * 3600e3 && +pt.s < now + 600e3) o = { ...o, pt: { id: tripId(pt.id), s: Math.round(+pt.s / 1000) } };
          /* watch-sync (1/12/2026, ΘΕΛΕΙ ΕΓΚΡΙΣΗ/DEPLOY): pe = η έξοδος του κινητού που μόλις τελείωσε (on:0, τελευταίες 12 ώρες). Το ρολόι που γράφει στην ίδια έξοδο τη σταματά με δόνηση («Τέλος από το κινητό») */
          else if (pt && typeof pt === 'object' && !pt.on && tripId(pt.id) && +pt.t > now - 12 * 3600e3) o = { ...o, pe: { id: tripId(pt.id) } }; } catch (e) {}
        return o; };
      if (q.get('lite') === '1') return us ? J(await syncOf(us, { ok: 1, lite: 1, tv: 1 }), 200, 'no-store') : J({ ok: 0, err: 'code' }, 403);   /* garmin-baro: χωρίς πρόγνωση */
      /* watch-pos-f 1.14.235 (F, Dinos 9/12 17:43): θέση της πρόγνωσης του ρολογιού. Το ρολόι στέλνει pk ('g' GPS · 's' Spot ρύθμισης · 'o' παλιό fix) και pa (ηλικία, δευτ.).
         Σειρά: φρέσκο GPS ρολογιού (≤ 30′) → τελευταία θέση του ΚΙΝΗΤΟΥ του ίδιου λογαριασμού (≤ 2 ώρες, ιδιωτική εγγραφή ppos) → Spot → παλιό fix με σήμανση.
         Παλιές εκδόσεις ρολογιού (χωρίς pk/pa): το κινητό αν είναι φρέσκο, αλλιώς ό,τι έστειλε το ρολόι. pl:{src,age} → γραμμή «📍 από κινητό · πριν 40′» στο ρολόι. */
      let pl = null; const pk = q.get('pk') || '', pa = parseFloat(q.get('pa'));
      if (us && !(pk === 'g' && Number.isFinite(pa) && pa <= 1800)) { const pp = await phonePos(F, us, now); if (pp) { lat = pp.lat; lon = pp.lon; pl = { src: 'p', age: Math.round((now - pp.t) / 60000) }; } }
      if (!pl && pk === 's') pl = { src: 's' };
      else if (!pl && pk === 'o') pl = { src: 'o', age: Number.isFinite(pa) ? Math.round(pa / 60) : null };
      const withPl = (o) => (pl ? { ...o, pl } : o);
      const PF = await loadPF(F, now);
      /* 1.14.87 (P1.3a): το ρολόι βαθμολογεί με τις ρυθμίσεις του χρήστη (προφίλ ψαρέματος, είδος-στόχος, όρια), όπως η εφαρμογή του. Ο κανόνας είναι ο PF.userPrefs.
         Χωρίς κωδικό ή αν κάτι αποτύχει: όπως πριν (σκάφος, χωρίς είδος, προεπιλεγμένα όρια). */
      let up = { prof: null, sp: null, limits: null };
      const po = {};
      if (us) up = await prefsOf(F, us, PF, po);
      lim = up.limits;
      const key = lat.toFixed(2) + ',' + lon.toFixed(2) + (en ? 'e' : 'g') + JSON.stringify(lim || '') + '|' + (up.prof || '') + '|' + (up.sp ? String(up.sp.l || up.sp.n || '') : '');
      const bg = q.get('bg') === '1';   // από το παρασκήνιο του ρολογιού: μόνο οι καμπές πίεσης (λίγη μνήμη)
      /* m-watch-bestthr: ath μόνο στην απάντηση παρασκηνίου, μόνο με έγκυρο κωδικό, πάντα σε ΝΕΟ αντικείμενο (ποτέ μέσα στην κρυφή μνήμη ή στο κλειδί της) */
      const ath = bg && us ? athOf(po) : undefined;
      const aq = bg && us ? aqOf(po) : undefined;   // m-watch-quiet: ανά χρήστη, εκτός κρυφής μνήμης, μόνο στο παρασκήνιο
      const withAth = (o) => (ath === undefined && aq === undefined ? o : { ...o, ...(ath === undefined ? {} : { ath }), ...(aq === undefined ? {} : { aq }) });
      const small = (v) => bg ? { ok: 1, tn: v.tn || [], p: v.now ? v.now.p : null, s: v.days && v.days[0] ? v.days[0].s : null, w: v.days && v.days[0] ? v.days[0].w : '', bw: v.bw || null } : v;
      /* 1.2.0: ώρα επιστροφής από το πλάνο εξόδου του κινητού (αν υπάρχει ενεργό), για το δαχτυλίδι της εξόδου στο ρολόι */
      const withDue = async (v) => { if (bg || !us) return v; let o = { ...v, tv: 1 };   /* trip-one: tv = ο server ξέρει το kind 'tstart' (το Garmin 1.12.27 το στέλνει μόνο τότε) */
        try { const r = await sb(F, 'safety_trips?user_id=eq.' + us.user_id + '&status=eq.active&select=due_at&order=due_at.desc&limit=1'); const a = r.ok ? await r.json() : [];
          const ms = a && a[0] ? Date.parse(a[0].due_at) : NaN; if (Number.isFinite(ms) && ms > now - 12 * 3600e3) o = { ...o, due: Math.round(ms / 1000) }; } catch (e) {}
        /* 1.2.2: τα 12 κοντινότερα αποθηκευμένα σημεία του χρήστη, για τη σελίδα «Σημείο» του ρολογιού: [όνομα, lat, lon] */
        try { const r = await sb(F, 'records?user_id=eq.' + us.user_id + '&kind=eq.spots&deleted=eq.false&select=data&limit=500'); const a = r.ok ? await r.json() : [];
          const d2 = (x) => (x.lat - lat) ** 2 + ((x.lon - lon) * Math.cos(lat * Math.PI / 180)) ** 2;
          const sp = (a || []).map(x => x && x.data).filter(x => x && Number.isFinite(+x.lat) && Number.isFinite(+x.lon) && !x.deleted).map(x => ({ n: String(x.name || '').slice(0, 20), lat: +x.lat, lon: +x.lon }))
            .sort((p, q) => d2(p) - d2(q)).slice(0, 12).map(x => [x.n, Math.round(x.lat * 1e5) / 1e5, Math.round(x.lon * 1e5) / 1e5]);
          if (sp.length && !en) { const M = await elNames(F, now); sp.forEach(x => { x[0] = elName(M, x[0]).slice(0, 20); }); }   /* 1.10.10: «Map point» → «Σημείο χάρτη» */
          if (sp.length) o = { ...o, sp }; } catch (e) {}
        /* 1.9.75: τα 4 είδη που πιάνεις πιο συχνά στη συρτή (αλλιώς γενικά), για την επιλογή είδους στο ρολόι */
        try { const r = await sb(F, 'records?user_id=eq.' + us.user_id + '&kind=eq.bites&deleted=eq.false&select=sp:data->>species,tech:data->>tech,w:data->wtr,m:data->>miss,la:data->>lat,lo:data->>lon&order=updated_at.desc&limit=1500'); const a = r.ok ? await r.json() : [];
          const tsp = trollSpecies(a || []); if (tsp.length) o = { ...o, tsp }; if (tsp.length && !en) { const M = await elNames(F, now); const tspl = tsp.map(n => elName(M, n)); if (tspl.some((x, i) => x !== tsp[i])) o = { ...o, tspl }; }   /* 1.10.10: όνομα στη γλώσσα του ρολογιού, η τιμή μένει ίδια */
          const tc = trollSpots(a || [], lat, lon); if (tc.length) o = { ...o, tc }; } catch (e) {}
        o = await syncOf(us, o);
        return o; };
      const hit = mem.fc.get(key); if (hit && now - hit.at < 30 * 60e3) return J(withAth(withPl(small(await withDue(hit.v)))), 200, 'private, max-age=300');
      const reg = env('SB_REGION') || '';
      const omLog = (n, ms, e) => { try { console.log('watch om: try ' + n + ' ' + ms + 'ms ' + (reg || '?') + ' ' + String(e && e.message || e).slice(0, 80)); } catch (x) {} };
      let fc;
      try { fc = await PF.getForecast(lat, lon, omFetch(F, omLog), { days: 6, prof: up.prof, sp: up.sp, limits: up.limits }); }
      catch (e) {
        const old = mem.fc.get('s:' + key);
        try { console.log('watch fc fail ' + (reg || '?') + ' ' + lat.toFixed(1) + ',' + lon.toFixed(1) + ' stale=' + (old && now - old.at < STALE_MS ? 1 : 0)); } catch (x) {}
        if (old && now - old.at < STALE_MS) return J(withAth(withPl(small(await withDue({ ...old.v, st: 1 })))), 200, 'private, max-age=120');
        throw e;
      }
      const v = compact(PF, fc, en, lat, lon); if (mem.fc.size > 300) mem.fc.clear(); mem.fc.set(key, { at: now, v }); mem.fc.set('s:' + key, { at: now, v });
      return J(withAth(withPl(small(await withDue(v)))), 200, 'private, max-age=300');
    }
    if (req.method === 'POST') {
      let b = {}; try { b = await req.json(); } catch (e) {}
      const us0 = await userOf(F, b.code, now, ip); if (us0 && us0.limited) return J({ ok: 0, err: 'rate' }, 429);
      const us = us0; if (!us) return J({ ok: 0, err: 'code' }, 403);
      /* 1.14.88: το προφίλ ψαρέματος του χρήστη για ό,τι γράφει το ρολόι (υπολογίζεται μία φορά, μόνο όταν χρειαστεί) */
      /* watch-pos-f C: ΠΟΤΕ «boat» από μαντεψιά (πριν: || 'boat'). Χωρίς ρύθμιση → null και το κινητό βάζει της εξόδου / της εφαρμογής. pf:1 = από τις ρυθμίσεις του χρήστη */
      let wp; const wprof = async () => { if (wp === undefined) { let PFw = null; try { PFw = await loadPF(F, now); } catch (e) {} wp = (await prefsOf(F, us, PFw)).prof || null; } return wp; };
      const t0 = Number.isFinite(+b.t) ? +b.t : Number.isFinite(+b.ts) ? +b.ts * 1000 : NaN;   // το ρολόι στέλνει ts σε δευτερόλεπτα
      const t = t0 > 1.5e12 && t0 < now + 600e3 ? t0 : now;
      /* trip-one (1/12/2026, ΘΕΛΕΙ ΕΓΚΡΙΣΗ/DEPLOY): η έξοδος ξεκίνησε στο ρολόι → ιδιωτική εγγραφή που διαβάζει μόνο το κινητό του χρήστη και ξεκινά την ίδια έξοδο */
      const wlive = async (d) => { try { await sb(F, 'records', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify([{ user_id: us.user_id, kind: 'wlive', id: 'main', data: { ...d, t: now }, deleted: false, updated_at: new Date(now).toISOString() }]) }); } catch (e) {} };
      /* watch-sync (1/12/2026, ΘΕΛΕΙ ΕΓΚΡΙΣΗ/DEPLOY): η ενεργή έξοδος του κινητού (alkyon-trip-live), για να ξέρουμε αν αξίζει ειδοποίηση στο κινητό */
      const phoneLive = async () => { try { const r = await sb(F, 'records?user_id=eq.' + us.user_id + '&kind=eq.settings&id=eq.main&select=pt:data->alkyon-trip-live&limit=1'); const a = r.ok ? await r.json() : []; const pt = a && a[0] && a[0].pt; return pt && typeof pt === 'object' ? pt : null; } catch (e) { return null; } };
      if (b.kind === 'tstart') {
        const tid = tripId(b.tid); const s0 = Number.isFinite(+b.ts) ? +b.ts * 1000 : now;
        if (!tid || !(s0 > 1.5e12) || s0 > now + 600e3) return J({ ok: 1, skip: 1 });   // ποτέ 4xx: το ρολόι κρατά στην ουρά ό,τι δεν πάρει 200
        if (now - s0 < 12 * 3600e3) {
          await wlive({ tid, s: s0, on: 1 });
          /* watch-sync: ειδοποίηση στο κινητό, ώστε να ξεκινήσει την ίδια έξοδο και με κλειστή εφαρμογή (με το πάτημα). Όχι αν το κινητό έχει ήδη δική του έξοδο */
          const pl = await phoneLive(); const en = us.lang === 'en';
          if (!(pl && pl.on)) await later(notifyPhone(F, us.user_id, { title: en ? '⌚ Trip started on the watch' : '⌚ Η έξοδος ξεκίνησε από το ρολόι', body: en ? 'Tap to continue the same trip on the phone.' : 'Πάτα για να συνεχίσει η ίδια έξοδος και στο κινητό.', kind: 'info', id: 'wts:' + tid, tag: 'alk-wtrip', url: '#map', at: new Date(now).toISOString() }, 3 * 3600));
        }
        return J({ ok: 1, id: tid });
      }
      /* 1.1.0: έξοδος από το ρολόι (δραστηριότητα «Ψάρεμα»): αρχή/τέλος, διαδρομή, πόσα ψάρια → μία έξοδος στο Ημερολόγιο */
      if (b.kind === 'trip') {
        const tz = Number.isFinite(+b.tz) ? +b.tz : null;
        const s0 = Number.isFinite(+b.ts) ? +b.ts * 1000 : NaN, e0 = Number.isFinite(+b.te) ? +b.te * 1000 : now;
        if (!(s0 > 1.5e12) || e0 < s0 || e0 - s0 > 36 * 3600e3) return J({ ok: 0, err: 'time' }, 400);
        const pts = (Array.isArray(b.pts) ? b.pts : []).filter(p => Array.isArray(p) && Number.isFinite(+p[0]) && Number.isFinite(+p[1]) && Math.abs(+p[0]) <= 90 && Math.abs(+p[1]) <= 180 && (Math.abs(+p[0]) > 0.01 || Math.abs(+p[1]) > 0.01))
          .slice(0, 1000).map(p => [Math.round(+p[0] * 1e5) / 1e5, Math.round(+p[1] * 1e5) / 1e5, Number.isFinite(+p[2]) ? +p[2] * 1000 : null]);
        let km = 0; for (let i = 1; i < pts.length; i++) { const [a, c] = [pts[i - 1], pts[i]], R = 6371, dl = (c[0] - a[0]) * Math.PI / 180, dn = (c[1] - a[1]) * Math.PI / 180, x = Math.sin(dl / 2) ** 2 + Math.cos(a[0] * Math.PI / 180) * Math.cos(c[0] * Math.PI / 180) * Math.sin(dn / 2) ** 2; km += 2 * R * Math.asin(Math.sqrt(x)); }
        const lp = localParts(s0, tz != null ? tz : tzOf(s0)), en = us.lang === 'en', tid = tripId(b.tid) || rid(), mid = pts.length ? pts[Math.floor(pts.length / 2)] : null;
        const n = Math.max(0, Math.min(999, Math.floor(+b.n) || 0));
        const tprof = await wprof(); const data = { id: tid, sid: tid, prof: tprof, ...(tprof ? { pf: 1 } : {}), date: lp.date, spot: '', tech: '', species: '', count: n, kg: 0, startMs: s0, endMs: e0, km: Math.round(km * 10) / 10, track: pts, lat: mid ? mid[0] : null, lon: mid ? mid[1] : null,
          notes: recNote(en, b.dev), src: 'watch', _u: now };
        const r = await sb(F, 'records', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify([{ user_id: us.user_id, kind: 'trips', id: tid, data, deleted: false, updated_at: new Date(now).toISOString() }]) });
        if (!r.ok && r.status !== 409) return J({ ok: 0, err: 'db ' + r.status, detail: (await r.text()).slice(0, 200) }, 502);
        await wlive({ tid, s: s0, e: e0, on: 0 });   /* trip-one: τέλος στο ρολόι → το κινητό κλείνει την ίδια έξοδο */
        /* watch-sync (1/12/2026, ΘΕΛΕΙ ΕΓΚΡΙΣΗ/DEPLOY, απόφαση Dinos): τέλος στο ρολόι = τέλος και στο κινητό, και για έξοδο που ξεκίνησε στο κινητό.
           Η ασφάλεια της ίδιας εξόδου κλείνει αμέσως εδώ (ώστε να μην ειδοποιηθεί η επαφή αν το κινητό μείνει κλειστό), και το κινητό παίρνει ειδοποίηση.
           Αν πατήσεις «Αναίρεση» στο κινητό, η ασφάλεια ξανανοίγει από το κινητό (safety_trips status 'active'). */
        if (r.status !== 409 && now - e0 < 12 * 3600e3) {   // 409 = ξαναστάλθηκε: έγινε ήδη
          const pl = await phoneLive();
          /* μόνο κινητό με watch-sync (ws): ένα παλιό κινητό δεν κλείνει την έξοδο, άρα ούτε η ασφάλεια κλείνει εδώ */
          if (pl && pl.on && pl.ws && tripId(pl.id) === tid) {
            try { await sb(F, 'safety_trips?user_id=eq.' + us.user_id + '&id=eq.' + encodeURIComponent(tid) + '&status=eq.active', { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ status: 'done' }) }); } catch (e) {}
            await later(notifyPhone(F, us.user_id, { title: en ? '⌚ Trip ended on the watch' : '⌚ Η έξοδος τελείωσε από το ρολόι', body: en ? 'It ended on the phone too. Open Alkyon to undo.' : 'Τελείωσε και στο κινητό. Άνοιξε το Alkyon για «Αναίρεση».', kind: 'info', id: 'wte:' + tid, tag: 'alk-wtrip', url: '#map', at: new Date(now).toISOString() }, 6 * 3600));
          }
        }
        return J({ ok: 1, id: tid });   // 409 = υπάρχει ήδη (το ρολόι το ξανάστειλε)
      }
      /* 1.10.4: δίχτυ / παραγάδι / κλουβί από το ρολόι. st 'out' = ρίχτηκε (φαίνεται «Στη θάλασσα» στην εφαρμογή), 'done' = ανέβηκε με n ψάρια.
         Γράφει το εργαλείο (kind 'gear', το παίρνει η εφαρμογή στα Εργαλεία) και, στο ανέβασμα, μία έξοδο και τα ψάρια (όπως η «Παλιά ρίψη» της εφαρμογής). */
      if (b.kind === 'gear') {
        const gid = tripId(b.gid); if (!gid) return J({ ok: 0, err: 'gid' }, 400);
        const en = us.lang === 'en', type = ['net', 'll', 'trap'].includes(b.gt) ? b.gt : 'net';
        const TN = { net: en ? 'Net' : 'Δίχτυ', ll: en ? 'Longline' : 'Παραγάδι', trap: en ? 'Pot' : 'Κλουβί' };
        const pt = (v) => Array.isArray(v) && Number.isFinite(+v[0]) && Number.isFinite(+v[1]) && Math.abs(+v[0]) <= 90 && Math.abs(+v[1]) <= 180 && (Math.abs(+v[0]) > 0.01 || Math.abs(+v[1]) > 0.01) ? [Math.round(+v[0] * 1e5) / 1e5, Math.round(+v[1] * 1e5) / 1e5] : null;
        const ms = (v) => Number.isFinite(+v) && +v > 1.5e9 && +v * 1000 < now + 600e3 ? +v * 1000 : null;
        const sa = pt(b.sa), sB = pt(b.sb) || sa, s0 = ms(b.s0), s1 = ms(b.s1) || s0, ha = pt(b.ha), hb = pt(b.hb) || ha, h0 = ms(b.h0), h1 = ms(b.h1) || h0;
        const done = b.gst === 'done' && h0 != null, name = String(b.gnm || '').trim().slice(0, 30) || TN[type];
        if (done && s0 != null && h1 < s0) return J({ ok: 0, err: 'time' }, 400);
        const it = { id: gid, type, name, state: done ? 'done' : 'out', src: 'watch',
          set: { a: sa, ta: s0, tb: s1, b: sB, pts: [sa, sB].filter(Boolean), ...(s0 == null ? { unknown: true } : {}) },
          haul: done ? { a: ha, ta: h0, tb: h1, b: hb, pts: [ha, hb].filter(Boolean) } : null, ...(done ? { done: h1 } : {}), _u: now };
        const rows = [{ user_id: us.user_id, kind: 'gear', id: gid, data: it, deleted: false, updated_at: new Date(now).toISOString() }];
        if (done) {
          const gprof = await wprof();
          const n = Math.max(0, Math.min(999, Math.floor(+b.n) || 0)), sid = 'g' + gid, tz = Number.isFinite(+b.tz) ? +b.tz : tzOf(h1), hp = localParts(h1, tz), sp0 = localParts(s0 != null ? s0 : h0, tz), pos = hb || ha || sB || sa;
          if (n > 0) rows.push({ user_id: us.user_id, kind: 'bites', id: 'b' + gid, data: { id: 'b' + gid, date: hp.date, time: hp.time, species: '', latin: '', bait: '', tech: TN[type], depth: null, kg: null, len: null, cnt: n, notes: '', place: '',
            lat: pos ? pos[0] : null, lon: pos ? pos[1] : null, photo: false, src: 'watch', prof: gprof, gear: gid, gearName: name, trip: sid, _u: now }, deleted: false, updated_at: new Date(now).toISOString() });
          rows.push({ user_id: us.user_id, kind: 'trips', id: sid, data: { id: sid, sid, date: sp0.date, spot: name, prof: gprof, tech: TN[type], species: '', count: n, kg: 0, startMs: s0 != null ? s0 : h0, endMs: h1,
            lat: pos ? pos[0] : null, lon: pos ? pos[1] : null, notes: recNote(en, b.dev), src: 'watch', manual: true, gear: [it], _u: now }, deleted: false, updated_at: new Date(now).toISOString() });
        }
        const r = await sb(F, 'records', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(rows) });
        if (!r.ok) return J({ ok: 0, err: 'db ' + r.status, detail: (await r.text()).slice(0, 200) }, 502);
        return J({ ok: 1, id: gid });
      }
      /* 1.9.75: αναίρεση ή αλλαγή ψαριού από το ρολόι (οθόνη 6″ μετά το START στη συρτή): cid = ο κωδικός που έδωσε το ρολόι στο ψάρι */
      /* watch-lure (ΘΕΛΕΙ ΕΓΚΡΙΣΗ/DEPLOY): «Άλλαξα» → ιδιωτική εγγραφή που διαβάζει μόνο το κινητό του χρήστη (δεν τη βλέπουν φίλοι· ο κανόνας φίλων δίνει μόνο bites/spots) */
      if (b.kind === 'lure') {
        const id = 'wa' + Math.round(t) + Math.floor(Math.random() * 1000);
        const r = await sb(F, 'records', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify([{ user_id: us.user_id, kind: 'wact', id, data: { id, t, act: 'next', src: 'watch' }, deleted: false, updated_at: new Date(now).toISOString() }]) });
        if (!r.ok && r.status !== 409) return J({ ok: 0, err: 'db ' + r.status }, 502);
        return J({ ok: 1, id });
      }
      /* garmin-baro (6/12/2026) → watch-baro-j (Dinos 9/12 17:43, brief claude/alkyon-watch-pos-baro-brief-2026-12-09.md, J): ιστορικό βαρομέτρου ρολογιού.
         ΚΑΜΙΑ διόρθωση υψομέτρου (το alt αγνοείται: η τιμή του Garmin ήταν ήδη στη στάθμη της θάλασσας → +23 hPa στα 190 m).
         Ένα σημείο που γράφτηκε ΔΕΝ ξαναγράφεται (πριν, κάθε 30′ οι 4 ώρες ξαναϋπολογίζονταν με το τωρινό υψόμετρο). src ανά ρολόι, v:2.
         Το επίπεδο το βάζει το κινητό από σταθμό/μοντέλο· από το ρολόι μετρούν μόνο οι αλλαγές. Η παλιά σειρά (χωρίς v:2) κρατιέται ως inv, δεν σβήνεται.
         Ιδιωτική εγγραφή kind 'wbaro' (οι φίλοι βλέπουν μόνο bites/spots). Ποτέ 4xx: το παρασκήνιο δεν ξαναστέλνει. */
      if (b.kind === 'baro') {
        /* watch-baro-a 1.14.240 (Dinos 10/12 07:27 «Πάμε με την Α»): αποθηκεύεται ΜΟΝΟ πίεση από έξοδο (raw:1). Ό,τι έρχεται από το παρασκήνιο
           χωρίς έξοδο (παλιά ρολόγια) αγνοείται χωρίς 4xx (το παρασκήνιο δεν ξαναστέλνει). */
        if (+b.raw !== 1) return J({ ok: 1, n: 0, skip: 'notrip' });
        const dev = b.dev === 'applewatch' || b.dev === 'wearos' ? b.dev : 'garmin';
        const add = (Array.isArray(b.pts) ? b.pts : []).slice(0, 40).filter(p => Array.isArray(p) && Number.isFinite(+p[0]) && Number.isFinite(+p[1]))
          .map(p => [Math.round(+p[0] * 1000 / 900e3) * 900e3, Math.round(+p[1] * 10) / 10]).filter(p => p[0] > now - 48 * 3600e3 && p[0] < now + 600e3 && p[1] > 870 && p[1] < 1090);
        if (!add.length) return J({ ok: 1, n: 0 });
        let od = null;
        try { const r = await sb(F, 'records?user_id=eq.' + us.user_id + '&kind=eq.wbaro&id=eq.main&select=data&limit=1'); const a = r.ok ? await r.json() : []; od = a && a[0] && a[0].data ? a[0].data : null; } catch (e) {}
        const v2 = !!(od && od.v === 2), old = od && Array.isArray(od.pts) ? od.pts : [];
        const M = new Map(); if (v2) old.forEach(p => { if (Array.isArray(p) && +p[0] > now - 48 * 3600e3) M.set(+p[0], +p[1]); });
        add.forEach(p => { if (!M.has(p[0])) M.set(p[0], p[1]); });
        const pts = [...M.entries()].sort((x, y) => x[0] - y[0]).slice(-200);
        const inv = v2 ? (od.inv || null) : (old.length ? { pts: old.slice(-200), why: 'alt-x2', until: now, alt: od && od.alt != null ? od.alt : null } : null);
        const la = Number.isFinite(+b.lat) && Math.abs(+b.lat) <= 90 && Math.abs(+b.lat) > 0.01 ? Math.round(+b.lat * 100) / 100 : null, lo = la != null && Number.isFinite(+b.lon) && Math.abs(+b.lon) <= 180 ? Math.round(+b.lon * 100) / 100 : null;
        const data = { pts, t: now, lat: la, lon: lo, src: dev, v: 2 }; if (inv) data.inv = inv;
        const r = await sb(F, 'records', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify([{ user_id: us.user_id, kind: 'wbaro', id: 'main', data, deleted: false, updated_at: new Date(now).toISOString() }]) });
        if (!r.ok) { try { console.log('watch baro db ' + r.status); } catch (x) {} return J({ ok: 1, n: 0, skip: 1 }); }
        return J({ ok: 1, n: pts.length });
      }
      if (b.kind === 'undo' || b.kind === 'upd') {
        const cid = tripId(b.cid); if (!cid) return J({ ok: 0, err: 'cid' }, 400);
        const q = 'records?user_id=eq.' + us.user_id + '&kind=eq.bites&id=eq.' + cid;
        if (b.kind === 'undo') {
          /* 1.14.83: νέο _u στη διαγραφή, ώστε να κερδίζει καθαρά την προηγούμενη έκδοση σε κάθε κινητό */
          const g0 = await sb(F, q + '&select=data&limit=1'); const d0 = g0.ok ? await g0.json() : [];
          const r = await sb(F, q, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ deleted: true, data: { ...((d0 && d0[0] && d0[0].data) || {}), _u: now }, updated_at: new Date(now).toISOString() }) });
          if (!r.ok) return J({ ok: 0, err: 'db ' + r.status }, 502);
          return J({ ok: 1, id: cid });
        }
        const r0 = await sb(F, q + '&select=data&limit=1'); const a0 = r0.ok ? await r0.json() : [];
        if (!a0 || !a0[0] || !a0[0].data) return J({ ok: 1, id: cid, skip: 1 });   // δεν υπάρχει (π.χ. σβήστηκε): τίποτα
        const d = { ...a0[0].data, _u: now };
        if (b.miss) { d.miss = true; d.species = ''; d.latin = ''; delete d.cnt; }
        if (typeof b.sp === 'string' && b.sp.trim()) { d.species = b.sp.trim().slice(0, 40); delete d.miss; }
        const r = await sb(F, q, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ data: d, updated_at: new Date(now).toISOString() }) });
        if (!r.ok) return J({ ok: 0, err: 'db ' + r.status }, 502);
        return J({ ok: 1, id: cid });
      }
      const kind = b.kind === 'miss' ? 'miss' : b.kind === 'pest' ? 'pest' : 'fish';
      const lp = localParts(t, Number.isFinite(+b.tz) ? +b.tz : tzOf(t)), en = us.lang === 'en';
      /* watch-pos-f: pna:1 = το ρολόι δεν είχε φρέσκο GPS → χωρίς θέση (ποτέ προεπιλεγμένη)· το κινητό τη συμπληρώνει από διαδρομή/GPS ή γράφει «Άγνωστη θέση» */
      const noPos = +b.pna === 1, lat0 = !noPos && Number.isFinite(+b.lat) && Math.abs(+b.lat) > 0.01 && Math.abs(+b.lat) <= 90 ? Math.round(+b.lat * 1e5) / 1e5 : null, lon0 = lat0 != null && Number.isFinite(+b.lon) && Math.abs(+b.lon) > 0.01 && Math.abs(+b.lon) <= 180 ? Math.round(+b.lon * 1e5) / 1e5 : null;
      const lat = lon0 == null ? null : lat0, lon = lon0;
      const prof = await wprof();
      const id = tripId(b.cid) || rid();   // 1.9.75: ο κωδικός του ρολογιού, για αναίρεση/αλλαγή αργότερα
      const data = { id, date: lp.date, time: lp.time, species: kind === 'pest' ? (en ? 'Silver-cheeked toadfish' : 'Λαγοκέφαλος') : '', latin: kind === 'pest' ? 'Lagocephalus sceleratus' : '', bait: '', tech: '', depth: null, kg: null, len: null,
        notes: '', place: '', lat, lon, photo: false, src: 'watch', prof, ...(prof ? { pf: 1 } : {}), ...(lat == null ? { pna: 1 } : {}), _u: now, ...(kind === 'miss' ? { miss: true } : {}), ...(kind === 'pest' ? { pest: true } : {}), ...(Math.floor(+b.n) > 1 && Math.floor(+b.n) < 100 ? { cnt: Math.floor(+b.n) } : {}), ...(tripId(b.trip) ? { trip: tripId(b.trip) } : {}), ...(kind === 'fish' && b.tr && typeof b.tr === 'object' ? { wtr: { m: b.tr.m === 'b' ? 'bottom' : 'surface', kn: Number.isFinite(+b.tr.kn) ? Math.round(+b.tr.kn * 10) / 10 : null, hd: Number.isFinite(+b.tr.hd) ? Math.round(+b.tr.hd) : null, n: Number.isFinite(+b.tr.n) && +b.tr.n > 0 && +b.tr.n < 100 ? Math.round(+b.tr.n) : null, ln: Number.isFinite(+b.tr.ln) && +b.tr.ln > 0 && +b.tr.ln < 400 ? Math.round(+b.tr.ln) : null, bd: Number.isFinite(+b.tr.bd) && +b.tr.bd > 0 && +b.tr.bd < 500 ? Math.round(+b.tr.bd * 10) / 10 : null, cl: Number.isFinite(+b.tr.cl) && Math.abs(+b.tr.cl) < 100 ? Math.round(+b.tr.cl * 10) / 10 : null } } : {}) }; /* 1.6.4: συρτή από το ρολόι */
      const r = await sb(F, 'records', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify([{ user_id: us.user_id, kind: 'bites', id, data, deleted: false, updated_at: new Date(now).toISOString() }]) });
      if (!r.ok && r.status !== 409) return J({ ok: 0, err: 'db ' + r.status, detail: (await r.text()).slice(0, 200) }, 502);   // 409 = το ρολόι το ξανάστειλε
      return J({ ok: 1, id, time: lp.time });
    }
    return J({ ok: 0, err: 'method' }, 405);
  } catch (e) { return J({ ok: 0, err: String(e && e.message || e) }, 502); }
}
if (typeof Deno !== 'undefined' && Deno.serve) Deno.serve(req => handle(req));
