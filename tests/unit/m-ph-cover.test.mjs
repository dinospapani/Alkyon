/* m-ph-cover (Μ13.08): εξώφυλλο και περικοπή. Μαθηματικά κάδρου, σταθερά id, και δύο κινητά με πραγματικό store.js. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { FakeServer, device } from './harness.mjs';

const J = x => JSON.parse(JSON.stringify(x)), near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-6, m + ' ' + a + ' ≠ ' + b);
/* κοινή αποθήκη αρχείων, με ώρα εγγραφής */
const files = () => { const m = new Map(); return { m, on(d) { const ph = new Map(), f = d.ctx.fetch; d.ph = ph; d.up = [];
  Object.assign(d.store.Photos, { get: async k => ph.get(k), put: async (k, b) => { ph.set(k, b); d.store.Photos.vk[k] = 1; }, del: async k => { ph.delete(k); } });
  d.ctx.fetch = async (u, o = {}) => { const x = /storage\/v1\/object\/(?:authenticated\/)?photos\/([^?]+)/.exec(u); if (!x) return f(u, o); const me = (o.method || 'GET').toUpperCase(), R = (s, b, t) => ({ ok: s < 300, status: s, headers: { get: h => h === 'last-modified' && t ? new Date(t).toUTCString() : null }, blob: async () => b, json: async () => ({}), text: async () => '' });
    if (me === 'POST') { m.set(x[1], { b: o.body, t: Date.now() }); d.up.push(x[1]); return R(200); } if (me === 'DELETE') { m.delete(x[1]); return R(200); } const v = m.get(x[1]); return v ? R(200, v.b, v.t) : R(404); };
  d.ctx.document.body = null; d.ctx.AK.h = () => ({}); d.load('v4/phcrop.js'); return d; } }; };
const B = t => new Blob([t]), txt = async b => b && await b.text();
const two = () => { const srv = new FakeServer(), fs_ = files(), a = fs_.on(device(srv)), b = fs_.on(device(srv)); return { srv, F: fs_, a, b }; };
const fish = async d => { d.store.save('bites', { id: 'f1', date: '2026-12-20', time: '10:00', species: 'Ροφός', photo: true, xph: 1 }); d.ph.set('f1', B('ΠΡΩΤΗ')); d.ph.set('f1~1', B('ΔΕΥΤΕΡΗ')); };
/* ό,τι κάνει η φόρμα όταν αλλάξουν οι φωτογραφίες: list = [[id|null, blob]…] */
const edit = async (d, list) => { const old = d.store.get('bites', 'f1'), ks = d.store.phKeys(old), nx = Object.assign({}, old, { photo: list.length > 0 }); if (list.length > 1) nx.xph = list.length - 1; else delete nx.xph;
  d.ctx.AK.phc.rekey(nx, list.map(x => x[0])); d.store.save('bites', nx); const nk = list.map((_, i) => i ? 'f1~' + i : 'f1'); list.forEach((x, i) => d.ph.set(nk[i], x[1])); ks.forEach(k => { if (nk.indexOf(k) < 0) d.ph.delete(k); });
  const pup = d.ls.get('alkyon-pup', {}); nk.forEach(k => delete pup[k]); d.ls.set('alkyon-pup', pup); d.store.phHave(nk, J(nx.phi)); };

test('κάδρο: γεμίζει πάντα, κάθετες και πανοραμικές, και το τετράγωνο έχει το ίδιο κέντρο μέσα στο κάδρο', () => {
  const { a } = two(), P = a.ctx.AK.phc;
  for (const ar of [3 / 4, 1, 4 / 3, 1.5, 2.4]) for (const e of [{ x: .5, y: .5, z: 1 }, { x: 0, y: 1, z: 1.7 }, { x: .9, y: .1, z: 9 }]) for (const g of [1, 1.5]) {
    const r = P.place(e, ar, 1.5, g), p = P.part(e, ar, 1.5, g), f = P.part(e, ar, 1.5, 1.5);
    assert.ok(r.l <= 1e-9 && r.t <= 1e-9 && r.l + r.w >= 1 - 1e-9 && r.t + r.h >= 1 - 1e-9, 'κενό στο κάδρο ' + ar + ' ' + JSON.stringify(e)); near(p.w * ar / p.h, g, 'λόγος'); near(r.w * g / r.h, ar, 'παραμόρφωση');
    near(p.x + p.w / 2, f.x + f.w / 2, 'κέντρο x'); near(p.y + p.h / 2, f.y + f.h / 2, 'κέντρο y'); assert.ok(p.w <= f.w + 1e-9 && p.h <= f.h + 1e-9); }
  const w = P.place({ w: 1 }, 3 / 4, 1.5, 1.5); near(w.h, 1, 'ολόκληρη'); near(w.w, .5, 'ολόκληρη πλάτος'); near(w.l, .25, 'στη μέση');
  assert.equal(P.clean({ x: .5, y: .5, z: 1 }), null); assert.deepEqual(J(P.clean({ w: 1 })), { w: 1 });
});
test('εξώφυλλο: παλιό ψάρι = η πρώτη, άγνωστο cov = η πρώτη ολόκληρη, χαλασμένη περικοπή αγνοείται', () => {
  const { a } = two(), C = b => J(a.ctx.AK.phc.cover(b)), f = { id: 'f', photo: true, xph: 1 };
  assert.deepEqual(C(f), { i: 0, key: 'f', id: 'o0', cut: null });
  assert.equal(C({ ...f, cov: 'o1', crop: { o1: { x: .5, y: .4, z: 2 } } }).key, 'f~1'); assert.equal(C({ ...f, cov: 'ΧΧ' }).key, 'f'); assert.equal(C({ ...f, crop: { o0: { x: 'α' } } }).cut, null);
});
test('σβήσιμο της πρώτης: η περικοπή και το εξώφυλλο ακολουθούν τη φωτογραφία, όχι τη θέση· σβήσιμο εξωφύλλου καθαρίζει', () => {
  const { a } = two(), P = a.ctx.AK.phc, f = { id: 'f', photo: true, xph: 1, phi: ['o0', 'o1'], cov: 'o1', crop: { o0: { x: .2, y: .5, z: 2 }, o1: { x: .6, y: .4, z: 2 } } };
  const r = P.rekey({ ...f, xph: undefined }, ['o1']); assert.deepEqual(J([r.phi, r.cov, Object.keys(r.crop)]), [['o1'], 'o1', ['o1']]); assert.equal(P.cover(r).key, 'f'); assert.equal(P.cover(r).cut.x, .6);
  const q = P.rekey({ ...f, xph: undefined }, ['o0']); assert.equal(q.cov, undefined);
});
test('παλιά έκδοση σβήνει ή προσθέτει φωτογραφία (δεν ξέρει το phi) → καμία περικοπή σε λάθος φωτογραφία', () => {
  const { a } = two(), P = a.ctx.AK.phc, f = { id: 'f', photo: true, phi: ['o0', 'o1'], cov: 'o1', crop: { o0: { x: .2, y: .5, z: 2 } } };
  assert.deepEqual(J(P.cover({ ...f })), { i: 0, key: 'f', id: 'm0', cut: null }); assert.equal(P.cover({ ...f, xph: 2 }).cut, null);
});
test('δύο κινητά: μόνο περικοπή → κανένα αρχείο δεν ξανανεβαίνει ούτε κατεβαίνει', async () => {
  const { a, b, F } = two(); await fish(a); await a.sync(); await b.sync(); assert.equal(await txt(b.ph.get('f1~1')), 'ΔΕΥΤΕΡΗ'); a.up.length = 0;
  const f = a.store.get('bites', 'f1'); a.store.save('bites', { ...f, phi: a.store.phIds(f), cov: 'o1', crop: { o1: { x: .6, y: .4, z: 2 } } }); await a.sync(); b.ph.set('f1', B('ΤΟΠΙΚΗ')); await b.sync();
  assert.deepEqual([a.up, b.up], [[], []]); assert.equal(await txt(b.ph.get('f1')), 'ΤΟΠΙΚΗ'); assert.equal(b.ctx.AK.phc.cover(b.store.get('bites', 'f1')).key, 'f1~1'); assert.equal(F.m.size, 2);
});
test('δύο κινητά: το ένα σβήνει την πρώτη → το άλλο παίρνει τη σωστή στο ίδιο κλειδί, και δεν ανεβάζει ποτέ την παλιά από πάνω', async () => {
  const { a, b, F } = two(); await fish(a); await a.sync(); await b.sync(); b.up.length = 0;
  await edit(a, [['o1', a.ph.get('f1~1')]]); await a.sync(); b.ls.set('alkyon-pup', {}); await b.sync();
  assert.equal(await txt(b.ph.get('f1')), 'ΔΕΥΤΕΡΗ'); assert.equal(await txt(F.m.get('u1/f1.jpg').b), 'ΔΕΥΤΕΡΗ'); assert.ok(!b.up.includes('u1/f1.jpg')); const n = b.up.length; await b.sync(); assert.equal(b.up.length, n);
});
test('η εγγραφή ήρθε πριν από το αρχείο: το παλιό αρχείο δεν περνά για νέο, ξαναδοκιμάζει', async () => {
  const { a, b, F } = two(); await fish(a); await a.sync(); await b.sync(); F.m.forEach(v => { v.t = Date.now() - 3600e3; });
  await edit(a, [[null, B('ΝΕΑ')], ['o1', a.ph.get('f1~1')]]); const old = F.m.get('u1/f1.jpg'); await a.sync(); const nw = F.m.get('u1/f1.jpg'); F.m.set('u1/f1.jpg', old); await b.sync(); assert.equal(await txt(b.ph.get('f1')), 'ΠΡΩΤΗ');
  F.m.set('u1/f1.jpg', nw); await b.sync(); assert.equal(await txt(b.ph.get('f1')), 'ΠΡΩΤΗ', 'όχι αίτημα σε κάθε συγχρονισμό'); const D = Date; b.ctx.Date = class extends D { constructor(...x) { if (x.length) super(...x); else super(D.now() + 3e5); } static now() { return D.now() + 3e5; } };
  await b.sync(); assert.equal(await txt(b.ph.get('f1')), 'ΝΕΑ'); assert.equal(b.up.length, 0);
});
test('αρχείο που δεν υπάρχει στον server: πριν από μία μέρα τίποτα, μετά ανεβαίνει ό,τι έχει αυτό το κινητό (δεν χάνεται)', async () => {
  const { a, b, F } = two(); await fish(a); await a.sync(); await b.sync(); b.up.length = 0;
  const f = b.store.get('bites', 'f1'); b.store.save('bites', { ...f, phi: ['χ', 'o1'], phu: Date.now() }); F.m.delete('u1/f1.jpg'); b.ls.set('alkyon-pup', {}); await b.sync(); assert.ok(!b.up.includes('u1/f1.jpg')); assert.equal(await txt(b.ph.get('f1')), 'ΠΡΩΤΗ');
  b.store.save('bites', { ...b.store.get('bites', 'f1'), phi: ['ψ', 'o1'], phu: Date.now() - 2 * 864e5 }); await b.sync(); await b.sync(); assert.equal(await txt(F.m.get('u1/f1.jpg').b), 'ΠΡΩΤΗ');
});
test('αποθήκη: phcrop.js πριν από τη φόρμα και μέσα στο SHELL', () => {
  const h = fs.readFileSync(new URL('../../v4/index.html', import.meta.url), 'utf8'), w = fs.readFileSync(new URL('../../v4/sw.js', import.meta.url), 'utf8');
  assert.ok(h.indexOf('"phcrop.js"') > h.indexOf('"store.js"') && h.indexOf('"phcrop.js"') < h.indexOf('"bite-form.js"')); assert.ok(w.includes("'phcrop.js'"));
});
