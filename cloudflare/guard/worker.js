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
export async function check(env, F = fetch, now = Date.now(), opt = {}) {
  const URL_ = env.SUPABASE_URL || URL_DEF, KEY = env.SUPABASE_SERVICE_KEY;
  const H = { apikey: KEY, Authorization: 'Bearer ' + KEY };
  const obj = p => URL_ + '/storage/v1/object/backups/_system/' + p;
  const getJ = async p => { const r = await retry(() => F(obj(p), { headers: H, signal: AbortSignal.timeout(15000) }), opt);
    if (r.status === 404 || r.status === 400) return { ok: true, v: null }; if (!r.ok) return { ok: false }; return { ok: true, v: await r.json() }; };
  let hb = null, read = false, st = {}, stOk = false;
  try { const a = await getJ('heartbeat.json'); read = a.ok; hb = a.v; } catch (e) { read = false; }
  try { const b = await getJ('guard.json'); stOk = b.ok; st = (b.ok && b.v) || {}; } catch (e) {}
  let watch = null;
  try { const r = await F(URL_ + '/functions/v1/watch?health=1', { signal: AbortSignal.timeout(15000) }); watch = { status: r.status, json: await r.json().catch(() => null) }; } catch (e) { watch = null; }
  /* Η κατάσταση δεν διαβάστηκε (όχι 404) μετά τις επαναλήψεις: το Storage έχει πρόβλημα για > 40″ και σε δύο αρχεία.
     Δεν μπορούμε να μετρήσουμε κύκλους, άρα αν ούτε το heartbeat διαβάζεται, μετράμε αυτόν τον κύκλο ως 2ο (ειδοποίηση).
     Χωρίς «ξανά εντάξει», χωρίς εγγραφή guard.json (να μη σβηστεί η παλιά κατάσταση), όχι ίδιο μήνυμα ξανά πριν τις 6 ώρες (μνήμη Worker). */
  /* m-wave-alert: υγεία της συλλογής επαλήθευσης. Αν η κατάσταση του φύλακα δεν διαβάζεται, δεν μετράμε κύκλους → δεν ελέγχεται σε αυτόν τον κύκλο. */
  let vf = null;
  try { const r = await retry(() => F(URL_ + '/functions/v1/vf-collect?health=1', { signal: AbortSignal.timeout(15000) }), opt); vf = { status: r.status, json: r.json ? await r.json().catch(() => null) : null }; } catch (e) { vf = null; }
  const d = decide({ hb, st: stOk ? st : { readFails: READ_FAILS - 1 }, watch, now, read, vf: stOk ? vf : undefined });
  if (!stOk) d.msgs = d.msgs.filter(m => !/^✅/.test(m.subject) && !(now - (MEM[m.key] || 0) < REPEAT_MS));
  for (const m of d.msgs) MEM[m.key] = now;
  const sent = [];
  for (const m of d.msgs) {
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
  }
  if (stOk) { try { await retry(() => F(obj('guard.json'), { method: 'POST', headers: { ...H, 'Content-Type': 'application/json', 'x-upsert': 'true' }, body: JSON.stringify(d.st) }), opt); } catch (e) {} }
  return { age: d.age, msgs: d.msgs.map(m => m.key), sent };
}

export default {
  async scheduled(ev, env, ctx) { ctx.waitUntil(check(env)); },
  /* alkyonfishing.com/guard/status: μόνο αν έτρεξε ο φύλακας (χωρίς δεδομένα χρηστών, χωρίς κλειδιά) */
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname.endsWith('/status')) {
      try { const r = await fetch((env.SUPABASE_URL || URL_DEF) + '/storage/v1/object/backups/_system/guard.json', { headers: { apikey: env.SUPABASE_SERVICE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_KEY } });
        const s = r.ok ? await r.json() : {}; const down = ['server', 'read', 'safe', 'watch', 'vf'].filter(k => s[k] && s[k].down);
        return Response.json({ ok: true, checked: s.checked ? new Date(s.checked).toISOString() : null, down, mail: !!env.RESEND_API_KEY }); }
      catch (e) { return Response.json({ ok: false }, { status: 500 }); }
    }
    return new Response('alkyon-guard', { status: 200 });
  }
};
