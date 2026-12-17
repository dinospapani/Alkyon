/* m-safety-server (17/12/2026, απόφαση Dinos 21:24 / 21:32): ειδοποίηση καθυστέρησης
   α) 15′ περιθώριο · β) ατομικό κλείδωμα (δύο schedulers μαζί = ένα μήνυμα) · γ) «ειδοποιήθηκε» μόνο με παράδοση σε ≥1 κανάλι,
   αλλιώς ξεκλείδωμα + διαχειριστές + push στον ψαρά (μία φορά ανά 30′). Ίδιος κώδικας με το quick-processor (build_edge.py). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './harness.mjs';

const mod = () => import(pathToFileURL(path.join(ROOT, 'safety-job.mjs')).href + '?lock');
const ENV = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_KEY: 'k', TELEGRAM_BOT_TOKEN: 't' };
const res = (o, st = 200) => ({ ok: st < 400, status: st, json: async () => o, text: async () => (o == null ? '' : JSON.stringify(o)) });

/* μία κοινή «βάση» για πολλές εκτελέσεις: τα PATCH με όρους εφαρμόζονται πραγματικά στη γραμμή */
function db(row, { contact = { user_id: 'u1', tg_chat_id: 42 }, tgFail = false, admins = true } = {}) {
  const st = { row: Object.assign({}, row), tg: [], push: [], log: new Set() };
  const match = (q) => q.split('&').every(c => { const m = c.match(/^(\w+)=(eq|is|lt|gt|in)\.(.*)$/); if (!m) return true; const [, k, op, v0] = m, v = decodeURIComponent(v0), x = st.row[k];
    if (k === 'select' || k === 'id') return true;
    if (op === 'is') return v === 'null' ? x == null : v === 'not.null' ? x != null : true;
    if (op === 'eq') return String(x) === v;
    if (op === 'in') return v.replace(/[()]/g, '').split(',').includes(String(x));
    if (op === 'lt') return x != null && Date.parse(x) < Date.parse(v);
    if (op === 'gt') return x != null && Date.parse(x) > Date.parse(v);
    return true; });
  const F = async (url, opt = {}) => { url = String(url); const m = (opt.method || 'GET').toUpperCase();
    if (url.includes('api.telegram.org')) { if (url.endsWith('/sendMessage')) { const b = JSON.parse(opt.body); if (tgFail && b.chat_id === 42) return res({ ok: false, description: 'blocked' }, 403); st.tg.push(b); } return res({ ok: true, result: url.endsWith('getUpdates') ? [] : {} }); }
    const q = (url.split('/rest/v1/')[1] || '');
    if (q.startsWith('safety_trips?')) { const qs = q.slice(13);
      if (m === 'GET') return res(match(qs.replace(/status=in\.[^&]+&?/, (x) => x)) ? [Object.assign({}, st.row)] : []);
      if (m === 'PATCH') { if (!match(qs)) return res([]); Object.assign(st.row, JSON.parse(opt.body)); return res([Object.assign({}, st.row)]); } }
    if (q.startsWith('safety_contacts?user_id=eq.')) return res(contact ? [contact] : []);
    if (q.startsWith('safety_contacts?user_id=in.')) return res(admins ? [{ self_chat_id: 7 }] : []);
    if (q.startsWith('app_admins?')) return res(admins ? [{ user_id: 'a1' }] : []);
    if (q.startsWith('notif_log') && m === 'POST') { const r = JSON.parse(opt.body); if (st.log.has(r.id)) return res([]); st.log.add(r.id); return res([r]); }
    if (q.startsWith('push_subs?user_id=eq.u1')) return res([{ id: 'p1', sub: { endpoint: 'x' } }]);
    return res([]); };
  const webpush = { sendNotification: async (s, p) => { st.push.push(JSON.parse(p)); return {}; } };
  return { st, F, webpush };
}
const now = Date.now();
const trip = (min, o = {}) => Object.assign({ id: 'tr1', user_id: 'u1', user_name: 'Dinos', status: 'active', start_sent: true, alerted_at: null, alert2_at: null, due_at: new Date(now - min * 60000).toISOString(), lang: 'el', prof: 'boat', tz: 'Asia/Nicosia' }, o);
const go = async (w) => { const { run } = await mod(); return run({ env: ENV, fetch: w.F, sendMail: null, webpush: w.webpush, log: () => {} }); };
const alerts = (st) => st.tg.filter(x => x.chat_id === 42 && /ΕΙΔΟΠΟΙΗΣΗ ΑΣΦΑΛΕΙΑΣ/.test(x.text));

test('περιθώριο 15′: 10′ μετά την ώρα επιστροφής τίποτα· 16′ μετά → μία ειδοποίηση', async () => {
  const { SAFE_GRACE_MIN } = await mod(); assert.equal(SAFE_GRACE_MIN, 15);
  let w = db(trip(10)); await go(w); assert.equal(alerts(w.st).length, 0); assert.equal(w.st.row.alerted_at, null);
  w = db(trip(16)); await go(w); assert.equal(alerts(w.st).length, 1); assert.ok(w.st.row.alerted_at); assert.equal(w.st.row.status, 'alerted');
});

test('δύο schedulers ταυτόχρονα (GitHub + pg_cron) στην ίδια έξοδο → ένα μήνυμα στην επαφή', async () => {
  const w = db(trip(20)); await Promise.all([go(w), go(w)]); await go(w);
  assert.equal(alerts(w.st).length, 1, JSON.stringify(w.st.tg.map(x => x.text.slice(0, 40))));
});

test('Telegram αποτυγχάνει (χωρίς email) → ΟΧΙ «alerted», διαχειριστής + push στον ψαρά μία φορά, νέα προσπάθεια στην επόμενη εκτέλεση', async () => {
  const w = db(trip(20), { tgFail: true }); await go(w);
  assert.equal(w.st.row.alerted_at, null); assert.equal(w.st.row.status, 'active');
  assert.equal(w.st.tg.filter(x => x.chat_id === 7 && /ΔΕΝ παραδόθηκε/.test(x.text)).length, 1, 'διαχειριστής');
  assert.equal(w.st.push.filter(p => p.id === 'safefail:tr1').length, 1, 'push στον ψαρά');
  await go(w); assert.equal(w.st.tg.filter(x => x.chat_id === 7 && /ΔΕΝ παραδόθηκε/.test(x.text)).length, 1, 'όχι ξανά μέσα στα 30′');
});

test('χωρίς επαφή → δεν σημειώνεται «ειδοποιήθηκε»· λόγος «χωρίς επαφή»', async () => {
  const w = db(trip(20), { contact: null }); await go(w);
  assert.equal(w.st.row.alerted_at, null); assert.match(w.st.tg.find(x => x.chat_id === 7).text, /χωρίς επαφή/);
});

test('έξοδος που τελείωσε (done) ή πήρε παράταση πριν την ώρα → τίποτα', async () => {
  let w = db(trip(20, { status: 'done' })); await go(w); assert.equal(alerts(w.st).length, 0);
  w = db(trip(-30)); await go(w); assert.equal(alerts(w.st).length, 0);
});

test('2η ειδοποίηση (30′ μετά): μία, και όχι διπλή με δύο εκτελέσεις', async () => {
  const w = db(trip(60, { status: 'alerted', alerted_at: new Date(now - 35 * 60000).toISOString() }));
  await Promise.all([go(w), go(w)]);
  assert.equal(w.st.tg.filter(x => x.chat_id === 42 && /\(2η\)/.test(x.text)).length, 1); assert.ok(w.st.row.alert2_at);
});

test('«ξεκίνησε» στέλνεται μία φορά και με δύο εκτελέσεις', async () => {
  const w = db(trip(-60, { start_sent: false })); await Promise.all([go(w), go(w)]);
  assert.equal(w.st.tg.filter(x => x.chat_id === 42).length, 1);
});

test('το quick-processor έχει τον ίδιο κώδικα (build_edge.py)', () => {
  const q = fs.readFileSync(path.join(ROOT, 'quick-processor-index.ts'), 'utf8');
  assert.match(q, /SAFE_GRACE_MIN = 15/); assert.match(q, /status=eq\.active&alerted_at=is\.null', \{ alerted_at: nowIso, status: 'alerted' \}/);
});
