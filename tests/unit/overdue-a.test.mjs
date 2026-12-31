/* r-overdue Πακέτο Α (Dinos 15/12/2026 15:16 «Ναι και στα 2»).
   Α1 τέλος η αυτόματη παράταση · ειδοποίηση 15′ πριν [+30′ → ώρα][+1 ώρα → ώρα][Άνοιξε] + φύλλο στην εφαρμογή.
   Α2 η επαφή μαθαίνει κάθε παράταση (quick-processor «ext», κλειδί εξόδου hb_key, χωρίς SQL) · «Η παράταση δεν στάλθηκε».
   Α3 «Γύρισα» με σύρσιμο 68 px, όχι στην οθόνη κλειδώματος · Α4 «Πριν φύγεις» χωρίς λογαριασμό, πλάνο με τον αριθμό της χώρας.
   Και: μετά από ειδοποίηση, έξοδος «active» με alerted_at (upsert της εφαρμογής) → ξαναοπλίζεται με την παράταση / παίρνει 2η ειδοποίηση. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './harness.mjs';

const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const mod = () => import(pathToFileURL(path.join(ROOT, 'safety-job.mjs')).href + '?overdueA');
const ENV = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_KEY: 'k', TELEGRAM_BOT_TOKEN: 't' };
const KEY = 'ab'.repeat(24);
const res = (o, st = 200) => ({ ok: st < 400, status: st, json: async () => o, text: async () => (o == null ? '' : JSON.stringify(o)) });

function fake(trip, { patched = true } = {}) {
  const calls = [], tg = [];
  const F = async (url, opt = {}) => { url = String(url); const m = (opt.method || 'GET').toUpperCase(); calls.push([m, url, opt.body ? JSON.parse(opt.body) : null]);
    if (url.includes('api.telegram.org')) { if (url.endsWith('/sendMessage')) tg.push(JSON.parse(opt.body)); return res({ ok: true, result: url.endsWith('getUpdates') ? [] : {} }); }
    if (url.includes('/safety_trips?') && m === 'GET') return res(trip ? [trip] : []);
    if (url.includes('/safety_trips?') && m === 'PATCH') return res(patched ? [Object.assign({}, trip, JSON.parse(opt.body))] : []);
    if (url.includes('/safety_contacts?')) return res([{ user_id: 'u1', tg_chat_id: 42 }]);
    return res([]); };
  return { F, calls, tg };
}
const T0 = Date.now();
const trip = (o = {}) => Object.assign({ id: 'trip-1', user_id: 'u1', user_name: 'Dinos', status: 'active', start_sent: true, alerted_at: null, due_at: new Date(T0 + 10 * 60000).toISOString(), hb_key: KEY, prof: 'boat', lang: 'el', tz: 'Asia/Nicosia' }, o);
const ext = async (t, body, opt) => { const { run } = await mod(); const f = fake(t, opt);
  const r = await run({ env: ENV, fetch: f.F, sendMail: null, log: () => {}, only: { ext: Object.assign({ id: 'trip-1', key: KEY, due: new Date(T0 + 40 * 60000).toISOString() }, body) } });
  return Object.assign(f, { r }); };

test('Α2 server: παράταση → νέα ώρα (μόνο προς τα εμπρός, με τον όρο due_at<νέα), ξαναοπλισμός, ένα μήνυμα στην επαφή με νέα + παλιά ώρα', async () => {
  const { r, calls, tg } = await ext(trip());
  assert.equal(r.ok, true); assert.equal(r.sent, 1);
  const p = calls.find(c => c[0] === 'PATCH');
  assert.ok(p, 'PATCH'); assert.match(p[1], /hb_key=eq\.[a-f0-9]+/); assert.match(p[1], /due_at=lt\./);
  assert.equal(p[2].status, 'active'); assert.equal(p[2].alerted_at, null); assert.equal(p[2].alert2_at, null);
  assert.equal(tg.length, 1); assert.match(tg[0].text, /νέα ώρα επιστροφής \d\d:\d\d \(ήταν \d\d:\d\d\)/); assert.match(tg[0].text, /έξοδο με σκάφος/);
  assert.ok(calls.some(c => c[1].includes('status=in.(active,alerted)')), 'διαβάζει και έξοδο που έχει ήδη ειδοποιήσει');
});

test('Α2 server: ίδια ή παλιότερη ώρα → κανένα μήνυμα (δύο ίδιες κλήσεις = ένα μήνυμα)· ο όρος της βάσης πιάνει και τον αγώνα', async () => {
  let x = await ext(trip({ due_at: new Date(T0 + 40 * 60000).toISOString() }));
  assert.equal(x.r.why, 'same'); assert.equal(x.tg.length, 0); assert.ok(!x.calls.some(c => c[0] === 'PATCH'));
  x = await ext(trip(), {}, { patched: false });
  assert.equal(x.r.why, 'same'); assert.equal(x.tg.length, 0);
});

test('Α2 server: χωρίς «ξεκίνησε» στην επαφή → νέα ώρα χωρίς μήνυμα· λάθος κλειδί/ώρα → 400· χωρίς έξοδο → 404', async () => {
  let x = await ext(trip({ start_sent: false })); assert.equal(x.r.why, 'nostart'); assert.equal(x.tg.length, 0); assert.ok(x.calls.some(c => c[0] === 'PATCH'));
  x = await ext(trip(), { key: 'xyz' }); assert.equal(x.r.status, 400);
  x = await ext(trip(), { due: new Date(T0 + 30 * 3600e3).toISOString() }); assert.equal(x.r.status, 400, 'όχι πάνω από 24 ώρες');
  x = await ext(trip(), { due: 'χθες' }); assert.equal(x.r.status, 400);
  x = await ext(null); assert.equal(x.r.status, 404);
});

test('Α2 μήνυμα ΕΛ/EN· μετά από ειδοποίηση λέει «ΕΝΗΜΕΡΩΣΗ» και ότι η αυτόματη ειδοποίηση ισχύει ξανά', async () => {
  const { safetyMsg } = await mod();
  const t = trip({ due_at: '2026-12-15T15:30:00Z' }), o = { prev: '2026-12-15T15:00:00Z' };
  assert.equal(safetyMsg('ext', t, o), '⏱ Dinos: νέα ώρα επιστροφής 17:30 (ήταν 17:00), από έξοδο με σκάφος. Αν δεν επιβεβαιώσει ότι γύρισε ως τις 17:45, θα σου στείλουμε εδώ ειδοποίηση.');   /* m-safety-text 7: δηλωμένη αλλαγή */
  assert.match(safetyMsg('ext', Object.assign({}, t, { lang: 'en' }), o), /^⏱ Dinos: new return time 17:30 \(was 17:00\), on a boat trip\./);
  assert.match(safetyMsg('ext', t, Object.assign({ alerted: true }, o)), /^ΕΝΗΜΕΡΩΣΗ: .*17:30 \(ήταν 17:00\).*ισχύει ξανά/);
  const { r, tg } = await ext(trip({ status: 'alerted', alerted_at: new Date(T0 - 5 * 60000).toISOString(), due_at: new Date(T0 - 20 * 60000).toISOString() }));
  assert.equal(r.sent, 1); assert.match(tg[0].text, /^ΕΝΗΜΕΡΩΣΗ/);
});

test('server: η εφαρμογή ξαναγράφει «active» μετά από ειδοποίηση → η 2η ειδοποίηση και ο ξαναοπλισμός πιάνουν και status active', () => {
  const s = SRC('safety-job.mjs');
  assert.match(s, /safety_trips\?status=in\.\(active,alerted\)&alert2_at=is\.null&alerted_at=lt\./);
  assert.match(s, /safety_trips\?status=in\.\(active,alerted\)&alerted_at=not\.is\.null&due_at=gt\./);
  assert.match(s, /status: 'active', alerted_at: null, alert2_at: null \}\) \}\);/);
  assert.match(SRC('edge-handler.ts'), /body\.action === 'ext'[\s\S]{0,120}only: \{ ext: body \}/);
});

test('server: έξοδος «active» (upsert της εφαρμογής) με 1η ειδοποίηση πριν 45′ → παίρνει τη 2η· με νέα ώρα στο μέλλον → ξαναοπλίζεται', async () => {
  const { run } = await mod(); const tg = [], patch = [], q = [];
  const now = Date.now(), t2 = { id: 'tr2', user_id: 'u1', user_name: 'Nick', status: 'active', due_at: new Date(now - 3 * 3600e3).toISOString(), alerted_at: new Date(now - 45 * 60e3).toISOString(), lang: 'en', prof: 'boat' };
  const t3 = { id: 'tr3', status: 'active', alerted_at: new Date(now - 10 * 60e3).toISOString(), due_at: new Date(now + 30 * 60e3).toISOString() };
  const F = async (url, opt = {}) => { url = String(url); const m = (opt.method || 'GET').toUpperCase(); if (m === 'GET') q.push(url);
    if (url.includes('api.telegram.org')) { if (opt.body) tg.push(JSON.parse(opt.body)); return res({ ok: true, result: [] }); }
    if (url.includes('safety_contacts')) return res([{ user_id: 'u1', tg_chat_id: 99 }]);
    if (/safety_trips\?status=in\.\(active,alerted\)&alert2_at=is\.null/.test(url)) return res([t2]);
    if (/safety_trips\?status=in\.\(active,alerted\)&alerted_at=not\.is\.null&due_at=gt\./.test(url)) return res([{ id: 'tr3' }]);
    if (m === 'PATCH') { patch.push([url, JSON.parse(opt.body)]); return res([Object.assign({}, t2, JSON.parse(opt.body))]); }   /* m-safety-server (δηλωμένη αλλαγή test): το κλείδωμα ζητά Prefer return=representation */
    return res(m === 'GET' ? [] : null); };
  await run({ env: ENV, fetch: F, PF: null, webpush: null, sendMail: null, log: () => {} });
  assert.ok(tg.some(x => /^SAFETY ALERT \(2nd\): Nick/.test(x.text || '')), '2η ειδοποίηση και για status active');
  assert.ok(patch.some(p => /id=eq\.tr3/.test(p[0]) && p[1].alerted_at === null && p[1].alert2_at === null && p[1].status === 'active'), 'ξαναοπλισμός');
  void t3;
});

test('Α1 εφαρμογή: καμία αυτόματη παράταση· ειδοποίηση 15′ πριν με κουμπιά που δείχνουν τη νέα ώρα (iOS + Android, ανοίγουν την εφαρμογή)', () => {
  const s = SRC('v4/trip.js');
  assert.doesNotMatch(s, /function maybeAuto|autoExt\)|γιατί χρησιμοποιείς την εφαρμογή/);
  assert.match(s, /DUE_LEAD=15\*60000/);
  assert.match(s, /\{id:'ext30',title:'\+30′ → '\+hm\(s\.due\+30\*60000\),foreground:true\}/);
  assert.match(s, /\{id:'ext60',title:T\('\+1 ώρα → ','\+1 hour → '\)\+hm\(s\.due\+60\*60000\),foreground:true\}/);
  /* m-safety-1 #3 (22/12, δηλωμένο): το «Άνοιξε» έγινε «Γύρισα» (το πάτημα στην ειδοποίηση ανοίγει έτσι κι αλλιώς)· η ώρα έρχεται από το duePlan */
  assert.match(s, /\{id:'back',title:T\('Γύρισα','I am back'\),foreground:true\}/);
  assert.match(s, /at:s\.due-DUE_LEAD,/); assert.match(s, /schedule:\{at:new Date\(n\.at\),allowWhileIdle:true\}/);
  assert.match(s, /var same=\+x\.due===dueFor\(s\)&&\(x\.req==null\|\|\+x\.req===s\.due\)/ /* δηλωμένη αλλαγή m14 (Μ1.58) */, 'παλιά ειδοποίηση (άλλαξε η ώρα) → ανοίγει το φύλλο, δεν παρατείνει');
  assert.match(s, /function dueCheck\(\)[\s\S]{0,200}s\.dueAsk===s\.due/, 'το φύλλο μία φορά ανά ώρα επιστροφής');
  assert.match(s, /T\('Επιστροφή σε ','Return in '\)\+mins/); assert.doesNotMatch(s, /ΜΕΝΟΥΝ|ΠΕΡΑΣΕ Η ΩΡΑ/, 'όχι κεφαλαία στα ελληνικά (ChatGPT 15/12)'); assert.match(s, /T\('Αλλιώς ειδοποιείται ','Otherwise '\)\+who\(s\)/);
});

test('Α1 κοινό μητρώο κατηγοριών (στο iOS το registerActionTypes τις αντικαθιστά όλες)· τα κουμπιά εξόδου δεν ανοίγουν το «Ιστορικό»', () => {
  const l = SRC('v4/lock-actions.js');
  assert.match(l, /B\.lnTypes=function\(id,type\)/);
  assert.match(l, /B\.lnTypes\('ALK_TRIP',/); assert.doesNotMatch(l, /ln\.registerActionTypes\(\{types:\[\{id:'ALK_TRIP'/);
  assert.match(SRC('v4/trip.js'), /B\.lnTypes\('ALK_DUE',ty\)/);
  assert.match(SRC('native.js'), /if\(x&&\(x\.alkDue\|\|x\.alkLock\)\) return;/);
  const h = SRC('v4/index.html'); assert.ok(h.indexOf('lock-actions.js') < h.indexOf('"trip.js"'), 'το μητρώο φορτώνει πριν το trip.js');
});

test('Α2 εφαρμογή: όσο η παράταση δεν έφτασε, ο server κρατά την παλιά ώρα· κάθε αποτέλεσμα λέγεται με το όνομά του', () => {
  const s = SRC('v4/trip.js');
  assert.match(s, /function dueFor\(s\)\{ return s\.active&&extOpen\(s\.extN\)&&extWant\(s\)&&s\.extN\.prev\?s\.extN\.prev:s\.due; \}/);
  assert.match(s, /due_at:new Date\(dueFor\(s\)\)\.toISOString\(\)/);
  assert.match(s, /if\(noExt!==1&&s\.active&&extOpen\(s\.extN\)&&extWant\(s\)\)\{ var again=function\(\)\{ return pushTrip\(1\); \}; return sendExt\(\)\.then\(again,again\); \}/);
  assert.match(s, /action:'ext',id:s\.id,key:s\.hbk/);
  assert.match(s, /Η παράταση δεν στάλθηκε/); assert.match(s, /The extension was not sent/);
  assert.match(s, /x\.c===400\|\|x\.c===404/, 'server χωρίς «ext» (πριν το deploy): η νέα ώρα πάει όπως πριν');
  assert.match(s, /s\.extN&&s\.extN\.st==='fail'\)\) pushTrip\(\)/, 'ξαναδοκιμάζει στο tick');
});

test('Α3 «Γύρισα» με σύρσιμο 68 px στο φύλλο εξόδου και στο «Επιστροφή στις…;»· όχι στην οθόνη κλειδώματος', () => {
  const s = SRC('v4/trip.js'), c = SRC('v4/polish.css');
  assert.doesNotMatch(s, /class:'btn full endtrip'/);
  assert.match(s, /Τέλος εξόδου· σταματά η ειδοποίηση της επαφής\./); assert.match(s, /T\('Στείλε το πλάνο σε κάποιον','Share the plan with someone'\)/); assert.match(s, /Ως τότε ισχύει η /);
  assert.equal((s.match(/slideBack\(function\(\)\{ setTimeout\(function\(\)\{ (sh\.close|close)\(\); back\(\); \},250\); \}\)/g) || []).length, 2);
  assert.match(c, /\.slideback\{position:relative;height:68px;/);
  assert.match(s, /dx>=mx\*0\.85/); assert.match(s, /e\.key==='Enter'\|\|e\.key===' '/);
  assert.doesNotMatch(SRC('v4/lock-actions.js'), /'back'|Γύρισα/);
});

test('Α4 χωρίς λογαριασμό: «Πριν φύγεις» πριν την έναρξη· το πλάνο γράφει τον αριθμό της χώρας', () => {
  const s = SRC('v4/trip.js');
  assert.match(s, /if\(!Cl\(\)&&bgDue\(\)\) beforeGo\(args\); else start\(args\);/);
  assert.match(s, /return \(b\.n\|\|0\)<3\|\|Date\.now\(\)-\(b\.t\|\|0\)>30\*864e5;/, '3 πρώτες εξόδους, μετά μία φορά τον μήνα');
  assert.match(s, /'⚠ '\+T\('Χωρίς αυτόματη ειδοποίηση','No automatic alert'\)/);
  assert.match(s, /T\('Άνοιξε ειδοποιήσεις ασφαλείας','Turn on safety alerts'\)/);
  assert.match(s, /T\('Στείλε το πλάνο μου \(χειροκίνητα\)','Send my plan \(manually\)'\)/);
  assert.match(s, /T\('Συνέχεια χωρίς αυτόματες ειδοποιήσεις','Continue without automatic alerts'\)/);
  assert.match(s, /κάλεσε το ',' If I am not back by then and do not answer, call '\)\+emNum\(s\)/);
  assert.match(s, /function emNum\(s\)\{[^\n]*B\.sosNear\.em\(p\)[^\n]*return '112'; \}/);
});

test('Α: βοήθεια ΕΛ/EN (το «Τι νέο» με αριθμό μπαίνει στο merge)', () => {
  const h = SRC('v4/help.js');
  assert.match(h, /r-overdue[\s\S]{0,200}Επιστροφή στις 17:00;[\s\S]{0,300}σύρε το «Γύρισα»/); assert.match(h, /Back at 17:00\?[\s\S]{0,300}slide «I am back»/);
});
