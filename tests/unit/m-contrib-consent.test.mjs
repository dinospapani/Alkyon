/* m-contrib-consent (Dinos 26/12/2026 09:29 «Ναι»): νέα συναίνεση «Βοήθησε την πρόγνωση», έκδοση κειμένου 2, ΚΛΕΙΣΤΗ για όλους.
   Τρέχει το ΠΡΑΓΜΑΤΙΚΟ v4/contrib.js απέναντι σε ψεύτικο server με τους κανόνες του brief (§3): δύο κινητά, ουρά, αλλαγή λογαριασμού, 700 ψάρια. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';

const SRC = fs.readFileSync(path.join(ROOT, 'v4/contrib.js'), 'utf8'), DAY = 864e5;
const LURE = { id: 'egi1', type: 'lure', kind: 'egi', color: 'Πορτοκαλί', w: [2.5] };
const fish = (id, o = {}) => ({ id, date: '2026-11-20', time: '06:10', tz: 120, lat: 34.7123, lon: 32.4234, species: 'Φαγκρί', latin: 'Pagrus pagrus', wind: 6, bait: 'Σαρδέλα', depth: 42.4, len: 31, tk: ['egi1'], ...o });
const T0 = Date.parse('2026-11-20T03:00:00Z');
const trip = (id, o = {}) => ({ id, sid: 's' + id, startMs: T0, endMs: T0 + 4 * 3600e3, lat: 34.7, lon: 32.4, count: 3, date: '2026-11-20', ...o });
const J = b => ({ ok: true, status: 200, json: () => Promise.resolve(b) });

/* ο server του brief: contrib_consent ανά λογαριασμό, trigger στο catch_obs, «Όχι» σβήνει στην ίδια συναλλαγή */
function server(seed = {}) {
  const S = { now: Date.parse('2026-12-26T08:00:00Z'), con: {}, rows: {}, log: [], online: true, posts: [], slow: null, tried: 0, denied: 0, down: false };
  Object.entries(seed).forEach(([u, refs]) => { S.rows[u] = Object.fromEntries(refs.map(r => [r, { ref: r }])); });
  S.rest = async (u, url, o = {}) => { if (!S.online) throw new Error('offline'); if (S.down) throw new Error('HTTP 500'); const m = o.method || 'GET', b = o.body && JSON.parse(o.body), c = S.con[u];
    if (url === 'rpc/contrib_seen') { const r = S.con[u] = c || { ver: 0, yes: null, rev: 0, seen_at: null, asks: 0, clash: false }; r.seen_at ||= new Date(S.now).toISOString(); r.asks++; return J({ ...r }); }
    if (url === 'rpc/contrib_answer') { const r = S.con[u] = c || { ver: 0, yes: null, rev: 0, seen_at: null, asks: 0, clash: false };
      if (b.p_yes) { if (b.p_rev !== r.rev) return J([{ ...r }]); Object.assign(r, { yes: true, ver: b.p_ver, clash: false }); }
      else { const old = b.p_rev != null && b.p_rev !== r.rev && r.yes === true; Object.assign(r, { yes: old ? null : false, ver: b.p_ver, clash: old }); S.rows[u] = {}; }
      r.rev++; S.log.push([u, b.p_yes, b.p_ver, b.p_lang]); return J([{ ...r }]); }
    if (url.startsWith('contrib_consent?')) { assert.ok(url.includes('user_id=eq.' + u)); return J(c ? [{ ...c }] : []); }
    const R = S.rows[u] ||= {};
    if (url.startsWith('catch_obs?')) {
      if (m === 'GET') { const off = +(/offset=(\d+)/.exec(url) || [0, 0])[1], lim = +/limit=(\d+)/.exec(url)[1]; return J(Object.keys(R).sort().slice(off, off + lim).map(ref => ({ ref }))); }
      if (m === 'DELETE') { decodeURIComponent(url).match(/"[^"]+"/g).forEach(k => delete R[k.slice(1, -1)]); return J(null); }
      if (m === 'POST') { S.tried++; if (S.slow) await S.slow(); const k = S.con[u]; b.forEach(r => assert.equal(r.user_id, u, 'ποτέ γραμμή άλλου λογαριασμού'));
        if (!(k && k.yes === true && k.ver >= 2) || b.some(r => !(r.cv >= 2))) { S.denied++; throw new Error('HTTP 403 contrib'); } S.posts.push(b); b.forEach(r => { S.rows[u][r.ref] = r; }); return J(null); } }   /* ο κανόνας της βάσης αρνείται με σφάλμα, δεν αγνοεί */
    throw new Error('άγνωστο αίτημα ' + m + ' ' + url); };
  return S;
}
function phone(srv, o = {}) {
  const store = { 'alkyon-owner': { uid: o.uid || 'u1' }, ...(o.ls || {}) }, D = { bites: o.bites || [], trips: o.trips || [] }, noop = () => {}, p = { store, D, uid: o.uid || 'u1', sheets: [], toasts: [], ev: {}, flag: true, syncOk: true, off: false, tm: [] };
  const el = () => new Proxy({ append: noop, addEventListener: noop, querySelector: () => null, classList: { add: noop } }, { get: (t, k) => (k in t ? t[k] : undefined), set: (t, k, v) => { t[k] = v; return true; } });
  const st = p.state = { t: 1, err: false };
  const B = { h: el, T: a => a, EN: false, ls: { get: (k, d) => (k in store && store[k] !== null ? JSON.parse(JSON.stringify(store[k])) : d), set: (k, v) => { if (p.full) return; store[k] = JSON.parse(JSON.stringify(v)); } },
    store: { raw: k => (k === 'tackle' ? [LURE] : D[k] || []) }, emit: noop, on: (k, f) => { (p.ev[k] ||= []).push(f); }, toast: t => p.toasts.push(t), num: String, flag: k => (k === 'contrib2' ? p.flag : true),
    sheet: x => { p.sheets.push(x); return { close: noop, el: el() }; },
    tripFish: { trips: b => D.trips.filter(t => b.trip && t.sid === b.trip), fish: t => D.bites.filter(b => !b.deleted && b.trip && b.trip === t.sid) },
    cloud: { session: () => (p.uid ? { uid: p.uid } : null), state: () => st, wiped: () => !!p.wiped, sync: async () => { if (p.syncOk && srv.online) { st.t++; p.wiped = false; if (p.back) { D.bites = p.back; p.back = null; } st.err = false; store['alkyon-owner'] = { uid: p.uid }; } else st.err = true; }, rest: (u, x) => (p.off ? Promise.reject(new Error('offline')) : srv.rest(p.uid, u, x)) } };
  const doc = { addEventListener: noop, querySelector: () => null, hidden: false };
  const ctx = { window: { AK: B, baitBase: x => x, addEventListener: noop }, document: doc, location: { search: '', pathname: '/' }, history: { replaceState: noop, state: null }, setInterval: () => 0, clearInterval: noop, setTimeout: (f, ms) => { p.tm.push([ms, f]); return p.tm.length; }, clearTimeout: noop,
    navigator: { webdriver: o.open !== false }, localStorage: { getItem: k => (k === 'alkyon-contrib2-test' && o.open !== false ? '1' : null) }, console, IntersectionObserver: class { observe() {} }, Date: class extends Date { static now() { return srv.now; } constructor(...a) { a.length ? super(...a) : super(srv.now); } } };
  ctx.window.window = ctx.window; vm.createContext(ctx); vm.runInContext(SRC, ctx); p.B = B; p.c = B.contrib; p.v = B.contrib._v2; p.st = () => p.v.st(p.uid); return p;
}
const many = n => Array.from({ length: n }, (_, i) => fish('f' + String(i).padStart(4, '0'), { date: '2026-' + String(1 + (i % 11)).padStart(2, '0') + '-15' }));

test('κλειστή για όλους: χωρίς τον διακόπτη του test, κανένα αίτημα στο contrib_consent και η παλιά άδεια δουλεύει όπως πριν', async () => {
  assert.match(SRC, /var OPEN2=false/, 'η νέα συναίνεση ανοίγει μόνο μαζί με SQL, server και privacy.html');
  const s = server(), urls = [], p = phone(s, { open: false, ls: { 'alkyon-contrib': true }, bites: [fish('a')] }); p.B.cloud.rest = async (u, o) => { urls.push(u); assert.equal(JSON.parse(o.body)[0].cv, undefined, 'η στήλη cv δεν υπάρχει ακόμη στη βάση'); return { ok: true }; };
  assert.equal(p.v.on(), false); p.c.sheet(); assert.equal(p.sheets.length, 1); assert.ok(!p.sheets[0].cls, 'η παλιά οθόνη'); p.c.ask(); p.tm.filter(x => x[0] === 8000).forEach(x => { try { x[1](); } catch (e) {} }); assert.ok(p.sheets.every(x => !x.cls)); assert.ok(urls.every(x => !/contrib_/.test(x))); for (let i = 0; i < 80; i++) await null; assert.ok(urls.every(x => !/contrib_/.test(x))); urls.length = 0; p.store['alkyon-contrib-sent'] = {}; assert.equal(p.c.on(), true); assert.equal(p.c.sub(), ''); await p.c.sync(); assert.equal(urls.length, 1); assert.ok(urls[0].startsWith('catch_obs?'));
});
test('παλιό «Ναι» στο κινητό δεν αρκεί: τίποτα δεν στέλνεται πριν από νέα απάντηση', async () => {
  const s = server({ u1: ['b:a'] }), p = phone(s, { ls: { 'alkyon-contrib': true }, bites: [fish('a'), fish('b')] });
  assert.equal(p.c.on(), false); await p.c.sync(); await p.v.pull('u1'); await p.c.sync(); assert.equal(s.posts.length, 0); assert.equal(p.st().had, true); assert.equal(p.v.due('u1', 0, s.now), true, 'παλιός με γραμμές στον server: ρωτιέται αμέσως');
});
test('«Ναι»: 700 ψάρια ως το τέλος, νεότερα πρώτα, μία φορά, με τα τέσσερα πεδία και cv=2· ποτέ το ακριβές σημείο', async () => {
  const s = server(), p = phone(s, { bites: many(700) }); await p.v.pull('u1'); assert.deepEqual({ ...(await p.v.answer(true)) }, { ok: true }); await p.v.sync();
  assert.equal(Object.keys(s.rows.u1).length, 700); assert.deepEqual(s.posts.map(x => x.length), [300, 300, 100]); assert.ok(s.posts[0][0].ms > s.posts[2][99].ms);
  const r = s.rows.u1['b:f0001']; assert.equal(r.cv, 2); assert.equal(r.lat, 34.7); assert.equal(r.lon, 32.4); ['len', 'lc', 'lw', 'lk', 'bait', 'depth'].forEach(k => assert.ok(k in r.cond, k)); assert.ok(!JSON.stringify(s.posts).includes('34.71'));
  await p.v.sync(); assert.equal(s.posts.length, 3, 'δεύτερη φορά τίποτα'); assert.deepEqual(s.log, [['u1', true, 2, 'el']]);
});
test('αποτυχία στη μέση: ό,τι πέρασε δεν ξαναστέλνεται', async () => {
  const s = server(), p = phone(s, { bites: many(700) }); await p.v.pull('u1'); let n = 0; s.slow = async () => { if (++n === 2) throw new Error('HTTP 500'); }; await p.v.answer(true); await p.v.sync(); assert.equal(Object.keys(s.rows.u1).length >= 300, true);
  s.slow = null; await p.v.sync(); assert.equal(Object.keys(s.rows.u1).length, 700); assert.equal(s.posts.flat().length, 700);
});
test('ιδιωτικό ψάρι, κρυφή έξοδος και τα ψάρια της μένουν έξω, και από το πλήθος της εξόδου', async () => {
  const s = server(), p = phone(s, { bites: [fish('a', { trip: 'sT1' }), fish('b', { trip: 'sT1', priv: true, cnt: 2 }), fish('c', { trip: 'sT2' }), fish('d', { deleted: true })], trips: [trip('T1'), trip('T2', { priv: true })] });
  await p.v.pull('u1'); await p.v.answer(true); await p.v.sync(); assert.deepEqual(Object.keys(s.rows.u1).sort(), ['b:a', 't:T1']); assert.equal(s.rows.u1['t:T1'].cnt, 1);
  p.D.bites[0].priv = true; await p.v.sync(); assert.deepEqual(Object.keys(s.rows.u1), [], 'έγινε ιδιωτικό μετά: σβήνεται και από τον server, μαζί με την έξοδο που δεν έχει πια άλλο ψάρι');
});
test('με νέο «Ναι» σβήνονται παλιές γραμμές που δεν υπάρχουν πια στο Ημερολόγιο· νέο κινητό χωρίς συγχρονισμό δεν σβήνει τίποτα', async () => {
  const s = server({ u1: ['b:a', 'b:gone', 't:gone'] }), p = phone(s, { bites: [fish('a')] }); p.syncOk = false; await p.v.pull('u1'); await p.v.answer(true); await p.v.sync(); assert.equal(Object.keys(s.rows.u1).length, 3); assert.equal(s.posts.length, 0);
  p.syncOk = true; await p.v.sync(); assert.deepEqual(Object.keys(s.rows.u1), ['b:a']); assert.equal(s.rows.u1['b:a'].cv, 2);
});
test('«Όχι» χωρίς ίντερνετ: σταματά αμέσως, μένει στην ουρά, σβήνει μόλις βρει ίντερνετ· δεν ξαναρωτά ποτέ', async () => {
  const s = server(), p = phone(s, { bites: [fish('a')] }); await p.v.pull('u1'); await p.v.answer(true); await p.v.sync(); assert.equal(Object.keys(s.rows.u1).length, 1);
  p.off = true; assert.deepEqual({ ...(await p.v.answer(false)) }, { ok: false }); assert.equal(p.c.on(), false); assert.ok(p.v.q('u1')); assert.match(p.v.sub(), /μόλις συνδεθούμε/); p.D.bites.push(fish('b')); await p.v.sync(); assert.equal(s.posts.length, 1);
  p.off = false; await p.v.pull('u1'); assert.equal(p.v.q('u1'), null); assert.deepEqual(s.rows.u1, {}); assert.equal(p.st().yes, false); assert.equal(p.v.sub(), 'Κλειστό'); assert.equal(p.v.due('u1', 50, s.now + 400 * DAY), false);
});
test('«Ναι» χωρίς ίντερνετ δεν ισχύει και δεν μπαίνει σε ουρά', async () => {
  const s = server(), p = phone(s, { bites: [fish('a')] }); await p.v.pull('u1'); p.off = true; assert.deepEqual({ ...(await p.v.answer(true)) }, { ok: false }); assert.equal(p.c.on(), false); p.off = false; await p.v.pull('u1'); assert.equal(p.c.on(), false); assert.equal(s.log.length, 0);
});
test('ίδιο κινητό: «Όχι» εκτός σύνδεσης και μετά «Ναι» → φεύγει πρώτα το «Όχι», μετά το «Ναι» με το νέο rev', async () => {
  const s = server(), p = phone(s, { bites: [fish('a')] }); await p.v.pull('u1'); await p.v.answer(true); await p.v.sync(); p.off = true; await p.v.answer(false); p.off = false;
  assert.equal((await p.v.answer(true)).ok, true); await p.v.sync(); assert.deepEqual(s.log.map(x => x[1]), [true, false, true]); assert.equal(s.con.u1.yes, true); assert.equal(Object.keys(s.rows.u1).length, 1, 'ξαναστέλνονται όλα μετά το σβήσιμο');
});
test('δύο κινητά με αντίθετες απαντήσεις: παλιό «Όχι» της ουράς πάνω σε νεότερο «Ναι» → σταματά, σβήνει, ρωτά μία φορά', async () => {
  const s = server(), a = phone(s, { bites: [fish('a')] }), b = phone(s, { bites: [fish('a')] }); await a.v.pull('u1'); await b.v.pull('u1'); a.off = true; await a.v.answer(false); await b.v.answer(true); await b.v.sync(); assert.equal(Object.keys(s.rows.u1).length, 1);
  a.off = false; await a.v.pull('u1'); assert.deepEqual(s.rows.u1, {}); assert.equal(s.con.u1.yes, null); assert.equal(a.st().clash, true); assert.equal(a.v.due('u1', 0, s.now), true); a.v.put('u1', { clashS: a.st().rev }); assert.equal(a.v.due('u1', 0, s.now + 99 * DAY), false);
  await b.v.pull('u1'); assert.equal(b.c.on(), false, 'και το άλλο κινητό σταματά'); b.D.bites.push(fish('n')); await b.v.sync(); assert.deepEqual(s.rows.u1, {});
});
test('«Ναι» με παλιό rev δεν περνά: ζητά νέα επιλογή και η επόμενη περνά', async () => {
  const s = server(), a = phone(s), b = phone(s); await a.v.pull('u1'); await b.v.pull('u1'); await a.v.answer(false); assert.deepEqual({ ...(await b.v.answer(true)) }, { ok: false, stale: true }); assert.equal(s.con.u1.yes, false); assert.equal(b.c.on(), false); assert.equal((await b.v.answer(true)).ok, true);
});
test('αποστολή που τρέχει την ώρα του «Όχι»: το «Όχι» περιμένει την αποστολή και στο τέλος δεν μένει τίποτα', async () => {
  const s = server(), p = phone(s, { bites: many(700) }); await p.v.pull('u1'); let go; const gate = new Promise(r => { go = r; }); s.slow = () => gate; await p.v.answer(true); for (let i = 0; i < 40; i++) await null; const no = p.v.answer(false); assert.equal(p.c.on(), false); go(); s.slow = null; assert.equal((await no).ok, true);
  await p.v.sync(); assert.deepEqual(s.rows.u1, {}); assert.equal(s.tried, 1, 'καμία επόμενη παρτίδα μετά το «Όχι»'); assert.equal(s.denied, 0, 'το «Όχι» περίμενε την αποστολή που έτρεχε');
});
test('άλλος λογαριασμός στο ίδιο κινητό: δική του απάντηση, ποτέ ψάρια του προηγούμενου', async () => {
  const s = server(), p = phone(s, { bites: [fish('a')] }); await p.v.pull('u1'); await p.v.answer(true); await p.v.sync(); p.uid = 'u2'; assert.equal(p.c.on(), false); await p.v.pull('u2'); s.con.u2 = { ver: 2, yes: true, rev: 1, seen_at: null, asks: 1, clash: false }; await p.v.pull('u2'); assert.equal(p.c.on(), true);
  p.syncOk = false; await p.v.sync(); assert.equal(s.posts.length, 1, 'το κινητό έχει ακόμη τα δεδομένα του u1'); p.uid = 'u1'; assert.equal(p.c.on(), true); await p.v.sync(); assert.equal(s.posts.length, 1);
});
test('αλλαγή λογαριασμού ενώ εκκρεμεί «Όχι»: μένει για τον δικό του λογαριασμό', async () => {
  const s = server({ u1: ['b:x'] }), p = phone(s); await p.v.pull('u1'); p.off = true; await p.v.answer(false); p.off = false; p.uid = 'u2'; await p.v.pull('u2'); assert.ok(p.v.q('u1')); assert.equal(s.log.length, 0); assert.equal(Object.keys(s.rows.u1).length, 1); p.uid = 'u1'; await p.v.pull('u1'); assert.equal(p.v.q('u1'), null); assert.deepEqual(s.rows.u1, {});
});
test('πότε ρωτά: νέος 3 ψάρια, 7 και 14 μέρες· παλιός αμέσως, 14 και 45· ποτέ χωρίς να ξέρει τι λέει ο server', async () => {
  const s = server(), p = phone(s); assert.equal(p.v.due('u1', 9, s.now), false, 'δεν ρώτησε ακόμη τον server'); await p.v.pull('u1'); assert.equal(p.v.due('u1', 2, s.now), false); assert.equal(p.v.due('u1', 3, s.now), true);
  await p.v.seen('u1'); const t = s.now, at = d => p.v.due('u1', 3, t + d * DAY); assert.equal(p.st().seen, t); assert.deepEqual([6, 7].map(at), [false, true]); await p.v.seen('u1'); assert.deepEqual([7, 13, 14].map(at), [false, false, true]); await p.v.seen('u1'); assert.equal(at(300), false); assert.equal(s.con.u1.asks, 3); assert.equal(Date.parse(s.con.u1.seen_at), t, 'οι 60 μέρες μετρούν από την πρώτη φορά');
  const s2 = server({ u1: ['b:a'] }), o = phone(s2); await o.v.pull('u1'); assert.equal(o.v.due('u1', 0, t), true); await o.v.seen('u1'); const t2 = s2.now, a2 = d => o.v.due('u1', 0, t2 + d * DAY); assert.deepEqual([13, 14].map(a2), [false, true]); await o.v.seen('u1'); assert.deepEqual([44, 45].map(a2), [false, true]); await o.v.seen('u1'); assert.equal(a2(59), false);
  const other = phone(s2); await other.v.pull('u1'); assert.equal(other.v.due('u1', 0, t2 + 50 * DAY), false, 'οι φορές μετρούν στον λογαριασμό: το δεύτερο κινητό δεν ξαναρωτά');
});
test('εμφάνιση χωρίς ίντερνετ: μετρά τοπικά, ο server δεν τη μηδενίζει', async () => {
  const s = server(), p = phone(s); await p.v.pull('u1'); p.off = true; await p.v.seen('u1'); p.off = false; await p.v.pull('u1'); assert.equal(p.st().asks, 1); assert.equal(p.v.due('u1', 5, s.now + 2 * DAY), false); assert.equal(p.v.due('u1', 5, s.now + 7 * DAY), true);
});
test('διακόπτης contrib2 κλειστός: ούτε ρωτά ούτε στέλνει ούτε γυρίζει στην παλιά άδεια· το «Όχι» δουλεύει', async () => {
  const s = server(), p = phone(s, { ls: { 'alkyon-contrib': true }, bites: [fish('a')] }); await p.v.pull('u1'); await p.v.answer(true); await p.v.sync(); p.flag = false; p.D.bites.push(fish('b')); await p.c.sync(); assert.equal(s.posts.length, 1); assert.equal((await p.v.answer(false)).ok, true); assert.deepEqual(s.rows.u1, {});
});
test('όσο περιμένει απάντηση, ψάρι που σβήστηκε ή έγινε ιδιωτικό φεύγει από όσα είχαν σταλεί, χωρίς νέα αποστολή', async () => {
  const s = server({ u1: ['b:a', 'b:b', 'b:c'] }), p = phone(s, { ls: { 'alkyon-contrib-sent': { 'b:a': 'x', 'b:b': 'x', 'b:c': 'x' } }, bites: [fish('a'), fish('b', { priv: true }), fish('c', { deleted: true })] }); await p.v.pull('u1'); assert.equal(await p.v.oldDel(), true); assert.deepEqual(Object.keys(s.rows.u1), ['b:a']); assert.equal(s.posts.length, 0);
});
test('«Ναι» σε παλιότερη έκδοση κειμένου δεν είναι «Ναι»', async () => {
  const s = server(), p = phone(s); s.con.u1 = { ver: 1, yes: true, rev: 4, seen_at: null, asks: 0, clash: false }; await p.v.pull('u1'); assert.equal(p.c.on(), false); assert.equal(p.st().yes, null); assert.equal(p.st().rev, 4);
});
test('αποσύνδεση με καθαρισμό και ξανά σύνδεση: το άδειο Ημερολόγιο δεν σβήνει ό,τι έχει σταλεί', async () => {
  const s = server(), p = phone(s, { bites: many(5) }); await p.v.pull('u1'); await p.v.answer(true); await p.v.sync(); assert.equal(Object.keys(s.rows.u1).length, 5); p.back = p.D.bites; p.D.bites = []; p.state.t = 0; p.wiped = true; p.syncOk = false; await p.v.sync(); assert.equal(Object.keys(s.rows.u1).length, 5);
  p.syncOk = true; await p.v.sync(); assert.equal(Object.keys(s.rows.u1).length, 5); assert.equal(s.posts.length, 1);
});
const tick = async (n = 60) => { for (let i = 0; i < n; i++) await null; };
test('παλιά απάντηση του server που φτάνει μετά το «Όχι» δεν το αναιρεί', async () => {
  const s = server(), p = phone(s, { bites: [fish('a')] }); await p.v.pull('u1'); await p.v.answer(true); await p.v.sync(); const r0 = s.rest; let go; const gate = new Promise(r => { go = r; });
  s.rest = async (u, url, o) => { const x = await r0(u, url, o); if (url.startsWith('contrib_consent?')) await gate; return x; }; const old = p.v.pull('u1'); await tick(); s.rest = r0; assert.equal((await p.v.answer(false)).ok, true); go(); await old; assert.equal(p.c.on(), false); const n = s.tried; await p.v.sync(); assert.equal(s.tried, n);
});
test('ψάρι που στέλνει άλλο κινητό ενώ εδώ τρέχει ο πρώτος συγχρονισμός δεν σβήνεται', async () => {
  const s = server(), a = phone(s, { bites: [fish('a')] }), sy = a.B.cloud.sync; await a.v.pull('u1'); a.B.cloud.sync = async x => { await sy(x); s.rows.u1['b:other'] = { ref: 'b:other', cv: 2 }; }; await a.v.answer(true); await a.v.sync(); assert.deepEqual(Object.keys(s.rows.u1).sort(), ['b:a', 'b:other']);
});
test('έξοδος μόνο με ιδιωτικά ψάρια δεν φεύγει ως «0 ψάρια»', () => { const p = phone(server(), { bites: [fish('a', { trip: 'sT1', priv: true, cnt: 3 })], trips: [trip('T1')] }); assert.equal(p.v.row('trip', p.D.trips[0]), null); });
test('γεμάτο κινητό: το «Όχι» φτάνει στον server· αν δεν φτάσει, το λέει και δεν ξαναστέλνει', async () => {
  const s = server(), p = phone(s, { bites: [fish('a')] }); await p.v.pull('u1'); await p.v.answer(true); await p.v.sync(); p.full = true; p.off = true; assert.deepEqual({ ...(await p.v.answer(false)) }, { ok: false, lost: true }); assert.equal(p.c.on(), false); p.off = false; assert.equal(await p.v.flush('u1'), true); assert.equal(s.con.u1.yes, false); assert.deepEqual(s.rows.u1, {});
});
test('server που αποτυγχάνει με ίντερνετ: το «Όχι» ξαναδοκιμάζει μόνο του, και με κλειστό διακόπτη', async () => {
  const s = server(), p = phone(s); await p.v.pull('u1'); await p.v.answer(true); s.down = true; p.flag = false; assert.equal((await p.v.answer(false)).ok, false); s.down = false; const t = p.tm.filter(x => x[0] === 180000); assert.equal(t.length, 1); t[0][1](); await tick(); assert.equal(p.v.q('u1'), null); assert.equal(s.con.u1.yes, false);
});
test('το άλλο κινητό είπε «Όχι»: η πρώτη άρνηση του server σταματά και αυτό', async () => {
  const s = server(), a = phone(s, { bites: [fish('a')] }), b = phone(s, { bites: [fish('a')] }); await a.v.pull('u1'); await b.v.pull('u1'); await a.v.answer(true); await a.v.sync(); await b.v.pull('u1'); await b.v.answer(false); a.D.bites.push(fish('n')); await a.v.sync(); assert.equal(s.denied, 1); a.tm.filter(x => x[0] === 0).pop()[1](); await tick(); assert.equal(a.c.on(), false); assert.deepEqual(s.rows.u1, {});
});
test('«Όχι» με ίντερνετ και παλιό rev είναι η τελευταία λέξη, όχι σύγκρουση· και δεύτερη σύγκρουση ρωτιέται', async () => {
  const s = server(), a = phone(s), b = phone(s); await a.v.pull('u1'); await b.v.pull('u1'); await b.v.answer(true); assert.equal((await a.v.answer(false)).ok, true); assert.equal(s.con.u1.yes, false); assert.equal(s.con.u1.clash, false);
  a.v.put('u1', { yes: null, clash: true, clashS: 3, rev: 3 }); assert.equal(a.v.due('u1', 9, s.now), false); a.v.put('u1', { rev: 7 }); assert.equal(a.v.due('u1', 9, s.now), true);
});
test('αλλαγή λογαριασμού στη μέση αποστολής: ο νέος στέλνει τα δικά του μόλις τελειώσει, ο παλιός σταματά', async () => {
  const s = server(), p = phone(s, { bites: many(700) }); await p.v.pull('u1'); let go; const gate = new Promise(r => { go = r; }); s.slow = () => gate; await p.v.answer(true); await tick(); s.con.u2 = { ver: 2, yes: true, rev: 1, seen_at: null, asks: 1, clash: false }; p.uid = 'u2'; await p.v.pull('u2'); p.D.bites = [fish('z')]; const w = p.v.sync(); s.slow = null; go(); await w; await p.v.sync();
  assert.deepEqual(Object.keys(s.rows.u2), ['b:z']); assert.equal(Object.keys(s.rows.u1).length, 300);
});
