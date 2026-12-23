/* m-sync-fix (23/12/2026, Μ12.17): μία ανανέωση σύνδεσης τη φορά, πραγματική ακύρωση της αργής περιοδικής ερώτησης,
   και ο έλεγχος δυνατότητας του server δεν γράφει «v 0» από ένα περαστικό σφάλμα. Tests συμπεριφοράς στο πραγματικό store.js. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FakeServer, device } from './harness.mjs';

const settle = async () => { for (let i = 0; i < 40; i++) await new Promise(r => setImmediate(r)); };
const R = (status, json) => ({ ok: status >= 200 && status < 300, status, headers: { get: () => null }, json: async () => json, text: async () => JSON.stringify(json), blob: async () => null });
/* τυλίγει το fetch της συσκευής: μετρά / ελέγχει τα αιτήματα token· tok(n, body) → απάντηση ή υπόσχεση */
function auth(d, tok) { const f = d.ctx.fetch; d.tokens = []; d.ctx.fetch = async (u, o = {}) => { if (/\/auth\/v1\/token/.test(u)) { const b = JSON.parse(o.body); d.tokens.push(b.refresh_token); return tok(d.tokens.length, b); } return f(u, o); }; return d; }
const fresh = n => R(200, { access_token: 't' + n, refresh_token: 'r' + n, expires_in: 3600 });
const expire = d => { const s = d.ls.get('alkyon-sess'); s.exp = Date.now() - 1000; d.ls.set('alkyon-sess', s); };
const one = async () => { const srv = new FakeServer(), d = device(srv); d.store.save('spots', { name: 'Α', lat: 34.7, lon: 33 }); await d.sync(); return { srv, d }; };

test('ληγμένη συνεδρία, τρία αιτήματα μαζί → ΕΝΑ αίτημα token, και τα τρία πετυχαίνουν', async () => {
  const { d } = await one(); auth(d, n => fresh(n)); expire(d);
  const rs = await Promise.all([1, 2, 3].map(() => d.cloud.rest('records?select=kind,id&limit=1')));
  assert.equal(d.tokens.length, 1); assert.deepEqual(d.tokens, ['r']); assert.ok(rs.every(r => r.ok));
  assert.equal(d.ls.get('alkyon-sess').refresh_token, 'r1');
});

test('401 σε δύο αιτήματα μαζί → μία ανανέωση· το δεύτερο χρησιμοποιεί τη νέα συνεδρία χωρίς δικό του αίτημα', async () => {
  const { d } = await one(); auth(d, n => fresh(n)); const f = d.ctx.fetch; let rej = 0;
  d.ctx.fetch = async (u, o = {}) => { if (/rest\/v1\/records/.test(u) && /Bearer t$/.test(o.headers.Authorization) && rej < 2) { rej++; return R(401, { message: 'JWT expired' }); } return f(u, o); };
  const rs = await Promise.all([1, 2].map(() => d.cloud.rest('records?select=kind,id&limit=1')));
  assert.equal(rej, 2); assert.equal(d.tokens.length, 1); assert.ok(rs.every(r => r.ok));
});

test('αποτυχημένη ανανέωση δεν «κολλάει»: η επόμενη κλήση στέλνει νέο αίτημα', async () => {
  const { d } = await one(); auth(d, n => n === 1 ? R(500, { message: 'boom' }) : fresh(n)); expire(d);
  await assert.rejects(() => d.cloud.rest('records?select=kind,id&limit=1'));
  const r = await d.cloud.rest('records?select=kind,id&limit=1'); assert.ok(r.ok); assert.equal(d.tokens.length, 2);
});

test('αποσύνδεση ή άλλος λογαριασμός πριν απαντήσει η ανανέωση → η παλιά συνεδρία ΔΕΝ ξαναγράφεται', async () => {
  for (const mode of ['out', 'other']) {
    const { d } = await one(); let go; const gate = new Promise(r => { go = r; });
    auth(d, async n => { await gate; return fresh(n); }); expire(d);
    const p = d.cloud.rest('records?select=kind,id&limit=1').catch(e => e); await settle();
    if (mode === 'out') d.mem.delete('alkyon-sess'); else d.ls.set('alkyon-sess', { access_token: 'B', refresh_token: 'rB', exp: Date.now() + 3600e3, uid: 'u2', email: 'u2@x' });
    go(); await p; await settle();
    const s = d.ls.get('alkyon-sess', null);
    if (mode === 'out') assert.equal(s, null, 'μετά την αποσύνδεση δεν υπάρχει συνεδρία'); else { assert.equal(s.uid, 'u2'); assert.equal(s.refresh_token, 'rB'); }
  }
});

test('άλλος ανανέωσε ήδη (άλλη καρτέλα): το 401 του παλιού token δεν στέλνει αίτημα token', async () => {
  const { d } = await one(); auth(d, n => fresh(n)); const f = d.ctx.fetch; let first = true;
  d.ctx.fetch = async (u, o = {}) => { if (/rest\/v1\/records/.test(u) && first) { first = false; d.ls.set('alkyon-sess', Object.assign(d.ls.get('alkyon-sess'), { access_token: 'tX', refresh_token: 'rX' })); return R(401, {}); } return f(u, o); };
  const r = await d.cloud.rest('records?select=kind,id&limit=1'); assert.ok(r.ok); assert.equal(d.tokens.length, 0);
});

test('αργή περιοδική ερώτηση: το αίτημα παίρνει signal και ακυρώνεται όταν λήξει το όριο· η ερώτηση ελευθερώνεται', async () => {
  const { d } = await one(); const f = d.ctx.fetch; let sig = null;
  d.ctx.fetch = (u, o = {}) => { if (/records\?select=kind,id&/.test(u)) { sig = o.signal; return new Promise(() => {}); } return f(u, o); };
  d.timers.length = 0; const p = d.cloud.live.peek(); await settle();
  assert.ok(sig, 'το αίτημα έχει signal'); assert.equal(sig.aborted, false);
  const t = d.timers.find(x => x.ms === 12000); assert.ok(t, 'όριο 12″'); t.fn();
  assert.equal(await p, false); assert.equal(sig.aborted, true); assert.equal(d.cloud.live.ok(), true, 'η επόμενη ερώτηση μπορεί να τρέξει');
});

test('έλεγχος δυνατότητας server: περαστικό σφάλμα κρατά τη γνωστή τιμή και ξαναρωτά σε 5′· μόνο 404 + PGRST202 γράφει «δεν υπάρχει»', async () => {
  const { d } = await one(); const K = 'alkyon-sync-srv'; const c0 = d.ls.get(K); assert.ok(c0 && c0.v >= 2, 'ο ψεύτικος server έχει σταδιακή λήψη');
  const f = d.ctx.fetch; let mode = '500', asked = 0;
  d.ctx.fetch = async (u, o = {}) => { if (/rpc\/alkyon_sync_version/.test(u)) { asked++; if (mode === '500') return R(500, { message: 'x' }); if (mode === '404') return R(404, { code: 'PGRST202', message: 'no function' }); if (mode === 'net') throw new Error('Failed to fetch'); } return f(u, o); };
  const old = { v: c0.v, t: Date.now() - 25 * 3600e3 };            /* η γνωστή τιμή έληξε */
  d.ls.set(K, old); await d.sync(); let c = d.ls.get(K);
  assert.equal(asked, 1); assert.equal(c.v, c0.v); assert.equal(c.t, old.t, 'η ώρα της γνωστής τιμής δεν ανανεώθηκε'); assert.ok(c.r > Date.now() + 4 * 60000 && c.r <= Date.now() + 5 * 60000 + 1000);
  assert.equal(d.cloud.live.ok(), true, 'η ζωντανή λήψη δεν κόβεται');
  await d.sync(); assert.equal(asked, 1, 'μέσα στα 5′ δεν ξαναρωτά');
  mode = 'net'; d.ls.set(K, old); await d.sync(); assert.equal(d.ls.get(K).v, c0.v);
  mode = '404'; d.ls.set(K, old); await d.sync(); c = d.ls.get(K); assert.equal(c.v, 0); assert.ok(Date.now() - c.t < 5000);
  /* χωρίς γνωστή τιμή και με σφάλμα: τίποτα γραμμένο */
  mode = '500'; d.mem.delete(K); await d.sync(); assert.equal(d.ls.get(K, null), null);
});

test('το όνομα γράφεται πάνω στην ΤΩΡΙΝΗ συνεδρία (δεν σβήνει ανανέωση που έγινε στο μεταξύ)', async () => {
  const { d } = await one(); const f = d.ctx.fetch;
  d.ctx.fetch = async (u, o = {}) => { if (/auth\/v1\/user/.test(u)) { d.ls.set('alkyon-sess', Object.assign(d.ls.get('alkyon-sess'), { access_token: 't9', refresh_token: 'r9' })); return R(200, {}); } return f(u, o); };
  await d.cloud.setName('Dinos'); const s = d.ls.get('alkyon-sess'); assert.equal(s.name, 'Dinos'); assert.equal(s.refresh_token, 'r9');
});

test('το token απορρίπτεται (invalid_grant) αλλά υπάρχει ήδη νεότερη συνεδρία του ίδιου λογαριασμού → χρησιμοποιείται αυτή, καμία αποσύνδεση', async () => {
  const { d } = await one(); let go; const gate = new Promise(r => { go = r; });
  auth(d, async () => { await gate; return R(400, { error: 'invalid_grant', error_description: 'Invalid Refresh Token: Already Used' }); }); expire(d);
  const p = d.cloud.rest('records?select=kind,id&limit=1'); await settle();
  d.ls.set('alkyon-sess', Object.assign(d.ls.get('alkyon-sess'), { access_token: 'tN', refresh_token: 'rN', exp: Date.now() + 3600e3 }));
  go(); const r = await p; assert.ok(r.ok); assert.equal(d.ls.get('alkyon-sess').refresh_token, 'rN');
});

test('όνομα: μετά από αποσύνδεση ή άλλον λογαριασμό όσο έτρεχε το αίτημα δεν γράφεται τίποτα', async () => {
  for (const mode of ['out', 'other']) {
    const { d } = await one(); const f = d.ctx.fetch;
    d.ctx.fetch = async (u, o = {}) => { if (/auth\/v1\/user/.test(u)) { if (mode === 'out') d.mem.delete('alkyon-sess'); else d.ls.set('alkyon-sess', { access_token: 'B', refresh_token: 'rB', exp: Date.now() + 3600e3, uid: 'u2', email: 'u2@x', name: 'Άλλος' }); return R(200, {}); } return f(u, o); };
    await d.cloud.setName('Dinos'); const s = d.ls.get('alkyon-sess', null);
    if (mode === 'out') assert.equal(s, null); else assert.equal(s.name, 'Άλλος');
  }
});

/* έλεγχος ChatGPT 23/12: τα δύο χρονικά όρια της ανανέωσης (τα χρονόμετρα της «συσκευής» τα πατάμε με το χέρι) */
const fire = (d, ms) => { const ts = d.timers.filter(x => x.ms === ms); assert.ok(ts.length, 'χρονόμετρο ' + ms); ts.forEach(x => x.fn()); };
test('όριο 15″: όποιος περιμένει σταματά, η ανανέωση συνεχίζει, και η αργή επιτυχία αποθηκεύεται', async () => {
  const { d } = await one(); let go; const gate = new Promise(r => { go = r; });
  auth(d, async n => { await gate; return fresh(n); }); expire(d); d.timers.length = 0;
  const p = d.cloud.rest('records?select=kind,id&limit=1').then(() => 'ok', e => String(e.message)); await settle();
  fire(d, 15000); assert.equal(await p, 'timeout'); assert.equal(d.ls.get('alkyon-sess').refresh_token, 'r', 'τίποτα δεν γράφτηκε ακόμη');
  go(); await settle(); assert.equal(d.ls.get('alkyon-sess').refresh_token, 'r1', 'η αργή απάντηση κρατήθηκε'); assert.equal(d.tokens.length, 1);
  const r = await d.cloud.rest('records?select=kind,id&limit=1'); assert.ok(r.ok); assert.equal(d.tokens.length, 1, 'με τη νέα συνεδρία δεν ξαναζητά token');
});
test('όριο 60″: νέα προσπάθεια επιτρέπεται· η καθυστερημένη απάντηση της πρώτης δεν πατά τη νεότερη συνεδρία ούτε καθαρίζει τη νεότερη προσπάθεια', async () => {
  const { d } = await one(); let go1, go2; const g1 = new Promise(r => { go1 = r; }), g2 = new Promise(r => { go2 = r; });
  auth(d, async n => { if (n === 1) { await g1; return R(200, { access_token: 'tOLD', refresh_token: 'rOLD', expires_in: 3600 }); } if (n === 2) { await g2; return fresh(2); } return fresh(n); }); expire(d); d.timers.length = 0;
  const p1 = d.cloud.rest('records?select=kind,id&limit=1').then(() => 'ok', e => String(e.message)); await settle();
  fire(d, 15000); assert.equal(await p1, 'timeout');
  d.cloud.rest('records?select=kind,id&limit=1').catch(() => {}); await settle(); assert.equal(d.tokens.length, 1, 'πριν από τα 60″ δεν φεύγει δεύτερο αίτημα');
  fire(d, 60000);
  const p2 = d.cloud.rest('records?select=kind,id&limit=1'); await settle(); assert.equal(d.tokens.length, 2, 'μετά τα 60″ φεύγει νέο');
  go1(); await settle();                                   /* η ΠΡΩΤΗ απαντά τώρα, ενώ η δεύτερη εκκρεμεί */
  assert.equal(d.ls.get('alkyon-sess').refresh_token, 'rOLD', 'ίδιο token με αυτό που ρώτησε → γράφεται (ο server την έχει ήδη εκτελέσει)');
  const p3 = d.cloud.rest('records?select=kind,id&limit=1'); await settle();
  assert.equal(d.tokens.length, 2, 'η δεύτερη προσπάθεια είναι ακόμη η κοινή: η πρώτη δεν την καθάρισε');
  go2(); const [r2, r3] = await Promise.all([p2, p3]); assert.ok(r2.ok && r3.ok);
  assert.equal(d.ls.get('alkyon-sess').refresh_token, 'rOLD', 'η δεύτερη απάντηση δεν πατά συνεδρία με άλλο token από αυτό που έστειλε');
});
