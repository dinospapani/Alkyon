// m-tk-stock-c2b (23/12/2026, Dinos 05:56 «Ναι», brief claude/alkyon-m-tk-stock-c2-brief-2026-12-23.md v3 §c2b):
// «Για τη Βάρκα»: 📌 {t:'want'} ανά μέρος, B.tkPack.missing() (μόνο ανάγνωση) και «Φόρτωσα» (θέσεις του c2a).
// Πραγματικά store.js + syncmerge.js + tackle-core.js σε δύο «κινητά» με ψεύτικο server.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { FakeServer, device, ROOT } from './harness.mjs';

const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const OLD = src => src.replace(",'gear','stock']", ",'gear']");
function phone(srv, opt) { const d = device(srv, opt); d.load('v4/tackle-core.js'); d.B = d.ctx.AK; d.P = d.B.tkLoc; d.K = d.B.tkPack; d.S = d.B.tkStock; d.G = d.B.lureBags; return d; }
function skew(d, ms) { const R = Date; class D extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + ms); } static now() { return R.now() + ms; } } d.ctx.Date = D; }
const J = x => JSON.parse(JSON.stringify(x));
const refs = L => J(L.map(e => e.k + ':' + e.ref)).sort();
async function both(a, b) { await a.sync(); await b.sync(); await a.sync(); }
function bag(d, n, boxes) { d.G.save({ n, boxes }); return d.G.list().find(g => g.n === n).id; }
const it = (d, id) => d.store.get('tackle', id);
const M = (d, o) => d.K.missing('pl-boat', o);

test('1 · χωρίς δεδομένα: όλα άδεια, καμία εγγραφή από ανάγνωση', () => {
  const a = phone(new FakeServer());
  const R = M(a); for (const k of ['bring', 'check', 'buy', 'ok', 'free']) assert.equal(R[k].length, 0, k);
  assert.equal(a.recs('stock').length, 0); assert.deepEqual(J(a.K.techs()), []);
});

test('2 · 📌 και ενότητες: εδώ → ok, αλλού → bring, άγνωστο / παλιό → check (ποτέ ok ή αγορά)', () => {
  const a = phone(new FakeServer()), r1 = a.store.save('tackle', { type: 'rod', name: 'R1' }), r2 = a.store.save('tackle', { type: 'rod', name: 'R2' }), r3 = a.store.save('tackle', { type: 'rod', name: 'R3' }), r4 = a.store.save('tackle', { type: 'net', name: 'N' });
  for (const r of [r1, r2, r3, r4]) a.K.want('pl-boat', 'tk', r, true);
  a.P.set('tk', r1, 'pl-boat'); a.P.set('tk', r2, 'pl-home');
  a.P.set('tk', r4, 'pl-boat'); const l4 = a.recs('stock').find(x => x.id === 'loc-tk-' + r4); a.store.save('stock', Object.assign({}, l4, { at: Date.now() - 20 * 864e5 }));
  const R = M(a);
  assert.deepEqual(refs(R.ok), ['tk:' + r1]); assert.deepEqual(refs(R.bring), ['tk:' + r2]); assert.equal(R.bring[0].from, 'pl-home');
  assert.deepEqual(refs(R.check), ['tk:' + r3, 'tk:' + r4].sort()); assert.deepEqual(J(R.check.map(e => e.why)).sort(), ['old', 'unk']);
  assert.equal(R.buy.length, 0);
});

test('3 · τσάντα και κουτιά της μετρούν μία φορά· κουτί «εκτός» μένει χωριστή γραμμή', () => {
  const a = phone(new FakeServer()), g = bag(a, 'Βαθιά', ['jig', 'squid']);
  a.K.want('pl-boat', 'bag', g, true); a.K.want('pl-boat', 'box', 'jig', true); a.K.want('pl-boat', 'box', 'squid', true);
  a.P.set('bag', g, 'pl-home'); a.P.set('box', 'squid', 'pl-car');
  const R = M(a); assert.deepEqual(refs(R.bring), ['bag:' + g, 'box:squid']);
  const L = a.K.load(R.bring, 'pl-boat'); assert.ok(L.every(Boolean));
  assert.equal(a.P.of('box', 'jig').pl, 'pl-boat'); assert.equal(a.P.of('box', 'squid').pl, 'pl-boat');
  const R2 = M(a); assert.equal(R2.bring.length, 0); assert.deepEqual(refs(R2.ok), ['bag:' + g, 'box:squid']);
});

test('4 · αναλώσιμο με «τουλάχιστον 10»: 3+20 → πάρε 7 · 3+4 → πάρε 4 (λείπουν 3), μετά αγορά 3 · 3+άγνωστο → έλεγχος', () => { /* c2d-a (σχεδίαση P1, δηλωμένη αλλαγή): πρώτα «Πήρα», μετά η αγορά· ποτέ δύο κουμπιά σε μία γραμμή */
  const a = phone(new FakeServer()), g = bag(a, 'Β', ['jig']);
  a.P.set('bag', g, 'pl-boat'); a.P.set('box', 'c:home', 'pl-home');
  const id = a.store.save('tackle', { type: 'lure', name: 'Owner 4/0', qty: 23, boxId: 'jig' });
  a.S.count(it(a, id), 'jig', 3); a.S.count(it(a, id), 'c:home', 20); a.K.want('pl-boat', 'tk', id, true, 10);
  let R = M(a); assert.equal(R.bring.length, 1); assert.equal(R.bring[0].take, 7); assert.equal(R.bring[0].from, 'pl-home'); assert.equal(R.buy.length, 0);
  assert.equal(a.K.load(R.bring, 'pl-boat').length, 0, '«Φόρτωσα» δεν μετακινεί ποσότητα');
  a.S.count(it(a, id), 'c:home', 4); R = M(a);
  assert.equal(R.buy.length, 0, 'μία γραμμή σε μία ενότητα'); assert.equal(R.bring.length, 1); assert.equal(R.bring[0].take, 4); assert.equal(R.bring[0].rest, 3);
  a.S.move(it(a, id), 'c:home', 'jig', 4); R = M(a); assert.equal(R.bring.length, 0); assert.equal(R.buy.length, 1); assert.equal(R.buy[0].buyN, 3); assert.equal(R.buy[0].take, undefined);
  a.S.count(it(a, id), 'jig', 3); a.S.count(it(a, id), 'c:home', 0); a.S.count(it(a, id), '-', 5); R = M(a);
  assert.equal(R.check.length, 1); assert.equal(R.check[0].why, 'qty'); assert.equal(R.buy.length, 0, 'άγνωστο αλλού → ποτέ αγορά');
  a.S.count(it(a, id), 'jig', 12); R = M(a); assert.equal(R.ok.length, 1);
});

test('5 · δύο τσάντες · σετ χωριστά → έλεγχος, όχι «Φόρτωσα»', () => {
  const a = phone(new FakeServer()), g1 = bag(a, 'A', ['jig']), g2 = bag(a, 'B', ['jig']);
  a.P.set('bag', g1, 'pl-boat'); a.P.set('bag', g2, 'pl-home'); a.K.want('pl-boat', 'box', 'jig', true);
  const rod = a.store.save('tackle', { type: 'rod', name: 'R' }), reel = a.store.save('tackle', { type: 'reel', name: 'M' }), set = a.store.save('tackle', { type: 'set', name: 'Σετ', members: [rod, reel] });
  a.P.set('tk', rod, 'pl-boat'); a.P.set('tk', reel, 'pl-home'); a.K.want('pl-boat', 'tk', set, true);
  const R = M(a); assert.deepEqual(J(R.check.map(e => e.why)).sort(), ['split', 'two']); assert.equal(R.bring.length, 0);
  a.P.set('tk', reel, 'pl-car'); a.P.set('tk', rod, 'pl-car'); const R2 = M(a); assert.deepEqual(refs(R2.bring), ['tk:' + set]);
  a.K.load(R2.bring, 'pl-boat'); assert.equal(a.P.of('tk', set).pl, 'pl-boat', 'το σετ φορτώνεται με καλάμι + μουλινέ');
});

test('6 · τεχνική: σετ και κουτιά της μπαίνουν χωρίς 📌· techs() μόνο όσες έχουν σετ ή κουτί', () => {
  const a = phone(new FakeServer());
  a.store.save('tackle', { type: 'lure', name: 'J1', qty: 2, kind: 'jig', boxId: 'jig' });
  const s = a.store.save('tackle', { type: 'set', name: 'Jig set', techs: ['jig'] });
  const T = a.K.techs(); assert.ok(T.includes('jig')); assert.ok(!T.includes('troll'));
  const R = a.K.missing('pl-boat', { tech: ['jig'] }); assert.deepEqual(refs(R.check), ['box:jig', 'tk:' + s]);
  assert.equal(a.recs('stock').length, 0, 'καμία εγγραφή από ανάγνωση');
});

test('7 · δύο κινητά: 📌 συγχρονίζεται· ξε-📌 = tombstone που δεν ξαναζωντανεύει', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv), r = a.store.save('tackle', { type: 'rod', name: 'R' });
  a.K.want('pl-boat', 'tk', r, true); await both(a, b); assert.equal(b.K.wants('pl-boat').length, 1);
  b.K.want('pl-boat', 'tk', r, false); await both(a, b);
  for (const d of [a, b]) assert.equal(d.K.wants('pl-boat').length, 0);
  const f = a.K.free.add('pl-boat', 'Πάγος'); assert.ok(f); assert.equal(a.K.free.add('pl-boat', 'πάγος'), null, 'ίδιο'); await both(a, b);
  assert.equal(b.K.missing('pl-boat').free.length, 1);
});

test('8 · ρολόγια με διαφορά: η θέση «Φόρτωσα» από το πίσω κινητό δεν χάνεται', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv), r = a.store.save('tackle', { type: 'rod', name: 'R' });
  skew(b, -10 * 60e3); a.P.set('tk', r, 'pl-home'); a.K.want('pl-boat', 'tk', r, true); await both(a, b);
  const R = b.K.missing('pl-boat'); assert.equal(R.bring.length, 1); b.K.load(R.bring, 'pl-boat'); await both(a, b);
  for (const d of [a, b]) assert.equal(d.P.of('tk', r).pl, 'pl-boat');
});

test('9 · Αναίρεση «Φόρτωσα» είναι compare-and-set: αλλαγή από άλλο κινητό στο μεταξύ δεν σβήνεται', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv), r1 = a.store.save('tackle', { type: 'rod', name: 'R1' }), r2 = a.store.save('tackle', { type: 'rod', name: 'R2' });
  a.P.set('tk', r1, 'pl-home'); a.P.set('tk', r2, 'pl-home'); a.K.want('pl-boat', 'tk', r1, true); a.K.want('pl-boat', 'tk', r2, true); await both(a, b);
  const L = a.K.load(M(a).bring, 'pl-boat'); await both(a, b);
  b.P.set('tk', r2, 'pl-car'); await both(a, b);
  const n = a.P.undo(L); assert.equal(n, 1, 'μία άλλαξε στο μεταξύ');
  assert.equal(a.P.of('tk', r1).pl, 'pl-home'); assert.equal(a.P.of('tk', r2).pl, 'pl-car');
});

test('10 · παλιά έκδοση: δεν ξέρει το stock· οι 📌 μένουν στο νέο κινητό', async () => {
  const srv = new FakeServer(), a = phone(srv), o = device(srv, { storeSrc: OLD(SRC('v4/store.js')) }), r = a.store.save('tackle', { type: 'rod', name: 'R' });
  a.K.want('pl-boat', 'tk', r, true); a.K.free.add('pl-boat', 'VHF'); await a.sync(); await o.sync(); o.store.save('tackle', Object.assign({}, o.store.get('tackle', r), { name: 'R+' })); await o.sync(); await a.sync();
  assert.equal(a.K.wants('pl-boat').length, 2); assert.equal(M(a).check[0].n, 'R+');
});

test('11 · σβήσιμο κουτιού / μέρους / αρχειοθέτηση: καμία γραμμή-φάντασμα', () => {
  const a = phone(new FakeServer()), r = a.store.save('tackle', { type: 'rod', name: 'R' });
  a.K.want('pl-boat', 'tk', r, true); a.K.want('pl-boat', 'box', 'c:nobox', true); a.K.want('pl-boat', 'tk', 'gone', true);
  let R = M(a); assert.equal(R.check.length, 1, 'κουτί / κομμάτι που δεν υπάρχει → αγνοείται');
  const m = a.P.places.add('Μαρίνα'); a.P.set('tk', r, m); assert.equal(M(a).bring[0].from, m); a.P.places.del(m);
  R = M(a); assert.equal(R.check[0].why, 'unk', 'σβησμένο μέρος → άγνωστο');
  a.store.save('tackle', Object.assign({}, it(a, r), { archived: true }));
  R = M(a); assert.equal(R.buy.length, 1); assert.equal(R.buy[0].why, 'arch'); assert.equal(R.check.length, 0);
});

test('12 · μετονομασία κουτιού / τσάντας: η γραμμή κρατά το ίδιο κλειδί', () => {
  const a = phone(new FakeServer()), g = bag(a, 'Παλιό', ['jig']); a.K.want('pl-boat', 'bag', g, true);
  const x = a.G.list().find(y => y.id === g); a.G.save(Object.assign({}, x, { n: 'Νέο' }));
  const R = M(a); assert.equal(R.check.length, 1); assert.equal(R.check[0].n, 'Νέο'); assert.equal(R.check[0].ref, g);
});

test('13 · 📌 ανά μέρος είναι χωριστές εγγραφές· «τουλάχιστον» αλλάζει χωρίς νέα εγγραφή', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv), r = a.store.save('tackle', { type: 'lure', name: 'L', qty: 1, boxId: 'jig' });
  a.K.want('pl-home', 'tk', r, true, 5); a.K.want('pl-boat', 'tk', r, true, 2); a.K.want('pl-home', 'tk', r, true, 8);
  const W = a.recs('stock').filter(x => x.t === 'want'); assert.equal(W.length, 2); assert.equal(a.K.wantOf('pl-home', 'tk', r).min, 8);
  await both(a, b); assert.equal(b.K.wantOf('pl-home', 'tk', r).min, 8); assert.equal(b.K.wantOf('pl-boat', 'tk', r).min, 2);
});

test('14 · (agent P1) σετ χωρίς θέση: «Στο Χ ✓» γράφει καλάμι + μουλινέ και η γραμμή φεύγει από τον έλεγχο', () => {
  const a = phone(new FakeServer()), rod = a.store.save('tackle', { type: 'rod', name: 'R' }), reel = a.store.save('tackle', { type: 'reel', name: 'M' }), set = a.store.save('tackle', { type: 'set', name: 'S', members: [rod, reel] });
  a.K.want('pl-boat', 'tk', set, true); let R = M(a); assert.equal(R.check[0].why, 'unk');
  a.K.load(R.check, 'pl-boat'); R = M(a); assert.equal(R.check.length, 0); assert.deepEqual(refs(R.ok), ['tk:' + set]);
});

test('15 · (agent P1) τεχνητό 📌 χωρίς «τουλάχιστον» = το κουτί του (μία γραμμή, «Φόρτωσα» το βγάζει)', () => {
  const a = phone(new FakeServer()), id = a.store.save('tackle', { type: 'lure', name: 'L', qty: 3, boxId: 'jig' });
  a.P.set('box', 'jig', 'pl-home'); a.K.want('pl-boat', 'box', 'jig', true); a.K.want('pl-boat', 'tk', id, true);
  let R = M(a); assert.deepEqual(refs(R.bring), ['box:jig']);
  a.K.load(R.bring, 'pl-boat'); R = M(a); assert.equal(R.bring.length, 0); assert.ok(!a.recs('stock').some(x => x.id === 'loc-tk-' + id), 'ποτέ loc-tk για τεχνητό');
});

test('16 · (agent P1) κουτί μόνο με κομμάτια του stock-b δεν είναι «άδειο»', () => {
  const a = phone(new FakeServer()), id = a.store.save('tackle', { type: 'lure', name: 'L', qty: 8, boxId: 'jig' });
  a.S.count(it(a, id), 'jig', 3); a.S.count(it(a, id), 'c:spare', 5); a.P.set('box', 'c:spare', 'pl-home'); a.K.want('pl-boat', 'box', 'c:spare', true);
  const R = M(a); assert.equal(R.buy.length, 0); assert.deepEqual(refs(R.bring), ['box:c:spare']);
});

test('17 · (agent P2) σετ και κομμάτι του στη λίστα = μία γραμμή· ρολόι πίσω 10′ μετά την έξοδο ≠ «παλιά θέση»', () => {
  const a = phone(new FakeServer()), rod = a.store.save('tackle', { type: 'rod', name: 'R' }), reel = a.store.save('tackle', { type: 'reel', name: 'M' }), set = a.store.save('tackle', { type: 'set', name: 'S', members: [rod, reel] });
  a.P.set('tk', rod, 'pl-home'); a.P.set('tk', reel, 'pl-home'); a.K.want('pl-boat', 'tk', set, true); a.K.want('pl-boat', 'tk', rod, true);
  assert.deepEqual(refs(M(a).bring), ['tk:' + set]);
  a.K.load(M(a).bring, 'pl-boat'); const R = a.K.missing('pl-boat', { te: Date.now() + 10 * 60e3 }); assert.equal(R.check.length, 0); assert.equal(R.ok.length, 1);
});

test('18 · (agent P3) «Πάντα παίρνω» ίδιο κείμενο από δύο κινητά = μία εγγραφή', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv); await both(a, b);
  a.K.free.add('pl-boat', 'Πάγος'); b.K.free.add('pl-boat', 'πάγος'); await both(a, b);
  for (const d of [a, b]) assert.equal(d.K.missing('pl-boat').free.length, 1);
});

test('19 · (ChatGPT P1) πολλά μέρη: 3 Βάρκα + 4 Σπίτι + 3 Αυτοκίνητο, τουλάχιστον 10 → πάρε 4 από Σπίτι + 3 από Αυτοκίνητο', () => {
  const a = phone(new FakeServer()), id = a.store.save('tackle', { type: 'lure', name: 'L', qty: 10, boxId: 'jig' });
  a.P.set('box', 'jig', 'pl-boat'); a.P.set('box', 'c:h', 'pl-home'); a.P.set('box', 'c:c', 'pl-car');
  a.S.count(it(a, id), 'jig', 3); a.S.count(it(a, id), 'c:h', 4); a.S.count(it(a, id), 'c:c', 3); a.K.want('pl-boat', 'tk', id, true, 10);
  const R = M(a); assert.equal(R.bring.length, 1); assert.equal(R.bring[0].take, 7);
  assert.deepEqual(J(R.bring[0].src), [{ pl: 'pl-home', n: 4 }, { pl: 'pl-car', n: 3 }]);
});

test('20 · (ChatGPT P1) κουτί με «Έλεγξε» και 0 κομμάτια → έλεγχος, όχι αγορά', () => {
  const a = phone(new FakeServer()), id = a.store.save('tackle', { type: 'lure', name: 'L', qty: 3, boxId: 'jig' });
  a.P.set('box', 'jig', 'pl-boat'); a.P.set('box', 'c:h', 'pl-home'); a.S.count(it(a, id), 'jig', 3); a.K.want('pl-boat', 'tk', id, true, 10);
  const L = a.S.state(it(a, id)); const orig = a.S.state; a.B.tkStock.state = x => { const r = orig(x); r.box = Object.assign({}, r.box, { 'c:h': 0 }); r.chk = { 'c:h': 1 }; return r; };
  try { const R = M(a); assert.equal(R.buy.length, 0); assert.equal(R.check.length, 1); assert.equal(R.check[0].why, 'qty'); } finally { a.B.tkStock.state = orig; }
  assert.ok(L);
});

test('21 · (ChatGPT P1) όλα μετακινήθηκαν από το Jigging: το Jigging δεν μετρά πια ως κουτί με τεχνητά', () => {
  const a = phone(new FakeServer()), id = a.store.save('tackle', { type: 'lure', name: 'L', qty: 4, kind: 'jig', boxId: 'jig' });
  a.S.count(it(a, id), 'jig', 4); a.S.move(it(a, id), 'jig', 'troll', 4); a.P.set('box', 'jig', 'pl-boat'); a.K.want('pl-boat', 'box', 'jig', true);
  const R = M(a); assert.equal(R.ok.length, 0, 'όχι «Βάρκα ✓»'); assert.deepEqual(J(R.buy.map(e => e.why)), ['empty']);
  assert.ok(!refs(a.K.missing('pl-boat', { tech: ['jig'] }).ok).includes('box:jig'));
});
