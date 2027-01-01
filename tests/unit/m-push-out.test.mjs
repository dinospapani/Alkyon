/* m-push-out (26/12/2026): σε κοινό κινητό η συνδρομή push δεν μένει στον λογαριασμό που βγήκε, και ο επόμενος παίρνει τα δικά του μηνύματα (και τις υπενθυμίσεις επιστροφής).
   Πραγματικός κώδικας από το v4/alerts-view.js και το v4/store.js, ψεύτικος πίνακας push_subs με τον κανόνα «μόνο οι δικές μου γραμμές». */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { FakeServer, device } from './harness.mjs';

const av = fs.readFileSync(new URL('../../v4/alerts-view.js', import.meta.url), 'utf8');
const part = (a, b) => { const i = av.indexOf(a), j = av.indexOf(b, i); assert.ok(i > 0 && j > i, a); return av.slice(i, j); };
const CODE = part('var pushOutG=0', 'function pushWrite(u){') + part('function psH(){', 'function dropServer(){');
const trip = fs.readFileSync(new URL('../../v4/trip.js', import.meta.url), 'utf8');
const settle = async () => { for (let i = 0; i < 60; i++) await new Promise(r => setImmediate(r)); };

/* same=true: το κινητό δίνει πάλι την ΙΔΙΑ διεύθυνση μετά από ακύρωση (έτσι μπορεί να κάνει το iOS). net: 'on' | 'off' (πέφτει αμέσως) | 'hang' (κολλάει) */
function phone({ on = true, same = false } = {}) {
  const rows = new Map(), mem = new Map(), hs = { store: [], sync: [], online: [] }, timers = [], hung = []; let n = 0, sub = null, uid = 'u1', net = 'on', writes = 0, slow = null, slowTok = false;
  const mk = () => { const id = same ? 's' : 's' + (++n); return { id, unsubscribe: async () => { if (same || (sub && sub.id === id)) sub = null; return true; } }; };
  const wire = () => net === 'off' ? Promise.reject(new Error('Failed to fetch')) : net === 'hang' ? new Promise((_, rej) => hung.push(() => rej(new Error('late')))) : Promise.resolve();
  const rest = async (p, o = {}) => { const me = uid, id = (p.match(/id=eq\.(\w+)/) || [])[1]; await wire(); if (o.method === 'DELETE') { if (rows.get(id) === me) rows.delete(id); return { ok: true }; }
    return { ok: true, json: async () => rows.get(id) === uid ? [{ id }] : [] }; };
  const localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: k => mem.delete(k) };
  const ls = { get: (k, d) => mem.has(k) ? JSON.parse(mem.get(k)) : d, set: (k, v) => mem.set(k, JSON.stringify(v)) };
  const B = { cloud: { session: () => uid ? { uid } : null, rest }, on: (e, f) => hs[e].push(f) };
  let nt = { on };
  const ctx = { B, ls, localStorage, nt: () => ({ ...nt }), setNt: q => { nt = q; }, getSub: async c => slowTok ? new Promise(() => {}) : sub || (c ? (sub = mk()) : null), subId: async s => s.id,
    pushWrite: async () => { if (!uid) return false; const me = uid, s = sub || (sub = mk()); await wire(); if (slow) await slow; if (rows.has(s.id) && rows.get(s.id) !== me) throw new Error('HTTP 403 {"code":"42501","message":"new row violates row-level security policy"}'); rows.set(s.id, me); writes++; return true; },
    window: { Notification: 1, addEventListener: (e, f) => hs[e] && hs[e].push(f) }, Notification: { permission: 'granted' }, setTimeout: (f, ms) => { timers.push({ f, ms }); return 0; }, Promise, Date, Array };
  vm.runInNewContext(CODE, ctx); timers.length = 0;
  const say = () => hs.store.forEach(f => f('alkyon-sess'));
  const tick = async () => { for (let i = 0; i < 8; i++) { await settle(); timers.splice(0).forEach(t => t.f()); } await settle(); };
  return { B, rows, mem, ctx, tick, writes: () => writes, sub: () => sub, nt: () => nt, net: v => { net = v; }, late: async () => { hung.splice(0).forEach(f => f()); await settle(); }, hold: p => { slow = p; }, tok: v => { slowTok = v; }, revoke: () => mem.has('alkyon-push-revoke'),
    start: async () => { await ctx.pushServer(); }, online: async () => { hs.online.forEach(f => f()); await settle(); }, sync: async st => { hs.sync.forEach(f => f(st)); await settle(); },
    out: async (drop = true) => { if (drop) { const q = B.pushDrop(); await tick(); await q; } uid = ''; say(); await settle(); }, expire: () => { uid = ''; }, login: async u => { uid = u; say(); await settle(); } };
}
/* ποιος λογαριασμός φτάνει σε αυτό το κινητό: η γραμμή της ΤΩΡΙΝΗΣ συνδρομής */
const reach = p => p.sub() ? p.rows.get(p.sub().id) || null : null;

for (const same of [false, true]) test('αποσύνδεση με σήμα → τίποτα του Α, ο Β παίρνει τα δικά του αμέσως, και ο Α όταν ξαναμπεί' + (same ? ' (ίδια διεύθυνση)' : ''), async () => {
  const p = phone({ same }); await p.start(); assert.equal(reach(p), 'u1'); await p.out(); assert.equal(reach(p), null); assert.equal([...p.rows.values()].includes('u1'), false);
  await p.login('u2'); assert.equal(reach(p), 'u2'); await p.out(); await p.login('u1'); assert.equal(reach(p), 'u1'); await p.out(); await p.login('u1'); assert.equal(reach(p), 'u1', 'ο ίδιος ξαναμπαίνει'); assert.equal(p.nt().on, true);
});
for (const net of ['off', 'hang']) test('χωρίς σήμα (' + net + ') → ακυρώνεται η συνδρομή· ο Β παίρνει τα δικά του και η αργή απάντηση δεν του τα κόβει', async () => {
  const p = phone(); await p.start(); p.net(net); await p.out(); assert.equal(reach(p), null); p.net('on'); await p.login('u2'); assert.equal(reach(p), 'u2'); await p.late(); assert.equal(reach(p), 'u2');
});
for (const how of ['off', 'expired']) test('ίδια διεύθυνση και γραμμή που έμεινε στον Α (' + how + ') → ποτέ μηνύματα του Α στον Β, και το κινητό λέει ότι ο server δεν είναι συνδεδεμένος', async () => {
  const p = phone({ same: true }); await p.start(); if (how === 'off') { p.net('off'); await p.out(); p.net('on'); } else await p.out(false);
  await p.login('u2'); assert.equal(reach(p), null); assert.equal(p.nt().server, false); assert.equal(p.mem.has('alkyon-push-heal'), false, 'ξαναδοκιμάζει στο επόμενο άνοιγμα');
});
test('σύνδεση που έληξε ή παλιά κατάσταση, νέα διεύθυνση → διορθώνεται στη σύνδεση του Β', async () => {
  const p = phone(); await p.start(); await p.out(false); assert.equal(reach(p), 'u1', 'λήξη: οι υπενθυμίσεις του Α δεν κόβονται'); await p.login('u2'); assert.equal(reach(p), 'u2');
});
test('η σύνδεση πέθανε μέσα στην αποσύνδεση → ακυρώνεται η συνδρομή', async () => { const p = phone(); await p.start(); p.expire(); await p.out(); assert.equal(reach(p), null); });
test('εγγραφή του Α που τρέχει ή ξεκινά μέσα στην αποσύνδεση δεν τον ξαναγράφει', async () => {
  const p = phone(); await p.start(); let go; p.hold(new Promise(r => { go = r; })); const w = p.ctx.pushServer(); await settle(); const q = p.B.pushDrop(); await settle(); assert.equal(await p.ctx.pushServer(), false); go(); await w; await p.tick(); await q; assert.equal([...p.rows.values()].includes('u1'), false);
});
test('ο Β μπήκε χωρίς σήμα → γράφεται μόλις έρθει σήμα', async () => {
  const p = phone(); await p.start(); await p.out(); p.net('off'); await p.login('u2'); assert.equal(reach(p), null); p.net('on'); await p.online(); assert.equal(reach(p), 'u2');
});
test('μετά τον πρώτο συγχρονισμό του Β ξαναγράφονται οι τοποθεσίες του, μία φορά', async () => {
  const p = phone(); await p.start(); await p.out(); await p.login('u2'); const w = p.writes(); await p.sync({ t: 5, err: false, msg: 'Συγχρονισμός…' }); await p.sync({ t: 5, err: true, ask: true }); assert.equal(p.writes(), w);
  await p.sync({ t: 6, err: false, msg: 'ok' }); assert.equal(p.writes(), w + 1); await p.sync({ t: 7, err: false, msg: 'ok' }); assert.equal(p.writes(), w + 1);
});
test('κλειστές ειδοποιήσεις στο κινητό → κανείς δεν γράφεται', async () => { const p = phone({ on: false }); await p.start(); await p.out(); await p.login('u2'); await p.sync({ t: 6, msg: 'ok' }); assert.equal(p.rows.size, 0); });
test('έξοδος ανοιχτή στον server → οι υπενθυμίσεις συνεχίζουν, μόνο για εκείνη τη φορά', async () => {
  const p = phone(); await p.start(); p.B.pushKeep = true; await p.out(); assert.equal(reach(p), 'u1'); await p.login('u2'); assert.equal(reach(p), 'u2'); await p.out(); assert.equal(reach(p), null);
});
test('trip.js: κρατιέται μόνο αν το τέλος δεν έφτασε στον server, όχι σε κανονική αποσύνδεση', async () => {
  const i = trip.indexOf('B.tripSignOut=function(run)'), src = trip.slice(i, trip.indexOf('\n', trip.indexOf("onclose:function(){ if(!done)", i)));
  const run = async pend => { const B = { tripEndPending: () => pend }; vm.runInNewContext(src, { B, load: () => ({ active: false }), cClear() {}, T: a => a, Promise }); let k; await B.tripSignOut(() => { k = !!B.pushKeep; }); return k; };
  assert.equal(await run(0), false); assert.equal(await run(1), true); assert.match(src, /mode===2\)\{ B\.pushKeep=srvTrip;/);
});
test('ίδια διεύθυνση, γραμμή του Α, και πέφτει το σήμα στη δοκιμή του Β → το κινητό δεν μένει γραμμένο στον Α', async () => {
  const p = phone({ same: true }); await p.start(); await p.out(false); p.net('off'); await p.login('u2'); assert.equal(reach(p), null); assert.equal(p.revoke(), true);
});
test('δύο εγγραφές μαζί, η μία αργεί και η άλλη αποτυγχάνει → η συνδρομή του χρήστη μένει, και το «συνδεδεμένο» λέει αλήθεια', async () => {
  const p = phone(); await p.start(); p.mem.set('alkyon-push-revoke', '1'); let go; p.hold(new Promise(r => { go = r; })); const a = p.ctx.psH(); await settle(); p.net('off'); const b = p.ctx.psH(); await settle(); assert.ok(p.sub(), 'όσο γράφει η πρώτη δεν ακυρώνεται'); go(); await a; await b;
  assert.equal(reach(p), 'u1'); assert.equal(p.revoke(), false); assert.equal(p.writes(), 2);
});
test('ο ίδιος ξαναμπαίνει με κακό σήμα μετά από σύνδεση που έληξε → δεν χάνει τη συνδρομή του', async () => {
  const p = phone(); await p.start(); await p.out(false); p.net('off'); await p.login('u1'); assert.equal(reach(p), 'u1'); assert.equal(p.revoke(), false);
});
test('γενική άρνηση δικαιωμάτων στη βάση (42501 χωρίς κανόνα γραμμής) → ΔΕΝ ακυρώνει τη συνδρομή του κατόχου', async () => {
  const p = phone(); await p.start(); p.ctx.pushWrite = async () => { throw new Error('HTTP 403 {"code":"42501","message":"permission denied for table push_subs"}'); }; assert.equal(await p.ctx.pushServer(), false); assert.equal(reach(p), 'u1');
});
test('ο ίδιος λογαριασμός χωρίς σήμα → μια αλλαγή ρύθμισης ΔΕΝ ακυρώνει τη συνδρομή του', async () => { const p = phone(); await p.start(); p.net('off'); assert.equal(await p.ctx.pushServer(), false); assert.equal(reach(p), 'u1'); });
test('το κινητό αργεί να δώσει τη συνδρομή στην αποσύνδεση → η ακύρωση ξαναγίνεται με το σήμα, χωρίς σύνδεση', async () => {
  const p = phone(); await p.start(); p.tok(true); await p.out(); p.tok(false); assert.equal(p.revoke(), true); await p.online(); assert.equal(reach(p), null);
});
test('δύο εγγραφές του Α μαζί που αργούν → ακυρώνεται και η συνδρομή', async () => {
  const p = phone(); await p.start(); let go; p.hold(new Promise(r => { go = r; })); p.ctx.pushServer(); p.ctx.pushServer(); await settle(); await p.out(); go(); await settle(); assert.equal(reach(p), null);
});
test('το τέλος της εξόδου έφτασε μέσα στον τελευταίο συγχρονισμό → δεν κρατιέται η συνδρομή', async () => { const p = phone(); await p.start(); p.B.pushKeep = 'end'; p.B.tripEndPending = () => 0; await p.out(); assert.equal(reach(p), null); });
test('η πραγματική pushWrite αφήνει το σφάλμα του server να φανεί', () => { const w = part('function pushWrite(u){', '/* 1.9.64'); assert.match(w.trim(), /return true; \}\); \}\); \}\); \}$/); });
test('ίδιος λογαριασμός (ανανέωση, νέο όνομα) → καμία νέα εγγραφή', async () => { const p = phone(); await p.start(); const w = p.writes(); await p.login('u1'); assert.equal(p.writes(), w); });
test('store.js: η συνδρομή φεύγει ΠΡΙΝ από την έξοδο στον server, και αν κολλήσει η αποσύνδεση ολοκληρώνεται', async () => {
  const d = device(new FakeServer()), log = [], f = d.ctx.fetch; d.ctx.fetch = async (u, o) => { if (/logout/.test(u)) log.push('logout'); return f(u, o); };
  d.ctx.AK.pushDrop = async () => { await settle(); log.push(d.cloud.session() ? 'drop' : 'χωρίς σύνδεση'); }; await d.cloud.signOut({}); assert.deepEqual(log, ['drop', 'logout']);
  const e = device(new FakeServer()); e.ctx.AK.pushDrop = () => new Promise(() => {}); const q = e.cloud.signOut({}); await settle(); e.timers.filter(t => t.ms === 7500).forEach(t => t.fn()); await q; assert.equal(e.cloud.session(), null);
});
