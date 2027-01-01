// m-tk-stock-c2d-a (23/12/2026, Dinos 15:13 «Ναι», brief claude/alkyon-m-tk-stock-c2d-brief-2026-12-23.md v3):
// αγκίστρια / αξεσουάρ: «κουτί» της ποσότητας = μέρος (γεγονότα adj με κλειδί pl:<μέρος>), «τουλάχιστον» στην Ετοιμασία,
// ext από ψάρι / άλλο κινητό, σβησμένο μέρος, «Πήρα» από πολλά μέρη με μία Αναίρεση.
// Πραγματικά store.js + syncmerge.js + tackle-core.js σε δύο «κινητά» με ψεύτικο server.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FakeServer, device } from './harness.mjs';

function phone(srv, opt) { const d = device(srv, opt); d.load('v4/tackle-core.js'); d.B = d.ctx.AK; d.P = d.B.tkLoc; d.K = d.B.tkPack; d.S = d.B.tkStock; return d; }
async function both(a, b) { await a.sync(); await b.sync(); await a.sync(); }
const it = (d, id) => d.store.get('tackle', id);
const M = (d, o) => d.K.missing('pl-boat', o);
const H = 36e5;
const hook = (d, q, n) => d.store.save('tackle', { type: 'hook', name: n || 'Owner 4/0', qty: q });
const box = (d, id) => d.S.state(it(d, id)).box;
const PB = 'pl:pl-boat', PH = 'pl:pl-home', PC = 'pl:pl-car';
const trip = (d, s, e, prof) => d.store.save('trips', { sid: 'trip-' + s, date: '2026-12-23', startMs: s, endMs: e, prof: prof || 'boat' });

test('1 · χωρίς μέρος: «τουλάχιστον 10» → «Θέλουν έλεγχο · δεν ξέρεις πού είναι», ποτέ αγορά', () => {
  const a = phone(new FakeServer()), id = hook(a, 15);
  a.K.want('pl-boat', 'tk', id, true, 10);
  const R = M(a); assert.equal(R.check.length, 1); assert.equal(R.check[0].why, 'plUnk'); assert.equal(R.check[0].unk, 15); assert.equal(R.buy.length, 0);
});

test('2 · «Όλα στη Βάρκα» = μετακίνηση από «-»· μετά ok· καμία εγγραφή loc (όχι στο Ξεφόρτωμα)', () => {
  const a = phone(new FakeServer()), id = hook(a, 15);
  a.K.want('pl-boat', 'tk', id, true, 10);
  const ids = a.S.moveMany(it(a, id), [['-', PB, 15]]); assert.equal(ids.length, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(box(a, id))), { '-': 0, [PB]: 15 });
  const R = M(a); assert.equal(R.ok.length, 1); assert.equal(R.ok[0].here, 15);
  assert.equal(a.recs('stock').filter(x => x.t === 'loc').length, 0); assert.equal(a.K.unload().length, 0);
  assert.equal(it(a, id).qty, 15, 'το σύνολο μένει');
});

test('3 · Σπίτι 10, Βάρκα 4, τουλάχιστον 10 → «πάρε 6 από το Σπίτι»· μετά «Πήρα» → ok', () => {
  const a = phone(new FakeServer()), id = hook(a, 14);
  a.S.moveMany(it(a, id), [['-', PH, 10], ['-', PB, 4]]); a.K.want('pl-boat', 'tk', id, true, 10);
  let R = M(a); assert.equal(R.bring.length, 1); const e = R.bring[0]; assert.equal(e.take, 6); assert.equal(e.from, 'pl-home'); assert.equal(e.rest, undefined); assert.equal(e.plt, 1);
  a.S.moveMany(it(a, id), [[PH, PB, 6]]); R = M(a); assert.equal(R.ok.length, 1); assert.equal(R.bring.length, 0);
});

test('4 · μικτό: Σπίτι 2, Βάρκα 4, τουλάχιστον 10 → πρώτα «πάρε 2 · λείπουν ακόμη 4», μετά αγορά 4', () => {
  const a = phone(new FakeServer()), id = hook(a, 6);
  a.S.moveMany(it(a, id), [['-', PH, 2], ['-', PB, 4]]); a.K.want('pl-boat', 'tk', id, true, 10);
  let R = M(a); assert.equal(R.bring.length, 1); assert.equal(R.bring[0].take, 2); assert.equal(R.bring[0].rest, 4); assert.equal(R.buy.length, 0);
  a.S.moveMany(it(a, id), [[PH, PB, 2]]); R = M(a); assert.equal(R.buy.length, 1); assert.equal(R.buy[0].buyN, 4); assert.equal(R.bring.length, 0);
});

test('5 · δύο πηγές: Σπίτι 3 + Αυτοκίνητο 3 → δύο γραμμές κατανομής· moveMany = μία κίνηση', () => {
  const a = phone(new FakeServer()), id = hook(a, 10);
  a.S.moveMany(it(a, id), [['-', PH, 3], ['-', PC, 3], ['-', PB, 4]]); a.K.want('pl-boat', 'tk', id, true, 10);
  const e = M(a).bring[0]; assert.equal(e.take, 6); assert.equal(e.src.length, 2);
  const ids = a.S.moveMany(it(a, id), e.src.map(x => ['pl:' + x.pl, PB, x.n])); assert.equal(ids.length, 2);
  assert.equal(box(a, id)[PB], 10); ids.slice().reverse().forEach(x => a.S.undo(x)); assert.equal(box(a, id)[PB], 4, 'μία Αναίρεση για όλα');
});

test('6 · (ChatGPT P1) moveMany: αν αποτύχει η δεύτερη, αναιρείται και η πρώτη', () => {
  const a = phone(new FakeServer()), id = hook(a, 10);
  a.S.moveMany(it(a, id), [['-', PH, 5], ['-', PC, 5]]);
  const real = a.store.saveMany; a.store.saveMany = () => null; /* δηλωμένη αλλαγή m14 (Μ13.46): όλα με μία εγγραφή, άρα η βλάβη μπαίνει στην εγγραφή· βλάβη σε κάθε βήμα: m14-integrity */
  assert.equal(a.S.moveMany(it(a, id), [[PH, PB, 5], [PC, PB, 5]]), null); a.store.saveMany = real;
  const b = box(a, id); assert.equal(b[PH], 5); assert.equal(b[PC], 5); assert.equal(b[PB] || 0, 0);
});

test('7 · τοπικό ext (καταγραφή ψαριού) με έξοδο βάρκας: −2 από τη Βάρκα', async () => {
  const a = phone(new FakeServer()), id = hook(a, 15);
  a.S.moveMany(it(a, id), [['-', PH, 10], ['-', PB, 5]]); await a.sync(); /* συγχρονισμένο κομμάτι: η αλλαγή στο κινητό είναι «τοπική» */
  const now = Date.now(); trip(a, now - 3 * H, now - H, 'boat');
  a.store.save('tackle', Object.assign({}, it(a, id), { qty: 13 })); a.S.reconcile();
  assert.equal(box(a, id)[PB], 3); assert.equal(box(a, id)[PH], 10); assert.equal(it(a, id).qty, 13);
});

test('8 · τοπικό ext χωρίς έξοδο: μόνο ένα μέρος με απόθεμα → από εκεί· δύο μέρη → «Χωρίς μέρος» → έλεγχος, ποτέ «το μεγαλύτερο»', async () => {
  const a = phone(new FakeServer()), id = hook(a, 10), id2 = hook(a, 10, 'Gamakatsu');
  a.S.moveMany(it(a, id), [['-', PH, 10]]); a.S.moveMany(it(a, id2), [['-', PH, 6], ['-', PB, 4]]); await a.sync();
  a.store.save('tackle', Object.assign({}, it(a, id), { qty: 9 })); a.S.reconcile(); assert.equal(box(a, id)[PH], 9);
  a.store.save('tackle', Object.assign({}, it(a, id2), { qty: 8 })); a.S.reconcile();
  const b = box(a, id2); assert.equal(b[PH], 6); assert.equal(b[PB], 4); assert.equal(b['-'], -2);
  a.K.want('pl-boat', 'tk', id2, true, 5); const e = M(a).check.find(x => x.ref === id2); assert.ok(e); assert.equal(e.why, 'cnt');
});

test('9 · τοπικό ext μεγαλύτερο από τη Βάρκα: −3 με Βάρκα 1 → 1 από Βάρκα + 2 «Χωρίς μέρος» (δύο γεγονότα)', async () => {
  const a = phone(new FakeServer()), id = hook(a, 6);
  a.S.moveMany(it(a, id), [['-', PB, 1], ['-', PH, 5]]); await a.sync();
  const now = Date.now(); trip(a, now - 2 * H, now - 10 * 6e4, 'boat');
  a.store.save('tackle', Object.assign({}, it(a, id), { qty: 3 })); a.S.reconcile();
  const b = box(a, id); assert.equal(b[PB], 0); assert.equal(b[PH], 5, 'όχι από το Σπίτι'); assert.equal(b['-'], -2);
});

test('10 · (agent P1) κοινό ext- από παλιά έκδοση: πάντα «Χωρίς μέρος», ίδιο σε δύο κινητά', async () => {
  const srv = new FakeServer(), a = phone(srv), c = phone(srv), old = device(srv), id = hook(a, 10);
  a.S.moveMany(it(a, id), [['-', PB, 10]]); await both(a, c); await old.sync();
  old.store.save('tackle', Object.assign({}, old.store.get('tackle', id), { qty: 8 })); await old.sync();
  await c.sync(); c.S.reconcile(); await c.sync(); await a.sync(); a.S.reconcile(); await both(a, c);
  for (const d of [a, c]) { const b = box(d, id); assert.equal(b[PB], 10); assert.equal(b['-'], -2); }
  const ex = a.recs('stock').filter(x => x.t === 'adj' && /^ext-/.test(x.id)); assert.equal(ex.length, 1); assert.equal(ex[0].box, '-');
});

test('11 · μέρος που σβήστηκε / άγνωστο: μετρά «χωρίς μέρος»· η μετακίνηση αφαιρεί από το πραγματικό κλειδί', () => {
  const a = phone(new FakeServer()), id = hook(a, 5), pl = a.P.places.add('Αποθήκη');
  a.S.moveMany(it(a, id), [['-', 'pl:' + pl, 5]]); a.K.want('pl-boat', 'tk', id, true, 5);
  assert.equal(M(a).bring[0].take, 5);
  assert.equal(a.S.plHolders(pl).length, 1); a.P.places.del(pl);
  let R = M(a); assert.equal(R.check[0].why, 'plUnk'); assert.equal(R.check[0].unk, 5);
  a.S.moveMany(it(a, id), [['pl:' + pl, PB, 5]]); R = M(a); assert.equal(R.ok.length, 1); assert.equal(box(a, id)['pl:' + pl], 0);
});

test('12 · αλλαγή τύπου: τεχνητό με κλειδί μέρους = χωρίς κουτί, ποτέ φάντασμα κουτί', () => {
  const a = phone(new FakeServer()), id = hook(a, 5);
  a.S.moveMany(it(a, id), [['-', PB, 5]]);
  a.store.save('tackle', Object.assign({}, it(a, id), { type: 'lure', boxId: 'jig' })); a.K.want('pl-boat', 'tk', id, true, 3);
  const R = M(a); assert.equal(R.check.length, 1); assert.equal(R.check[0].why, 'qty'); assert.equal(R.check[0].unk, 5, 'το κλειδί μέρους μετρά «χωρίς κουτί»');
  a.K.want('pl-boat', 'box', 'jig', true); assert.ok(!M(a).check.concat(M(a).bring).some(e => e.k === 'box' && /^pl:/.test(e.ref)), 'κανένα φάντασμα κουτί');
});

test('13 · hereOf = όσα είναι εκεί (βάση της προεπιλογής «τουλάχιστον»· το όριο 10 το ελέγχει η ενότητα browser)', () => {
  const a = phone(new FakeServer()), id = hook(a, 30);
  assert.equal(a.K.hereOf(it(a, id), 'pl-boat'), 0);
  a.S.moveMany(it(a, id), [['-', PB, 25], ['-', PH, 5]]); assert.equal(a.K.hereOf(it(a, id), 'pl-boat'), 25);
});

test('14 · δύο κινητά: μετακίνηση στο Α + μέτρηση στο Β του ίδιου μέρους δεν χάνονται', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv), id = hook(a, 10);
  a.S.moveMany(it(a, id), [['-', PH, 10]]); await both(a, b);
  a.S.moveMany(it(a, id), [[PH, PB, 4]]); b.S.count(it(b, id), PH, 9); await both(a, b);
  for (const d of [a, b]) { const x = box(d, id); assert.equal(x[PB], 4); assert.equal(x[PH], 5, 'η μέτρηση 9 + η μετακίνηση −4 που δεν ήξερε'); assert.equal(it(d, id).qty, 9); }
});

test('15 · χωρίς αγκίστρια με ποσότητα: ίδια Ετοιμασία με σήμερα (κανένα νέο πεδίο)', () => {
  const a = phone(new FakeServer()); hook(a, null);
  const R = M(a); assert.deepEqual([R.bring.length, R.check.length, R.buy.length, R.ok.length], [0, 0, 0, 0]);
});

test('16 · (agent P1) έξοδος βάρκας αλλά η Βάρκα είχε 0: −2 από το μόνο μέρος με απόθεμα (Σπίτι), όχι «Χωρίς μέρος»', async () => {
  const a = phone(new FakeServer()), id = hook(a, 10);
  a.S.moveMany(it(a, id), [['-', PH, 10]]); await a.sync();
  const now = Date.now(); trip(a, now - 3 * H, now - H, 'boat');
  a.store.save('tackle', Object.assign({}, it(a, id), { qty: 8 })); a.S.reconcile();
  const b = box(a, id); assert.equal(b[PH], 8); assert.equal(b['-'] || 0, 0);
});

test('17 · (agent P1) adj(−3) με έξοδο βάρκας, Βάρκα 1, Σπίτι 5 → δύο γεγονότα: Βάρκα 0 + «Χωρίς μέρος» −2', () => {
  const a = phone(new FakeServer()), id = hook(a, 6);
  a.S.moveMany(it(a, id), [['-', PB, 1], ['-', PH, 5]]);
  const now = Date.now(); trip(a, now - 2 * H, now - 6e4, 'boat');
  const n0 = a.recs('stock').filter(x => x.t === 'adj').length; assert.ok(a.S.adj(it(a, id), -3));
  const b = box(a, id); assert.equal(b[PB], 0); assert.equal(b[PH], 5); assert.equal(b['-'], -2);
  assert.equal(a.recs('stock').filter(x => x.t === 'adj').length - n0, 2);
});

test('18 · (agent P2) αγκίστρι με 📌 που έχασε την ποσότητα: όχι «Για αγορά»', () => {
  const a = phone(new FakeServer()), id = hook(a, 5);
  a.K.want('pl-boat', 'tk', id, true, 3); const x = Object.assign({}, it(a, id)); delete x.qty; delete x.qtyV; a.store.save('tackle', x);
  assert.equal(M(a).buy.length, 0);
});

test('19 · (agent P1) κοινό ext- σε δύο κινητά με μέτρηση στο ενδιάμεσο: ίδιο ledger, ένα ext-', async () => {
  const srv = new FakeServer(), a = phone(srv), c = phone(srv), old = device(srv), id = hook(a, 10);
  a.S.moveMany(it(a, id), [['-', PB, 10]]); await both(a, c); await old.sync();
  old.store.save('tackle', Object.assign({}, old.store.get('tackle', id), { qty: 7 })); await old.sync();
  await c.sync(); c.S.reconcile(); c.S.count(it(c, id), PB, 9); await c.sync(); await a.sync(); a.S.reconcile(); await both(a, c);
  assert.deepEqual(JSON.parse(JSON.stringify(box(a, id))), JSON.parse(JSON.stringify(box(c, id))));
  assert.equal(a.recs('stock').filter(x => x.t === 'adj' && /^ext-/.test(x.id)).length, 1);
});

test('20 · αλλαγή τύπου τεχνητό → αγκίστρι: τα κουτιά του μετρούν «χωρίς μέρος» → «Θέλουν έλεγχο»', () => {
  const a = phone(new FakeServer()), id = a.store.save('tackle', { type: 'lure', name: 'X', qty: 4, boxId: 'jig' });
  a.S.count(it(a, id), 'jig', 4); a.store.save('tackle', Object.assign({}, it(a, id), { type: 'hook' })); a.K.want('pl-boat', 'tk', id, true, 2);
  const e = M(a).check[0]; assert.equal(e.why, 'plUnk'); assert.equal(e.unk, 4);
});

test('21 · (ChatGPT P1) moveMany με αποτυχία στη 2η → αναίρεση της 1ης· μετά από συγχρονισμό ίδιο και αμετάβλητο ledger στα δύο κινητά', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv), id = hook(a, 10);
  a.S.moveMany(it(a, id), [['-', PH, 5], ['-', PC, 5]]); await both(a, b);
  const before = JSON.stringify(box(b, id));
  const real = a.store.saveMany; a.store.saveMany = () => null; /* δηλωμένη αλλαγή m14 (Μ13.46): όλα με μία εγγραφή, άρα η βλάβη μπαίνει στην εγγραφή· βλάβη σε κάθε βήμα: m14-integrity */
  assert.equal(a.S.moveMany(it(a, id), [[PH, PB, 5], [PC, PB, 5]]), null); a.store.saveMany = real;
  await both(a, b); await both(a, b);
  for (const d of [a, b]) { assert.equal(JSON.stringify(box(d, id)), before); assert.equal(it(d, id).qty, 10); }
});

test('22 · (ChatGPT P1) τοπικό ext σε δύο γεγονότα: το άλλο κινητό δεν το ξαναγράφει ως κοινό ext-, και με μέτρηση στο ενδιάμεσο', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv), id = hook(a, 6);
  a.S.moveMany(it(a, id), [['-', PB, 1], ['-', PH, 5]]); await both(a, b);
  const now = Date.now(); trip(a, now - 2 * H, now - 6e4, 'boat');
  a.store.save('tackle', Object.assign({}, it(a, id), { qty: 3 })); a.S.reconcile();
  await b.sync(); b.S.reconcile(); b.S.count(it(b, id), PH, 5); await both(a, b); a.S.reconcile(); b.S.reconcile(); await both(a, b); await both(a, b);
  for (const d of [a, b]) { const x = box(d, id); assert.equal(x[PB], 0); assert.equal(x[PH], 5); assert.equal(x['-'], -2); assert.equal(it(d, id).qty, 3); }
  assert.equal(a.recs('stock').filter(x => x.t === 'adj' && /^ext-/.test(x.id)).length, 0, 'κανένα κοινό ext-');
});

const J = x => JSON.parse(JSON.stringify(x));
/* ===== m-tk-stock-c2d-b: τεχνικές από Σχέδιο / τελευταία έξοδο ===== */
const D = 864e5;
function techSets(d) { d.store.save('tackle', { type: 'set', name: 'Egi', techs: ['squid'], members: [] }); d.store.save('tackle', { type: 'set', name: 'Slow', techs: ['vert'], members: [] }); }
function plans(d, list) { d.B.plans = { get: date => list.find(p => p.date === date) || null }; }
const ymd = ms => { const x = new Date(ms); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
const tripL = (d, s, e, prof, lure) => d.store.save('trips', { sid: 'trip-' + s, date: ymd(s), startMs: s, endMs: e, prof, lure });

test('23 · (b) σχέδιο για αύριο με τεχνική κερδίζει την τελευταία έξοδο· σχέδιο που ξεκίνησε / πέρασε η ώρα του δεν μετρά', () => {
  const a = phone(new FakeServer()); techSets(a); const now = Date.now();
  tripL(a, now - 5 * H, now - 3 * H, 'boat', { tech: 'vert' });
  plans(a, [{ date: ymd(now + D), prof: 'boat', dep: now + D, gear: { tech: 'squid' } }]);
  let A = a.K.techAuto('pl-boat'); assert.equal(A.src, 'plan'); assert.deepEqual(J(A.techs), ['squid']); assert.equal(A.day, 1);
  plans(a, [{ date: ymd(now + D), prof: 'boat', dep: now + D, st: 'started', gear: { tech: 'squid' } }, { date: ymd(now), prof: 'boat', dep: now - H, gear: { tech: 'squid' } }]);
  A = a.K.techAuto('pl-boat'); assert.equal(A.src, 'trip'); assert.deepEqual(J(A.techs), ['vert']);
});

test('24 · (b) έξοδος: techs αν δεν είναι άδειο, αλλιώς tech· ως 14 ημέρες· χειροκίνητη και έξοδος ακτής δεν μετρούν για τη Βάρκα', () => {
  const a = phone(new FakeServer()); techSets(a); const now = Date.now();
  tripL(a, now - 15 * D, now - 15 * D + H, 'boat', { tech: 'squid' }); assert.equal(a.K.techAuto('pl-boat').src, '', '15 ημέρες: όχι');
  tripL(a, now - 2 * D, now - 2 * D + H, 'boat', { tech: 'vert', techs: [] }); assert.deepEqual(J(a.K.techAuto('pl-boat').techs), ['vert']);
  tripL(a, now - D, now - D + H, 'shore', { tech: 'squid' }); assert.deepEqual(J(a.K.techAuto('pl-boat').techs), ['vert'], 'ακτή όχι για Βάρκα');
  assert.deepEqual(J(a.K.techAuto('pl-car').techs), ['squid'], 'για άλλο μέρος ο πιο πρόσφατος');
  a.store.save('trips', { sid: 'man', manual: 1, date: ymd(now), startMs: now - 2 * H, endMs: now - H, prof: 'boat', lure: { tech: 'squid' } }); assert.deepEqual(J(a.K.techAuto('pl-boat').techs), ['vert']);
});

test('25 · (b) μόνο τεχνικές με σετ ή κουτί, έως 2· το bottom αγνοείται', () => {
  const a = phone(new FakeServer()); techSets(a); const now = Date.now();
  tripL(a, now - 3 * H, now - H, 'boat', { tech: 'bottom', techs: ['bottom', 'troll', 'squid', 'vert'] });
  assert.deepEqual(J(a.K.techAuto('pl-boat').techs), ['squid', 'vert']);
  assert.equal(a.K.lastTrip('pl-boat').sid, 'trip-' + (now - 3 * H));
});

test('26 · (b, ψαράς P2) ενεργή έξοδος: πηγή η τρέχουσα έξοδος, όχι η προηγούμενη', () => {
  const a = phone(new FakeServer()); techSets(a); const now = Date.now();
  tripL(a, now - 2 * D, now - 2 * D + H, 'boat', { tech: 'vert' });
  a.B.trip = { active: () => true, state: () => ({ active: true, prof: 'boat', lure: { tech: 'squid' } }) };
  const A = a.K.techAuto('pl-boat'); assert.equal(A.src, 'now'); assert.deepEqual(J(A.techs), ['squid']);
});

test('27 · (b, agent P2) σημερινό σχέδιο χωρίς τεχνική δεν κρύβει το αυριανό με τεχνική· plansNow = όλα τα ενεργά', () => {
  const a = phone(new FakeServer()); techSets(a); const now = Date.now();
  plans(a, [{ date: ymd(now), prof: 'boat', dep: now + H, gear: {} }, { date: ymd(now + D), prof: 'boat', dep: now + D, gear: { tech: 'vert' } }]);
  const A = a.K.techAuto('pl-boat'); assert.equal(A.src, 'plan'); assert.equal(A.day, 1); assert.deepEqual(J(A.techs), ['vert']);
  assert.deepEqual(J(a.K.plansNow('pl-boat')), [ymd(now), ymd(now + D)]);
  plans(a, [{ date: ymd(now), prof: 'shore', dep: now + H, gear: { tech: 'squid' } }]); assert.equal(a.K.techAuto('pl-boat').src, '', 'σχέδιο ακτής όχι για Βάρκα');
});

test('28 · (b, ChatGPT P2) ενεργή έξοδος από ακτή δεν ορίζει την Ετοιμασία της Βάρκας', () => {
  const a = phone(new FakeServer()); techSets(a); const now = Date.now();
  tripL(a, now - 2 * D, now - 2 * D + H, 'boat', { tech: 'vert' });
  a.B.trip = { active: () => true, state: () => ({ active: true, prof: 'shore', lure: { tech: 'squid' } }) };
  const A = a.K.techAuto('pl-boat'); assert.equal(A.src, 'trip'); assert.deepEqual(J(A.techs), ['vert']);
  assert.equal(a.K.techAuto('pl-car').src, 'now');
});
