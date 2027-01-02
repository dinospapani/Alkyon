/* m14 (Μ1.57, Μ1.58): η απάντηση του server αφορά μόνο ό,τι στάλθηκε. Τρέχει την πραγματική pushTrip / trackPos / cond0Fill / dueSync του v4/trip.js με ψεύτικο server.
   Κάθε αίτημα απαντά όταν το πει το test, ώστε να δοκιμάζονται και οι δύο σειρές. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { ROOT } from './harness.mjs';
const TR = fs.readFileSync(path.join(ROOT, 'v4/trip.js'), 'utf8');
const cut = (a, b) => { const i = TR.indexOf(a), j = TR.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return TR.slice(i, j); };
const J = x => JSON.parse(JSON.stringify(x));
const settle = async () => { for (let i = 0; i < 12; i++) await new Promise(r => setImmediate(r)); };
const DUE = Date.now() + 36e5;
const trip = (id, o = {}) => ({ id, hbk: 'k-' + id, active: true, due: DUE, onSrv: 0, pgStart: 0, pgEnd: 0, name: 'Άννα', email: 'a@test.invalid', tuid: 'A', ...o });

function app(s0) {
  const st = { s: J(s0), uid: 'A', pend: [], reqs: [], calls: [], gps: [], ln: [] };
  const mk = (kind, body) => new Promise((ok, no) => st.reqs.push({ kind, body, uid: st.uid, ok: v => ok(v || { ok: true, json: async () => (body && /select=id,hb_key,status/.test(kind) ? [{ id: body.id, hb_key: body.hb_key, status: body.status }] : []) }), no: m => no(m ? new Error(m) : new TypeError('Failed to fetch')) }));
  const cl = { session: () => (st.uid ? { uid: st.uid, name: 'D' } : null), owner: () => (st.own ? { uid: st.own, ...(st.at ? { at: st.at } : {}) } : null), rest: (p, o = {}) => (o.as !== undefined && o.as !== st.uid ? Promise.reject(new Error('account changed')) : mk(p, o.body ? JSON.parse(o.body) : null)) };
  const load = () => J(st.s), save = s => { st.s = J(s); };
  const ls = { get: (k, d) => (k === 'alkyon-trip-pend' ? st.pend : k === 'alkyon-trip-pendu' ? J(st.pendu || d) : k === 'alkyon-safe' ? J(st.s) : k === 'alkyon-trip-pendmig' ? st.mig || d : d), set: (k, v) => { if (st.deny && st.deny.includes(k)) return false; if (k === 'alkyon-trip-pendmig') st.mig = v; if (k === 'alkyon-trip-pend') st.pend = v; if (k === 'alkyon-trip-pendu') st.pendu = J(v); if (k === 'alkyon-safe') st.s = J(v); } };
  const B = { EN: false, LANG: 'el', cloud: cl, pad: n => String(n).padStart(2, '0'), condAt: () => new Promise(r => { st.cond = r; }) };
  B.toast = () => {}; B.tripSheet = () => {};
  const LN = { addListener: (e, f) => { st.tap = f; }, cancel: async () => {}, schedule: async x => { st.ln.push(x.notifications); } };
  const src = `var extOK=true, srv='', hbkOK=true, locOK=true, extSup=true, extP=null, EN=false, KEY='alkyon-safe', PEND='alkyon-trip-pend', QP='', PUBK='', lastTrack=0, dueKey=null, DUE_ID=1, DUE_LEAD=15*60000;
    function sid(s){ return s.srvId||s.id||''; } function dueTxt(x){ return String(x); } function coCheck(){} function hasContact(d){ return !!(d.email||d.tgLinked); } function chanOk(d){ return hasContact(d); } function wNoDue(s){ return !!(s&&s.fromWatch&&s.noAlert); } function LNp(){ return LN; } function hm(ms){ return String(ms); }
    ${cut('function cName(s)', 'function extAt(')} ${cut('function who(s)', 'function extLine(')} ${cut('function sendExt()', 'function extTo(')}
    ${cut('function pushUid()', 'var hbkOK=true;')} GV=new Proxy({},{get:function(){ return 'n'; }});
    /* DOT-398-FINAL-1: εδώ οι έξοδοι θεωρούνται ξεκινημένες σε αυτό το άνοιγμα· ο έλεγχος όσων φορτώθηκαν από το κινητό έχει δικά του tests (m-trip-gate) */ ${cut('function safeLoc(s)', '/* άμεση ειδοποίηση επαφής')} ${cut('var pendMem={};', 'function retryEnd(')} function cUid(){ return pushUid(); } ${cut("var PMIG=", "try{ tripBind(true); }")} ${cut('function endPending()', 'var endEl')} ${cut('function trackPos()', '/* m-watch-return α')} ${cut('function cond0Fill()', 'function bms(')}
    ${cut('function dueSync()', 'B.tripDuePlan=')}
    ${cut("(function(){ var ln=LNp(); if(!ln||!ln.addListener)", "B.on('trip',dueSync);")}
    return {pushTrip,trackPos,cond0Fill,dueSync,pendFlush,pendAdd,tripOwner,tripBind,endPending,tripGen};`;
  const M = new Function('load', 'save', 'ls', 'Cl', 'T', 'battPct', 'fn', 'nativeSync', 'B', 'getPos', 'navigator', 'LN', 'fetch', 'setTimeout', 'back', 'dueSheet', 'extTo', src)(load, save, ls, () => (st.uid ? cl : null), a => a, () => 80,
    (...a) => { st.calls.push(a); return Promise.resolve(); }, () => {}, B, () => new Promise(r => st.gps.push(r)), { onLine: true }, LN, () => mk('ext', null).then(() => ({ status: 200, json: async () => ({ ok: true, sent: 1 }) })), (fn, ms) => { st.tm = { fn, ms }; }, () => { st.back = (st.back || 0) + 1; }, () => { st.sheet = (st.sheet || 0) + 1; }, async () => { st.ext = (st.ext || 0) + 1; });
  const posts = () => st.reqs.filter(r => r.kind === 'safety_trips' || /^safety_trips\?id=eq\.[^&]+&hb_key=.*select=id,hb_key,status$/.test(r.kind)) /* δηλωμένη αλλαγή DOT-398-FINAL-4: INSERT και μετά PATCH της ίδιας γενιάς */;
  return { st, M, posts };
}

test('Α σε αναμονή → τέλος Α → Έναρξη Β, το POST του Β αποτυγχάνει → αργό ΟΚ του Α: το Β ΔΕΝ γίνεται «έφτασε» και καμία ειδοποίηση έναρξης του Β', async () => {
  const { st, M, posts } = app(trip('old')); const a = M.pushTrip();
  st.s = trip('new'); const b = M.pushTrip(); posts()[1].no(); await b; assert.equal(st.s.synced, false);
  posts()[0].ok(); await settle();
  assert.equal(st.s.id, 'new'); assert.equal(st.s.synced, false); assert.equal(st.s.onSrv, 0); assert.deepEqual(st.calls, []);
  assert.deepEqual(st.pend, ['old'], 'η παλιά γράφτηκε αργά ως ανοιχτή → μπαίνει στην ουρά για κλείσιμο'); assert.ok(st.reqs.some(r => /id=eq\.old&hb_key=eq\.[^&]+&status=eq\.alerted/.test(r.kind) /* δηλωμένη αλλαγή DOT-398-FINAL-3: και η γενιά */));
  for (let i = 0; i < 4; i++) { st.reqs.forEach(r => r.ok()); await settle(); } await a; assert.deepEqual(st.pend, [], 'επιβεβαιώθηκε → βγήκε από την ουρά');
});
test('αργό ΟΚ του ΤΕΛΟΥΣ της παλιάς: τίποτα στη νέα, τίποτα στην ουρά', async () => {
  const { st, M, posts } = app(trip('old', { active: false, pgStart: 1 })); const a = M.pushTrip(); st.s = trip('new', { synced: false }); posts()[0].ok(); await a;
  assert.equal(st.s.synced, false); assert.equal(st.s.pgEnd, 0); assert.deepEqual(st.pend, []); assert.deepEqual(st.calls, []);
});
test('αργή ΑΠΟΤΥΧΙΑ της παλιάς δεν χαλά τη νέα που έφτασε', async () => {
  const { st, M, posts } = app(trip('old')); const a = M.pushTrip(); st.s = trip('new'); const b = M.pushTrip(); posts()[1].ok(); await b; posts()[0].no(); await a;
  assert.equal(st.s.synced, true); assert.equal(st.s.onSrv, 1);
});
test('ίδιο id, άλλη γενιά (hbk): το παλιό ΟΚ δεν μετρά, ξαναστέλνεται η τωρινή', async () => {
  const { st, M, posts } = app(trip('w1')); const a = M.pushTrip(); st.s = trip('w1', { hbk: 'k2' }); posts()[0].ok(); await settle();
  assert.equal(st.s.synced, false); assert.equal(st.s.onSrv, 0); assert.equal(posts()[1].body.hb_key, 'k2'); posts()[1].ok(); await a; assert.equal(st.s.synced, true); assert.equal(st.s.onSrv, 1);
});
test('⚠ SOS που δεν έφυγε: αργό ΟΚ από πριν το SOS δεν το σημειώνει ως σταλμένο, και το SOS ξαναφεύγει', async () => {
  const { st, M, posts } = app(trip('t')); const a = M.pushTrip(); st.s.due = Date.now() - 60000; st.s.sosAt = Date.now(); const b = M.pushTrip(); posts()[1].no(); await b; assert.equal(st.s.synced, false);
  posts()[0].ok(); await settle(); assert.equal(st.s.synced, false); assert.equal(posts().length, 3); assert.equal(posts()[2].body.due_at, new Date(st.s.due).toISOString()); posts()[2].no(); await a; assert.equal(st.s.synced, false);
});
test('⚠ τέλος χωρίς σήμα: αργό ΟΚ της ανοιχτής δεν κρύβει ότι το τέλος δεν έφτασε, και το τέλος ξαναφεύγει', async () => {
  const { st, M, posts } = app(trip('t')); const a = M.pushTrip(); st.s.active = false; const b = M.pushTrip(); posts()[1].no(); await b; posts()[0].ok(); await settle();
  assert.equal(st.s.synced, false); assert.equal(st.s.onSrv, 1, 'ο server την ξέρει ανοιχτή → η ένδειξη «δεν επιβεβαιώθηκε» φαίνεται'); assert.equal(posts()[2].body.status, 'done'); posts()[2].ok(); await a; assert.equal(st.s.synced, true);
});
test('τέλος που έφτασε πρώτο, και μετά το αργό ΟΚ της ανοιχτής: ξαναστέλνεται «done» (ο server μπορεί να την ξανάνοιξε)', async () => {
  const { st, M, posts } = app(trip('t')); const a = M.pushTrip(); st.s.active = false; const b = M.pushTrip(); posts()[1].ok(); await b; assert.equal(st.s.synced, true);
  posts()[0].ok(); await settle(); assert.equal(posts().length, 3); assert.equal(posts()[2].body.status, 'done'); posts()[2].ok(); await a; assert.equal(st.s.synced, true);
});
test('άλλος λογαριασμός ή αποσύνδεση πριν από την απάντηση: ΟΚ δεν γράφεται· αποτυχία της ίδιας εξόδου γράφεται', async () => {
  for (const u of ['B', '']) { const { st, M, posts } = app(trip('t')); const a = M.pushTrip(); st.uid = u; posts()[0].ok(); await a; assert.equal(st.s.synced, undefined); assert.equal(st.s.onSrv, 0); assert.deepEqual(st.calls, []); }
  const { st, M, posts } = app(trip('t', { synced: true })); const a = M.pushTrip(); st.uid = ''; posts()[0].no(); await a; assert.equal(st.s.synced, false, 'ποτέ «SOS στάλθηκε» με σύνδεση που έληξε');
});
test('κανονική ροή ίδια: ένα αίτημα, synced / onSrv / έναρξη μία φορά· νέα θέση στο μεταξύ δεν μετρά ως αλλαγή', async () => {
  const { st, M, posts } = app(trip('t')); const a = M.pushTrip(); st.s.last = { lat: 1, lon: 2, t: 3 }; posts()[0].ok(); await a;
  assert.equal(posts().length, 1); assert.equal(st.s.synced, true); assert.equal(st.s.onSrv, 1); assert.deepEqual(st.calls, [['trip', 't', 'start']]); assert.equal(st.s.last.lat, 1);
});
test('GPS και καιρός που ζήτησε η παλιά έξοδος δεν γράφονται στη νέα (ούτε με ίδιο id)', async () => {
  for (const nw of [trip('new'), trip('old', { hbk: 'k2' })]) { const { st, M, posts } = app(trip('old', { start: 1, cond0: { lat: 34, lon: 32 } })); const a = M.trackPos(); M.cond0Fill();
    st.s = { ...nw, cond0: { lat: 35, lon: 33 } }; st.gps[0]({ lat: 34.7, lon: 32.4 }); st.cond({ press: 1000, cond: { src: 'fc' } }); await a; await settle(); assert.equal(st.s.last, undefined); assert.deepEqual(st.s.cond0, { lat: 35, lon: 33 }); assert.equal(posts().length, 0); }
});
test('παράταση που εκκρεμεί ή απέτυχε: οι υπενθυμίσεις μένουν στην παλιά ώρα· με επιβεβαίωση πάνε στη νέα', async () => {
  const nd = DUE + 30 * 60000;
  for (const [x, due] of [['pend', DUE], ['fail', DUE], ['sent', nd], ['srv', nd]]) { const { st, M } = app(trip('t', { due: nd, onSrv: 1, extN: { due: nd, prev: DUE, st: x } })); M.dueSync(); await settle();
    const n = st.ln[0]; assert.deepEqual(n.map(k => k.schedule.at.getTime()), [due - 15 * 60000, due, due + 5 * 60000, due + 10 * 60000], x); assert.ok(n[0].body.includes(String(due + 15 * 60000)), 'ώρα ειδοποίησης επαφής'); assert.equal(n[0].extra.due, due); assert.equal(n[0].extra.req, nd); }
  const { st, M } = app(trip('t', { due: nd, onSrv: 1, extN: { due: nd, prev: DUE, st: 'pend' } })); M.dueSync(); await settle(); st.s.extN.st = 'sent'; M.dueSync(); await settle(); assert.equal(st.ln.length, 2, 'ξαναπρογραμματίζονται μόλις επιβεβαιωθεί'); assert.equal(st.ln[1][1].schedule.at.getTime(), nd);
});
test('Ασφάλεια: το payload και η σειρά των αιτημάτων της pushTrip είναι ίδια με το main 963ba89 (άλλαξε μόνο τι σημαίνει η απάντηση)', () => {
  const p = TR.slice(TR.indexOf('function pushTrip(noExt){')), i = p.indexOf('var base={id:'), seg0 = p.slice(i, p.indexOf('\n    .then(function(){', i)),
    /* δηλωμένη αλλαγή DOT-398-FINAL-2 / 4: άλλαξε μόνο ΠΩΣ γράφεται (INSERT, μετά PATCH της ίδιας γενιάς, αντί για upsert) και το id της δήλωσης (sid). Με τα δύο αυτά στη θέση τους το payload και η σειρά είναι ακριβώς τα ίδια */
    seg = seg0.replace('var base={id:sid(s),', 'var base={id:s.id,').replace(/(silence_min:s\.noAlert\?0:\(s\.sil\|\|0\)\}\));/, "$1, H={Prefer:'resolution=merge-duplicates,return=minimal'};").replace(/  \/\* DOT-398-FINAL-2[\s\S]*?\*\/\n  var gk=[\s\S]*?GN\[gk\]=0; \} \}\); \};\n/, "  var post=function(o){ return cl.rest('safety_trips',{method:'POST',headers:H,body:JSON.stringify(o),as:who0}); };\n");
  assert.notEqual(seg0, seg);
  assert.equal(seg.split(',as:who0').length, 2, 'η μόνη διαφορά: ποιος λογαριασμός επιτρέπεται να το στείλει'); assert.equal(crypto.createHash('sha256').update(seg.replace(',as:who0', '')).digest('hex').slice(0, 16), '6f392398106a53c0');
});

/* ---------- DOT-M14-REVIEW-01 §3: κάθε αποστολή, νέα προσπάθεια και ουρά δεμένη με λογαριασμό και γενιά εξόδου ---------- */
const SCHEMA = 'HTTP 400 {"code":"PGRST204","message":"Could not find the \'em\' column"}';
test('⚠ Α στέλνει → σφάλμα στήλης → στο μεταξύ μπήκε ο Β: καμία εφεδρική αποστολή της εξόδου του Α με τον Β', async () => {
  const { st, M, posts } = app(trip('t', { tuid: 'A' })); const a = M.pushTrip(); st.uid = 'B'; posts()[0].no(SCHEMA); await a; assert.equal(posts().length, 1); assert.ok(!st.reqs.some(r => r.uid === 'B')); assert.equal(st.s.synced, false); assert.deepEqual(st.calls, []);
  const c = app(trip('t', { tuid: 'A' })), b = c.M.pushTrip(); c.posts()[0].no(SCHEMA); await settle(); assert.equal(c.posts().length, 2, 'ο ίδιος: η εφεδρική μορφή φεύγει όπως πριν'); c.posts()[1].ok(); await b; assert.equal(c.st.s.synced, true);
});
test('⚠ έξοδος του Α με συνδεδεμένο τον Β: δεν στέλνεται ούτε ενεργή ούτε το τέλος της· με τον Α στέλνεται· χωρίς σημάδι δένεται στο πρώτο άνοιγμα με τον ιδιοκτήτη που είχε ήδη γράψει η παλιά έκδοση', async () => {
  for (const o of [{ tuid: 'A' }, { tuid: 'A', active: false, synced: false, onSrv: 1 }, { tuid: undefined }]) { const { st, M, posts } = app(trip('t', o)); st.own = 'A'; st.uid = 'B'; M.tripBind(true); await M.pushTrip(); assert.equal(st.reqs.length, 0); assert.equal(st.s.synced, false); assert.equal(M.endPending(), 0);
    st.uid = 'A'; const p = M.pushTrip(); posts()[0].ok(); await p; assert.equal(st.s.synced, true); assert.equal(st.s.tuid, 'A'); }
});
test('⚠ SOS: το στέλνει όποιος το πάτησε, και πάνω σε έξοδο άλλου· SOS του Α δεν φεύγει με τον Β· αργή αποτυχία του Α δεν σβήνει το «έφτασε» του Β', async () => {
  let x = app(trip('t', { tuid: 'A', noAlert: true, sosAt: 5, sosU: 'B' })); x.st.uid = 'B'; let p = x.M.pushTrip(); assert.equal(x.posts()[0].body.start_sent, true); x.posts()[0].ok(); await p; assert.equal(x.st.s.synced, true); assert.equal(x.st.s.tuid, 'A');
  x = app(trip('t', { tuid: 'A', noAlert: true, sosAt: 5, sosU: 'A', synced: true })); x.st.uid = 'B'; await x.M.pushTrip(); assert.equal(x.st.reqs.length, 0); assert.equal(x.st.s.synced, false, 'ποτέ «στάλθηκε»');
  x = app(trip('t', { noAlert: true, sosAt: 5, sosU: 'A' })); p = x.M.pushTrip(); x.st.uid = 'B'; x.st.s.sosU = 'B'; const q = x.M.pushTrip(); x.posts()[1].ok(); await q; x.posts()[0].no(); await p; assert.equal(x.st.s.synced, true);
  x = app(trip('t', { noAlert: true })); await x.M.pushTrip(); assert.equal(x.st.reqs.length, 0, 'χωρίς ειδοποίηση και χωρίς SOS: τίποτα, όπως πριν');
});
test('⚠ ουρά: έξοδος του Α δεν κλείνει με τον Β ούτε περνά για κλεισμένη· κλείνει όταν γυρίσει ο Α· αλλαγή λογαριασμού στη μέση την κρατά στην ουρά', async () => {
  const { st, M } = app(trip('n', { active: false, synced: true })); M.pendAdd('old', 'A', 'k-old'); st.uid = 'B'; await M.pendFlush(); assert.equal(st.reqs.length, 0); assert.deepEqual(st.pend, ['old']); assert.equal(M.endPending(), 0);
  st.uid = 'A'; assert.equal(M.endPending(), 1); let p = M.pendFlush(); await settle(); st.uid = 'B'; st.reqs.forEach(r => r.ok()); await p; assert.deepEqual(st.pend, ['old']); assert.ok(st.reqs.every(r => r.uid === 'A'));
  st.uid = 'A'; p = M.pendFlush(); for (let i = 0; i < 4; i++) { st.reqs.forEach(r => r.ok()); await settle(); } await p; assert.deepEqual(st.pend, []);
  const y = app(trip('n', { active: false })); y.st.pend = ['παλιά']; y.st.own = 'A'; y.M.tripBind(true); y.st.own = 'B'; y.st.uid = 'B'; await y.M.pendFlush(); assert.equal(y.st.reqs.length, 0, 'παλιά εγγραφή χωρίς σημάδι δένεται με τον τότε ιδιοκτήτη, όχι με τον νέο');
});
test('⚠ έξοδος του Α που συνέχισε χωρίς ειδοποίηση με τον Β: όταν ξαναμπεί ο Α ξαναστέλνεται, και αν τελείωσε στο μεταξύ στέλνεται το τέλος', async () => {
  for (const end of [false, true]) { const { st, M, posts } = app(trip('t', { tuid: 'A', synced: true, onSrv: 1 })); st.uid = 'B'; assert.equal(M.tripOwner(), true); assert.equal(st.s.noAlert, true); if (end) st.s.active = false; await M.pushTrip(); assert.equal(st.reqs.length, 0);
    st.uid = 'A'; M.tripOwner(); assert.equal(st.s.noAlert, false); assert.equal(posts()[0].body.status, end ? 'done' : 'active'); assert.equal(posts()[0].uid, 'A'); }
});
test('η κλήση έναρξης του Α που απέτυχε δεν γράφει τίποτα σε νέα έξοδο, νέα γενιά ή με άλλον λογαριασμό', () => {
  const s = TR.slice(TR.indexOf('function pushTrip(noExt){')); assert.match(s, /z0=function\(k\)\{ var z=load\(\); if\(z\.id===q\.id&&z\.hbk===q\.hbk&&pushUid\(\)===who0\)/); assert.equal(s.slice(0, 9000).split("z0('pg").length, 3);
});
test('⚠ «Γύρισα» από ειδοποίηση: κλείνει μόνο την έξοδο που τη βγάζει, και ξαναελέγχεται πριν κλείσει (400 ms)', async () => {
  const t0 = trip('t', { hbk: 'aaaaaaaa11' }), tap = (x, g = 'aaaaaaaa') => x.st.tap({ actionId: 'back', notification: { extra: { alkDue: 1, id: 't', g, due: DUE, req: DUE } } });
  let x = app(t0); tap(x); assert.equal(x.st.tm.ms, 400); x.st.tm.fn(); assert.equal(x.st.back, 1);
  for (const ch of [s => { s.s = trip('new', { due: DUE }); }, s => { s.s.hbk = 'bbbbbbbb22'; }, s => { s.s.due = DUE + 6e5; }, s => { s.uid = 'B'; }, s => { s.s.active = false; }]) { x = app(t0); tap(x); ch(x.st); x.st.tm.fn(); assert.equal(x.st.back, undefined, 'άλλαξε μέσα στα 400 ms → δεν κλείνει τίποτα'); }
  x = app(trip('t', { hbk: 'bbbbbbbb22' })); tap(x); x.st.tm.fn(); assert.equal(x.st.back, undefined, 'ίδιο id και ίδια ώρα, άλλη Έναρξη'); assert.equal(x.st.sheet, 1);
  x = app(t0); tap(x, undefined); tap({ st: { tap: x.st.tap } }, null); x.st.tm.fn(); assert.equal(x.st.back, undefined, 'ειδοποίηση παλιάς έκδοσης χωρίς γενιά: ανοίγει το φύλλο');
});
test('⚠ «Γύρισα» που περιμένει τα σημεία του παρασκηνίου δεν κλείνει έξοδο που ξεκίνησε στο μεταξύ', () => {
  const mk = new Function('load', 'NT', 'mergeQ', 'setTimeout', 'log', `var endHow=''; ${cut('function back(endAt,merged){', '  /* 1.14.48: endAt')} log.push(1); } return back;`);
  for (const [nw, n] of [[trip('new'), 0], [trip('t', { hbk: 'k2' }), 0], [null, 1]]) { let s = trip('t'), go; const log = []; mk(() => s, () => true, () => ({ then: f => { go = f; } }), () => {}, log)(); if (nw) s = nw; go(); assert.equal(log.length, n); }
});
/* ---------- DOT-M14-REVIEW-02 §2: άγνωστος ιδιοκτήτης ---------- */
const again = (x, uid, own, at) => { const y = app(x.st.s); Object.assign(y.st, { pend: J(x.st.pend), pendu: x.st.pendu && J(x.st.pendu), mig: x.st.mig, uid, own, at }); y.M.tripBind(true); return y; };
test('⚠ ουρά: το σημάδι δεν γράφτηκε + επανεκκίνηση + νέος λογαριασμός (ή και ο ίδιος) → κανένα PATCH / SELECT, και η έξοδος μένει στην ουρά', async () => {
  const x = app(trip('n', { active: false, synced: true })); x.st.own = 'A'; x.M.tripBind(true); x.st.deny = ['alkyon-trip-pendu']; x.M.pendAdd('old', 'A'); assert.deepEqual(x.st.pend, ['old']); assert.equal(x.st.pendu, undefined);
  for (const [uid, own, at] of [['B', 'B', 9], ['B', 'A', undefined], ['B', '', undefined], ['A', 'A', undefined]]) { const y = again(x, uid, own, at); y.M.tripOwner(); y.M.pendFlush(); await settle(); assert.equal(y.st.reqs.length, 0, uid + '/' + own); assert.deepEqual(y.st.pend, ['old']); assert.equal(y.M.endPending(), 0); }
  x.st.deny = null; x.M.tripOwner(); assert.deepEqual(x.st.pendu, { old: 'A' }, 'με χώρο, πριν κλείσει η εφαρμογή, το σημάδι γράφεται'); const z = again(x, 'B', 'B', 9); z.M.pendFlush(); await settle(); assert.equal(z.st.reqs.length, 0);
  const a = again(x, 'A', 'B', 9), p = a.M.pendFlush(); for (let i = 0; i < 4; i++) { a.st.reqs.forEach(r => r.ok()); await settle(); } await p; assert.deepEqual(a.st.pend, [], 'γνωστός Α: κλείνει όταν γυρίσει'); assert.ok(a.st.reqs.length && a.st.reqs.every(r => r.uid === 'A'));
});
test('⚠ παλιά ουρά και παλιά έξοδος χωρίς σημάδι: χωρίς ιδιοκτήτη, ή με ιδιοκτήτη που γράφτηκε μόλις τώρα, δεν αποδίδονται σε κανέναν· με ιδιοκτήτη παλιάς έκδοσης πάνε σε αυτόν', async () => {
  for (const [own, at] of [['', undefined], ['B', 9]]) { const x = app(trip('t', { tuid: undefined, synced: false, onSrv: 1 })); Object.assign(x.st, { pend: ['old'], uid: 'B', own, at }); x.M.tripBind(true); assert.equal(x.st.s.tuid, undefined); x.st.own = 'B'; x.st.at = 9; assert.equal(x.M.tripOwner(), true); x.M.pushTrip(); await settle(); x.M.pendFlush(); await settle(); assert.equal(x.st.reqs.length, 0); assert.deepEqual(x.st.pend, ['old']);
    assert.equal(x.st.s.naU, '?', 'κρατιέται ως άγνωστου'); x.M.pendAdd('t', x.st.s.naU); x.M.pendFlush(); await settle(); assert.equal(x.st.reqs.length, 0); assert.deepEqual(x.st.pend, ['old', 't']); }
  const y = app(trip('t', { tuid: undefined })); Object.assign(y.st, { pend: ['old'], uid: 'A', own: 'A' }); y.M.tripBind(true); assert.equal(y.st.s.tuid, 'A'); assert.deepEqual(y.st.pendu, { old: 'A' });
  const d = app(trip('t', { tuid: undefined })); Object.assign(d.st, { pend: ['old'], uid: 'A', own: 'A', deny: ['alkyon-trip-pendu'] }); d.M.tripBind(true); assert.equal(d.st.mig, undefined, 'η μεταφορά δεν μετρά ως έγινε αν δεν γράφτηκε'); d.M.pendFlush(); await settle(); assert.equal(d.st.reqs.length, 0);
});
test('χωρίς λογαριασμό: τίποτα δεν στέλνεται, η έξοδος μένει όπως είναι· την παίρνει ο ιδιοκτήτης του κινητού όταν συνδεθεί, όχι άλλος· SOS πάνω σε έξοδο άγνωστου το στέλνει όποιος το πάτησε', async () => {
  for (const [uid, ok] of [['A', true], ['B', false]]) { const x = app(trip('t', { tuid: '' })); x.st.uid = ''; x.st.own = 'A'; x.M.tripBind(true); x.M.pushTrip(); await settle(); assert.equal(x.st.reqs.length, 0); assert.equal(x.st.s.active, true); assert.ok(!x.st.s.noAlert); x.st.uid = uid; x.M.tripOwner(); const p = x.M.pushTrip(); assert.equal(x.posts().length, ok ? 1 : 0); x.posts().forEach(r => r.ok()); await p; }
  const s = app(trip('t', { tuid: undefined, sosAt: 5, sosU: 'B' })); s.st.uid = 'B'; const p = s.M.pushTrip(); assert.equal(s.posts().length, 1); s.posts()[0].ok(); await p; assert.equal(s.st.s.synced, true);
});
