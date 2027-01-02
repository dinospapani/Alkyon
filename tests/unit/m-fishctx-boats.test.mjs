// m-fishctx-boats (20/12/2026): Προφίλ › «Σκάφη (N)» — λίστα σκαφών, όρια πρώτης φοράς, ★, διαγραφή, και ο κανόνας
// «μέσα σε έξοδο, αλλαγή ★ ή ορίων ισχύει αμέσως μόνο αν είναι αυστηρότερη» (Dinos 20/12 19:03).
// Τρέχουν το πραγματικό v4/store.js + fishctx.js + vessels.js σε «συσκευή» (Node vm). Η Έναρξη, το payload ασφαλείας και τα ρολόγια δεν αλλάζουν.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { FakeServer, device, ROOT } from './harness.mjs';

const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const BOAT = { boat: { name: 'CAPTAIN SOU', model: 'SH 760', len: 7.6 }, eng: { h: 120 } }, LIM = { wind: 25, wave: 2.2, gust: 32 };
function dev({ boat = BOAT, lim = LIM, fprof = 'boat' } = {}) {
  const d = device(new FakeServer());
  if (boat) d.ls.set('alkyon-boat', boat); if (lim) d.ls.set('alkyon-limits', lim); d.ls.set('alkyon-fprof', fprof); d.ls.set('alkyon-smart', { cruise: 24 });
  d.load('v4/fishctx.js'); d.load('v4/vessels.js'); d.V = d.ctx.AK.vessels;
  d.trip = on => d.ls.set('alkyon-safe', on ? { active: true, id: 's1', start: Date.now() - 600e3, prof: 'boat' } : { active: false });
  d.lim = () => d.ls.get('alkyon-limits', null); d.star = () => d.V.main();
  return d;
}
const J = x => JSON.parse(JSON.stringify(x));

test('Ασφάλεια (μπλοκάρει το release): το payload safety_trips, το safeLoc και τα args του ▶ είναι ίδια με το main· το branch δεν αγγίζει trip.js / boat-view.js', () => {
  const s = SRC('v4/trip.js'), h = x => crypto.createHash('sha256').update(x || '').digest('hex').slice(0, 16);
  const fn = name => { const i = s.indexOf('\nfunction ' + name + '('); const j = s.indexOf('\nfunction ', i + 5); return s.slice(i, j); };
  assert.equal(h(fn('pushTrip')), '74d4fef6116eda92' /* δηλωμένη αλλαγή DOT-398-FINAL-1: μία γραμμή, έλεγχος πριν από την πρώτη «ενεργή» (gate)· πριν: δηλωμένη αλλαγή m14 (Μ1.57, DOT-M14-REVIEW-01): μόνο ο έλεγχος της απάντησης· το payload φυλάγεται στο m14-trip-ack */); assert.equal(h(fn('safeLoc')), '81f02266162b91c1');
  assert.equal(h(s.match(/var args=\{prof:tProf[^\n]*?\};/)[0]), 'c26fbc46e9465769');
  const vv = SRC('v4/vessels-view.js');
  assert.ok(!/safety_trips|pushTrip|alkyon-safe|ls\.set\('alkyon-(limits|boat|smart)'/.test(vv), 'η οθόνη δεν γράφει έξοδο ούτε τα παλιά κλειδιά απευθείας (μόνο μέσω B.vessels)');
});

test('Μετάβαση: ο Captain Sou μένει αυτούσιος ★· η νέα οθόνη/βοηθητικά δεν αλλάζουν αποθηκευμένες τιμές', () => {
  const d = dev();
  assert.deepEqual(J(d.V.list().map(v => [v.id, v.kind, v.name, v.len, v.main, v.limits.wind, v.limits.gust, v.limits.wave])), [['v_legacy', 'boat', 'CAPTAIN SOU', 7.6, true, 25, 32, 2.2]]);
  d.V.applyPending(); d.V.pending(); d.V.canDel('v_legacy');
  assert.deepEqual(J(d.ls.get('alkyon-boat')), BOAT); assert.deepEqual(J(d.lim()), LIM); assert.equal(d.ls.get('alkyon-smart').cruise, 24);
  assert.equal(d.ls.get('alkyon-vessels-pend', null), null);
});

test('Όρια πρώτης φοράς: καγιάκ 10/15 kn · 0,5 m, float tube 8/12 kn, ακτή κύμα 1,0 m· νέο σκάφος ποτέ ★ μόνο του· το ★ και τα παλιά κλειδιά δεν αλλάζουν', () => {
  const d = dev();
  const k = d.V.get(d.V.add('kayak', 'Καγιάκ')), f = d.V.get(d.V.add('float', 'Float tube')), r = d.V.get(d.V.add('rib', 'RIB')), s = d.V.get(d.V.add('shore', ''));
  assert.deepEqual(J([k.limits.wind, k.limits.gust, k.limits.wave, k.main]), [10, 15, 0.5, false]);
  assert.deepEqual(J([f.limits.wind, f.limits.gust, f.main]), [8, 12, false]); assert.ok(f.limits.wave <= 0.5, 'float tube: κύμα όχι πιο χαλαρό από του καγιάκ');
  assert.deepEqual(J([r.limits.wind, r.limits.gust, r.limits.wave, r.main]), [14, 24, 0.9, false]);   // προεπιλογή εφαρμογής, όχι τα όρια του ★
  assert.equal(s.limits.wave, 1.0); assert.equal(s.id, 'v_shore'); assert.equal(d.V.add('shore', ''), 'v_shore', 'μία κάρτα Ακτής');
  assert.equal(d.star().id, 'v_legacy'); assert.deepEqual(J(d.lim()), LIM); assert.deepEqual(J(d.ls.get('alkyon-boat')), BOAT);
  assert.equal(d.V.list().length, 5);
  /* πρώτο σκάφος σε άδεια λίστα γίνεται ★ */
  const e = dev({ boat: null, lim: null }); assert.equal(e.V.list().length, 0); const id = e.V.add('kayak', 'K'); assert.equal(e.V.get(id).main, true);
  assert.deepEqual(J(e.lim()), { wind: 10, gust: 15, wave: 0.5 });
});

test('Αλλαγή ★ ΕΚΤΟΣ εξόδου: ισχύει αμέσως, ο καθρέφτης γράφει όνομα και όρια στα παλιά κλειδιά (Έναρξη/ρολόγια παίρνουν το ★)', () => {
  const d = dev(), id = d.V.add('rib', 'Φουσκωτό'); d.V.put(Object.assign({}, d.V.get(id), { len: 4.2, limits: { wind: 14, gust: 22, wave: 0.8 } }));
  assert.equal(d.V.setMain(id), 'now'); assert.equal(d.star().id, id); assert.equal(d.V.list().filter(v => v.main).length, 1);
  assert.deepEqual(J(d.lim()), { wind: 14, wave: 0.8, gust: 22 }); assert.equal(d.ls.get('alkyon-boat').boat.name, 'Φουσκωτό'); assert.equal(d.ls.get('alkyon-boat').boat.len, 4.2);
  assert.equal(d.ls.get('alkyon-boat').eng.h, 120, 'τα υπόλοιπα του alkyon-boat μένουν');
  /* και πίσω (πιο χαλαρά όρια): εκτός εξόδου επιτρέπεται, το επέλεξε ο χρήστης */
  assert.equal(d.V.setMain('v_legacy'), 'now'); assert.deepEqual(J(d.lim()), { wind: 25, wave: 2.2, gust: 32 }); assert.equal(d.ls.get('alkyon-boat').boat.name, 'CAPTAIN SOU');
});

test('Αλλαγή ★ ΜΕΣΑ σε έξοδο: πιο χαλαρά όρια → «από την επόμενη έξοδο» (τίποτα δεν αλλάζει τώρα)· αυστηρότερα → αμέσως', () => {
  const d = dev(), kay = d.V.add('kayak', 'Καγιάκ'); d.V.setMain(kay);   // ★ = καγιάκ 10/15/0,5
  d.trip(true);
  assert.equal(d.V.setMain('v_legacy'), 'later'); assert.equal(d.star().id, kay); assert.deepEqual(J(d.lim()), { wind: 10, wave: 0.5, gust: 15 });
  assert.equal(d.V.pending().main, 'v_legacy');
  assert.equal(d.V.applyPending(), false, 'όσο τρέχει η έξοδος δεν εφαρμόζεται');
  d.trip(false); assert.equal(d.V.applyPending(), true); assert.equal(d.star().id, 'v_legacy'); assert.deepEqual(J(d.lim()), { wind: 25, wave: 2.2, gust: 32 }); assert.equal(d.ls.get('alkyon-vessels-pend', null), null);
  /* αντίστροφα: ★ Captain Sou → καγιάκ (όλα αυστηρότερα) μέσα σε έξοδο → αμέσως */
  d.trip(true); assert.equal(d.V.setMain(kay), 'now'); assert.equal(d.star().id, kay); assert.deepEqual(J(d.lim()), { wind: 10, wave: 0.5, gust: 15 });
  /* μικτό (ένα όριο πιο χαλαρό αρκεί) → αργότερα */
  const mix = d.V.add('boat', 'Mix'); d.V.put(Object.assign({}, d.V.get(mix), { limits: { wind: 8, gust: 12, wave: 0.6 } }));
  assert.equal(d.V.setMain(mix), 'later'); assert.equal(d.star().id, kay);
  /* ακύρωση: ξαναδιαλέγω το ίδιο ★ → η εκκρεμότητα φεύγει */
  assert.equal(d.V.setMain(kay), 'now'); assert.equal(d.V.pending().main, undefined);
});

test('Αλλαγή ορίων ΜΕΣΑ σε έξοδο στο σκάφος που ισχύει: τα αυστηρότερα αμέσως, τα πιο χαλαρά μετά την έξοδο· άλλο σκάφος αλλάζει ελεύθερα', () => {
  const d = dev(); d.trip(true);
  assert.equal(d.V.setLimits('v_legacy', { wind: 30, gust: 32, wave: 2.2 }), 'later'); assert.deepEqual(J(d.lim()), LIM); assert.equal(d.star().limits.wind, 25);
  assert.equal(d.V.setLimits('v_legacy', { wind: 30, gust: 20, wave: 2.5 }), 'part');
  assert.deepEqual(J(d.lim()), { wind: 25, wave: 2.2, gust: 20 }); assert.deepEqual(J(d.V.pending().lim), { id: 'v_legacy', limits: { wind: 30, gust: 20, wave: 2.5 } });
  assert.equal(d.V.setLimits('v_legacy', { wind: 20, gust: 20, wave: 1.5 }), 'now'); assert.deepEqual(J(d.lim()), { wind: 20, wave: 1.5, gust: 20 }); assert.equal(d.V.pending().lim, undefined, 'η αυστηρότερη επιλογή ακυρώνει την εκκρεμότητα');
  const k = d.V.add('kayak', 'K'); assert.equal(d.V.setLimits(k, { wind: 12, gust: 18, wave: 0.7 }), 'now'); assert.equal(d.V.get(k).limits.wind, 12); assert.deepEqual(J(d.lim()), { wind: 20, wave: 1.5, gust: 20 });
  d.V.setLimits('v_legacy', { wind: 28, gust: 20, wave: 1.5 }); d.trip(false); d.V.applyPending();
  assert.deepEqual(J(d.lim()), { wind: 28, wave: 1.5, gust: 20 }); assert.equal(d.star().limits.wind, 28);
  /* εκτός εξόδου: ό,τι διαλέξει ο χρήστης */
  assert.equal(d.V.setLimits('v_legacy', { wind: 30, gust: 40, wave: 2.5 }), 'now'); assert.deepEqual(J(d.lim()), { wind: 30, wave: 2.5, gust: 40 });
});

test('Η παλιά κάρτα «Όρια ασφαλείας» (alkyon-limits) μέσα σε έξοδο: πιο χαλαρό όριο δεν ισχύει τώρα, αυστηρότερο ισχύει· εκτός εξόδου όπως πριν', () => {
  const d = dev(); d.trip(true);
  d.ls.set('alkyon-limits', { wind: 30, wave: 2.2, gust: 32 }); d.V.fromLocal();
  assert.deepEqual(J(d.lim()), LIM, 'ο καθρέφτης γράφει πίσω τα όρια που ισχύουν'); assert.equal(d.star().limits.wind, 25); assert.equal(d.V.pending().lim.limits.wind, 30);
  d.ls.set('alkyon-limits', { wind: 30, wave: 1.0, gust: 32 }); d.V.fromLocal();
  assert.deepEqual(J(d.lim()), { wind: 25, wave: 1.0, gust: 32 }); assert.deepEqual(J(d.V.pending().lim.limits), { wind: 30, gust: 32, wave: 1.0 });
  d.ls.set('alkyon-limits', { wind: 12, wave: 1.0, gust: 20 }); d.V.fromLocal();
  assert.deepEqual(J(d.lim()), { wind: 12, wave: 1.0, gust: 20 }); assert.equal(d.V.pending().lim, undefined);
  d.trip(false);
  d.ls.set('alkyon-limits', { wind: 28, wave: 2.0, gust: 34 }); d.V.fromLocal(); assert.equal(d.star().limits.wind, 28); assert.deepEqual(J(d.lim()), { wind: 28, wave: 2.0, gust: 34 });
});

test('Διαγραφή: το τελευταίο δεν σβήνεται· αν σβηστεί το ★, ★ γίνεται το επόμενο και ο καθρέφτης ακολουθεί· το σκάφος της εξόδου που τρέχει δεν σβήνεται', () => {
  const d = dev(); assert.equal(d.V.canDel('v_legacy'), 'last');
  const r = d.V.add('rib', 'RIB'); d.V.put(Object.assign({}, d.V.get(r), { limits: { wind: 14, gust: 22, wave: 0.8 } }));
  assert.equal(d.V.canDel('v_legacy'), true); assert.equal(d.V.canDel(r), true);
  d.trip(true); assert.equal(d.V.canDel('v_legacy'), 'trip'); assert.equal(d.V.canDel(r), true); d.trip(false);
  assert.equal(d.V.del('v_legacy'), true); assert.equal(d.star().id, r); assert.equal(d.V.list().length, 1);
  assert.deepEqual(J(d.lim()), { wind: 14, wave: 0.8, gust: 22 }); assert.equal(d.ls.get('alkyon-boat').boat.name, 'RIB');
  assert.ok(d.tombs().some(t => t.k === 'vessels' && t.id === 'v_legacy'), 'tombstone (δεν ξαναέρχεται από τον συγχρονισμό)');
  assert.equal(d.V.migrate(), null, 'η μετάβαση δεν ξαναφτιάχνει το v_legacy'); assert.equal(d.V.canDel(r), 'last');
  /* εκκρεμότητα για σκάφος που σβήστηκε αγνοείται */
  const k = d.V.add('kayak', 'K'); d.V.setMain(k); d.trip(true); assert.equal(d.V.setMain(r), 'later'); d.V.del(r); assert.equal(d.V.pending().main, undefined); d.trip(false); d.V.applyPending(); assert.equal(d.star().id, k);
});

/* ---------------- έλεγχος ChatGPT 20/12 (P1) ---------------- */
test('P1: διαδοχικές αλλαγές στην ίδια έξοδο 15 → 10 → 13 kn: τώρα μένει 10, 13 από την επόμενη· η σύγκριση γίνεται πάντα με τα όρια που ισχύουν', () => {
  const d = dev({ lim: { wind: 15, gust: 24, wave: 0.9 } }); d.trip(true);
  assert.equal(d.V.setLimits('v_legacy', { wind: 10 }), 'now'); assert.equal(d.lim().wind, 10);
  assert.equal(d.V.setLimits('v_legacy', { wind: 13 }), 'later'); assert.equal(d.lim().wind, 10); assert.equal(d.star().limits.wind, 10); assert.equal(d.V.pending().lim.limits.wind, 13);
  assert.equal(d.V.setLimits('v_legacy', { wind: 16 }), 'later'); assert.equal(d.lim().wind, 10); assert.equal(d.V.pending().lim.limits.wind, 16, 'η τελευταία επιθυμία αντικαθιστά την προηγούμενη');
  /* το ίδιο από την παλιά κάρτα */
  d.ls.set('alkyon-limits', { wind: 13, gust: 24, wave: 0.9 }); d.V.fromLocal(); assert.equal(d.lim().wind, 10); assert.equal(d.V.pending().lim.limits.wind, 13);
  d.trip(false); d.V.applyPending(); assert.equal(d.lim().wind, 13); assert.equal(d.V.applyPending(), false, 'εφαρμόζεται μία φορά');
});

test('P1: εκκρεμότητα — επανεκκίνηση εφαρμογής μέσα σε έξοδο δεν την εφαρμόζει· μετά την έξοδο ναι, μία φορά· ακύρωση· διαδοχικές', () => {
  const d = dev(), kay = d.V.add('kayak', 'K'); d.V.setMain(kay); d.trip(true);
  assert.equal(d.V.setMain('v_legacy'), 'later');
  d.load('v4/vessels.js'); d.V = d.ctx.AK.vessels;   // «επανεκκίνηση» με την έξοδο ενεργή
  assert.equal(d.star().id, kay); assert.deepEqual(J(d.lim()), { wind: 10, wave: 0.5, gust: 15 }); assert.equal(d.V.pending().main, 'v_legacy');
  /* διαδοχική: άλλο υποψήφιο ★ αντικαθιστά το προηγούμενο */
  const rib = d.V.add('rib', 'R'); assert.equal(d.V.setMain(rib), 'later'); assert.equal(d.V.pending().main, rib);
  /* ακύρωση */
  d.V.cancelPending(); assert.deepEqual(J(d.V.pending()), {}); d.trip(false); assert.equal(d.V.applyPending(), false); assert.equal(d.star().id, kay);
  /* επανεκκίνηση ΜΕΤΑ την έξοδο εφαρμόζει */
  d.trip(true); d.V.setMain('v_legacy'); d.trip(false); d.load('v4/vessels.js'); d.V = d.ctx.AK.vessels;
  assert.equal(d.star().id, 'v_legacy'); assert.deepEqual(J(d.lim()), { wind: 25, wave: 2.2, gust: 32 }); assert.equal(d.ls.get('alkyon-vessels-pend', null), null);
});

test('P1: αλλαγή είδους σε καγιάκ / float tube δεν αλλάζει ποτέ μόνη της τα όρια, αλλά η οθόνη ρωτά· η διαγραφή ★ κατονομάζει το επόμενο ★', () => {
  const d = dev();
  assert.deepEqual(J(d.V.looserThanFirst('v_legacy', 'kayak')), ['wind', 'gust', 'wave']); assert.deepEqual(J(d.V.looserThanFirst('v_legacy', 'rib')), []);
  d.V.put(Object.assign({}, d.V.get('v_legacy'), { kind: 'kayak' })); assert.deepEqual(J(d.lim()), LIM, 'η αλλαγή είδους δεν άγγιξε τα όρια');
  const k = d.V.add('kayak', 'K'); assert.deepEqual(J(d.V.looserThanFirst(k, 'float')), ['wind', 'gust']); assert.deepEqual(J(d.V.looserThanFirst(k, 'kayak')), []);
  assert.equal(d.V.nextMain('v_legacy').id, k); assert.equal(d.V.nextMain(k), null);
  const v = SRC('v4/vessels-view.js');
  assert.match(v, /function kindAsk\(k\)\{ var c=cur\(\); if\(!c\|\|!V\.looserThanFirst\(id,k\)\.length/); assert.match(v, /n\[q\]=Math\.min\(L\[q\],f\[q\]\)/, 'μόνο προς το αυστηρότερο');
  assert.match(v, /var nx=V\.nextMain\(id\); return nx\?[^;]*limFull\(V\.limOf\(nx\.limits\)\)/); assert.match(v, /V\.cancelPending\(\)/);
});

test('P1: όλοι όσοι ελέγχουν όρια διαβάζουν το ίδιο κλειδί (alkyon-limits) που γράφει ο καθρέφτης: Πρόγνωση, κάρτα ορίων, ειδοποιήσεις/server', () => {
  assert.match(SRC('forecast.js'), /localStorage\.getItem\('alkyon-limits'\)/);
  assert.match(SRC('v4/extras.js'), /function getL\(\)\{ var o=ls\.get\('alkyon-limits',null\)/); assert.match(SRC('v4/extras.js'), /B\.limits=getL;/);
  assert.match(SRC('v4/alerts-view.js'), /var L0=ls\.get\('alkyon-limits',null\)/);   // m-fishctx-start α (δηλωμένη): σε έξοδο στέλνει τα όρια του ★ (blobLimits)
  assert.match(SRC('forecast.js'), /const L=S\['alkyon-limits'\]/);
  /* και μέσα σε έξοδο το κλειδί κρατά πάντα τα όρια που ισχύουν (ποτέ πιο χαλαρά από την αρχή της εξόδου) */
  const d = dev(), k = d.V.add('kayak', 'K'); d.V.setMain(k); d.trip(true); const at0 = J(d.lim());
  for (const f of [() => d.V.setMain('v_legacy'), () => d.V.setLimits(k, { wind: 30, gust: 40, wave: 2.5 }), () => { d.ls.set('alkyon-limits', { wind: 30, wave: 2.5, gust: 40 }); d.V.fromLocal(); }, () => d.V.setLimits(k, { wind: 9 }), () => d.V.setLimits(k, { wind: 12 })]) {
    f(); const L = d.lim(); for (const q of ['wind', 'gust', 'wave']) assert.ok(L[q] <= at0[q], q + ' ' + L[q] + ' > ' + at0[q]); }
  assert.equal(d.lim().wind, 9);
});

test('Συγχρονισμός: νέα πεδία (keel, draft, home) ταξιδεύουν· η εκκρεμότητα μένει μόνο στο κινητό', async () => {
  const srv = new FakeServer(), mk = () => { const d = device(srv); d.load('v4/fishctx.js'); d.load('v4/vessels.js'); return d; };
  const a = mk(); a.ls.set('alkyon-boat', BOAT); a.ls.set('alkyon-limits', LIM); a.ctx.AK.vessels.migrate();
  const id = a.ctx.AK.vessels.add('kayak', 'Καγιάκ'); a.ctx.AK.vessels.put(Object.assign({}, a.ctx.AK.vessels.get(id), { draft: 0.2, keel: 0.5, home: { lat: 34.7, lon: 33.0, name: 'Λιμάνι' } }));
  await a.sync(); const b = mk(); await b.sync();
  const kb = b.ctx.AK.vessels.get(id); assert.deepEqual(J([kb.kind, kb.draft, kb.keel, kb.home.name, kb.limits.wind]), ['kayak', 0.2, 0.5, 'Λιμάνι', 10]);
  assert.ok(!/alkyon-vessels-pend/.test(SRC('v4/store.js').match(/var SETS=\[[^\]]*\]/)[0]) /* δηλωμένη αλλαγή m14 (Μ13.43): το store.js το φυλάει τοπικά στην αλλαγή λογαριασμού· στο SETS δεν μπαίνει */, 'το alkyon-vessels-pend δεν είναι στις ρυθμίσεις που συγχρονίζονται');
});

test('Οθόνη: γραμμή «Σκάφη (N)» στο Προφίλ, κουμπιά +, κάρτα Ακτής, κείμενα από το λεξικό, χωρίς αλλαγή στα αρχεία που δεν αγγίζει', () => {
  const p = SRC('v4/profile-view.js'), v = SRC('v4/vessels-view.js'), css = SRC('v4/app.css');
  assert.match(p, /B\.fishCtx\.label\('boatsN',EN,false,\{n:vs\.length\}\)/); assert.match(p, /B\.loadScripts\(\['vessels-view\.js'\]\)/);
  assert.match(v, /var ADDK=\['boat','rib','kayak','float'\]/); assert.match(v, /F\.label\('indicative',EN\)/); assert.match(v, /F\.label\('myBoats',EN\)/);
  assert.match(v, /location\.hash='#boat'/, 'η κάρτα ★ ανοίγει το #boat όπως πριν'); assert.match(v, /V\.setMain\(id\)/); assert.match(v, /V\.canDel\(id\)/); assert.match(v, /V\.setLimits\(id,/);
  for (const c of ['.vslc', '.vslgo', '.vsladd', '.vslpend', '.vsled']) assert.ok(css.includes(c + '{') || css.includes(c + ' '), c);
  assert.match(css, /\.vsladd \.vslplus\{min-height:4[4-9]px/); assert.match(css, /\.vsled\{[^}]*min-height:4[4-9]px/);
  const FC = SRC('v4/fishctx.js'); for (const k of ['boat', 'rib', 'kayak', 'float', 'boatsN', 'myBoats', 'indicative']) assert.ok(new RegExp('\\b' + k + ':\\[').test(FC), k);
  /* κάθε T() της οθόνης έχει ΕΛ και EN */
  const one = (v.match(/\bT\('(?:[^'\\]|\\.)*'\)/g) || []); assert.deepEqual(one, []);
});
