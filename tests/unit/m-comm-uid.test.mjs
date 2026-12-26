/* m-comm-uid (Dinos 26/12/2026 11:04, Μ13.23, απόρρητο): σε κοινό κινητό ο επόμενος λογαριασμός δεν βλέπει και δεν παίρνει όσους ακολουθεί, έχει αποκλείσει,
   έχει σώσει ή έχει μοιραστεί ο προηγούμενος. Πραγματικό v4/store.js με ψεύτικο server. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { FakeServer, device } from './harness.mjs';

const J = x => JSON.parse(JSON.stringify(x));
const K = ['alkyon-comm-follow', 'alkyon-comm-block', 'alkyon-comm-blockn', 'alkyon-comm-saved', 'alkyon-comm-seen', 'alkyon-comm-shared', 'alkyon-comm-ok'];
const VAL = { 'alkyon-comm-follow': [{ u: 'x1', n: 'Χ' }], 'alkyon-comm-block': ['bad'], 'alkyon-comm-blockn': { bad: 'Κακός' }, 'alkyon-comm-saved': ['p1'], 'alkyon-comm-seen': '2026-12-26T00:00:00Z', 'alkyon-comm-shared': { b1: 'p9' }, 'alkyon-comm-ok': true };
const fill = d => K.forEach(k => d.ls.set(k, VAL[k]));
const live = d => J(Object.fromEntries(K.map(k => [k, d.ls.get(k, null)]).filter(x => x[1] !== null)));
const sess = uid => ({ access_token: 't-' + uid, refresh_token: 'r', expires_in: 3600, user: { id: uid, email: uid + '@x' } });
/* η πραγματική σύνδεση (signIn → setSess), όχι γράψιμο της συνεδρίας με το χέρι */
const login = async (d, uid) => { const f = d.ctx.fetch; d.ctx.fetch = async (u, o) => /grant_type=password/.test(u) ? { ok: true, status: 200, headers: { get: () => null }, json: async () => sess(uid), text: async () => '' } : f(u, o); await d.cloud.signIn(uid + '@x', 'p'); d.ctx.fetch = f; };
const A = async () => { const srv = new FakeServer(), d = device(srv); await login(d, 'u1'); fill(d); await d.sync(); return { srv, d }; };
const sett = (srv, u) => (srv.get(u, 'settings', 'main') || { data: {} }).data;

test('αποσύνδεση → τίποτα δεν φαίνεται· ο ίδιος λογαριασμός τα ξαναβρίσκει όλα', async () => {
  const { srv, d } = await A(); assert.deepEqual(J(sett(srv, 'u1')['alkyon-comm-block']), ['bad']);
  d.ls.set('alkyon-comm-cache', { t: 1 }); await d.cloud.signOut({}); assert.deepEqual(live(d), {}); assert.equal(d.mem.has('alkyon-comm-cache'), false); const posts = srv.posts;
  await login(d, 'u1'); assert.deepEqual(live(d), VAL); assert.equal(srv.posts, posts, 'δεν θεωρείται αλλαγή ρυθμίσεων');
});
test('ο επόμενος δεν τα βλέπει και δεν ανεβαίνουν στον λογαριασμό του, και με δική του αλλαγή', async () => {
  for (const wipe of [false, true]) for (const own of [false, true]) {
    const { srv, d } = await A(); if (own) srv.upsert('u2', { kind: 'settings', id: 'main', data: { 'alkyon-boat': { name: 'Β' }, _u: Date.now() - 1000 } });
    await d.cloud.signOut({ wipe }); await login(d, 'u2'); assert.deepEqual(live(d), {}, `σβήσιμο ${wipe}`);
    d.ls.set('alkyon-boat', { name: 'Νέο' }); await d.sync(); const x = sett(srv, 'u2'); assert.equal(x['alkyon-boat'].name, 'Νέο');
    K.forEach(k => assert.equal(x[k], undefined, `${k} · σβήσιμο ${wipe} · δικές του ρυθμίσεις ${own}`));
    assert.deepEqual(J(sett(srv, 'u1')['alkyon-comm-follow']), VAL['alkyon-comm-follow'], 'του πρώτου μένουν στον λογαριασμό του');
    await d.cloud.signOut({}); await login(d, 'u1'); assert.deepEqual(live(d), VAL);
  }
});
test('δεδομένα του πρώτου στο κινητό: «χωριστά» και «μαζί» δεν δίνουν τους ακολούθους του στον δεύτερο', async () => {
  for (const ch of ['separate', 'merge']) { const { srv, d } = await A(); d.store.save('spots', { name: 'Σ', lat: 34, lon: 33 }); await d.sync(); await d.cloud.signOut({});
    await login(d, 'u2'); assert.deepEqual(live(d), {}); await d.cloud.ownerChoice(ch); d.ls.set('alkyon-boat', { name: 'Ν' }); await d.sync();
    K.forEach(k => assert.equal(sett(srv, 'u2')[k], undefined, ch + ' ' + k)); }
});
test('αλλαγή λογαριασμού χωρίς αποσύνδεση, και ο καθένας κρατά τα δικά του', async () => {
  const { d } = await A(); await login(d, 'u2'); assert.deepEqual(live(d), {}); d.ls.set('alkyon-comm-saved', ['p2']);
  await login(d, 'u1'); assert.deepEqual(live(d), VAL); await login(d, 'u2'); assert.deepEqual(live(d), { 'alkyon-comm-saved': ['p2'] });
});
test('πρώτη εκκίνηση μετά την ενημέρωση: ανήκουν στον κάτοχο των δεδομένων, όχι σε όποιον συνδεθεί πρώτος', async () => {
  const { d } = await A(); d.mem.delete('alkyon-comm-uid'); d.mem.delete('alkyon-sess'); /* παλιά έκδοση: αποσυνδεδεμένος, κλειδιά στη θέση τους */
  assert.deepEqual(live(d), VAL); await login(d, 'u2'); assert.deepEqual(live(d), {}); await login(d, 'u1'); assert.deepEqual(live(d), VAL);
});
test('χωρίς λογαριασμό: ό,τι έσωσες πριν συνδεθείς μένει, αν ο λογαριασμός δεν έχει δικό του', async () => {
  const d = device(new FakeServer()); d.mem.delete('alkyon-sess'); d.ls.set('alkyon-comm-saved', ['g']); await login(d, 'u1'); assert.deepEqual(live(d), { 'alkyon-comm-saved': ['g'] });
});
test('η σύνδεση έληξε (403 / JWT) → κρύβονται, και γυρίζουν στην επόμενη σύνδεση', async () => {
  const { d } = await A(); const f = d.ctx.fetch; d.ctx.fetch = async (u, o) => /rest\/v1/.test(u) ? { ok: false, status: 403, headers: { get: () => null }, json: async () => ({}), text: async () => 'JWT expired' } : f(u, o);
  await d.sync(); d.ctx.fetch = f; assert.equal(d.cloud.session(), null); assert.deepEqual(live(d), {}); await login(d, 'u1'); assert.deepEqual(live(d), VAL);
});
test('διαγραφή λογαριασμού: φεύγουν μόνο τα δικά του', async () => {
  { const { d } = await A(); d.ls.set('alkyon-comm-keep', 1); d.cloud.commForget('άλλος'); assert.deepEqual(live(d), VAL, 'του συνδεδεμένου δεν αγγίζονται'); d.cloud.commForget('u1'); assert.deepEqual(live(d), {}); assert.equal(d.mem.has('alkyon-comm-keep'), false); }
  assert.match(fs.readFileSync(new URL('../../v4/profile-view.js', import.meta.url), 'utf8'), /delete_my_account[\s\S]{0,2500}cl\.commForget\(uid\)/, 'το Προφίλ το καλεί');
  const { d } = await A(); await login(d, 'u2'); d.ls.set('alkyon-comm-saved', ['p2']); d.cloud.commForget('u2'); assert.deepEqual(live(d), {});
  await login(d, 'u1'); assert.deepEqual(live(d), VAL); await login(d, 'u2'); assert.ok(d.mem.has('alkyon-comm-saved~u1')); d.cloud.commForget('u1');
  assert.deepEqual([...d.mem.keys()].filter(k => k.endsWith('~u1')), []); assert.deepEqual(live(d), {}, 'του συνδεδεμένου δεν αλλάζουν');
});
test('αποκλεισμός χωρίς σήμα, μετά ο Β, μετά πάλι ο Α → ο αποκλεισμός δεν χάνεται και ανεβαίνει', async () => {
  for (const had of [true, false]) { const srv = new FakeServer(), d = device(srv); await login(d, 'u1'); if (had) { fill(d); await d.sync(); }
    d.ctx.navigator.onLine = false; d.ls.set('alkyon-comm-block', (had ? ['bad'] : []).concat(['νέος'])); d.ls.set('alkyon-comm-blockn', { 'νέος': 'Ν' }); await d.cloud.signOut({}); d.ctx.navigator.onLine = true;
    await login(d, 'u2'); await d.sync(); await d.cloud.signOut({}); if (had) srv.upsert('u1', { kind: 'settings', id: 'main', data: Object.assign({}, sett(srv, 'u1'), { 'alkyon-comm-block': ['bad', 'άλλο κινητό'], _u: Date.now() + 5 }) });
    await login(d, 'u1'); await d.sync(); const want = (had ? ['bad', 'άλλο κινητό'] : []).concat(['νέος']);
    assert.deepEqual(J(d.ls.get('alkyon-comm-block')), want); assert.deepEqual(J(sett(srv, 'u1')['alkyon-comm-block']), want, 'και στον λογαριασμό'); assert.equal(sett(srv, 'u2')['alkyon-comm-block'], undefined);
    assert.equal(d.mem.has('alkyon-comm-keep'), false); }
});
test('γεμάτη αποθήκη: τίποτα δεν χάνεται, ο Β δεν συγχρονίζει τίποτα του Α, και όταν ελευθερωθεί χώρος μπαίνουν στη θέση τους', async () => {
  const { srv, d } = await A(); const L = d.ctx.localStorage, set = L.setItem; let full = true;
  L.setItem = (k, v) => { if (full && /^alkyon-comm-(saved|shared)~/.test(k)) throw new Error('QuotaExceededError'); set(k, v); };
  await d.cloud.signOut({}); assert.deepEqual(live(d), VAL, 'δεν χάθηκε τίποτα'); await login(d, 'u2'); assert.deepEqual(live(d), VAL); assert.equal(srv.list('u2').length, 0); assert.equal(d.state().err, true);
  full = false; await d.sync(); assert.deepEqual(live(d), {}); await login(d, 'u1'); assert.deepEqual(live(d), VAL);
});
test('«σβήσε τα από αυτό το κινητό»: φεύγουν και τα φυλαγμένα που έχουν ανέβει, και γυρίζουν από τον λογαριασμό', async () => {
  const { d } = await A(); assert.equal((await d.cloud.signOut({ wipe: true })).wiped, true);
  assert.deepEqual([...d.mem.keys()].filter(k => /^alkyon-comm-(follow|block|blockn)/.test(k)), []); await login(d, 'u1'); assert.deepEqual(live(d), VAL);
});
test('αλλαγή λογαριασμού ενώ τρέχει συγχρονισμός του Α → τίποτα του Α δεν γράφεται στον Β', async () => {
  const { srv, d } = await A(); const f = d.ctx.fetch; let go; const gate = new Promise(r => { go = r; }); let first = true;
  d.ctx.fetch = async (u, o) => { if (first && /rest\/v1\/records/.test(u)) { first = false; await gate; } return f(u, o); };
  d.ls.set('alkyon-comm-block', ['bad', 'x2']); const bg = d.sync(); await new Promise(r => setImmediate(r)); const p = login(d, 'u2'); await new Promise(r => setImmediate(r)); go(); await bg; await p; await d.sync();
  assert.deepEqual(live(d), {}); K.forEach(k => assert.equal(sett(srv, 'u2')[k], undefined, k));
});
test('το σημάδι «δεν ανέβηκε» δεν χάνεται αν αποτύχει ο πρώτος συγχρονισμός, και δεν περνά σε άλλον', async () => {
  const { srv, d } = await A(); d.ctx.navigator.onLine = false; d.ls.set('alkyon-comm-block', ['bad', 'νέος']); d.ls.set('alkyon-comm-follow', [{ u: 'x1', n: 'Χ' }, { u: 'x2', n: 'Ψ' }]); await d.cloud.signOut({}); d.ctx.navigator.onLine = true;
  await login(d, 'u2'); await d.cloud.signOut({}); const f = d.ctx.fetch, bad = async (u, o) => { if (/rest\/v1\/records/.test(u)) throw new Error('Failed to fetch'); return f(u, o); };
  d.ctx.fetch = bad; await login(d, 'u1'); d.ctx.fetch = f; d.ls.set('alkyon-limits', { w: 9 });
  await login(d, 'u3'); assert.equal(d.mem.has('alkyon-comm-keep'), false, 'ο τρίτος δεν κληρονομεί σημάδι'); assert.equal(srv.get('u3', 'settings', 'main'), undefined);
  await login(d, 'u1'); await d.sync(); assert.deepEqual(J(sett(srv, 'u1')['alkyon-comm-block']), ['bad', 'νέος']); assert.deepEqual(J(sett(srv, 'u1')['alkyon-comm-follow']).map(x => x.u), ['x1', 'x2']);
});
test('«σβήσε τα»: αν ο λογαριασμός έχασε τους αποκλεισμένους (άλλη συσκευή), ανεβαίνουν πρώτα', async () => {
  const { srv, d } = await A(); const x = Object.assign({}, sett(srv, 'u1'), { _u: Date.now() + 9 }); delete x['alkyon-comm-block']; delete x['alkyon-comm-blockn']; srv.upsert('u1', { kind: 'settings', id: 'main', data: x });
  await d.cloud.signOut({ wipe: true }); await login(d, 'u1'); assert.deepEqual(J(d.ls.get('alkyon-comm-block')), ['bad']); assert.deepEqual(J(sett(srv, 'u1')['alkyon-comm-block']), ['bad']);
});
test('χωρίς νέο συγχρονισμό: η ίδια η σύνδεση και η εκκίνηση της εφαρμογής τα βάζουν στη σωστή θέση', async () => {
  const { d } = await A(); d.ctx.navigator.onLine = false; await login(d, 'u2'); assert.deepEqual(live(d), {});
  d.ls.set('alkyon-sess', { access_token: 't', refresh_token: 'r', exp: Date.now() + 9e6, uid: 'u1' }); d.load('v4/store.js'); assert.deepEqual(live(d), VAL);
});
