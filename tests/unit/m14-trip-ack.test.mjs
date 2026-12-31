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
const trip = (id, o = {}) => ({ id, hbk: 'k-' + id, active: true, due: DUE, onSrv: 0, pgStart: 0, pgEnd: 0, name: 'Άννα', email: 'a@test.invalid', ...o });

function app(s0) {
  const st = { s: J(s0), uid: 'A', pend: [], reqs: [], calls: [], gps: [], ln: [] };
  const mk = (kind, body) => new Promise((ok, no) => st.reqs.push({ kind, body, uid: st.uid, ok: v => ok(v || { ok: true, json: async () => [] }), no: () => no(new TypeError('Failed to fetch')) }));
  const cl = { session: () => (st.uid ? { uid: st.uid, name: 'D' } : null), rest: (p, o = {}) => mk(p, o.body ? JSON.parse(o.body) : null) };
  const load = () => J(st.s), save = s => { st.s = J(s); };
  const ls = { get: (k, d) => (k === 'alkyon-trip-pend' ? st.pend : k === 'alkyon-safe' ? J(st.s) : d), set: (k, v) => { if (k === 'alkyon-trip-pend') st.pend = v; if (k === 'alkyon-safe') st.s = J(v); } };
  const B = { EN: false, LANG: 'el', cloud: cl, pad: n => String(n).padStart(2, '0'), condAt: () => new Promise(r => { st.cond = r; }) };
  const LN = { cancel: async () => {}, schedule: async x => { st.ln.push(x.notifications); } };
  const src = `var extOK=true, srv='', hbkOK=true, locOK=true, extSup=true, extP=null, EN=false, KEY='alkyon-safe', PEND='alkyon-trip-pend', QP='', PUBK='', lastTrack=0, dueKey=null, DUE_ID=1, DUE_LEAD=15*60000;
    function hasContact(d){ return !!(d.email||d.tgLinked); } function chanOk(d){ return hasContact(d); } function wNoDue(s){ return !!(s&&s.fromWatch&&s.noAlert); } function LNp(){ return LN; } function hm(ms){ return String(ms); }
    ${cut('function cName(s)', 'function extAt(')} ${cut('function who(s)', 'function extLine(')} ${cut('function sendExt()', 'function extTo(')}
    ${cut('function pushUid()', 'var hbkOK=true;')} ${cut('function safeLoc(s)', '/* άμεση ειδοποίηση επαφής')} ${cut('function pendAdd(id)', 'function retryEnd(')} ${cut('function trackPos()', '/* m-watch-return α')} ${cut('function cond0Fill()', 'function bms(')}
    ${cut('function dueSync()', 'B.tripDuePlan=')}
    return {pushTrip,trackPos,cond0Fill,dueSync};`;
  const M = new Function('load', 'save', 'ls', 'Cl', 'T', 'battPct', 'fn', 'nativeSync', 'B', 'getPos', 'navigator', 'LN', 'fetch', src)(load, save, ls, () => (st.uid ? cl : null), a => a, () => 80,
    (...a) => { st.calls.push(a); return Promise.resolve(); }, () => {}, B, () => new Promise(r => st.gps.push(r)), { onLine: true }, LN, () => mk('ext', null).then(() => ({ status: 200, json: async () => ({ ok: true, sent: 1 }) })));
  const posts = () => st.reqs.filter(r => r.kind === 'safety_trips');
  return { st, M, posts };
}

test('Α σε αναμονή → τέλος Α → Έναρξη Β, το POST του Β αποτυγχάνει → αργό ΟΚ του Α: το Β ΔΕΝ γίνεται «έφτασε» και καμία ειδοποίηση έναρξης του Β', async () => {
  const { st, M, posts } = app(trip('old')); const a = M.pushTrip();
  st.s = trip('new'); const b = M.pushTrip(); posts()[1].no(); await b; assert.equal(st.s.synced, false);
  posts()[0].ok(); await settle();
  assert.equal(st.s.id, 'new'); assert.equal(st.s.synced, false); assert.equal(st.s.onSrv, 0); assert.deepEqual(st.calls, []);
  assert.deepEqual(st.pend, ['old'], 'η παλιά γράφτηκε αργά ως ανοιχτή → μπαίνει στην ουρά για κλείσιμο'); assert.ok(st.reqs.some(r => /id=eq\.old&status=eq\.alerted/.test(r.kind)));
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
  const p = TR.slice(TR.indexOf('function pushTrip(noExt){')), i = p.indexOf('var base={id:s.id'), seg = p.slice(i, p.indexOf('\n    .then(function(){', i));
  assert.equal(crypto.createHash('sha256').update(seg).digest('hex').slice(0, 16), '6f392398106a53c0');
});
