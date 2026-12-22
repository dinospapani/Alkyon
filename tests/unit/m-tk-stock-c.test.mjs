// m-tk-stock-c1 (22/12/2026, Dinos 22:20 «Ναι», brief claude/alkyon-m-tk-stock-c1-brief-2026-12-22.md v7):
// λίστα αγορών ως εγγραφές stock {t:'shop'}, «Αγόρασα» = γεγονός αγοράς, ερώτηση «ήταν μία ή δύο;».
// Πραγματικά store.js + syncmerge.js + tackle-core.js σε δύο «κινητά» με ψεύτικο server.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { FakeServer, device, ROOT } from './harness.mjs';

const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const OLD = src => src.replace(",'gear','stock']", ",'gear']");
function phone(srv, opt) { const d = device(srv, opt); d.load('v4/tackle-core.js'); d.B = d.ctx.AK; d.K = d.B.tkStock; d.SH = d.B.tkShop; return d; }
const it = (d, id) => d.store.get('tackle', id);
const tot = (d, id) => d.K.state(it(d, id)).total;
const line = (d, id) => d.SH.find(id);
const J = x => JSON.parse(JSON.stringify(x));
function lure(d, qty, boxId = 'jig') { return d.store.save('tackle', { type: 'lure', name: 'Jig 40', qty, boxId }); }
async function both(a, b) { await a.sync(); await b.sync(); await a.sync(); }

test('1 · γραμμή δεμένη με κομμάτι: αγορά γεμίζει το κουτί, «μένουν» υπολογίζεται, κλείνει όταν γεμίσει', () => {
  const a = phone(new FakeServer()), id = lure(a, 1);
  const s = a.SH.add('Jig 40', { tk: id, n: 5, box: 'jig' }); assert.ok(s);
  assert.equal(a.SH.add('Jig 40 (άλλο)', { tk: id, n: 3 }), null, 'δεύτερη ανοιχτή γραμμή για το ίδιο κομμάτι δεν μπαίνει');
  assert.ok(a.SH.buy(s, 2, 'jig')); assert.equal(tot(a, id), 3); assert.equal(it(a, id).qty, 3);
  let g = line(a, s); assert.equal(g.bought, 2); assert.equal(g.want, 5); assert.equal(g.closed, false);
  assert.ok(a.SH.buy(s, 3, 'jig')); g = line(a, s); assert.equal(g.closed, true); assert.equal(tot(a, id), 6);
  assert.equal(a.recs('stock').filter(x => x.t === 'shop').length, 1, 'η κατάσταση δεν γράφεται στη γραμμή');
  assert.ok(a.SH.lines().some(x => x.id === s), 'αγορασμένη φαίνεται ακόμη (24 ώρες)');
});

test('2 · δύο κινητά αγοράζουν χωρίς να ξέρει το ένα το άλλο → ερώτηση· «Ήταν μία» = rev της μικρότερης, ίδιο id και στα δύο', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv), id = lure(a, 1); const s = a.SH.add('Jig 40', { tk: id, n: 5 }); await both(a, b);
  const x = a.SH.buy(s, 3, 'jig'), y = b.SH.buy(s, 3, 'jig'); await both(a, b);
  for (const d of [a, b]) { const g = line(d, s); assert.equal(g.pend.length, 1, 'ερώτηση'); assert.equal(g.closed, false, 'μένει ανοιχτή ως την απάντηση'); assert.equal(g.bought, 6); assert.equal(g.low, 3); }
  a.SH.resolve(s, true); b.SH.resolve(s, true); await both(a, b);
  const small = [x, y].sort()[0];
  assert.equal(a.recs('stock').filter(r => r.k === 'rev').length, 1, 'μία εγγραφή rev, ίδιο id');
  assert.equal(a.recs('stock').find(r => r.k === 'rev').id, 'rev-' + small);
  for (const d of [a, b]) { assert.equal(line(d, s).pend.length, 0); assert.equal(tot(d, id), 4); }
});

test('3 · «Ήταν δύο» = ack ack-<a>-<b>· μετράνε και οι δύο, η ερώτηση φεύγει', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv), id = lure(a, 0); const s = a.SH.add('Jig 40', { tk: id, n: 4 }); await both(a, b);
  const x = a.SH.buy(s, 2, 'jig'), y = b.SH.buy(s, 2, 'jig'); await both(a, b);
  b.SH.resolve(s, false); await both(a, b);
  const p = [x, y].sort(); assert.ok(a.recs('stock').some(r => r.id === 'ack-' + p[0] + '-' + p[1]));
  for (const d of [a, b]) { const g = line(d, s); assert.equal(g.pend.length, 0); assert.equal(g.closed, true); assert.equal(tot(d, id), 4); }
});

test('4 · αγορά που ήξερε την άλλη (pb) δεν ρωτά· Αναίρεση = μόνο rev', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv), id = lure(a, 0); const s = a.SH.add('Jig 40', { tk: id, n: 6 }); await both(a, b);
  const x = a.SH.buy(s, 2, 'jig'); await both(a, b);
  const y = b.SH.buy(s, 1, 'jig'); assert.deepEqual(J(b.recs('stock').find(r => r.id === y).pb), [x]); await both(a, b);
  assert.equal(line(a, s).pend.length, 0); assert.equal(line(a, s).bought, 3);
  a.K.undo(y); await both(a, b);
  for (const d of [a, b]) { assert.equal(line(d, s).bought, 2); assert.equal(tot(d, id), 2); }
  const z = a.SH.buy(s, 1, 'jig'); assert.deepEqual(J(a.recs('stock').find(r => r.id === z).pb).sort(), [x, y].sort(), 'pb έχει και την αναιρεμένη');
});

test('5 · παλιά έκδοση (χωρίς stock): αγνοεί τις γραμμές, δεν τις σβήνει· μια αγορά τη βλέπει νέο κινητό ως +n', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv), old = device(srv, { patch: OLD }), id = lure(a, 2);
  const s = a.SH.add('Jig 40', { tk: id, n: 3 }); a.SH.buy(s, 3, 'jig'); await a.sync(); await old.sync();
  old.store.save('tackle', Object.assign({}, old.store.get('tackle', id), { name: 'Jig 40 g' })); await old.sync();
  await b.sync(); assert.equal(tot(b, id), 5); assert.equal(line(b, s).closed, true);
  assert.equal([...srv.rows.values()].filter(r => r.kind === 'stock' && !r.deleted).length >= 3, true, 'τίποτα δεν σβήστηκε στον server');
  assert.match(SRC('v4/tackle-core.js'), /function effect\(e,b\)\{ if\(e\.k==='d'\) return \+e\.n\|\|0;/, 'stock-b: κάθε d μετρά (άρα και η αγορά σε έκδοση stock-b)');
});

test('6 · μεταφορά από alkyon-tk-shop: ίδια id, _u=1, σβησμένη αλλού δεν ξαναζωντανεύει, δύο κινητά → μία ανοιχτή', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv);
  a.ls.set('alkyon-tk-shop', [{ id: 's1', t: 'Αγκίστρια 4/0', d: false }, { id: 's2', t: 'Μολύβια', d: true }, { t: 'Στριφτάρια' }]);
  b.ls.set('alkyon-tk-shop', [{ id: 'q9', t: '  αγκίστρια   4/0 ', d: false }]);
  const L = a.SH.lines(); assert.deepEqual(J(L.map(g => [g.id, g.txt, g.closed]).slice(0, 2)), [['s1', 'Αγκίστρια 4/0', false], ['s2', 'Μολύβια', true]]);
  assert.ok(a.recs('stock').every(r => r.t !== 'shop' || r._u === 1), '_u=1: ό,τι υπάρχει στον server κερδίζει');
  b.SH.lines(); await both(a, b);
  assert.equal(a.SH.lines().filter(g => !g.closed && a.SH.norm(g.txt) === 'αγκίστρια 4/0').length, 1, 'ίδιο κείμενο από δύο κινητά = μία γραμμή');
  const un = a.SH.del('s1'); assert.ok(un); await both(a, b);
  const c = phone(srv); c.ls.set('alkyon-tk-shop', [{ id: 's1', t: 'Αγκίστρια 4/0', d: false }]); await c.sync(); c.SH.lines();
  assert.ok(!c.recs('stock').some(r => r.id === 's1' && !r.deleted), 'tombstone: δεν ξαναζωντανεύει');
  assert.ok(a.ls.get('alkyon-shop-mig', null), 'δική της σημαία');
});

test('7 · αντίγραφο ασφαλείας: build γράφει τις τωρινές γραμμές στο παλιό κλειδί + shopSchema· επαναφορά σε νέο κινητό τις φέρνει μία φορά', async () => {
  const srv = new FakeServer(), a = phone(srv), id = lure(a, 1);
  const s = a.SH.add('Jig 40', { tk: id, n: 2 }); a.SH.add('Φύλλα'); a.SH.buy(s, 1, 'jig');
  const bk = JSON.parse(JSON.stringify(await a.B.backup.build(false)));
  assert.equal(bk.shopSchema, 1); assert.deepEqual(J(bk.settings['alkyon-tk-shop'].map(x => x.t)).sort(), ['Jig 40', 'Φύλλα']);
  const c = phone(new FakeServer()); await c.B.backup.apply(bk); await c.B.backup.apply(bk);
  assert.equal(c.SH.lines().length, 2, 'χωρίς διπλές'); assert.equal(line(c, s).bought, 1);
  const d = phone(new FakeServer()); await d.B.backup.apply({ settings: { 'alkyon-tk-shop': [{ id: 'o1', t: 'Παλιό' }] } });
  assert.deepEqual(J(d.SH.lines().map(g => g.txt)), ['Παλιό'], 'παλιό αντίγραφο χωρίς stock');
});

test('8 · μερική αγορά: «μένουν» και η επόμενη αγορά πάει στη νεότερη γραμμή όταν δύο κινητά έφτιαξαν γραμμή', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv), id = lure(a, 0); await both(a, b);
  const s1 = a.SH.add('Jig 40', { tk: id, n: 3 }), s2 = b.SH.add('Jig 40', { tk: id, n: 5 }); await both(a, b);
  const g = a.SH.lines().filter(x => x.tk === id); assert.equal(g.length, 1, 'φαίνονται ως μία'); assert.equal(g[0].want, 5);
  const nw = a.recs('stock').filter(r => r.id === s1 || r.id === s2).sort((x, y) => (x.at - y.at) || (x.id < y.id ? -1 : 1)).pop().id;
  const ev = a.SH.buy(g[0].id, 2, 'jig'); assert.equal(a.recs('stock').find(r => r.id === ev).shop, nw, 'η αγορά πάει στη νεότερη γραμμή');
  assert.equal(line(a, s1).bought, 2); assert.equal(line(a, s2).want - line(a, s2).bought, 3);
});

test('9 · σβησμένο κουτί / σβησμένο κομμάτι: η αγορά δεν γίνεται χωρίς κομμάτι, το ☐ (done) δουλεύει πάντα', () => {
  const a = phone(new FakeServer()), id = lure(a, 1); const s = a.SH.add('Jig 40', { tk: id, n: 2, box: 'c:old' });
  a.store.remove('tackle', id); assert.equal(a.SH.buy(s, 1), null);
  assert.ok(a.SH.done(s, true)); assert.equal(line(a, s).closed, true); assert.ok(a.SH.done(s, false)); assert.equal(line(a, s).closed, false);
  const V = SRC('v4/tackle-view.js'); assert.match(V, /lb&&all\.indexOf\(lb\.box\)>=0\?lb\.box:\(g\.box&&all\.indexOf\(g\.box\)>=0\?g\.box:B\.tkStock\.boxOf\(it\)\)/, 'κουτί που δεν υπάρχει πια → του κομματιού');
});

test('10 · μέτρηση που είδε μόνο τη μία από τις δύο αγορές + «Ήταν μία» → «Έλεγξε» ως τη νέα μέτρηση', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv), id = lure(a, 0); const s = a.SH.add('Jig 40', { tk: id, n: 3 }); await both(a, b);
  a.SH.buy(s, 3, 'jig'); b.SH.buy(s, 3, 'jig');
  a.K.count(it(a, id), 'jig', 3);                  // το Α μέτρησε πριν δει την αγορά του Β
  await both(a, b); a.SH.resolve(s, true); await both(a, b);
  assert.ok(a.K.state(it(a, id)).chk.jig, 'έλεγξε');
  a.K.count(it(a, id), 'jig', 3); await both(a, b);
  assert.ok(!a.K.state(it(a, id)).chk.jig, 'νέα μέτρηση → τέλος'); assert.equal(tot(a, id), 3);
});

test('11 · οθόνη: μία λίστα (το ⋯ ανοίγει την καρτέλα), «Χρειάζονται» από τις ποσότητες, «Αγόρασα ›» μόνο σε γραμμή κομματιού', () => {
  const V = SRC('v4/tackle-view.js');
  assert.match(V, /function shopTab\(rd\)\{ var out=\[\], a=shopIds\(\), O=items\(\)\.filter\(function\(it\)\{ return isLow\(it\)&&!it\.archived&&!onList\(it\); \}\);/);
  assert.match(V, /T\('Χρειάζονται','Needed'\)/);
  assert.match(V, /if\(linked&&!g\.closed&&!g\.pend\.length\) rw\.append\(h\('button',\{type:'button',class:'btn sm tkbyb'/);
  assert.match(V, /class:'li tkarow tkshgo',onclick:function\(\)\{ sh\.close\(true\); tab='shop'; draw\(\); \}/);
  assert.doesNotMatch(V, /shopSave\(/, 'κανένα γράψιμο στο παλιό κλειδί από την οθόνη');
  assert.match(V, /T\('Κλείσε χωρίς να μπει στο κουτί','Close without adding to box'\)/, 'ήσυχο κλείσιμο χωρίς αγορά');
  assert.match(V, /if\(linked&&g\.pend\.length\) rw\.append\(h\('button',\{type:'button',class:'btn sm tkbyb tkbychk'/, 'ερώτηση = κουμπί «Έλεγξε ›» στη θέση του «Αγόρασα ›»');
});

test('12 · παλιά γραμμή κειμένου ίδιου ονόματος → «＋ Στη λίστα» δεν φτιάχνει δεύτερη', () => {
  const a = phone(new FakeServer()), id = lure(a, 0); a.ls.set('alkyon-tk-shop', [{ id: 'o1', t: 'Jig 40' }]); a.SH.lines();
  assert.equal(a.SH.add('Jig 40', { tk: id, n: 2 }), null); assert.equal(a.SH.lines().filter(g => !g.closed).length, 1);
});

test('13 · Αναίρεση αγοράς, κλείσιμο χωρίς αγορά, ☐, διαγραφή + Αναίρεση, «Καθάρισε», κρύψιμο μετά από 24 ώρες', () => {
  const a = phone(new FakeServer()), id = lure(a, 1), s = a.SH.add('Jig 40', { tk: id, n: 2 }), t = a.SH.add('Φύλλα');
  const ev = a.SH.buy(s, 2, 'jig'); assert.equal(line(a, s).closed, true); a.K.undo(ev); assert.equal(line(a, s).closed, false); assert.equal(tot(a, id), 1);
  a.SH.done(s, true); assert.equal(line(a, s).closed, true); assert.equal(line(a, s).bought, 0); assert.equal(tot(a, id), 1, 'χωρίς αγορά: το κουτί δεν αλλάζει');
  a.SH.done(t, true); assert.equal(line(a, t).closed, true); a.SH.done(t, false); assert.equal(line(a, t).closed, false);
  const un = a.SH.del(t); assert.equal(line(a, t), null); un(); assert.equal(line(a, t).txt, 'Φύλλα');
  a.SH.clearDone(); assert.equal(line(a, s), null, 'οι κλειστές σβήνονται'); assert.ok(line(a, t));
  a.SH.done(t, true); const r = a.recs('stock').find(x => x.id === t); a.store.save('stock', Object.assign({}, r, { offAt: Date.now() - 25 * 3600e3 }), { quiet: true });
  assert.ok(!a.SH.lines().some(g => g.id === t), 'κρυμμένη μετά από 24 ώρες'); assert.ok(a.SH.lines(true).some(g => g.id === t));
});

test('14 · μεταφορά: ίδια γραμμή αγορασμένη και ξανά ανοιχτή στην παλιά λίστα → η ανοιχτή μένει ανοιχτή· αποτυχία μεταφοράς δεν σβήνει το παλιό κλειδί', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv);
  a.ls.set('alkyon-tk-shop', [{ id: 's1', t: 'Hooks', d: true }, { id: 's2', t: 'Hooks', d: false }]);
  assert.equal(line(a, 's2').closed, false);
  b.ls.set('alkyon-tk-shop', [{ id: 'q1', t: 'hooks', d: false }]); b.SH.lines(); await both(a, b);
  assert.ok(a.SH.lines().some(g => !g.closed && a.SH.norm(g.txt) === 'hooks'), 'δύο κινητά: η ανοιχτή δεν κρύβεται');
  const c = phone(new FakeServer()); c.ls.set('alkyon-tk-shop', [{ id: 'z1', t: 'X' }]); c.store.restoreRec = () => 'skip';
  c.SH.lines(); assert.equal(c.ls.get('alkyon-tk-shop', []).length, 1, 'το παλιό κλειδί μένει');
});

test('15 · αγορές σε δύο γραμμές (η πρώτη έκλεισε) χωρίς να ξέρει η μία την άλλη → ερώτηση· «μία» σε άλλα κουτιά χωρίς μόνιμο «Έλεγξε»', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv), id = lure(a, 0); await both(a, b);
  const s1 = a.SH.add('Jig 40', { tk: id, n: 5 }); a.SH.buy(s1, 5, 'jig');
  const s2 = b.SH.add('Jig 40', { tk: id, n: 5 }); b.SH.buy(s2, 5, 'troll'); await both(a, b);
  assert.ok(a.SH.lines().some(g => g.pend.length), 'ερώτηση'); const g = a.SH.lines().find(x => x.pend.length);
  a.K.count(it(a, id), 'jig', 5); a.SH.resolve(g.id, true); await both(a, b);
  const st = a.K.state(it(a, id)); assert.ok(Object.keys(J(st.chk)).length > 0 || st.total === 5, 'αναιρέθηκε αυτή που μέτρησε η μέτρηση → «Έλεγξε»· αλλιώς σύνολο 5');
  a.K.count(it(a, id), 'jig', 0); a.K.count(it(a, id), 'troll', 5);
  assert.deepEqual(J(a.K.state(it(a, id)).chk), {}, 'νέα μέτρηση → κανένα «Έλεγξε»');
});

test('16 · τρία κινητά: η απάντηση λύνει μόνο το ζεύγος που είδε ο χρήστης· «μένουν» με κάθε αγορά μία φορά', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv), c = phone(srv), id = lure(a, 0); const s = a.SH.add('Jig 40', { tk: id, n: 9 }); await both(a, b); await c.sync();
  a.SH.buy(s, 3, 'jig'); b.SH.buy(s, 3, 'jig'); c.SH.buy(s, 3, 'jig'); await a.sync(); await b.sync(); await c.sync(); await a.sync();
  let g = line(a, s); assert.equal(g.pend.length, 3); assert.equal(g.bought, 9); assert.ok(g.low >= 3, 'όχι 0: ' + g.low);
  const p = g.pend[0]; a.SH.resolve(s, false, p[0].id, p[1].id);
  g = line(a, s); assert.equal(g.pend.length, 2, 'μόνο ένα ζεύγος λύθηκε');
});

test('17 · «Καθάρισε τα αγορασμένα» πριν φτάσει αγορά άλλου κινητού που δεν την ήξερε → η ερώτηση μένει', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv), id = lure(a, 0); const s = a.SH.add('Jig 40', { tk: id, n: 3 }); await both(a, b);
  a.SH.buy(s, 3, 'jig'); b.SH.buy(s, 3, 'jig'); a.SH.clearDone(); assert.equal(line(a, s), null);
  await both(a, b);
  const g = a.SH.lines().find(x => x.tk === id && x.pend.length); assert.ok(g, 'γραμμή ερώτησης'); assert.ok(a.SH.resolve(g.id, true)); assert.equal(tot(a, id), 3);
  assert.ok(!a.SH.lines().some(x => x.pend.length));
});

test('18 · μεταφορά που απέτυχε: καμία σημαία, το παλιό κλειδί μένει, νέα προσπάθεια μετά', () => {
  const c = phone(new FakeServer()); c.ls.set('alkyon-tk-shop', [{ id: 'z1', t: 'X' }, { id: 'z2', t: 'Y' }]); const rr = c.store.restoreRec; let n = 0;
  c.store.restoreRec = function () { return ++n === 2 ? 'skip' : rr.apply(this, arguments); };
  c.SH.lines(); assert.equal(c.ls.get('alkyon-shop-mig', null), null); assert.equal(c.ls.get('alkyon-tk-shop', []).length, 2);
  c.store.restoreRec = rr; c.SH.lines(); assert.ok(c.ls.get('alkyon-shop-mig', null)); assert.equal(c.SH.lines().length, 2);
});

test('19 · οθόνη: φύλλο αγοράς ελέγχει ξανά τη γραμμή πριν γράψει· η ερώτηση λύνει το ζεύγος της', () => {
  const V = SRC('v4/tackle-view.js');
  assert.match(V, /var g1=B\.tkShop\.find\(g\.id\); if\(!g1\|\|g1\.closed\|\|g1\.pend\.length\|\|g1\.bought!==g\.bought\)/);
  assert.match(V, /B\.tkShop\.resolve\(g\.id,true,a\.id,b\.id\)/); assert.match(V, /B\.tkShop\.resolve\(g\.id,false,a\.id,b\.id\)/);
});

test('20 · «μία» σε δύο κουτιά: «Έλεγξε» κρίνεται από το αν η μέτρηση ήξερε την απάντηση (όχι από την ώρα)· νέα μέτρηση την κρατά στο seen', () => {
  const a = phone(new FakeServer()), id = lure(a, 0), x = it(a, id);
  const ev = [{ id: 'init-1', t: 'adj', k: 'init', tk: id, box: 'X', n: 0, at: 1 }, { id: 'ba', t: 'adj', k: 'd', why: 'buy', tk: id, box: 'X', n: 5, at: 2 }, { id: 'bb', t: 'adj', k: 'd', why: 'buy', tk: id, box: 'Y', n: 5, at: 3 },
    { id: 'rev-ba', t: 'adj', k: 'rev', tk: id, of: 'ba', pair: 'bb', at: 4 }, { id: 'c1', t: 'adj', k: 'cnt', tk: id, box: 'X', n: 5, seen: ['init-1', 'ba'], at: 99 }];
  assert.ok(a.K.ledger(x, ev).chk.X, 'μέτρηση μετά (ώρα) αλλά χωρίς να ξέρει την απάντηση → «Έλεγξε»');
  ev.push({ id: 'c2', t: 'adj', k: 'cnt', tk: id, box: 'X', n: 0, seen: ['init-1', 'ba', 'c1', 'rev-ba'], at: 100 });
  assert.ok(!a.K.ledger(x, ev).chk.X, 'μέτρηση που ήξερε την απάντηση → τέλος');
  assert.match(SRC('v4/tackle-core.js'), /touches\(e,b\)\|\|e\.k==='rev'&&e\.pair/, 'η μέτρηση γράφει στο seen και τις απαντήσεις');
});

test('21 · resolve με ζεύγος που δεν εκκρεμεί πια → false· γραμμή-«φάντασμα» δεν μπαίνει στο παλιό κλειδί / αντίγραφο', async () => {
  const srv = new FakeServer(), a = phone(srv), b = phone(srv), id = lure(a, 0); const s = a.SH.add('Jig 40', { tk: id, n: 3 }); await both(a, b);
  a.SH.buy(s, 3, 'jig'); b.SH.buy(s, 3, 'jig'); a.SH.clearDone(); await both(a, b);
  const g = a.SH.lines().find(x => x.pend.length); assert.ok(/^v-/.test(g.id));
  assert.ok(!a.ls.get('alkyon-tk-shop', []).some(x => /^v-/.test(x.id)), 'όχι στο παλιό κλειδί');
  assert.equal(a.SH.resolve(g.id, true, 'nope', 'nope2'), false);
  const p = g.pend[0]; assert.equal(a.SH.resolve(g.id, true, p[0].id, p[1].id), true);
});
