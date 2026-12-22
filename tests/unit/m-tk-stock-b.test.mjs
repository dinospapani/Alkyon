// m-tk-stock-b (22/12/2026, Dinos 16:11 «Ναι»): ποσότητα ως γεγονότα ανά κουτί (stock t:'adj').
// Πραγματικά store.js + syncmerge.js + tackle-core.js σε δύο «κινητά» με ψεύτικο server.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { FakeServer, device, ROOT } from './harness.mjs';

const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const J = x => JSON.parse(JSON.stringify(x));
const OLD = src => src.replace(",'gear','stock']", ",'gear']");
function phone(srv, opt) { const d = device(srv, opt); d.load('v4/tackle-core.js'); d.B = d.ctx.AK; d.K = d.B.tkStock; return d; }
const it = (d, id) => d.store.get('tackle', id);
const tot = (d, id) => d.K.state(it(d, id)).total;
function lure(d, qty, boxId = 'jig') { return d.store.save('tackle', { type: 'lure', name: 'Jig 40', qty, boxId }); }

test('χωρίς γεγονότα: τίποτα δεν γράφεται, ισχύει το qty', () => {
  const a = phone(new FakeServer()), id = lure(a, 5);
  assert.equal(tot(a, id), 5); assert.equal(a.K.reconcile(), 0); assert.equal(a.recs('stock').length, 0);
});

test('−1 σε δύο κινητά ταυτόχρονα (χωρίς ίντερνετ): μετράνε και τα δύο', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv), id = lure(a, 5); await a.sync(); await b.sync();
  assert.ok(a.K.adj(it(a, id), -1)); assert.ok(b.K.adj(it(b, id), -1));
  await a.sync(); await b.sync(); await a.sync();
  for (const d of [a, b]) assert.equal(tot(d, id), 3);
  a.K.reconcile(); b.K.reconcile(); // στον browser: ο ακροατής store μετά τον συγχρονισμό
  for (const d of [a, b]) assert.equal(it(d, id).qty, 3, 'το κομμάτι κρατά το σύνολο για τα άλλα αρχεία και τις παλιές εκδόσεις');
});

test('ίδια αρχική ποσότητα από δύο κινητά μετρά ΜΙΑ φορά (8, όχι 18)', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv), id = lure(a, 10); await a.sync(); await b.sync();
  a.K.adj(it(a, id), -2); b.K.adj(it(b, id), 0) ; // και τα δύο γράφουν init-<id> = 10
  await a.sync(); await b.sync(); await a.sync();
  for (const d of [a, b]) assert.equal(tot(d, id), 8);
  assert.equal(a.recs('stock').filter(x => x.k === 'init').length, 1);
});

test('παλιά έκδοση: 30→29→30→29 μετρά δύο φορές το −1 και μία το +1 (σύνολο 29)', async () => {
  const srv = new FakeServer(), nu = phone(srv), old = device(srv, { patch: OLD }), id = lure(nu, 30);
  nu.K.adj(it(nu, id), 0); await nu.sync(); await old.sync();
  for (const q of [29, 30, 29]) { old.store.save('tackle', Object.assign({}, old.store.get('tackle', id), { qty: q })); await old.sync(); await nu.sync(); nu.K.reconcile(); await nu.sync(); await old.sync(); }
  assert.equal(tot(nu, id), 29); assert.equal(it(nu, id).qty, 29); assert.equal(it(nu, id).qtyV, 29);
  assert.deepEqual(nu.recs('stock').filter(x => x.why === 'ext').map(x => x.n).sort(), [-1, -1, 1]);
});

test('ίδια αλλαγή παλιάς έκδοσης σε δύο νέα κινητά → μία εγγραφή ext', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv), old = device(srv, { patch: OLD }), id = lure(a, 6);
  a.K.adj(it(a, id), -1); await a.sync(); await b.sync(); await old.sync();
  old.store.save('tackle', Object.assign({}, old.store.get('tackle', id), { qty: 4 })); await old.sync();
  await a.sync(); await b.sync(); a.K.reconcile(); b.K.reconcile(); await a.sync(); await b.sync(); await a.sync();
  for (const d of [a, b]) assert.equal(tot(d, id), 4);
  assert.equal(a.recs('stock').filter(x => x.why === 'ext').length, 1);
});

test('καταγραφή ψαριού που γράφει απευθείας qty−1 (bite-form) → γεγονός ext, και μετρά μαζί με −1 άλλου κινητού', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv), id = lure(a, 5);
  a.K.adj(it(a, id), -1); await a.sync(); await b.sync();                    // 4, με γεγονότα
  a.store.save('tackle', Object.assign({}, it(a, id), { qty: 3, lost: 1 })); a.K.reconcile(); // ψάρι στο Α (όπως το adjLost)
  b.K.adj(it(b, id), -1);                                                   // −1 στο Β
  await a.sync(); await b.sync(); await a.sync(); b.K.reconcile(); a.K.reconcile(); await a.sync(); await b.sync();
  for (const d of [a, b]) assert.equal(tot(d, id), 2);
});

test('κομμάτι-αντίγραφο με παλιό qtyV και χωρίς γεγονότα δεν γράφει ext', () => {
  const a = phone(new FakeServer()); const id = a.store.save('tackle', { type: 'lure', name: 'X', qty: 3, qtyV: 9 });
  assert.equal(a.K.reconcile(), 0); assert.equal(tot(a, id), 3);
  a.K.adj(it(a, id), -1); assert.equal(tot(a, id), 2, 'το πρώτο γεγονός ξεκινά από το qty');
});

test('ανά κουτί: μετακίνηση, «Μέτρησα» απορροφά ό,τι έγινε πριν σε αυτό το κουτί, ό,τι έγινε μετά μετρά', () => {
  const a = phone(new FakeServer()), id = lure(a, 6, 'jig');
  assert.ok(a.K.move(it(a, id), 'jig', 'c:boat', 2));
  assert.deepEqual(J(a.K.state(it(a, id)).box), { jig: 4, 'c:boat': 2 }); assert.equal(tot(a, id), 6);
  a.K.adj(it(a, id), -1, { box: 'c:boat' });
  const c = a.K.count(it(a, id), 'jig', 3); assert.ok(c);
  a.K.adj(it(a, id), -1, { box: 'jig' });
  assert.deepEqual(J(a.K.state(it(a, id)).box), { jig: 2, 'c:boat': 1 }); assert.equal(it(a, id).qty, 3);
});

test('ταυτόχρονες μετρήσεις στο ίδιο κουτί: κερδίζει η νεότερη· −1 μετά από αυτή μετρά', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv), id = lure(a, 10); await a.sync(); await b.sync();
  a.K.count(it(a, id), 'jig', 7); await new Promise(r => setTimeout(r, 5)); b.K.count(it(b, id), 'jig', 6); await new Promise(r => setTimeout(r, 5)); a.K.adj(it(a, id), -1);
  await a.sync(); await b.sync(); await a.sync();
  for (const d of [a, b]) assert.equal(tot(d, id), 5);
});

test('Αναίρεση: ακυρώνει το γεγονός, και σε άλλο κινητό', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv), id = lure(a, 5);
  const e = a.K.adj(it(a, id), -1); assert.equal(tot(a, id), 4);
  await a.sync(); await b.sync(); assert.ok(b.K.undo(e)); await b.sync(); await a.sync();
  for (const d of [a, b]) assert.equal(tot(d, id), 5);
});

test('αρνητικό: εσωτερικά κρατιέται, το κομμάτι δείχνει 0 και σημειώνεται «Έλεγξε»', () => {
  const a = phone(new FakeServer()), id = lure(a, 1);
  a.K.adj(it(a, id), -1); a.K.adj(it(a, id), -1);
  const s = a.K.state(it(a, id)); assert.equal(s.total, -1); assert.equal(s.neg, true); assert.equal(it(a, id).qty, 0);
});

test('παλιά έκδοση στο δεύτερο κινητό: δεν σβήνει τα γεγονότα και βλέπει το σωστό σύνολο στο qty', async () => {
  const srv = new FakeServer(), nu = phone(srv), old = device(srv, { patch: OLD }), id = lure(nu, 8);
  nu.K.adj(it(nu, id), -3); await nu.sync(); await old.sync();
  assert.equal(old.store.get('tackle', id).qty, 5);
  old.store.save('tackle', Object.assign({}, old.store.get('tackle', id), { name: 'Jig 40 Pink' })); await old.sync(); await nu.sync();
  assert.equal(nu.recs('stock').length, 2); assert.equal(tot(nu, id), 5); assert.equal(nu.K.reconcile(), 0);
});

test('ακέραιος / δεκαδικός (μέτρα νήματος) χωρίς λάθη στρογγυλοποίησης', () => {
  const a = phone(new FakeServer()); const id = a.store.save('tackle', { type: 'line', name: 'PE 1.5', qty: 300 });
  a.K.adj(it(a, id), -12.3); a.K.adj(it(a, id), -0.1); assert.equal(tot(a, id), 287.6); assert.equal(it(a, id).qty, 287.6);
});

test('πηγή: ο ακροατής store καλεί reconcile μόνο για alkyon-tackle· τίποτα στο store.js', () => {
  const C = SRC('v4/tackle-core.js');
  assert.match(C, /B\.on\('store',function\(k\)\{ if\(k!=='alkyon-tackle'\|\|recBusy\) return; setTimeout\(reconcile,0\); \}\)/);
  assert.doesNotMatch(SRC('v4/store.js'), /qtyV|'adj'/);
});
