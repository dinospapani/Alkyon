// m-tk-fishloss (Εξοπλισμός · Dinos 26/12/2026 00:08 «Ναι και στα 3», brief claude/alkyon-m-tk-fishloss-brief-2026-12-26.md v4): εξοπλισμός που χάθηκε μαζί με ψάρι.
// Πραγματικά store.js + syncmerge.js + tackle-core.js και το πραγματικό μπλοκ του bite-form.js, σε ένα ή δύο «κινητά» με ψεύτικο server.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { FakeServer, device, ROOT } from './harness.mjs';
const BF = fs.readFileSync(path.join(ROOT, 'v4/bite-form.js'), 'utf8');
const cut = (a, b) => { const i = BF.indexOf(a), j = BF.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return BF.slice(i, j); };
const CODE = '(function(){var B=window.AK,EN=false,T=function(a){return a;};function st(){return B.store;}'
  + cut('function adjLost(', 'B.tackleLost=adjLost;') + cut('var isLen=', 'function lossAdj(') + cut('function tkRec(', 'function lossFind(')
  + 'function lossFull(x){return x?x.name:"";}B.adjLost=function(i,d){return adjLost(i,d,null);};' + cut('/* >>> m-tk-fishloss', '/* <<< m-tk-fishloss */') + '})();';
function phone(srv, old) {
  const d = device(srv); d.load('v4/tackle-core.js'); d.B = d.ctx.AK; d.K = d.B.tkStock; d.toasts = [];
  d.B.toast = (m, ms, a) => { d.toasts.push(m); d.last = a; }; d.fails = 0; d.B.storeFail = (k, o) => { d.fails++; d.retry = o && o.retry; };
  vm.runInContext(old ? CODE.replace(/\/\* >>> m-tk-fishloss[\s\S]*$/, '})();') : CODE, d.ctx); d.F = d.B.tkFish;
  d.item = (o, id) => d.store.save('tackle', Object.assign({ type: 'hook', name: 'H', qty: 6 }, o, id ? { id } : {}));
  d.t = id => d.store.get('tackle', id); d.q = id => d.K.qty(d.t(id)); d.lost = id => +d.t(id).lost || 0;
  d.box = id => { const b = { ...d.K.state(d.t(id)).box }; Object.keys(b).forEach(k => { if (!b[k]) delete b[k]; }); return b; };
  d.fish = (tk, x) => { const r = d.F.put(Object.assign({ species: 'Συναγρίδα', prof: 'boat' }, x), [], tk); return r && r.id; };
  d.f = id => d.store.get('bites', id); d.edit = (id, now, was) => d.F.put({ ...d.f(id) }, was || d.f(id).tkLost || [], now);
  d.del = id => d.F.del({ id }); d.pend = () => Object.keys(d.F.all()).length;
  d.live = tk => d.recs('stock').filter(e => e.k === 'd' && /^bl-/.test(e.id) && !d.K.reversed(e.id)).filter(e => e.tk === tk).length;
  return d;
}
const one = () => phone(new FakeServer());
const two = async () => { const s = new FakeServer(); const a = phone(s), b = phone(s); return { s, a, b }; };
const sync = async (...L) => { for (let k = 0; k < 4; k++) for (const d of L) { await d.sync(); d.K.reconcile(); d.F && d.F.sweep(); } };
const refuse = (d, key) => { const L = d.ctx.localStorage, f = L.setItem; L.setItem = (k, v) => { if (k === key || key === '*') { const e = new Error('Quota'); e.name = 'QuotaExceededError'; throw e; } return f(k, v); };
  const s = d.ls.set; d.ls.set = (k, v) => { try { s(k, v); return true; } catch (e) { return false; } }; return () => { L.setItem = f; d.ls.set = s; }; };

test('Λ1: απόθεμα 0 → μόνο καταγραφή, μετά τη διαγραφή μένει 0 (όχι 1)· άγνωστη ποσότητα μένει άγνωστη', () => {
  const a = one(), h = a.item({ qty: 0 }), u = a.item({ qty: null }), id = a.fish([h, u]);
  assert.deepEqual([...a.f(id).tkLostEv[h]], []); assert.equal(a.lost(h), 1);
  const D = a.del(id); assert.equal(a.q(h), 0); assert.equal(a.t(u).qty, null); assert.equal(a.lost(h), 0); assert.equal(a.F.txt(D.info), '', 'κανένα ψεύτικο +1');
});
test('Λ2: τεχνητό σε δύο κουτιά → γυρίζει στο ίδιο κουτί', () => {
  const a = one(), l = a.item({ type: 'lure', name: 'J', qty: 3, boxId: 'A' }); a.K.move(a.t(l), 'A', 'B', 2);
  const id = a.fish([l]); assert.deepEqual(a.box(l), { B: 2 }); const D = a.del(id); assert.deepEqual(a.box(l), { A: 1, B: 2 }); assert.equal(a.F.txt(D.info), 'J: +1 στον Εξοπλισμό.');
});
test('Λ3: αγκίστρι Σπίτι 4 / Βάρκα 2 → από πραγματικό μέρος, κανένα αρνητικό', () => {
  const a = one(), h = a.item(); a.K.move(a.t(h), '-', 'pl:home', 4); a.K.move(a.t(h), '-', 'pl:boat', 2); const b0 = a.box(h), id = a.fish([h]);
  assert.ok(Object.values(a.K.state(a.t(h)).box).every(n => n >= 0)); assert.equal(a.q(h), 5); a.del(id); assert.deepEqual(a.box(h), b0);
});
test('Λ4 (Ε-α): μέτρησες 5 μετά την απώλεια → μένει 5, με μήνυμα', () => {
  const a = one(), h = a.item(), id = a.fish([h]); a.K.count(a.t(h), '-', 5); const D = a.del(id);
  assert.equal(a.q(h), 5); assert.equal(a.lost(h), 0); assert.match(a.F.txt(D.info), /μένει 5, γιατί μέτρησες μετά/);
});
test('Λ5: το ψάρι δεν γράφεται → απόθεμα και μετρητής όπως πριν· «Δοκίμασε ξανά» = ακριβώς −1', () => {
  const a = one(), h = a.item(), ok = refuse(a, 'alkyon-bites');
  for (let i = 0; i < 3; i++) { assert.equal(a.F.put({ species: 'x', prof: 'boat' }, [], [h], { id: 'F1' }), null); assert.equal(a.q(h), 6); assert.equal(a.lost(h), 0); assert.equal(a.pend(), 0); }
  ok(); assert.ok(a.F.put({ species: 'x', prof: 'boat' }, [], [h], { id: 'F1' })); assert.equal(a.q(h), 5); assert.equal(a.lost(h), 1); assert.equal(a.live(h), 1);
});
test('Λ5β: γεμάτο κινητό σε κάθε κλειδί χωριστά → ποτέ δεύτερη αφαίρεση, και μετά το άδειασμα όλα σωστά', () => {
  for (const key of ['*', 'alkyon-stock', 'alkyon-tackle', 'alkyon-bites', 'alkyon-tkfish-pend']) {
    const a = one(), h = a.item(), ok = refuse(a, key); assert.equal(a.F.put({ species: 'x', prof: 'boat' }, [], [h], { id: 'F1' }), null, key); ok(); a.F.sweep();
    assert.equal(a.q(h), 6, key); assert.equal(a.lost(h), 0, key); assert.equal(a.pend(), 0, key); assert.ok(a.F.put({ species: 'x', prof: 'boat' }, [], [h], { id: 'F1' })); assert.equal(a.q(h), 5, key); assert.equal(a.lost(h), 1, key);
  }
});
test('κλείσιμο στη μέση της αφαίρεσης, μετά από κάθε εγγραφή: η ανάκαμψη δίνει ή όλα ή τίποτα', () => {
  for (let n = 1; n < 12; n++) {
    const a = one(), h = a.item(); a.K.adj(a.t(h), 0); const L = a.ctx.localStorage, f = L.setItem; let k = 0, dead = false;
    const s = a.ls.set; a.ls.set = (x, v) => { if (dead) throw new Error('dead'); if (++k > n) { dead = true; throw new Error('dead'); } s(x, v); }; L.setItem = (x, v) => { if (dead) throw new Error('dead'); return f(x, v); };
    try { a.F.put({ species: 'x', prof: 'boat' }, [], [h], { id: 'F1' }); } catch (e) { /* κλείσιμο */ } a.ls.set = s; L.setItem = f; a.F.sweep(); a.F.sweep();
    const has = !!a.f('F1'); assert.equal(a.q(h), has ? 5 : 6, 'μετά από ' + n); assert.equal(a.lost(h), has ? 1 : 0, 'μετρητής μετά από ' + n); assert.equal(a.pend(), 0);
  }
});
test('κλείσιμο στη μέση της διαγραφής, μετά από κάθε εγγραφή', () => {
  for (let n = 0; n < 12; n++) {
    const a = one(), h = a.item(), id = a.fish([h]); const L = a.ctx.localStorage, f = L.setItem, s = a.ls.set; let k = 0, dead = false;
    a.ls.set = (x, v) => { if (dead || ++k > n) { dead = true; throw new Error('dead'); } s(x, v); }; L.setItem = (x, v) => { if (dead) throw new Error('dead'); return f(x, v); };
    try { a.del(id); } catch (e) { /* κλείσιμο */ } a.ls.set = s; L.setItem = f; a.F.sweep(); a.F.sweep();
    const has = !!a.f(id); assert.equal(a.q(h), has ? 5 : 6, 'μετά από ' + n); assert.equal(a.lost(h), has ? 1 : 0, 'μετρητής μετά από ' + n); assert.equal(a.pend(), 0);
  }
});
test('Λ6: δύο κινητά σβήνουν το ίδιο ψάρι εκτός σύνδεσης → 6, όχι 7 (και με κομμάτι που έχει μετρηθεί)', async () => {
  for (const flip of [0, 1]) { const { a, b } = await two(), h = a.item(); a.K.count(a.t(h), '-', 6); const id = a.fish([h]); await sync(a, b); assert.equal(b.q(h), 5); a.del(id); b.del(id); await sync(...(flip ? [b, a] : [a, b])); assert.equal(a.q(h), 6); assert.equal(b.q(h), 6); }
});
test('ίδια απώλεια στο ίδιο ψάρι από δύο κινητά → μία αφαίρεση, μία επιστροφή', async () => {
  for (const flip of [0, 1]) { const { a, b } = await two(), h = a.item(), id = a.fish([]) || a.store.save('bites', { species: 'x' }); await sync(a, b); a.edit(id, [h]); b.edit(id, [h]); await sync(...(flip ? [b, a] : [a, b]));
    assert.equal(a.q(h), 5); assert.equal(b.q(h), 5); b.del(id); await sync(a, b); assert.equal(a.q(h), 6); assert.equal(b.q(h), 6); }
});
test('το ψάρι ήρθε πριν από τα γεγονότα του: η επιστροφή περιμένει και γίνεται μετά τον συγχρονισμό· δήλωση ξανά στο μεταξύ δεν γράφεται', async () => {
  const { a, b } = await two(), h = a.item(); a.K.adj(a.t(h), 0); await sync(a, b); const id = a.fish([h]); b.store.save('bites', { ...a.f(id) });
  const r = b.edit(id, []); assert.equal(r.info[0].wait, true); assert.equal(b.pend(), 1); assert.match(b.F.txt(r.info), /μετά τον συγχρονισμό/); assert.equal(b.f(id).tkLost, undefined);
  const w = b.F.put({ ...b.f(id), notes: 'n' }, [], [h]); assert.equal(w.wait, true); assert.equal(b.f(id).notes, 'n'); assert.equal(b.f(id).tkLost, undefined);
  await sync(b, a); assert.equal(b.pend(), 0); assert.equal(b.q(h), 6); assert.equal(a.q(h), 6);
});
test('Αναίρεση διαγραφής: −1 ξανά από το ίδιο κουτί· διαγραφή ξανά → 6· το ψάρι ίδιο', () => {
  const a = one(), l = a.item({ type: 'lure', name: 'J', qty: 3, boxId: 'A' }); a.K.move(a.t(l), 'A', 'B', 2); const id = a.fish([l]);
  for (let i = 0; i < 3; i++) { const D = a.del(id); assert.deepEqual(a.box(l), { A: 1, B: 2 }); assert.equal(a.lost(l), 0); assert.ok(a.F.back(D).ok); assert.deepEqual(a.box(l), { B: 2 }); assert.equal(a.lost(l), 1); assert.equal(a.f(id).species, 'Συναγρίδα'); assert.equal(a.live(l), 1); }
  a.del(id); assert.equal(a.q(l), 3);
});
test('Αναίρεση διαγραφής και μέτρηση: πριν → 5 μένει 5· ανάμεσα στο ίδιο κουτί → μένει· σε άλλο κουτί → −1 από το δικό του', () => {
  let a = one(), h = a.item(), id = a.fish([h]); a.K.count(a.t(h), '-', 5); let D = a.del(id); a.F.back(D); assert.equal(a.q(h), 5); assert.deepEqual([...a.f(id).tkLostEv[h]], []); a.del(id); assert.equal(a.q(h), 5);
  a = one(); h = a.item(); id = a.fish([h]); D = a.del(id); a.K.count(a.t(h), '-', 6); a.F.back(D); assert.equal(a.q(h), 6);
  a = one(); const l = a.item({ type: 'lure', name: 'J', qty: 3, boxId: 'A' }); a.K.move(a.t(l), 'A', 'B', 1); id = a.fish([l]); D = a.del(id); a.K.count(a.t(l), 'B', 1); a.F.back(D); assert.deepEqual(a.box(l), { A: 1, B: 1 });
});
test('×0, αγόρασες 3, διαγραφή → 3, Αναίρεση → 3', () => {
  const a = one(), h = a.item({ qty: 0 }), id = a.fish([h]); a.K.adj(a.t(h), 3); const D = a.del(id); assert.equal(a.q(h), 3); a.F.back(D); assert.equal(a.q(h), 3); assert.equal(a.lost(h), 1);
});
test('δύο κομμάτια, το ένα γύρισε και το άλλο περιμένει → Αναίρεση: νέα γενιά στο ένα, αρχικά γεγονότα στο άλλο', async () => {
  const { a, b } = await two(), h = a.item(), g = a.item({ name: 'G' }); a.K.adj(a.t(g), 0); a.K.adj(a.t(h), 0); await sync(a, b); const id = a.fish([h, g]); const ev = a.f(id).tkLostEv;
  b.store.save('stock', { ...a.recs('stock').find(e => e.id === ev[h][0]) }); b.store.save('bites', { ...a.f(id) }); const D = b.del(id); assert.equal(b.q(h), 6); assert.equal(D.info.find(z => z.tk === g).wait, true);
  assert.ok(b.F.back(D).ok); assert.equal(b.pend(), 0); assert.equal(b.q(h), 5); assert.deepEqual([...b.f(id).tkLostEv[g]], [...ev[g]]); assert.notDeepEqual([...b.f(id).tkLostEv[h]], [...ev[h]]);
  await sync(b, a); for (const d of [a, b]) { assert.equal(d.q(h), 5); assert.equal(d.q(g), 5); }
});
test('Rapala → Shimano στην επεξεργασία, και με κλείσιμο αμέσως μετά την εγγραφή του ψαριού', () => {
  for (const crash of [0, 1]) { const a = one(), r = a.item({ name: 'R' }), s = a.item({ name: 'S' }), id = a.fish([r]);
    if (crash) { const u = a.K.undo; a.K.undo = () => { throw new Error('dead'); }; try { a.edit(id, [s]); } catch (e) { /* κλείσιμο */ } a.K.undo = u; assert.deepEqual([...a.f(id).tkLost], [s]); a.F.sweep(); } else a.edit(id, [s]);
    assert.equal(a.q(r), 6); assert.equal(a.q(s), 5); assert.equal(a.lost(s), 1); assert.equal(a.pend(), 0); }
});
test('παλιά ανοιχτή φόρμα ενώ άλλο κινητό έβγαλε την απώλεια: δεν την ξαναφέρνει· αν έβαλε, δεν τη χάνει', () => {
  let a = one(), h = a.item(), id = a.fish([h]), e = { ...a.f(id) }; a.edit(id, []); a.F.put({ ...e, notes: 'n' }, [h], [h]); assert.equal(a.f(id).tkLost, undefined); assert.equal(a.f(id).tkLostEv, undefined); assert.equal(a.q(h), 6); assert.equal(a.f(id).notes, 'n');
  a = one(); h = a.item(); id = a.store.save('bites', { species: 'x' }); e = { ...a.f(id) }; a.edit(id, [h]); a.F.put({ ...e, notes: 'n' }, [], []); assert.deepEqual([...a.f(id).tkLost], [h]); assert.equal(a.q(h), 5);
});
test('το ψάρι σβήστηκε από άλλο κινητό όσο ήταν ανοιχτή η φόρμα: αποθήκευση → μία αφαίρεση', () => {
  const a = one(), h = a.item(), id = a.fish([h]), e = { ...a.f(id) }; a.del(id); assert.equal(a.q(h), 6); a.F.put({ ...e }, [h], [h]); assert.equal(a.q(h), 5); assert.equal(a.lost(h), 1); a.del(id); assert.equal(a.q(h), 6);
});
test('βάλε, βγάλε, ξαναβάλε την ίδια απώλεια: κάθε φορά σωστό', () => {
  const a = one(), h = a.item(), id = a.fish([h]); for (let i = 0; i < 3; i++) { a.edit(id, []); assert.equal(a.q(h), 6); assert.equal(a.lost(h), 0); a.edit(id, [h]); assert.equal(a.q(h), 5); assert.equal(a.lost(h), 1); }
});
test('η διαγραφή δεν γράφεται → ok:false, το ψάρι και το απόθεμα μένουν, καμία εκκρεμότητα', () => {
  const a = one(), h = a.item(), id = a.fish([h]), ok = refuse(a, 'alkyon-bites'); assert.equal(a.del(id).ok, false); ok(); a.F.sweep(); assert.ok(a.f(id)); assert.equal(a.q(h), 5); assert.equal(a.lost(h), 1); assert.equal(a.pend(), 0);
});
test('διαγραφή με άρνηση στην ουρά: τίποτα δεν σβήνεται και τίποτα δεν χάνεται· «Δοκίμασε ξανά» → 6', () => {
  const a = one(), h = a.item(), id = a.fish([h]), ok = refuse(a, 'alkyon-tkfish-pend'), D = a.del(id); assert.equal(D.ok, false); assert.equal(a.fails, 1); assert.ok(a.f(id)); assert.equal(a.q(h), 5); assert.equal(a.lost(h), 1);
  ok(); a.retry(); assert.equal(a.f(id), null); assert.equal(a.q(h), 6); assert.equal(a.lost(h), 0); assert.equal(a.pend(), 0);
});
test('διαγραφή με «Αναίρεση» (store.delUndo): μήνυμα +1, επαναφορά −1· αν η επαναφορά δεν γραφτεί, όχι «Επαναφέρθηκε»', () => {
  const a = one(), h = a.item({ name: 'Rapala' }), id = a.fish([h]); a.store.delUndo('bites', a.f(id), 'Διαγράφηκε: Συναγρίδα.'); assert.equal(a.toasts.at(-1), 'Διαγράφηκε: Συναγρίδα.\nRapala: +1 στον Εξοπλισμό.'); assert.equal(a.q(h), 6); const undo = a.last.fn;
  const ok = refuse(a, 'alkyon-bites'), n = a.toasts.length; undo(); assert.equal(a.toasts.slice(n).includes('Επαναφέρθηκε.'), false); ok(); a.F.sweep(); assert.equal(a.q(h), 6);
  undo(); assert.equal(a.toasts.at(-1), 'Επαναφέρθηκε.'); assert.equal(a.q(h), 5); assert.equal(a.f(id).species, 'Συναγρίδα');
});
test('Αναίρεση διαγραφής όταν η επιστροφή τελείωσε καθυστερημένα (γεμάτος χώρος ή συγχρονισμός μέσα στα 7″) → −1 ξανά', async () => {
  const a = one(), h = a.item({ qty: 3 }), id = a.fish([h]), ok = refuse(a, 'alkyon-tackle'), D = a.del(id); ok(); a.F.sweep(); assert.equal(a.q(h), 3); assert.ok(a.F.back(D).ok); assert.equal(a.q(h), 2); assert.equal(a.lost(h), 1);
  const { a: x, b } = await two(), g = x.item(); x.K.adj(x.t(g), 0); await sync(x, b); const f = x.fish([g]); b.store.save('bites', { ...x.f(f) }); const E = b.del(f); assert.equal(E.info[0].wait, true); await sync(x, b); assert.equal(b.q(g), 6);
  assert.ok(b.F.back(E).ok); await sync(b, x); for (const d of [x, b]) { assert.equal(d.q(g), 5); assert.equal(d.f(f).tkLost.length, 1); }
});
test('Αναίρεση διαγραφής ενώ το αρχικό μέρος άδειασε με μετακίνηση → −1 από εκεί που έχει', () => {
  const a = one(), h = a.item({ qty: 1 }), id = a.fish([h]), D = a.del(id); a.K.move(a.t(h), '-', 'pl:home', 1); a.F.back(D); assert.equal(a.q(h), 0); a.del(id); assert.equal(a.q(h), 1);
});
test('σκέτη διαγραφή (κουμπί καλαμιού) με άρνηση → «Δοκίμασε ξανά» επιστρέφει και τον εξοπλισμό', () => {
  const a = one(), h = a.item(), id = a.fish([h]), L = a.store.remove; let rt; a.store.remove = (k, i, o) => { rt = o.retry; return false; }; assert.equal(a.del(id).ok, false); a.store.remove = L; rt(); assert.equal(a.f(id), null); assert.equal(a.q(h), 6); assert.equal(a.lost(h), 0);
});
test('ψάρι που είχε ήδη σβηστεί αλλού, διαγραφή από παλιά λίστα και Αναίρεση → −1 μία φορά', () => {
  const a = one(), h = a.item(), id = a.fish([h]), old = { ...a.f(id) }; a.del(id); a.store.delUndo('bites', old, 'x'); a.last.fn(); assert.ok(a.f(id)); assert.equal(a.q(h), 5); assert.equal(a.lost(h), 1);
});
test('μισή αφαίρεση που δεν αναιρείται: το ψάρι δεν γράφεται χωρίς την απώλεια, μετά όλα κανονικά', () => {
  const a = one(), h = a.item(), u = a.K.undo, ok = refuse(a, 'alkyon-bites'); a.K.undo = () => null; const put = () => a.F.put({ species: 'x', prof: 'boat' }, [], [h], { id: 'F1' }); assert.equal(put(), null); ok(); assert.equal(put(), null); assert.equal(a.f('F1'), null);
  a.K.undo = u; assert.ok(put()); assert.equal(a.q(h), 5); assert.equal(a.lost(h), 1); assert.equal(a.live(h), 1);
});
test('παλιό ψάρι χωρίς tkLostEv: ο παλιός δρόμος (+1), και με «Αναίρεση»', () => {
  const a = one(), h = a.item({ qty: 5, lost: 1 }), id = a.store.save('bites', { species: 'x', tkLost: [h] }); const D = a.del(id); a.K.reconcile(); assert.equal(a.q(h), 6); assert.equal(a.lost(h), 0); a.F.back(D); a.K.reconcile(); assert.equal(a.q(h), 5); assert.equal(a.lost(h), 1); assert.equal(a.f(id).tkLostEv, undefined);
});
test('παλιά έκδοση βγάζει την απώλεια νέου ψαριού (μένει tkLostEv): η νέα δεν επιστρέφει δεύτερη φορά, και ξαναδηλώνει σωστά', () => {
  const a = one(), h = a.item(), id = a.fish([h]), f = { ...a.f(id) }; delete f.tkLost; a.B.adjLost([h], 1); a.K.reconcile(); a.store.save('bites', f); assert.equal(a.q(h), 6);
  a.edit(id, [h], []); assert.equal(a.q(h), 5); a.del(id); assert.equal(a.q(h), 6);
});
test('σβησμένο κομμάτι: τίποτα δεν σπάει', () => {
  const a = one(), h = a.item(), id = a.fish([h]); a.store.remove('tackle', h); const D = a.del(id); assert.ok(D.ok); assert.equal(a.F.txt(D.info), ''); assert.ok(a.F.back(D).ok);
});
test('ψάρι χωρίς απώλεια: κανένα νέο πεδίο, κανένα γεγονός, καμία ουρά', () => {
  const a = one(), h = a.item(), id = a.fish([]); assert.deepEqual(Object.keys(a.f(id)).filter(k => /^tk/.test(k)), []); a.edit(id, []); a.del(id); assert.equal(a.recs('stock').length, 0); assert.equal(a.pend(), 0); assert.equal(a.q(h), 6);
});
test('όλοι οι δρόμοι διαγραφής ψαριού περνούν από την ίδια επιστροφή· η ουρά δεν συγχρονίζεται', () => {
  const R = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), body = BF.slice(BF.indexOf('/* <<< m-tk-fishloss */'));
  assert.match(BF, /if\(extra&&extra\.pest&&!miss\) rec\.pest=extra\.pest;/); assert.match(BF, /B\.quickRec\(false,null,null,true,x\)/, 'λαγοκέφαλος από την πρώτη εγγραφή');
  assert.doesNotMatch(body, /adjLost\(|remove\('bites'/); for (const f of ['v4/store.js', 'v4/cards.js', 'v4/quicklog.js', 'v4/rodkey.js']) assert.match(R(f), /tkFish/, f);
  assert.doesNotMatch(R('v4/store.js').match(/var SETS=\[[^\]]*\]/)[0], /tkfish/);
});
