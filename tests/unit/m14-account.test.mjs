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
const deny = (d, no) => { const set = d.ls.set, raw = d.ctx.localStorage.setItem; d.ls.set = (k, v) => { if (no(k)) return false; return set(k, v) !== false; }; d.ctx.localStorage.setItem = (k, v) => { if (no(k)) { const e = new Error('q'); e.name = 'QuotaExceededError'; throw e; } raw(k, v); }; return () => { d.ls.set = set; d.ctx.localStorage.setItem = raw; }; };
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
/* DOT-M14-REVIEW-01 §1: επανεκκίνηση = νέα «συσκευή» με την ίδια μνήμη */
const restart = (srv, d, uid) => { const x = device(srv, { uid: uid || 'u1' }); x.mem.clear(); d.mem.forEach((v, k) => x.mem.set(k, v)); if (!uid) x.mem.delete('alkyon-sess'); else login(x, uid); return x; };
for (const rmDenied of [false, true]) test(`⚠ το σημάδι ιδιοκτήτη δεν γράφεται${rmDenied ? ' ούτε σβήνεται' : ''}: Α→Β «χωριστά» δεν αλλάζει τίποτα· ο Β γράφει χωρίς σήμα· επανεκκίνηση· μπαίνει ΑΠΕΥΘΕΙΑΣ ο Α → τίποτα του Β στον Α, τίποτα του Α στον Β, κανένα δεν χάνεται`, async () => {
  const srv = new FakeServer(), d = device(srv); d.ls.set('alkyon-places', [{ id: 'pA', name: 'ΙΔΙΩΤΙΚΟ' }]); await d.sync(); d.store.save('spots', { id: 'a', name: 'ΙΔΙΩΤΙΚΟ' }); await swap(d, 'u2', { offline: true }); assert.equal(d.state().ask, true);
  deny(d, k => k === 'alkyon-owner'); if (rmDenied) { const r = d.ctx.localStorage.removeItem; d.ctx.localStorage.removeItem = k => { if (k !== 'alkyon-owner') r(k); }; }
  await assert.rejects(d.cloud.ownerChoice('separate'), /full/); assert.equal(d.state().err, true); assert.match(d.state().msg, /δεν χωρούν/); assert.equal(d.cloud.owner().uid, 'u1'); assert.equal(d.cloud.mine(), false); assert.equal(d.store.get('spots', 'a').name, 'ΙΔΙΩΤΙΚΟ');
  d.ctx.navigator.onLine = false; assert.ok(d.store.save('spots', { id: 'b', name: 'του Β' })); d.ls.set('alkyon-places', [{ id: 'pA', name: 'ΙΔΙΩΤΙΚΟ' }, { id: 'pB' }]); d.ls.set('alkyon-v4-goals', [{ id: 'gB' }]); await d.sync(); clean(srv, 'u2'); assert.equal(srv.list('u2').length, 0);
  const x = restart(srv, d); login(x, 'u1'); await x.sync(); assert.ok(!x.state().ask); assert.equal(srv.get('u1', 'spots', 'a').data.name, 'ΙΔΙΩΤΙΚΟ'); assert.equal(srv.get('u1', 'spots', 'b'), undefined); assert.ok(!/pB|gB/.test(JSON.stringify(srv.list('u1')))); assert.equal(x.store.get('spots', 'b'), null); assert.deepEqual(J(x.ls.get('alkyon-places')), [{ id: 'pA', name: 'ΙΔΙΩΤΙΚΟ' }]);
  await swap(x, 'u2'); await x.cloud.ownerChoice('separate'); assert.equal(srv.get('u2', 'spots', 'b').data.name, 'του Β'); assert.match(JSON.stringify(srv.get('u2', 'settings', 'main').data), /pB/); assert.match(JSON.stringify(srv.get('u2', 'settings', 'main').data), /gB/); clean(srv, 'u2');
});
test('⚠ ο Β έγραψε σε κινητό του Α: με την αποσύνδεσή του φεύγουν αμέσως στο κουτί του· και αν μπει ο Α χωρίς σήμα και αλλάξει κάτι, η αλλαγή μένει του Α', async () => {
  for (const out of [true, false]) { const srv = new FakeServer(), d = device(srv); d.store.save('spots', { id: 'a', name: 'ΙΔΙΩΤΙΚΟ' }); await d.sync(); await swap(d, 'u2', { offline: true }); d.store.save('spots', { id: 'b', name: 'του Β' }); d.ls.set('alkyon-v4-goals', [{ id: 'gB' }]); d.ctx.navigator.onLine = false; if (out) { await d.cloud.signOut({}); assert.equal(d.store.get('spots', 'b'), null); assert.equal(d.ls.get('alkyon-v4-goals', null), null); }
    login(d, 'u1'); await d.sync(); d.ls.set('alkyon-v4-goals', [{ id: 'gA', name: 'ΙΔΙΩΤΙΚΟ' }]); d.ctx.navigator.onLine = true; await d.sync(); assert.equal(srv.get('u1', 'settings', 'main').data['alkyon-v4-goals'][0].id, 'gA'); assert.equal(srv.get('u1', 'spots', 'b'), undefined); assert.ok(!/gB/.test(JSON.stringify(srv.list('u1'))));
    await swap(d, 'u2'); await d.cloud.ownerChoice('separate'); assert.equal(srv.get('u2', 'spots', 'b').data.name, 'του Β'); clean(srv, 'u2'); }
});
test('⚠ κινητό χωρίς ιδιοκτήτη που δεν δέχεται το σημάδι: κανένας συγχρονισμός, mine() = όχι· ο επόμενος δεν παίρνει ό,τι έγραψε ο πρώτος', async () => {
  const srv = new FakeServer(), d = device(srv), un = deny(d, k => k === 'alkyon-owner'); await d.sync(); d.store.save('spots', { id: 'a', name: 'ΙΔΙΩΤΙΚΟ' }); await d.sync(); assert.equal(srv.list('u1').length, 0); assert.equal(d.cloud.mine(), false); assert.equal(d.state().err, true);
  un(); login(d, 'u2'); await d.sync(); clean(srv, 'u2'); assert.equal(d.store.raw('spots').length, 0); await swap(d, 'u1'); assert.equal(srv.get('u1', 'spots', 'a').data.name, 'ΙΔΙΩΤΙΚΟ');
});
test('⚠ αν δεν μπορεί να γραφτεί ούτε ποιανού είναι, η εγγραφή του Β δεν αποθηκεύεται (και το λέει)· με χώρο αποθηκεύεται', async () => {
  const srv = new FakeServer(), d = device(srv); d.store.save('spots', { id: 'a', name: 'ΙΔΙΩΤΙΚΟ' }); await d.sync(); d.ctx.localStorage.removeItem('alkyon-sess'); const un = deny(d, k => /alkyon-owner/.test(k)); login(d, 'u2'); let f = 0; d.ctx.AK.emit = n => { if (n === 'storefail') f++; };
  assert.equal(d.store.save('spots', { id: 'b', name: 'του Β' }), null); assert.equal(d.store.saveMany('stock', [{ id: 's' }]), null); assert.equal(f, 2); assert.equal(d.store.raw('spots').length, 1); un(); assert.ok(d.store.save('spots', { id: 'b', name: 'του Β' }));
});
test('⚠ παλιά επιλογή: ερώτηση Α→Β, μπαίνει ο Γ, πατιέται το παλιό «μαζί» / «χωριστά» ή το παλιό «ξανά» → τίποτα δεν αλλάζει και ρωτιέται ο Γ', async () => {
  for (const ch of ['merge', 'separate']) for (const retry of [false, true]) { const srv = new FakeServer(), d = device(srv); await d.sync(); d.store.save('spots', { id: 'a', name: 'ΙΔΙΩΤΙΚΟ' }); await swap(d, 'u2', { offline: true }); const tok = d.cloud.askTok(); assert.deepEqual([tok.src, tok.dst], ['u1', 'u2']);
    if (retry) { const un = deny(d, k => k === 'alkyon-owner' || k.startsWith('alkyon-acct-box~')); await assert.rejects(d.cloud.ownerChoice(ch, tok), /full/); un(); }
    login(d, 'u3'); let asked = 0; const em = d.ctx.AK.emit; d.ctx.AK.emit = (n, o) => { if (n === 'owner-ask') asked++; em(n, o); }; await assert.rejects(d.cloud.ownerChoice(ch, tok), /stale/); assert.equal(asked, 1); assert.equal(d.cloud.askTok().dst, 'u3');
    clean(srv, 'u3'); clean(srv, 'u2'); assert.equal(d.cloud.owner().uid, 'u1'); assert.equal(d.store.get('spots', 'a').name, 'ΙΔΙΩΤΙΚΟ'); await d.cloud.ownerChoice('merge', d.cloud.askTok()); assert.equal(srv.get('u3', 'spots', 'a').data.name, 'ΙΔΙΩΤΙΚΟ'); await assert.rejects(d.cloud.ownerChoice('separate', tok), /stale/); assert.equal(d.store.raw('spots').length, 1); }
});
const FULLA = async () => { const srv = new FakeServer(), d = device(srv); d.store.save('bites', { id: 'up', name: 'ανέβηκε' }); await d.sync(); ['spots', 'gear', 'stock'].forEach(k => d.store.save(k, { id: 'a', name: 'ΙΔΙΩΤΙΚΟ' })); d.ls.set('alkyon-places', [{ id: 'pA', name: 'ΙΔΙΩΤΙΚΟ' }]); d.ls.set('alkyon-customtech', ['ΙΔΙΩΤΙΚΟ']); await swap(d, 'u2', { offline: true }); return { srv, d }; };
const wholeA = async (srv, mem, label) => { const x = restart(srv, { mem }, 'u1'); await x.sync(); if (x.state().ask) await x.cloud.ownerChoice('separate'); for (const k of ['spots', 'gear', 'stock']) assert.equal((srv.get('u1', k, 'a') || { data: {} }).data.name, 'ΙΔΙΩΤΙΚΟ', label + ' ' + k); assert.equal(srv.get('u1', 'settings', 'main').data['alkyon-places'][0].id, 'pA', label); assert.deepEqual(J(x.ls.get('alkyon-customtech')), ['ΙΔΙΩΤΙΚΟ'], label); assert.equal(x.store.get('bites', 'up').name, 'ανέβηκε', label); clean(srv, 'u2'); };
test('⚠ «χωριστά» με άρνηση από την N-οστή εγγραφή και ΟΛΕΣ τις επόμενες, και επανεκκίνηση: για κάθε N τίποτα του Α δεν χάνεται', async () => {
  let full = 0, n = 0; for (; n < 60; n++) { const { srv, d } = await FULLA(); let c = 0, hit = false; deny(d, () => { const no = c++ >= n; hit = hit || no; return no; }); let ok = true; try { await d.cloud.ownerChoice('separate'); } catch (e) { ok = false; assert.equal(e.message, 'full'); full++; assert.equal(d.store.get('spots', 'a').name, 'ΙΔΙΩΤΙΚΟ', 'τίποτα δεν αγγίχτηκε, N=' + n); assert.equal(d.ls.get('alkyon-places')[0].id, 'pA'); assert.equal(d.cloud.mine(), false); } await wholeA(srv, d.mem, 'N=' + n); if (!hit) break; }
  assert.ok(full >= 3, 'κουτί, αλλαγή σε εξέλιξη, σημάδι'); assert.ok(n > 3 && n < 60);
});
test('⚠ η εφαρμογή κλείνει μετά από ΚΑΘΕ εγγραφή ή σβήσιμο της αλλαγής λογαριασμού: ούτε απώλεια του Α ούτε διαρροή στον Β', async () => {
  for (const ch of ['separate', 'merge']) { const { srv, d } = await FULLA(), shots = [], L = d.ctx.localStorage, s0 = L.setItem, r0 = L.removeItem; const snap = () => shots.push(new Map(d.mem)); L.setItem = (k, v) => { s0(k, v); snap(); }; L.removeItem = k => { r0(k); snap(); }; d.ctx.navigator.onLine = false; await d.cloud.ownerChoice(ch); assert.ok(shots.length > 10);
    for (let i = 0; i < shots.length; i++) { const own = JSON.parse(shots[i].get('alkyon-owner')).uid, sv = new FakeServer(); srv.rows.forEach((v, k) => sv.rows.set(k, v));
      if (ch === 'separate') { await wholeA(sv, shots[i], 'βήμα ' + i); const sv2 = new FakeServer(), y = restart(sv2, { mem: shots[i] }, 'u2'); await y.sync(); assert.equal(!!y.state().ask, own === 'u1' && y.store.raw('spots').length > 0); clean(sv2, 'u2'); }
      else { const sv2 = new FakeServer(), y = restart(sv2, { mem: shots[i] }, 'u2'); await y.sync(); if (own === 'u1') { assert.equal(y.state().ask, true); clean(sv2, 'u2'); } else for (const [k, id] of [['spots', 'a'], ['bites', 'up'], ['gear', 'a']]) assert.ok(sv2.get('u2', k, id), 'μαζί, βήμα ' + i + ' ' + k); } } }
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

/* DOT-M14-REVIEW-01 §5 */
test('⚠ συμμετοχή: αποστολή του Α στον δρόμο → «Όχι» (διαγράφηκαν) → μπαίνει ο Β → η αποστολή φτάνει: η ανάκληση μένει γραμμένη, καμία διαγραφή με τον Β, και ο Α όταν γυρίσει (και μετά από επανεκκίνηση) τα ξανασβήνει', async () => {
  const srv = new FakeServer(), d = device(srv); d.store.save('bites', CATCH); await d.sync(); d.ls.set('alkyon-contrib', true); const log = withContrib(srv, d), C = d.ctx.AK.contrib; let go; log.gate = new Promise(r => { go = r; }); const p = C.sync(); await settle(); C.set(false); await settle(); assert.equal(log.dels.length, 1); assert.ok(d.ls.get('alkyon-contrib-del~u1'), 'όσο υπάρχει αποστολή στον δρόμο δεν φεύγει');
  login(d, 'u2'); go(); await p; await settle(); await C.sync(); assert.equal(log.posts.length, 1); assert.equal(log.dels.length, 1); assert.ok(d.ls.get('alkyon-contrib-del~u1')); assert.equal(C.on(), false);
  const x = restart(srv, d, 'u1'), lg = withContrib(srv, x); assert.equal(x.ctx.AK.contrib.on(), false); await x.ctx.AK.contrib.sync(); await settle(); assert.deepEqual(lg.posts, []); assert.equal(lg.dels.length, 1); assert.equal(lg.dels[0][0], 'Bearer t_u1'); assert.match(lg.dels[0][1], /user_id=eq\.u1/); assert.equal(x.ls.get('alkyon-contrib-del~u1', null), null);
});
test('⚠ συμμετοχή: «Όχι» που το κινητό αρνείται να γράψει (ένα κλειδί ή όλα) → κλειστό αμέσως και μετά από επανεκκίνηση, και η διαγραφή που δεν έφυγε ξαναδοκιμάζεται', async () => {
  for (const no of [k => k === 'alkyon-contrib', k => /contrib-del~/.test(k), () => true]) { const srv = new FakeServer(), d = device(srv); d.store.save('bites', CATCH); await d.sync(); d.ls.set('alkyon-contrib', true); const log = withContrib(srv, d), C = d.ctx.AK.contrib; await C.sync(); assert.equal(log.posts.length, 1); d.store.save('bites', { ...CATCH, id: 'b2' });
    log.fail = true; deny(d, no); C.set(false); await settle(); assert.equal(C.on(), false); await C.sync(); assert.equal(log.posts.length, 1);
    const x = restart(srv, d, 'u1'), lg = withContrib(srv, x); assert.equal(x.ctx.AK.contrib.on(), false); await x.ctx.AK.contrib.sync(); await settle(); assert.deepEqual(lg.posts, []); assert.equal(lg.dels.length, 1, String(no)); }
});
/* §4: αντίγραφο */
test('⚠ αντίγραφο: μπαίνει ο Β ενώ εκκρεμεί η απάντηση του Α, η λίστα ή η διαγραφή παλιών → ο Β δεν σημειώνεται, καμία λίστα / διαγραφή με τον Β ή στον φάκελό του', async () => {
  for (const at of [1, 2, 3]) { const srv = new FakeServer(), d = device(srv); await d.sync(); const f = d.ctx.fetch, calls = []; d.ctx.fetch = async (u, o = {}) => { if (!/storage\/v1\/object/.test(u)) return f(u, o); calls.push([o.headers.Authorization, o.method, u, String(o.body && o.body.a ? '' : o.body || '')]); if (calls.length === at) login(d, 'u2'); return { ok: true, status: 200, json: async () => Array.from({ length: 12 }, (_, i) => ({ name: '2026-12-' + (10 + i) + '.json' })), text: async () => '' }; };
    Object.assign(d.ctx.AK, { pad: n => String(n).padStart(2, '0'), h: () => ({}), backup: { build: async () => ({}), apply: () => { throw new Error('όχι'); } } }); d.ctx.Blob = class { constructor(a) { this.a = a; } }; d.load('v4/backup.js'); login(d, 'u1'); await d.ctx.AK.cloudBackup.run(true).catch(() => {}); await settle();
    assert.equal(calls.length, at, 'μετά την αλλαγή τίποτα άλλο'); assert.ok(calls.every(c => c[0] === 'Bearer t_u1' && !/u2\//.test(c[2] + c[3]))); assert.equal(d.ctx.AK.cloudBackup.status().at, undefined, 'ο Β δεν φαίνεται να έχει αντίγραφο'); if (at === 1) assert.equal(d.ls.get('alkyon-v4-cbk', null), null); }
});
/* §5: συνδρομή ειδοποιήσεων */
test('⚠ ειδοποιήσεις: μπαίνει ο Β ενώ περιμένει η συνδρομή, το id ή η πρώτη απάντηση του Α → καμία εγγραφή με ρυθμίσεις ή τοποθεσίες του Α στον Β', async () => {
  const s = SRC('v4/alerts-view.js'), src = s.slice(s.indexOf('function pushWrite(u){'), s.indexOf('/* 1.9.64'));
  for (const at of ['', 'sub', 'id', 'post']) { let uid = 'A'; const sent = [], go = p => { if (p === at) uid = 'B'; }, n = { A: { threshold: 1 }, B: { threshold: 2 } };
    const cl = { session: () => ({ uid }), mine: () => true, rest: async (p, o) => { assert.equal(typeof o.as, 'string'); if (o.as !== uid) throw new Error('account changed'); sent.push([uid, JSON.parse(o.body)]); go('post'); if (at === 'post') throw new Error('HTTP 400 column'); return {}; } };
    const pw = new Function('B', 'nt', 'getSub', 'subId', 'cfgPlaces', 'gdSend', 'nightOn', 'mornV', 'frontOn', 'unitsCfg', 'wspKeys', 'spCfg', 'ls', 'wwCfg', `var pushOutG=0; ${src} return pushWrite;`)({ cloud: cl, LANG: 'el', prof: () => 'boat' }, () => n[uid], async () => { go('sub'); return { toJSON: () => ({}) }; }, async () => { go('id'); return 'x'; }, () => [{ id: 'p' + uid }], () => 1, () => 0, () => 0, () => 0, () => null, () => [], () => null, { get: () => null }, () => null);
    const r = await pw('A').catch(() => 'σφάλμα'); assert.ok(sent.every(x => x[0] === 'A' && x[1].threshold === 1 && x[1].places[0].id === 'pA'), at); assert.equal(sent.length, at === 'sub' || at === 'id' ? 0 : 1); if (!at) assert.equal(r, true); assert.equal(await pw('A').catch(() => 'σφάλμα'), at ? false : true); }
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
test('⚠ διαγραφή λογαριασμού: μπαίνει ο Β πάνω στην ΤΕΛΙΚΗ απάντηση → λίστες Κοινότητας, εικόνα, εκκρεμείς διαγραφές, δεδομένα και σελίδα του Β μένουν· του Α φεύγουν', async () => {
  const last = (() => { const x = delApp(0); x.go(); return settle().then(settle).then(() => x.calls.length); }); const n = await last(); let reload = 0;
  const mine = { 'alkyon-comm-block': ['ξ'], 'alkyon-comm-follow': [{ u: 'φ' }], 'alkyon-comm-saved': ['σ'], 'alkyon-comm-own': { u: 'u2' }, 'alkyon-comm-avatar~u2': 'u2/avatar-1.jpg', 'alkyon-owner': { uid: 'u2', email: 'u2@test.invalid' }, 'alkyon-v4-setsync': { h: 'x', u: 5 }, 'alkyon-spots': [{ id: 'b', name: 'του Β', _u: 5, _su: 5 }], 'alkyon-sync-cur': { uid: 'u2' }, 'alkyon-pup': { b: 1 }, 'alkyon-last': 7 };
  const x = delApp(n); x.d.ctx.location = { reload() { reload++; } }; const L = x.d.ctx.localStorage, f = x.d.ctx.fetch; let k = 0; Object.defineProperty(x.d.ctx, 'localStorage', { value: new Proxy(L, { ownKeys: () => [...x.d.mem.keys()], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) }), configurable: true });
  x.d.ctx.fetch = async (u, o) => { const r = await f(u, o); if (++k === n) { for (const q in mine) x.d.ls.set(q, mine[q]); x.d.ls.set('alkyon-comm-avatar~u1', 'u1/a.jpg'); x.d.ls.set('alkyon-av-del', [{ u: 'u1', p: 'u1/x' }, { u: 'u2', p: 'u2/y' }]); x.d.ls.set('alkyon-acct-box~u1', { v: 1 }); x.d.ls.set('alkyon-comm-box~u1', {}); } return r; };
  x.go(); await settle(); await settle(); x.d.timers.forEach(t => t.fn()); await settle(); assert.ok(x.calls.some(c => /delete_my_account/.test(c[2]) && /false/.test(c[3]))); for (const q in mine) if (!/sync-cur|setsync|alkyon-last/.test(q)) assert.deepEqual(J(x.d.ls.get(q)), mine[q], q); assert.equal(x.d.cloud.session().uid, 'u2'); assert.equal(reload, 0);
  assert.deepEqual(J(x.d.ls.get('alkyon-av-del')), [{ u: 'u2', p: 'u2/y' }]); for (const q of ['alkyon-comm-avatar~u1', 'alkyon-acct-box~u1', 'alkyon-comm-box~u1']) assert.equal(x.d.ls.get(q, null), null, q);
});

/* ---------- DOT-M14-REVIEW-02 §1: μικτά δεδομένα και εγγραφές του ιδιοκτήτη ---------- */
const NOWT = f => { if (/προηγούμενο λογαριασμό/.test(f)) f(); };   /* μόνο το μήνυμα, αμέσως */
const PW = SRC('v4/alerts-view.js'), pushW = (d, sent) => { const s = PW.slice(PW.indexOf('function pushWrite(u){'), PW.indexOf('/* 1.9.64')), cl = { ...d.cloud, session: d.cloud.session, mine: d.cloud.mine, owner: d.cloud.owner, rest: async (p, o) => { sent.push(JSON.parse(o.body)); return {}; } };
  return new Function('B', 'nt', 'getSub', 'subId', 'cfgPlaces', 'gdSend', 'nightOn', 'mornV', 'frontOn', 'unitsCfg', 'wspKeys', 'spCfg', 'ls', 'wwCfg', `var pushOutG=0; ${s} return pushWrite;`)({ cloud: cl, LANG: 'el', prof: () => 'boat' }, () => ({}), async () => ({ toJSON: () => ({}) }), async () => 'x', () => d.ls.get('alkyon-places', []), () => 1, () => 0, () => 0, () => 0, () => null, () => [], () => null, { get: () => null }, () => null); };
const withBk = d => { const f = d.ctx.fetch, up = []; d.ctx.fetch = async (u, o = {}) => { if (/storage\/v1\/object\/(list\/)?backups/.test(u)) { up.push(u); return { ok: true, status: 200, json: async () => [], text: async () => '' }; } return f(u, o); };
  Object.assign(d.ctx.AK, { pad: n => String(n).padStart(2, '0'), h: () => ({}), backup: { build: async () => ({ spots: d.store.raw('spots') }) } }); d.ctx.Blob = class { constructor(a) { this.a = a; } }; d.load('v4/backup.js'); return up; };
for (const how of ['το κουτί του Β δεν χωρά', 'το σημάδι του Β δεν σβήνεται']) test(`⚠ Α→Β χωρίς σήμα, νέα εγγραφή και τοποθεσία του Β → ΑΠΕΥΘΕΙΑΣ ο Α, και ${how} (και μετά από επανεκκίνηση): mine() = όχι, μηδέν συγχρονισμός / αντίγραφο / συμμετοχή / τοποθεσίες του Α· μόλις καθαρίσει, όλα στη θέση τους`, async () => {
  const srv = new FakeServer(), d = device(srv); d.ls.set('alkyon-places', [{ id: 'pA' }]); d.store.save('bites', { ...CATCH, id: 'a' }); d.ls.set('alkyon-contrib', true); await d.sync(); d.ls.set('alkyon-contrib-own', 'u1'); await swap(d, 'u2', { offline: true }); d.ctx.navigator.onLine = false; assert.ok(d.store.save('bites', { ...CATCH, id: 'b' })); d.ls.set('alkyon-places', [{ id: 'pA' }, { id: 'pB' }]); assert.equal(d.ls.get('alkyon-places').length, 2);
  const block = x => { const a = deny(x, k => how[3] === 'κ' && k.startsWith('alkyon-acct-box~u2')), r = x.ctx.localStorage.removeItem; if (how[3] !== 'κ') x.ctx.localStorage.removeItem = k => { if (k !== 'alkyon-owner-foreign') r(k); }; return () => { a(); x.ctx.localStorage.removeItem = r; }; };
  const before = JSON.stringify(srv.list('u1')); let x = d, un = block(d);
  for (const boot of [false, true]) { if (boot) { x = restart(srv, d); un = block(x); } login(x, 'u1'); x.ctx.navigator.onLine = true; const log = withContrib(srv, x), up = withBk(x), sent = []; assert.equal(x.cloud.owner().uid, 'u1'); assert.equal(x.cloud.mine(), false); assert.equal(x.cloud.mine('u1'), false);
    await x.sync(); await x.ctx.AK.contrib.sync(); await settle(); await x.ctx.AK.cloudBackup.run(true).catch(() => null); const pw = await pushW(x, sent)('u1');
    assert.equal(x.cloud.mine(), false); assert.equal(JSON.stringify(srv.list('u1')), before); assert.deepEqual([log.posts, log.dels, up, sent, pw], [[], [], [], [], false]); assert.equal(x.state().err, true); }
  un(); await x.sync(); assert.equal(x.cloud.mine(), true); assert.deepEqual(J(x.store.raw('bites').map(b => b.id)), ['a']); assert.deepEqual(J(x.ls.get('alkyon-places')), [{ id: 'pA' }]); assert.ok(!/pB|"b"/.test(JSON.stringify(srv.list('u1')))); const sent = []; assert.equal(await pushW(x, sent)('u1'), true); assert.deepEqual(sent[0].places.map(p => p.id), ['pA']);
  await swap(x, 'u2'); await x.cloud.ownerChoice('separate'); assert.ok(srv.get('u2', 'bites', 'b')); assert.match(JSON.stringify(srv.get('u2', 'settings', 'main').data), /pB/); assert.ok(!/pA/.test(JSON.stringify(srv.list('u2'))));
});
test('⚠ ο Β πριν από κάθε επιλογή: αλλαγή, διαγραφή, πολλαπλή εγγραφή, επαναφορά και μετακίνηση πάνω σε εγγραφή του Α → άρνηση, ο Α ίδιος byte προς byte· τα δικά του ο Β τα αλλάζει και τα σβήνει ελεύθερα', async () => {
  for (const online of [true, false]) { const srv = new FakeServer(), d = device(srv); d.load('v4/tackle-core.js'); const SK = d.ctx.AK.tkStock, KEYS = ['spots', 'tackle', 'stock', 'bites', 'tomb'].map(k => 'alkyon-' + k), tk = d.store.save('tackle', { type: 'hook', name: 'ΙΔΙΩΤΙΚΟ', qty: 10 }); SK.moveMany(d.store.get('tackle', tk), [['-', 'pl:a', 4]]); d.store.save('spots', { id: 'a', name: 'ΙΔΙΩΤΙΚΟ' }); d.store.save('spots', { id: 'del', name: 'x' }); await d.sync(); d.store.remove('spots', 'del');
    await swap(d, 'u2', { offline: true }); d.ctx.navigator.onLine = online; const snap = () => KEYS.map(k => d.ctx.localStorage.getItem(k)), was = snap(), toasts = []; d.ctx.AK.toast = m => toasts.push(m); d.ctx.setTimeout = NOWT;
    assert.equal(d.store.save('spots', { id: 'a', name: 'του Β' }), null); assert.equal(d.store.remove('spots', 'a'), false); assert.equal(d.store.saveMany('spots', [{ id: 'n' }, { id: 'a', name: 'του Β' }]), null); assert.equal(d.store.restoreRec('spots', { id: 'a', name: 'του Β', _u: Date.now() + 9e9 }), 'fail'); assert.equal(d.store.save('spots', { id: 'del', name: 'ξανά' }), null);
    assert.equal(SK.moveMany(d.store.get('tackle', tk), [['-', 'pl:b', 3]]), null); assert.equal(d.store.save('stock', { t: 'adj', tk, n: 1 }), null); assert.deepEqual(snap(), was); assert.ok(toasts.some(m => /προηγούμενο λογαριασμό/.test(m)), 'το λέει');
    assert.ok(d.store.save('spots', { id: 'b', name: 'v1' })); assert.ok(d.store.save('spots', { id: 'b', name: 'v2' })); assert.ok(d.store.save('spots', { id: 'b2' })); assert.ok(d.store.remove('spots', 'b2')); assert.ok(d.store.save('spots', { id: 'b2', name: 'Αναίρεση' })); const t2 = d.store.save('tackle', { type: 'hook', name: 'του Β', qty: 5 }); assert.equal(SK.moveMany(d.store.get('tackle', t2), [['-', 'pl:c', 2]]).length, 1);
    d.ctx.navigator.onLine = true; login(d, 'u1'); await d.sync(); assert.equal(srv.get('u1', 'spots', 'a').data.name, 'ΙΔΙΩΤΙΚΟ'); assert.equal(srv.get('u1', 'spots', 'del').deleted, true); assert.equal(SK.state(d.store.get('tackle', tk)).total, 10); assert.ok(!/του Β|"v2"/.test(JSON.stringify(srv.list('u1')))); assert.ok(d.store.save('spots', { id: 'a', name: 'ο Α αλλάζει' }));
    await swap(d, 'u2'); await d.cloud.ownerChoice('separate'); assert.equal(srv.get('u2', 'spots', 'b').data.name, 'v2'); assert.ok(srv.get('u2', 'spots', 'b2')); clean(srv, 'u2'); }
});
test('⚠ μετά από ρητή επιλογή («πρόσθεσέ τα και σε αυτόν») ο Β αλλάζει ελεύθερα ό,τι πήρε', async () => {
  const srv = new FakeServer(), d = device(srv); d.store.save('spots', { id: 'a', name: '1' }); await d.sync(); await swap(d, 'u2', { offline: true }); assert.equal(d.store.save('spots', { id: 'a', name: '2' }), null); await d.cloud.ownerChoice('merge'); assert.ok(d.store.save('spots', { id: 'a', name: '2' })); await d.sync(); assert.equal(srv.get('u2', 'spots', 'a').data.name, '2'); assert.equal(srv.get('u1', 'spots', 'a').data.name, '1');
});
test('⚠ ρυθμίσεις του Β σε κινητό του Α: προσθήκη και δική του τιμή κρατιούνται· αλλαγή ή σβήσιμο τοποθεσίας του Α δεν γράφεται, γυρίζει false και το λέει· το ίδιο όταν δεν γράφεται το σημάδι', async () => {
  const srv = new FakeServer(), d = device(srv), toasts = []; d.ls.set('alkyon-places', [{ id: 'pA', name: 'Α', watch: true }]); d.ls.set('alkyon-units', { w: 'kn' }); d.store.save('spots', { id: 'a' }); await d.sync(); await swap(d, 'u2', { offline: true }); d.ctx.navigator.onLine = false; d.ctx.AK.toast = m => toasts.push(m); d.ctx.setTimeout = NOWT; const P = d.ls.get('alkyon-places');
  for (const v of [[{ ...P[0], watch: false }], [], null, [{ id: 'pB' }]]) { assert.equal(d.ls.set('alkyon-places', v), false); assert.deepEqual(J(d.ls.get('alkyon-places')), J(P)); } assert.match(toasts[0], /προηγούμενο λογαριασμό/);
  assert.notEqual(d.ls.set('alkyon-places', [{ id: 'pB' }, P[0]]), false); assert.notEqual(d.ls.set('alkyon-places', [{ id: 'pB', name: 'β2' }, P[0]]), false); assert.notEqual(d.ls.set('alkyon-units', { w: 'bft' }), false); assert.notEqual(d.ls.set('alkyon-limits', { wind: 9 }), false); assert.notEqual(d.ls.set('alkyon-άλλο', 1), false);
  login(d, 'u1'); d.ctx.navigator.onLine = true; await d.sync(); assert.deepEqual(J(d.ls.get('alkyon-places')), J(P)); assert.deepEqual(J(d.ls.get('alkyon-units')), { w: 'kn' }); assert.equal(d.ls.get('alkyon-limits', null), null); assert.notEqual(d.ls.set('alkyon-places', []), false, 'ο Α αλλάζει τα δικά του');
  await swap(d, 'u2'); await d.cloud.ownerChoice('separate'); const b = srv.get('u2', 'settings', 'main').data; assert.deepEqual(J(b['alkyon-places']), [{ id: 'pB', name: 'β2' }]); assert.deepEqual(J(b['alkyon-units']), { w: 'bft' }); assert.equal(b['alkyon-limits'].wind, 9);
  const e = device(new FakeServer()); e.store.save('spots', { id: 'a' }); await e.sync(); e.ctx.localStorage.removeItem('alkyon-sess'); deny(e, k => k === 'alkyon-owner-foreign'); const s0 = e.ctx.localStorage.getItem('alkyon-units'); login(e, 'u2'); assert.equal(e.ls.set('alkyon-units', { w: 'bft' }), false); assert.equal(e.ctx.localStorage.getItem('alkyon-units'), s0);
});
