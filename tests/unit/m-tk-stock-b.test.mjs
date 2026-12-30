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
  for (const d of [a, b]) assert.equal(d.K.qty(it(d, id)), 3, 'η οθόνη δείχνει το σύνολο· το qty το γράφει μόνο όποιος κάνει αλλαγή (όχι «παθητικό» γράψιμο)');
  a.K.adj(it(a, id), +1); assert.equal(it(a, id).qty, 4, 'με την επόμενη αλλαγή το qty ξαναγράφεται σωστά');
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

test('agent P1: παλιό κινητό κάνει δύο αλλαγές με μερικό συγχρονισμό ανάμεσα (30→29→28) = 28, όχι 27', async () => {
  const srv = new FakeServer(), nu = phone(srv), old = device(srv, { patch: OLD }), id = lure(nu, 30);
  nu.K.adj(it(nu, id), 0); await nu.sync(); await old.sync();
  old.store.save('tackle', Object.assign({}, old.store.get('tackle', id), { qty: 29 })); await old.sync();
  await nu.sync(); nu.K.reconcile(); await nu.sync();                       // το νέο γράφει ext −1 και qty 29 / νέο qtyT
  await new Promise(r => setTimeout(r, 5));
  old.store.save('tackle', Object.assign({}, old.store.get('tackle', id), { qty: 28 })); await old.sync(); // ΠΡΙΝ φέρει το qty του νέου
  await nu.sync(); nu.K.reconcile(); await nu.sync(); await old.sync();
  assert.equal(tot(nu, id), 28); assert.equal(old.store.get('tackle', id).qty, 28);
  assert.equal(nu.recs('stock').filter(x => x.why === 'ext').length, 1, 'μία εγγραφή ext που ενημερώθηκε (−2)');
});

test('agent P2: αλλαγή πριν από το πρώτο γεγονός σε αυτό το κινητό (καταγραφή ψαριού 10→9) + −2 άλλου κινητού = 7', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv), id = lure(a, 10); await a.sync(); await b.sync();
  a.K.adj(it(a, id), -2);
  await new Promise(r => setTimeout(r, 5)); b.store.save('tackle', Object.assign({}, it(b, id), { qty: 9, lost: 1 })); // B: χωρίς qtyV, νεότερη εγγραφή
  await a.sync(); await b.sync(); await a.sync(); b.K.reconcile(); a.K.reconcile(); await b.sync(); await a.sync();
  for (const d of [a, b]) assert.equal(d.K.qty(it(d, id)), 7);
});

test('ChatGPT P1: «Μέτρησα» που δεν ήξερε μια μετακίνηση: μετρά η μετακίνηση και το κουτί σημειώνεται «Έλεγξε»', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv), id = lure(a, 10, 'jig'); a.K.adj(it(a, id), 0); await a.sync(); await b.sync();
  b.K.move(it(b, id), 'jig', 'troll', 3);                                   // Β χωρίς ίντερνετ, 10:00
  await new Promise(r => setTimeout(r, 5)); a.K.count(it(a, id), 'jig', 9);  // Α μετρά 9 στο Jigging, 10:05, χωρίς να ξέρει
  await a.sync(); await b.sync(); await a.sync();
  for (const d of [a, b]) { const s = d.K.state(it(d, id)); assert.deepEqual(J(s.box), { jig: 6, troll: 3 }); assert.equal(s.total, 9, 'όχι 12'); assert.equal(s.chk.jig, true); }
});

test('«Μέτρησα» που ήξερε τη μετακίνηση: την απορροφά, χωρίς «Έλεγξε»', () => {
  const a = phone(new FakeServer()), id = lure(a, 10, 'jig');
  a.K.move(it(a, id), 'jig', 'troll', 3); a.K.count(it(a, id), 'jig', 6);
  const s = a.K.state(it(a, id)); assert.deepEqual(J(s.box), { jig: 6, troll: 3 }); assert.deepEqual(J(s.chk), {});
});

test('δύο μετρήσεις που δεν ήξερε η μία την άλλη: «Έλεγξε»· Αναίρεση της μίας → μένει η άλλη', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv), id = lure(a, 10); a.K.adj(it(a, id), 0); await a.sync(); await b.sync();
  const c1 = a.K.count(it(a, id), 'jig', 7); await new Promise(r => setTimeout(r, 5)); b.K.count(it(b, id), 'jig', 6);
  await a.sync(); await b.sync(); await a.sync();
  let s = a.K.state(it(a, id)); assert.equal(s.total, 6); assert.equal(s.chk.jig, true);
  const sb = b.K.state(it(b, id)); assert.equal(sb.total, 6);
  b.K.undo(b.recs('stock').find(x => x.k === 'cnt' && x.n === 6).id); await b.sync(); await a.sync();
  s = a.K.state(it(a, id)); assert.equal(s.total, 7);
});

test('διαφορετική αρχική ποσότητα σε δύο κινητά (διαφορετική έκδοση του κομματιού): μετρά η νεότερη, «Έλεγξε»', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv), id = lure(a, 10); await a.sync(); await b.sync();
  await new Promise(r => setTimeout(r, 5)); b.store.save('tackle', Object.assign({}, it(b, id), { qty: 8, name: 'B' })); // παλιός τρόπος, πριν από γεγονότα
  a.K.adj(it(a, id), -1); b.K.adj(it(b, id), -1);
  await a.sync(); await b.sync(); await a.sync();
  for (const d of [a, b]) { const s = d.K.state(it(d, id)); assert.equal(s.total, 6, 'νεότερη αρχική 8, −1, −1'); assert.equal(s.chk.jig, true); }
  assert.equal(a.recs('stock').filter(x => x.k === 'init').length, 2);
});

test('η εγγραφή του κομματιού φτάνει πριν από τα γεγονότα (ή ανάποδα): κανένα ψεύτικο ext', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv), id = lure(a, 5); await a.sync(); await b.sync();
  a.K.adj(it(a, id), -2); await a.sync();
  await b.sync(); assert.equal(b.K.reconcile(), 0); assert.equal(b.recs('stock').filter(x => x.why === 'ext').length, 0);
  assert.equal(b.K.qty(it(b, id)), 3);
});

test('μετονομασία σε ένα κινητό + −1 σε άλλο: η ποσότητα μένει σωστή και με τις δύο σειρές συγχρονισμού', async () => {
  for (const first of ['a', 'b']) {
    const srv = new FakeServer(), a = phone(srv), b = phone(srv), id = lure(a, 5); a.K.adj(it(a, id), 0); await a.sync(); await b.sync();
    if (first === 'a') { a.store.save('tackle', Object.assign({}, it(a, id), { name: 'Νέο', notes: 'x' })); await new Promise(r => setTimeout(r, 5)); b.K.adj(it(b, id), -1); }
    else { b.K.adj(it(b, id), -1); await new Promise(r => setTimeout(r, 5)); a.store.save('tackle', Object.assign({}, it(a, id), { name: 'Νέο', notes: 'x' })); }
    await a.sync(); await b.sync(); await a.sync(); a.K.reconcile(); b.K.reconcile();
    for (const d of [a, b]) { assert.equal(d.K.qty(it(d, id)), 4, first); assert.equal(d.recs('stock').filter(x => x.why === 'ext').length, 0, first); }
    if (first === 'b') for (const d of [a, b]) assert.equal(it(d, id).name, 'Νέο', 'η μετονομασία που έγινε μετά μένει');
  }
});

test('−1 χωρίς κουτί από άδειο κουτί πηγαίνει στο πρώτο κουτί που έχει', () => {
  const a = phone(new FakeServer()), id = lure(a, 4, 'jig');
  a.K.move(it(a, id), 'jig', 'troll', 4); a.K.adj(it(a, id), -1);
  assert.deepEqual(J(a.K.state(it(a, id)).box), { jig: 0, troll: 3 });
});

test('ChatGPT P1: «Μέτρησα» είδε ext −1, η ίδια παλιά εγγραφή γίνεται −2 μετά → μετρά μόνο η νέα διαφορά (28)', async () => {
  const srv = new FakeServer(), nu = phone(srv), old = device(srv, { patch: OLD }), id = lure(nu, 30);
  nu.K.adj(it(nu, id), 0); await nu.sync(); await old.sync();
  old.store.save('tackle', Object.assign({}, old.store.get('tackle', id), { qty: 29 })); await old.sync();
  await nu.sync(); nu.K.reconcile(); await new Promise(r => setTimeout(r, 5));
  nu.K.count(it(nu, id), 'jig', 29); await nu.sync();
  await new Promise(r => setTimeout(r, 5)); old.store.save('tackle', Object.assign({}, old.store.get('tackle', id), { qty: 28 })); await old.sync(); // πριν δει τη μέτρηση
  await nu.sync(); nu.K.reconcile(); await nu.sync();
  assert.equal(nu.K.state(it(nu, id)).total, 28);
});

test('ChatGPT P1: δύο νέα κινητά, καταγραφή ψαριού (qty−1 απευθείας) στο καθένα με το ίδιο qtyT: 5 → 3', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv), id = lure(a, 5); a.K.adj(it(a, id), 0); await a.sync(); await b.sync();
  a.store.save('tackle', Object.assign({}, it(a, id), { qty: 4, lost: 1 })); a.K.reconcile();
  b.store.save('tackle', Object.assign({}, it(b, id), { qty: 4, lost: 1 })); b.K.reconcile();
  await a.sync(); await b.sync(); await a.sync(); a.K.reconcile(); b.K.reconcile();
  for (const d of [a, b]) assert.equal(d.K.qty(it(d, id)), 3);
  for (const d of [a, b]) assert.equal(d.recs('stock').filter(x => /^ext-/.test(x.id)).length, 0, 'η τοπική αλλαγή δεν ξαναμετριέται ως ext στο άλλο κινητό');
  assert.equal(a.recs('stock').filter(x => x.why === 'ext').length, 2);
});

test('διαφορετικό κουτί στα δύο init (ίδια ποσότητα) → «Έλεγξε»', () => {
  const a = phone(new FakeServer()), id = lure(a, 5, 'jig'), x = it(a, id);
  a.store.save('stock', { id: 'init-' + id + '-1', t: 'adj', k: 'init', tk: id, box: 'jig', n: 5, src: 1, at: 1 });
  a.store.save('stock', { id: 'init-' + id + '-2', t: 'adj', k: 'init', tk: id, box: 'troll', n: 5, src: 2, at: 1 });
  const s = a.K.state(x); assert.equal(s.total, 5); assert.equal(s.chk.troll, true);
});

const W = ms => new Promise(r => setTimeout(r, ms));
const overlay = (d, id) => { const x = it(d, id), q = Math.max(0, tot(d, id)); return Object.assign({}, x, { qty: q, qtyV: q }); };

test('agent συγχρονισμού P1: αποθήκευση από την οθόνη με παλιό qtyT δεν τρώει την επόμενη αλλαγή της παλιάς έκδοσης (28)', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv), old = device(srv, { patch: OLD });
  const id = a.store.save('tackle', { type: 'lure', name: 'J', qty: 30, boxId: 'jig' });
  a.K.adj(it(a, id), 0); await a.sync(); await b.sync(); await old.sync();
  const T0 = it(a, id).qtyT;
  // old phone -1 (30->29, qtyV 30, qtyT T0)
  old.store.save('tackle', Object.assign({}, old.store.get('tackle', id), { qty: 29 })); await old.sync();
  await a.sync(); a.K.reconcile(); await a.sync();       // ext-T0 = -1 ; a mirrors 29/29/new
  await W(5);
  // b was offline: still 30/30/T0; renames (overlay of its own ledger = 30) AFTER a's mirror => wins LWW
  b.store.save('tackle', Object.assign({}, overlay(b, id), { name: 'renamed' }));
  await b.sync(); await a.sync(); await b.sync(); await old.sync();
  // b renames again from items() overlay: qty=qtyV=29, qtyT still T0
  await W(5); b.store.save('tackle', Object.assign({}, overlay(b, id), { name: 'renamed2' }));
  await b.sync(); await a.sync(); await old.sync();
  // old phone -1 again: 29 -> 28 (qtyV 29, qtyT T0)
  await W(5); old.store.save('tackle', Object.assign({}, old.store.get('tackle', id), { qty: 28 })); await old.sync();
  await a.sync(); a.K.reconcile(); await a.sync(); await b.sync(); b.K.reconcile();
  assert.equal(tot(a, id), 28);
});

test('agent συγχρονισμού P2: επαναφορά αντιγράφου με εγγραφή παλιάς έκδοσης σε νέο κινητό δεν μετρά δύο φορές (29)', async () => {
  const srv = new FakeServer(), a = phone(srv), old = device(srv, { patch: OLD });
  const id = a.store.save('tackle', { type: 'lure', name: 'J', qty: 30, boxId: 'jig' });
  a.K.adj(it(a, id), 0); await a.sync(); await old.sync();
  old.store.save('tackle', Object.assign({}, old.store.get('tackle', id), { qty: 29 })); await old.sync();
  await a.sync(); a.K.reconcile(); await a.sync();
  const bk = { app:'alkyon', v:3, tackle: old.store.raw('tackle'), stock: a.store.raw('stock') }; // backup w/ old record
  const c = phone(srv); // fresh phone, restores backup before first sync
  c.load('v4/tackle-core.js');
  await c.B.backup.apply(JSON.parse(JSON.stringify(bk))); c.K.reconcile();
  await c.sync(); await a.sync(); await c.sync(); c.K.reconcile(); a.K.reconcile();
  assert.equal(tot(a, id), 29);
});
test('agent P1β/P2: put() δεν γράφει την ποσότητα της οθόνης· διαγραφή κουτιού βγάζει την ποσότητά του «Χωρίς κουτί»', () => {
  const v = SRC('v4/tackle-view.js');
  assert.match(v, /function put\(o,opt\)\{ var SK=[^\n]*o\.qtyT===c\.qtyT&&\+o\.qty===\+o\.qtyV/);
  /* M13.35 (30/12, δηλωμένη αλλαγή): έγινε dropAll με ελεγμένα βήματα· ποσότητες → «Χωρίς κουτί», αποτυχίες και Αναίρεση τρέχουν στο m-tk-boxes */
  assert.match(v, /r=B\.lureBags\.dropAll\(b\.k,/); assert.match(SRC('v4/tackle-core.js'), /lxM\(st,Q\[i\]\.id,k,'-'\)/);
});

test('ChatGPT γύρος 4: διαγραφή κουτιού σταματά αν αποτύχει μετακίνηση· εισαγωγή αρχείου γράφει μέτρηση· Οργάνωσε / Επιλογή → boxMoves', () => {
  const v = SRC('v4/tackle-view.js');
  assert.match(v, /if\(put\(it\)&&dif\) importCount\(it\.id,\+it\.qty\)/);
  assert.equal((v.match(/var mvI=boxMovesOr\(pairs\)/g) || []).length, 2);
  assert.match(v, /qOff=skOn&&String\(qt\.value\)\.trim\(\)===''/);
});
