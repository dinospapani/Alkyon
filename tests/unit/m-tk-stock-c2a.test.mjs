// m-tk-stock-c2a (23/12/2026, Dinos 00:46 «Ναι», brief claude/alkyon-m-tk-stock-c2-brief-2026-12-23.md v3):
// «📍 Πού είναι»: σημεία {t:'place'} και θέσεις {t:'loc'} ως εγγραφές stock (LWW ανά εγγραφή, χωρίς σύγκριση ρολογιών ανάμεσα σε εγγραφές).
// Πραγματικά store.js + syncmerge.js + tackle-core.js σε δύο «κινητά» με ψεύτικο server.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { FakeServer, device, ROOT } from './harness.mjs';

const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const OLD = src => src.replace(",'gear','stock']", ",'gear']");
function phone(srv, opt) { const d = device(srv, opt); d.load('v4/tackle-core.js'); d.B = d.ctx.AK; d.P = d.B.tkLoc; d.G = d.B.lureBags; return d; }
/* ρολόι κινητού με διαφορά (ms): ό,τι διαβάζει Date.now() μέσα στο «κινητό» */
function skew(d, ms) { const R = Date; class D extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + ms); } static now() { return R.now() + ms; } } d.ctx.Date = D; }
const J = x => JSON.parse(JSON.stringify(x));
const pl = (d, k, ref) => d.P.of(k, ref).pl;
async function both(a, b) { await a.sync(); await b.sync(); await a.sync(); }
function bag(d, n, boxes) { d.G.save({ n, boxes }); return d.G.list().find(g => g.n === n).id; }

test('1 · σημεία: τα 3 βασικά δεν γράφονται στην ανάγνωση· μετονομασία, έως 2 δικά, σβήσιμο → θέσεις «άγνωστη»', () => {
  const a = phone(new FakeServer());
  assert.deepEqual(J(a.P.places.list().map(p => p.id)), ['pl-boat', 'pl-home', 'pl-car']);
  assert.equal(a.recs('stock').length, 0, 'καμία εγγραφή από ανάγνωση');
  assert.ok(a.P.places.rename('pl-boat', 'Αλκυόνη')); assert.equal(a.P.places.name('pl-boat'), 'Αλκυόνη');
  const m1 = a.P.places.add('Αποθήκη μαρίνας'), m2 = a.P.places.add('Εξοχικό');
  assert.ok(m1 && m2); assert.equal(a.P.places.add('Τρίτο'), null, 'όριο 2'); assert.equal(a.P.places.add('σπίτι'), null, 'ίδιο όνομα');
  assert.equal(a.P.places.del('pl-home'), false, 'τα βασικά δεν σβήνονται');
  const rod = a.store.save('tackle', { type: 'rod', name: 'Ράβδος' }); a.P.set('tk', rod, m1);
  assert.equal(pl(a, 'tk', rod), m1); assert.ok(a.P.places.del(m1));
  assert.equal(pl(a, 'tk', rod), null, 'σημείο που σβήστηκε → άγνωστη'); assert.ok(a.recs('stock').some(x => x.t === 'loc'), 'καμία αλυσίδα σβησιμάτων');
});

test('2 · δύο κινητά: θέση μεγάλου κομματιού συγχρονίζεται, η τελευταία αλλαγή κερδίζει', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv), rod = a.store.save('tackle', { type: 'rod', name: 'R' });
  a.P.set('tk', rod, 'pl-home'); await both(a, b); assert.equal(pl(b, 'tk', rod), 'pl-home');
  b.P.set('tk', rod, 'pl-boat'); await both(a, b);
  for (const d of [a, b]) { assert.equal(pl(d, 'tk', rod), 'pl-boat'); assert.equal(d.recs('stock').filter(x => x.t === 'loc').length, 1); }
});

test('3 · κουτί σε τσάντα: ακολουθεί την τσάντα· άλλο σημείο = «εκτός τσάντας»· η τσάντα που φορτώνεται δεν το παίρνει μαζί', () => {
  const a = phone(new FakeServer()), g = bag(a, 'Βαθιά', ['jig', 'squid']);
  a.P.set('bag', g, 'pl-home'); assert.equal(pl(a, 'box', 'jig'), 'pl-home'); assert.equal(a.P.of('box', 'jig').why, 'bag');
  a.P.set('box', 'jig', 'pl-car'); assert.equal(a.P.of('box', 'jig').why, 'own');
  a.P.set('bag', g, 'pl-boat');
  assert.equal(pl(a, 'box', 'jig'), 'pl-car', 'το Jigging έμεινε έξω'); assert.equal(pl(a, 'box', 'squid'), 'pl-boat');
  a.P.set('box', 'jig', 'pl-boat'); /* ChatGPT P1: ίδιο σημείο με την τσάντα ΔΕΝ σβήνει το «εκτός» */
  assert.equal(a.P.of('box', 'jig').why, 'own'); a.P.set('bag', g, 'pl-home'); assert.equal(pl(a, 'box', 'jig'), 'pl-boat');
  const atBag = a.recs('stock').find(x => x.id === 'loc-bag-' + g).at; a.P.set('box', 'squid', 'pl-home');
  assert.equal(a.recs('stock').find(x => x.id === 'loc-bag-' + g).at, atBag, 'επιβεβαίωση κουτιού δεν ανανεώνει την τσάντα'); assert.equal(a.P.of('box', 'squid').why, 'bag');
  a.P.clear('box', 'jig'); assert.equal(pl(a, 'box', 'jig'), 'pl-home', '«Ξανά στην τσάντα» = ρητό');
});

test('4 · κουτί σε δύο τσάντες με άλλη θέση → «δύο» (άγνωστο, όχι η νεότερη)', () => {
  const a = phone(new FakeServer()), g1 = bag(a, 'A', ['jig']), g2 = bag(a, 'B', ['jig']);
  a.P.set('bag', g1, 'pl-boat'); a.P.set('bag', g2, 'pl-home');
  const o = a.P.of('box', 'jig'); assert.equal(o.pl, null); assert.equal(o.why, 'two'); assert.equal(o.bags.length, 2);
  a.P.set('bag', g2, 'pl-boat'); assert.equal(pl(a, 'box', 'jig'), 'pl-boat');
  const g3 = bag(a, 'C', ['jig']); assert.equal(a.P.of('box', 'jig').why, 'two', 'τρίτη τσάντα χωρίς θέση → θέλει επιβεβαίωση (ChatGPT P2)');
});

test('5 · ρολόγια με διαφορά: «εκτός τσάντας» και φόρτωση τσάντας δίνουν το ίδιο αποτέλεσμα όποια σειρά κι αν έρθουν', async () => {
  for (const ms of [-10 * 60e3, 10 * 60e3]) {
    const srv = new FakeServer(), a = phone(srv), b = phone(srv); skew(b, ms); const g = bag(a, 'Βαθιά', ['jig']); await both(a, b);
    a.P.set('box', 'jig', 'pl-home'); /* χωρίς θέση τσάντας: δική του */
    b.P.set('bag', g, 'pl-boat'); await both(a, b);
    for (const d of [a, b]) assert.equal(pl(d, 'box', 'jig'), 'pl-boat', 'χωρίς own ακολουθεί την τσάντα');
    a.P.set('box', 'jig', 'pl-car'); b.P.set('bag', g, 'pl-home'); await both(a, b);
    for (const d of [a, b]) { assert.equal(pl(d, 'box', 'jig'), 'pl-car', 'own κερδίζει, ανεξάρτητα από ρολόι'); assert.equal(pl(d, 'bag', g), 'pl-home'); }
  }
});

test('6 · Αναίρεση = compare-and-set: δεν πατά αλλαγή άλλου κινητού· χωρίς προηγούμενη θέση → σβήνει, και ξαναγράφεται μετά', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv), rod = a.store.save('tackle', { type: 'rod', name: 'R' });
  a.P.set('tk', rod, 'pl-home'); await both(a, b);
  const u = a.P.set('tk', rod, 'pl-boat'); await both(a, b);
  b.P.set('tk', rod, 'pl-car'); await both(a, b);
  assert.equal(a.P.undo(u), 1, 'μία άλλαξε αλλού'); await both(a, b);
  for (const d of [a, b]) assert.equal(pl(d, 'tk', rod), 'pl-car');
  const reel = a.store.save('tackle', { type: 'reel', name: 'M' }), u2 = a.P.set('tk', reel, 'pl-boat');
  assert.equal(a.P.undo(u2), 0); assert.equal(pl(a, 'tk', reel), null); await both(a, b); assert.equal(pl(b, 'tk', reel), null);
  a.P.set('tk', reel, 'pl-home'); await both(a, b);
  for (const d of [a, b]) assert.equal(pl(d, 'tk', reel), 'pl-home', 'μετά από tombstone ξαναγράφεται');
  const u3 = a.P.set('tk', rod, 'pl-home'); assert.equal(a.P.undo(u3), 0); assert.equal(pl(a, 'tk', rod), 'pl-car', 'επαναφορά της προηγούμενης');
});

test('7 · σετ: θέση από καλάμι + μουλινέ· διαφορετικά → «χωριστά»', () => {
  const a = phone(new FakeServer()), rod = a.store.save('tackle', { type: 'rod', name: 'R' }), reel = a.store.save('tackle', { type: 'reel', name: 'M' }), line = a.store.save('tackle', { type: 'line', name: 'PE' });
  const set = a.store.save('tackle', { type: 'set', name: 'Σετ', members: [rod, reel, line] });
  assert.equal(a.P.of('tk', set).why, 'none');
  a.P.set('tk', rod, 'pl-boat'); assert.equal(a.P.of('tk', set).why, 'none', 'ένα γνωστό, ένα άγνωστο: όχι «χωριστά»');
  a.P.set('tk', reel, 'pl-boat'); assert.equal(pl(a, 'tk', set), 'pl-boat'); assert.equal(a.P.of('tk', set).why, 'set');
  a.P.set('tk', reel, 'pl-home'); assert.equal(a.P.of('tk', set).why, 'split');
});

test('8 · παλιά έκδοση (χωρίς stock): αγνοεί σημεία και θέσεις, δεν τα σβήνει· νέο κινητό τα βλέπει', async () => {
  const srv = new FakeServer(), a = phone(srv), old = phone(srv, { patch: OLD }), rod = a.store.save('tackle', { type: 'rod', name: 'R' });
  a.P.places.add('Μαρίνα'); a.P.set('tk', rod, 'pl-boat'); await a.sync(); await old.sync(); await old.sync(); await a.sync();
  const c = phone(srv); await c.sync(); assert.equal(pl(c, 'tk', rod), 'pl-boat'); assert.ok(c.P.places.list().some(p => p.n === 'Μαρίνα'));
  assert.equal(old.tombs().filter(t => t.k === 'stock').length, 0);
});

test('9 · παλιό κινητό μετακινεί κουτί σε άλλη τσάντα (μόνο bb): το κουτί ακολουθεί τη νέα τσάντα· σβήσιμο τσάντας → δική του θέση', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv); const g1 = bag(a, 'A', ['jig']), g2 = bag(a, 'B', ['squid']);
  a.P.set('bag', g1, 'pl-home'); a.P.set('bag', g2, 'pl-boat'); await both(a, b);
  b.G.save({ id: g1, n: 'A', boxes: ['squid'] }); b.G.save({ id: g2, n: 'B', boxes: ['squid', 'jig'] }); await both(a, b);
  assert.equal(pl(a, 'box', 'jig'), 'pl-boat');
  a.P.set('box', 'squid', 'pl-car'); a.G.del(g2); await both(a, b);
  for (const d of [a, b]) { assert.equal(pl(d, 'box', 'jig'), null, 'καμία τσάντα, καμία δική του θέση'); assert.equal(pl(d, 'box', 'squid'), 'pl-car', '«εκτός τσάντας» μένει όσο είναι ακόμη στην Α'); }
});

test('10 · αντίγραφο ασφαλείας: σημεία και θέσεις μέσα (stock) και επιστρέφουν', async () => {
  const a = phone(new FakeServer()), rod = a.store.save('tackle', { type: 'rod', name: 'R' }); a.P.places.rename('pl-car', 'Τζιπ'); a.P.set('tk', rod, 'pl-car');
  const bk = J(await a.B.backup.build()); assert.ok(bk.stock.some(x => x.t === 'loc')); assert.ok(bk.stock.some(x => x.t === 'place'));
  const b = phone(new FakeServer()); b.store.save('tackle', { id: rod, type: 'rod', name: 'R' }); await b.B.backup.apply(bk);
  assert.equal(pl(b, 'tk', rod), 'pl-car'); assert.equal(b.P.places.name('pl-car'), 'Τζιπ');
});

test('11 · δύο κινητά μετονομάζουν το ίδιο βασικό σημείο: κανονικό _u, ένα όνομα κερδίζει και στα δύο', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv);
  a.P.places.rename('pl-boat', 'Α1'); await both(a, b); b.P.places.rename('pl-boat', 'Β1'); await both(a, b);
  assert.equal(a.P.places.name('pl-boat'), 'Β1'); assert.equal(b.P.places.name('pl-boat'), 'Β1');
  assert.ok((+a.recs('stock').find(x => x.id === 'pl-boat')._u) > 1, 'όχι _u=1');
});

test('12 · ορφανά: σβήσιμο κουτιού παίρνει και τη θέση του (Αναίρεση τη φέρνει)· σβησμένη τσάντα / κομμάτι δεν μετράνε στο any()', () => {
  const a = phone(new FakeServer()), g = bag(a, 'A', ['c:x']), rod = a.store.save('tackle', { type: 'rod', name: 'R' });
  a.P.set('box', 'c:x', 'pl-car'); const undo = a.G.dropBox('c:x'); assert.equal(pl(a, 'box', 'c:x'), null, 'νέο κουτί με ίδιο όνομα δεν κληρονομεί θέση');
  undo(); assert.equal(pl(a, 'box', 'c:x'), 'pl-car');
  const b = phone(new FakeServer()), g2 = bag(b, 'B', ['jig']), r2 = b.store.save('tackle', { type: 'rod', name: 'R' });
  b.P.set('tk', r2, 'pl-home'); assert.ok(b.P.any()); b.store.remove('tackle', r2); assert.equal(b.P.any(), false);
  b.P.set('bag', g2, 'pl-boat'); assert.ok(b.P.any()); b.G.del(g2); assert.equal(b.P.any(), false); assert.ok(!b.recs('stock').some(x => x.id === 'loc-bag-' + g2), 'σβήσιμο τσάντας παίρνει και τη θέση της');
  void g; void rod;
});

test('13 · κουτί σε δύο τσάντες, η μία με θέση: ίδιο σημείο με αυτή → «εκτός» (δεν είναι βέβαιο ότι είναι μέσα)· χωρίς καμία θέση τσάντας → δική του χωρίς «εκτός»', () => {
  const a = phone(new FakeServer()), g1 = bag(a, 'A', ['jig']); bag(a, 'B', ['jig']);
  a.P.set('box', 'jig', 'pl-home'); assert.equal(a.P.of('box', 'jig').why, 'self');
  a.P.set('bag', g1, 'pl-boat'); assert.equal(a.P.of('box', 'jig').why, 'two');
  a.P.set('box', 'jig', 'pl-boat'); assert.equal(a.P.of('box', 'jig').why, 'own'); assert.equal(pl(a, 'box', 'jig'), 'pl-boat');
});
