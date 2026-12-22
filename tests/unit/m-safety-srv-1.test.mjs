/* m-safety-srv-1 (22/12/2026): όριο επαναλήψεων, ορφανές, γηρασμένη, απόκρυψη token. Ίδιος κώδικας με το quick-processor (build_edge.py).
   Η «βάση» έχει πολλές γραμμές και προαιρετικά ΔΕΝ έχει τις νέες στήλες (πριν από το SQL): τότε η συμπεριφορά πρέπει να είναι η παλιά. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './harness.mjs';

const mod = () => import(pathToFileURL(path.join(ROOT, 'safety-job.mjs')).href + '?srv1');
const TOK = '123456789:AAH-secret_Token-xyz';
const ENV = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_KEY: 'k', TELEGRAM_BOT_TOKEN: TOK };
const res = (o, st = 200) => ({ ok: st < 400, status: st, json: async () => o, text: async () => (o == null ? '' : JSON.stringify(o)) });
const NEWCOLS = ['fail_at', 'undeliv_at', 'nochan'];

function db(rows, { contact = { user_id: 'u1', tg_chat_id: 42 }, tgFail = false, tgThrow = false, cols = true } = {}) {
  const st = { rows: rows.map(r => Object.assign(cols ? { fail_at: null, undeliv_at: null, nochan: false } : {}, r)), tg: [], push: [], log: new Set(), lines: [] };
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
const adm = (st, re) => st.tg.filter(x => x.chat_id === 7 && re.test(x.text));
const alerts = st => st.tg.filter(x => x.chat_id === 42 && /ΕΙΔΟΠΟΙΗΣΗ ΑΣΦΑΛΕΙΑΣ/.test(x.text));

test('όριο επαναλήψεων: πρώτη αποτυχία γράφει fail_at και υπόσχεται νέα προσπάθεια· δεν γράφει undeliv_at', async () => {
  const w = db([trip(20)], { tgFail: true }); await go(w); const r = w.st.rows[0];
  assert.ok(r.fail_at); assert.equal(r.undeliv_at, null); assert.equal(r.status, 'active'); assert.equal(r.alerted_at, null);
  assert.equal(adm(w.st, /Νέα προσπάθεια/).length, 1); assert.equal(adm(w.st, /ΔΕΝ θα γίνει άλλη/).length, 0);
});

test('όριο επαναλήψεων: 31′ μετά την πρώτη αποτυχία → undeliv_at, ΕΝΑ τελικό μήνυμα, και καμία νέα προσπάθεια στις επόμενες εκτελέσεις', async () => {
  const w = db([trip(50, { fail_at: iso(31) })], { tgFail: true }); await go(w); const r = w.st.rows[0];
  assert.ok(r.undeliv_at); assert.equal(r.status, 'active');
  assert.equal(adm(w.st, /ΔΕΝ θα γίνει άλλη προσπάθεια/).length, 1);
  const n = w.st.tg.length, p = w.st.push.length; await go(w); await go(w);
  assert.equal(w.st.tg.length, n, 'κανένα νέο μήνυμα'); assert.equal(w.st.push.length, p, 'κανένα νέο push');
});

test('όριο επαναλήψεων: 20′ μετά την πρώτη αποτυχία συνεχίζει· αν το Telegram ξαναδουλέψει, η επαφή ειδοποιείται', async () => {
  const w = db([trip(40, { fail_at: iso(20) })], { tgFail: true }); await go(w);
  assert.equal(w.st.rows[0].undeliv_at, null);
  const w2 = db([trip(40, { fail_at: iso(20) })]); await go(w2);
  assert.equal(alerts(w2.st).length, 1); assert.equal(w2.st.rows[0].status, 'alerted');
});

test('δύο εκτελέσεις μαζί στο όριο → ένα τελικό μήνυμα', async () => {
  const w = db([trip(50, { fail_at: iso(31) })], { tgFail: true }); await Promise.all([go(w), go(w)]);
  assert.equal(adm(w.st, /ΔΕΝ θα γίνει άλλη προσπάθεια/).length, 1);
});

test('επαφή χωρίς κανάλι → undeliv_at αμέσως, ένα μήνυμα, χωρίς «Νέα προσπάθεια»· ο ψαράς παίρνει ένα push', async () => {
  const w = db([trip(20)], { contact: { user_id: 'u1', phone: '99' } }); await go(w); await go(w); await go(w);
  assert.ok(w.st.rows[0].undeliv_at);
  assert.equal(adm(w.st, /δεν έχει Telegram\/email/).length, 1); assert.equal(adm(w.st, /Νέα προσπάθεια/).length, 0);
  assert.equal(w.st.push.filter(x => /^safefail:/.test(x.id)).length, 1);
});

test('nochan: δεν δοκιμάζει καν την επαφή (ούτε «ξεκίνησε» ούτε καθυστέρηση)· ένα μήνυμα διαχειριστή', async () => {
  const w = db([trip(20, { nochan: true })]); await go(w); await go(w);
  assert.equal(w.st.tg.filter(x => x.chat_id === 42).length, 0); assert.ok(w.st.rows[0].undeliv_at);
  assert.equal(adm(w.st, /χωρίς αυτόματη ειδοποίηση/).length, 1);
  const w2 = db([trip(-60, { nochan: true, start_sent: false })]); await go(w2);
  assert.equal(w2.st.tg.filter(x => x.chat_id === 42).length, 0); assert.equal(w2.st.rows[0].start_sent, true);
});

test('νέα ώρα επιστροφής από την εφαρμογή (upsert) μετά από undeliv_at → οι σημάνσεις σβήνονται και η νέα καθυστέρηση ειδοποιείται', async () => {
  const w = db([trip(20, { fail_at: iso(200), undeliv_at: iso(170) })]); await go(w); const r = w.st.rows[0];
  assert.equal(alerts(w.st).length, 1); assert.equal(r.status, 'alerted'); assert.equal(r.undeliv_at, null); assert.equal(r.fail_at, null);
});

test('ΠΡΙΝ από το SQL (χωρίς τις νέες στήλες): συμπεριφορά όπως πριν — ξεκλείδωμα, ένα μήνυμα ανά 30′, νέα προσπάθεια· η κανονική ειδοποίηση δουλεύει', async () => {
  const w = db([trip(20)], { tgFail: true, cols: false }); await go(w); await go(w);
  assert.equal(w.st.rows[0].alerted_at, null); assert.equal(w.st.rows[0].status, 'active'); assert.ok(!('fail_at' in w.st.rows[0]));
  assert.equal(adm(w.st, /ΔΕΝ παραδόθηκε/).length, 1); assert.equal(adm(w.st, /Νέα προσπάθεια σε ~5′\.$/).length, 1);
  const w2 = db([trip(20)], { cols: false }); await go(w2); assert.equal(alerts(w2.st).length, 1); assert.equal(w2.st.rows[0].status, 'alerted');
});

test('ορφανές: νέα Έναρξη κλείνει μόνο τις ΑΛΛΕΣ active του ίδιου χρήστη που πέρασαν την ώρα επιστροφής· χωρίς μήνυμα στην επαφή γι’ αυτές', async () => {
  const rows = [trip(-120, { id: 'new', start_sent: false }), trip(600, { id: 'old', undeliv_at: iso(500), fail_at: iso(560) }), trip(-30, { id: 'future' }),
    trip(600, { id: 'other', user_id: 'u2' }), trip(600, { id: 'alr', status: 'alerted', alerted_at: iso(580), alert2_at: iso(540) })];
  const w = db(rows); await go(w, { only: { id: 'new', uid: 'u1', phase: 'start' } });
  const s = id => w.st.rows.find(r => r.id === id).status;
  assert.equal(s('old'), 'superseded'); assert.equal(s('new'), 'active'); assert.equal(s('future'), 'active'); assert.equal(s('other'), 'active'); assert.equal(s('alr'), 'alerted');
  assert.equal(w.st.tg.filter(x => x.chat_id === 42).length, 1, 'μόνο το «ξεκίνησε» της νέας');
});

test('ορφανές: και από τον scheduler (εφεδρικό «ξεκίνησε»)· έξοδος που ξεκινά ήδη εκπρόθεσμη δεν κλείνει άλλες', async () => {
  const w = db([trip(-120, { id: 'new', start_sent: false }), trip(600, { id: 'old', undeliv_at: iso(500) })]); await go(w);
  assert.equal(w.st.rows[1].status, 'superseded');
  const w2 = db([trip(5, { id: 'late', start_sent: false }), trip(600, { id: 'old', undeliv_at: iso(500) })]); await go(w2);
  assert.equal(w2.st.rows[1].status, 'active');
});

test('γηρασμένη: ανοιχτή 24 ώρες μετά την ώρα επιστροφής χωρίς σήμα → ένα μήνυμα διαχειριστή, δεν κλείνει· με πρόσφατο σήμα κανένα', async () => {
  const w = db([trip(25 * 60, { undeliv_at: iso(24 * 60), hb_at: iso(26 * 60) })]); await go(w); await go(w);
  assert.equal(adm(w.st, /ακόμη ανοιχτή/).length, 1); assert.equal(w.st.rows[0].status, 'active');
  const w2 = db([trip(25 * 60, { undeliv_at: iso(24 * 60), hb_at: iso(30) })]); await go(w2);
  assert.equal(adm(w2.st, /ακόμη ανοιχτή/).length, 0);
});

test('token: δεν εμφανίζεται ποτέ σε log, ούτε όταν το δίκτυο πετάει σφάλμα με το URL', async () => {
  const { maskTok } = await mod();
  assert.equal(maskTok('x https://api.telegram.org/bot' + TOK + '/sendMessage y'), 'x https://api.telegram.org/bot***/sendMessage y');
  const w = db([trip(20)], { tgThrow: true }); await go(w);
  assert.ok(w.st.lines.length > 0); assert.ok(!w.st.lines.some(l => l.includes('AAH-secret')), w.st.lines.filter(l => l.includes('AAH')).join('|'));
});

test('πηγή: το quick-processor έχει τον ίδιο κώδικα (build_edge.py)', () => {
  const qp = fs.readFileSync(path.join(ROOT, 'quick-processor-index.ts'), 'utf8');
  for (const k of ['SAFE_RETRY_MIN', 'maskTok', 'supersede', 'safeaged:']) assert.ok(qp.includes(k), k);
});
