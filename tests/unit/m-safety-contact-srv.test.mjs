/* m-safety-contact (24/12/2026, server): ένα μήνυμα διαχειριστή ανά αιτία («χωρίς κανάλι» δεν είναι βλάβη), λογαριασμοί ελέγχου (safety_quiet),
   σύντομο θέμα email. Tests συμπεριφοράς με ψεύτικη βάση. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './harness.mjs';

const mod = () => import(pathToFileURL(path.join(ROOT, 'safety-job.mjs')).href + '?contactsrv');
const ENV = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_KEY: 'k', TELEGRAM_BOT_TOKEN: '123456789:AAH-secret_Token-xyz' };
const res = (o, st = 200) => ({ ok: st < 400, status: st, json: async () => o, text: async () => (o == null ? '' : JSON.stringify(o)) });

function db(rows, { contact = { user_id: 'u1', tg_chat_id: 42 }, tgFail = false, quiet = [], quietTable = true } = {}) {
  const st = { rows: rows.map(r => Object.assign({ fail_at: null, fail_due: null, undeliv_at: null, nochan: false }, r)), tg: [], mail: [], push: [], log: new Set(), lines: [], quietReads: 0 };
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
    if (url.includes('api.telegram.org')) {
      if (url.endsWith('/sendMessage')) { const b = JSON.parse(opt.body); if (tgFail && b.chat_id === 42) return res({ ok: false, description: 'blocked' }, 403); st.tg.push(b); } return res({ ok: true, result: url.endsWith('getUpdates') ? [] : {} }); }
    if (url.includes('api.resend.com')) { st.mail.push(JSON.parse(opt.body)); return res({ id: 'm1' }); }
    const q = (url.split('/rest/v1/')[1] || '');
    if (q.startsWith('safety_quiet?')) { st.quietReads++; return quietTable ? res(quiet.map(u => ({ user_id: u }))) : res({ message: 'relation does not exist' }, 404); }
    if (q.startsWith('safety_trips?')) { const qs = q.slice(13);
      if (m === 'GET') return res(st.rows.filter(r => ok(r, qs)).map(r => Object.assign({}, r)));
      if (m === 'PATCH') { const b = JSON.parse(opt.body); const hit = st.rows.filter(r => ok(r, qs)); hit.forEach(r => Object.assign(r, b)); return res(hit.map(r => Object.assign({}, r))); } }
    if (q.startsWith('safety_contacts?user_id=eq.')) return res(contact ? [contact] : []);
    if (q.startsWith('safety_contacts?user_id=in.')) return res([{ self_chat_id: 7 }]);
    if (q.startsWith('app_admins?')) return res([{ user_id: 'a1' }]);
    if (q.startsWith('notif_log') && m === 'POST') { const r = JSON.parse(opt.body); if (st.log.has(r.id)) return res([]); st.log.add(r.id); return res([r]); }
    return res([]); };
  const webpush = { sendNotification: async (s, p) => { st.push.push(JSON.parse(p)); return {}; } };
  return { st, F, webpush };
}
const now = Date.now(), iso = min => new Date(now - min * 60000).toISOString();
const trip = (min, o = {}) => Object.assign({ id: 'tr1', user_id: 'u1', user_name: 'Dinos', status: 'active', start_sent: true, alerted_at: null, alert2_at: null, due_at: iso(min), lang: 'el', prof: 'boat', tz: 'Asia/Nicosia' }, o);
const go = async (w, env = ENV) => { const { run } = await mod(); return run({ env, fetch: w.F, sendMail: null, webpush: w.webpush, log: m => w.st.lines.push(String(m)) }); };
const adminMsgs = w => w.st.tg.filter(x => x.chat_id === 7 && /ΔΕΝ παραδόθηκε/.test(x.text));
const key = l => l.split(':')[0].trim();
const SAFE_ERR = /^(Telegram updates|Telegram send|Email send|Telegram ping|safety read|late friends)$/;
const failKeys = w => w.st.lines.filter(l => SAFE_ERR.test(key(l)));

test('επαφή χωρίς Telegram και email: ΕΝΑ μήνυμα διαχειριστή, γραμμή «safety nochan», καμία γραμμή που μετρά ως βλάβη ασφαλείας', async () => {
  const w = db([trip(20)], { contact: { user_id: 'u1' } }); await go(w);
  assert.equal(adminMsgs(w).length, 1); assert.match(adminMsgs(w)[0].text, /η επαφή δεν έχει Telegram\/email/);
  assert.ok(w.st.lines.some(l => /^safety nochan: overdue ΔΕΝ παραδόθηκε/.test(l)));
  assert.deepEqual(failKeys(w), []);
  assert.ok(w.st.rows[0].undeliv_at, 'σημειώνεται «δεν παραδίδεται» όπως πριν'); assert.equal(w.st.rows[0].status, 'active');
});
test('χωρίς επαφή καθόλου και έξοδος «χωρίς αυτόματη ειδοποίηση»: το ίδιο (όχι βλάβη)', async () => {
  const a = db([trip(20)], { contact: null }); await go(a); assert.equal(adminMsgs(a).length, 1); assert.deepEqual(failKeys(a), []);
  const b = db([trip(20, { nochan: true })]); await go(b); assert.equal(adminMsgs(b).length, 1); assert.deepEqual(failKeys(b), []); assert.equal(b.st.tg.filter(x => x.chat_id === 42).length, 0);
});
test('πραγματική αποτυχία καναλιού (το Telegram της επαφής απορρίπτει) ΜΕΝΕΙ βλάβη', async () => {
  const w = db([trip(20)], { tgFail: true }); await go(w);
  assert.equal(adminMsgs(w).length, 1); assert.match(adminMsgs(w)[0].text, /Telegram\/email απέτυχαν/);
  assert.ok(failKeys(w).some(l => /^Telegram send: overdue ΔΕΝ παραδόθηκε/.test(l)));
});
test('λογαριασμός ελέγχου (safety_quiet): κανένα μήνυμα διαχειριστή, γραμμή «safety quiet», όχι βλάβη· η έξοδος σημειώνεται όπως πάντα', async () => {
  const w = db([trip(20)], { contact: { user_id: 'u1' }, quiet: ['u1'] }); await go(w);
  assert.equal(adminMsgs(w).length, 0); assert.equal(w.st.push.length, 0);
  assert.ok(w.st.lines.some(l => /^safety quiet: overdue ΔΕΝ παραδόθηκε/.test(l))); assert.deepEqual(failKeys(w), []);
  assert.ok(w.st.rows[0].undeliv_at); assert.equal(w.st.quietReads, 1, 'μία ανάγνωση ανά εκτέλεση');
});
test('λογαριασμός ελέγχου με επαφή που έχει κανάλι: η επαφή του ειδοποιείται κανονικά', async () => {
  const w = db([trip(20)], { quiet: ['u1'] }); await go(w);
  assert.equal(w.st.tg.filter(x => x.chat_id === 42 && /ΕΙΔΟΠΟΙΗΣΗ ΑΣΦΑΛΕΙΑΣ/.test(x.text)).length, 1); assert.equal(w.st.rows[0].status, 'alerted');
});
test('άλλος χρήστης ΔΕΝ γίνεται «ήσυχος» επειδή υπάρχει κάποιος στη λίστα', async () => {
  const w = db([trip(20)], { contact: { user_id: 'u1' }, quiet: ['u9'] }); await go(w);
  assert.equal(adminMsgs(w).length, 1);
});
test('χωρίς τον πίνακα safety_quiet (πριν από το SQL): όπως πριν, και η ανάγνωση δεν μετρά ως βλάβη', async () => {
  const w = db([trip(20)], { contact: { user_id: 'u1' }, quietTable: false }); await go(w);
  assert.equal(adminMsgs(w).length, 1); assert.deepEqual(failKeys(w), []);
});
test('γηρασμένη έξοδος: λογαριασμός ελέγχου → λήγει μόνη της (expired) χωρίς μήνυμα· κανονικός χρήστης → ένα μήνυμα, ΔΕΝ κλείνει', async () => {
  const old = { due_at: iso(26 * 60), undeliv_at: iso(25 * 60), fail_due: iso(26 * 60), hb_at: iso(27 * 60), last_at: null };
  const q = db([trip(0, Object.assign({}, old))], { contact: { user_id: 'u1' }, quiet: ['u1'] }); await go(q);
  assert.equal(q.st.rows[0].status, 'expired'); assert.equal(q.st.rows[0].done_sent, true);
  assert.equal(q.st.tg.filter(x => x.chat_id === 7).length, 0); assert.equal(q.st.tg.filter(x => x.chat_id === 42).length, 0);
  const n = db([trip(0, Object.assign({}, old))], { contact: { user_id: 'u1' } }); await go(n);
  assert.equal(n.st.rows[0].status, 'active'); assert.equal(n.st.tg.filter(x => x.chat_id === 7 && /ακόμη ανοιχτή/.test(x.text)).length, 1);
});
test('σύντομο θέμα email ανά είδος, ΕΛ / EN, χωρίς αλλαγές γραμμής', async () => {
  const { safetySubject } = await mod();
  assert.equal(safetySubject('overdue', { user_name: 'Dinos' }), 'Alkyon: Dinos · ΔΕΝ έχει γυρίσει');
  assert.equal(safetySubject('done', { user_name: 'Dinos', lang: 'en' }), 'Alkyon: Dinos · is back');
  assert.equal(safetySubject('start', {}), 'Alkyon: Ο φίλος σου · ξεκίνησε έξοδο');
  assert.equal(safetySubject('', { user_name: 'A\nB' }), 'Alkyon ασφάλεια: A B');
  assert.equal(safetySubject('toString', { user_name: '   ' }), 'Alkyon ασφάλεια: Ο φίλος σου');
  for (const k of ['start', 'done', 'overdue', 'overdue2', 'silence', 'lowbat', 'ext']) assert.ok(safetySubject(k, { user_name: 'x'.repeat(90) }).length <= 90, k);
  const w = db([trip(20)], { contact: { user_id: 'u1', email: 'wife@example.com' } }); await go(w, Object.assign({}, ENV, { RESEND_API_KEY: 're_x' }));
  assert.equal(w.st.mail.length, 1); assert.equal(w.st.mail[0].subject, 'Alkyon: Dinos · ΔΕΝ έχει γυρίσει'); assert.match(w.st.mail[0].text, /ΕΙΔΟΠΟΙΗΣΗ ΑΣΦΑΛΕΙΑΣ/);
});
test('γηρασμένη έξοδος λογαριασμού ελέγχου που είναι alerted ΔΕΝ λήγει μόνη της (η επαφή του έχει πάρει συναγερμό): ένα μήνυμα διαχειριστή', async () => {
  const w = db([trip(0, { status: 'alerted', alerted_at: iso(25 * 60), alert2_at: iso(24 * 60), due_at: iso(26 * 60), hb_at: iso(27 * 60), last_at: null })], { quiet: ['u1'] }); await go(w);
  assert.equal(w.st.rows[0].status, 'alerted'); assert.equal(w.st.tg.filter(x => x.chat_id === 7 && /ακόμη ανοιχτή/.test(x.text)).length, 1);
});
test('η έξοδος που έληξε (expired) δεν ξαναπιάνεται σε επόμενη εκτέλεση: κανένα μήνυμα σε κανέναν', async () => {
  const w = db([trip(0, { status: 'expired', done_sent: true, due_at: iso(30 * 60), hb_at: iso(31 * 60) })], { quiet: ['u1'] }); await go(w); await go(w);
  assert.equal(w.st.tg.length, 0); assert.equal(w.st.rows[0].status, 'expired');
});
test('η ανάγνωση της επαφής αποτυγχάνει (βάση 500): η έξοδος ΔΕΝ γίνεται alerted, γράφεται βλάβη «safety read», ο επόμενος κύκλος στέλνει', async () => {
  const w = db([trip(20)]); let bad = true; const F0 = w.F;
  w.F = async (url, opt) => (bad && String(url).includes('safety_contacts?user_id=eq.')) ? res({ message: 'boom' }, 500) : F0(url, opt);
  await go(w); assert.equal(w.st.rows[0].status, 'active'); assert.equal(w.st.rows[0].alerted_at, null); assert.ok(failKeys(w).some(l => /^safety read: contact/.test(l)));
  bad = false; await go(w); assert.equal(w.st.rows[0].status, 'alerted'); assert.equal(w.st.tg.filter(x => x.chat_id === 42 && /ΕΙΔΟΠΟΙΗΣΗ ΑΣΦΑΛΕΙΑΣ/.test(x.text)).length, 1);
});
const failing = w => { let bad = true; const F0 = w.F; w.F = async (url, opt) => (bad && String(url).includes('safety_contacts?user_id=eq.')) ? res({ message: 'boom' }, 500) : F0(url, opt); return () => { bad = false; }; };
test('2η ειδοποίηση: αποτυχία ανάγνωσης της επαφής δεν «καίει» τη 2η (alert2_at μένει κενό)· στον επόμενο κύκλο φεύγει', async () => {
  const w = db([trip(60, { status: 'alerted', alerted_at: iso(40) })]); const fix = failing(w);
  await go(w); assert.equal(w.st.rows[0].alert2_at, null); assert.ok(failKeys(w).some(l => /^safety read: contact/.test(l))); assert.equal(w.st.tg.filter(x => x.chat_id === 42).length, 0);
  fix(); await go(w); assert.ok(w.st.rows[0].alert2_at); assert.equal(w.st.tg.filter(x => x.chat_id === 42).length, 1);
});
test('«ξεκίνησε»: αποτυχία ανάγνωσης της επαφής δεν σημειώνει start_sent· στον επόμενο κύκλο φεύγει', async () => {
  const w = db([trip(-120, { start_sent: false })]); const fix = failing(w);
  await go(w); assert.equal(w.st.rows[0].start_sent, false);
  fix(); await go(w); assert.equal(w.st.rows[0].start_sent, true); assert.equal(w.st.tg.filter(x => x.chat_id === 42 && /ξεκίνησε/.test(x.text)).length, 1);
});
test('μία έξοδος με επαφή που δεν διαβάζεται ΔΕΝ σταματά τις υπόλοιπες του ίδιου κύκλου', async () => {
  const w = db([trip(20, { id: 'bad', user_id: 'uX' }), trip(20, { id: 'good' })]); const F0 = w.F;
  w.F = async (url, opt) => String(url).includes('safety_contacts?user_id=eq.uX') ? res({ message: 'boom' }, 500) : F0(url, opt);
  await go(w);
  assert.equal(w.st.rows.find(r => r.id === 'bad').status, 'active'); assert.equal(w.st.rows.find(r => r.id === 'good').status, 'alerted');
  assert.equal(w.st.tg.filter(x => x.chat_id === 42 && /ΕΙΔΟΠΟΙΗΣΗ ΑΣΦΑΛΕΙΑΣ/.test(x.text)).length, 1);
});
test('γύρισε μετά από συναγερμό: αποτυχία ανάγνωσης δεν σημειώνει done_sent· στον επόμενο κύκλο η επαφή μαθαίνει ότι γύρισε', async () => {
  const w = db([trip(60, { status: 'done', alerted_at: iso(30), done_sent: false })]); const fix = failing(w);
  await go(w); assert.equal(w.st.rows[0].done_sent, false);
  fix(); await go(w); assert.equal(w.st.rows[0].done_sent, true); assert.equal(w.st.tg.filter(x => x.chat_id === 42 && /ΟΛΑ ΚΑΛΑ/.test(x.text)).length, 1);
});
