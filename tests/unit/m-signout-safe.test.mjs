/* m-signout-safe (25/12/2026): «Αποσύνδεση και διαγραφή από αυτό το κινητό» δεν σβήνει ποτέ κάτι που δεν έχει ανέβει,
   και η επόμενη σύνδεση δεν γράφει κενά σχέδια / στόχους πάνω στον λογαριασμό. Πραγματικό v4/store.js με ψεύτικο server. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { FakeServer, device } from './harness.mjs';

const J = x => JSON.parse(JSON.stringify(x));
const out = d => d.cloud.signOut({ wipe: true });
const names = d => J(d.store.raw('spots').map(x => x.name).sort());
const sp = (d, n) => d.store.save('spots', { name: n, lat: 34.7, lon: 33 });
const login = (d, uid = 'u1') => d.ls.set('alkyon-sess', { access_token: 't', refresh_token: 'r', exp: Date.now() + 3600e3, uid, email: uid + '@x' });
const one = async () => { const srv = new FakeServer(), d = device(srv); sp(d, 'Α'); await d.sync(); return { srv, d }; };
/* πριν από κάθε αίτημα που ταιριάζει τρέχει το fn (μπορεί να πετάξει ή να δώσει δική του απάντηση) */
const hook = (d, re, fn) => { const f = d.ctx.fetch; d.ctx.fetch = async (u, o = {}) => { if (re.test(u)) { const r = await fn(u, o); if (r) return r; } return f(u, o); }; };
const settle = async () => { for (let i = 0; i < 60; i++) await new Promise(r => setImmediate(r)); };
const kept = (d, r, want) => { assert.equal(r.wiped, false); assert.deepEqual(names(d), want); assert.equal(d.cloud.session(), null, 'η αποσύνδεση ολοκληρώνεται πάντα'); };

test('όλα ανέβηκαν → σβήνονται από το κινητό, μένουν στον λογαριασμό', async () => {
  const { srv, d } = await one(); sp(d, 'Β'); const r = await out(d);
  assert.deepEqual(J(r), { wiped: true, synced: true, photos: 0 }); assert.deepEqual(names(d), []); assert.equal(d.cloud.session(), null);
  assert.equal(srv.list('u1').filter(x => x.kind === 'spots').length, 2);
});
test('χωρίς σύνδεση → τίποτα δεν σβήνεται, ακόμη κι όταν όλα είχαν ανέβει', async () => {
  let { d } = await one(); sp(d, 'Β'); d.ctx.navigator.onLine = false; let r = await out(d); kept(d, r, ['Α', 'Β']); assert.equal(r.synced, false);
  ({ d } = await one()); d.ctx.navigator.onLine = false; kept(d, await out(d), ['Α']);
});
test('σφάλμα server ή δικτύου στην αποστολή → τίποτα δεν σβήνεται', async () => {
  const { d } = await one(); sp(d, 'Β'); hook(d, /rest\/v1\/records/, (u, o) => { if (o.method === 'POST') throw new Error('Failed to fetch'); });
  kept(d, await out(d), ['Α', 'Β']);
});
test('έτρεχε ήδη συγχρονισμός όταν γράφτηκε η νέα καταχώριση → ανεβαίνει με δικό της συγχρονισμό πριν σβηστεί', async () => {
  const { srv, d } = await one(); let go; const gate = new Promise(r => { go = r; }); let first = true;
  sp(d, 'Β'); hook(d, /rest\/v1\/records/, async (u, o) => { if (o.method === 'POST' && first) { first = false; await gate; } });
  const bg = d.sync(); await settle(); sp(d, 'Γ'); const p = out(d); await settle(); go(); await bg; const r = await p;
  assert.equal(r.wiped, true); assert.deepEqual(J(srv.list('u1').filter(x => x.kind === 'spots').map(x => x.data.name).sort()), ['Α', 'Β', 'Γ']);
});
test('καταχώριση ή διαγραφή ανάμεσα στον συγχρονισμό και στο σβήσιμο → τίποτα δεν σβήνεται', async () => {
  let { d } = await one(); hook(d, /auth\/v1\/logout/, () => { sp(d, 'Δ'); }); kept(d, await out(d), ['Α', 'Δ']);
  ({ d } = await one()); sp(d, 'Β'); await d.sync(); const id = d.store.raw('spots').find(x => x.name === 'Β').id;
  hook(d, /auth\/v1\/logout/, () => { d.store.remove('spots', id); }); kept(d, await out(d), ['Α']); assert.equal(d.tombs().length, 1, 'η διαγραφή περιμένει να ανέβει');
});
test('συνεχείς αλλαγές όσο συγχρονίζει → σταματά μετά από δεύτερο συγχρονισμό και δεν σβήνει', async () => {
  const { d } = await one(); let n = 0; hook(d, /rest\/v1\/records/, (u, o) => { if (o.method === 'POST') sp(d, 'Χ' + n++); }); sp(d, 'Β');
  assert.equal((await out(d)).wiped, false); assert.ok(n >= 1 && n <= 3); assert.ok(names(d).includes('Χ0'));
});
test('αργός συγχρονισμός (πάνω από 12″) → αποσύνδεση χωρίς σβήσιμο', async () => {
  const { d } = await one(); sp(d, 'Β'); hook(d, /rest\/v1\/records/, () => new Promise(() => {})); d.timers.length = 0;
  const p = out(d); await settle(); d.timers.filter(t => t.ms === 12000).forEach(t => t.fn()); kept(d, await p, ['Α', 'Β']);
});
test('φωτογραφία που δεν ανέβηκε → τίποτα δεν σβήνεται· αν ανέβηκε ή δεν υπάρχει εδώ, σβήνεται', async () => {
  for (const [have, up, wiped] of [[true, false, false], [true, true, true], [false, false, true]]) {
    const srv = new FakeServer(), d = device(srv); d.ctx.window.alkyonPhotoDB = async () => ({ transaction: () => { const t = { objectStore: () => ({ get: () => ({ result: have ? { size: 9 } : undefined }), put: () => ({}), delete: () => ({}) }) }; setImmediate(() => t.oncomplete()); return t; } });
    if (up) hook(d, /storage\/v1/, () => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => ({}), text: async () => '{}' }));
    d.store.save('bites', { species: 'x', date: '2026-12-25', photo: true }); const r = await out(d);
    assert.equal(r.wiped, wiped, `υπάρχει ${have}, ανέβηκε ${up}`); assert.equal(r.photos, wiped ? 0 : 1); assert.equal(d.store.raw('bites').length, wiped ? 0 : 1);
  }
});
test('χωρίς «σβήσιμο»: όλα μένουν, και με σύνδεση και χωρίς', async () => {
  for (const on of [true, false]) { const { d } = await one(); sp(d, 'Β'); d.ctx.navigator.onLine = on; const r = await d.cloud.signOut({}); kept(d, r, ['Α', 'Β']); assert.equal(r.synced, on); }
});
test('σχέδια και στόχοι: μετά το σβήσιμο και νέα σύνδεση στο ίδιο κινητό επιστρέφουν από τον λογαριασμό', async () => {
  const { srv, d } = await one(); d.ls.set('alkyon-boat', { name: 'Σ' }); d.ls.set('alkyon-v4-plans', [{ id: 'p1' }]); d.ls.set('alkyon-v4-goals', [{ id: 'g1' }]); await d.sync();
  assert.equal((await out(d)).wiped, true); assert.equal(d.ls.get('alkyon-v4-plans', null), null);
  login(d); await d.sync(); assert.deepEqual(J(d.ls.get('alkyon-v4-plans')), [{ id: 'p1' }]); assert.deepEqual(J(d.ls.get('alkyon-v4-goals')), [{ id: 'g1' }]);
  assert.deepEqual(J(srv.get('u1', 'settings', 'main').data['alkyon-v4-plans']), [{ id: 'p1' }]);
});
test('άλλος λογαριασμός, «χωριστά»: τα σχέδια του νέου λογαριασμού δεν σβήνονται και δεν παίρνει τις ρυθμίσεις του παλιού', async () => {
  const { srv, d } = await one(); srv.upsert('u2', { kind: 'settings', id: 'main', data: { 'alkyon-v4-plans': [{ id: 'δικό του' }], 'alkyon-boat': { name: 'Β' }, _u: Date.now() - 1000 } });
  d.ls.set('alkyon-boat', { name: 'Α' }); d.ls.set('alkyon-v4-plans', [{ id: 'p1' }]); await d.sync(); await d.cloud.signOut({});
  login(d, 'u2'); await d.sync(); await d.cloud.ownerChoice('separate');
  const x = srv.get('u2', 'settings', 'main').data; assert.deepEqual(J(x['alkyon-v4-plans']), [{ id: 'δικό του' }]); assert.equal(x['alkyon-boat'].name, 'Β'); assert.equal(d.ls.get('alkyon-boat').name, 'Β');
});
test('ρυθμίσεις που δεν έφτασαν (σφάλμα στην αποστολή) ξαναστέλνονται και εμποδίζουν το σβήσιμο', async () => {
  const { srv, d } = await one(); let bad = true; hook(d, /rest\/v1\/records/, (u, o) => { if (bad && o.method === 'POST' && /"settings"/.test(o.body)) throw new Error('Failed to fetch'); });
  d.ls.set('alkyon-v4-plans', [{ id: 'p1' }]); await d.sync(); assert.equal(srv.get('u1', 'settings', 'main'), undefined);
  bad = false; await d.sync(); assert.deepEqual(J(srv.get('u1', 'settings', 'main').data['alkyon-v4-plans']), [{ id: 'p1' }]);
  const posts = srv.posts; await d.sync(); assert.equal(srv.posts, posts, 'μετά την επιτυχία δεν ξαναστέλνονται');
  bad = true; d.ls.set('alkyon-v4-plans', [{ id: 'p2' }]); const r = await out(d); assert.equal(r.wiped, false); assert.deepEqual(J(d.ls.get('alkyon-v4-plans')), [{ id: 'p2' }]);
});
test('άλλος λογαριασμός ΧΩΡΙΣ δικές του ρυθμίσεις: δεν παίρνει τις ρυθμίσεις του παλιού, ούτε με «χωριστά» ούτε μετά από σβήσιμο', async () => {
  for (const mode of ['separate', 'wipe']) {
    const { srv, d } = await one(); d.ls.set('alkyon-boat', { name: 'Α' }); d.ls.set('alkyon-v4-plans', [{ id: 'p1' }]); await d.sync();
    if (mode === 'wipe') { assert.equal((await out(d)).wiped, true); login(d, 'u2'); await d.sync(); } else { await d.cloud.signOut({}); login(d, 'u2'); await d.sync(); await d.cloud.ownerChoice('separate'); }
    assert.equal(srv.list('u2').length, 0, mode); assert.deepEqual(J(srv.get('u1', 'settings', 'main').data['alkyon-v4-plans']), [{ id: 'p1' }]);
    d.ls.set('alkyon-boat', { name: 'Νέο' }); await d.sync(); assert.equal(srv.get('u2', 'settings', 'main').data['alkyon-boat'].name, 'Νέο', 'δική του αλλαγή ανεβαίνει κανονικά');
  }
});
test('αλλαγή ρύθμισης όσο ήταν αποσυνδεδεμένος μετά από σβήσιμο → δεν σβήνει τα σχέδια του λογαριασμού', async () => {
  const { srv, d } = await one(); d.ls.set('alkyon-boat', { name: 'Α' }); d.ls.set('alkyon-v4-plans', [{ id: 'p1' }]); await d.sync(); await out(d);
  d.ls.set('alkyon-boat', { name: 'αλλαγή' }); login(d); await d.sync(); await d.sync();
  assert.deepEqual(J(srv.get('u1', 'settings', 'main').data['alkyon-v4-plans']), [{ id: 'p1' }]); assert.deepEqual(J(d.ls.get('alkyon-v4-plans')), [{ id: 'p1' }]);
});
/* ---- δύο κινητά στον ίδιο λογαριασμό (ευρήματα ελέγχου κώδικα 25/12) ---- */
const plans = (srv, u = 'u1') => J(srv.get(u, 'settings', 'main').data['alkyon-v4-plans'] || null);
const lostAck = d => { let on = true; const f = d.ctx.fetch; d.ctx.fetch = async (u, o = {}) => { const r = await f(u, o); if (on && o.method === 'POST' && /"settings"/.test(o.body || '')) throw new Error('Failed to fetch'); return r; }; return () => { on = false; }; };
test('χάθηκε μόνο η απάντηση των ρυθμίσεων και άλλο κινητό πρόσθεσε σχέδιο → το σχέδιο μένει', async () => {
  const { srv, d } = await one(), b = device(srv); const ok = lostAck(d); d.ls.set('alkyon-v4-plans', [{ id: 'p1' }]); await d.sync(); ok();
  await b.sync(); assert.deepEqual(J(b.ls.get('alkyon-v4-plans')), [{ id: 'p1' }]); await new Promise(r => setTimeout(r, 3)); b.ls.set('alkyon-v4-plans', [{ id: 'p1' }, { id: 'p2' }]); await b.sync();
  await d.sync(); await d.sync(); assert.deepEqual(plans(srv), [{ id: 'p1' }, { id: 'p2' }]); assert.deepEqual(J(d.ls.get('alkyon-v4-plans')), [{ id: 'p1' }, { id: 'p2' }]);
});
test('χάθηκε μόνο η απάντηση, χωρίς άλλο κινητό → η αποσύνδεση το καταλαβαίνει και σβήνει', async () => {
  const { d } = await one(); const ok = lostAck(d); d.ls.set('alkyon-v4-plans', [{ id: 'p1' }]); await d.sync(); ok(); assert.equal((await out(d)).wiped, true);
});
test('ο server απέρριψε τις ρυθμίσεις (άλλο κινητό πρόλαβε) → δεν σβήνεται τίποτα που δεν ανέβηκε', async () => {
  const { srv, d } = await one(); let first = true; d.ls.set('alkyon-v4-plans', [{ id: 'εδώ' }]);
  hook(d, /rest\/v1\/records/, (u, o) => { if (first && o.method === 'POST' && /"settings"/.test(o.body)) { first = false; srv.upsert('u1', { kind: 'settings', id: 'main', data: { 'alkyon-v4-plans': [{ id: 'άλλο' }], _u: Date.now() + 5000 } }); srv.authUid = 'u1'; } });
  const r = await out(d); assert.equal(first, false); if (r.wiped) assert.deepEqual(plans(srv), [{ id: 'εδώ' }]); else assert.deepEqual(J(d.ls.get('alkyon-v4-plans')), [{ id: 'εδώ' }]);
});
test('πάνω από 1000 γραμμές, ρυθμίσεις στη δεύτερη σελίδα και γραμμή ρολογιού στην πρώτη → τα σχέδια μένουν', async () => {
  const srv = new FakeServer(), d = device(srv); srv.upsert('u1', { kind: 'lure', id: 'w1', data: { _u: 1 } });
  for (let i = 0; i < 1005; i++) srv.upsert('u1', { kind: 'spots', id: 's' + i, data: { name: 's' + i, _u: 10 } });
  d.ls.set('alkyon-v4-plans', [{ id: 'p1' }]); d.ls.set('alkyon-boat', { name: 'Α' }); await d.sync(); assert.equal((await out(d)).wiped, true);
  d.ls.set('alkyon-boat', { name: 'αλλαγή' }); login(d); await d.sync(); await d.sync(); assert.deepEqual(plans(srv), [{ id: 'p1' }]);
});
test('άλλος λογαριασμός σε κινητό χωρίς εγγραφές, με ρυθμίσεις του παλιού που δεν έφτασαν → οι ρυθμίσεις του νέου μένουν', async () => {
  const srv = new FakeServer(), d = device(srv); await d.sync(); srv.upsert('u2', { kind: 'settings', id: 'main', data: { 'alkyon-v4-plans': [{ id: 'δικό του' }], _u: 5 } });
  hook(d, /rest\/v1\/records/, (u, o) => { if (d.cloud.session().uid === 'u1' && o.method === 'POST') throw new Error('Failed to fetch'); });
  d.ls.set('alkyon-v4-plans', [{ id: 'p1' }]); await d.sync(); await d.cloud.signOut({}); login(d, 'u2'); await d.sync(); await d.sync(); assert.deepEqual(plans(srv, 'u2'), [{ id: 'δικό του' }]);
});
test('αλλαγή ρύθμισης όσο τρέχει η αποσύνδεση → δεν σβήνεται τίποτα', async () => {
  const { d } = await one(); d.ls.set('alkyon-boat', { name: 'Α' }); await d.sync(); hook(d, /auth\/v1\/logout/, () => { d.ls.set('alkyon-boat', { name: 'Β' }); }); kept(d, await out(d), ['Α']);
});
test('δεν μπορεί να διαβάσει τις φωτογραφίες (σφάλμα αποθήκης) → τίποτα δεν σβήνεται', async () => {
  const { d } = await one(); d.ctx.window.alkyonPhotoDB = async () => { throw new Error('idb'); }; d.store.save('bites', { species: 'x', date: '2026-12-25', photo: true });
  const r = await out(d); kept(d, r, ['Α']); assert.equal(r.photos, -1);
});
test('μία αλλαγή όσο συγχρονίζει → ανεβαίνει με δεύτερο συγχρονισμό και μετά σβήνονται όλα', async () => {
  const { srv, d } = await one(); let n = 0; hook(d, /rest\/v1\/records/, (u, o) => { if (o.method === 'POST' && !n++) sp(d, 'Γ'); }); sp(d, 'Β');
  assert.equal((await out(d)).wiped, true); assert.equal(srv.list('u1').filter(x => x.kind === 'spots').length, 3);
});
test('ξεκίνησε άλλος συγχρονισμός όσο τρέχει η αποσύνδεση → δεν σβήνει (θα ξανάφερνε εγγραφές μετά)', async () => {
  const { d } = await one(); hook(d, /auth\/v1\/logout/, () => { hook(d, /rest\/v1\//, () => new Promise(() => {})); d.sync(); }); kept(d, await out(d), ['Α']);
});
const photoDb = d => { const m = new Map(); d.ctx.window.alkyonPhotoDB = async () => ({ transaction: () => { const t = { objectStore: () => ({ get: k => ({ result: m.get(k) }), put: (v, k) => { m.set(k, v); return {}; }, delete: k => { m.delete(k); return {}; } }) }; setImmediate(() => t.oncomplete()); return t; } }); return m; };
test('δύο κινητά: η φωτογραφία δεν ανέβηκε και το άλλο κινητό άλλαξε το ψάρι → δεν περνά για ανεβασμένη, δεν σβήνεται τίποτα', async () => {
  const srv = new FakeServer(), a = device(srv), b = device(srv); let up = false, posts = 0; photoDb(b);
  hook(a, /storage\/v1/, (u, o) => { if (o.method === 'POST') posts++; return { ok: up, status: up ? 200 : 500, headers: { get: () => null }, json: async () => ({}), text: async () => '{}' }; });
  const m = photoDb(a), id = a.store.save('bites', { species: 'x', date: '2026-12-25', photo: true }); m.set(id, { size: 9 }); await a.sync();
  await b.sync(); await new Promise(r => setTimeout(r, 3)); b.store.save('bites', Object.assign({}, b.rec('bites', id), { notes: 'άλλο κινητό' })); await b.sync(); await a.sync();
  assert.equal(a.rec('bites', id).notes, 'άλλο κινητό'); assert.ok(!(a.ls.get('alkyon-pup', {}) || {})[id]); let r = await out(a); assert.equal(r.wiped, false); assert.equal(r.photos, 1);
  login(a); up = true; r = await out(a); assert.equal(r.wiped, true); const n = posts; login(a); await a.sync(); assert.equal(posts, n, 'μετά από νέα σύνδεση δεν ξανανεβαίνουν όλες οι φωτογραφίες');
});
test('αργός συγχρονισμός που τελειώνει αφού μπήκε άλλος λογαριασμός → τίποτα του παλιού δεν γράφεται στον νέο', async () => {
  for (const at of ['GET', 'POST']) {
    const { srv, d } = await one(); srv.upsert('u1', { kind: 'spots', id: 'ξένο', data: { name: 'από u1', _u: Date.now() } }); sp(d, 'Β'); let go, held = 0; const gate = new Promise(r => { go = r; });
    hook(d, /rest\/v1\/records/, async (u, o) => { if ((o.method || 'GET') === at && !held++) { const r = await new Promise(res => { const f = srv.handle(o.method || 'GET', u, o.body); gate.then(() => res(f)); }); return { ok: true, status: r.status, headers: { get: () => null }, json: async () => r.json, text: async () => JSON.stringify(r.json) }; } });
    d.timers.length = 0; const p = d.cloud.signOut({}); await settle(); d.timers.filter(t => t.ms === 12000).forEach(t => t.fn()); await p; login(d, 'u2'); go(); await settle(); await settle();
    assert.equal(srv.list('u2').length, 0, at); assert.ok(!names(d).includes('από u1') || at === 'POST', at); assert.notEqual((d.cloud.owner() || {}).uid, 'u2');
  }
});
test('αλλαγή ρύθμισης όσο περιμένει απάντηση → η απάντηση της προηγούμενης δεν την περνά για ανεβασμένη', async () => {
  const { srv, d } = await one(); let n = 0; d.ls.set('alkyon-v4-plans', [{ id: 'p1' }]); hook(d, /rest\/v1\/records/, (u, o) => { if (o.method === 'POST' && /"settings"/.test(o.body) && !n++) d.ls.set('alkyon-v4-plans', [{ id: 'p2' }]); });
  await d.sync(); assert.deepEqual(plans(srv), [{ id: 'p1' }]); const r = await out(d); assert.equal(r.wiped, true); assert.deepEqual(plans(srv), [{ id: 'p2' }]);
});
test('σχέδια που ο λογαριασμός δεν είχε ποτέ (ρυθμίσεις από άλλο κινητό χωρίς σχέδια) → ανεβαίνουν πριν σβηστούν', async () => {
  const srv = new FakeServer(), d = device(srv); srv.upsert('u1', { kind: 'settings', id: 'main', data: { 'alkyon-boat': { name: 'Σ' }, _u: Date.now() - 9000 } });
  d.ls.set('alkyon-v4-plans', [{ b: 1, id: 'p1' }]); await d.sync(); assert.equal(plans(srv), null); assert.equal((await out(d)).wiped, true);
  assert.deepEqual(plans(srv), [{ b: 1, id: 'p1' }]); assert.equal(srv.get('u1', 'settings', 'main').data['alkyon-boat'].name, 'Σ');
});
test('τα σχέδια δεν μπορούν να επιβεβαιωθούν στον λογαριασμό → τίποτα δεν σβήνεται', async () => {
  const { d } = await one(); d.ls.set('alkyon-v4-plans', [{ id: 'p1' }]); await d.sync(); hook(d, /kind=eq\.settings/, () => { throw new Error('Failed to fetch'); }); kept(d, await out(d), ['Α']);
});
test('η βάση αλλάζει τη σειρά των κλειδιών → δεν μετρά ως διαφορά', async () => {
  const { srv, d } = await one(); d.ls.set('alkyon-v4-plans', [{ zeta: 1, a: { y: 2, b: [1, 2] } }]); await d.sync(); srv.get('u1', 'settings', 'main').data['alkyon-v4-plans'] = [{ a: { b: [1, 2], y: 2 }, zeta: 1 }];
  const n = srv.posts; assert.equal((await out(d)).wiped, true); assert.equal(srv.posts, n);
});
test('άλλος λογαριασμός, «μαζί», με ρυθμίσεις του παλιού που δεν έφτασαν → μένουν οι ρυθμίσεις του νέου· αν δεν έχει, παίρνει του κινητού', async () => {
  for (const has of [true, false]) {
    const { srv, d } = await one(); if (has) srv.upsert('u2', { kind: 'settings', id: 'main', data: { 'alkyon-v4-plans': [{ id: 'δικό του' }], _u: 5 } });
    let bad = true; hook(d, /rest\/v1\/records/, (u, o) => { if (bad && o.method === 'POST') throw new Error('Failed to fetch'); }); d.ls.set('alkyon-v4-plans', [{ id: 'p1' }]); await d.sync(); await d.cloud.signOut({}); bad = false;
    login(d, 'u2'); await d.sync(); await d.cloud.ownerChoice('merge'); await d.sync(); assert.deepEqual(plans(srv, 'u2'), [{ id: has ? 'δικό του' : 'p1' }]);
  }
});
test('αργή απάντηση 401 / 403 του παλιού λογαριασμού αφού μπήκε άλλος → δεν στέλνεται με τη σύνδεση του νέου και δεν τον αποσυνδέει', async () => {
  for (const code of [401, 403]) {
    const { srv, d } = await one(); sp(d, 'Β'); let go, held = 0; const gate = new Promise(r => { go = r; });
    hook(d, /rest\/v1\/records/, async (u, o) => { if (o.method === 'POST' && !held++) { await gate; return { ok: false, status: code, headers: { get: () => null }, json: async () => ({}), text: async () => 'JWT expired' }; } });
    d.timers.length = 0; const p = d.cloud.signOut({}); await settle(); d.timers.filter(t => t.ms === 12000).forEach(t => t.fn()); await p;
    d.ls.set('alkyon-sess', { access_token: 't2', refresh_token: 'r2', exp: Date.now() + 3600e3, uid: 'u2', email: 'u2@x' }); go(); await settle(); await settle();
    assert.equal(srv.list('u2').length, 0, code); assert.equal((d.cloud.session() || {}).uid, 'u2', code);
  }
});
test('σβήσιμο, επανεκκίνηση, ξανά σύνδεση: το σκάφος του λογαριασμού μένει ολόκληρο (βύθισμα, λιμάνι)· ούτε μισό σκάφος ούτε στον επόμενο λογαριασμό', async () => {
  for (const next of ['u1', 'u2']) {
    const srv = new FakeServer(), d = device(srv); d.ls.set('alkyon-boat', { boat: { name: 'Maria', len: 6 } }); d.ls.set('alkyon-limits', { wind: 5, gust: 8, wave: 0.7 }); d.load('v4/vessels.js'); await d.sync();
    d.store.save('vessels', Object.assign({}, d.store.raw('vessels')[0], { draft: 0.5, home: { lat: 34, lon: 33 } })); await d.sync(); await d.sync(); assert.equal((await out(d)).wiped, true);
    await new Promise(r => setTimeout(r, 4)); d.load('v4/vessels.js'); assert.equal(d.store.raw('vessels').length, 0, 'η εκκίνηση δεν ξαναφτιάχνει σκάφος'); assert.equal(d.ls.get('alkyon-limits').wave, 0.7, 'τα όρια ασφαλείας μένουν');
    login(d, next); await d.sync(); await d.sync(); const v = srv.get('u1', 'vessels', 'v_legacy').data; assert.equal(v.draft, 0.5); assert.equal(v.home.lat, 34); assert.equal(v.name, 'Maria');
    if (next === 'u1') { assert.equal(d.store.raw('vessels')[0].draft, 0.5); assert.equal(d.ls.get('alkyon-boat').boat.name, 'Maria'); } else { assert.ok(!d.emitted.includes('owner-ask')); assert.ok(!srv.list('u2').some(x => /Maria/.test(JSON.stringify(x.data)))); }
    assert.equal(d.cloud.wiped(), false);
  }
});
test('ό,τι γράφεις αποσυνδεδεμένος μετά το σβήσιμο (εργαλείο, σχέδιο, στόχος) προστίθεται σε όσα έχει ο λογαριασμός και ανεβαίνει', async () => {
  const src = fs.readFileSync(new URL('../../v4/gear-view.js', import.meta.url), 'utf8'), cut = src.indexOf('B.gearSync=gearSync;');
  for (const next of ['u1', 'u2']) {
    const srv = new FakeServer(), d = device(srv), A = d.ctx.AK; A.storeFail = () => {}; const boot = () => vm.runInContext(src.slice(0, cut) + 'function watch(){} B.gearSync=gearSync;B.gearPut=put;B.G=G;})();', d.ctx);
    const gear = id => { const g = A.G(); g.items.push({ id, type: 'net', _u: Date.now() }); A.gearPut(g); }; boot(); gear('g1'); d.ls.set('alkyon-v4-plans', [{ id: 'p1' }]); d.ls.set('alkyon-v4-goals', [{ id: 'k1' }]); await d.sync(); await d.sync(); assert.equal((await out(d)).wiped, true);
    boot(); gear('g2'); d.ls.set('alkyon-v4-plans', [{ id: 'p2' }]); d.ls.set('alkyon-v4-goals', [{ id: 'k2' }]); login(d, next); await d.sync(); await d.sync(); A.gearSync(); await d.sync();
    const ids = a => J(a.map(x => x.id).sort()), old = next === 'u1', s = srv.get(next, 'settings', 'main').data;
    assert.deepEqual(ids(A.G().items), old ? ['g1', 'g2'] : ['g2'], next); assert.deepEqual(ids(srv.list(next).filter(r => r.kind === 'gear' && !r.deleted)), old ? ['g1', 'g2'] : ['g2']); assert.ok(!srv.list(next).some(r => r.kind === 'gear' && r.deleted), 'κανένα εργαλείο δεν σβήστηκε');
    assert.deepEqual(ids(s['alkyon-v4-plans']), old ? ['p1', 'p2'] : ['p2']); assert.deepEqual(ids(s['alkyon-v4-goals']), old ? ['k1', 'k2'] : ['k2']); assert.deepEqual(ids(d.ls.get('alkyon-v4-plans')), old ? ['p1', 'p2'] : ['p2']);
  }
});
test('σχέδια μετά το σβήσιμο: ξεχωρίζουν με την ημερομηνία, όχι με το id του σημείου· ίδια μέρα → το νεότερο', async () => {
  for (const id of ['s1', '']) {
    const { srv, d } = await one(); d.ls.set('alkyon-v4-plans', [{ id, date: '2026-12-27', t: 1 }, { id, date: '2026-12-28', t: 5 }]); await d.sync(); assert.equal((await out(d)).wiped, true);
    d.ls.set('alkyon-v4-plans', [{ id, date: '2026-12-30', t: 9 }, { id, date: '2026-12-27', t: 8, n: 'νέο' }, { id, date: '2026-12-28', t: 2, n: 'παλιό' }]); login(d); await d.sync(); await d.sync();
    for (const a of [d.ls.get('alkyon-v4-plans'), plans(srv)]) assert.deepEqual(J(a.map(x => x.date + (x.n || '')).sort()), ['2026-12-27νέο', '2026-12-28', '2026-12-30']);
  }
});
