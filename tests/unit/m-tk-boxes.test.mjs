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
