/* m-tg-retry (23/12/2026): μία επανάληψη του getUpdates σε στιγμιαίο σφάλμα σύνδεσης, και το παλιό σφάλμα «το offset δεν επιβεβαιώνεται»
   (ένα update που αποτύχαινε ξαναέπαιζε κάθε 5′ και το «Είμαι καλά» ξανάγραφε hb_at → ο έλεγχος σιωπής μπορούσε να μείνει σβηστός). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './harness.mjs';

const mod = () => import(pathToFileURL(path.join(ROOT, 'safety-job.mjs')).href + '?tgretry');
const TOK = '123456789:AAH-secret_Token-xyz';
const ENV = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_KEY: 'k', TELEGRAM_BOT_TOKEN: TOK };
const res = (o, st = 200) => ({ ok: st < 400, status: st, json: async () => o, text: async () => (o == null ? '' : JSON.stringify(o)) });
const netErr = () => new Error('error sending request for url (https://api.telegram.org/bot' + TOK + '/getUpdates): client error (Connect): Connection reset by peer (os error 104)');
const toErr = () => Object.assign(new Error('The operation timed out'), { name: 'TimeoutError' });

/* plan = τι απαντά κάθε διαδοχικό getUpdates ΧΩΡΙΣ offset: 'net' | 'timeout' | αριθμός HTTP | πίνακας updates */
function world({ plan = [[]], offPlan = [], trips = [], contact = { user_id: 'u1', self_chat_id: 99, tg_chat_id: 42 }, sendFail = {}, sbFailOn = null, sbThrowOn = null, ansFail = 0 } = {}) {
  const st = { get: 0, off: [], offCalls: 0, sent: [], answers: [], patches: [], lines: [], signals: [] };
  const F = async (url, opt = {}) => { url = String(url); const m = (opt.method || 'GET').toUpperCase();
    if (url.includes('api.telegram.org')) { const b = opt.body ? JSON.parse(opt.body) : {};
      if (url.endsWith('/getUpdates')) {
        const isOff = b.offset != null; const p = isOff ? offPlan[st.offCalls++] : plan[Math.min(st.get++, plan.length - 1)];
        st.signals.push(!!opt.signal);
        if (p === 'net') throw netErr(); if (p === 'timeout') throw toErr();
        if (typeof p === 'number') return res({ ok: false, description: p === 404 ? 'Not Found' : 'Bad Gateway' }, p);
        if (isOff) { st.off.push(b.offset); return res({ ok: true, result: [] }); }
        return res({ ok: true, result: p });
      }
      if (url.endsWith('/sendMessage')) { if (sendFail[b.chat_id]) return res({ ok: false, description: 'Forbidden: bot was blocked by the user' }, sendFail[b.chat_id]); st.sent.push(b); return res({ ok: true, result: {} }); }
      if (url.endsWith('/answerCallbackQuery')) { if (ansFail) return res({ ok: false, description: 'Bad Request: query is too old' }, ansFail); st.answers.push(b); return res({ ok: true, result: true }); }
      return res({ ok: true, result: {} }); }
    const q = (url.split('/rest/v1/')[1] || '');
    if (sbFailOn && q.includes(sbFailOn)) return res({ message: 'upstream down' }, 503);
    if (sbThrowOn && q.includes(sbThrowOn)) throw new TypeError('fetch failed');
    if (q.startsWith('safety_trips?status=eq.active&silence_min=gt.0')) return res(trips.filter(t => t.silence_min).map(t => Object.assign({}, t)));
    if (q.startsWith('safety_trips?id=eq.')) { const id = decodeURIComponent(q.slice(19).split('&')[0]); const hit = trips.filter(t => t.id === id);
      if (m === 'PATCH') { const b = JSON.parse(opt.body); st.patches.push({ id, b }); hit.forEach(t => Object.assign(t, b)); return res(hit); }
      return res(hit.map(t => Object.assign({}, t))); }
    if (q.startsWith('safety_contacts?user_id=eq.')) return res(contact ? [contact] : []);
    if (q.startsWith('safety_contacts?tg_code=eq.')) return res(/GOODCODE/.test(q) ? [{ user_id: 'u1' }] : []);
    if (q.startsWith('safety_contacts?self_code=eq.')) return res([]);
    return res([]); };
  return { st, F };
}
const go = async (w, extra = {}) => { const { run } = await mod(); return run(Object.assign({ env: ENV, fetch: w.F, sendMail: null, webpush: null, log: m => w.st.lines.push(String(m)), tgRetryWaitMs: 5 }, extra)); };
const errLines = st => st.lines.filter(l => /^Telegram updates:/.test(l));
const okCb = (id, trip = 'tr1', date = Math.floor(Date.now() / 1000), ts = 0) => ({ update_id: id, callback_query: { id: 'cq' + id, data: 'ok:' + trip + (ts ? ':' + ts : ''), message: { message_id: 5, date, chat: { id: 99 } } } });
const sec = min => Math.floor((Date.now() - min * 60000) / 1000), isoAgo = min => new Date(Date.now() - min * 60000).toISOString();
const startMsg = (id, code, chat) => ({ update_id: id, message: { text: '/start ' + code, chat: { id: chat }, from: { first_name: 'A' } } });

test('ένα στιγμιαίο σφάλμα σύνδεσης → μία επανάληψη, ο κύκλος μετρά ως επιτυχής, κανένα σφάλμα βήματος', async () => {
  const w = world({ plan: ['net', []] }); const r = await go(w);
  assert.equal(w.st.get, 2); assert.equal(errLines(w.st).length, 0);
  assert.equal(w.st.lines.filter(l => /^Telegram updates retry ok/.test(l)).length, 1);
  assert.equal(r && r.stats && r.stats.tgRetry, 1);
  assert.deepEqual(w.st.signals, [true, true], 'και οι δύο προσπάθειες έχουν όριο χρόνου');
});
test('το token δεν εμφανίζεται ποτέ στο log, ούτε στη γραμμή της επανάληψης', async () => {
  const w = world({ plan: ['net', []] }); await go(w);
  assert.ok(!w.st.lines.some(l => l.includes('AAH-secret')), w.st.lines.join('\n')); assert.ok(w.st.lines.some(l => l.includes('bot***')));
});
test('δύο συνεχόμενα σφάλματα σύνδεσης → ΜΙΑ αποτυχία βήματος (όχι τρίτη προσπάθεια)', async () => {
  const w = world({ plan: ['net', 'net', []] }); await go(w);
  assert.equal(w.st.get, 2); assert.equal(errLines(w.st).length, 1);
});
test('5xx → επανάληψη· 404 (λάθος token) και 409 → καμία επανάληψη, μετρά αμέσως', async () => {
  let w = world({ plan: [502, []] }); await go(w); assert.equal(w.st.get, 2); assert.equal(errLines(w.st).length, 0);
  w = world({ plan: [404, []] }); await go(w); assert.equal(w.st.get, 1); assert.equal(errLines(w.st).length, 1);
  w = world({ plan: [409, []] }); await go(w); assert.equal(w.st.get, 1); assert.equal(errLines(w.st).length, 1);
  w = world({ plan: [429, []] }); await go(w); assert.equal(w.st.get, 1); assert.equal(errLines(w.st).length, 1);
});
test('timeout → καμία επανάληψη (δεν τρώει τον χρόνο των βημάτων ασφαλείας)', async () => {
  const w = world({ plan: ['timeout', []] }); await go(w); assert.equal(w.st.get, 1); assert.equal(errLines(w.st).length, 1);
});
test('«Είμαι καλά» με ερώτηση που εκκρεμεί → γράφει hb_at και σβήνει το ping_at· το offset επιβεβαιώνεται', async () => {
  const trips = [{ id: 'tr1', user_id: 'u1', ping_at: new Date().toISOString() }];
  const w = world({ plan: [[okCb(10)]], trips }); await go(w);
  assert.equal(w.st.patches.length, 1); assert.ok(w.st.patches[0].b.hb_at); assert.equal(w.st.patches[0].b.ping_at, null);
  assert.deepEqual(w.st.off, [11]);
});
test('το ίδιο «Είμαι καλά» ξανά (ή χωρίς ερώτηση που εκκρεμεί) ΔΕΝ ξαναγράφει hb_at', async () => {
  /* η ερώτηση στάλθηκε πριν από 30′, το hb_at γράφτηκε πριν από 25′ (από το πρώτο πάτημα): το ίδιο πάτημα ξαναπαίζει */
  const trips = [{ id: 'tr1', user_id: 'u1', ping_at: null, hb_at: isoAgo(25) }];
  const w = world({ plan: [[okCb(10, 'tr1', sec(30))]], trips }); await go(w);
  assert.equal(w.st.patches.length, 0); assert.equal(w.st.answers.length, 1); assert.match(w.st.answers[0].text, /Δεν εκκρεμεί/); assert.equal(w.st.sent.length, 0); assert.deepEqual(w.st.off, [11]);
});
test('κουμπί από άλλο chat → «δεν βρέθηκε», τίποτα δεν γράφεται', async () => {
  const trips = [{ id: 'tr1', user_id: 'u1', ping_at: new Date().toISOString() }];
  const u = okCb(10); u.callback_query.message.chat.id = 555;
  const w = world({ plan: [[u]], trips }); await go(w);
  assert.equal(w.st.patches.length, 0); assert.match(w.st.answers[0].text, /δεν βρέθηκε/);
});
test('update που το Telegram απορρίπτει με 403 (μπλοκαρισμένο bot) προσπερνιέται, ΕΠΙΒΕΒΑΙΩΝΕΤΑΙ και τα επόμενα τρέχουν', async () => {
  const trips = [{ id: 'tr1', user_id: 'u1', ping_at: new Date().toISOString() }];
  const w = world({ plan: [[startMsg(10, 'BADCODE1', 777), okCb(11)]], trips, sendFail: { 777: 403 } }); await go(w);
  assert.equal(w.st.patches.length, 1, 'το επόμενο update έτρεξε'); assert.deepEqual(w.st.off, [12]);
  assert.equal(errLines(w.st).length, 0); assert.ok(w.st.lines.some(l => /^Telegram update 10 προσπεράστηκε/.test(l)));
});
test('σφάλμα βάσης μέσα σε update → σταματά εκεί: επιβεβαιώνονται μόνο τα προηγούμενα και μετρά ως αποτυχία', async () => {
  const trips = [{ id: 'tr1', user_id: 'u1', ping_at: new Date().toISOString() }];
  const w = world({ plan: [[okCb(10), startMsg(11, 'GOODCODE1', 42), okCb(12)]], trips, sbFailOn: 'safety_contacts?tg_code' }); await go(w);
  assert.deepEqual(w.st.off, [11], 'το 11 και το 12 μένουν για τον επόμενο κύκλο'); assert.equal(errLines(w.st).length, 1); assert.equal(w.st.patches.length, 1);
});
test('στιγμιαίο σφάλμα στην επιβεβαίωση του offset → επανάληψη με το ίδιο offset', async () => {
  const w = world({ plan: [[startMsg(10, 'nope', 1)]], offPlan: ['net', 'ok'] }); await go(w);
  assert.equal(w.st.offCalls, 2); assert.deepEqual(w.st.off, [11]); assert.equal(errLines(w.st).length, 0);
});

test('το Telegram απορρίπτει την απάντηση στο κουμπί (παλιό πάτημα, 400) → το «Είμαι καλά» γράφεται ΚΑΙ ο ψαράς παίρνει το μήνυμα', async () => {
  const trips = [{ id: 'tr1', user_id: 'u1', ping_at: new Date().toISOString() }];
  const w = world({ plan: [[okCb(10)]], trips, ansFail: 400 }); const r = await go(w);
  assert.equal(w.st.patches.length, 1); assert.equal(w.st.sent.filter(x => x.chat_id === 99 && /Καταγράφηκε/.test(x.text)).length, 1);
  assert.equal(r.stats.ok, 1); assert.deepEqual(w.st.off, [11]); assert.equal(errLines(w.st).length, 0);
});
test('η ερώτηση στάλθηκε αλλά το ping_at δεν πρόλαβε να γραφτεί → το πάτημα μετρά (η ερώτηση είναι νεότερη από το τελευταίο σημάδι)', async () => {
  const trips = [{ id: 'tr1', user_id: 'u1', ping_at: null, hb_at: isoAgo(95) }];
  const w = world({ plan: [[okCb(10, 'tr1', sec(2))]], trips }); await go(w);
  assert.equal(w.st.patches.length, 1); assert.ok(w.st.patches[0].b.hb_at);
});
test('μήνυμα χωρίς chat (άκυρη μορφή) → προσπερνιέται με ρητό έλεγχο, τα επόμενα τρέχουν', async () => {
  const trips = [{ id: 'tr1', user_id: 'u1', ping_at: new Date().toISOString() }];
  const w = world({ plan: [[{ update_id: 10, message: { text: '/start BADCODE77' } }, okCb(11)]], trips }); await go(w);
  assert.equal(w.st.patches.length, 1); assert.deepEqual(w.st.off, [12]); assert.equal(errLines(w.st).length, 0);
});
test('απρόσμενο σφάλμα (TypeError, π.χ. δίκτυο προς τη βάση) πριν από το patch → ΔΕΝ προσπερνιέται: το update μένει για τον επόμενο κύκλο', async () => {
  const trips = [{ id: 'tr1', user_id: 'u1', ping_at: new Date().toISOString() }];
  const w = world({ plan: [[startMsg(10, 'nope', 1), okCb(11)]], trips, sbThrowOn: 'safety_trips?id=eq.tr1' }); await go(w);
  assert.equal(w.st.patches.length, 0); assert.deepEqual(w.st.off, [11], 'μόνο το 10 επιβεβαιώθηκε'); assert.equal(errLines(w.st).length, 1);
});
test('Telegram 404 μέσα σε update (όχι 400 / 403) → δεν προσπερνιέται', async () => {
  const w = world({ plan: [[startMsg(10, 'BADCODE1', 777), startMsg(11, 'BADCODE2', 1)]], sendFail: { 777: 404 } }); await go(w);
  assert.deepEqual(w.st.off, []); assert.equal(errLines(w.st).length, 1);
});
test('παλιό πάτημα ξαναπαίζει μετά από ΝΕΑ ερώτηση → η νέα ερώτηση ΜΕΝΕΙ (δεν γράφεται τίποτα)', async () => {
  const cur = sec(3), old = sec(120);
  const trips = [{ id: 'tr1', user_id: 'u1', ping_at: new Date(cur * 1000).toISOString(), hb_at: isoAgo(100) }];
  const w = world({ plan: [[okCb(10, 'tr1', old, old)]], trips }); await go(w);
  assert.equal(w.st.patches.length, 0); assert.ok(trips[0].ping_at, 'η ερώτηση εκκρεμεί ακόμη'); assert.match(w.st.answers[0].text, /Δεν καταγράφηκε: παλιά ερώτηση/); assert.deepEqual(w.st.off, [11]);
});
test('νέα ερώτηση → πάτημα στο δικό της κουμπί → γράφεται κανονικά, μία φορά (το ίδιο πάτημα ξανά δεν γράφει)', async () => {
  const cur = sec(3);
  const trips = [{ id: 'tr1', user_id: 'u1', ping_at: new Date(cur * 1000).toISOString(), hb_at: isoAgo(100) }];
  const w = world({ plan: [[okCb(10, 'tr1', cur, cur), okCb(11, 'tr1', cur, cur)]], trips }); await go(w);
  assert.equal(w.st.patches.length, 1); assert.equal(trips[0].ping_at, null); assert.match(w.st.answers[1].text, /Δεν εκκρεμεί/);
});
test('η ερώτηση στάλθηκε, το ping_at ΔΕΝ γράφτηκε → το πάτημα στο κουμπί της καταγράφεται μία φορά', async () => {
  const cur = sec(2);
  const trips = [{ id: 'tr1', user_id: 'u1', ping_at: null, hb_at: isoAgo(95) }];
  const w = world({ plan: [[okCb(10, 'tr1', cur, cur), okCb(11, 'tr1', cur, cur)]], trips }); await go(w);
  assert.equal(w.st.patches.length, 1);
});
test('μετά από ειδοποίηση σιωπής στην επαφή, το αργό «Είμαι καλά» δεν υπόσχεται «σε ξαναρωτάω»', async () => {
  const cur = sec(30);
  const trips = [{ id: 'tr1', user_id: 'u1', ping_at: new Date(cur * 1000).toISOString(), silence_sent: true }];
  const w = world({ plan: [[okCb(10, 'tr1', cur, cur)]], trips }); await go(w);
  assert.equal(w.st.patches.length, 1); assert.match(w.st.sent[0].text, /Έχει ήδη σταλεί ειδοποίηση στην επαφή/); assert.ok(!/ξαναρωτήσω/.test(w.st.sent[0].text));
});
test('η ερώτηση σιωπής στέλνει κουμπί με τον αριθμό της (ίδιο δευτερόλεπτο με το ping_at) και χωρά στα 64 bytes', async () => {
  const trips = [{ id: 'tr1', user_id: 'u1', user_name: 'Dinos', status: 'active', silence_min: 90, silence_sent: false, ping_at: null, hb_at: isoAgo(95), due_at: new Date(Date.now() + 3600000).toISOString(), lang: 'el', prof: 'boat', tz: 'Asia/Nicosia' }];
  const w = world({ trips }); await go(w);
  const ping = w.st.sent.find(x => x.chat_id === 99 && x.reply_markup); assert.ok(ping, w.st.lines.join('\n'));
  const d = ping.reply_markup.inline_keyboard[0][0].callback_data; assert.match(d, /^ok:tr1:\d{10}$/); assert.ok(d.length <= 64);
  const p = w.st.patches.find(x => x.b.ping_at); assert.equal(Math.floor(Date.parse(p.b.ping_at) / 1000), +d.split(':')[2]);
});
test('σφάλμα βάσης ΚΑΙ αποτυχία επιβεβαίωσης → στο log μένει το αρχικό σφάλμα (η βάση), όχι μόνο το δεύτερο', async () => {
  const trips = [{ id: 'tr1', user_id: 'u1', ping_at: new Date().toISOString() }];
  const w = world({ plan: [[okCb(10), startMsg(11, 'GOODCODE1', 42)]], trips, sbFailOn: 'safety_contacts?tg_code', offPlan: ['net', 'net'] }); await go(w);
  assert.equal(errLines(w.st).length, 1); assert.match(errLines(w.st)[0], /Supabase 503/); assert.ok(w.st.lines.some(l => /^Telegram offset:/.test(l)));
});

test('μεταβατικό: παλιό κουμπί ΧΩΡΙΣ αριθμό (ερώτηση πριν από το deploy) ξαναπαίζει μετά από νέα ερώτηση → η νέα μένει', async () => {
  const cur = sec(3);
  const trips = [{ id: 'tr1', user_id: 'u1', ping_at: new Date(cur * 1000).toISOString(), hb_at: isoAgo(100) }];
  const w = world({ plan: [[okCb(10, 'tr1', sec(120))]], trips }); await go(w);
  assert.equal(w.st.patches.length, 0); assert.ok(trips[0].ping_at); assert.match(w.st.answers[0].text, /Δεν καταγράφηκε: παλιά ερώτηση/);
});
test('μεταβατικό: παλιό κουμπί χωρίς αριθμό, πάτημα στη ΔΙΚΗ του ερώτηση που εκκρεμεί → γράφεται', async () => {
  const cur = sec(8);
  const trips = [{ id: 'tr1', user_id: 'u1', ping_at: new Date(cur * 1000).toISOString(), hb_at: isoAgo(100) }];
  const w = world({ plan: [[okCb(10, 'tr1', cur + 1)]], trips }); await go(w);
  assert.equal(w.st.patches.length, 1);
});

/* m-tg-en (23/12, Dinos 08:10): οι απαντήσεις μετά το «Είμαι καλά» στη γλώσσα της εξόδου */
test('m-tg-en: αγγλική έξοδος → «Thank you!» και αγγλικό «recorded», χωρίς ελληνικά', async () => {
  const cur = sec(5);
  const trips = [{ id: 'tr1', user_id: 'u1', lang: 'en', ping_at: new Date(cur * 1000).toISOString() }];
  const w = world({ plan: [[okCb(10, 'tr1', cur, cur)]], trips }); await go(w);
  assert.equal(w.st.patches.length, 1); assert.equal(w.st.answers[0].text, 'Thank you!');
  assert.match(w.st.sent[0].text, /^✅ Thank you! I've recorded that you're OK\./); assert.ok(!/[Α-Ωα-ω]/.test(w.st.sent[0].text));
});
test('m-tg-en: αγγλική έξοδος, η επαφή έχει ήδη ειδοποιηθεί → «already been alerted: call them»', async () => {
  const cur = sec(30);
  const trips = [{ id: 'tr1', user_id: 'u1', lang: 'en', ping_at: new Date(cur * 1000).toISOString(), silence_sent: true }];
  const w = world({ plan: [[okCb(10, 'tr1', cur, cur)]], trips }); await go(w);
  assert.match(w.st.sent[0].text, /already been sent to your safety contact\. Call them now/); assert.ok(!/may ask again/.test(w.st.sent[0].text));
});
test('m-tg-en: αγγλική έξοδος, παλιό κουμπί / καμία ερώτηση → αγγλικά, τίποτα δεν γράφεται', async () => {
  const cur = sec(5);
  const t1 = [{ id: 'tr1', user_id: 'u1', lang: 'en', ping_at: new Date(cur * 1000).toISOString() }];
  const w1 = world({ plan: [[okCb(10, 'tr1', cur - 900, cur - 900)]], trips: t1 }); await go(w1);
  assert.equal(w1.st.patches.length, 0); assert.match(w1.st.answers[0].text, /^Not recorded: this is an old question/);
  const t2 = [{ id: 'tr1', user_id: 'u1', lang: 'en', hb_at: isoAgo(1) }];
  const w2 = world({ plan: [[okCb(11, 'tr1', sec(20), sec(20))]], trips: t2 }); await go(w2);
  assert.equal(w2.st.patches.length, 0); assert.match(w2.st.answers[0].text, /^There is no safety question pending/);
});
test('m-tg-en: έξοδος χωρίς lang → ελληνικά όπως πριν· άγνωστη έξοδος → γλώσσα του Telegram', async () => {
  const cur = sec(5);
  const trips = [{ id: 'tr1', user_id: 'u1', ping_at: new Date(cur * 1000).toISOString() }];
  const w = world({ plan: [[okCb(10, 'tr1', cur, cur)]], trips }); await go(w);
  assert.equal(w.st.answers[0].text, 'Ευχαριστώ!'); assert.match(w.st.sent[0].text, /Καταγράφηκε ότι είσαι καλά/);
  const mk = lc => { const u = okCb(12, 'nope'); if (lc) u.callback_query.from = { language_code: lc }; return u; };
  const a = world({ plan: [[mk('en-GB')]] }); await go(a); assert.equal(a.st.answers[0].text, 'Not recorded: trip not found. Open the Alkyon app.');
  const b = world({ plan: [[mk('el')]] }); await go(b); assert.equal(b.st.answers[0].text, 'Δεν καταγράφηκε: η έξοδος δεν βρέθηκε. Άνοιξε την εφαρμογή Alkyon.');
  const c = world({ plan: [[mk('')]] }); await go(c); assert.equal(c.st.answers[0].text, 'Δεν καταγράφηκε: η έξοδος δεν βρέθηκε. Άνοιξε την εφαρμογή Alkyon.');
});
