/* m14 (Μ13.43–Μ13.45, ⚠ απόρρητο): δύο λογαριασμοί στο ίδιο κινητό. Πραγματικά v4/store.js, contrib.js, backup.js, profile-view.js με ψεύτικο server· κανένας αληθινός λογαριασμός. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { FakeServer, device, ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const J = x => (x === undefined ? x : JSON.parse(JSON.stringify(x)));
const settle = async () => { for (let i = 0; i < 40; i++) await new Promise(r => setImmediate(r)); };
const login = (d, uid) => d.ls.set('alkyon-sess', { access_token: 't_' + uid, refresh_token: 'r', exp: Date.now() + 3600e3, uid, email: uid + '@test.invalid' });
const swap = async (d, uid, { offline = false } = {}) => { if (offline) d.ctx.navigator.onLine = false; await d.cloud.signOut({}); d.ctx.navigator.onLine = true; login(d, uid); await d.sync(); };
/* το πραγματικό ls.set γυρίζει false σε άρνηση (δεν πετά)· εδώ αρνείται ό,τι πει το no */
const deny = (d, no) => { const set = d.ls.set, raw = d.ctx.localStorage.setItem; d.ls.set = (k, v) => { if (no(k)) return false; set(k, v); return true; }; d.ctx.localStorage.setItem = (k, v) => { if (no(k)) { const e = new Error('q'); e.name = 'QuotaExceededError'; throw e; } raw(k, v); }; return () => { d.ls.set = set; d.ctx.localStorage.setItem = raw; }; };
const PRIV = /ΙΔΙΩΤΙΚΟ/;
const clean = (srv, uid) => assert.ok(!PRIV.test(JSON.stringify(srv.list(uid))), 'τίποτα του Α στον ' + uid);

for (const kind of ['gear', 'vessels', 'stock', 'tackle', 'spots']) test(`${kind}: του Α, χωρίς να έχει ανέβει → μπαίνει ο Β → ερώτηση, τίποτα στον Β· «χωριστά» → φεύγει· γυρίζει ο Α → επιστρέφει και ανεβαίνει`, async () => {
  const srv = new FakeServer(), d = device(srv); await d.sync(); d.store.save(kind, { id: 'a1', name: 'ΙΔΙΩΤΙΚΟ', lat: 34.7, lon: 32.4 });
  await swap(d, 'u2', { offline: true }); assert.equal(d.state().ask, true); clean(srv, 'u2'); assert.equal(srv.list('u1').length, 0);
  await d.cloud.ownerChoice('separate'); assert.equal(d.store.raw(kind).length, 0); clean(srv, 'u2'); d.store.save('spots', { id: 'b1', name: 'του Β' }); await d.sync(); clean(srv, 'u2');
  await swap(d, 'u1'); assert.equal(d.state().ask, true); await d.cloud.ownerChoice('separate'); assert.equal(d.store.get(kind, 'a1').name, 'ΙΔΙΩΤΙΚΟ'); assert.equal(srv.get('u1', kind, 'a1').data.name, 'ΙΔΙΩΤΙΚΟ');
  assert.equal(srv.get('u1', 'spots', 'b1'), undefined); assert.ok(![...d.mem.keys()].some(k => k.startsWith('alkyon-acct-box~')), 'κανένα κουτί δεν μένει');
});
test('μόνο ρυθμίσεις, τοποθεσίες, σχέδιο, όρια του Α: φεύγουν χωρίς ερώτηση· ούτε με την πρώτη αλλαγή του Β ανεβαίνουν', async () => {
  const srv = new FakeServer(), d = device(srv); const S = { 'alkyon-places': [{ id: 'p', name: 'ΙΔΙΩΤΙΚΟ' }], 'alkyon-v4-plans': [{ id: 'x', name: 'ΙΔΙΩΤΙΚΟ' }], 'alkyon-limits': { wind: 9, gust: 12, wave: 0.4 }, 'alkyon-customtech': ['ΙΔΙΩΤΙΚΟ'] };
  for (const k in S) d.ls.set(k, S[k]); await d.sync(); await swap(d, 'u2'); assert.ok(!d.state().ask); for (const k in S) assert.equal(d.ls.get(k, null), null, k);
  d.ls.set('alkyon-units', { w: 'kn' }); await d.sync(); clean(srv, 'u2'); assert.deepEqual(J(srv.get('u2', 'settings', 'main').data['alkyon-units']), { w: 'kn' }); assert.equal(srv.get('u2', 'settings', 'main').data['alkyon-limits'], undefined);
  await swap(d, 'u1'); for (const k in S) assert.deepEqual(J(d.ls.get(k, null)), S[k], k + ' επιστρέφει στον Α');
});
test('ρυθμίσεις του Α που δεν είχαν ανέβει επιστρέφουν και ανεβαίνουν στον Α· νεότερες του Β μένουν στον Β', async () => {
  const srv = new FakeServer(), d = device(srv); d.ls.set('alkyon-places', [{ id: 'p0' }]); await d.sync(); d.ls.set('alkyon-places', [{ id: 'p0' }, { id: 'p1', name: 'ΙΔΙΩΤΙΚΟ' }]); await swap(d, 'u2', { offline: true });
  d.ls.set('alkyon-places', [{ id: 'του Β' }]); await d.sync(); clean(srv, 'u2'); await swap(d, 'u1'); assert.equal(d.ls.get('alkyon-places').length, 2); assert.equal(srv.get('u1', 'settings', 'main').data['alkyon-places'][1].id, 'p1'); assert.equal(srv.get('u2', 'settings', 'main').data['alkyon-places'][0].id, 'του Β');
});
test('διαγραφή του Α χωρίς σήμα δεν χάνεται στην αλλαγή λογαριασμού', async () => {
  const srv = new FakeServer(), d = device(srv); d.store.save('spots', { id: 's', name: 'ΙΔΙΩΤΙΚΟ' }); await d.sync(); d.ctx.navigator.onLine = false; d.store.remove('spots', 's'); await swap(d, 'u2', { offline: true }); assert.ok(!d.state().ask); assert.equal(srv.list('u2').length, 0);
  await swap(d, 'u1'); assert.equal(srv.get('u1', 'spots', 's').deleted, true); assert.equal(d.store.raw('spots').length, 0);
});
test('ό,τι είχε ανέβει δεν μπαίνει στο κουτί· νεότερη αλλαγή του Α από άλλο κινητό κερδίζει στην επιστροφή', async () => {
  const srv = new FakeServer(), d = device(srv); d.store.save('spots', { id: 'up', name: 'ανέβηκε' }); await d.sync(); d.store.save('spots', { id: 'up2', name: 'παλιό' }); await swap(d, 'u2', { offline: true }); await d.cloud.ownerChoice('separate');
  const b = d.ls.get('alkyon-acct-box~u1'); assert.deepEqual(J(b.recs.spots.map(x => x.id)), ['up2']); srv.upsert('u1', { kind: 'spots', id: 'up2', data: { name: 'από άλλο κινητό', _u: Date.now() + 5000 } });
  await swap(d, 'u1'); assert.equal(d.store.get('spots', 'up2').name, 'από άλλο κινητό'); assert.equal(d.store.get('spots', 'up').name, 'ανέβηκε');
});
test('γεμάτο κινητό: αν δεν χωρά το κουτί, «χωριστά» δεν σβήνει τίποτα, δεν συγχρονίζει τίποτα και ρωτά ξανά· με χώρο περνά', async () => {
  const srv = new FakeServer(), d = device(srv); await d.sync(); d.store.save('spots', { id: 'a', name: 'ΙΔΙΩΤΙΚΟ' }); d.ls.set('alkyon-places', [{ id: 'p' }]); await swap(d, 'u2', { offline: true }); const un = deny(d, k => k.startsWith('alkyon-acct-box~'));
  await assert.rejects(d.cloud.ownerChoice('separate')); assert.equal(d.store.raw('spots').length, 1); assert.deepEqual(J(d.ls.get('alkyon-places')), [{ id: 'p' }]); await d.sync(); assert.equal(d.state().ask, true); clean(srv, 'u2');
  un(); await d.cloud.ownerChoice('separate'); assert.equal(d.store.raw('spots').length, 0); clean(srv, 'u2');
});
test('αποτυχία στο σημάδι ιδιοκτήτη: τα δεδομένα του Β δεν περνούν ποτέ για του Α', async () => {
  const srv = new FakeServer(), d = device(srv); d.store.save('spots', { id: 'a', name: 'ΙΔΙΩΤΙΚΟ' }); await d.sync(); await swap(d, 'u2'); const un = deny(d, k => k === 'alkyon-owner'); await d.cloud.ownerChoice('separate'); d.store.save('spots', { id: 'b', name: 'του Β' }); await d.sync(); un();
  assert.notEqual((d.cloud.owner() || {}).uid, 'u1'); await swap(d, 'u2'); assert.ok(!d.state().ask); await swap(d, 'u1'); assert.ok(!srv.list('u1').some(x => x.id === 'b')); clean(srv, 'u2');
});
test('πρώτη σύνδεση του Α που δεν συγχρόνισε ποτέ: τα δεδομένα είναι ήδη δικά του, ο Β ρωτιέται', async () => {
  const srv = new FakeServer(), d = device(srv); d.store.save('spots', { id: 'a', name: 'ΙΔΙΩΤΙΚΟ' }); srv.failGet = () => true; await d.sync(); srv.failGet = null; await swap(d, 'u2', { offline: true }); assert.equal(d.state().ask, true); clean(srv, 'u2');
});
test('αργή απάντηση του Α μετά την είσοδο του Β, και επανεκκίνηση πριν την επιλογή: τίποτα στον Β', async () => {
  const srv = new FakeServer(), d = device(srv); await d.sync(); d.store.save('gear', { id: 'g', name: 'ΙΔΙΩΤΙΚΟ' }); const f = d.ctx.fetch; let go; const gate = new Promise(r => { go = r; }); let first = true;
  d.ctx.fetch = async (u, o = {}) => { if (/rest\/v1\/records/.test(u) && first) { first = false; await gate; } return f(u, o); }; const p = d.sync(); await settle(); login(d, 'u2'); go(); await p; await d.sync(); assert.equal(d.state().ask, true); clean(srv, 'u2');
  const d2 = device(srv, { uid: 'u2' }); d.mem.forEach((v, k) => d2.mem.set(k, v)); await d2.sync(); assert.equal(d2.state().ask, true); clean(srv, 'u2');
});
test('«Πρόσθεσέ τα και σε αυτόν» και «Σβήσε τα» δουλεύουν όπως πριν· σχέδιο που έγραψε κάποιος αποσυνδεδεμένος μετά το σβήσιμο πάει στον επόμενο', async () => {
  let srv = new FakeServer(), d = device(srv); d.store.save('spots', { id: 'a', name: 'κοινό' }); await d.sync(); await swap(d, 'u2'); await d.cloud.ownerChoice('merge'); assert.equal(srv.get('u2', 'spots', 'a').data.name, 'κοινό');
  srv = new FakeServer(); d = device(srv); d.store.save('spots', { id: 'a', name: 'ΙΔΙΩΤΙΚΟ' }); d.ls.set('alkyon-places', [{ id: 'p', name: 'ΙΔΙΩΤΙΚΟ' }]); await d.sync(); assert.equal((await d.cloud.signOut({ wipe: true })).wiped, true);
  d.ls.set('alkyon-v4-plans', [{ id: 'νέο', date: '2027-01-02' }]); login(d, 'u2'); await d.sync(); assert.ok(!d.state().ask); clean(srv, 'u2'); assert.equal(d.ls.get('alkyon-places', null), null); assert.equal(srv.get('u2', 'settings', 'main').data['alkyon-v4-plans'][0].id, 'νέο');
});

test('γυρίζει ο Α αλλά όσα δεν είχαν ανέβει δεν χωρούν: ο συγχρονισμός περιμένει, το κουτί μένει· με χώρο μπαίνουν όλα', async () => {
  const srv = new FakeServer(), d = device(srv); await d.sync(); d.store.save('spots', { id: 'a', name: 'ΙΔΙΩΤΙΚΟ' }); d.ls.set('alkyon-places', [{ id: 'p' }]); await swap(d, 'u2', { offline: true }); await d.cloud.ownerChoice('separate'); const un = deny(d, k => k === 'alkyon-spots' || k === 'alkyon-places');
  await swap(d, 'u1'); assert.equal(d.state().err, true); assert.equal(srv.list('u1').length, 0); assert.ok(d.ls.get('alkyon-acct-box~u1')); un(); await d.sync(); assert.equal(srv.get('u1', 'spots', 'a').data.name, 'ΙΔΙΩΤΙΚΟ'); assert.equal(srv.get('u1', 'settings', 'main').data['alkyon-places'][0].id, 'p');
});
test('μετά από διαγραφή λογαριασμού: ό,τι έμεινε στο κινητό δεν φεύγει σιωπηλά, ο επόμενος ρωτιέται και με «πρόσθεσέ τα» ανεβαίνουν όλα', async () => {
  const srv = new FakeServer(), d = device(srv); d.ls.set('alkyon-places', [{ id: 'p' }]); await d.sync(); srv.rows.clear(); d.cloud.commForget('u1'); d.ctx.localStorage.removeItem('alkyon-sess'); login(d, 'u2'); await d.sync(); assert.equal(d.state().ask, true); assert.equal(srv.list('u2').length, 0); assert.equal(d.ls.get('alkyon-places')[0].id, 'p');
  await d.cloud.ownerChoice('merge'); assert.equal(srv.get('u2', 'settings', 'main').data['alkyon-places'][0].id, 'p'); await d.sync(); assert.ok(!d.state().ask);
});

/* ---------- συμμετοχή (contrib.js) ---------- */
const CATCH = { id: 'b1', date: '2026-12-29', time: '07:00', lat: 34.71, lon: 32.42, species: 'ψάρι δοκιμής' };
function withContrib(srv, d) { const f = d.ctx.fetch, log = { posts: [], dels: [], fail: false, gate: null };
  d.ctx.fetch = async (u, o = {}) => { if (!/rest\/v1\/catch_obs/.test(u)) return f(u, o); const ok = { ok: true, status: 201, headers: { get: () => null }, json: async () => [], text: async () => '' };
    if (o.method === 'DELETE') { if (log.fail) throw new Error('Failed to fetch'); log.dels.push([o.headers.Authorization, decodeURIComponent(u)]); return ok; } const g = log.gate; if (g) { log.gate = null; await g; } log.posts.push([o.headers.Authorization, JSON.parse(o.body)]); return ok; };
  Object.assign(d.ctx.AK, { on() {} }); d.ctx.document.querySelector = () => null; d.ctx.document.hidden = true; d.ctx.location = { search: '', pathname: '/' }; d.ctx.history = { replaceState() {} }; vm.runInContext(SRC('v4/contrib.js'), d.ctx); return log; }
test('συμμετοχή: «Ναι» του Α, ο Β ρωτιέται ακόμη → δεν φεύγει τίποτα· μετά την επιλογή ο Β δεν έχει κληρονομήσει το «Ναι»· ο Α το ξαναβρίσκει', async () => {
  const srv = new FakeServer(), d = device(srv); d.store.save('bites', CATCH); await d.sync(); d.ls.set('alkyon-contrib', true); await d.cloud.signOut({}); login(d, 'u2'); await d.sync(); const log = withContrib(srv, d), C = d.ctx.AK.contrib;
  await C.sync(); assert.equal(d.state().ask, true); assert.deepEqual(log.posts, []); assert.equal(C.on(), false); C.set(true); await settle(); assert.deepEqual(log.posts, [], 'και με δικό του «Ναι», όσο τα δεδομένα είναι του Α');
  C.set(false); await settle(); await d.cloud.ownerChoice('separate'); await C.sync(); assert.deepEqual(log.posts, []);
  await swap(d, 'u1'); assert.equal(C.on(), true); await C.sync(); assert.equal(log.posts.length, 1); assert.equal(log.posts[0][0], 'Bearer t_u1'); assert.equal(log.posts[0][1][0].user_id, 'u1');
});
test('συμμετοχή: αν το σημάδι δεν γραφτεί μένει κλειστή· ιδιωτικό ψάρι και ιδιωτική έξοδος δεν φεύγουν', async () => {
  let srv = new FakeServer(), d = device(srv); d.store.save('bites', CATCH); await d.sync(); d.ls.set('alkyon-contrib', true); login(d, 'u2'); let log = withContrib(srv, d); const un = deny(d, k => /alkyon-contrib/.test(k)); await d.ctx.AK.contrib.sync(); assert.equal(d.ctx.AK.contrib.on(), false); assert.deepEqual(log.posts, []); un();
  srv = new FakeServer(); d = device(srv); const t = { startMs: 1e12, endMs: 1e12 + 36e5, lat: 34.7, lon: 32.4, count: 1, date: '2026-12-29' }; d.store.save('bites', { ...CATCH, priv: true }); d.store.save('trips', { ...t, id: 't1', priv: true }); d.store.save('trips', { ...t, id: 't2' }); await d.sync(); d.ls.set('alkyon-contrib', true); log = withContrib(srv, d); await d.ctx.AK.contrib.sync();
  assert.deepEqual(log.posts[0][1].map(x => x.ref), ['t:t2']);
});
test('συμμετοχή: αλλαγή λογαριασμού ή κλείσιμο ενώ φεύγει αποστολή· διαγραφή που απέτυχε ξαναδοκιμάζεται', async () => {
  const srv = new FakeServer(), d = device(srv); d.store.save('bites', CATCH); await d.sync(); d.ls.set('alkyon-contrib', true); const log = withContrib(srv, d), C = d.ctx.AK.contrib; let go; log.gate = new Promise(r => { go = r; });
  const p = C.sync(); await settle(); C.set(false); await settle(); assert.equal(log.dels.length, 1); go(); await p; assert.equal(log.dels.length, 2, 'η αργή αποστολή ξανάγραψε → ξανασβήνεται'); assert.match(log.dels[1][1], /user_id=eq\.u1/);
  C.set(true); await settle(); log.fail = true; C.set(false); await settle(); const n = log.dels.length; log.fail = false; await C.sync(); assert.equal(log.dels.length, n + 1); await C.sync(); assert.equal(log.dels.length, n + 1);
  C.set(true); await settle(); d.store.save('bites', { ...CATCH, id: 'b2' }); log.gate = new Promise(r => { go = r; }); const q = C.sync(); await settle(); login(d, 'u2'); go(); await q; assert.ok(!d.ls.get('alkyon-contrib-sent', {})['b:b2'] || d.ls.get('alkyon-contrib-own') === 'u1'); assert.ok(!log.dels.slice(n + 1).some(x => x[0] === 'Bearer t_u2'), 'καμία διαγραφή στον Β');
});
test('αντίγραφο στο cloud: όσο τα δεδομένα είναι του Α δεν ανεβαίνει στον Β, ούτε αν αλλάξει ο λογαριασμός ενώ φτιάχνεται', async () => {
  const srv = new FakeServer(), d = device(srv); d.store.save('spots', { id: 'a', name: 'ΙΔΙΩΤΙΚΟ' }); await d.sync(); const f = d.ctx.fetch, up = []; d.ctx.fetch = async (u, o = {}) => { if (/storage\/v1\/object\/backups/.test(u)) { up.push(u); return { ok: true, status: 200, json: async () => [], text: async () => '' }; } return f(u, o); };
  let go; Object.assign(d.ctx.AK, { pad: n => String(n).padStart(2, '0'), h: () => ({}), backup: { build: () => new Promise(r => { go = () => r({ spots: d.store.raw('spots') }); }) } }); d.ctx.Blob = class { constructor(a) { this.a = a; } }; d.load('v4/backup.js'); const R = d.ctx.AK.cloudBackup;
  let p = R.run(true); await settle(); login(d, 'u2'); go(); await assert.rejects(p); await d.sync(); assert.equal(await R.run(true), null); assert.deepEqual(up, []); login(d, 'u1'); await d.sync(); p = R.run(true); await settle(); go(); await p; assert.equal(up.length, 1); assert.match(up[0], /backups\/u1\//);
});

/* ---------- διαγραφή λογαριασμού: ΜΟΝΟ ψεύτικες απαντήσεις ---------- */
function delApp(at) { const srv = new FakeServer(), d = device(srv), calls = []; let btn, n = 0;
  const h = (t, a) => { const o = { ...(a || {}), textContent: '', value: 'ΔΙΑΓΡΑΦΗ' }; if (t === 'button' && o.onclick) btn = o; return o; };
  d.ctx.fetch = async (u, o = {}) => { const who = String(o.headers.Authorization); calls.push([who, o.method, u, o.body]); if (++n === at) login(d, 'u2'); return { ok: true, status: 200, headers: { get: () => null }, json: async () => [], text: async () => '' }; };
  Object.assign(d.ctx.AK, { h, sheet: () => ({ close() {} }), loadScripts: () => Promise.resolve(), sectEv: { wipeFor: () => Promise.resolve({ ok: true }) }, sectDb: { make: () => ({}) } }); d.ctx.location = { reload() {} }; d.ctx.indexedDB = {};
  const s = SRC('v4/profile-view.js'), fn = s.slice(s.indexOf('function delAccount()'), s.indexOf('/* εικονίδια γραμμής')); vm.runInContext(`(function(){ var B=window.AK,h=B.h,T=B.T; ${fn} window.del=delAccount; })()`, d.ctx); d.ctx.del(); return { d, calls, go: () => btn.onclick() }; }
test('διαγραφή λογαριασμού: αλλαγή σε Β σε ΚΑΘΕ σημείο της ροής → κανένα αίτημα με τον Β, η συνεδρία του Β μένει', async () => {
  const full = delApp(0); full.go(); await settle(); await settle(); assert.ok(full.calls.length >= 8); assert.ok(full.calls.some(c => /delete_my_account/.test(c[2]) && /false/.test(c[3]))); assert.equal(full.d.cloud.session(), null);
  for (let at = 1; at <= full.calls.length; at++) { const x = delApp(at); x.go(); await settle(); await settle(); assert.ok(!x.calls.some(c => /t_u2/.test(c[0])), 'σημείο ' + at); assert.equal(x.d.cloud.session().uid, 'u2'); }
});
test('διαγραφή λογαριασμού: το φύλλο άνοιξε με τον Α, μπήκε ο Β, πατιέται το κουμπί → κανένα αίτημα', async () => { const x = delApp(0); login(x.d, 'u2'); x.go(); await settle(); assert.deepEqual(x.calls, []); });
