// Alkyon 1.9.48 · tests του server (quick-processor): τρέχουν το run() του safety-job.mjs (ίδιος κώδικας με την Edge Function)
// με ψεύτικη Supabase, ψεύτικο Open-Meteo, ψεύτικο web-push και σταθερή ώρα. Χωρίς δίκτυο.
// Χρήση: node tests/server.mjs  → τυπώνει «ok/FAIL όνομα» ανά έλεγχο και τελευταία γραμμή JSON {ok,fail}.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RealDate = Date;
let NOW = RealDate.parse('2026-11-09T07:00:00Z');
class FakeDate extends RealDate {
  constructor(...a) { if (a.length) super(...a); else super(NOW); }
  static now() { return NOW; }
}
globalThis.Date = FakeDate;

const g = {}; for (const f of ['score-config.js', 'score-config2.js', 'score-core.js', 'forecast.js']) new Function('self', fs.readFileSync(path.join(ROOT, f), 'utf8'))(g);   /* 1.14.84 (P1.1): βάρη → πυρήνας → πρόγνωση, όπως στη σελίδα */
const PF = g.PF;
const { run } = await import(pathToFileURL(path.join(ROOT, 'safety-job.mjs')).href);

/* ---------- ψεύτικο Open-Meteo: ωριαία δεδομένα (τοπική ώρα Κύπρου, +2) ---------- */
function meteo(url, W) {
  const u = new URL(url), lat = +u.searchParams.get('latitude'), marine = u.hostname.startsWith('marine');
  const start = RealDate.parse('2026-11-06T00:00:00Z'), time = [];
  for (let i = 0; i < 24 * 12; i++) time.push(new RealDate(start + i * 3600000).toISOString().slice(0, 16));
  const wf = W(lat), arr = f => time.map(f);
  if (marine) return { utc_offset_seconds: 7200, timezone: 'Asia/Nicosia', hourly: { time, wave_height: arr(t => wf(t).wave), wave_period: arr(() => 4), sea_surface_temperature: arr(() => 22), sea_level_height_msl: arr(() => 0) } };
  return { utc_offset_seconds: 7200, timezone: 'Asia/Nicosia', hourly: { time, pressure_msl: arr(() => 1016), wind_speed_10m: arr(t => wf(t).wind), wind_gusts_10m: arr(t => wf(t).wind + 4), wind_direction_10m: arr(() => 90), cloud_cover: arr(() => 20), temperature_2m: arr(() => 21), precipitation_probability: arr(() => 0), precipitation: arr(() => 0), weather_code: arr(() => 1) } };
}
const calm = () => () => ({ wind: 5, wave: 0.3 });
const windy = () => () => ({ wind: 18, wave: 1.4 });

/* ---------- ψεύτικη Supabase ---------- */
function world({ subs = [], notifLog = 'ok', W = calm, community = {}, meteoFail = false, store = {}, rows = [] } = {}) {
  const log = new Set(rows.map(r => r.id)), sent = [], calls = [], tgSent = [];
  const res = (o, status = 200) => ({ ok: status < 400, status, json: async () => o, text: async () => (o == null ? '' : JSON.stringify(o)) });
  const fetch = async (url, opt = {}) => {
    url = String(url); calls.push(url);
    if (url.includes('open-meteo.com')) return meteoFail ? res({ error: true }, 500) : res(meteo(url, W));
    if (url.includes('api.telegram.org')) { const mth = url.split('/').pop(); if (mth === 'sendMessage') tgSent.push(JSON.parse(opt.body)); return res({ ok: true, result: mth === 'getUpdates' ? [] : {} }); }
    if (url.includes('/storage/v1/object/')) { const k = url.split('/storage/v1/object/')[1]; if ((opt.method || 'GET') === 'POST') { store[k] = JSON.parse(opt.body); return res({}); } return k in store ? res(store[k]) : res({ error: 'not found' }, 400); }
    const m = url.match(/\/rest\/v1\/(.+)$/); if (!m) return res({ ok: false }, 404);
    const p = decodeURIComponent(m[1]), method = opt.method || 'GET';
    if (p.startsWith('notif_log') && method === 'POST') {
      if (notifLog === 'error') return res({ message: 'boom' }, 500);
      const row = JSON.parse(opt.body); if (log.has(row.id)) return res([]); log.add(row.id); rows.push(row); return res([row]);
    }
    if (p.startsWith('notif_log?kind=eq.comm')) { const gt = (p.match(/at=gt\.([^&]+)/) || [])[1] || ''; return res(rows.filter(r => r.kind === 'comm' && r.at > gt).map(r => ({ user_id: r.user_id, at: r.at }))); }
    if (p === 'push_subs?select=id,user_id,sub,places') return res(subs);
    if (p.startsWith('app_admins?')) return res([{ user_id: 'a1' }]);
    if (p.startsWith('safety_contacts?user_id=in.')) return res([{ self_chat_id: 99 }]);
    if (p.startsWith('community_posts?created_at')) return res(community.posts || []);
    if (p.startsWith('community_posts?species=eq.')) return res(community.best || []);
    if (p.startsWith('community_reports?')) return res(community.reports || []);
    if (p.startsWith('community_posts?id=eq.')) return res(community.rpost || []);
    if (community.contact && p.startsWith('safety_contacts?user_id=eq.')) return res([{ self_chat_id: 99 }]);
    if (p.startsWith('community_likes?')) return res(community.likes || []);
    if (p.startsWith('community_comments?')) return res(community.comments || []);
    if (p.startsWith('community_posts?id=in.')) return res(community.own || []);
    return res(method === 'GET' ? [] : null);
  };
  const webpush = { sendNotification: async (sub, payload) => { sent.push({ sub, ...JSON.parse(payload) }); return {}; } };
  return { fetch, webpush, sent, log, calls, tgSent, store, rows };
}
const go = async (w, tg) => run({ env: { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_KEY: 'k', TELEGRAM_BOT_TOKEN: tg ? 'T' : '' }, fetch: w.fetch, PF, webpush: w.webpush, sendMail: null, log: () => {} });

let ok = 0; const fail = [];
const check = (name, cond, info) => { if (cond) { ok++; console.log('  ok   ' + name); } else { fail.push(name); console.log('  FAIL ' + name + ' ' + String(JSON.stringify(info)).slice(0, 400)); } };
const SUB = (places, id = 's1', user = 'u1') => ({ id, user_id: user, sub: { endpoint: 'https://push/' + id }, places });
const sq = s => s.sent.filter(x => String(x.id || '').startsWith('sq:'));

/* ---------- καλαμάρια (7γ) ---------- */
NOW = RealDate.parse('2026-11-09T07:00:00Z'); // Δευτέρα 09:00 Κύπρου, νέα σελήνη 06:11Z
{
  const w = world({ subs: [SUB([{ lat: 35.04, lon: 32.42, name: 'Λατσί', squid: 'on' }])] });
  await go(w); const s = sq(w);
  if (process.env.SHOW) console.log(s.map(x => x.title + ' / ' + x.body));
  check('καλαμάρια: μία ειδοποίηση στις 9:00 κοντά στη νέα σελήνη', s.length === 1, s);
  check('καλαμάρια: «Καλύτερο: … (βαθμός N)» και το μέρος', s[0] && /^Καλύτερο: \S+ \d\d\/11 \d\d:00–\d\d:00 \(βαθμός \d+\)/.test(s[0].body) && s[0].body.includes('Λατσί') && s[0].body.includes('σκοτάδι'), s[0]);
  check('καλαμάρια: μόνο βράδια έως 3 μέρες από τη νέα σελήνη', s[0] && !/1[3-9]\/11/.test(s[0].body), s[0] && s[0].body);
  await go(w);
  check('καλαμάρια: δεν ξαναστέλνει στην ίδια σελήνη', sq(w).length === 1, sq(w).length);
}
{
  const W = lat => lat > 35 ? (() => ({ wind: 5, wave: 0.3 })) : (() => ({ wind: 16, wave: 1.2 }));
  const w = world({ W, subs: [SUB([{ lat: 34.70, lon: 33.00, name: 'Λεμεσός', squid: 'on' }, { lat: 35.04, lon: 32.42, name: 'Λατσί' }])] });
  await go(w); const s = sq(w);
  check('καλαμάρια: ψάχνει σε όλα τα μέρη και λέει πού', s.length === 1 && / στο Λατσί/.test(s[0].body) && !/Λεμεσός/.test(s[0].body), s[0] && s[0].body);
}
{
  const w = world({ notifLog: 'error', subs: [SUB([{ lat: 35.04, lon: 32.42, name: 'Λατσί', squid: 'on' }])] });
  await go(w);
  check('καλαμάρια: αν δεν γράφεται το notif_log, δεν στέλνει', sq(w).length === 0, sq(w));
}
{
  const w = world({ W: windy, subs: [SUB([{ lat: 35.04, lon: 32.42, name: 'Λατσί', squid: 'on' }])] });
  await go(w);
  check('καλαμάρια: με αέρα και κύμα δεν στέλνει', sq(w).length === 0, sq(w));
}
{
  const w = world({ subs: [SUB([{ lat: 35.04, lon: 32.42, name: 'Λατσί' }])] });
  await go(w);
  check('καλαμάρια: κλειστός διακόπτης, τίποτα', sq(w).length === 0, sq(w));
}
NOW = RealDate.parse('2026-11-09T08:00:00Z'); // 10:00 Κύπρου
{
  const w = world({ subs: [SUB([{ lat: 35.04, lon: 32.42, name: 'Λατσί', squid: 'on' }])] });
  await go(w);
  check('καλαμάρια: μόνο στις 9:00–10:00', sq(w).length === 0, sq(w));
}
NOW = RealDate.parse('2026-11-16T07:00:00Z'); // μία εβδομάδα μετά τη νέα σελήνη
{
  const w = world({ subs: [SUB([{ lat: 35.04, lon: 32.42, name: 'Λατσί', squid: 'on' }])] });
  await go(w);
  check('καλαμάρια: εκτός παραθύρου νέας σελήνης, τίποτα', sq(w).length === 0, sq(w));
}

/* ---------- Κοινότητα (7β) ---------- */
NOW = RealDate.parse('2026-11-09T10:00:00Z'); // 12:00 Κύπρου
{
  const t = new RealDate(NOW - 60000).toISOString();
  const w = world({ subs: [SUB([{ lat: 35, lon: 32.4, name: 'Λατσί' }], 's1', 'u1'), SUB([{ lat: 35, lon: 32.4 }], 's2', 'u2')],
    community: { posts: [{ id: 'p0000001-aaaa', user_id: 'u2', author: 'Νίκος', species: 'Μαγιάτικο', kg: 4.5, created_at: t }],
      likes: [{ post_id: 'p0000009-bbbb', user_id: 'u2', created_at: t }], own: [{ id: 'p0000009-bbbb', user_id: 'u1', species: 'Λαβράκι' }] } });
  await go(w);
  const c1 = w.sent.filter(x => x.kind === 'comm'), c2 = w.sent.filter(x => x.kind === 'commre');
  check('Κοινότητα: νέο ψάρι άλλου → push, όχι στον ίδιο', c1.length === 1 && c1[0].sub.endpoint.endsWith('/s1') && /Νίκος έπιασε Μαγιάτικο 4,5 kg/.test(c1[0].body), c1);
  check('Κοινότητα: like σε δικό μου ψάρι → push και ανοίγει την Κοινότητα', c2.length === 1 && c2[0].url === '#community' && c2[0].body === 'Λαβράκι', c2);
}
NOW = RealDate.parse('2026-11-09T22:30:00Z'); // 00:30 Κύπρου: ώρες ησυχίας
{
  const t = new RealDate(NOW - 60000).toISOString();
  const w = world({ subs: [SUB([{ lat: 35, lon: 32.4 }], 's1', 'u1')], community: { posts: [{ id: 'p0000002-aaaa', user_id: 'u2', author: 'Νίκος', species: 'Σαργός', created_at: t }] } });
  await go(w);
  check('Κοινότητα: τίποτα στις ώρες ησυχίας', w.sent.filter(x => x.kind === 'comm').length === 0, w.sent);
}

/* ---------- Κοινότητα: όριο 30′ χωρίς να χάνονται ψάρια, ιστορικό χωρίς συνδρομή (1.9.56) ---------- */
NOW = RealDate.parse('2026-11-09T10:00:00Z');
{
  const rows = [{ id: 'u1|comm:old', user_id: 'u1', kind: 'comm', at: new RealDate(NOW - 10 * 60000).toISOString() }];
  const subs = [SUB([{ lat: 35, lon: 32.4 }], 's1', 'u1')];
  const post = { id: 'p0000003-aaaa', user_id: 'u2', author: 'Νίκος', species: 'Φαγκρί', kg: 2, created_at: new RealDate(NOW - 60000).toISOString() };
  const w1 = world({ subs, rows, community: { posts: [post] } }); await go(w1);
  check('Κοινότητα: μέσα στο όριο 30′ δεν στέλνει αμέσως', w1.sent.filter(x => x.kind === 'comm').length === 0, w1.sent);
  NOW += 25 * 60000; // 35′ μετά την προηγούμενη ειδοποίηση· το ψάρι ανέβηκε πριν από 26′ (εκτός του παραθύρου των 6′)
  const w2 = world({ subs, rows, community: { posts: [post] } }); await go(w2);
  const c = w2.sent.filter(x => x.kind === 'comm');
  check('Κοινότητα: το ψάρι που περίμενε έρχεται μετά το όριο (δεν χάνεται)', c.length === 1 && /Φαγκρί/.test(c[0].body), c);
}
{
  const t = new RealDate(NOW - 60000).toISOString();
  const w = world({ subs: [SUB([{ lat: 35, lon: 32.4 }], 's2', 'u2')], community: { likes: [{ post_id: 'p0000010-cccc', user_id: 'u2', created_at: t }], own: [{ id: 'p0000010-cccc', user_id: 'u9', species: 'Σφυρίδα' }] } });
  await go(w);
  check('Κοινότητα: like σε χρήστη χωρίς συνδρομή → γράφεται στο ιστορικό του', w.rows.some(r => r.user_id === 'u9' && r.kind === 'commre') && w.sent.length === 0, [w.rows, w.sent]);
}

/* ---------- αλλαγή ανέμου: μία ειδοποίηση για όλα τα σημεία, το πολύ ανά 4 ώρες (1.9.58) ---------- */
{
  NOW = RealDate.parse('2026-11-09T10:00:00Z');
  const W = () => t => { const dh = (RealDate.parse(t + 'Z') - 7200000 - NOW) / 3600000; return dh < 2 ? { wind: 4, wave: 0.3, dir: 45 } : { wind: 16, wave: 0.3, dir: 135 }; };
  const w = world({ W });
  const F2 = async (url, o) => { const r = await w.fetch(url, o); const j = await r.json(); if (!url.includes('marine')) j.hourly.wind_direction_10m = j.hourly.time.map(t => W()(t).dir); return { ok: true, json: async () => j }; };
  const cfg = { places: [{ id: 'a', name: 'A', lat: 35.0, lon: 32.4 }, { id: 'b', name: 'B', lat: 34.8, lon: 32.5 }, { id: 'c', name: 'C', lat: 34.7, lon: 33.0 }], wind: { deg: 60, kn: 6, hours: 6 }, lang: 'en', threshold: 99, notified: {} };
  const r1 = await PF.checkPlaces(cfg, F2), w1 = r1.msgs.filter(m => m.kind === 'wind');
  const keep = {}; for (const k of Object.keys(r1.notified)) if (k.startsWith('_wind')) keep[k] = r1.notified[k];
  NOW += 3600000; const r2 = await PF.checkPlaces(Object.assign({}, cfg, { notified: keep }), F2), w2 = r2.msgs.filter(m => m.kind === 'wind');
  check('άνεμος: μία ειδοποίηση για όλα τα σημεία (+2)', w1.length === 1 && /\+2$/.test(w1[0].title) && w1[0].full.split('\n').length === 3, w1);
  check('άνεμος: όχι ξανά μέσα σε 4 ώρες, ακόμα κι αν άλλαξε η πρόγνωση', w2.length === 0, w2);
}

/* ---------- Κοινότητα αμέσως (only.comm, 1.9.61) ---------- */
{
  NOW = RealDate.parse('2026-11-09T10:00:00Z');
  const t = new RealDate(NOW - 20000).toISOString(), store = {};
  const w = world({ store, subs: [SUB([{ lat: 35, lon: 32.4 }], 's1', 'u1')], community: { posts: [{ id: 'p0000077-aaaa', user_id: 'u2', author: 'Νίκος', species: 'Σφυρίδα', kg: 4, created_at: t }] } });
  const r = await run({ env: { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_KEY: 'k' }, fetch: w.fetch, PF, webpush: w.webpush, sendMail: null, log: () => {}, only: { comm: true } });
  check('Κοινότητα αμέσως: στέλνει μόνο το βήμα της Κοινότητας', r.ok && w.sent.length === 1 && w.sent[0].kind === 'comm' && !w.calls.some(u => u.includes('open-meteo')) && !store['backups/_system/heartbeat.json'], [w.sent, w.calls.filter(u => u.includes('open-meteo')).length]);
  await go(world({ store, subs: [SUB([{ lat: 35, lon: 32.4 }], 's1', 'u1')], rows: w.rows, community: { posts: [{ id: 'p0000077-aaaa', user_id: 'u2', author: 'Νίκος', species: 'Σφυρίδα', kg: 4, created_at: t }] } }));
}

/* ---------- Κοινότητα: απάντηση σε σχόλιο, πολλά ψάρια (1.9.62) ---------- */
{
  NOW = RealDate.parse('2026-11-09T10:00:00Z');
  const t = new RealDate(NOW - 20000).toISOString();
  const w = world({ subs: [SUB([{ lat: 35, lon: 32.4 }], 's1', 'u1'), SUB([{ lat: 35, lon: 32.4 }], 's3', 'u3'), SUB([{ lat: 35, lon: 32.4 }], 's4', 'u4')], community: {
    posts: [{ id: 'p0000088-bbbb', user_id: 'u1', author: 'Ντίνος', species: 'Συναγρίδα', kg: 3, cond: { more: [{ s: 'Ροφός', kg: 2 }] }, created_at: t }],
    comments: [{ id: 'c1', post_id: 'p1', user_id: 'u3', author: 'Νίκος Π', body: 'Ωραίο', created_at: t }, { id: 'c2', post_id: 'p1', user_id: 'u1', author: 'Ντίνος', body: '@Νίκος Π ευχαριστώ!', created_at: t }],
    own: [{ id: 'p1', user_id: 'u1', species: 'Συναγρίδα' }] } });
  await run({ env: { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_KEY: 'k' }, fetch: w.fetch, PF, webpush: w.webpush, sendMail: null, log: () => {}, only: { comm: true } });
  const rep = w.sent.filter(x => String(x.id).startsWith('cr:'));
  check('Κοινότητα: απάντηση «@Όνομα» → ειδοποίηση σε αυτόν που απάντησαν (1.9.62)', rep.length === 1 && rep[0].sub.endpoint.endsWith('/s3') && rep[0].title === 'Ντίνος σου απάντησε' && rep[0].body === 'ευχαριστώ!', w.sent);
  check('Κοινότητα: ο κάτοχος δεν ειδοποιείται για το δικό του σχόλιο', !w.sent.some(x => x.id === 'cc:c2'), w.sent.map(x => x.id));
  const nw = w.sent.find(x => x.kind === 'comm' && x.sub.endpoint.endsWith('/s4'));
  check('Κοινότητα: νέα ανάρτηση με πολλά ψάρια → «+1 ακόμα» (1.9.62)', nw && /Συναγρίδα 3 kg \+1 ακόμα/.test(nw.body), nw);
}

/* ---------- Κοινότητα: ακόλουθοι, ερωτήσεις, ρεκόρ (1.9.63) ---------- */
{
  NOW = RealDate.parse('2026-11-09T10:00:00Z');
  const t = new RealDate(NOW - 20000).toISOString();
  const posts = [{ id: 'p0000099-cccc', user_id: 'u2', author: 'Νίκος', species: 'Συναγρίδα', kg: 5, created_at: t }];
  const w = world({ subs: [SUB([{ lat: 35, lon: 32.4, comm: 'follow', follow: ['u7'] }], 's1', 'u1'), SUB([{ lat: 35, lon: 32.4, comm: 'follow', follow: ['u2'] }], 's3', 'u3'), SUB([{ lat: 35, lon: 32.4 }], 's4', 'u4')], community: { posts, best: [{ kg: 4.2 }] } });
  await run({ env: { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_KEY: 'k' }, fetch: w.fetch, PF, webpush: w.webpush, sendMail: null, log: () => {}, only: { comm: true } });
  const to = e => w.sent.filter(x => x.kind === 'comm' && x.sub.endpoint.endsWith('/' + e));
  check('Κοινότητα: «μόνο όσους ακολουθώ» → όχι για άλλον, ναι για αυτόν που ακολουθεί (1.9.63)', to('s1').length === 0 && to('s3').length === 1 && to('s4').length === 1, w.sent.map(x => x.sub.endpoint));
  check('Κοινότητα: νέο ρεκόρ είδους → «🏆 Νέο ρεκόρ Κοινότητας» (1.9.63)', to('s4')[0] && to('s4')[0].title === '🏆 Νέο ρεκόρ Κοινότητας: Συναγρίδα' && /Νίκος έπιασε Συναγρίδα 5 kg/.test(to('s4')[0].body), to('s4')[0]);
  const w2 = world({ subs: [SUB([{ lat: 35, lon: 32.4 }], 's4', 'u4')], community: { posts: [{ id: 'p0000100-dddd', user_id: 'u2', author: 'Νίκος', species: '?', cond: { k: 'id' }, created_at: t }] } });
  await run({ env: { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_KEY: 'k' }, fetch: w2.fetch, PF, webpush: w2.webpush, sendMail: null, log: () => {}, only: { comm: true } });
  check('Κοινότητα: ερώτηση «Τι ψάρι είναι;» → σωστό κείμενο ειδοποίησης (1.9.63)', w2.sent[0] && w2.sent[0].title === '❓ Νέα ερώτηση στην Κοινότητα' && w2.sent[0].body === 'Νίκος ρωτά: Τι ψάρι είναι;', w2.sent);
}

/* ---------- Κοινότητα: ειδοποίηση για είδος (1.9.64) ---------- */
{
  NOW = RealDate.parse('2026-11-09T10:00:00Z');
  const t = new RealDate(NOW - 20000).toISOString();
  const K = ['loligo vulgaris', 'καλαμάρι', 'squid', 'european squid'];
  const w = world({ subs: [SUB([{ lat: 35, lon: 32.4, comm: 'off', wsp: K }], 's5', 'u5'), SUB([{ lat: 35, lon: 32.4, wsp: K }], 's6', 'u6'), SUB([{ lat: 35, lon: 32.4, wsp: ['dentex dentex'] }], 's7', 'u7')], community: { posts: [{ id: 'p0000101-eeee', user_id: 'u2', author: 'Νίκος', species: 'European squid', latin: 'Loligo vulgaris', kg: 0.8, created_at: t }] } });
  await run({ env: { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_KEY: 'k' }, fetch: w.fetch, PF, webpush: w.webpush, sendMail: null, log: () => {}, only: { comm: true } });
  const to = e => w.sent.filter(x => x.sub.endpoint.endsWith('/' + e));
  check('Κοινότητα: είδος που ζήτησες → ειδοποίηση, ακόμα κι αν τα νέα ψάρια είναι κλειστά (1.9.64)', to('s5').length === 1 && to('s5')[0].kind === 'commsp' && to('s5')[0].title === '🐟 European squid στην Κοινότητα' && /Νίκος έπιασε European squid 0,8 kg/.test(to('s5')[0].body), w.sent);
  check('Κοινότητα: είδος + γενική → μία μόνο ειδοποίηση για την ίδια ανάρτηση', to('s6').length === 1 && to('s6')[0].kind === 'commsp', to('s6'));
  check('Κοινότητα: άλλο είδος → μόνο η γενική ειδοποίηση', to('s7').length === 1 && to('s7')[0].kind === 'comm', to('s7'));
}

/* ---------- Κοινότητα: αναφορές → διαχειριστής, περίληψη εβδομάδας (1.9.65) ---------- */
{
  NOW = RealDate.parse('2026-11-09T10:00:00Z');
  const t = new RealDate(NOW - 20000).toISOString();
  const w = world({ subs: [SUB([{ lat: 35, lon: 32.4 }], 'sa', 'a1')], community: { contact: true, reports: [{ id: 'r1', post_id: 'p9', created_at: t }], rpost: [{ author: 'Τάκης', species: 'Σαργός' }] } });
  await run({ env: { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_KEY: 'k', TELEGRAM_BOT_TOKEN: 'T' }, fetch: w.fetch, PF, webpush: w.webpush, sendMail: null, log: () => {}, only: { comm: true } });
  check('Κοινότητα: αναφορά → ειδοποίηση και Telegram στον διαχειριστή (1.9.65)', w.sent.length === 1 && w.sent[0].kind === 'commadm' && /Τάκης: Σαργός/.test(w.sent[0].body) && w.tgSent.length === 1 && w.tgSent[0].chat_id === 99, [w.sent, w.tgSent]);
  await run({ env: { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_KEY: 'k', TELEGRAM_BOT_TOKEN: 'T' }, fetch: w.fetch, PF, webpush: w.webpush, sendMail: null, log: () => {}, only: { comm: true } });
  check('Κοινότητα: η ίδια αναφορά δεν ξαναστέλνεται', w.sent.length === 1 && w.tgSent.length === 1, [w.sent.length, w.tgSent.length]);
  NOW = RealDate.parse('2026-11-08T18:10:00Z'); // Κυριακή 20:10 Κύπρου
  const t2 = new RealDate(NOW - 3 * 864e5).toISOString();
  const w2 = world({ subs: [SUB([{ lat: 35, lon: 32.4 }], 's1', 'u1'), SUB([{ lat: 35, lon: 32.4, comm: 'off' }], 's2', 'u2')], community: { posts: [{ id: 'p1', user_id: 'u5', author: 'Νίκος', species: 'Συναγρίδα', kg: 4.1, created_at: t2 }, { id: 'p2', user_id: 'u6', author: 'Κώστας', species: 'Συναγρίδα', kg: 2, cond: { more: [{ s: 'Καλαμάρι', kg: 0.5 }] }, created_at: t2 }, { id: 'p3', user_id: 'u7', author: 'Τάκης', species: 'Ροφός', kg: 7, day: '2025-02-26', created_at: t2 }] } });
  await run({ env: { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_KEY: 'k' }, fetch: w2.fetch, PF, webpush: w2.webpush, sendMail: null, log: () => {}, only: { comm: true } });
  const wk = w2.sent.filter(x => x.kind === 'commwk');
  check('Κοινότητα: περίληψη εβδομάδας την Κυριακή το βράδυ (1.9.65)', wk.length === 1 && wk[0].sub.endpoint.endsWith('/s1') && wk[0].body === '3 ψάρια από 2 ψαράδες. Περισσότερα: Συναγρίδα (2), Καλαμάρι (1). Μεγαλύτερο: Συναγρίδα 4,1 kg (Νίκος).', wk);
}

/* ---------- ρολόι: σελίδα «Καλαμάρι» στη function watch (1.9.69) ---------- */
{
  NOW = RealDate.parse('2026-11-09T07:00:00Z');
  const tmp = path.join(ROOT, 'tests', '.watch-tmp.mjs'); fs.writeFileSync(tmp, fs.readFileSync(path.join(ROOT, 'watch-index.ts'), 'utf8'));
  const W = await import(pathToFileURL(tmp).href); fs.unlinkSync(tmp);
  const w = world();
  const fc = await PF.getForecast(34.66, 33.04, w.fetch, { days: 6 });
  const v = W.compact(PF, fc, false, 34.66, 33.04);
  const sq = v.sq || {};
  check('Ρολόι: σελίδα καλαμαριού (φωτισμός, νέα σελήνη, σκοτάδι, βράδια) (1.9.69)', sq && Number.isFinite(sq.il) && sq.il >= 0 && sq.il <= 100 && sq.nd > -4.1 && sq.nd < 30 && Array.isArray(sq.ev) && (sq.dk === null || (Array.isArray(sq.dk) && sq.dk.length === 3)), sq);
  NOW = RealDate.parse('2026-11-11T07:00:00Z');
  const v2 = W.compact(PF, fc, false, 34.66, 33.04);
  check('Ρολόι: 2 μέρες μετά τη νέα σελήνη → «πριν 2 μέρες», όχι «σε 29»', v2.sq && v2.sq.nd < -1.5 && v2.sq.nd > -2.5, v2.sq);
  check('Ρολόι: μετά τη νέα σελήνη συνεχίζει να δείχνει τα καλά βράδια (όχι άδεια λίστα) (1.9.70)', v2.sq && v2.sq.ev.length > 0, v2.sq);
  NOW = RealDate.parse('2026-11-09T07:00:00Z');
  check('Ρολόι: τα βράδια έχουν ώρα δύσης και η φάση (αύξουσα/φθίνουσα) (1.9.70)', (sq.ev || []).every(e => Number.isFinite(e.ss) && e.ss > 900 && e.ss < 1200) && (sq.wx === 0 || sq.wx === 1), sq);
  check('Ρολόι: η σελίδα καλαμαριού είναι μικρή (μνήμη ρολογιού)', JSON.stringify(sq).length < 400, JSON.stringify(sq).length);
  check('Ρολόι: αυριανές ώρες (t2) για το δαχτυλίδι όταν δείχνει την αυριανή (1.9.92)', v.t2 && Array.isArray(v.t2.h) && v.t2.h.length === 24 && v.t2.h.some(x => x >= 0) && (v.t2.r === null || (v.t2.r > 200 && v.t2.r < 500)) && JSON.stringify(v.t2).length < 200, v.t2 && JSON.stringify(v.t2).length);
}

/* ---------- ρολόι: χάρτης βυθού για τη συρτή βυθού (1.9.72) ---------- */
{
  const tmp = path.join(ROOT, 'tests', '.watch-tmp2.mjs'); fs.writeFileSync(tmp, fs.readFileSync(path.join(ROOT, 'watch-index.ts'), 'utf8'));
  const W = await import(pathToFileURL(tmp).href); fs.unlinkSync(tmp);
  /* μικρό GeoTIFF (float32, χωρίς συμπίεση): υψόμετρο, θάλασσα αρνητική, όπως μπορεί να το δίνει το EMODnet */
  const tiff = (w, h, x0, y0, res, fn) => { const nt = 9, ifd = 8, dataOff = 8 + 2 + nt * 12 + 4, scOff = dataOff + w * h * 4, tpOff = scOff + 24, buf = new ArrayBuffer(tpOff + 48), dv = new DataView(buf);
    dv.setUint16(0, 0x4949); dv.setUint16(2, 42, true); dv.setUint32(4, ifd, true); dv.setUint16(ifd, nt, true); let o = ifd + 2;
    const tag = (t, ty, c, v) => { dv.setUint16(o, t, true); dv.setUint16(o + 2, ty, true); dv.setUint32(o + 4, c, true); if (ty === 3 && c === 1) dv.setUint16(o + 8, v, true); else dv.setUint32(o + 8, v, true); o += 12; };
    tag(256, 4, 1, w); tag(257, 4, 1, h); tag(258, 3, 1, 32); tag(259, 3, 1, 1); tag(273, 4, 1, dataOff); tag(278, 4, 1, h); tag(339, 3, 1, 3); tag(33550, 12, 3, scOff); tag(33922, 12, 6, tpOff);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) dv.setFloat32(dataOff + (j * w + i) * 4, fn(i, j), true);
    [res, res, 0].forEach((v, k) => dv.setFloat64(scOff + k * 8, v, true)); [0, 0, 0, x0, y0, 0].forEach((v, k) => dv.setFloat64(tpOff + k * 8, v, true)); return buf; };
  const calls = []; let dcorr = null;
  const F = async (url) => { url = String(url); calls.push(url);
    if (url.includes('ows.emodnet-bathymetry.eu/wcs')) { const la = url.match(/subset=Lat\(([^,]+),([^)]+)\)/), lo = url.match(/subset=Long\(([^,]+),([^)]+)\)/), bb = la && lo ? [+lo[1], +la[1], +lo[2], +la[2]] : url.match(/bbox=([^&]+)/)[1].split(',').map(Number), res /* bathy-wcs2 1.14.208: δηλωμένη αλλαγή — το ψεύτικο WCS διαβάζει και το νέο αίτημα 2.0.1 (subset Lat/Long)· ίδιοι έλεγχοι */ = 1 / 960, w = Math.round((bb[2] - bb[0]) / res), h = Math.round((bb[3] - bb[1]) / res);
      /* βυθός 40 m που ανεβαίνει προς τα βόρεια (1 m ανά κελί), και μια στήλη στεριάς (υψόμετρο +12) στα δυτικά */
      return { ok: true, status: 200, arrayBuffer: async () => tiff(w, h, bb[0], bb[3], res, (i, j) => i === 0 ? 12 : -(40 - (h - 1 - j) * 1)) }; }
    if (url.includes('/rest/v1/watch_links')) return { ok: true, json: async () => [{ user_id: 'u1', lang: 'el' }] };
    if (url.includes('/rest/v1/records') && url.includes('kind=eq.settings')) return { ok: true, json: async () => dcorr ? [{ data: { 'alkyon-dcorr': dcorr } }] : [] };
    return { ok: false, status: 404, json: async () => ({}), text: async () => '' }; };
  process.env.SUPABASE_URL = 'https://x.supabase.co'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'k';
  const r1 = await W.handle(new Request('https://x/functions/v1/watch?grid=1&lat=34.70&lon=32.60'), F, RealDate.now());
  const g = await r1.json();
  check('Ρολόι: χάρτης βυθού γύρω από τη βάρκα (πλέγμα ~115 m, ±1,3 km) (1.9.72)', g.ok === 1 && g.w >= 20 && g.w <= 34 && g.h >= 20 && g.h <= 30 && g.d.length === g.w * g.h && Math.abs(g.dx - 1 / 960) < 1e-6, { w: g.w, h: g.h, n: g.d && g.d.length });
  const mid = g.d[Math.floor(g.h / 2) * g.w + Math.floor(g.w / 2)];
  check('Ρολόι: χάρτης βυθού: θάλασσα = θετικό βάθος σε μέτρα, στεριά = 0', mid > 20 && mid <= 40 && g.d[0] === 0 && g.d[g.w * (g.h - 1) + 3] === 40, { mid, land: g.d[0] });
  check('Ρολόι: χάρτης βυθού: η πρώτη γραμμή είναι η βόρεια (πιο ρηχή εδώ)', g.d[3] < g.d[g.w * (g.h - 1) + 3] && g.y0 > 34.70 && g.x0 < 32.60, { n: g.d[3], s: g.d[g.w * (g.h - 1) + 3] });
  check('Ρολόι: χάρτης βυθού: χωράει στη μνήμη του ρολογιού (< 4 KB)', JSON.stringify(g).length < 4096, JSON.stringify(g).length);
  dcorr = [[34.70, 32.60, 5, 1], [36, 30, 50, 1]];
  const r2 = await W.handle(new Request('https://x/functions/v1/watch?grid=1&lat=34.70&lon=32.60&code=ABC123'), F, RealDate.now());
  const g2 = await r2.json(); const mid2 = g2.d[Math.floor(g2.h / 2) * g2.w + Math.floor(g2.w / 2)];
  check('Ρολόι: χάρτης βυθού: μπαίνουν οι διορθώσεις βυθομέτρου του χρήστη (alkyon-dcorr)', g2.c === 1 && mid2 - mid >= 4 && mid2 - mid <= 5, { mid, mid2 });
  const corner = g2.d[g2.w * (g2.h - 1) + g2.w - 1], corner1 = g.d[g.w * (g.h - 1) + g.w - 1];
  check('Ρολόι: χάρτης βυθού: η διόρθωση σβήνει μακριά από τη μέτρηση', corner - corner1 < 4, { corner, corner1 });
  const st = fs.readFileSync(path.join(ROOT, 'v4', 'store.js'), 'utf8');
  check('Νέα: η έκδοση 1.10.3 υπάρχει στα «Τι νέο»', /\['1\.10\.3',\[T\('Ελληνικά κείμενα/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
  check('κείμενα: κανένα «τρέξε … .sql» ή «Supabase ›» στα μηνύματα του χρήστη (1.10.3)', (()=>{ const bad=[]; for (const f of fs.readdirSync(path.join(ROOT,'v4')).filter(x=>x.endsWith('.js')&&x!=='help.js')) { const s=fs.readFileSync(path.join(ROOT,'v4',f),'utf8'); if (/T\('[^']*(\.sql|Supabase ›|Edge Functions ›)/.test(s)) bad.push(f); } return bad.length===0; })());
  check('Νέα: η έκδοση 1.10.2 υπάρχει στα «Τι νέο»', /\['1\.10\.2',\[T\('Δίχτυ, παραγάδι, κλουβί από το Ημερολόγιο/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
  check('Νέα: η έκδοση 1.10.1 υπάρχει στα «Τι νέο»', /\['1\.10\.1',\[T\('Πρόγνωση το βράδυ/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
  check('πρόγνωση: βαθμός για απόψε και Έκθεση ακτής σε άλλες μέρες (1.10.1)', (()=>{ const f=fs.readFileSync(path.join(ROOT, 'v4', 'forecast-view.js'), 'utf8'), e=fs.readFileSync(path.join(ROOT, 'exposure.js'), 'utf8'); return /function nightBest\(fc,d\)/.test(f) && /nbt\?T\('Απόψε','Tonight'\)/.test(f) && /if\(d\.date>=td&&FP\(\)!=='lake'&&window\.AlkyonExposure\)/ /* 28/12 δηλωμένη αλλαγή m-dam-fc: τρόπος της σελίδας = FP() */.test(f) && /function curDir\(f,at\)/.test(e) && /function marine\(p,at,f\)/.test(e); })());
  check('Νέα: η έκδοση 1.10.0 υπάρχει στα «Τι νέο»', /\['1\.10\.0',\[T\('Ρολόι Garmin: έτοιμο για το Connect IQ Store/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
  check('Νέα: η έκδοση 1.9.99 υπάρχει στα «Τι νέο»', /\['1\.9\.99',\[T\('Πρόγνωση: το βράδυ/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
  check('πρόγνωση: το βράδυ «Απόψε: … θάλασσα» αντί για «Δεν μένει φως» (1.9.99)', (()=>{ const f=fs.readFileSync(path.join(ROOT, 'v4', 'forecast-view.js'), 'utf8'); return /function tonight\(fc,d,nh\)/.test(f) && /d\.why==='night'\)\?tonight\(fc,d,nh\)/.test(f) && /T\('Απόψε: ','Tonight: '\)\+seaWord\(/.test(f); })());   // m-fc-fix (δηλωμένη): «Απόψε: » + λέξη θάλασσας WMO (π.χ. «ήπια θάλασσα»)
  check('ρολόι: οι βραδιές καλαμαριού με σειρά ημέρας (1.9.99)', /squidEves\([^\n]*\.slice\(0, 3\)\.sort\(\(a, b\) => \(a\.date < b\.date/.test(fs.readFileSync(path.join(ROOT, 'watch-index.ts'), 'utf8')));
  check('Νέα: η έκδοση 1.9.98 υπάρχει στα «Τι νέο»', /\['1\.9\.98',\[T\('Ρολόι Garmin: νέα σελίδα Έξοδος/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
  check('Νέα: η έκδοση 1.9.97 υπάρχει στα «Τι νέο»', /\['1\.9\.97',\[T\('Ρολόι Garmin: οι κεφαλαίοι τίτλοι/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
  check('Νέα: η έκδοση 1.9.96 υπάρχει στα «Τι νέο»', /\['1\.9\.96',\[T\('Ρολόι Garmin: πιο καθαρή σελίδα Έξοδος/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
  check('Νέα: η έκδοση 1.9.95 υπάρχει στα «Τι νέο»', /\['1\.9\.95',\[T\('Ρολόι Garmin: στο «Τέλος εξόδου;»/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
  check('Νέα: η έκδοση 1.9.94 υπάρχει στα «Τι νέο»', /\['1\.9\.94',\[T\('Ρολόι Garmin: νέα ερώτηση/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
  check('Νέα: η έκδοση 1.9.93 υπάρχει στα «Τι νέο»', /\['1\.9\.93',\[T\('Ρολόι Garmin: διορθώθηκε το κλείσιμο/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
  check('Νέα: η έκδοση 1.9.92 (σχέδιο v7) υπάρχει στα «Τι νέο»', /\['1\.9\.92',\[T\('Ρολόι Garmin, σχέδιο v7/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
  check('Νέα: η έκδοση 1.9.91 υπάρχει στα «Τι νέο»', /\['1\.9\.91',\[T\('Ρολόι Garmin: μετά το ψάρι/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
  check('Νέα: η έκδοση 1.9.90 υπάρχει στα «Τι νέο»', /\['1\.9\.90',\[T\('Ρολόι Garmin: το «−1»/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
  check('Νέα: η έκδοση 1.9.89 υπάρχει στα «Τι νέο»', /\['1\.9\.89',\[T\('Ρολόι Garmin: μικρές διορθώσεις/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
  check('Νέα: η έκδοση 1.9.88 (ρολόι, σχέδιο v6) υπάρχει στα «Τι νέο»', /\['1\.9\.88',\[T\('Ρολόι Garmin, νέο σχέδιο v6/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
  check('Νέα: η έκδοση 1.9.87 (ρολόι, καθαρά γράμματα) υπάρχει στα «Τι νέο»', /\['1\.9\.87',\[T\('Ρολόι Garmin: καθαρά γράμματα/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
  check('Νέα: η έκδοση 1.9.86 (ρολόι, καθαρότερες σελίδες) υπάρχει στα «Τι νέο»', /\['1\.9\.86',\[T\('Ρολόι Garmin: πιο καθαρές οι σελίδες/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
  check('Νέα: η έκδοση 1.9.85 (ένας σταυρός στη διαλογή σημείου) υπάρχει στα «Τι νέο»', /\['1\.9\.85',\[T\('Νέα τοποθεσία από τον χάρτη/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
  check('Νέα: η έκδοση 1.9.84 (διορθώσεις σχεδίου ρολογιού) υπάρχει στα «Τι νέο»', /\['1\.9\.84',\[T\('Ρολόι Garmin, διορθώσεις στο νέο σχέδιο/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
  check('Νέα: η έκδοση 1.9.83 (νέο σχέδιο ρολογιού) υπάρχει στα «Τι νέο»', /\['1\.9\.83',\[T\('Ρολόι Garmin, νέο σχέδιο σε όλες τις σελίδες/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
  check('Νέα: η έκδοση 1.9.82 υπάρχει στα «Τι νέο»', /\['1\.9\.82',\[T\('Ρολόι Garmin, συρτή βυθού: διόρθωση/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
  check('Νέα: η έκδοση 1.9.81 υπάρχει στα «Τι νέο»', /\['1\.9\.81',\[T\('Ρολόι Garmin, «Ρίχνω»: αντίστροφη μέτρηση/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
  check('Νέα: η έκδοση 1.9.80 υπάρχει στα «Τι νέο»', /\['1\.9\.80',\[T\('Ρολόι Garmin, «Ρίχνω»: προτείνει/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
  check('Νέα: η έκδοση 1.9.79 (νέο σχέδιο στις άλλες σελίδες) υπάρχει στα «Τι νέο»', /\['1\.9\.79',\[T\('Ρολόι Garmin, νέο σχέδιο και στις άλλες σελίδες/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
  check('Νέα: η έκδοση 1.9.78 υπάρχει στα «Τι νέο»', /\['1\.9\.78',\[T\('Ρολόι Garmin: η συρτή βυθού δεν λέει «μάζεψε 1»/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
  check('Νέα: η έκδοση 1.9.76 (Ρίχνω κατευθείαν) υπάρχει στα «Τι νέο»', /\['1\.9\.76',\[T\('Ρολόι Garmin, συρτή βυθού: η «Συρτή βυθού» ανοίγει κατευθείαν/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
  check('Νέα: η έκδοση 1.9.74 (διόρθωση UP/DOWN) υπάρχει στα «Τι νέο»', /\['1\.9\.74',\[T\('Ρολόι Garmin: διόρθωση, τα UP\/DOWN/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
  check('Νέα: η έκδοση 1.9.73 (UP/DOWN = μολύβια στο ρολόι) υπάρχει στα «Τι νέο»', /\['1\.9\.73',\[T\('Ρολόι Garmin, συρτή βυθού: τα κουμπιά UP\/DOWN/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
  check('Εφαρμογή: οι διορθώσεις βυθομέτρου συγχρονίζονται (για να τις βλέπει το ρολόι)', /SETS=\[[^\]]*'alkyon-dcorr'/.test(st));
}

/* ---------- ρολόι: ψάρι με ένα πάτημα στη συρτή, αναίρεση, «Χάθηκε», είδος (1.9.75) ---------- */
{
  const tmp = path.join(ROOT, 'tests', '.watch-tmp3.mjs'); fs.writeFileSync(tmp, fs.readFileSync(path.join(ROOT, 'watch-index.ts'), 'utf8'));
  const W = await import(pathToFileURL(tmp).href); fs.unlinkSync(tmp);
  const db = new Map(), log = [];
  const bitesRows = [{ sp: 'Λουτσος', tech: 'Συρτή βυθού', w: null }, { sp: 'Λουτσος', tech: '', w: { m: 'bottom' } }, { sp: 'Σφυρίδα', tech: 'συρτή', w: null }, { sp: 'Σαργός', tech: 'Καθετή', w: null }, { sp: 'Σαργός', tech: 'Καθετή', w: null }, { sp: 'Σαργός', tech: 'Καθετή', w: null }, { sp: '', tech: 'συρτή', w: null, m: 'true' }];
  const F = async (url, opt = {}) => { url = String(url); const m = opt.method || 'GET'; log.push(m + ' ' + url);
    const res = (o, st = 200) => ({ ok: st < 300, status: st, json: async () => o, text: async () => JSON.stringify(o) });
    if (url.includes('/rest/v1/watch_links')) return res([{ user_id: 'u1', lang: 'el' }]);
    if (url.includes('/rest/v1/records')) {
      const id = (url.match(/[?&]id=eq\.([A-Za-z0-9]+)/) || [])[1];
      if (m === 'POST') { const row = JSON.parse(opt.body)[0]; if (db.has(row.id)) return res({}, 409); db.set(row.id, row); return res({}, 201); }
      if (m === 'PATCH') { const b = JSON.parse(opt.body); if (db.has(id)) db.set(id, { ...db.get(id), ...b }); return res({}, 204); }
      if (url.includes('kind=eq.bites') && url.includes('select=sp:')) return res(bitesRows);
      if (id) return res(db.has(id) ? [{ data: db.get(id).data }] : []);
      return res([]);
    }
    return res({}, 404); };
  process.env.SUPABASE_URL = 'https://x.supabase.co'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'k';
  const post = async (b) => (await W.handle(new Request('https://x/functions/v1/watch', { method: 'POST', body: JSON.stringify(b) }), F, RealDate.now())).json();
  const cid = 'c' + RealDate.now().toString(36);
  const r1 = await post({ code: 'ABC123', kind: 'fish', ts: Math.floor(RealDate.now() / 1000), tz: 120, lat: 35.06, lon: 32.4, cid, tr: { m: 'b', n: 22, bd: 24.5, cl: 1.2 } });
  check('Ρολόι: το ψάρι γράφεται με τον κωδικό του ρολογιού (για αναίρεση) (1.9.75)', r1.ok === 1 && r1.id === cid && db.has(cid), r1);
  const r1b = await post({ code: 'ABC123', kind: 'fish', ts: Math.floor(RealDate.now() / 1000), tz: 120, cid });
  check('Ρολόι: αν το ρολόι ξαναστείλει το ίδιο ψάρι, δεν κολλάει η ουρά (409 = εντάξει)', r1b.ok === 1 && db.size === 1, r1b);
  check('Ρολόι: το ψάρι της συρτής κρατά βυθό και απόσταση από τον βυθό', db.get(cid).data.wtr && db.get(cid).data.wtr.bd === 24.5 && db.get(cid).data.wtr.cl === 1.2, db.get(cid).data.wtr);
  const r2 = await post({ code: 'ABC123', kind: 'upd', cid, sp: 'Λουτσος' });
  check('Ρολόι: είδος από το ρολόι μετά το ψάρι', r2.ok === 1 && db.get(cid).data.species === 'Λουτσος' && db.get(cid).data._u > 0, db.get(cid).data);
  const r3 = await post({ code: 'ABC123', kind: 'upd', cid, miss: 1 });
  check('Ρολόι: «Χάθηκε» μετά το ψάρι → γίνεται τσίμπημα που χάθηκε', r3.ok === 1 && db.get(cid).data.miss === true && db.get(cid).data.species === '', db.get(cid).data);
  const r4 = await post({ code: 'ABC123', kind: 'undo', cid });
  check('Ρολόι: αναίρεση ψαριού → σβήνεται από το Ημερολόγιο', r4.ok === 1 && db.get(cid).deleted === true, db.get(cid));
  const r5 = await post({ code: 'ABC123', kind: 'undo', cid: '' });
  check('Ρολόι: αναίρεση χωρίς κωδικό ψαριού → σφάλμα, όχι σβήσιμο', r5.ok === 0, r5);
  const r6 = await post({ code: 'ZZZ', kind: 'undo', cid });
  check('Ρολόι: αναίρεση χωρίς σωστό κωδικό ρολογιού → όχι', r6.ok === 0, r6);
  const spots = W.trollSpots([{ sp: 'Λουτσος', tech: 'Συρτή βυθού', la: '35.06', lo: '32.40', w: { n: 22, bd: 24 } }, { sp: 'Σαργός', tech: 'Καθετή', la: '35.061', lo: '32.401' }, { sp: '', tech: 'συρτή', m: 'true', la: '35.062', lo: '32.40' }, { sp: 'Σφυρίδα', tech: 'συρτή', la: '36.5', lo: '30.0' }, { sp: 'Λουτσος', tech: 'συρτή', la: '35.07', lo: '32.41' }], 35.06, 32.40);
  check('Ρολόι: σημεία ψαριών της συρτής κοντά στη βάρκα (κοντινότερα πρώτα, χωρίς καθετή, χαμένα και μακρινά) (1.9.77)', spots.length === 2 && spots[0][0] === 35.06 && spots[0][2] === 22 && spots[0][3] === 24 && spots[1][2] === null, spots);
  const ts = W.trollSpecies(bitesRows);
  check('Ρολόι: είδη για την επιλογή: πρώτα της συρτής, μετά τα άλλα, χωρίς τα «Χάθηκε»', JSON.stringify(ts) === JSON.stringify(['Λουτσος', 'Σφυρίδα', 'Σαργός']), ts);
  const ts2 = W.trollSpecies([{ sp: 'Silver-cheeked toadfish', tech: 'συρτή' }]);
  check('Ρολόι: ολόκληρο το όνομα του είδους (όχι κομμένο στα 18) (1.9.93)', ts2[0] === 'Silver-cheeked toadfish', ts2);
}

/* ---------- ρολόι: δίχτυ / παραγάδι / κλουβί (1.10.4) ---------- */
{
  const tmp = path.join(ROOT, 'tests', '.watch-tmp4.mjs'); fs.writeFileSync(tmp, fs.readFileSync(path.join(ROOT, 'watch-index.ts'), 'utf8'));
  const W = await import(pathToFileURL(tmp).href); fs.unlinkSync(tmp);
  const db = new Map();
  const F = async (url, opt = {}) => { url = String(url); const m = opt.method || 'GET';
    const res = (o, st = 200) => ({ ok: st < 300, status: st, json: async () => o, text: async () => JSON.stringify(o) });
    if (url.includes('/rest/v1/watch_links')) return res([{ user_id: 'u1', lang: 'el' }]);
    if (url.includes('/rest/v1/records') && m === 'POST') { for (const row of JSON.parse(opt.body)) db.set(row.kind + '/' + row.id, row); return res({}, 201); }
    return res([]); };
  process.env.SUPABASE_URL = 'https://x.supabase.co'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'k';
  const post = async (b) => (await W.handle(new Request('https://x/functions/v1/watch', { method: 'POST', body: JSON.stringify(b) }), F, RealDate.now())).json();
  const now = Math.floor(RealDate.now() / 1000), gid = 'g' + now + '123';
  const r1 = await post({ code: 'ABC123', kind: 'gear', ts: now, tz: 120, gid, gt: 'net', gnm: 'Δίχτυ 1', gst: 'out', s0: now - 13 * 3600, s1: now - 12.9 * 3600, sa: [35.06, 32.4], sb: [35.062, 32.405] });
  const g1 = db.get('gear/' + gid);
  check('Ρολόι: ρίψη διχτυού → εργαλείο «Στη θάλασσα» στην εφαρμογή (1.10.4)', r1.ok === 1 && g1 && g1.data.state === 'out' && g1.data.type === 'net' && g1.data.src === 'watch' && g1.data.set.pts.length === 2 && !db.has('trips/g' + gid), g1 && g1.data);
  const r2 = await post({ code: 'ABC123', kind: 'gear', ts: now, tz: 120, gid, gt: 'net', gnm: 'Δίχτυ 1', gst: 'done', s0: now - 13 * 3600, s1: now - 12.9 * 3600, sa: [35.06, 32.4], sb: [35.062, 32.405], h0: now - 600, h1: now, ha: [35.061, 32.401], hb: [35.062, 32.404], n: 12 });
  const g2 = db.get('gear/' + gid), t2 = db.get('trips/g' + gid), b2 = db.get('bites/b' + gid);
  check('Ρολόι: ανέβασμα → εργαλείο «done», έξοδος και 12 ψάρια συνδεδεμένα (1.10.4)', r2.ok === 1 && g2.data.state === 'done' && g2.data.haul && g2.data.haul.pts.length === 2 && t2 && t2.data.count === 12 && t2.data.gear[0].id === gid && b2 && b2.data.cnt === 12 && b2.data.gear === gid && b2.data.trip === 'g' + gid && b2.data.tech === 'Δίχτυ', { g: g2 && g2.data, t: t2 && t2.data, b: b2 && b2.data });
  const r3 = await post({ code: 'ABC123', kind: 'gear', ts: now, gid: 'g' + now + '999', gt: 'trap', gst: 'done', s0: now - 3600, h0: now - 60, h1: now, n: 0 });
  check('Ρολόι: κλουβί χωρίς ψάρια → έξοδος με 0, χωρίς εγγραφή ψαριού (1.10.4)', r3.ok === 1 && db.get('trips/gg' + now + '999').data.count === 0 && !db.has('bites/bg' + now + '999') && db.get('gear/g' + now + '999').data.name === 'Κλουβί', r3);
  const r4 = await post({ code: 'ABC123', kind: 'gear', ts: now, gid: 'gx', gst: 'done', s0: now, h0: now - 7200, h1: now - 7200 });
  check('Ρολόι: ανέβασμα πριν τη ρίψη → σφάλμα (1.10.4)', r4.ok === 0 && r4.err === 'time', r4);
  const r5 = await post({ code: 'ZZZ', kind: 'gear', ts: now, gid: 'gy', gst: 'out', s0: now });
  check('Ρολόι: εργαλείο χωρίς σωστό κωδικό ρολογιού → όχι (1.10.4)', r5.ok === 0 && !db.has('gear/gy'), r5);
  // εφαρμογή: gearMerge (νέο → μπαίνει· νεότερο → αντικαθιστά· αλλαγμένο στο κινητό ή σβησμένο → μένει όπως είναι)
  const st = fs.readFileSync(path.join(ROOT, 'v4', 'store.js'), 'utf8');
  const gi = st.indexOf('function gearMerge('), src = st.slice(gi, st.indexOf('\n/*', gi));
  const mem = {}, ls = { get: (k, d) => (k in mem ? JSON.parse(mem[k]) : d), set: (k, v) => { mem[k] = JSON.stringify(v); } };
  const tombs = () => ls.get('alkyon-tomb', []), B = { emit: () => {} };
  const gm = new Function('ls', 'tombs', 'B', src + '; return gearMerge;')(ls, tombs, B);
  ls.set('alkyon-gear', { items: [{ id: 'a', src: 'watch', state: 'out', _u: 1 }, { id: 'b', src: 'watch', state: 'out', edited: true, _u: 1 }], seq: {} });
  ls.set('alkyon-tomb', [{ k: 'gear', id: 'd', u: 5 }]);
  const n = gm([{ kind: 'gear', id: 'a', data: { id: 'a', src: 'watch', state: 'done', _u: 9 } }, { kind: 'gear', id: 'b', data: { id: 'b', src: 'watch', state: 'done', _u: 9 } },
    { kind: 'gear', id: 'c', data: { id: 'c', src: 'watch', state: 'out', _u: 9 } }, { kind: 'gear', id: 'd', data: { id: 'd', src: 'watch', state: 'out', _u: 9 } }, { kind: 'bites', id: 'x', data: { id: 'x' } }]);
  const it = Object.fromEntries(ls.get('alkyon-gear').items.map(x => [x.id, x.state]));
  check('Εφαρμογή: εργαλεία από το ρολόι στα Εργαλεία· οι αλλαγές και τα σβησίματα του κινητού μένουν (1.10.4)', n === 2 && it.a === 'done' && it.b === 'out' && it.c === 'out' && !('d' in it), { n, it });
  /* m-fishctx-data (1.14.330): οι γραμμές 'gear' (και του ρολογιού) μπαίνουν ως εγγραφές (KINDS) και το gearSync τις περνά στα Εργαλεία με τους ίδιους κανόνες (tests/unit/m-fishctx-data.test.mjs) */
  check('Εφαρμογή: οι γραμμές gear του ρολογιού μπαίνουν ως εγγραφές και περνούν στα Εργαλεία στον συγχρονισμό (1.10.4 → 1.14.330)', /var KINDS=\['spots','trips','bites','tackle','vessels','gear'(,'stock')?\]/.test(st) && /if\(B\.gearSync\) B\.gearSync\(\);/.test(st));
  check('Νέα: η έκδοση 1.10.4 υπάρχει στα «Τι νέο»', /\['1\.10\.4',\[T\('Ρολόι Garmin: δίχτυ/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
}

/* ---------- 1.10.5: κάρτα, θέση από χάρτη ---------- */
{
  const cards = fs.readFileSync(path.join(ROOT, 'v4', 'cards.js'), 'utf8'), gv = fs.readFileSync(path.join(ROOT, 'v4', 'gear-view.js'), 'utf8'), mv = fs.readFileSync(path.join(ROOT, 'v4', 'map-view.js'), 'utf8');
  check('Κάρτα: το κείμενο δεν βγαίνει ποτέ από το κουτί (κόβεται με «…») (1.10.5)', /x\.measureText\(s\+'…'\)\.width>maxW/.test(cards));
  check('Κάρτα: «Κύριο είδος» = ένα είδος (+N), όχι λίστα με διπλά (1.10.5)', /spMore:ks\.length-1/.test(cards) && /t\.spMore>0\?' \+'\+t\.spMore/.test(cards));
  check('Χάρτης: διαλογή σημείου με «Άκυρο» ξανανοίγει τη φόρμα (onCancel) (1.10.5)', /if\(!ok&&q\.o\.onCancel\)/.test(mv));
  check('Εργαλεία: θέση από τον χάρτη, «Εδώ» και διόρθωση σημείου (1.10.5)', /B\.mapPick\(\{[^\n]*Πού ήταν το εργαλείο;[^\n]*onCancel:reopen/.test(gv) && /Διόρθωση σημείου/.test(gv) && /bHere=/.test(gv));
  check('Νέα: η έκδοση 1.10.5 υπάρχει στα «Τι νέο»', /\['1\.10\.5',\[T\('Δίχτυ, παραγάδι, κλουβί στα Εργαλεία/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
}

/* ---------- 1.10.6: ειδοποιήσεις σε μία γλώσσα, ελληνικά ονόματα, χάρτης ---------- */
{
  const ctx = {}; ctx.globalThis = ctx; ctx.self = ctx;
  new Function('self', fs.readFileSync(path.join(ROOT, 'v4', 'notif-i18n.js'), 'utf8').replace('(typeof self!=="undefined"?self:globalThis)', '(self)'))(ctx);
  const tr = ctx.AlkNotifTr, GR = /[Ͱ-Ͽἀ-῿]/;
  const a = tr('🎣 Αύριο καλή μέρα · Map point', 'en'), b = tr('Αύριο Τρί 10/11 · δείκτης 71 · καλύτερη ώρα 05:00–07:00\nΝέα σελήνη, πίεση πέφτει αργά, ΝΑ 1 Bft, κύμα 0,2 m, νερό 22°C', 'en');
  const c = tr('📉 Ξεκίνησε κάθοδος πίεσης · Η θέση μου', 'en'), d = tr('Πέρασε η κορυφή (1026,6 hPa στις 19:00), η πίεση άρχισε να πέφτει.', 'en');
  check('Ειδοποιήσεις: ελληνική ειδοποίηση σε αγγλική εφαρμογή → όλη στα αγγλικά (1.10.6)', [a, b, c, d].every(x => !GR.test(x)) && a === '🎣 Good day tomorrow · Map point' && /score 71 · best time 05:00–07:00/.test(b) && /waves 0\.2 m/.test(b), [a, b, c, d]);
  const e = tr('📈 Pressure started rising · Map point', 'el'), f = tr('Tomorrow Tue 10/11 · score 72 · best time 16:00–18:00', 'el');
  check('Ειδοποιήσεις: αγγλική ειδοποίηση σε ελληνική εφαρμογή → ελληνικά (1.10.6)', e === '📈 Ξεκίνησε άνοδος πίεσης · Σημείο χάρτη' && f === 'Αύριο Τρί 10/11 · δείκτης 72 · καλύτερη ώρα 16:00–18:00', [e, f]);
  const av = fs.readFileSync(path.join(ROOT, 'v4', 'alerts-view.js'), 'utf8'), sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  check('Ειδοποιήσεις: μετάφραση στη λίστα και στην ειδοποίηση του κινητού (1.10.6)', /txt=NT\(x\.full/.test(av) && /function ibTitle\(t\)\{ t=NT\(t\);/.test(av) && /importScripts\('v4\/notif-i18n\.js'\)/.test(sw) && /title: NT\(m\.title/.test(sw));
  const w = { LANG: 'el' }; new Function('window', fs.readFileSync(path.join(ROOT, 'v4', 'data-el.js'), 'utf8'))(w);
  const dn = w.dataName, got = ['Dusky grouper', 'Common dentex', 'Grey triggerfish', 'Goldblotch grouper', 'Rocks / reef', 'Spot', 'Map point', 'Longline 17', 'Dogtooth grouper, Red porgy', 'Λαβράκι', 'Totis net 1'].map(dn);
  check('Ελληνικά ονόματα για δεδομένα στα αγγλικά (Ροφός, Συναγρίδα, Γουρουνόψαρο, Στήρα…) (1.10.6)', JSON.stringify(got) === JSON.stringify(['Ροφός', 'Συναγρίδα', 'Γουρουνόψαρο', 'Στήρα', 'Βράχια / ύφαλος', 'Σημείο', 'Σημείο χάρτη', 'Παραγάδι 17', 'Ασπρόβλαχος, Φαγκρί', 'Λαβράκι', 'Totis net 1']), got);
  const w2 = { LANG: 'en' }; new Function('window', fs.readFileSync(path.join(ROOT, 'v4', 'data-el.js'), 'utf8'))(w2);
  check('Στα αγγλικά τα ονόματα δεν αλλάζουν (1.10.6)', !w2.dataName, Object.keys(w2));
  const mv = fs.readFileSync(path.join(ROOT, 'v4', 'map-view.js'), 'utf8'), fv = fs.readFileSync(path.join(ROOT, 'v4', 'forecast-view.js'), 'utf8'), lv = fs.readFileSync(path.join(ROOT, 'v4', 'log-view.js'), 'utf8'), cv = fs.readFileSync(path.join(ROOT, 'v4', 'community-view.js'), 'utf8'), css = fs.readFileSync(path.join(ROOT, 'v4', 'polish.css'), 'utf8') + fs.readFileSync(path.join(ROOT, 'v4', 'app.css'), 'utf8');
  check('Χάρτης: διαδρομή με σημεία (+ Σημείο, Αναίρεση) (1.10.6)', /if\(o\.line\)\{ q\.pts=/.test(mv) && /q\.o\.onLine\(lp\)/.test(mv));
  check('Χάρτης: το ✕ γυρίζει εκεί που ήσουν (1.10.6)', /back:o\.back\|\|from\(\)/.test(mv) && /var b=revBack; revBack=null; revClear\(\); if\(b&&/.test(mv));
  check('Πρόγνωση: τη νύχτα το «Γιατί αυτός ο βαθμός» με τις ώρες της νύχτας (1.10.6)', /reasons\(d,tn\?nightHours\(fc,d\):null\)/.test(fv) && /function nightHours\(fc,d\)/.test(fv));
  check('Πρόγνωση: μετρημένη πίεση σε τοπική ώρα, όχι «Z» (1.10.6)', !/slice\(11,16\)\+'Z, '/.test(fv));
  check('Ημερολόγιο: σύνολο εξόδων με ψάρια από τις εγγραφές και ώρες με δεκαδικό (1.10.6)', /n=B\.tripFish\.total\(a\)/.test(lv) && /B\.num\(tot,tot>0&&tot<10\?1:0\)/.test(lv));
  check('Κοινότητα: τίτλος = το πιο βαρύ ψάρι (1.10.6)', /species:M\.species/.test(cv) && /function mainOf\(\)/.test(cv));
  check('Εμφάνιση: τίτλος αριστερά, χωρίς γραμμή πάνω από τα κουμπιά των ειδοποιήσεων, Σωσμένα με σωστή σειρά (1.10.6)', /\.top>:first-child:last-child\{margin-left:0/.test(css) && /\.list \.li\.ibrow:has\(\+ \.ibacts\)\{border-bottom:0\}/.test(css) && /noSaved\?null:filters\(\)/.test(cv));
  check('Νέα: η έκδοση 1.10.6 υπάρχει στα «Τι νέο»', /\['1\.10\.6',\[T\('Ειδοποιήσεις στη γλώσσα της εφαρμογής/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
}

/* ---------- 1.10.7: νέες τοποθεσίες χωρίς ειδοποιήσεις, 🔔 ανά τοποθεσία ---------- */
{
  const fv = fs.readFileSync(path.join(ROOT, 'v4', 'forecast-view.js'), 'utf8'), av = fs.readFileSync(path.join(ROOT, 'v4', 'alerts-view.js'), 'utf8');
  check('Τοποθεσίες: νέα περιοχή (αναζήτηση/χάρτης) μπαίνει χωρίς ειδοποιήσεις (1.10.7)', /function addPlace[\s\S]{0,200}watch:false\}/.test(fv) && !/function addPlace[\s\S]{0,200}watch:true\}/.test(fv));
  check('Τοποθεσίες: 🔔 ανοίγει/κλείνει τις ειδοποιήσεις και ενημερώνει τον server (1.10.7)', /x\.watch=x\.watch===false; on=x\.watch;/.test(fv) && /B\.pushSync\(\)/.test(fv));
  check('Τοποθεσίες: τα «Map point» κλείνουν μία φορά αυτόματα (1.10.7)', /alkyon-mpfix2/.test(av));
  check('Νέα: η έκδοση 1.10.7 υπάρχει στα «Τι νέο»', /\['1\.10\.7',\[T\('Ειδοποιήσεις μόνο για όσες τοποθεσίες θέλεις/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
}

/* ---------- 1.10.8 ---------- */
check('Νέα: η έκδοση 1.10.8 υπάρχει στα «Τι νέο»', /\['1\.10\.8',\[T\('Ρολόι Garmin: στο «Τέλος εξόδου;»/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));

/* ---------- 1.10.9: ρολόι — θερμοκρασία νερού και τάση πίεσης ---------- */
{
  const wi = fs.readFileSync(path.join(ROOT, 'watch-index.ts'), 'utf8');
  check('Ρολόι: η πρόγνωση στέλνει θερμοκρασία νερού (wt) και αλλαγή πίεσης 3 ωρών (pd) (1.10.9)', /now: \{ s: cur\.s, b: cur\.b, v: cur\.v, p: cur\.p, wt, pd \}/.test(wi) && /pd = r1\(hc\.pres - h3\.pres\)/.test(wi) && /wt = r1\(hc\.sst\)/.test(wi));
  check('Νέα: η έκδοση 1.10.9 υπάρχει στα «Τι νέο»', /\['1\.10\.9',\[T\('Ρολόι Garmin: μεγαλύτερα γράμματα/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
}

/* ---------- 1.10.10: ρολόι — ελληνικά ονόματα ειδών και σημείων ---------- */
{
  /* 1.14.83: τα ονόματα μπαίνουν στη function κατά το χτίσιμο (watch-edge-index.ts), όχι από το GitHub την ώρα που τρέχει */
  const tmp = path.join(ROOT, 'tests', '.watch-tmp5.mjs'); fs.writeFileSync(tmp, fs.readFileSync(path.join(ROOT, 'watch-edge-index.ts'), 'utf8'));
  const W = await import(pathToFileURL(tmp).href); fs.unlinkSync(tmp);
  const F = async (u) => { throw new Error('no network expected: ' + u); };
  const M = await W.elNames(F, RealDate.now());
  check('Ρολόι (1.14.83): το bundle έχει μέσα το forecast.js (χωρίς λήψη από το GitHub)', !!(await W.loadPF(F, RealDate.now())).getForecast);
  const got = ['Dusky grouper', 'Map point', 'Λαβράκι', 'Longline 3', 'Totis net'].map(n => W.elName(M, n));
  check('Ρολόι: είδη και σημεία στα ελληνικά (Ροφός, Σημείο χάρτη, Παραγάδι 3), τα ελληνικά μένουν (1.10.10)', JSON.stringify(got) === JSON.stringify(['Ροφός', 'Σημείο χάρτη', 'Λαβράκι', 'Παραγάδι 3', 'Totis net']), got);
  const wi = fs.readFileSync(path.join(ROOT, 'watch-index.ts'), 'utf8');
  check('Ρολόι: η τιμή του είδους μένει όπως στο ημερολόγιο, αλλάζει μόνο η ετικέτα (tspl) (1.10.10)', /o = \{ \.\.\.o, tspl \}/.test(wi) && /if \(tsp\.length\) o = \{ \.\.\.o, tsp \};/.test(wi));
  check('Νέα: η έκδοση 1.10.10 υπάρχει στα «Τι νέο»', /\['1\.10\.10',\[T\('Ρολόι Garmin: είδη και σημεία στα ελληνικά/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
}

/* ---------- 1.10.12: αρχεία βυθομέτρου (Lowrance sl2/sl3, NMEA 0183, CSV) ---------- */
{
  const req = (await import('node:module')).createRequire(import.meta.url);
  const P = req(path.join(ROOT, 'v4', 'sounder-parse.js'));
  const R = 6356752.3142, lat = 34.70123, lon = 33.04567;
  const X = Math.round(lon * Math.PI / 180 * R), Y = Math.round(R * Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)));
  function mk(kind, n) { const hs = kind === 'sl3' ? 168 : 144, F = kind === 'sl3' ? { sz: 8, ch: 12, hw: 40, d: 48, wt: 88, x: 92, y: 96, ms: 124 } : { sz: 28, ch: 32, hw: 60, d: 64, wt: 104, x: 108, y: 112, ms: 140 };
    const buf = new ArrayBuffer(8 + n * hs), dv = new DataView(buf); dv.setUint16(0, kind === 'sl3' ? 3 : 2, true);
    for (let i = 0; i < n; i++) { const o = 8 + i * hs; dv.setUint16(o + F.sz, hs, true); dv.setUint16(o + F.ch, i % 3 === 2 ? 5 : 0, true); dv.setFloat32(o + F.d, (30 + i) / 0.3048, true); dv.setFloat32(o + F.wt, 21.5, true);
      dv.setInt32(o + F.x, X + i * 20, true); dv.setInt32(o + F.y, Y, true); dv.setUint32(o + F.hw, 1794300000, true); dv.setUint32(o + F.ms, i * 1000, true); }
    return buf; }
  for (const k of ['sl2', 'sl3']) {
    const r = P.parse('trip.' + k, mk(k, 6)), p = r.pts;
    check('Βυθόμετρο: ' + k + ' (Lowrance) — θέση, βάθος σε m, θερμοκρασία, ώρα, χωρίς πλαϊνά κανάλια (1.10.12)', r.kind === k && p.length === 4 && Math.abs(p[0].lat - lat) < 1e-4 && Math.abs(p[0].lon - lon) < 1e-4 && Math.abs(p[0].d - 30) < 0.01 && Math.abs(p[1].d - 31) < 0.01 && Math.abs(p[0].wt - 21.5) < 0.01 && p[1].t === 1794300001000, p.slice(0, 2));
  }
  const nm = '$GPRMC,083000,A,3442.071,N,03302.500,E,3.1,90,101126,,*00\n$SDDPT,42.5,0.4*00\n$IIMTW,19.4,C*00\n$GPGGA,083001,3442.080,N,03302.510,E,1,8,1,0,M,0,M,,*00\n$SDDBT,140.0,f,42.7,M,23.3,F*00\n$SDDBT,,f,,M,,F*00\n';
  const pn = P.parse('log.nmea', new TextEncoder().encode(nm).buffer).pts;
  check('Βυθόμετρο: καταγραφή NMEA 0183 (DPT με offset, DBT, MTW, θέση RMC/GGA) (1.10.12)', pn.length === 2 && Math.abs(pn[0].d - 42.9) < 0.01 && Math.abs(pn[1].d - 42.7) < 0.01 && Math.abs(pn[0].lat - 34.701183) < 1e-5 && pn[1].wt === 19.4 && pn[0].t === Date.UTC(2026, 10, 10, 8, 30, 0), pn);
  const pc = P.parse('deeper.csv', new TextEncoder().encode('latitude;longitude;depth (ft);time\n34,7;33,04;100;2026-11-10T08:00:00Z\n0;0;5;x\n').buffer).pts;
  check('Βυθόμετρο: CSV με «;», δεκαδικό κόμμα και πόδια (1.10.12)', pc.length === 1 && Math.abs(pc[0].d - 30.48) < 0.01 && pc[0].lat === 34.7, pc);
  check('Νέα: η έκδοση 1.10.12 υπάρχει στα «Τι νέο»', /\['1\.10\.12',\[T\('Βυθόμετρο στην εφαρμογή/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
}

/* ---------- 1.10.13: Humminbird (.DAT + .SON) και Garmin (.RSD) ---------- */
{
  const req = (await import('node:module')).createRequire(import.meta.url);
  const P = req(path.join(ROOT, 'v4', 'sounder-parse.js'));
  const lat = 34.70123, lon = 33.04567;
  /* Humminbird: Mercator με ελλειψοειδές 1924 (αντίστροφο του τύπου του PyHum / PING-Mapper) */
  const hy = Math.round(6378388 * Math.log(Math.tan((Math.atan(Math.tan(lat * Math.PI / 180) / 1.0067642927) + Math.PI / 2) / 2))), hx = Math.round(lon * Math.PI / 180 * 6378388);
  const son = []; const be = (v) => [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255];
  for (let i = 0; i < 4; i++) { const data = new Array(10).fill(i === 1 ? 0x21 : 7);
    son.push(0xC0, 0xDE, 0xAB, 0x21, 128, ...be(i), 129, ...be(i * 1000), 130, ...be(hx + i * 30), 131, ...be(hy), 132, 0, 0, 0, 0, 135, ...be(425 + i * 10), 80, 0, 146, ...be(200000), 160, ...be(data.length), 0x21, ...data); }
  const dat = new Uint8Array(64); new DataView(dat.buffer).setUint32(20, 1794300000, false);
  const r = P.parseMany([{ name: 'R00012.DAT', buf: dat.buffer }, { name: 'B000.SON', buf: new Uint8Array(son).buffer }]), p = r.pts;
  check('Βυθόμετρο: Humminbird .SON + .DAT — θέση, βάθος (δέκατα m), ώρα από το .DAT (1.10.13)', r.kind === 'hdat+son' && p.length === 4 && Math.abs(p[0].lat - lat) < 2e-5 && Math.abs(p[0].lon - lon) < 2e-5 && p[0].d === 42.5 && p[3].d === 45.5 && p[2].t === 1794300002000, p.slice(0, 2));
  const { mkRsd } = await import(pathToFileURL(path.join(ROOT, 'tests', 'mkrsd.mjs')).href);
  const R = [{ lat, lon, d: 42.503, wt: 21.3 }, { lat: 34.7013, lon: 33.0458, d: 43.117, wt: 21.3 }, { lat: 34.7014, lon: 33.05, d: 7.251, wt: 20 }];
  const g1 = P.parse('Sonar000.RSD', mkRsd(R, true)).pts, g2 = P.parse('Sonar001.rsd', mkRsd(R, false)).pts;
  check('Βυθόμετρο: Garmin .RSD — θέση, βάθος (mm, zig-zag ή απλό varint), θερμοκρασία (1.10.13)', g1.length === 3 && g2.length === 3 && Math.abs(g1[0].lat - lat) < 1e-6 && Math.abs(g1[0].lon - lon) < 1e-6 && g1.map(x => x.d).join() === '42.503,43.117,7.251' && g2.map(x => x.d).join() === '42.503,43.117,7.251' && g1[0].wt === 21.3, [g1, g2]);
  check('Νέα: η έκδοση 1.10.13 υπάρχει στα «Τι νέο»', /\['1\.10\.13',\[T\('Βυθόμετρο: και αρχεία Garmin/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
}

/* ---------- 1.11.0: Ελλάδα — χώρα από τη θέση, απαγορευμένες περιοχές ---------- */
{
  const core = fs.readFileSync(path.join(ROOT, 'v4', 'core.js'), 'utf8'), i = core.indexOf('window.AK.region=function'), j = core.indexOf('/* η χώρα του χρήστη');
  const R = new Function('window', core.slice(i, j) + '; return window.AK.region;')({ AK: {} });
  const T = { 'Πειραιάς': [37.94, 23.64, 'gr'], 'Κέρκυρα': [39.62, 19.92, 'gr'], 'Ρόδος': [36.43, 28.22, 'gr'], 'Κως': [36.89, 27.29, 'gr'], 'Μυτιλήνη': [39.1, 26.55, 'gr'], 'Χίος': [38.37, 26.14, 'gr'], 'Καστελλόριζο': [36.15, 29.59, 'gr'], 'Λεμεσός': [34.67, 33.04, 'cy'], 'Σμύρνη': [38.42, 27.13, null], 'Αλικαρνασσός': [37.03, 27.43, null], 'Τσεσμέ': [38.32, 26.30, null], 'Κας': [36.2, 29.64, null], 'Δάτσα': [36.73, 27.68, null], 'Ρώμη': [41.9, 12.5, null] };
  const bad = Object.keys(T).filter(k => R(T[k][0], T[k][1]) !== T[k][2]);
  check('Χώρα από τη θέση: Ελλάδα (και νησιά απέναντι από την Τουρκία), Κύπρος, όχι τα τουρκικά παράλια (1.11.0)', !bad.length, bad);
  const zs = fs.readFileSync(path.join(ROOT, 'zones-gr.js'), 'utf8'); const W = {}; new Function('window', zs)(W);
  check('Ελλάδα: θαλάσσιες περιοχές χωρίς ψάρεμα (Γυάρος, Αλόννησος, Ζάκυνθος) για τις ειδοποιήσεις (1.11.0, 1.11.2)', Array.isArray(W.ZONES_GR) && W.ZONES_GR.length >= 15 && W.ZONES_GR.some(z => /Γυάρου/.test(z.n)) && W.ZONES_GR.some(z => /Αλοννήσου|Πιπέρι/.test(z.n)) && W.ZONES_GR.some(z => /Ζακύνθου/.test(z.n)) && W.ZONES_GR.every(z => z.p && z.n && !/\([A-Za-zÓó]/.test(z.n)), W.ZONES_GR && W.ZONES_GR.map(z => z.n));
  const gc = fs.readFileSync(path.join(ROOT, 'v4', 'guide-core.js'), 'utf8') + fs.readFileSync(path.join(ROOT, 'laws-local.js'), 'utf8');   /* 1.14.129: τα κείμενα των νόμων είναι στο laws-local.js */
  check('Οδηγός › Νόμοι: και για την Ελλάδα (5 kg, ψαροντούφεκο, Μάιος, ελάχιστα μεγέθη ΕΕ) (1.11.0)', /function renderLawGR/.test(gc) && /Έως 5 kg ψάρια ή κεφαλόποδα/.test(gc) && /Όχι τον Μάιο/.test(gc) && /'Sparus aurata':23/.test(gc));
  check('Νέα: η έκδοση 1.11.0 υπάρχει στα «Τι νέο»', /\['1\.11\.0',\[T\('Το Alkyon και για την Ελλάδα/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
}

/* ---------- 1.11.1: σταθμοί ανέμου και για την Ελλάδα (METAR) ---------- */
{
  const sa = fs.readFileSync(path.join(ROOT, 'smart-api-index.ts'), 'utf8');
  check('Σταθμοί: METAR ελληνικών αεροδρομίων (πλαίσιο Ελλάδας, μόνο LG…), μαζί με Κύπρο και DoM (1.11.1)', /bbox=\$\{GR_BBOX\}/.test(sa) && /\^LG/.test(sa) && /Promise\.allSettled\(\[metar\(\), dom\(\), metarGR\(\)\]\)/.test(sa));
  check('Νέα: η έκδοση 1.11.1 υπάρχει στα «Τι νέο»', /\['1\.11\.1',\[T\('Σταθμοί ανέμου/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
}

/* ---------- 1.11.2: Navigator για όλη την Ελλάδα ---------- */
{
  const nv = JSON.parse(fs.readFileSync(path.join(ROOT, 'navigator-mpa.json'), 'utf8')), gr = nv.f.filter(x => x.c === 'Greece');
  const lat = x => { const s = JSON.stringify(x.g).match(/\[(\d+\.\d+),/); return s ? +s[1] : 0; };
  check('Χάρτης: προστατευόμενες περιοχές σε όλη την Ελλάδα, και βόρειο Αιγαίο / Ιόνιο (Καβάλα–Θάσος) (1.11.2)', gr.length >= 250 && /* 1.12.8: χωρίς τις περιοχές της στεριάς */  gr.some(x => x.i === 'AIGRC277') && gr.filter(x => lat(x) > 39.5).length >= 40, gr.length);
  check('Νέα: η έκδοση 1.11.2 υπάρχει στα «Τι νέο»', /\['1\.11\.2',\[T\('Προστατευόμενες περιοχές σε όλη την Ελλάδα/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
}

/* ---------- σκοτάδι για καλαμάρι ---------- */
{
  const dw = d => { const s = PF.sunMoon(d, 35.04, 32.42, 120); return PF.darkWin(d, s.set, s.rise, 35.04, 32.42, 120); };
  const nw = dw('2026-11-09'), fq = dw('2026-11-16'), fm = dw('2026-11-24');
  check('σκοτάδι: νέα σελήνη → από το σούρουπο ως το πρωί', nw && nw.why === 'dawn' && nw.s < 18 * 60, nw);
  check('σκοτάδι: πρώτο τέταρτο → αρχίζει όταν δύσει η σελήνη (αργά το βράδυ)', fq && fq.s > 21 * 60, fq);
  check('σκοτάδι: πανσέληνος → καθόλου', fm === null, fm);
  check('σκοτάδι: κείμενο', PF.darkTxt({ s: 1040, e: 1800, why: 'dawn' }) === 'σκοτάδι 17:20 ως το πρωί' && PF.darkTxt({ s: 1360, e: 1530, why: 'moon' }) === 'σκοτάδι 22:40–01:30 (βγαίνει το φεγγάρι)', 0);
}

/* ---------- 1.11.3: Navigator για όλο τον κόσμο ---------- */
{
  const dir = path.join(ROOT, 'nav'), idx = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8'));
  const names = fs.readdirSync(dir).filter(n => /^w_.*\.json$/.test(n));
  let n = 0, own = 0, big = 0, ids = new Set();
  for (const nm of names) { const st = fs.statSync(path.join(dir, nm)); if (st.size > 900000) big++; const j = JSON.parse(fs.readFileSync(path.join(dir, nm), 'utf8')); for (const f of j.f) { n++; ids.add(f.i); if (f.c === 'Cyprus' || f.c === 'Greece') own++; } }
  check('Κόσμος: περιοχές Navigator σε κομμάτια 10° (index = αρχεία) (1.11.3)', names.length === Object.keys(idx.t).length && names.length >= 200 && ids.size >= 4000, [names.length, ids.size]);
  check('Κόσμος: χωρίς Κύπρο/Ελλάδα (έχουν δικά τους αρχεία) και κανένα κομμάτι πάνω από 900 KB (1.11.3)', own === 0 && big === 0, [own, big]);
  const { tilesOf, worldWanted } = await import(pathToFileURL(path.join(ROOT, 'tools', 'nav_world.mjs')).href);
  check('Κόσμος: περιοχή που περνά τη γραμμή των 10° μπαίνει και στα δύο κομμάτια (1.11.3)', JSON.stringify(tilesOf([19.5, -81, 20.5, -80.5])) === JSON.stringify(['10_-90', '20_-90']), tilesOf([19.5, -81, 20.5, -80.5]));
  check('Κόσμος: μόνο LFP 4–5, όχι Κύπρος/Ελλάδα, όχι κατηγορία 9 (1.11.3)', worldWanted({ country: 'Australia', lfp: 5, category_id: 1 }) && !worldWanted({ country: 'Greece', lfp: 5, category_id: 1 }) && !worldWanted({ country: 'Australia', lfp: 3, category_id: 1 }) && !worldWanted({ country: 'Australia', lfp: 5, category_id: 9 }));
  const mv = fs.readFileSync(path.join(ROOT, 'v4', 'map-view.js'), 'utf8');
  check('Χάρτης: ένα κουμπί «Απαγόρευση» για όλες τις χώρες (1.11.3)', /viewReg\(\)==='cy'\?T\('Τμήμα Αλιείας'/.test(mv) && /ZONES_GR/.test(mv));
  check('Νέα: η έκδοση 1.11.3 υπάρχει στα «Τι νέο»', /\['1\.11\.3',\[T\('Απαγορεύσεις ψαρέματος σε όλο τον κόσμο/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
}

/* ---------- 1.11.4: πάτημα σε περιοχή, περιοχές της στεριάς ---------- */
{
  const nj = fs.readFileSync(path.join(ROOT, 'navigator.js'), 'utf8'), mv = fs.readFileSync(path.join(ROOT, 'v4', 'map-view.js'), 'utf8');
  const nv = JSON.parse(fs.readFileSync(path.join(ROOT, 'navigator-mpa.json'), 'utf8'));
  check('Χάρτης: απλό πάτημα σε περιοχή του Navigator ανοίγει τις πληροφορίες, και στο «Σε αυτό το σημείο» (1.11.4)', /map\.on\('click',function\(e\)\{ if\(!on\|\|!DATA/.test(nj) && /window\.AlkyonNavInfo\?window\.AlkyonNavInfo\(lat,lon\)/.test(mv));
  check('Navigator: % θάλασσας σε κάθε περιοχή, οι περιοχές σχεδόν όλες στη στεριά κρύβονται (εκτός αν απαγορεύουν το ψάρεμα) (1.11.4)', nv.f.every(f => typeof f.pm === 'number') && /f\.pm<5&&sev\(f\)<2/.test(nj) && !nv.f.some(f => /^GF_/.test(f.n)));   // 1.12.8: οι περιοχές της στεριάς βγαίνουν πια από το αρχείο (tools/nav_clip.py)
  const { relevant } = await import(pathToFileURL(path.join(ROOT, 'tools', 'nav_world.mjs')).href);
  check('Κόσμος: ίδιος κανόνας για τη στεριά, και κρύβονται όσα δεν αφορούν ψάρεμα (1.11.4)', !relevant({ rf: 2, pm: 1 }) && relevant({ rf: 1, pm: 1 }) && relevant({ rf: 2, pm: 50 }) && !relevant({ rf: 0, hl: 0, pm: 80 }) && relevant({ rf: 0, an: 1 }));
  check('Χάρτης: χωρίς το EMODnet «Προστατευόμενες» (1.11.4)', !/tile\('mpa'/.test(mv) && !/emodnet-humanactivities/.test(mv));
  const ny = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'navigator-sync.yml'), 'utf8');
  check('Navigator: αλλαγή σε περιοχή της Κύπρου ανοίγει θέμα στο GitHub για έλεγχο του zones.js (1.11.4)', /noteCy\(nf/.test(fs.readFileSync(path.join(ROOT, 'navigator-sync.mjs'), 'utf8')) && /gh issue create/.test(ny) && /issues: write/.test(ny));
  check('Νέα: η έκδοση 1.11.4 υπάρχει στα «Τι νέο»', /\['1\.11\.4',\[T\('Χάρτης: πάτα πάνω σε περιοχή/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
}

/* ---------- 1.11.5: νόμοι ανά χώρα ---------- */
{
  const W = {}; new Function('window', fs.readFileSync(path.join(ROOT, 'laws-world.js'), 'utf8'))(W);
  const L = W.ALKYON_LAWS, ks = Object.keys(L || {});
  check('Νόμοι: κάθε χώρα έχει ημερομηνία ελέγχου, επίσημες σελίδες και έκτακτη ανάγκη (1.11.5)', ks.length >= 6 && ks.every(k => /^\d{4}-\d\d-\d\d$/.test(L[k].ck) && L[k].off && L[k].off.length && L[k].sos && L[k].off.every(o => /^https:\/\//.test(o[0]))), ks);
  check('Νόμοι: κάθε κάρτα έχει ελληνικά και αγγλικά (1.11.5)', ks.every(k => L[k].cards.every(c => c.t.length === 2 && c.i.every(x => x.length === 2 && x[0] && x[1]))));
  check('Νόμοι: Κροατία, Σλοβενία, Ισπανία με ελεγμένη περίληψη· κοινοί κανόνες ΕΕ (1.11.5)', ['hr', 'si', 'es'].every(k => L[k].cards.length >= 2 && !L[k].part) && W.ALKYON_LAWS_EU && W.ALKYON_LAWS_EU.i.length >= 3);
  check('Νόμοι: η προειδοποίηση «Πάντα να ελέγχεις τις επίσημες σελίδες» σε κάθε χώρα (1.11.5)', /Πάντα να ελέγχεις τις επίσημες σελίδες και τους ισχύοντες κανονισμούς/.test(fs.readFileSync(path.join(ROOT, 'v4', 'guide-core.js'), 'utf8')));
  check('Νέα: η έκδοση 1.11.5 υπάρχει στα «Τι νέο»', /\['1\.11\.5',\[T\('Οδηγός › Νόμοι για κάθε χώρα/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
}

/* ---------- 1.11.6: παράθυρο τσιμπήματος ---------- */
{
  const bw = fs.readFileSync(path.join(ROOT, 'v4', 'bitewin.js'), 'utf8'), ix = fs.readFileSync(path.join(ROOT, 'v4', 'index.html'), 'utf8'), sw = fs.readFileSync(path.join(ROOT, 'v4', 'sw.js'), 'utf8');
  check('Παράθυρο τσιμπήματος: φορτώνει στην εφαρμογή και offline (1.11.6)', /<script src="bitewin\.js"><\/script>/.test(ix) && /'bitewin\.js'/.test(sw));
  check('Παράθυρο τσιμπήματος: ελέγχει άνεμο, πίεση, παλίρροια, ρεύμα, κύμα, ήλιο, σελήνη (1.11.6)', ['wind-turn', 'press-fall', 'tide-turn', 'cur-turn', 'wave-up', 'sunset', 'moonrise', 'solunar-end'].every(k => bw.includes("'" + k + "'")));
  check('Νέα: η έκδοση 1.11.8 υπάρχει στα «Τι νέο»', /\['1\.11\.8',\[T\('Ώρες που τσιμπούσαν: το κουμπί/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')) && /'solunar-start'/.test(bw));
  check('Νέα: η έκδοση 1.11.7 υπάρχει στα «Τι νέο»', /\['1\.11\.7',\[T\('Ώρες που τσιμπούσαν: μόλις γράψεις/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
  check('Νέα: η έκδοση 1.11.6 υπάρχει στα «Τι νέο»', /\['1\.11\.6',\[T\('Ώρες που τσιμπούσαν/.test(fs.readFileSync(path.join(ROOT, 'v4', 'help.js'), 'utf8')));
}

/* ---------- υγεία του server (βήμα 9) ---------- */
NOW = RealDate.parse('2026-11-09T07:00:00Z');
{
  const store = {}, subs = [SUB([{ lat: 35.04, lon: 32.42, name: 'Λατσί', squid: 'on' }])];
  const w1 = world({ subs, meteoFail: true, store }); await go(w1, true);
  const hb = store['backups/_system/heartbeat.json'];
  check('υγεία: γράφει heartbeat σε κάθε εκτέλεση', hb && hb.at === new RealDate(NOW).toISOString(), hb);
  check('υγεία: ένα σφάλμα μόνο του δεν στέλνει Telegram', w1.tgSent.length === 0, w1.tgSent);
  NOW += 5 * 60000; const w2 = world({ subs, meteoFail: true, store }); await go(w2, true);
  check('υγεία: 2 συνεχόμενα σφάλματα → Telegram στους διαχειριστές', w2.tgSent.length === 1 && w2.tgSent[0].chat_id === 99 && /squid fc/.test(w2.tgSent[0].text), w2.tgSent);
  NOW += 5 * 60000; const w3 = world({ subs, meteoFail: true, store }); await go(w3, true);
  check('υγεία: όχι ξανά μέσα σε 6 ώρες', w3.tgSent.length === 0, w3.tgSent);
  NOW += 5 * 60000; const w4 = world({ subs, store }); await go(w4, true);
  check('υγεία: όταν περάσει το σφάλμα, μηδενίζεται ο μετρητής', !(store['backups/_system/heartbeat.json'].fails || {})['squid fc'], store['backups/_system/heartbeat.json']);
}

/* ---------- 26/11/2026: συμπλήρωση catch_obs (χλωροφύλλη/θερμοκλινές): επανάληψη ανά 3 ώρες και όριο χρόνου ---------- */
{
  const HR = 3600000;
  const rowsOf = n => Array.from({ length: n }, (_, i) => ({ id: 900 + i, day: '2026-11-25', lat: 34.6, lon: 32.9, cond: { enr: 2, wind: 5 } }));
  const mk = ({ n = 3, tick = 0, chlVal = null, prof = [] } = {}) => {
    const w = world(), base = w.fetch, patches = [], q = {}, rows = rowsOf(n);
    w.fetch = async (url, opt = {}) => {
      const u = String(url), res = (o, st = 200) => ({ ok: st < 400, status: st, json: async () => o, text: async () => JSON.stringify(o) });
      if (u.includes('water-clarity?mode=layers')) return res({ chl: { layer: 'CHL/L' } });
      if (u.includes('water-clarity?mode=profile')) return res({ prof });
      if (u.includes('copernicus.eu')) { NOW += tick; return u.includes('GetCapabilities') ? res('') : res({ features: chlVal == null ? [] : [{ properties: { value: chlVal } }] }); }
      const m = u.match(/\/rest\/v1\/(catch_obs\?.+)$/);
      if (m) { const p = decodeURIComponent(m[1]), method = opt.method || 'GET';
        if (method === 'PATCH') { patches.push({ id: +p.match(/id=eq\.(\d+)/)[1], cond: JSON.parse(opt.body).cond }); return res(null, 204); }
        if (p.includes('cond->>chv')) { q.chl = p; return res(rows); }
        if (p.includes('cond->>thv')) { q.thd = p; return res(rows); }
        return res([]); }
      return base(url, opt);
    };
    return { w, patches, q };
  };
  NOW = RealDate.parse('2026-11-26T03:00:00Z');
  { const t = mk(), r = await go(t.w);
    check('συμπλήρωση: το ερώτημα χλωροφύλλης αφήνει έξω όσα δοκιμάστηκαν τις τελευταίες 3 ώρες', t.q.chl && t.q.chl.includes('cond->>cht.lt.' + (NOW - 3 * HR)) && t.q.chl.includes('cond->>cht.is.null'), t.q.chl);
    check('συμπλήρωση: το ερώτημα θερμοκλινούς αφήνει έξω όσα δοκιμάστηκαν τις τελευταίες 3 ώρες', t.q.thd && t.q.thd.includes('cond->>tht.lt.' + (NOW - 3 * HR)), t.q.thd);
    const ch = t.patches.filter(x => x.cond.cht != null), th = t.patches.filter(x => x.cond.tht != null);
    check('συμπλήρωση: πρόσφατη μέρα χωρίς χλωροφύλλη → γράφεται μόνο η ώρα προσπάθειας (cht), όχι chv', ch.length === 3 && ch.every(x => x.cond.cht === NOW && x.cond.chv == null && x.cond.enr === 2 && x.cond.wind === 5), t.patches);
    check('συμπλήρωση: πρόσφατη μέρα χωρίς προφίλ → γράφεται μόνο η ώρα προσπάθειας (tht), όχι thv', th.length === 3 && th.every(x => x.cond.tht === NOW && x.cond.thv == null), t.patches);
    check('συμπλήρωση: χωρίς παράλειψη όταν υπάρχει χρόνος', !(r.stats.skip || []).length, r.stats.skip); }
  NOW = RealDate.parse('2026-11-26T03:00:00Z');
  { const t = mk({ chlVal: 0.12 }), r = await go(t.w);
    const ok2 = t.patches.filter(x => x.cond.chv === 2);
    check('συμπλήρωση: όταν βγει η χλωροφύλλη → chv=2, chl, και σβήνει το cht', ok2.length === 3 && ok2.every(x => x.cond.chl === 0.12 && x.cond.cht == null), t.patches); }
  NOW = RealDate.parse('2026-11-26T03:00:00Z');
  { const t = mk({ n: 5, tick: 1000 }), r = await go(t.w);   // κάθε αίτημα στο Copernicus «κοστίζει» 1″ → ~27″ ανά εγγραφή
    const ch = t.patches.filter(x => x.cond.cht != null).length;
    check('συμπλήρωση: όριο χρόνου: σταματά πριν το μισό του προϋπολογισμού (50″) και αφήνει τις υπόλοιπες', ch >= 1 && ch < 5 && (r.stats.skip || []).includes('bchl'), { ch, skip: r.stats.skip });
    check('συμπλήρωση: όριο χρόνου: το θερμοκλινές δεν ξεκινά αφού πέρασε το όριο', !t.patches.some(x => x.cond.tht != null) && (r.stats.skip || []).includes('bthd'), r.stats.skip); }
}

/* ---------- ο server τρέχει τον ίδιο υπολογισμό με την εφαρμογή ---------- */
{
  const ts = fs.readFileSync(path.join(ROOT, 'quick-processor-index.ts'), 'utf8');
  const fc = fs.readFileSync(path.join(ROOT, 'forecast.js'), 'utf8').trimEnd();
  const sj = fs.readFileSync(path.join(ROOT, 'safety-job.mjs'), 'utf8');
  const runSrc = sj.slice(sj.indexOf('export async function run('), sj.indexOf('if (import.meta.url === pathToFileURL('));
  check('server: περιέχει ολόκληρο το forecast.js της εφαρμογής', ts.includes(fc), ts.length);
  check('server: περιέχει ολόκληρο το safety-job.mjs (build_edge.py)', ts.includes(runSrc.trimEnd()), runSrc.length);
}

globalThis.Date = RealDate;
console.log(JSON.stringify({ ok, fail }));
process.exit(fail.length ? 1 : 0);
