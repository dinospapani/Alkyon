/* m-profile-acc (Dinos 25/12/2026, Πακέτο 1 «Λογαριασμός»): τι κάνει η αποσύνδεση στον server, εκκρεμότητες, σβήσιμο συγκαταθέσεων, διαγραφή λογαριασμού, κείμενα. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { FakeServer, device, ROOT } from './harness.mjs';

const R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const sp = (d, n) => d.store.save('spots', { name: n, lat: 34.7, lon: 33 });
const login = (d, uid = 'u1') => d.ls.set('alkyon-sess', { access_token: 't', refresh_token: 'r', exp: Date.now() + 3600e3, uid, email: uid + '@x' });
const one = async () => { const srv = new FakeServer(), d = device(srv); sp(d, 'Α'); await d.sync(); return { srv, d }; };
const hook = (d, re, fn) => { const f = d.ctx.fetch; d.ctx.fetch = async (u, o = {}) => { if (re.test(u)) { const r = await fn(u, o); if (r) return r; } return f(u, o); }; };
const res = (status, j = {}) => ({ ok: status < 300, status, headers: { get: () => null }, json: async () => j, text: async () => JSON.stringify(j) });
const settle = async () => { for (let i = 0; i < 60; i++) await new Promise(r => setImmediate(r)); };

test('απλή αποσύνδεση = scope=local· «από όλες» = scope=global', async () => {
  for (const [o, sc] of [[{}, 'local'], [{ wipe: true }, 'local'], [{ all: true }, 'global']]) { const { d } = await one(), urls = []; hook(d, /auth\/v1\/logout/, u => { urls.push(u); }); await d.cloud.signOut(o); assert.equal(urls.length, 1); assert.match(urls[0], new RegExp('scope=' + sc + '$')); assert.equal(d.cloud.session(), null); }
});
test('«από όλες» χωρίς απάντηση «έγινε» → απορρίπτεται και μένεις συνδεδεμένος, τίποτα δεν αλλάζει', async () => {
  for (const f of [() => res(500), () => { throw new Error('Failed to fetch'); }]) { const { d } = await one(); hook(d, /auth\/v1\/logout/, f); await assert.rejects(() => d.cloud.signOut({ all: true })); assert.equal(d.cloud.session().uid, 'u1'); assert.equal(d.store.raw('spots').length, 1); }
});
test('απλή αποσύνδεση ολοκληρώνεται και όταν ο server δεν απαντά', async () => { const { d } = await one(); hook(d, /auth\/v1\/logout/, () => { throw new Error('x'); }); await d.cloud.signOut({}); assert.equal(d.cloud.session(), null); });
test('pending: μετρά καταχωρίσεις που δεν ανέβηκαν, όχι διαγραφές· checkUp λέει αν ανέβηκαν όλα', async () => {
  const { d } = await one(); assert.equal(d.cloud.pending(), 0); d.ctx.navigator.onLine = false; sp(d, 'Β'); sp(d, 'Γ'); d.store.remove('spots', d.store.raw('spots').find(x => x.name === 'Α').id); assert.equal(d.cloud.pending(), 2);
  let r = await d.cloud.checkUp(true); assert.equal(r.ok, false); assert.equal(r.n, 2); d.ctx.navigator.onLine = true; r = await d.cloud.checkUp(true); assert.equal(r.ok, true); assert.equal(r.n, 0);
});
test('κλείσιμο συγκατάθεσης: «σβήστηκαν» μόνο με απάντηση server· αλλιώς μένει εκκρεμές, αντέχει επανεκκίνηση και φεύγει στον επόμενο συγχρονισμό', async () => {
  const { d } = await one(); let bad = true; const del = []; hook(d, /rest\/v1\/catch_obs/, (u, o) => { if (bad) throw new Error('Failed to fetch'); del.push(o.method + ' ' + u); return res(204); });
  assert.equal(await d.cloud.wipeRows('catch_obs'), false); assert.equal(d.ls.get('alkyon-wipeq')['catch_obs|u1'], 1); bad = false; await d.sync(); await settle();
  assert.equal(del.length, 1); assert.match(del[0], /^DELETE .*catch_obs\?user_id=eq\.u1$/); assert.equal(d.ls.get('alkyon-wipeq')['catch_obs|u1'], undefined); await d.sync(); await settle(); assert.equal(del.length, 1);
});
test('εκκρεμές σβήσιμο: δεν τρέχει με άλλον λογαριασμό· ακυρώνεται αν το ξανανοίξεις', async () => {
  const { d } = await one(); let n = 0; hook(d, /rest\/v1\/trip_snaps/, () => { n++; throw new Error('x'); }); await d.cloud.wipeRows('trip_snaps'); assert.equal(n, 1); await d.cloud.signOut({ wipe: true }); n = 0; login(d, 'u2'); await d.sync(); await settle(); assert.equal(n, 0); assert.equal(d.ls.get('alkyon-wipeq')['trip_snaps|u1'], 1);
  d.cloud.wipeKeep('trip_snaps'); assert.equal(d.ls.get('alkyon-wipeq')['trip_snaps|u1'], 1, 'ο άλλος λογαριασμός δεν ακυρώνει την εκκρεμότητα του πρώτου'); login(d); d.cloud.wipeKeep('trip_snaps'); assert.equal(d.ls.get('alkyon-wipeq')['trip_snaps|u1'], undefined);
});
test('μετά τη διαγραφή λογαριασμού το κινητό τον ξεχνά: νέος λογαριασμός δεν ρωτά «χωριστά», και όλα ανεβαίνουν σε αυτόν', async () => {
  const { srv, d } = await one(); d.ls.set('alkyon-pup', { x: 1 }); d.ls.set('alkyon-v4-plans', [{ id: 'p1' }]); await d.sync(); d.mem.delete('alkyon-sess'); d.cloud.forget(); assert.equal(d.cloud.owner(), null); assert.equal(d.ls.get('alkyon-pup', null), null); assert.equal(d.cloud.pending(), 1);
  login(d, 'u2'); await d.sync(); assert.ok(!d.emitted.includes('owner-ask')); assert.equal(d.store.raw('spots').length, 1); assert.equal(srv.list('u2').filter(x => x.kind === 'spots').length, 1); assert.equal(srv.get('u2', 'settings', 'main').data['alkyon-v4-plans'][0].id, 'p1');
});
test('άλλος λογαριασμός: ρωτά και όταν στο κινητό υπάρχουν μόνο σκάφη ή τσάντες', async () => {
  for (const k of ['vessels', 'stock']) { const srv = new FakeServer(), d = device(srv); d.store.save(k, { name: 'x' }); await d.sync(); await d.cloud.signOut({}); login(d, 'u2'); await d.sync(); assert.ok(d.emitted.includes('owner-ask'), k); assert.equal(srv.list('u2').length, 0, k); }
});
test('διαγραφή: σταματά με έξοδο σε εξέλιξη πριν αγγίξει τον server· μετά από αποτυχία ξανανεβαίνουν όλα· μετά από επιτυχία το κινητό ξεχνά', () => {
  const p = R('v4/profile-view.js'), f = p.slice(p.indexOf('function delAccount('), p.indexOf('/* εικονίδια γραμμής'));
  assert.ok(f.indexOf('B.trip.active()') > 0 && f.indexOf('B.trip.active()') < f.indexOf('cl.rest(')); assert.match(f, /function fail\(t,unk\)\{[^}]*if\(unk\) cl\.hold\(\); else cl\.resetSyncMarks\(\)/); assert.match(f, /cl\.forget\(\)/);
  const w = new Function('return ' + p.match(/function delWord\(v\)\{.*?\n/)[0])(); for (const x of ['ΔΙΑΓΡΑΦΗ', 'διαγραφή', 'Διαγραφη ', 'delete', 'DELETE']) assert.ok(w(x), x); for (const x of ['', 'ΔΙΑΓΡΑΦ', 'ναι', null]) assert.ok(!w(x), String(x));
});
test('κείμενα: ούτε «ανώνυμα» ούτε αναπόδεικτα «χωρίς IP» / «90 μέρες» στις συγκαταθέσεις· το Απόρρητο δεν άλλαξε εδώ', () => {
  const p = R('v4/profile-view.js'), c = R('v4/contrib.js'), priv = p.slice(p.indexOf('function privGroup('), p.indexOf('/* ---------- λογαριασμός ---------- */'));
  assert.doesNotMatch(priv, /ανώνυμ|anonym|χωρίς IP|no IP|90 μέρες|90 days/i); /* τα συγκεντρωτικά όλων («Ανώνυμα, από όσους συμμετέχουν») μένουν: εκεί δεν φαίνεται ποιος */ assert.doesNotMatch(c.slice(0,c.indexOf('B.contrib={')).replace(/\/\*[\s\S]*?\*\//g, ''), /ανώνυμ|anonymous/i); assert.doesNotMatch(p, /Κλειστό · δεν στέλνεται τίποτα/);
});
test('αποσυνδεδεμένος κλείνει τη συγκατάθεση → όχι «σβήστηκαν»· σβήνονται μόλις ξαναμπεί', async () => {
  const { d } = await one(); let n = 0; hook(d, /rest\/v1\/catch_obs/, () => { n++; return res(204); }); await d.cloud.signOut({}); assert.equal(await d.cloud.wipeRows('catch_obs'), false); assert.equal(n, 0); login(d); await d.sync(); await settle(); assert.equal(n, 1);
});
test('κλείσιμο ενώ τρέχει αποστολή → το σβήσιμο περιμένει· ξανάνοιγμα ενώ τρέχει σβήσιμο → περιμένει να τελειώσει', async () => {
  const { d } = await one(), log = []; let go, go2; const g = new Promise(r => { go = r; }), g2 = new Promise(r => { go2 = r; }); hook(d, /rest\/v1\/catch_obs/, async () => { log.push('DEL'); await g2; return res(204); });
  const p = d.cloud.wipeRows('catch_obs', g); await settle(); assert.deepEqual(log, []); go(); await settle(); assert.deepEqual(log, ['DEL']); let open = false; d.cloud.wipeKeep('catch_obs').then(() => { open = true; }); await settle(); assert.equal(open, false); go2(); await p; await settle(); assert.equal(open, true);
});
test('μετά το σβήσιμο από το κινητό δεν μένουν σκάφος και εργαλεία που θα ξαναγίνονταν εγγραφές· επιστρέφουν με τη σύνδεση', async () => {
  const { d } = await one(); d.ls.set('alkyon-boat', { name: 'Σ' }); d.ls.set('alkyon-gear', { items: [{ id: 'g1' }] }); d.ls.set('alkyon-units', { wind: 'kn' }); await d.sync(); assert.equal((await d.cloud.signOut({ wipe: true })).wiped, true);
  assert.equal(d.ls.get('alkyon-boat', null), null); assert.equal(d.ls.get('alkyon-gear', null), null); assert.equal(d.ls.get('alkyon-units').wind, 'kn'); login(d); await d.sync(); assert.equal(d.ls.get('alkyon-boat').name, 'Σ'); assert.equal(d.ls.get('alkyon-gear').items[0].id, 'g1');
});
test('exists: 200 → υπάρχει· μόνο ρητό «δεν υπάρχει ο χρήστης» → διαγράφηκε· ληγμένη σύνδεση, άρνηση, δίκτυο ή 500 → δεν ξέρω', async () => {
  for (const [f, w] of [[() => res(200), true], [() => res(403, { error_code: 'user_not_found' }), false], [() => res(403, { message: 'User from sub claim in JWT does not exist' }), false], [() => res(401, { message: 'token is expired' }), null], [() => res(403), null], [() => res(404), null], [() => res(500), null], [() => { throw new Error('x'); }, null]]) { const { d } = await one(); hook(d, /auth\/v1\/user/, f); assert.equal(await d.cloud.exists(), w); }
});
test('τεχνική αναφορά του Χάρτη: χωρίς θέση', () => { const m = R('v4/map-view.js'), i = m.indexOf("var info={v:window.ALKYON_VERSION,z:"); assert.ok(i > 0); assert.doesNotMatch(m.slice(i, i + 900), /getCenter|lat|lng/); });
test('διαγραφή χωρίς απάντηση: τίποτα δεν ανεβαίνει ώσπου να επιβεβαιωθεί· υπάρχει → ξανανεβαίνουν όλα· δεν υπάρχει → το κινητό τον ξεχνά, τα δεδομένα μένουν', async () => {
  for (const end of [true, false]) {
    const { srv, d } = await one(); let st = null; hook(d, /auth\/v1\/user/, () => { if (st === null) throw new Error('x'); return st ? res(200) : res(403, { error_code: 'user_not_found' }); });
    d.cloud.hold(); srv.rows.clear(); sp(d, 'Β'); const n = srv.posts; await d.sync(); await d.sync(); assert.equal(srv.posts, n); assert.equal(d.state().err, true); assert.equal(d.cloud.session().uid, 'u1');
    st = end; await d.sync(); await settle(); assert.equal(d.store.raw('spots').length, 2);
    if (end) { assert.equal(srv.list('u1').filter(x => x.kind === 'spots').length, 2); assert.equal(d.cloud.session().uid, 'u1'); } else { assert.equal(srv.posts, n); assert.equal(d.cloud.session(), null); assert.equal(d.cloud.owner(), null); }
  }
});
