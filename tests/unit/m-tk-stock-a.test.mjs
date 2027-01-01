// m-tk-stock-a (22/12/2026, Dinos 11:19 «Ναι σε όλα»): τσάντες και ονόματα δικών σου κουτιών ως εγγραφές `stock`
// που συγχρονίζονται, μεταφορά από το alkyon-lure-bags, R1 (η φόρμα γράφει μόνο ό,τι άλλαξε), αντίγραφο ασφαλείας.
// Τρέχει τα πραγματικά syncmerge.js + store.js + tackle-core.js σε δύο «κινητά» με ψεύτικο server.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { FakeServer, device, ROOT } from './harness.mjs';

const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const J = x => JSON.parse(JSON.stringify(x)); // τα αντικείμενα του vm έχουν άλλο Array/Object
const OLD = src => src.replace(",'gear','stock']", ",'gear']");
function phone(srv, opt) { const d = device(srv, opt); d.load('v4/tackle-core.js'); d.B = d.ctx.AK; return d; }
const OLDBAGS = [
  { id: 'gA1', n: 'Βαθιά Λάτσι', boxes: ['jig', 'c:mj1abc23'], nm: { 'c:mj1abc23': 'Slow jigs' } },
  { id: 'gB2', n: 'Ακτή', boxes: ['cast'] },
];
const bagsOf = d => d.B.lureBags.list().map(g => [g.id, g.n, g.boxes.join('+'), g.nm ? JSON.stringify(g.nm) : '']);

test('μεταφορά: οι παλιές τσάντες γίνονται εγγραφές με τα ίδια id, μία φορά· το παλιό κλειδί μένει', () => {
  const srv = new FakeServer(), a = phone(srv);
  a.ls.set('alkyon-lure-bags', OLDBAGS);
  assert.deepEqual(bagsOf(a), [['gA1', 'Βαθιά Λάτσι', 'jig+c:mj1abc23', '{"c:mj1abc23":"Slow jigs"}'], ['gB2', 'Ακτή', 'cast', '']]);
  const n = a.recs('stock').length; assert.equal(n, 2 + 3 + 1, '2 τσάντες + 3 κουτιά-σε-τσάντα + 1 όνομα');
  assert.deepEqual(a.recs('stock').map(x => x.id).sort(), ['bb-gA1-c:mj1abc23', 'bb-gA1-jig', 'bb-gB2-cast', 'bx-c:mj1abc23', 'gA1', 'gB2']);
  assert.ok(a.ls.get('alkyon-stock-mig', null), 'σημάδι μεταφοράς');
  a.B.lureBags.list(); a.B.lureBags.list(); assert.equal(a.recs('stock').length, n, 'καμία διπλή εγγραφή');
  assert.deepEqual(a.ls.get('alkyon-lure-bags', null), OLDBAGS, 'το παλιό κλειδί δεν σβήνεται (αντίγραφο)');
  assert.equal(a.B.lureBags.boxName('c:mj1abc23'), 'Slow jigs');
});

test('δύο κινητά: τσάντα από το Α φαίνεται στο Β· ίδιο αντίγραφο σε δύο κινητά → καμία διπλή', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv);
  a.ls.set('alkyon-lure-bags', OLDBAGS); b.ls.set('alkyon-lure-bags', OLDBAGS); // π.χ. επαναφορά του ίδιου αντιγράφου και στα δύο
  a.B.lureBags.list(); await a.sync(); b.B.lureBags.list(); await b.sync(); await a.sync();
  assert.deepEqual(bagsOf(b), bagsOf(a));
  assert.equal(b.recs('stock').length, 6, 'ίδια id → ίδιες εγγραφές, όχι 12');
  assert.ok(a.B.lureBags.save({ n: 'Νύχτα', boxes: ['squid', 'c:night1'], nm: { 'c:night1': 'Καλαμάρια νύχτα' } }));
  await a.sync(); await b.sync();
  const g = b.B.lureBags.list().find(x => x.n === 'Νύχτα');
  assert.ok(g, 'νέα τσάντα του Α φτάνει στο Β'); assert.deepEqual(J(g.boxes), ['squid', 'c:night1']);
  assert.equal(b.B.lureBags.boxName('c:night1'), 'Καλαμάρια νύχτα');
});

test('ταυτόχρονες αλλαγές στην ίδια τσάντα από δύο κινητά: δεν χάνεται κανένα κουτί', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv);
  assert.ok(a.B.lureBags.save({ id: 'gX', n: 'Βάρκα', boxes: ['jig'] })); await a.sync(); await b.sync();
  a.B.lureBags.save({ id: 'gX', n: 'Βάρκα', boxes: ['jig', 'troll'] });   // Α προσθέτει Συρτή
  b.B.lureBags.save({ id: 'gX', n: 'Βάρκα', boxes: ['jig', 'squid'] });   // Β προσθέτει Καλαμάρι, χωρίς να έχει δει το Α
  await a.sync(); await b.sync(); await a.sync();
  for (const d of [a, b]) assert.deepEqual(J(d.B.lureBags.list()[0].boxes).sort(), ['jig', 'squid', 'troll']);
});

test('σβήσιμο τσάντας: tombstone, δεν ξαναζωντανεύει από μεταφορά ή παλιό αντίγραφο', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv);
  a.ls.set('alkyon-lure-bags', OLDBAGS); a.B.lureBags.list(); await a.sync(); await b.sync();
  assert.ok(b.B.lureBags.del('gA1')); await b.sync(); await a.sync();
  assert.deepEqual(a.B.lureBags.list().map(g => g.id), ['gB2']);
  a.ls.set('alkyon-stock-mig', null); a.B.lureBags.list();             // ξαναγίνεται μεταφορά
  assert.deepEqual(a.B.lureBags.list().map(g => g.id), ['gB2'], 'η σβησμένη τσάντα δεν επιστρέφει');
  await a.B.backup.apply({ settings: { 'alkyon-lure-bags': OLDBAGS } }); // παλιό αντίγραφο χωρίς stock
  assert.deepEqual(a.B.lureBags.list().map(g => g.id), ['gB2']);
});

test('Διαγραφή κουτιού: φεύγει από όλες τις τσάντες και χάνει το όνομα· η Αναίρεση τα ξαναφέρνει', () => {
  const srv = new FakeServer(), a = phone(srv);
  a.ls.set('alkyon-lure-bags', OLDBAGS);
  const undo = a.B.lureBags.dropBox('c:mj1abc23'); assert.equal(typeof undo, 'function');
  assert.deepEqual(J(a.B.lureBags.list()[0].boxes), ['jig']); assert.equal(a.B.lureBags.boxName('c:mj1abc23'), '');
  undo();
  assert.deepEqual(J(a.B.lureBags.list()[0].boxes), ['jig', 'c:mj1abc23']); assert.equal(a.B.lureBags.boxName('c:mj1abc23'), 'Slow jigs');
  assert.equal(a.B.lureBags.dropBox('nope'), null);
});

test('σειρά κουτιών και όρια (20 τσάντες, 12 κουτιά), «has» όπως πριν', () => {
  const srv = new FakeServer(), a = phone(srv);
  a.B.lureBags.save({ id: 'g1', n: 'Α', boxes: ['troll', 'jig', 'cast', 'jig'] });
  assert.deepEqual(J(a.B.lureBags.list()[0].boxes), ['troll', 'jig', 'cast'], 'σειρά όπως δόθηκε, χωρίς διπλά');
  a.B.lureBags.save({ id: 'g1', n: 'Α', boxes: ['cast', 'troll'] });
  assert.deepEqual(J(a.B.lureBags.list()[0].boxes), ['cast', 'troll']);
  a.B.lureBags.save({ id: 'g2', n: 'Β', boxes: Array.from({ length: 15 }, (_, i) => 'c:b' + i) });
  assert.equal(a.B.lureBags.list().find(g => g.id === 'g2').boxes.length, 12);
  const g = a.B.lureBags.list()[0];
  assert.equal(a.B.lureBags.has(g, { boxId: 'cast' }), true); assert.equal(a.B.lureBags.has(g, { boxId: 'jig' }), false);
});

test('ΠΑΛΙΑ έκδοση στο δεύτερο κινητό: δεν αγγίζει τις τσάντες της νέας', async () => {
  const srv = new FakeServer(), nu = phone(srv), old = device(srv, { patch: OLD });
  nu.ls.set('alkyon-lure-bags', OLDBAGS); nu.B.lureBags.list(); await nu.sync();
  await old.sync(); old.store.save('tackle', { type: 'lure', name: 'X' }); await old.sync(); await nu.sync();
  assert.deepEqual(bagsOf(nu).map(x => x[0]), ['gA1', 'gB2']); assert.equal(nu.recs('stock').length, 6);
});

test('αντίγραφο ασφαλείας: γράφει stock· νέο αντίγραφο επαναφέρει τις τσάντες σε άδειο κινητό', async () => {
  const srv = new FakeServer(), a = phone(srv), c = phone(new FakeServer());
  a.ls.set('alkyon-lure-bags', OLDBAGS); a.B.lureBags.list();
  a.B.store.Photos = { get: async () => null }; a.ctx.window.ALKYON_VERSION = 't';
  const bk = await a.B.backup.build(false);
  assert.equal(bk.stock.length, 6);
  await c.B.backup.apply(JSON.parse(JSON.stringify(bk)));
  assert.deepEqual(bagsOf(c), bagsOf(a));
  assert.match(SRC('v4/tackle-core.js'), /stock:stAll\(\) \/\* m-tk-stock-a \*\//);
});

test('παλιό αντίγραφο (χωρίς stock) σε κινητό που έχει ήδη μεταφέρει: οι τσάντες του μπαίνουν, χωρίς διπλά', async () => {
  const srv = new FakeServer(), a = phone(srv);
  a.B.lureBags.list(); // μεταφορά: τίποτα
  await a.B.backup.apply({ settings: { 'alkyon-lure-bags': OLDBAGS } });
  assert.deepEqual(bagsOf(a).map(x => x[0]), ['gA1', 'gB2']);
  await a.B.backup.apply({ settings: { 'alkyon-lure-bags': OLDBAGS } });
  assert.equal(a.recs('stock').length, 6);
});

test('R1: η φόρμα γράφει μόνο ό,τι άλλαξε· αλλαγή από άλλο κινητό στο μεταξύ μένει', () => {
  const B = phone(new FakeServer()).B, m = B.tkMerge3;
  const e = { id: 't1', name: 'Jig 40', qty: 5, color: 'Pink', notes: 'α', _u: 10 };
  const cur = { id: 't1', name: 'Jig 40', qty: 4, color: 'Pink', notes: 'α', star: true, _u: 12 };     // −1 και ★ από άλλο κινητό
  const o = Object.assign({}, e, { color: 'Blue' }); delete o.notes;                                  // η φόρμα: άλλο χρώμα, σβήσε σημειώσεις
  assert.deepEqual(J(m(e, o, cur)), { id: 't1', name: 'Jig 40', qty: 4, color: 'Blue', star: true, _u: 12 });
  assert.equal(m(e, o, Object.assign({}, e)), o, 'χωρίς αλλαγή στο μεταξύ → ό,τι έγραψε η φόρμα, όπως πριν');
  assert.equal(m(e, o, null), o, 'σβήστηκε στο μεταξύ → όπως πριν');
  assert.equal(m(null, o, cur), o, 'νέο κομμάτι');
  const o2 = Object.assign({}, e, { qty: 7 }); assert.equal(m(e, o2, cur).qty, 7, 'αν η φόρμα άλλαξε την ποσότητα, κερδίζει η φόρμα');
});

test('R1 μέσα στην πραγματική ροή: ποσότητα −1 από την καταγραφή ψαριού ενώ η φόρμα είναι ανοιχτή', () => {
  const a = phone(new FakeServer()), S = a.store;
  const id = S.save('tackle', { type: 'lure', name: 'Jig 40', qty: 5 }), e = S.get('tackle', id);
  S.save('tackle', Object.assign({}, S.get('tackle', id), { qty: 4 }));
  const o = Object.assign({}, e, { name: 'Jig 40 Pink' });
  S.save('tackle', a.B.tkMerge3(e, o, S.get('tackle', id)));
  assert.deepEqual([S.get('tackle', id).name, S.get('tackle', id).qty], ['Jig 40 Pink', 4]);
});

test('tackle-view: η Αποθήκευση της φόρμας και οι μετονομασίες περνούν από το R1· όνομα κουτιού στις εγγραφές', () => {
  const V = SRC('v4/tackle-view.js');
  assert.match(V, /var oM=e\?B\.tkMerge3\(e,o,S\(\)\.get\('tackle',e\.id\)\):o; if\(oM\.type==='acc'\)\{ if\(e\) shFin\(e,o,oM\); if\(oM\.shp===''\) delete oM\.shp; if\(acFx\)\{ oM\.name=o\.name; if\(acBk&&acIsAuto\(oM\)\) delete oM\.cln; \} \} if\(!put\(oM,\{retry:function\(\)\{ if\(!f\.isConnected\) return; goNext=nx0;[^\n]*?\}\}\)\)\{ if\(!e&&newBlob\) try\{ S\(\)\.Photos\.del\('tk-'\+o\.id\)[^\n]*? return; \}/); /* m-tk-formsafe (δηλωμένη): «Δοκίμασε ξανά» ξανακάνει όλη την αποθήκευση */ /* m-tk-accshape (δηλωμένη αλλαγή): ανάμεσα μόνο το τελικό όνομα / σχήμα αξεσουάρ, η αποθήκευση περνά πάντα από το tkMerge3 */
  assert.match(V, /if\(e&&!S\(\)\.get\('tackle',e\.id\)\)\{ err\.textContent=T\('Το κομμάτι διαγράφηκε από άλλη συσκευή\./, 'ChatGPT P1: κομμάτι που σβήστηκε αλλού δεν ξαναζωντανεύει από ανοιχτή φόρμα');
  assert.ok(V.indexOf("if(e&&!S().get('tackle',e.id))") < V.indexOf('var oM=e?B.tkMerge3'), 'ο έλεγχος πριν από την αποθήκευση');
  assert.equal((V.match(/if\(!S\(\)\.get\('tackle',r\.id\)\) B\.toast\(T\('Διαγράφηκε από άλλη συσκευή\.','Deleted on another device\.'\)\); else (if\(v&&v!==r\.name\) )?S\(\)\.save\('tackle',B\.tkMerge3\(r,/g) || []).length, 2);
  assert.match(V, /B\.lureBags\.renameBox\(b\.k,n,\{fresh:!!bxNew\[b\.k\]\}\)/, 'M13.35 (δηλωμένη): όνομα και τεχνητά με ελεγμένα βήματα');
  assert.match(V, /&&\(!e\|\|e\.boxId!==o\.boxId\|\|e\.box!==o\.box\)\) B\.lureBags\.setBoxName\(oM\.boxId,oM\.box\)/, 'ChatGPT P2: όνομα κουτιού μόνο όταν το άλλαξε η φόρμα');
  assert.doesNotMatch(SRC('v4/tackle-core.js'), /ls\.set\('alkyon-lure-bags'/, 'το παλιό κλειδί δεν ξαναγράφεται');
  assert.doesNotMatch(SRC('v4/store.js').match(/var SETS=\[[^\]]*\]/)[0] /* δηλωμένη αλλαγή m14 (Μ13.43): το store.js το φυλάει τοπικά στην αλλαγή λογαριασμού· στο SETS δεν μπαίνει */, /alkyon-lure-bags|alkyon-stock-mig/, 'τίποτα στο SETS');
});

test('agent P2: κινητό που μεταφέρει ΠΡΙΝ φέρει το σβήσιμο από άλλο κινητό δεν ξαναζωντανεύει την τσάντα', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv);
  a.ls.set('alkyon-lure-bags', OLDBAGS); b.ls.set('alkyon-lure-bags', OLDBAGS); // ίδιο παλιό αντίγραφο στα δύο
  a.B.lureBags.list(); await a.sync(); assert.ok(a.B.lureBags.del('gA1')); await a.sync();
  b.B.lureBags.list();                       // μεταφορά χωρίς να έχει δει το σβήσιμο (π.χ. χωρίς ίντερνετ)
  await b.sync(); await b.sync(); await a.sync();
  for (const d of [a, b]) assert.deepEqual(J(d.B.lureBags.list().map(g => g.id)), ['gB2'], 'το σβήσιμο κερδίζει');
});

test('agent P1: νέο αντίγραφο σε καινούργιο κινητό, πριν από τον πρώτο συγχρονισμό, δεν ξαναζωντανεύει σβησμένη τσάντα / κουτί', async () => {
  const srv = new FakeServer(), a = phone(srv), c = phone(srv);
  a.ls.set('alkyon-lure-bags', OLDBAGS); a.B.lureBags.list();
  a.B.lureBags.del('gB2'); a.B.lureBags.save({ id: 'gA1', n: 'Βαθιά Λάτσι', boxes: ['jig'] }); await a.sync();
  a.B.store.Photos = { get: async () => null };
  const bk = JSON.parse(JSON.stringify(await a.B.backup.build(false)));
  assert.deepEqual(bk.settings['alkyon-lure-bags'].map(g => [g.id, g.boxes.join('+')]), [['gA1', 'jig']], 'το αντίγραφο γράφει τις ΤΩΡΙΝΕΣ τσάντες');
  c.ls.set('alkyon-lure-bags', OLDBAGS);    // καινούργιο κινητό με το παλιό κλειδί στον χώρο του
  await c.B.backup.apply(bk);
  assert.deepEqual(J(c.B.lureBags.list().map(g => [g.id, g.boxes.join('+')])), [['gA1', 'jig']]);
  await c.sync(); await a.sync();
  for (const d of [a, c]) assert.deepEqual(J(d.B.lureBags.list().map(g => [g.id, g.boxes.join('+')])), [['gA1', 'jig']]);
});

test('agent P2: ίδια τσάντα (όνομα + κουτιά) σε δύο κινητά με άλλο id → μία, όχι δύο', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv);
  a.ls.set('alkyon-lure-bags', [{ id: 'gAA', n: 'Βαθιά', boxes: ['jig', 'troll'] }]);
  b.ls.set('alkyon-lure-bags', [{ id: 'gBB', n: 'βαθιά ', boxes: ['troll', 'jig'] }, { id: 'gCC', n: 'Ακτή', boxes: ['cast'] }]);
  a.B.lureBags.list(); await a.sync(); await b.sync(); b.B.lureBags.list(); await b.sync(); await a.sync();
  for (const d of [a, b]) assert.deepEqual(J(d.B.lureBags.list().map(g => g.n)), ['Βαθιά', 'Ακτή']);
});

test('agent P3: τσάντα χωρίς κουτιά (σβήστηκε αλλού ενώ μετονομαζόταν) δεν φαίνεται', () => {
  const a = phone(new FakeServer());
  a.store.save('stock', { id: 'gZ', t: 'bag', n: 'Άδεια' });
  assert.deepEqual(J(a.B.lureBags.list()), []);
});

test('ChatGPT P1: αντίγραφο αμέσως μετά την αναβάθμιση (χωρίς να ανοίξει ο Εξοπλισμός) έχει τις τσάντες σε stock', async () => {
  const a = phone(new FakeServer()), c = phone(new FakeServer());
  a.ls.set('alkyon-lure-bags', OLDBAGS); a.B.store.Photos = { get: async () => null };
  const bk = JSON.parse(JSON.stringify(await a.B.backup.build(false)));   // κανένα list() πριν
  assert.equal(bk.stock.length, 6);
  await c.B.backup.apply(bk); assert.deepEqual(bagsOf(c), bagsOf(a));
});

test('ChatGPT P1: R1 στις τσάντες — ανοιχτή φόρμα δεν σβήνει κουτί που πρόσθεσε άλλο κινητό, ούτε πατά νεότερο όνομα', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv);
  a.B.lureBags.save({ id: 'gX', n: 'Βάρκα', boxes: ['jig'] }); await a.sync(); await b.sync();
  const g = J(a.B.lureBags.list()[0]);                                   // Α ανοίγει τη φόρμα
  b.B.lureBags.save({ id: 'gX', n: 'Βάρκα νύχτα', boxes: ['jig', 'squid'], boxes0: ['jig'], n0: 'Βάρκα' }); await b.sync(); await a.sync();
  a.B.lureBags.save({ id: 'gX', n: g.n, boxes: g.boxes.concat(['troll']), boxes0: g.boxes, n0: g.n }); // Α προσθέτει μόνο Συρτή
  await a.sync(); await b.sync();
  for (const d of [a, b]) { const x = d.B.lureBags.list()[0]; assert.deepEqual([x.n, J(x.boxes).sort()], ['Βάρκα νύχτα', ['jig', 'squid', 'troll']]); }
  a.B.lureBags.save({ id: 'gX', n: 'Βάρκα νύχτα', boxes: ['squid', 'troll'], boxes0: ['jig', 'squid', 'troll'], n0: 'Βάρκα νύχτα' }); // βγάζει Jig
  assert.deepEqual(J(a.B.lureBags.list()[0].boxes), ['squid', 'troll']);
});

test('ChatGPT P1: τσάντα που σβήστηκε αλλού ενώ ήταν ανοιχτή η φόρμα δεν ξαναζωντανεύει· όνομα κουτιού δεν πατά μετονομασία', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv);
  a.B.lureBags.save({ id: 'gX', n: 'Βάρκα', boxes: ['jig', 'c:k1'], nm: { 'c:k1': 'Παλιό' } }); await a.sync(); await b.sync();
  const g = J(a.B.lureBags.list()[0]);
  b.B.lureBags.setBoxName('c:k1', 'Νέο όνομα'); b.B.lureBags.del('gX'); await b.sync(); await a.sync();
  assert.equal(a.B.lureBags.save({ id: 'gX', n: g.n, boxes: g.boxes.concat(['troll']), boxes0: g.boxes, n0: g.n, nm: g.nm }), 'gone');
  assert.deepEqual(J(a.B.lureBags.list()), []); assert.equal(a.B.lureBags.boxName('c:k1'), 'Νέο όνομα');
  assert.equal(a.B.lureBags.save({ id: 'gX', n: 'Βάρκα', boxes: ['jig'] }), true, 'η Αναίρεση (χωρίς boxes0) ξαναφέρνει την τσάντα');
  const srv2 = new FakeServer(), c = phone(srv2), d = phone(srv2);
  c.B.lureBags.save({ id: 'gY', n: 'Α', boxes: ['c:k2'], nm: { 'c:k2': 'Παλιό' } }); await c.sync(); await d.sync();
  const h = J(c.B.lureBags.list()[0]); d.B.lureBags.setBoxName('c:k2', 'Νέο'); await d.sync(); await c.sync();
  c.B.lureBags.save({ id: 'gY', n: 'Α', boxes: h.boxes.concat(['jig']), boxes0: h.boxes, n0: h.n, nm: h.nm });
  assert.equal(c.B.lureBags.boxName('c:k2'), 'Νέο', 'το παλιό όνομα της φόρμας δεν πατά τη μετονομασία');
});
