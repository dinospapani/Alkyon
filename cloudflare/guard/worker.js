// Alkyon · Worker «alkyon-guard» (r-overdue Β, 15/12/2026): κάθε 5′ ελέγχει ότι ο έλεγχος ασφαλείας του server τρέχει.
// Αν όχι: email στον διαχειριστή (Resend) ΚΑΙ Telegram στους διαχειριστές· το πολύ ένα ανά 6 ώρες ανά πρόβλημα, και «ξανά εντάξει».
// Secrets (Cloudflare): SUPABASE_SERVICE_KEY, TELEGRAM_BOT_TOKEN, RESEND_API_KEY (προαιρετικό: χωρίς αυτό μόνο Telegram).
// Κατάσταση: backups/_system/guard.json στο Supabase Storage (ίδιος χώρος με το heartbeat). Δεν διαβάζει/στέλνει προσωπικά δεδομένα.
import { decide, READ_FAILS, REPEAT_MS } from './guard-core.mjs';
/* μνήμη του Worker (best effort, χάνεται όταν ξαναξεκινά): μόνο για όταν δεν διαβάζεται ούτε το guard.json */
const MEM = {};
export const _mem = MEM; // για tests

const URL_DEF = 'https://sgfohmqwdwtkhtrebnix.supabase.co';
const sleep = ms => new Promise(r => setTimeout(r, ms));
/* guard-retry (16/12/2026): 429/5xx/σφάλμα δικτύου → ξαναδοκιμάζει έως 2 φορές με 20″ αναμονή (Storage είχε στιγμιαίο 429). */
export async function retry(fn, { tries = 3, wait = 20000, sl = sleep } = {}) {
  let last = { ok: false };
  for (let i = 0; i < tries; i++) {
    if (i) await sl(wait);
    try { const r = await fn(); if (r && (r.status === 429 || r.status >= 500)) { last = r; continue; } return r; }
    catch (e) { last = { ok: false, status: 0, err: e }; }
  }
  return last;
}
/* m-sysmap (27/12/2026, ΘΕΛΕΙ DEPLOY): ιστορικό βλαβών για τον «Χάρτη συστήματος» του διαχειριστή. Μία γραμμή {k,down,at} όταν αλλάζει κάτι,
   μέσα στο ίδιο guard.json (καμία νέα εγγραφή, κανένα δεδομένο χρήστη). Συγκρίνει με την τελευταία γραμμή του ίδιου κλειδιού, όχι με την κατάσταση
   των συναγερμών, ώστε να γράφεται και η βλάβη που το μήνυμά της δεν έφυγε. Δεν επηρεάζει ποτέ τους συναγερμούς: σε σφάλμα μένει το παλιό. */
export const LOG_KEYS = ['server', 'read', 'safe', 'watch', 'vf', 'vf-fc', 'vf-obs', 'vf-grid'], LOG_MAX = 80;
export function history(old, st, now, read = true) {
  const log = (Array.isArray(old) ? old : []).filter(x => x && LOG_KEYS.includes(x.k) && Number.isFinite(x.at)).map(x => ({ k: x.k, down: !!x.down, at: x.at }));
  for (const k of LOG_KEYS) { const down = !!(st && st[k] && st[k].down), last = log.filter(x => x.k === k).pop(); if (down === !!(last && last.down)) continue;
    /* «ξανά καλά» μόνο αν ελέγχθηκε σε ΑΥΤΟΝ τον κύκλο (η κατάσταση μπορεί να γύρισε πίσω από μήνυμα που δεν έφυγε) */
    if (!down && ((k === 'server' && !read) || (k === 'safe' && (!read || (st.server && st.server.down))) || (/^(watch|vf)/.test(k) && !(st && st[k] && st[k].fails === 0)))) continue;
    log.push({ k, down, at: now }); }
  if (log.length <= LOG_MAX) return log;
  const keep = new Set(log.slice(-LOG_MAX)); for (const k of LOG_KEYS) { const last = log.filter(x => x.k === k).pop(); if (last && last.down) keep.add(last); }   /* ανοιχτή βλάβη δεν χάνεται ποτέ */
  return log.filter(x => keep.has(x));
}
export async function check(env, F = fetch, now = Date.now(), opt = {}) {
  const URL_ = env.SUPABASE_URL || URL_DEF, KEY = env.SUPABASE_SERVICE_KEY;
  const H = { apikey: KEY, Authorization: 'Bearer ' + KEY };
  const obj = p => URL_ + '/storage/v1/object/backups/_system/' + p;
  const getJ = async p => { const r = await retry(() => F(obj(p), { headers: H, signal: AbortSignal.timeout(15000) }), opt);
    if (r.status === 404 || r.status === 400) return { ok: true, v: null }; if (!r.ok) return { ok: false }; return { ok: true, v: await r.json() }; };
  let hb = null, read = false, st = {}, stOk = false;
  try { const a = await getJ('heartbeat.json'); read = a.ok; hb = a.v; } catch (e) { read = false; }
  try { const b = await getJ('guard.json'); stOk = b.ok; st = (b.ok && b.v) || {}; } catch (e) {}
  /* m-wave-alert (ChatGPT γ2 P0.2): αν η προηγούμενη εγγραφή του guard.json απέτυχε, η νεότερη κατάσταση (μετρητές κύκλων) ζει στη μνήμη του Worker:
     χωρίς αυτήν κάθε κύκλος θα ξανάρχιζε από «1η αποτυχία» και ο φύλακας δεν θα ειδοποιούσε ποτέ. Η μνήμη δεν μοιράζεται μεταξύ instances (συμπληρωματικό). */
  if (stOk && MEM._st && (+MEM._st.checked || 0) > (+st.checked || 0)) st = MEM._st;
  let watch = null;
  try { const r = await F(URL_ + '/functions/v1/watch?health=1', { signal: AbortSignal.timeout(15000) }); watch = { status: r.status, json: await r.json().catch(() => null) }; } catch (e) { watch = null; }
  /* Η κατάσταση δεν διαβάστηκε (όχι 404) μετά τις επαναλήψεις: το Storage έχει πρόβλημα για > 40″ και σε δύο αρχεία.
     Δεν μπορούμε να μετρήσουμε κύκλους, άρα αν ούτε το heartbeat διαβάζεται, μετράμε αυτόν τον κύκλο ως 2ο (ειδοποίηση).
     Χωρίς «ξανά εντάξει», χωρίς εγγραφή guard.json (να μη σβηστεί η παλιά κατάσταση), όχι ίδιο μήνυμα ξανά πριν τις 6 ώρες (μνήμη Worker). */
  /* m-wave-alert: υγεία της συλλογής επαλήθευσης. ΜΙΑ προσπάθεια με όριο 8″ (τα 2 συνεχόμενα «κακά» του decide απορροφούν ένα στιγμιαίο σφάλμα),
     ώστε να μην καθυστερεί τους συναγερμούς ασφαλείας. Αν η κατάσταση του φύλακα δεν διαβάζεται δεν μετριούνται κύκλοι → δεν ρωτάμε καθόλου. */
  let vf;
  if (stOk) { try { const r = await F(URL_ + '/functions/v1/vf-collect?health=1', { signal: AbortSignal.timeout(8000) }); vf = { status: r.status, json: await r.json().catch(() => null) }; } catch (e) { vf = null; } }
  const d = decide({ hb, st: stOk ? st : { readFails: READ_FAILS - 1 }, watch, now, read, vf });
  if (!stOk) d.msgs = d.msgs.filter(m => !/^✅/.test(m.subject) && !(now - (MEM[m.key] || 0) < REPEAT_MS));
  for (const m of d.msgs) MEM[m.key] = now;
  let log = null; if (stOk) { try { log = history(st.log, d.st, now, read); } catch (e) { log = null; } }   /* πριν από την αποστολή: μήνυμα που δεν έφυγε γυρίζει την κατάσταση πίσω */
  const sent = [], lost = [];
  /* στέλνει ένα μήνυμα σε όλα τα κανάλια· true αν τουλάχιστον ένα το δέχτηκε (HTTP 2xx) */
  const send = async m => { const n0 = sent.length;
    if (env.RESEND_API_KEY) {
      try { const r = await F('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: env.MAIL_FROM || 'Alkyon <hello@alkyonfishing.com>', to: [env.ADMIN_EMAIL || 'alkyonfishingapp@gmail.com'], subject: m.subject, text: m.text }) }); sent.push('mail:' + r.status); } catch (e) { sent.push('mail:err'); }
    }
    if (env.TELEGRAM_BOT_TOKEN && KEY) {
      try {
        const rest = async p => { const r = await F(URL_ + '/rest/v1/' + p, { headers: H }); return r.ok ? r.json() : []; };
        const a = await rest('app_admins?select=user_id');
        const c = a.length ? await rest(`safety_contacts?user_id=in.(${a.map(x => x.user_id).join(',')})&select=self_chat_id`) : [];
        for (const chat of c.map(x => Number(x.self_chat_id)).filter(x => x && !isNaN(x))) {
          const r = await F(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: chat, text: m.text }) });
          sent.push('tg:' + r.status);
        }
      } catch (e) { sent.push('tg:err'); }
    }
    return sent.slice(n0).some(x => /:2\d\d$/.test(x)); };
  for (const m of d.msgs) {
    /* m-wave-alert (ChatGPT P0.2): μήνυμα που ΚΑΝΕΝΑ κανάλι δεν δέχτηκε δεν μετρά ως «ειδοποιήθηκε»: η κατάσταση αυτού του προβλήματος γυρίζει
       όπως ήταν πριν, ώστε ο επόμενος κύκλος (5′) να ξαναδοκιμάσει — αλλιώς ο Dinos δεν μαθαίνει τίποτα και ο φύλακας σωπαίνει 6 ώρες.
       Ισχύει για όλους τους συναγερμούς (και της ασφάλειας) και για το «ξανά εντάξει». */
    if (!(await send(m))) { lost.push(m.key); if (st[m.key] === undefined) delete d.st[m.key]; else d.st[m.key] = st[m.key]; delete MEM[m.key]; }
  }
  /* m-wave-alert (ChatGPT γ3 P0.1): η κατάσταση του φύλακα δεν ΔΙΑΒΑΖΕΤΑΙ (μετά τις επαναλήψεις) ενώ το heartbeat διαβάζεται: κανένας υπάρχων
     συναγερμός δεν θα χτυπούσε και ο έλεγχος της συλλογής παραλείπεται → ένα μήνυμα ανά 6 ώρες (μνήμη Worker). Αν δεν διαβάζεται ούτε το heartbeat,
     ειδοποιεί ήδη ο συναγερμός «read» (όχι δύο ίδια μηνύματα). Η παλιά κατάσταση δεν αντικαθίσταται, καμία «αποκατάσταση». */
  let stRead = true;
  if (!stOk) { stRead = false;
    if (read && now - (MEM._rdAlert || 0) > REPEAT_MS && await send({ key: 'state-read', subject: '⚠ Alkyon: ο φύλακας δεν μπορεί να διαβάσει την κατάστασή του',
      text: '⚠ Alkyon: ο φύλακας (alkyon-guard) δεν μπορεί να διαβάσει το guard.json από το Supabase Storage. Η παρακολούθηση της συλλογής δεδομένων έχει προσωρινά διακοπεί· ο έλεγχος ασφαλείας (heartbeat) διαβάζεται κανονικά. Έλεγξε Supabase › Storage και το status.supabase.com.' })) MEM._rdAlert = now; }
  if (log) d.st.log = log;
  let stWrite = true;
  if (stOk) { let w = null; try { w = await retry(() => F(obj('guard.json'), { method: 'POST', headers: { ...H, 'Content-Type': 'application/json', 'x-upsert': 'true' }, body: JSON.stringify(d.st) }), opt); } catch (e) { w = null; }
    if (w && w.ok) delete MEM._st;
    else { stWrite = false; MEM._st = d.st;   /* οι μετρητές συνεχίζουν από τη μνήμη στον επόμενο κύκλο */
      if (now - (MEM._stAlert || 0) > REPEAT_MS && await send({ key: 'state', subject: '⚠ Alkyon: ο φύλακας δεν μπορεί να αποθηκεύσει την κατάστασή του',
        text: '⚠ Alkyon: ο φύλακας (alkyon-guard) δεν μπορεί να γράψει το guard.json στο Supabase Storage. Όσο κρατά αυτό, οι ειδοποιήσεις του μπορεί να καθυστερούν ή να επαναλαμβάνονται. Έλεγξε Supabase › Storage και το status.supabase.com.' })) MEM._stAlert = now; } }
  return { age: d.age, msgs: d.msgs.map(m => m.key), sent, ...(lost.length ? { undelivered: lost } : {}), ...(stWrite ? {} : { state_write_failed: true }), ...(stRead ? {} : { state_read_failed: true }) };
}

/* m-sysmap: η εφαρμογή (web, Android, iPhone) διαβάζει την κατάσταση από άλλη διεύθυνση → CORS. Ποτέ από αποθήκη. */
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, OPTIONS', 'Access-Control-Allow-Headers': 'Authorization', 'Access-Control-Max-Age': '86400', 'Cache-Control': 'no-store' };
/* το ιστορικό μόνο σε διαχειριστή: το token το ελέγχει το Supabase Auth, και ο χρήστης πρέπει να είναι στο app_admins */
export async function isAdmin(req, env, F = fetch) {
  const m = /^Bearer ([\w-]+\.[\w-]+\.[\w-]+)$/.exec(req.headers.get('Authorization') || ''), URL_ = env.SUPABASE_URL || URL_DEF, KEY = env.SUPABASE_SERVICE_KEY;
  if (!m || !KEY) return false;
  const a = await F(URL_ + '/auth/v1/user', { headers: { apikey: KEY, Authorization: 'Bearer ' + m[1] }, signal: AbortSignal.timeout(8000) }); if (!a.ok) return false;
  const u = await a.json(), id = u && u.id; if (!/^[0-9a-f-]{36}$/i.test(id || '')) return false;
  const b = await F(URL_ + '/rest/v1/app_admins?select=user_id&user_id=eq.' + id, { headers: { apikey: KEY, Authorization: 'Bearer ' + KEY }, signal: AbortSignal.timeout(8000) }); if (!b.ok) return false;
  const r = await b.json(); return Array.isArray(r) && r.some(x => x && x.user_id === id);
}

export default {
  async scheduled(ev, env, ctx) { ctx.waitUntil(check(env)); },
  /* alkyonfishing.com/guard/status: μόνο αν έτρεξε ο φύλακας (χωρίς δεδομένα χρηστών, χωρίς κλειδιά) */
  async fetch(req, env) {
    const u = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (u.pathname.endsWith('/log')) {
      try {
        if (!(await isAdmin(req, env))) return Response.json({ error: 'admin' }, { status: 403, headers: CORS });
        const r = await fetch((env.SUPABASE_URL || URL_DEF) + '/storage/v1/object/backups/_system/guard.json', { headers: { apikey: env.SUPABASE_SERVICE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_KEY } });
        if (!r.ok) return Response.json({ ok: false }, { status: 502, headers: CORS });
        const s = await r.json(); return Response.json({ ok: true, log: Array.isArray(s.log) ? s.log : [] }, { headers: CORS });
      } catch (e) { return Response.json({ ok: false }, { status: 500, headers: CORS }); }
    }
    if (u.pathname.endsWith('/status')) {
      try { const r = await fetch((env.SUPABASE_URL || URL_DEF) + '/storage/v1/object/backups/_system/guard.json', { headers: { apikey: env.SUPABASE_SERVICE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_KEY } });
        const s = r.ok ? await r.json() : {}; const down = ['server', 'read', 'safe', 'watch', 'vf', 'vf-fc', 'vf-obs', 'vf-grid'].filter(k => (s[k] && s[k].down) || (Array.isArray(s.log) && (s.log.filter(x => x && x.k === k).pop() || {}).down));   /* και βλάβη που το μήνυμά της δεν έφυγε ακόμη */
        return Response.json({ ok: true, checked: s.checked ? new Date(s.checked).toISOString() : null, down, now: Date.now(), mail: !!env.RESEND_API_KEY }, { headers: CORS }); }
      catch (e) { return Response.json({ ok: false }, { status: 500, headers: CORS }); }
    }
    return new Response('alkyon-guard', { status: 200 });
  }
};
