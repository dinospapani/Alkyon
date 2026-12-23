// m-tk-stock-c2c (23/12/2026, Dinos 08:28 «Ναι», brief claude/alkyon-m-tk-stock-c2c-brief-2026-12-23.md v3):
// «Ξεφόρτωσα» μετά από έξοδο (loc.ldAt === at, le, fr) και «Θέλουν έλεγχο» με ερώτηση θέσης όταν αβέβαιο είναι μόνο το μέρος.
// Πραγματικά store.js + syncmerge.js + tackle-core.js σε δύο «κινητά» με ψεύτικο server.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FakeServer, device } from './harness.mjs';

function phone(srv, opt) { const d = device(srv, opt); d.load('v4/tackle-core.js'); d.B = d.ctx.AK; d.P = d.B.tkLoc; d.K = d.B.tkPack; d.S = d.B.tkStock; d.G = d.B.lureBags; return d; }
function skew(d, ms) { const R = Date; class D extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + ms); } static now() { return R.now() + ms; } } d.ctx.Date = D; }
const J = x => JSON.parse(JSON.stringify(x));
const H = 36e5, MIN = 6e4;
async function both(a, b) { await a.sync(); await b.sync(); await a.sync(); }
function bag(d, n, boxes) { d.G.save({ n, boxes }); return d.G.list().find(g => g.n === n).id; }
const rod = (d, n) => d.store.save('tackle', { type: 'rod', name: n || 'R' });
const loc = (d, k, ref) => d.recs('stock').find(x => x.id === 'loc-' + k + '-' + ref);
const back = (d, k, ref, ms) => { const r = loc(d, k, ref); d.store.save('stock', Object.assign({}, r, { at: r.at - ms, ldAt: r.ldAt != null ? r.ldAt - ms : undefined })); };
const trip = (d, s, e, o) => d.store.save('trips', Object.assign({ sid: 'trip-' + s, date: '2026-12-23', startMs: s, endMs: e }, o || {}));
/* φόρτωση μέσω της Ετοιμασίας: 📌 τεχνική / κομμάτι → bring → «Φόρτωσα» */
function loadVia(d, k, ref) { d.K.want('pl-boat', k, ref, true); const R = d.K.missing('pl-boat'); const e = R.bring.find(x => x.k === k && x.ref === String(ref)); assert.ok(e, 'στο «Να πάρεις»'); const L = d.K.load([e], 'pl-boat'); d.K.want('pl-boat', k, ref, false); return L; }
const keys = L => J(L.map(w => w.k + ':' + w.ref)).sort();

test('1 · «Φόρτωσα» γράφει ldAt = at, fr, le· χωρίς έξοδο και πριν από 18 ώρες: τίποτα για ξεφόρτωμα', () => {
  const a = phone(new FakeServer()), r = rod(a, 'Saltiga');
  a.P.set('tk', r, 'pl-home'); loadVia(a, 'tk', r);
  const x = loc(a, 'tk', r); assert.equal(x.pl, 'pl-boat'); assert.equal(x.ldAt, x.at); assert.equal(x.fr, 'pl-home'); assert.equal(x.le, 0);
  assert.equal(a.K.unload().length, 0);
});

test('2 · έξοδος μετά τη φόρτωση → λίστα· προορισμός = από όπου ήρθε· το Αυτοκίνητο → Σπίτι', () => {
  const a = phone(new FakeServer()), r1 = rod(a, 'A'), r2 = rod(a, 'B');
  a.P.set('tk', r1, 'pl-home'); a.P.set('tk', r2, 'pl-car'); loadVia(a, 'tk', r1); loadVia(a, 'tk', r2);
  const now = Date.now(); trip(a, now + MIN, now + 3 * H); skew(a, 4 * H);
  const L = a.K.unload(); assert.deepEqual(keys(L), ['tk:' + r1, 'tk:' + r2].sort());
  for (const w of L) { assert.equal(w.why, 'trip'); assert.equal(w.dest, 'pl-home'); }
});

test('3 · 📍 με το χέρι μετά τη φόρτωση ακυρώνει· «Στη Βάρκα ✓» (επιβεβαίωση) δεν είναι φόρτωση', () => {
  const a = phone(new FakeServer()), r1 = rod(a, 'A'), r2 = rod(a, 'B');
  a.P.set('tk', r1, 'pl-home'); loadVia(a, 'tk', r1); skew(a, 5000); a.P.set('tk', r1, 'pl-boat');
  assert.equal(loc(a, 'tk', r1).ldAt, undefined);
  a.K.want('pl-boat', 'tk', r2, true); const e = a.K.missing('pl-boat').check.find(x => x.ref === r2); a.K.load([e], 'pl-boat', { confirm: 1 });
  assert.equal(loc(a, 'tk', r2).ldAt, undefined); a.K.want('pl-boat', 'tk', r2, false);
  const now = Date.now(); trip(a, now + MIN, now + 2 * H); skew(a, 3 * H);
  assert.equal(a.K.unload().length, 0);
});

test('4 · παλιό κινητό: κρατά ldAt αλλά γράφει νέο at → η φόρτωση ακυρώνεται χωρίς σβήσιμο πεδίου', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv), r = rod(a);
  a.P.set('tk', r, 'pl-home'); loadVia(a, 'tk', r); await both(a, b);
  const old = loc(b, 'tk', r); skew(b, 10000); b.store.save('stock', Object.assign({}, old, { pl: 'pl-boat', at: Date.now() + 10000 })); /* όπως το locPut του c2a: Object.assign(cur, {at}) */
  await both(a, b); const x = loc(a, 'tk', r); assert.ok(x.ldAt != null && x.ldAt !== x.at);
  const now = Date.now(); trip(a, now + MIN, now + 2 * H); skew(a, 3 * H);
  assert.equal(a.K.unload().length, 0);
});

test('5 · έξοδος που τελείωσε offline πριν από τη φόρτωση και συγχρονίστηκε μετά: δεν μετρά (ChatGPT P1)', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv), r = rod(b);
  const now = Date.now(); trip(a, now - 3 * H, now - 1 * H); /* το Α δεν έχει συγχρονίσει */
  b.P.set('tk', r, 'pl-home'); loadVia(b, 'tk', r); /* το Β φορτώνει για αύριο */
  assert.equal(loc(b, 'tk', r).le, 0);
  await both(a, b); assert.equal(b.K.unload().length, 0, 'η έξοδος ξεκίνησε πριν από τη φόρτωση');
});

test('6 · πολύ σύντομη έξοδος που τελείωσε λίγο πριν από τη φόρτωση (όριο 30′) και διαφορά ρολογιού', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv), r = rod(b);
  b.P.set('tk', r, 'pl-home'); loadVia(b, 'tk', r); const T0 = loc(b, 'tk', r).ldAt;
  trip(a, T0 - 40 * MIN, T0 - 10 * MIN); await both(a, b); /* σύντομη έξοδος πριν, συγχρονίστηκε μετά */
  assert.equal(b.K.unload().length, 0, 'ξεκίνησε >30′ πριν από τη φόρτωση');
  trip(a, T0 - 15 * MIN, T0 + 2 * H); await both(a, b); skew(b, 3 * H); /* ρολόι του Α 20′ πίσω: η έξοδος «ξεκινά» 15′ πριν */
  assert.deepEqual(keys(b.K.unload()), ['tk:' + r], 'μέσα στο όριο 30′ μετρά');
});

test('7 · δεύτερο «Φόρτωσα» κρατά τα προηγούμενα· εκκρεμότητα ανά κομμάτι', () => {
  const a = phone(new FakeServer()), r1 = rod(a, 'A'), r2 = rod(a, 'B');
  a.P.set('tk', r1, 'pl-home'); a.P.set('tk', r2, 'pl-home');
  loadVia(a, 'tk', r1); back(a, 'tk', r1, 20 * H); /* χθες */
  loadVia(a, 'tk', r2); /* σήμερα */
  const L = a.K.unload(); assert.deepEqual(keys(L), ['tk:' + r1]); assert.equal(L[0].why, 'old');
});

test('8 · όσο τρέχει έξοδος: τίποτα· 📌, χαμένο, archived, σβησμένο: εκτός', () => {
  const a = phone(new FakeServer()), r = rod(a, 'A'), r2 = rod(a, 'B'), r3 = rod(a, 'C'), r4 = rod(a, 'D');
  for (const x of [r, r2, r3, r4]) { a.P.set('tk', x, 'pl-home'); loadVia(a, 'tk', x); }
  const now = Date.now(); trip(a, now + MIN, now + 3 * H, { tkLoss: [{ t: now + H, tk: [r3] }] }); skew(a, 4 * H);
  a.K.want('pl-boat', 'tk', r2, true); a.store.save('tackle', Object.assign({}, a.store.get('tackle', r4), { archived: true }));
  const r5 = rod(a, 'E'); a.P.set('tk', r5, 'pl-home'); loadVia(a, 'tk', r5); a.store.remove('tackle', r5);
  assert.deepEqual(keys(a.K.unload()), ['tk:' + r]);
  a.B.trip = { active: () => true }; assert.equal(a.K.unload().length, 0); delete a.B.trip;
});

test('9 · σετ = μία γραμμή όταν και τα δύο κομμάτια φορτώθηκαν· αλλιώς ανά κομμάτι', () => {
  const a = phone(new FakeServer()), r = rod(a, 'Rod'), m = a.store.save('tackle', { type: 'reel', name: 'Reel' }), s = a.store.save('tackle', { type: 'set', name: 'Καθετή', members: [r, m], techs: ['jig'] });
  a.P.set('tk', r, 'pl-home'); a.P.set('tk', m, 'pl-home'); loadVia(a, 'tk', s);
  const now = Date.now(); trip(a, now + MIN, now + 2 * H); skew(a, 3 * H);
  let L = a.K.unload(); assert.deepEqual(keys(L), ['set:' + s]); assert.equal(L[0].members.length, 2); assert.equal(L[0].n, 'Καθετή');
  skew(a, 3 * H + 5000); a.P.set('tk', m, 'pl-boat'); /* μουλινέ επιβεβαιώθηκε με το χέρι */
  L = a.K.unload(); assert.deepEqual(keys(L), ['tk:' + r]);
});

test('10 · ξεφόρτωμα τσάντας και κουτιού «εκτός»: το κουτί κρατά το «εκτός» (κανόνας c2a)· Αναίρεση compare-and-set', () => {
  const a = phone(new FakeServer()), g = bag(a, 'Βαθιά', ['jig']);
  a.P.set('bag', g, 'pl-home'); a.P.set('box', 'jig', 'pl-car'); /* κουτί εκτός τσάντας, στο Αυτοκίνητο */
  loadVia(a, 'bag', g); loadVia(a, 'box', 'jig');
  assert.equal(loc(a, 'box', 'jig').own, true);
  const now = Date.now(); trip(a, now + MIN, now + 2 * H); skew(a, 3 * H);
  const L = a.K.unload(); assert.deepEqual(keys(L), ['bag:' + g, 'box:jig'].sort());
  const r = a.K.unloadDo(L); assert.equal(r.changed, 0); assert.deepEqual(J(r.moved), { 'pl-home': 2 });
  assert.equal(a.P.of('bag', g).pl, 'pl-home'); assert.equal(loc(a, 'box', 'jig').own, true, 'μένει «εκτός τσάντας» (μόνο ρητό «Ξανά στην τσάντα»)'); assert.equal(a.P.of('box', 'jig').why, 'own'); assert.equal(a.P.of('box', 'jig').pl, 'pl-home');
  assert.equal(a.K.unload().length, 0);
  assert.equal(a.P.undo(r.list.filter(Boolean)), 0); assert.deepEqual(keys(a.K.unload()), ['bag:' + g, 'box:jig'].sort());
});

test('11 · επανέλεγχος στο πάτημα: ό,τι άλλαξε στο άλλο κινητό παραλείπεται· «Αφήνω» φεύγει και από το άλλο κινητό', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv), r1 = rod(a, 'A'), r2 = rod(a, 'B');
  a.P.set('tk', r1, 'pl-home'); a.P.set('tk', r2, 'pl-home'); loadVia(a, 'tk', r1); loadVia(a, 'tk', r2);
  const t0 = loc(a, 'tk', r2).ldAt; trip(a, t0 + 1000, t0 + 5 * MIN); await both(a, b); /* σύντομη έξοδος αμέσως μετά (χωρίς μετατόπιση ρολογιού) */
  const L = a.K.unload(); assert.equal(L.length, 2); assert.equal(b.K.unload().length, 2);
  b.P.set('tk', r1, 'pl-car'); await both(a, b); /* άλλαξε όσο ήταν ανοιχτό το φύλλο */
  const r = a.K.unloadDo(L); assert.equal(r.changed, 1); assert.equal(a.P.of('tk', r1).pl, 'pl-car'); assert.equal(a.P.of('tk', r2).pl, 'pl-home');
  /* «Αφήνω τα επιλεγμένα εδώ» */
  loadVia(a, 'tk', r2); const t2 = loc(a, 'tk', r2).ldAt; trip(a, t2 + 1000, t2 + 5 * MIN); await both(a, b);
  assert.equal(b.K.unload().length, 1); const k = a.K.keepDo(a.K.unload()); assert.equal(k.changed, 0); await both(a, b);
  assert.equal(b.K.unload().length, 0, 'φεύγει και από το άλλο κινητό'); assert.equal(b.P.of('tk', r2).pl, 'pl-boat');
});

test('12 · καμία διπλή γραμμή: ό,τι είναι για ξεφόρτωμα δεν μπαίνει στο «Θέλουν έλεγχο» (missing().unl)', () => {
  const a = phone(new FakeServer()), r = rod(a), s = a.store.save('tackle', { type: 'set', name: 'S', members: [r], techs: ['jig'] });
  a.P.set('tk', r, 'pl-home'); loadVia(a, 'tk', s);
  const now = Date.now(); trip(a, now + MIN, now + 2 * H); skew(a, 3 * H);
  const R = a.K.missing('pl-boat', { tech: ['jig'] }); assert.equal(R.check.length, 0); assert.equal(R.unl.length, 1); assert.equal(R.unl[0].ref, s);
});

test('13 · Δ: γνωστή ποσότητα, άγνωστη μόνο η θέση του κουτιού → why qtyPl με τα κουτιά· με «Έλεγξε» μένει qty', () => {
  const a = phone(new FakeServer()), L1 = a.store.save('tackle', { type: 'lure', name: 'Jig 40', qty: 6, boxId: 'jig' });
  a.K.want('pl-boat', 'tk', L1, true, 10);
  let e = a.K.missing('pl-boat').check.find(x => x.ref === L1); assert.equal(e.why, 'qtyPl'); assert.deepEqual(J(e.boxes), [{ k: 'box', ref: 'jig', box: 'jig' }]);
  a.P.set('box', 'jig', 'pl-boat'); e = a.K.missing('pl-boat').buy.find(x => x.ref === L1); assert.equal(e.why, 'short'); assert.equal(e.buyN, 4); /* ξανά υπολογισμός μετά την επιβεβαίωση */
  const L2 = a.store.save('tackle', { type: 'lure', name: 'Jig 60', qty: 0 }); a.S.count(a.store.get('tackle', L2), '-', 8); a.K.want('pl-boat', 'tk', L2, true, 10);
  e = a.K.missing('pl-boat').check.find(x => x.ref === L2); assert.equal(e && e.why, 'qty', 'χωρίς κουτί: δεν είναι ερώτηση θέσης');
});

test('14 · ανάγνωση δεν γράφει τίποτα· σβησμένο μέρος προέλευσης → Σπίτι με ένδειξη', () => {
  const a = phone(new FakeServer()), r = rod(a), pid = a.P.places.add('Αποθήκη');
  a.P.set('tk', r, pid); loadVia(a, 'tk', r); a.P.places.del(pid);
  const now = Date.now(); trip(a, now + MIN, now + 2 * H); skew(a, 3 * H);
  const n0 = a.recs('stock').length, L = a.K.unload(); assert.equal(a.recs('stock').length, n0);
  assert.equal(L[0].dest, 'pl-home'); assert.equal(L[0].gone, true);
});

test('15 · Αναίρεση: ό,τι άλλαξε στο άλλο κινητό μετά το «Ξεφόρτωσα» δεν αναιρείται (μετρά στο «δεν αναιρέθηκαν»)', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv), r1 = rod(a, 'A'), r2 = rod(a, 'B');
  a.P.set('tk', r1, 'pl-home'); a.P.set('tk', r2, 'pl-home'); loadVia(a, 'tk', r1); loadVia(a, 'tk', r2);
  const t0 = loc(a, 'tk', r2).ldAt; trip(a, t0 + 1000, t0 + 5 * MIN);
  const r = a.K.unloadDo(a.K.unload()); await both(a, b);
  b.P.set('tk', r1, 'pl-car'); await both(a, b);
  assert.equal(a.P.undo(r.list.filter(Boolean)), 1); assert.equal(a.P.of('tk', r1).pl, 'pl-car'); assert.equal(a.P.of('tk', r2).pl, 'pl-boat');
});

test('16 · χειροκίνητη έξοδος (χωρίς sid), «Παλιά ρίψη» (manual) και έξοδος που τελειώνει στο μέλλον: δεν μετρούν', () => {
  const a = phone(new FakeServer()), r = rod(a);
  a.P.set('tk', r, 'pl-home'); loadVia(a, 'tk', r); const t0 = loc(a, 'tk', r).ldAt;
  a.store.save('trips', { date: '2026-12-23', startMs: t0 + 1000, endMs: t0 + 5 * MIN });
  trip(a, t0 + 2000, t0 + 6 * MIN, { manual: true, sid: 'g1' });
  trip(a, t0 + 3000, Date.now() + 3 * H);
  assert.equal(a.K.unload().length, 0); assert.equal(a.K.tripEnd(), 0);
});

test('17 · 📌 στο σετ (και από άλλο κινητό μετά το άνοιγμα) και 📌 τεχνητού στο κουτί του: δεν ξεφορτώνονται', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv), r = rod(a, 'Rod'), m = a.store.save('tackle', { type: 'reel', name: 'Reel' }), st = a.store.save('tackle', { type: 'set', name: 'S', members: [r, m] }), L1 = a.store.save('tackle', { type: 'lure', name: 'Jig', qty: 3, boxId: 'jig' });
  a.P.set('tk', r, 'pl-home'); a.P.set('tk', m, 'pl-home'); a.P.set('box', 'jig', 'pl-home'); loadVia(a, 'tk', st); loadVia(a, 'box', 'jig');
  const t0 = loc(a, 'box', 'jig').ldAt; trip(a, t0 + 1000, t0 + 5 * MIN); await both(a, b);
  const L = a.K.unload(); assert.deepEqual(keys(L), ['box:jig', 'set:' + st].sort());
  b.K.want('pl-boat', 'tk', st, true); b.K.want('pl-boat', 'tk', L1, true); await both(a, b);
  const res = a.K.unloadDo(L); assert.equal(res.changed, 2); assert.equal(a.P.of('tk', r).pl, 'pl-boat');
  assert.equal(a.K.unload().length, 0);
});

test('18 · Δ: κουτί μέσα σε τσάντα με παλιά θέση → η ερώτηση είναι για την τσάντα και το ✓ γράφει (όχι noop)', () => {
  const a = phone(new FakeServer()), g = bag(a, 'Βαθιά', ['squid']), L1 = a.store.save('tackle', { type: 'lure', name: 'Squid', qty: 6, boxId: 'squid' });
  a.P.set('bag', g, 'pl-boat'); back(a, 'bag', g, 20 * 864e5); a.K.want('pl-boat', 'tk', L1, true, 10);
  let e = a.K.missing('pl-boat').check.find(x => x.ref === L1); assert.equal(e.why, 'qtyPl'); assert.deepEqual(J(e.boxes), [{ k: 'bag', ref: g, box: 'squid' }]);
  const w = a.P.set(e.boxes[0].k, e.boxes[0].ref, 'pl-boat'); assert.ok(w[0] && !w[0].noop);
  e = a.K.missing('pl-boat').buy.find(x => x.ref === L1); assert.equal(e && e.buyN, 4);
});

test('19 · όριο 18 ωρών: στις 17 ώρες τίποτα, στις 19 «από χθες»', () => {
  const a = phone(new FakeServer()), r = rod(a);
  a.P.set('tk', r, 'pl-home'); loadVia(a, 'tk', r); back(a, 'tk', r, 17 * H); assert.equal(a.K.unload().length, 0);
  back(a, 'tk', r, 2 * H); const L = a.K.unload(); assert.equal(L.length, 1); assert.equal(L[0].why, 'old');
});
