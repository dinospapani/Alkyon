/* m-comm-uid (Dinos 26/12/2026 11:04, Μ13.23, απόρρητο): σε κοινό κινητό ο επόμενος λογαριασμός δεν βλέπει αποκλεισμένους, όσους ακολουθείς, σωσμένα και μοιρασμένα του προηγούμενου.
   Πραγματικό v4/store.js με ψεύτικο server. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { FakeServer, device, ROOT } from './harness.mjs';
const J = x => JSON.parse(JSON.stringify(x ?? null));
const K = ['alkyon-comm-block', 'alkyon-comm-blockn', 'alkyon-comm-follow', 'alkyon-comm-saved', 'alkyon-comm-shared', 'alkyon-comm-seen', 'alkyon-comm-ok'];
const login = (d, uid) => d.ls.set('alkyon-sess', { access_token: 't', refresh_token: 'r', exp: Date.now() + 3600e3, uid, email: uid + '@x' });
const vals = d => K.map(k => J(d.ls.get(k, null)));
const fill = d => { d.ls.set(K[0], ['z']); d.ls.set(K[1], { z: 'Ζ' }); d.ls.set(K[2], [{ u: 'f', n: 'Φ' }]); d.ls.set(K[3], ['p1']); d.ls.set(K[4], { b1: 'p9' }); d.ls.set(K[5], '2026-12-01'); d.ls.set(K[6], true); };
const EMPTY = K.map(() => null), FULL = [['z'], { z: 'Ζ' }, [{ u: 'f', n: 'Φ' }], ['p1'], { b1: 'p9' }, '2026-12-01', true];
const set = (srv, u) => { const r = srv.list(u).find(x => x.kind === 'settings'); return r ? r.data : null; };
for (const wipe of [true, false]) test('αποσύνδεση (' + (wipe ? 'με' : 'χωρίς') + ' σβήσιμο) → τίποτα του Α δεν φαίνεται· ο Β δεν το βλέπει ούτε το ανεβάζει· ο Α τα ξαναβρίσκει όλα', async () => {
  const srv = new FakeServer(), d = device(srv); await d.sync(); fill(d); await d.sync(); await d.cloud.signOut({ wipe });
  assert.deepEqual(vals(d), EMPTY, 'αποσυνδεδεμένος');
  login(d, 'u2'); await d.sync(); if (d.cloud.state().ask) await d.cloud.ownerChoice('separate'); await d.sync();
  assert.deepEqual(vals(d), EMPTY, 'λογαριασμός Β'); const b = set(srv, 'u2'); for (const k of K) assert.ok(!b || b[k] == null || !J(b[k]).length, 'δεν ανέβηκε στον Β: ' + k);
  d.ls.set(K[3], ['pB']); await d.cloud.signOut({ wipe }); assert.deepEqual(vals(d), EMPTY);
  login(d, 'u1'); await d.sync(); if (d.cloud.state().ask) await d.cloud.ownerChoice('separate'); await d.sync(); assert.deepEqual(vals(d), FULL, 'ο Α ξανά');
  assert.deepEqual(J(set(srv, 'u1')[K[0]]), ['z'], 'ο λογαριασμός του Α έμεινε όπως ήταν');
});
test('«μαζί» (ownerChoice together): οι αποκλεισμένοι του Α δεν περνούν στον Β', async () => {
  const srv = new FakeServer(), d = device(srv); d.store.save('spots', { name: 'Α', lat: 34.7, lon: 33 }); fill(d); await d.sync(); await d.cloud.signOut({}); login(d, 'u2'); await d.sync(); assert.equal(d.cloud.state().ask, true);
  await d.cloud.ownerChoice('together'); await d.sync(); assert.deepEqual(vals(d), EMPTY); const b = set(srv, 'u2'); assert.ok(!b || !b[K[0]]);
});
test('αλλαγή λογαριασμού χωρίς αποσύνδεση (η συνεδρία έληξε και μπήκε άλλος) → χωριστά· αν ξαναμπεί ο ίδιος, τίποτα δεν άλλαξε', async () => {
  const srv = new FakeServer(), d = device(srv); await d.sync(); fill(d); await d.sync(); d.ls.set('alkyon-sess', null); assert.deepEqual(vals(d), FULL, 'έληξε: μένουν');
  login(d, 'u1'); await d.sync(); assert.deepEqual(vals(d), FULL); login(d, 'u2'); await d.sync(); assert.deepEqual(vals(d), EMPTY);
});
test('χωρίς λογαριασμό: ό,τι έκανες περνά στον λογαριασμό που συνδέεται, χωρίς διπλά', async () => {
  const srv = new FakeServer(), d = device(srv); await d.sync(); fill(d); await d.sync(); await d.cloud.signOut({}); d.ls.set(K[2], [{ u: 'f', n: 'Φ' }, { u: 'g', n: 'Γ' }]); d.ls.set(K[3], ['p2']);
  login(d, 'u1'); await d.sync(); assert.deepEqual(J(d.ls.get(K[2])).map(x => x.u), ['f', 'g']); assert.deepEqual(J(d.ls.get(K[3])), ['p1', 'p2']);
});
test('παλιά έκδοση, χωρίς σημάδι: ανήκουν στον λογαριασμό του κινητού (alkyon-owner)', async () => {
  const srv = new FakeServer(), d = device(srv); await d.sync(); fill(d); d.ls.set('alkyon-comm-own', null); d.ctx.localStorage.removeItem('alkyon-comm-own'); login(d, 'u2'); await d.sync(); assert.deepEqual(vals(d), EMPTY); login(d, 'u1'); await d.sync(); assert.deepEqual(vals(d), FULL);
});
const full = (d, re) => { const L = d.ctx.localStorage, si = L.setItem; L.setItem = function (k, v) { if (re.test(k)) throw new Error('quota'); return si.call(L, k, v); }; const ls = d.ls.set; d.ls.set = (k, v) => { try { ls.call(d.ls, k, v); return true; } catch (e) { return false; } }; return () => { L.setItem = si; }; };
test('γεμάτη μνήμη, δεν χωρά το κουτί του Α → ο Β δεν τα βλέπει και δεν ανεβαίνουν στον λογαριασμό του', async () => {
  const srv = new FakeServer(), d = device(srv); await d.sync(); fill(d); await d.sync(); const back = full(d, /comm-box/); login(d, 'u2'); await d.sync(); await d.sync(); assert.deepEqual(vals(d), EMPTY); const b = set(srv, 'u2'); assert.ok(!b || (!b[K[0]] && !b[K[2]])); back();
  login(d, 'u1'); await d.sync(); await d.sync(); assert.deepEqual(J(set(srv, 'u1')[K[0]]), ['z'], 'ο λογαριασμός του Α δεν άδειασε');
});
test('γεμάτη μνήμη στην επιστροφή του Α → μένουν στο κουτί, δεν ανεβαίνουν κενά, και ξαναβγαίνουν μόλις χωρέσουν', async () => {
  const srv = new FakeServer(), d = device(srv); await d.sync(); fill(d); await d.sync(); await d.cloud.signOut({}); const back = full(d, /^alkyon-comm-(block|follow|saved)$/); login(d, 'u1'); await d.sync(); d.ls.set('alkyon-units', { d: 'ft' }); await d.sync();
  assert.deepEqual(J(set(srv, 'u1')[K[0]]), ['z']); assert.equal(J(set(srv, 'u1')[K[2]])[0].u, 'f'); back(); await d.sync(); assert.deepEqual(vals(d), FULL);
});
test('το κουτί δεν χώρεσε και ξαναμπαίνει ο ΙΔΙΟΣ → αλλαγή ρύθμισης: ο λογαριασμός κρατά τους αποκλεισμένους, και ξανάρχονται', async () => {
  const srv = new FakeServer(), d = device(srv); await d.sync(); fill(d); await d.sync(); const back = full(d, /comm-box/); await d.cloud.signOut({}); assert.deepEqual(vals(d), EMPTY); login(d, 'u1'); await d.sync(); d.ls.set('alkyon-units', { d: 'ft' }); await d.sync(); back();
  assert.deepEqual(J(set(srv, 'u1')[K[0]]), ['z']); assert.equal(J(set(srv, 'u1')[K[2]])[0].u, 'f'); assert.deepEqual(J(set(srv, 'u1')['alkyon-units']), { d: 'ft' }); assert.deepEqual(J(d.ls.get(K[0])), ['z']);
});
test('αποτυχημένη επαναφορά του Α, κάτι γράφτηκε μετά, μπαίνει ο Β → τίποτα του Α στον Β· ο Α τα βρίσκει όλα', async () => {
  const srv = new FakeServer(), d = device(srv); await d.sync(); fill(d); await d.sync(); await d.cloud.signOut({}); const back = full(d, /^alkyon-comm-saved$/); login(d, 'u1'); await d.sync(); back(); d.ls.set(K[0], ['z', 'y']); login(d, 'u2'); await d.sync(); await d.sync();
  assert.deepEqual(vals(d), EMPTY); const b = set(srv, 'u2'); assert.ok(!b || !b[K[0]]); login(d, 'u1'); await d.sync(); await d.sync(); assert.ok(J(d.ls.get(K[0])).includes('z')); assert.deepEqual(J(d.ls.get(K[3])), ['p1']);
});
test('διαγραφή λογαριασμού → φεύγουν όλα του', async () => {
  const srv = new FakeServer(), d = device(srv); await d.sync(); fill(d); await d.sync(); login(d, 'u1'); d.cloud.commForget('u1'); assert.deepEqual(vals(d), EMPTY); assert.equal(d.ctx.localStorage.getItem('alkyon-comm-box~u1'), null);
});
