/* m-safety-mail (23/12/2026): ο server στέλνει ο ίδιος το email της επαφής μέσω Resend όταν δεν του δοθεί sendMail (όπως στο Supabase).
   Πριν: sendMail = null → επαφή μόνο με email δεν ειδοποιούνταν ποτέ και η έξοδος κατέληγε «ΔΕΝ παραδόθηκε». Tests συμπεριφοράς με ψεύτικη βάση. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './harness.mjs';

const mod = () => import(pathToFileURL(path.join(ROOT, 'safety-job.mjs')).href + '?mail');
const TOK = '123456789:AAH-secret_Token-xyz';
const ENV = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_KEY: 'k', TELEGRAM_BOT_TOKEN: TOK };
const res = (o, st = 200) => ({ ok: st < 400, status: st, json: async () => o, text: async () => (o == null ? '' : JSON.stringify(o)) });
const NEWCOLS = ['fail_at', 'fail_due', 'undeliv_at', 'nochan'];

function db(rows, { contact = { user_id: 'u1', tg_chat_id: 42 }, tgFail = false, tgThrow = false, cols = true, mailFail = false } = {}) {
  const st = { rows: rows.map(r => Object.assign(cols ? { fail_at: null, fail_due: null, undeliv_at: null, nochan: false } : {}, r)), tg: [], mail: [], push: [], log: new Set(), lines: [] };
  const ok = (row, qs) => qs.split('&').every(c => { const m = c.match(/^(\w+)=(eq|neq|is|lt|gt|lte|in|not)\.(.*)$/); if (!m) return true; const [, k, op, v0] = m, v = decodeURIComponent(v0), x = row[k];
    if (k === 'select' || k === 'limit' || k === 'order') return true;
    if (op === 'is') return v === 'null' ? x == null : true;
    if (op === 'not') return v === 'is.null' ? x != null : true;
    if (op === 'eq') return String(x) === v;
    if (op === 'neq') return String(x) !== v;
    if (op === 'in') return v.replace(/[()]/g, '').split(',').includes(String(x));
    if (op === 'lt') return x != null && Date.parse(x) < Date.parse(v);
    if (op === 'gt') return x != null && (typeof x === 'number' ? x > +v : Date.parse(x) > Date.parse(v));
    if (op === 'lte') return x != null && +x <= +v;
    return true; });
  const F = async (url, opt = {}) => { url = String(url); const m = (opt.method || 'GET').toUpperCase();
    if (url.includes('api.telegram.org')) { if (tgThrow) throw new Error('fetch failed ' + url);
      if (url.endsWith('/sendMessage')) { const b = JSON.parse(opt.body); if (tgFail && b.chat_id === 42) return res({ ok: false, description: 'blocked' }, 403); st.tg.push(b); } return res({ ok: true, result: url.endsWith('getUpdates') ? [] : {} }); }
    if (url.includes('api.resend.com')) { const b = JSON.parse(opt.body); st.mailAuth = (opt.headers || {}).Authorization; st.mailSignal = !!opt.signal; if (mailFail) return res({ message: 'rate limited' }, 429); st.mail.push(b); return res({ id: 'm1' }); }
    const q = (url.split('/rest/v1/')[1] || '');
    if (q.startsWith('safety_trips?')) { const qs = q.slice(13);
      if (!cols && NEWCOLS.some(c => new RegExp('(^|[&,=])' + c + '([&,=.]|$)').test(qs))) return res({ message: 'column does not exist' }, 400);
      if (m === 'GET') return res(st.rows.filter(r => ok(r, qs)).map(r => Object.assign({}, r)));
      if (m === 'PATCH') { const b = JSON.parse(opt.body); if (!cols && NEWCOLS.some(c => c in b)) return res({ message: 'column does not exist' }, 400);
        const hit = st.rows.filter(r => ok(r, qs)); hit.forEach(r => Object.assign(r, b)); return res(hit.map(r => Object.assign({}, r))); } }
    if (q.startsWith('safety_contacts?user_id=eq.')) return res(contact ? [contact] : []);
    if (q.startsWith('safety_contacts?user_id=in.')) return res([{ self_chat_id: 7 }]);
    if (q.startsWith('app_admins?')) return res([{ user_id: 'a1' }]);
    if (q.startsWith('notif_log') && m === 'POST') { const r = JSON.parse(opt.body); if (st.log.has(r.id)) return res([]); st.log.add(r.id); return res([r]); }
    if (q.startsWith('push_subs?user_id=eq.u1')) return res([{ id: 'p1', sub: { endpoint: 'x' } }]);
    return res([]); };
  const webpush = { sendNotification: async (s, p) => { st.push.push(JSON.parse(p)); return {}; } };
  return { st, F, webpush };
}
const now = Date.now(), iso = min => new Date(now - min * 60000).toISOString();
const trip = (min, o = {}) => Object.assign({ id: 'tr1', user_id: 'u1', user_name: 'Dinos', status: 'active', start_sent: true, alerted_at: null, alert2_at: null, due_at: iso(min), lang: 'el', prof: 'boat', tz: 'Asia/Nicosia' }, o);
const go = async (w, extra = {}) => { const { run } = await mod(); return run(Object.assign({ env: ENV, fetch: w.F, sendMail: null, webpush: w.webpush, log: m => w.st.lines.push(String(m)) }, extra)); };
const KEY = 're_test_SECRET';
const ENVM = Object.assign({}, ENV, { RESEND_API_KEY: KEY });
const MAILC = { user_id: 'u1', email: 'wife@example.com' };

test('επαφή ΜΟΝΟ με email + κλειδί Resend → φεύγει email από info@, η έξοδος γίνεται alerted, κανένα «ΔΕΝ παραδόθηκε»', async () => {
  const w = db([trip(20)], { contact: MAILC }); await go(w, { env: ENVM });
  assert.equal(w.st.mail.length, 1); const m = w.st.mail[0];
  assert.deepEqual(m.to, ['wife@example.com']); assert.match(m.from, /info@alkyonfishing\.com/); assert.match(m.text, /ΕΙΔΟΠΟΙΗΣΗ ΑΣΦΑΛΕΙΑΣ/); assert.ok(m.subject.length > 0 && m.subject.length <= 120);
  assert.equal(w.st.mailAuth, 'Bearer ' + KEY);
  assert.equal(w.st.rows[0].status, 'alerted'); assert.equal(w.st.rows[0].fail_at, null);
  assert.equal(w.st.tg.filter(x => x.chat_id === 7 && /ΔΕΝ παραδόθηκε/.test(x.text)).length, 0);
});

test('χωρίς κλειδί Resend μένει η παλιά συμπεριφορά: όχι email, η έξοδος ΔΕΝ γίνεται alerted, ο διαχειριστής το μαθαίνει', async () => {
  const w = db([trip(20)], { contact: MAILC }); await go(w);
  assert.equal(w.st.mail.length, 0); assert.equal(w.st.rows[0].alerted_at, null); assert.ok(w.st.rows[0].fail_at);
  assert.equal(w.st.tg.filter(x => x.chat_id === 7).length, 1);
});

test('το Resend αρνείται (429) → δεν μετρά ως παράδοση, νέα προσπάθεια στον επόμενο κύκλο· το κλειδί δεν γράφεται πουθενά', async () => {
  const w = db([trip(20)], { contact: MAILC, mailFail: true }); await go(w, { env: ENVM });
  assert.equal(w.st.rows[0].alerted_at, null); assert.ok(w.st.rows[0].fail_at); assert.equal(w.st.rows[0].undeliv_at, null);
  const all = w.st.lines.join('\n') + JSON.stringify(w.st.tg) + JSON.stringify(w.st.push);
  assert.ok(!all.includes(KEY)); assert.match(w.st.lines.join('\n'), /Email send: Resend 429/);
});

test('Telegram πέφτει αλλά υπάρχει και email → η επαφή ειδοποιείται από το email', async () => {
  const w = db([trip(20)], { contact: { user_id: 'u1', tg_chat_id: 42, email: 'wife@example.com' }, tgFail: true }); await go(w, { env: ENVM });
  assert.equal(w.st.mail.length, 1); assert.equal(w.st.rows[0].status, 'alerted');
});

test('δικό του sendMail (workflow με SMTP) έχει προτεραιότητα: το Resend δεν καλείται', async () => {
  const got = []; const w = db([trip(20)], { contact: MAILC }); await go(w, { env: ENVM, sendMail: async o => { got.push(o); } });
  assert.equal(got.length, 1); assert.equal(w.st.mail.length, 0);
});

test('resendMail: άκυρη διεύθυνση δεν φτάνει στο Resend', async () => {
  const { resendMail } = await mod(); let n = 0; const s = resendMail(async () => { n++; return res({}); }, KEY);
  await assert.rejects(() => s({ to: 'a@b.com, evil@x.com', subject: 's', text: 't' })); await assert.rejects(() => s({ to: '', subject: 's', text: 't' })); assert.equal(n, 0);
});

test('έλεγχος κανόνα 18: το αίτημα έχει δικό του όριο χρόνου· το σφάλμα γράφει μόνο κωδικό, όχι τη διεύθυνση· χαρακτήρες ελέγχου έξω από το θέμα', async () => {
  const w = db([trip(20, { user_name: 'Di\rnos' })], { contact: MAILC }); await go(w, { env: ENVM });
  assert.equal(w.st.mailSignal, true); assert.ok(!/[\r\n]/.test(w.st.mail[0].subject));
  const { resendMail } = await mod(); const s = resendMail(async () => res({ message: 'bad wife@example.com' }, 422), KEY);
  await assert.rejects(() => s({ to: 'wife@example.com', subject: 's', text: 't' }), e => e.message === 'Resend 422');
  await assert.rejects(() => s({ to: 'a@b..c', subject: 's', text: 't' }), /άκυρη/);
  let n = 0; const ok = resendMail(async () => { n++; return res({}); }, KEY); await ok({ to: 'first.last+tag@mail.example.co.uk', subject: 's', text: 't' }); assert.equal(n, 1);
});

const BOTH = { user_id: 'u1', tg_chat_id: 42, email: 'wife@example.com' };
test('Ε1.7: «Δεν γύρισε» με Telegram ΚΑΙ email → και τα δύο κανάλια', async () => {
  const w = db([trip(20)], { contact: BOTH }); await go(w, { env: ENVM });
  assert.equal(w.st.tg.filter(x => x.chat_id === 42).length, 1); assert.equal(w.st.mail.length, 1); assert.equal(w.st.rows[0].status, 'alerted');
});
test('Ε1.7: «ξεκίνησε» με Telegram που δουλεύει → μόνο Telegram· αν το Telegram αποτύχει → email· χωρίς Telegram → email', async () => {
  const start = () => trip(-120, { start_sent: false });
  const a = db([start()], { contact: BOTH }); await go(a, { env: ENVM });
  assert.equal(a.st.tg.filter(x => x.chat_id === 42).length, 1); assert.equal(a.st.mail.length, 0);
  const b = db([start()], { contact: BOTH, tgFail: true }); await go(b, { env: ENVM }); assert.equal(b.st.mail.length, 1);
  const c = db([start()], { contact: MAILC }); await go(c, { env: ENVM }); assert.equal(c.st.mail.length, 1);
});

/* έλεγχος ChatGPT 23/12 */
test('«Δεν γύρισε», αποτυχία και στα δύο κανάλια → καμία «παράδοση», νέα προσπάθεια, ο διαχειριστής το μαθαίνει· το ένα κανάλι δεν εμποδίζει το άλλο', async () => {
  const w = db([trip(20)], { contact: BOTH, tgFail: true, mailFail: true }); await go(w, { env: ENVM });
  assert.equal(w.st.rows[0].alerted_at, null); assert.ok(w.st.rows[0].fail_at); assert.equal(w.st.tg.filter(x => x.chat_id === 7).length, 1);
  const w2 = db([trip(20)], { contact: BOTH, mailFail: true }); await go(w2, { env: ENVM });   /* email πέφτει, Telegram περνά */
  assert.equal(w2.st.tg.filter(x => x.chat_id === 42).length, 1); assert.equal(w2.st.rows[0].status, 'alerted');
});
test('«γύρισε» μετά από συναγερμό ή μετά από μήνυμα σιωπής → Telegram ΚΑΙ email· «γύρισε» χωρίς συναγερμό → μόνο Telegram', async () => {
  const done = o => trip(60, Object.assign({ status: 'done', done_sent: false, created_at: iso(120) }, o));
  const a = db([done({ alerted_at: iso(30) })], { contact: BOTH }); await go(a, { env: ENVM });
  assert.equal(a.st.tg.filter(x => x.chat_id === 42).length, 1); assert.equal(a.st.mail.length, 1); assert.equal(a.st.rows[0].done_sent, true);
  const b = db([done({ silence_sent: true })], { contact: BOTH }); await go(b, { env: ENVM }); assert.equal(b.st.mail.length, 1);
  const c = db([done({})], { contact: BOTH }); await go(c, { env: ENVM });
  assert.equal(c.st.tg.filter(x => x.chat_id === 42).length, 1); assert.equal(c.st.mail.length, 0);
});
