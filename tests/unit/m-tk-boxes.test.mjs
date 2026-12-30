// m-tk-listb A+B (Dinos 29/12/2026): μικρό κουτί μέσα σε ΕΝΑ μεγάλο ή μόνο του. Πραγματικά store.js + syncmerge.js + tackle-core.js, δύο «κινητά», ψεύτικος server.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FakeServer, device } from './harness.mjs';
function phone(srv) { const d = device(srv); d.load('v4/tackle-core.js'); d.B = d.ctx.AK; d.P = d.B.tkLoc; d.G = d.B.lureBags; d.K = d.B.tkStock; return d; }
const J = x => JSON.parse(JSON.stringify(x));
const inn = (d, k) => J((d.G.tree().of[k] || []).map(id => d.G.tree().bags.find(g => g.id === id).n)).sort();
const mk = (d, n) => { const r = d.G.create(n); assert.ok(r.ok, n); return r.id; };
const st = d => J(d.recs('stock').map(({ _su, ...x }) => x).sort((a, b) => (a.id < b.id ? -1 : 1)));
async function settle(order) { for (let i = 0; i < 3; i++) for (const d of order) await d.sync(); }
async function pair() { const srv = new FakeServer(), a = phone(srv), b = phone(srv); const A = mk(a, 'A'), B = mk(a, 'B'), C = mk(a, 'C'); assert.ok(a.G.move('jig', null, A).ok); await settle([a, b]); return { srv, a, b, A, B, C }; }
/* αποτυχία της n-οστής εγγραφής stock από εδώ και πέρα */
function failAt(d, n) { const s0 = d.store.save, r0 = d.store.remove; let i = 0; const t = () => ++i === n; d.store.save = (k, o, p) => (k === 'stock' && t() ? null : s0(k, o, p)); d.store.remove = (k, id, p) => (k === 'stock' && t() ? false : r0(k, id, p)); return () => { d.store.save = s0; d.store.remove = r0; }; }

test('move: in, across, out — one big box at a time; lures, stock events and catches untouched', () => {
  const a = phone(new FakeServer()), A = mk(a, 'A'), B = mk(a, 'B');
  const id = a.store.save('tackle', { type: 'lure', kind: 'jig', name: 'J', boxId: 'jig', box: 'Jigging', qty: 5 }); a.store.save('bites', { tk: [id], species: 'x' }); a.K.move(id, 'jig', 'cast', 2);
  const keep = () => J([a.recs('tackle'), a.recs('bites'), a.recs('stock').filter(x => x.t === 'adj')]), k0 = keep();
  assert.ok(a.G.move('jig', null, A).ok); assert.deepEqual(inn(a, 'jig'), ['A']);
  assert.ok(a.G.move('jig', A, B).ok); assert.deepEqual(inn(a, 'jig'), ['B']);
  assert.ok(a.G.move('jig', B, null).ok); assert.deepEqual(inn(a, 'jig'), []);
  assert.deepEqual(keep(), k0);
  assert.equal(a.G.move('jig', A, B).err, 'changed', 'it is not in A any more'); assert.equal(a.G.move('jig', null, 'nope').err, 'gone');
});

for (const first of ['a', 'b']) test(`two phones offline, A→B and A→C (phone ${first} syncs first): same end state everywhere, visible in both, nothing chosen silently`, async () => {
  const { a, b, A, B, C } = await pair();
  assert.ok(a.G.move('jig', A, B).ok); assert.ok(b.G.move('jig', A, C).ok);
  await settle(first === 'a' ? [a, b] : [b, a]);
  assert.deepEqual(inn(a, 'jig'), ['B', 'C']); assert.deepEqual(inn(b, 'jig'), ['B', 'C']); assert.deepEqual(st(a), st(b));
  assert.ok(b.G.move('jig', C, null).ok, 'the user settles it: only in B'); await settle([b, a]); assert.deepEqual(inn(a, 'jig'), ['B']); assert.deepEqual(st(a), st(b));
});

for (const first of ['a', 'b']) test(`two phones: the same move twice, and move vs. take out (${first} first) converge`, async () => {
  let p = await pair(); p.a.G.move('jig', p.A, p.B); p.b.G.move('jig', p.A, p.B); await settle(first === 'a' ? [p.a, p.b] : [p.b, p.a]);
  assert.deepEqual([inn(p.a, 'jig'), inn(p.b, 'jig')], [['B'], ['B']]); assert.deepEqual(st(p.a), st(p.b));
  p = await pair(); p.a.G.move('jig', p.A, p.B); p.b.G.move('jig', p.A, null); await settle(first === 'a' ? [p.a, p.b] : [p.b, p.a]);
  assert.deepEqual([inn(p.a, 'jig'), inn(p.b, 'jig')], [['B'], ['B']]); assert.deepEqual(st(p.a), st(p.b));
});

test('a failed write rolls everything back; a crash in the middle leaves the box in both, never nowhere; the retry finishes it', () => {
  for (let n = 1; n <= 3; n++) { const a = phone(new FakeServer()), A = mk(a, 'A'), B = mk(a, 'B'); a.P.set('bag', A, 'pl-boat'); a.G.move('jig', null, A); const s0 = J(a.recs('stock').map(({ _u, _su, ...x }) => x)).sort((x, y) => (x.id < y.id ? -1 : 1));
    const un = failAt(a, n), r = a.G.move('jig', A, B); un(); assert.equal(r.err, 'save', 'write ' + n);
    assert.deepEqual(J(a.recs('stock').map(({ _u, _su, ...x }) => x)).sort((x, y) => (x.id < y.id ? -1 : 1)), s0); assert.ok(a.G.move('jig', A, B).ok); assert.deepEqual(inn(a, 'jig'), ['B']); }
  const a = phone(new FakeServer()), A = mk(a, 'A'), B = mk(a, 'B'); a.G.move('jig', null, A);
  a.store.save('stock', { id: 'bb-' + B + '-jig', t: 'bb', bag: B, box: 'jig', o: 0 }); /* κόπηκε μετά την πρώτη εγγραφή */
  assert.deepEqual(inn(a, 'jig'), ['A', 'B']); assert.ok(a.G.move('jig', A, B).ok); assert.deepEqual(inn(a, 'jig'), ['B']);
  const n = a.recs('stock').length, again = a.G.move('jig', A, B); assert.ok(again.ok && again.noop); assert.equal(a.recs('stock').length, n, 'idempotent');
});

test('undo: exact, also after sync; refuses (and changes nothing) when another phone touched it', async () => {
  let { a, b, A, B, C } = await pair(); let r = a.G.move('jig', A, B); await settle([a, b]); assert.equal(a.G.undo(r.tk), true); await settle([a, b]); assert.deepEqual(inn(b, 'jig'), ['A']);
  assert.equal(a.G.undo(r.tk), 'changed', 'twice');
  r = a.G.move('jig', A, B); await settle([a, b]); b.G.move('jig', B, C); await settle([b, a]); const s0 = st(a); assert.equal(a.G.undo(r.tk), 'changed'); assert.deepEqual(st(a), s0); assert.deepEqual(inn(a, 'jig'), ['C']);
  r = a.G.move('jig', C, A); b.G.move('squid', null, A); b.P.set('bag', B, 'pl-car'); await settle([b, a]); assert.equal(a.G.undo(r.tk), true, 'independent changes do not block it'); assert.deepEqual([inn(a, 'jig'), inn(a, 'squid')], [['C'], ['A']]); assert.equal(a.P.of('bag', B).pl, 'pl-car');
  r = a.G.move('jig', C, A); b.G.delU(C); await settle([b, a]); assert.equal(a.G.undo(r.tk), 'changed', 'the old big box is gone'); assert.deepEqual(inn(a, 'jig'), ['A']);
});

test('place: follows the new big box; on its own it keeps the place, its age and «loaded»; plan = what happens', () => {
  const a = phone(new FakeServer()), A = mk(a, 'A'), B = mk(a, 'B'), N = mk(a, 'N'); a.P.set('bag', A, 'pl-boat'); a.P.set('bag', B, 'pl-home'); const pl = () => a.P.of('box', 'jig');
  const go = (f, t, i) => { const p = a.G.plan('jig', f, t, i), r = a.G.move('jig', f, t, i); assert.ok(r.ok); assert.equal(pl().pl, p.pl1); return r; };
  const old = a.recs('stock').find(x => x.id === 'loc-bag-' + A); a.store.save('stock', { ...old, at: 1000, ldAt: 1000, fr: 'pl-home', le: 5 });
  go(null, A); assert.equal(pl().pl, 'pl-boat'); go(A, null); assert.equal(pl().pl, 'pl-boat'); const l = a.recs('stock').find(x => x.id === 'loc-box-jig'); assert.deepEqual([l.at, l.ldAt, l.fr, l.le, l.own], [1000, 1000, 'pl-home', 5, undefined]);
  go(null, B); assert.equal(pl().pl, 'pl-home'); assert.equal(pl().why, 'bag'); go(B, N); assert.equal(pl().pl, 'pl-home', 'big box without a place: the known one stays'); a.P.set('bag', N, 'pl-car'); assert.equal(pl().pl, 'pl-car', 'then it follows');
  a.P.set('box', 'jig', 'pl-boat'); assert.equal(pl().why, 'own'); go(N, B); assert.deepEqual([pl().pl, pl().why], ['pl-boat', 'own'], 'was outside, not confirmed: stays outside'); go(B, A, true); assert.equal(pl().why, 'bag');
});

test('old boxes in two big ones: shown, never changed by reading; leaving one keeps the other', () => {
  const a = phone(new FakeServer()); a.G.save({ n: 'A', boxes: ['jig'] }); a.G.save({ n: 'B', boxes: ['jig', 'cast'] }); const s0 = st(a), t = a.G.tree(), A = t.bags.find(g => g.n === 'A').id;
  assert.deepEqual(inn(a, 'jig'), ['A', 'B']); assert.deepEqual(st(a), s0); const r = a.G.move('jig', A, null); assert.ok(r.ok); assert.deepEqual(inn(a, 'jig'), ['B']); assert.ok(a.G.tree().bags.some(g => g.n === 'A' && !g.boxes.length), 'empty big box stays visible'); assert.equal(a.G.undo(r.tk), true); assert.deepEqual(inn(a, 'jig'), ['A', 'B']);
  assert.ok(!a.G.move('jig', A, null).err); assert.deepEqual(J(a.G.list().map(g => g.n)), ['B'], 'trip start: no empty bags, as before');
});

test('limits 12 / 20 with a reason; empty small box survives and syncs; names', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv), A = mk(a, 'A'); for (let i = 0; i < 12; i++) assert.ok(a.G.newBox('m' + i, A).ok); assert.equal(a.G.newBox('x', A).err, 'max'); assert.equal(a.G.move('jig', null, A).err, 'max'); assert.equal(a.G.tree().bags[0].boxes.length, 12);
  for (let i = 1; i < 20; i++) mk(a, 'g' + i); assert.equal(a.G.create('one more').err, 'max'); assert.equal(a.G.create('a').err, 'dup'); assert.equal(a.G.create(' ').err, 'name'); assert.equal(a.G.rename(A, 'G1').err, 'dup'); assert.ok(a.G.rename(A, 'Boat').ok);
  const e = a.G.newBox('Shore'); await settle([a, b]); assert.ok(b.G.named().some(x => x.k === e.k && x.n === 'Shore')); assert.deepEqual(inn(b, e.k), []); assert.equal(b.G.tree().bags.length, 20);
  a.G.rename(A, 'Boat box'); b.store.save('stock', { id: 'bb-' + A + '-cast', t: 'bb', bag: A, box: 'cast', o: 12 }); await settle([a, b]); assert.equal(a.G.tree().bags.find(g => g.id === A).boxes.length, 13, 'over the limit from another phone: still visible');
});

test('delete a big box: small ones stay, with their place; undo brings back box, members and place', () => {
  const a = phone(new FakeServer()), A = mk(a, 'A'); a.P.set('bag', A, 'pl-car'); a.G.move('jig', null, A); a.G.move('cast', null, A); const r = a.G.delU(A); assert.ok(r.ok); assert.deepEqual([inn(a, 'jig'), a.P.of('box', 'jig').pl, a.G.tree().bags.length], [[], 'pl-car', 0]);
  assert.equal(a.G.undo(r.tk), true); assert.deepEqual([inn(a, 'jig'), inn(a, 'cast'), a.P.of('bag', A).pl, a.P.of('box', 'jig').why], [['A'], ['A'], 'pl-car', 'bag']);
});

test('split stock: 3 here, 2 there, 5 in all; −1 and undo in the right box; zero and unknown are different', () => {
  const a = phone(new FakeServer()), id = a.store.save('tackle', { type: 'lure', name: 'L', boxId: 'jig', box: 'Jigging', qty: 5 }), it = () => a.store.get('tackle', id), n = () => J(a.K.byBox(it()).n);
  assert.deepEqual(n(), { jig: 5 }); a.K.move(id, 'jig', 'cast', 2); assert.deepEqual(n(), { jig: 3, cast: 2 }); assert.equal(it().qty, 5);
  const e = a.K.adj(id, -1, { box: a.K.realBox(it(), 'cast') }); assert.deepEqual(n(), { jig: 3, cast: 1 }); assert.equal(it().qty, 4); a.K.undo(e); assert.deepEqual(n(), { jig: 3, cast: 2 });
  a.K.move(id, 'jig', 'cast', 3); assert.deepEqual(n(), { jig: 0, cast: 5 }, 'its own box: 0, still listed'); a.K.move(id, 'cast', 'jig', 5); assert.deepEqual(n(), { jig: 5 });
  assert.deepEqual(J(a.K.byBox({ id: 'u', type: 'lure', boxId: 'jig' }).n), { jig: null }); assert.deepEqual(J(a.K.byBox({ id: 'z', type: 'lure', qty: 0 }).n), { '~': 0 });
  const o = a.store.save('tackle', { type: 'lure', name: 'Old', box: 'Jigging', qty: 4 }), oi = () => a.store.get('tackle', o); a.K.adj(o, -1); assert.deepEqual(J(a.K.byBox(oi()).n), { jig: 3 }, 'old lure with only a box name'); assert.equal(a.K.realBox(oi(), 'jig'), '-');
});

/* ===== Dot 30/12 02:47 (NO-GO στο c10da833c): αποτυχία εγγραφής ΜΕΣΑ στην Αναίρεση και μέσα στην επιστροφή ===== */
/* αποτυγχάνουν οι εγγραφές stock με αυτούς τους αύξοντες αριθμούς (ή όλες από έναν και μετά) */
function failSet(d, bad) { const s0 = d.store.save, r0 = d.store.remove; let i = 0; const t = () => (i++, typeof bad === 'function' ? bad(i) : bad.includes(i)); d.store.save = (k, o, p) => (k === 'stock' && t() ? null : s0(k, o, p)); d.store.remove = (k, id, p) => (k === 'stock' && t() ? false : r0(k, id, p)); return () => { d.store.save = s0; d.store.remove = r0; return i; }; }
const bare = d => J(d.recs('stock').map(({ _u, _su, ...x }) => x)).sort((a, b) => (a.id < b.id ? -1 : 1));
/* κουτί «εκτός» στο Α με δική του θέση → Β: η κίνηση και η Αναίρεση έχουν 3 εγγραφές (Β, Α, θέση) */
function setup() { const srv = new FakeServer(), a = phone(srv), A = mk(a, 'A'), B = mk(a, 'B'); a.P.set('bag', A, 'pl-boat'); a.P.set('bag', B, 'pl-home'); a.G.move('jig', null, A); a.P.set('box', 'jig', 'pl-car'); const s0 = bare(a); return { srv, a, A, B, s0 }; }

test('undo: every write can fail — back to «after» with the same ticket still good, or an explicit «part»; the box is never nowhere, the place never lost', () => {
  let parts = 0, clean = 0;
  for (let n = 1; n <= 3; n++) for (const more of ['once', 'from here on', 'next too']) {
    const { a, A, B, s0 } = setup(), r = a.G.move('jig', A, B, true); assert.ok(r.ok); assert.equal(r.tk.ch.length, 3); const s1 = bare(a);
    const off = failSet(a, more === 'once' ? [n] : more === 'next too' ? [n, n + 1] : i => i >= n), u = a.G.undo(r.tk); off();
    assert.ok(u === false || u === 'part', `${n} ${more}: ${u}`); assert.ok(inn(a, 'jig').length >= 1, 'never nowhere');
    if (u === false) { clean++; assert.deepEqual(bare(a), s1, 'false = nothing changed'); } else { parts++; assert.notDeepEqual(bare(a), s1); }
    assert.equal(a.G.undo(r.tk), true, 'same ticket, retry'); assert.deepEqual(bare(a), s0, 'exactly as before the move'); assert.equal(a.G.undo(r.tk), 'changed', 'used once');
  }
  assert.ok(parts && clean, 'both outcomes were exercised: ' + parts + '/' + clean);
});

test('undo A→B: put A succeeds, delete B fails, rollback fails (Dot\'s case): A+B is reported as «part», same ticket finishes; many failures in a row too', () => {
  const a = phone(new FakeServer()), A = mk(a, 'A'), B = mk(a, 'B'); a.G.move('jig', null, A); const s0 = bare(a), r = a.G.move('jig', A, B);
  for (let i = 0; i < 4; i++) { const off = failSet(a, i ? () => true : k => k >= 2); assert.equal(a.G.undo(r.tk), 'part', 'try ' + i); off(); assert.deepEqual(inn(a, 'jig'), ['A', 'B']); }
  assert.equal(a.G.undo(r.tk), true); assert.deepEqual(bare(a), s0);
});

test('move, new box, delete big box: rollback failure is reported with a ticket that puts everything back', () => {
  let part = 0; for (let n = 2; n <= 3; n++) { const { a, A, B, s0 } = setup(), off = failSet(a, i => i >= n), r = a.G.move('jig', A, B, true); off(); assert.equal(r.ok, false); assert.equal(r.err, 'part'); part++; assert.ok(inn(a, 'jig').length >= 1); assert.equal(a.P.of('box', 'jig').pl, 'pl-car', 'the place is deleted last'); const o2 = failSet(a, () => true); assert.equal(a.G.undo(r.tk), 'part', 'already halfway: never «nothing changed»'); o2(); assert.equal(a.G.undo(r.tk), true); assert.deepEqual(bare(a), s0); } assert.equal(part, 2);
  for (let n = 2; n <= 5; n++) { const a = phone(new FakeServer()), A = mk(a, 'A'); a.P.set('bag', A, 'pl-car'); a.G.move('jig', null, A); const s0 = bare(a), off = failSet(a, i => i >= n), r = a.G.delU(A), c = off(); if (r.ok) { assert.ok(c < n); continue; } assert.equal(r.err, 'part'); assert.equal(a.P.of('box', 'jig').pl, 'pl-car'); assert.equal(a.G.undo(r.tk), true); assert.deepEqual(bare(a), s0); }
  const a = phone(new FakeServer()), A = mk(a, 'A'), s0 = bare(a), off = failSet(a, i => i >= 2), r = a.G.newBox('N', A); off(); assert.equal(r.err, 'part'); assert.equal(a.G.undo(r.tk), true); assert.deepEqual(bare(a), s0);
});

for (const first of ['a', 'b']) test(`half-done undo + sync (${first} first): both phones agree; retry works after sync; an independent change is kept`, async () => {
  let { a, b, A, B, C } = await pair(), ord = first === 'a' ? [a, b] : [b, a], r = a.G.move('jig', A, B), off = failSet(a, i => i >= 2); assert.equal(a.G.undo(r.tk), 'part'); off();
  b.G.move('squid', null, C); b.P.set('bag', B, 'pl-car'); await settle(ord); assert.deepEqual([inn(a, 'jig'), inn(b, 'jig')], [['A', 'B'], ['A', 'B']]);
  assert.equal(a.G.undo(r.tk), true, 'other boxes / places do not block it'); await settle(ord); assert.deepEqual([inn(b, 'jig'), inn(b, 'squid'), b.P.of('bag', B).pl], [['A'], ['C'], 'pl-car']); assert.deepEqual(st(a), st(b));
  ({ a, b, A, B, C } = await pair()); ord = first === 'a' ? [a, b] : [b, a]; r = a.G.move('jig', A, B); await settle(ord); off = failSet(a, i => i >= 2); assert.equal(a.G.undo(r.tk), 'part'); off(); b.G.move('jig', B, C); await settle(ord);
  const s0 = st(a), w = inn(a, 'jig'); assert.ok(w.includes('C')); assert.equal(a.G.undo(r.tk), 'changed'); assert.deepEqual(st(a), s0, 'the other phone\'s move is not reversed'); assert.deepEqual(st(a), st(b));
});

for (const first of ['a', 'b']) for (const placed of [true, false]) test(`A→B vs A→on its own (${first} first, B ${placed ? 'with' : 'without'} a place): B wins on purpose; place and stock are kept`, async () => {
  const { a, b, A, B } = await pair(); a.P.set('bag', A, 'pl-boat'); if (placed) a.P.set('bag', B, 'pl-home'); const id = a.store.save('tackle', { type: 'lure', name: 'L', boxId: 'jig', box: 'Jigging', qty: 5 }); a.K.move(id, 'jig', 'cast', 2); await settle([a, b]); const ev = d => J(d.recs('stock').filter(x => x.t === 'adj').map(({ _su, ...x }) => x)).sort((x, y) => (x.id < y.id ? -1 : 1)), e0 = ev(a);
  a.G.move('jig', A, B); b.G.move('jig', A, null); await settle(first === 'a' ? [a, b] : [b, a]);
  for (const d of [a, b]) { assert.deepEqual(inn(d, 'jig'), ['B']); assert.equal(d.P.of('box', 'jig').pl, placed ? 'pl-home' : 'pl-boat'); assert.deepEqual(ev(d), e0); assert.deepEqual(J(d.K.byBox(d.store.get('tackle', id)).n), { jig: 3, cast: 2 }); } assert.deepEqual(st(a), st(b));
});

/* ===== Dot 30/12 08:33: διαγραφή άδειου μικρού κουτιού ===== */
const K = 'c:mj1abc23', L = 'loc-box-' + K, N = 'bx-' + K;
const own = d => d.recs('stock').filter(x => x.id === L || x.id === N || (x.t === 'bb' && x.box === K));
/* όπου κι αν κοπεί: ποτέ ένταξη ή θέση χωρίς όνομα */
const named = (d, m) => { const o = own(d); if (o.length) assert.ok(o.some(x => x.id === N), 'name kept with the rest: ' + m); };
/* two: παλιό κουτί σε δύο μεγάλα → 4 εγγραφές */
function dset(two) { const srv = new FakeServer(), a = phone(srv), b = phone(srv), A = mk(a, 'A'), B = mk(a, 'B'); a.G.setBoxName(K, 'Βαθιά'); a.G.move(K, null, A); a.P.set('box', K, 'pl-car'); if (two) a.store.save('stock', { id: 'bb-' + B + '-' + K, t: 'bb', bag: B, box: K, o: 0 }); assert.equal(own(a).length, two ? 4 : 3); return { srv, a, b, A, B, s0: bare(a) }; }

test('delete an empty small box: every write can fail, in the delete and in its undo; all back or an explicit «part»; same ticket finishes', () => {
  const seen = { save: 0, dpart: 0, clean: 0, upart: 0 };
  for (const two of [false, true]) for (let n = 1; n <= (two ? 4 : 3); n++) for (const from of [false, true]) {
    const bad = from ? i => i >= n : [n], m = [two, n, from].join();
    let { a, s0 } = dset(two), off = failSet(a, bad), r = a.G.delBox(K); off(); assert.equal(r.ok, false, m); named(a, m);
    if (r.err === 'save') { seen.save++; assert.deepEqual(bare(a), s0, m); assert.ok(a.G.delBox(K).ok); assert.equal(own(a).length, 0); }
    else { seen.dpart++; assert.equal(r.err, 'part'); for (let i = 0; i < 3; i++) { off = failSet(a, () => true); assert.equal(a.G.undo(r.tk), 'part'); off(); named(a, m); } assert.equal(a.G.undo(r.tk), true, m); assert.deepEqual(bare(a), s0, m); }
    ({ a, s0 } = dset(two)); r = a.G.delBox(K); assert.ok(r.ok); assert.equal(own(a).length, 0); const s1 = bare(a);
    off = failSet(a, bad); const u = a.G.undo(r.tk); off(); named(a, m);
    if (u === false) { seen.clean++; assert.deepEqual(bare(a), s1, m); } else { seen.upart++; assert.equal(u, 'part', m); assert.notDeepEqual(bare(a), s1); }
    assert.equal(a.G.undo(r.tk), true, 'same ticket ' + m); assert.deepEqual(bare(a), s0, m); assert.equal(a.G.undo(r.tk), 'changed', 'used once');
  }
  assert.ok(Object.values(seen).every(Boolean), JSON.stringify(seen));
});

test('delete is checked at the press: a lure, an archived lure or split stock that came with sync stops it, nothing is written', async () => {
  for (const kind of ['live', 'archived', 'split', 'zero']) { const { a, b, s0 } = dset(); await settle([a, b]);
    const id = b.store.save('tackle', { type: 'lure', name: 'L', qty: 5, ...(kind === 'split' || kind === 'zero' ? { boxId: 'jig', box: 'Jigging' } : { boxId: K, box: 'Βαθιά' }), ...(kind === 'archived' ? { archived: true } : {}) });
    if (kind === 'split' || kind === 'zero') { b.K.move(id, 'jig', K, 2); if (kind === 'zero') b.K.move(id, K, 'jig', 2); } await settle([b, a]);
    const s1 = bare(a), r = a.G.delBox(K); if (kind === 'zero') { assert.ok(r.ok, 'emptied again'); continue; }
    assert.deepEqual(J(r), { ok: false, err: 'full' }, kind); assert.deepEqual(bare(a), s1); assert.equal(own(a).length, 3); assert.ok(s0); }
  const { a } = dset(); assert.ok(a.G.delBox(K).ok); assert.equal(a.G.delBox(K).err, 'nobox');
});

for (const first of ['a', 'b']) test(`delete box + sync (${first} first): half-done delete / undo converge, independent changes stay, the same box changed elsewhere is not overwritten`, async () => {
  const go = async () => { const x = dset(); await settle([x.a, x.b]); x.ord = first === 'a' ? [x.a, x.b] : [x.b, x.a]; return x; };
  /* μισή διαγραφή → συγχρονισμός με ανεξάρτητη αλλαγή → ίδιο εισιτήριο */
  let { a, b, B, ord } = await go(), off = failSet(a, i => i >= 2), r = a.G.delBox(K); off(); assert.equal(r.err, 'part'); b.G.move('squid', null, B); b.P.set('bag', B, 'pl-home'); await settle(ord);
  assert.deepEqual(st(a), st(b)); named(b, 'half delete'); assert.equal(a.G.undo(r.tk), true); await settle(ord); for (const d of [a, b]) { assert.deepEqual([inn(d, K), inn(d, 'squid'), d.P.of('bag', B).pl, d.P.of('box', K).pl, d.G.boxName(K)], [['A'], ['B'], 'pl-home', 'pl-car', 'Βαθιά']); } assert.deepEqual(st(a), st(b));
  /* μισή Αναίρεση → συγχρονισμός → ίδιο εισιτήριο */
  ({ a, b, B, ord } = await go()); r = a.G.delBox(K); await settle(ord); assert.equal(own(b).length, 0); off = failSet(a, i => i >= 2); assert.equal(a.G.undo(r.tk), 'part'); off(); b.G.move('squid', null, B); await settle(ord); assert.deepEqual(st(a), st(b)); named(b, 'half undo');
  assert.equal(a.G.undo(r.tk), true); await settle(ord); for (const d of [a, b]) assert.deepEqual([inn(d, K), inn(d, 'squid'), d.P.of('box', K).pl], [['A'], ['B'], 'pl-car']); assert.deepEqual(st(a), st(b));
  /* το άλλο κινητό έβαλε το ίδιο κουτί αλλού μετά τη διαγραφή → η Αναίρεση δεν το πατά */
  ({ a, b, B, ord } = await go()); r = a.G.delBox(K); await settle(ord); b.G.setBoxName(K, 'Νέο'); b.G.move(K, null, B); await settle(ord); const s0 = st(a); assert.equal(a.G.undo(r.tk), 'changed'); assert.deepEqual(st(a), s0); assert.deepEqual(inn(a, K), ['B']);
  /* τεχνητό που μπήκε αλλού χωρίς σύνδεση, ενώ εδώ σβηνόταν: δεν χάνεται, και η Αναίρεση δουλεύει */
  ({ a, b, ord } = await go()); r = a.G.delBox(K); const id = b.store.save('tackle', { type: 'lure', name: 'L', boxId: K, box: 'Βαθιά', qty: 2 }); await settle(ord); for (const d of [a, b]) { assert.equal(d.store.get('tackle', id).boxId, K); assert.deepEqual(J(d.K.byBox(d.store.get('tackle', id)).n), { [K]: 2 }); }
  assert.equal(a.G.undo(r.tk), true); await settle(ord); assert.deepEqual([inn(b, K), own(b).length, b.store.get('tackle', id).qty], [['A'], 3, 2]); assert.deepEqual(st(a), st(b));
});

/* ===== M13.35 (Dinos 30/12 11:08 «Ναι, Α+Β+Γ»): μετονομασία, «Πρόσθεσε τεχνητό», διαγραφή κουτιού με τεχνητά (φόρμα) ===== */
/* αποτυχία εγγραφών tackle ΚΑΙ stock, με κοινό αύξοντα αριθμό· onlyMirror: το qty-αντίγραφο δεν μετρά (η αλήθεια είναι τα γεγονότα) */
function failAny(d, bad) { const s0 = d.store.save, r0 = d.store.remove; let i = 0; const t = k => (k === 'stock' || k === 'tackle') && bad(++i); d.store.save = (k, o, p) => (t(k) ? null : s0(k, o, p)); d.store.remove = (k, id, p) => (t(k) ? false : r0(k, id, p)); return () => { d.store.save = s0; d.store.remove = r0; return i; }; }
const R = 'c:mj1abc23';
/* ό,τι βλέπει ο χρήστης: κουτί, όνομα, απόθεμα ανά κουτί, σύνολο, εντάξεις, θέση, ψάρια */
const see = d => J({ t: d.recs('tackle').map(x => [x.id, x.boxId || null, x.box || null, x.techs || null, x.note || null, !!x.archived, d.K.byBox(x).n, d.K.qty(x)]).sort(), s: d.recs('stock').filter(x => x.t !== 'adj').map(({ _u, _su, ...x }) => x).sort((a, b) => (a.id < b.id ? -1 : 1)), b: d.recs('bites').map(({ _u, _su, ...x }) => x) });
const lure = (d, id, o) => d.store.save('tackle', { id, type: 'lure', kind: 'jig', name: id, techs: ['jig'], ...o });
/* Α 10 και Β 5 στο κουτί, Γ (Αρχείο, χωρίς ποσότητα) στο κουτί, Δ στο Jigging με 2 από τα 6 μέσα στο κουτί, Ε 10 στο Jigging, ψάρι με το Α */
async function world() { const srv = new FakeServer(), a = phone(srv), b = phone(srv), A = mk(a, 'A'), B = mk(a, 'B'); a.G.setBoxName(R, 'Old'); a.G.move(R, null, A); a.P.set('box', R, 'pl-car');
  lure(a, 'La', { boxId: R, box: 'Old', qty: 10 }); lure(a, 'Lb', { boxId: R, box: 'Old', qty: 5 }); lure(a, 'Lc', { boxId: R, box: 'Old', archived: true }); lure(a, 'Ld', { boxId: 'jig', box: 'Jigging', qty: 6 }); lure(a, 'Le', { boxId: 'jig', box: 'Jigging', qty: 10 }); a.K.move('Ld', 'jig', R, 2); a.K.adj('Le', 1, {}); a.K.adj('Le', -1, {});
  a.store.save('bites', { id: 'f1', tk: ['La', 'Le'], species: 'x' }); await settle([a, b]); return { srv, a, b, A, B }; }
const OPS = {
  rename: d => d.G.renameBox(R, 'New'),
  add: d => d.G.putIn(R, ['Le', 'Ld'].map(i => d.store.get('tackle', i)), 'Old', true),
  drop: d => d.G.dropAll(R, ['La', 'Lb', 'Lc'])
};
const DONE = {
  rename: d => { for (const i of ['La', 'Lb', 'Lc']) assert.equal(d.store.get('tackle', i).box, 'New'); assert.equal(d.G.boxName(R), 'New'); },
  add: d => { assert.deepEqual(J(d.K.byBox(d.store.get('tackle', 'Le')).n), { [R]: 10 }); assert.deepEqual(J(d.K.byBox(d.store.get('tackle', 'Ld')).n), { [R]: 6 }); },
  drop: d => { for (const i of ['La', 'Lb', 'Lc']) assert.equal(d.store.get('tackle', i).boxId, undefined); assert.equal(own(d).length, 0); assert.deepEqual([d.K.byBox(d.store.get('tackle', 'La')).n['~'], d.K.byBox(d.store.get('tackle', 'Ld')).n.jig], [10, 4]); }
};

for (const op of Object.keys(OPS)) test(`${op}: every write can fail (once / from there on), in the action and in its undo: «nothing changed» is literally true, else «part» and the same ticket finishes`, async () => {
  const w = await world(), s0 = see(w.a), probe = failAny(w.a, () => false), ok = OPS[op](w.a), N = probe(); assert.ok(ok.ok, op); DONE[op](w.a); const pu = failAny(w.a, () => false); assert.equal(w.a.G.undo(ok.tk), true); const U = pu(); assert.deepEqual(see(w.a), s0, 'undo is exact'); assert.equal(w.a.G.undo(ok.tk), 'changed', 'once');
  const seen = { ok: 0, save: 0, part: 0, clean: 0, upart: 0 };
  for (let n = 1; n <= N; n++) for (const on of [false, true]) { const m = `${op} write ${n} ${on}`, { a } = await world(), b0 = see(a), off = failAny(a, i => (on ? i >= n : i === n)), r = OPS[op](a); off();
    if (r.ok) { seen.ok++; DONE[op](a); continue; } /* μόνο το qty-αντίγραφο έπεσε: τα γεγονότα είναι όλα εκεί */
    if (r.err === 'save') { seen.save++; assert.deepEqual(see(a), b0, m); assert.ok(OPS[op](a).ok, 'try again ' + m); DONE[op](a); continue; }
    seen.part++; assert.equal(r.err, 'part', m); assert.ok(r.tk); for (let i = 0; i < 2; i++) { const o2 = failAny(a, () => true); assert.equal(a.G.undo(r.tk), 'part', m); o2(); } assert.equal(a.G.undo(r.tk), true, m); assert.deepEqual(see(a), b0, m); }
  for (let n = 1; n <= U; n++) for (const on of [false, true]) { const m = `${op} undo ${n} ${on}`, { a } = await world(), b0 = see(a), r = OPS[op](a), s1 = see(a), off = failAny(a, i => (on ? i >= n : i === n)), u = a.G.undo(r.tk); off();
    if (u === true) { assert.deepEqual(see(a), b0, m); continue; } if (u === false) { seen.clean++; assert.deepEqual(see(a), s1, m); } else { seen.upart++; assert.equal(u, 'part', m); }
    assert.equal(a.G.undo(r.tk), true, 'same ticket ' + m); assert.deepEqual(see(a), b0, m); }
  assert.ok(seen.save && seen.part && seen.clean && seen.upart, op + JSON.stringify(seen));
});

test('Dot\'s two cases: rename where the 2nd lure fails; add where the 2nd lure and the way back fail', async () => {
  let { a } = await world(), off = failAny(a, i => i === 3), r = a.G.renameBox(R, 'New'); off(); assert.deepEqual(J(r), { ok: false, err: 'save' }); assert.deepEqual([a.G.boxName(R), a.store.get('tackle', 'La').box, a.store.get('tackle', 'Lb').box], ['Old', 'Old', 'Old']);
  ({ a } = await world()); off = failAny(a, i => i >= 3); r = OPS.add(a); off(); assert.equal(r.err, 'part', 'not «nothing changed»'); assert.equal(a.G.undo(r.tk), true); assert.equal(a.store.get('tackle', 'Le').boxId, 'jig');
});

test('checked at the press, after sync: deleted, archived, moved lure, deleted box, new lure in the box → nothing is written', async () => {
  const cases = [['add', b => b.store.remove('tackle', 'Le'), 'stale'], ['add', b => b.store.save('tackle', { ...b.store.get('tackle', 'Le'), archived: true }), 'stale'], ['add', b => b.store.save('tackle', { ...b.store.get('tackle', 'Le'), boxId: 'cast', box: 'x' }), 'stale'],
    ['drop', b => lure(b, 'Lz', { boxId: R, box: 'Old', qty: 1 }), 'stale'], ['drop', b => b.store.remove('tackle', 'Lb'), 'stale']];
  for (const [op, chg, err] of cases) { const { a, b } = await world(), list = ['Le', 'Ld'].map(i => a.store.get('tackle', i)); chg(b); await settle([b, a]); const s0 = see(a), r = op === 'add' ? a.G.putIn(R, list, 'Old', true) : OPS[op](a); assert.deepEqual(J(r), { ok: false, err }, op); assert.deepEqual(see(a), s0); }
  const { a, b } = await world(), list = [a.store.get('tackle', 'Le')]; assert.ok(OPS.drop(b).ok); await settle([b, a]); const s0 = see(a); assert.equal(a.G.exists(R), false); assert.equal(a.G.putIn(R, list, 'Old', true).err, 'nobox'); assert.equal(a.G.renameBox(R, 'New').err, 'nobox'); assert.deepEqual(see(a), s0, 'a deleted box is not brought back');
  const w = await world(); lure(w.b, 'Lz', { boxId: R, box: 'Old', archived: true }); w.b.K.adj('Le', -1, {}); w.b.G.setBoxName(R, 'Other'); await settle([w.b, w.a]); assert.ok(w.a.G.renameBox(R, 'New').ok); assert.equal(w.a.store.get('tackle', 'Lz').box, 'New', 'rename takes the lures that are there now'); assert.ok(w.a.G.putIn(R, [w.a.store.get('tackle', 'Le')], 'Old', true).ok); assert.deepEqual(J(w.a.K.byBox(w.a.store.get('tackle', 'Le')).n), { [R]: 9 }, 'stock as it is now'); assert.equal(w.a.store.get('tackle', 'Le').box, 'New', 'name as it is now');
});

for (const first of ['a', 'b']) test(`rename / add / drop, half done or done, then sync (${first} first): 10 −1 +5 → 14, undo keeps 14, undo of the −1 → 15; both phones agree; catches untouched`, async () => {
  for (const op of ['add', 'drop']) for (const mode of ['done', 'half undo', 'half action']) { const { a, b } = await world(), m = `${op} ${mode}`, ord = first === 'a' ? [a, b] : [b, a], L = op === 'add' ? 'Le' : 'La', home = op === 'add' ? 'jig' : R, f0 = see(a).b; let r, off;
    if (mode === 'half action') { const pr = await world(), c = failAny(pr.a, () => false); OPS[op](pr.a); const N = c(); for (let n = N; n > 1; n--) { const x = await world(); off = failAny(x.a, i => i >= n); r = OPS[op](x.a); off(); if (r.err === 'part') { off = failAny(a, i => i >= n); r = OPS[op](a); off(); break; } } assert.equal(r.err, 'part', m); }
    else { r = OPS[op](a); assert.ok(r.ok); await settle(ord); if (mode === 'half undo') { off = failAny(a, i => i >= 4); assert.equal(a.G.undo(r.tk), 'part', m); off(); } }
    await settle(ord); const minus = b.K.adj(L, -1, {}); assert.ok(b.K.adj(L, 5, {})); b.store.save('tackle', { ...b.store.get('tackle', L), note: 'hers' }); await settle(ord); assert.equal(a.K.qty(a.store.get('tackle', L)), 14, m);
    assert.equal(a.G.undo(r.tk), true, m); await settle(ord); for (const d of [a, b]) { const x = d.store.get('tackle', L); assert.deepEqual([x.boxId, x.note, d.K.qty(x)], [home, 'hers', 14], m); assert.deepEqual(J(d.K.byBox(x).n), { [home]: 14 }, m); }
    b.K.undo(minus); await settle(ord); for (const d of [a, b]) assert.equal(d.K.qty(d.store.get('tackle', L)), 15, m); assert.deepEqual(see(a), see(b), m); assert.deepEqual(see(a).b, f0, 'catches'); }
  /* μισή μετονομασία → συγχρονισμός → ίδιο εισιτήριο */
  let { a, b } = await world(), ord = first === 'a' ? [a, b] : [b, a], off = failAny(a, i => i >= 3), r = a.G.renameBox(R, 'New'); off(); assert.equal(r.err, 'part'); b.K.adj('Lb', -1, {}); await settle(ord); assert.equal(a.G.undo(r.tk), true); await settle(ord); for (const d of [a, b]) assert.deepEqual([d.G.boxName(R), d.store.get('tackle', 'La').box, d.K.qty(d.store.get('tackle', 'Lb'))], ['Old', 'Old', 4]); assert.deepEqual(see(a), see(b));
  /* το ίδιο τεχνητό / όνομα άλλαξε αλλού στο μεταξύ → 'changed', τίποτα δεν πατιέται */
  for (const [op, chg] of [['add', d => d.store.save('tackle', { ...d.store.get('tackle', 'Le'), boxId: 'cast', box: 'x' })], ['drop', d => d.store.save('tackle', { ...d.store.get('tackle', 'La'), boxId: 'cast', box: 'x' })], ['rename', d => d.G.renameBox(R, 'Third')]]) { ({ a, b } = await world()); ord = first === 'a' ? [a, b] : [b, a]; r = OPS[op](a); await settle(ord); chg(b); await settle(ord); const s1 = see(a); assert.equal(a.G.undo(r.tk), 'changed', op); assert.deepEqual(see(a), s1); assert.deepEqual(see(b), s1); }
});

test('organise / select: a quantity move that fails puts everything back, or says «part» with a ticket', async () => {
  for (const all of [false, true]) { const { a } = await world(), s0 = see(a), b0 = a.store.get('tackle', 'Le'), o = { ...b0, boxId: 'cast', box: 'C', techs: ['cast'] }; a.store.save('tackle', o); const s1 = see(a), off = failAny(a, () => all), r = a.G.back([[b0, o]], []); off(); assert.equal(r.err, all ? 'part' : 'save'); if (all) { assert.deepEqual(see(a), s1); assert.equal(a.G.undo(r.tk), true); } assert.deepEqual(see(a), s0); }
  const { a } = await world(), s0 = see(a), b0 = a.store.get('tackle', 'Le'), o = { ...b0, boxId: 'cast', box: 'C' }; a.store.save('tackle', o); const id = a.K.move('Le', 'jig', 'cast', 10); assert.equal(a.G.back([[b0, o]], [id]).err, 'save'); assert.deepEqual(see(a), s0);
});

for (const first of ['a', 'b']) test(`Dot 30/12 13:03 (${first} first): a box deleted on the other phone is never brought back by rename / delete / add; a genuine draft still works`, async () => {
  const { a, b } = await world(), ord = first === 'a' ? [a, b] : [b, a], list = [a.store.get('tackle', 'Le')]; assert.ok(OPS.drop(b).ok); await settle(ord); await settle(ord); const s0 = see(a), n0 = a.recs('stock').length;
  assert.deepEqual(J([a.G.renameBox(R, 'New'), a.G.renameBox(R, 'New', { fresh: false }), a.G.dropAll(R, []), a.G.putIn(R, list, 'Old', true)]), Array(4).fill({ ok: false, err: 'nobox' }));
  assert.deepEqual(see(a), s0); assert.equal(a.recs('stock').length, n0); assert.equal(a.store.get('stock', 'bx-' + R), null); await settle(ord); assert.equal(b.G.exists(R), false); assert.deepEqual(see(b), s0);
  const D = 'c:mk2draft9', d0 = a.G.dropAll(D, [], { fresh: true }); assert.ok(d0.ok); assert.equal(a.G.undo(d0.tk), true, 'nothing was written, nothing to refuse'); assert.equal(a.G.exists(D), false);
  assert.ok(a.G.renameBox(D, 'Draft', { fresh: true }).ok); await settle(ord); assert.equal(b.G.boxName(D), 'Draft');
});
test('preflight: rename takes archived lures and leaves every quantity alone; delete refuses when an archived lure arrived, uses the quantity of this moment', async () => {
  let { a, b } = await world(); const q = d => d.recs('tackle').map(x => [x.id, d.K.qty(x), J(d.K.byBox(x).n)]).sort(), q0 = q(a); assert.ok(a.G.renameBox(R, 'New').ok); assert.equal(a.store.get('tackle', 'Lc').box, 'New'); assert.deepEqual(q(a), q0);
  ({ a, b } = await world()); lure(b, 'Lz', { boxId: R, box: 'Old', archived: true }); await settle([b, a]); const s0 = see(a); assert.equal(OPS.drop(a).err, 'stale'); assert.deepEqual(see(a), s0);
  ({ a, b } = await world()); b.K.adj('La', -1, {}); b.K.adj('La', 5, {}); await settle([b, a]); assert.ok(OPS.drop(a).ok); assert.deepEqual(J(a.K.byBox(a.store.get('tackle', 'La')).n), { '~': 14 });
});
