// m-fishctx-start α (20/12/2026): σκάφος ανά έξοδο + στιγμιότυπο ορίων. Τα όρια της εξόδου = στιγμιότυπο της Έναρξης (alkyon-safe.vesselSnap)·
// μέσα στην έξοδο αλλάζουν μόνο προς το αυστηρότερο, από αυτό το κινητό ή από συγχρονισμό (τα 4 tests που ζήτησε το ChatGPT 20/12).
// Τρέχουν το πραγματικό v4/store.js + syncmerge.js + fishctx.js + vessels.js σε «συσκευές» (Node vm) με ψεύτικο server.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';
import { FakeServer, device, ROOT } from './harness.mjs';

const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), J = x => JSON.parse(JSON.stringify(x));
const BOAT = { boat: { name: 'CAPTAIN SOU', len: 7.6 } }, LIM = { wind: 25, wave: 2.2, gust: 32 }, KAY = { wind: 10, wave: 0.5, gust: 15 };
function mk(srv, { seed = false } = {}) {
  const d = device(srv); if (seed) { d.ls.set('alkyon-boat', BOAT); d.ls.set('alkyon-limits', LIM); }
  d.load('v4/fishctx.js'); d.load('v4/vessels.js'); d.V = d.ctx.AK.vessels; d.lim = () => J(d.ls.get('alkyon-limits', null));
  d.start = id => { const sn = d.V.startSnap(id); d.ls.set('alkyon-safe', Object.assign({ active: true, id: 's1', start: Date.now() - 6e5, prof: 'boat' }, sn)); d.V.mirrorMain(); return sn; };
  d.end = () => { d.ls.set('alkyon-safe', Object.assign({}, d.ls.get('alkyon-safe', {}), { active: false })); d.V.applyPending(); };
  d.snap = () => J(d.V.tripLimits());
  return d;
}
/* δύο συσκευές του ίδιου λογαριασμού: Captain Sou ★ + καγιάκ, συγχρονισμένες */
async function pair() { const srv = new FakeServer(), a = mk(srv, { seed: true }); a.V.migrate(); const kay = a.V.add('kayak', 'Καγιάκ'); await a.sync(); const b = mk(srv); await b.sync(); await b.sync(); return { srv, a, b, kay }; }

test('Ασφάλεια (μπλοκάρει το release): payload safety_trips / safeLoc / args του ▶ ίδια με το main', () => {
  const s = SRC('v4/trip.js'), h = x => crypto.createHash('sha256').update(x || '').digest('hex').slice(0, 16);
  const fn = name => { const i = s.indexOf('\nfunction ' + name + '('); const j = s.indexOf('\nfunction ', i + 5); return s.slice(i, j); };
  assert.equal(h(fn('pushTrip')), '7abc71b196f4f6ce' /* δηλωμένη αλλαγή DOT-398-FINAL-1: μία γραμμή, έλεγχος πριν από την πρώτη «ενεργή» (gate)· πριν: δηλωμένη αλλαγή m14 (Μ1.57, DOT-M14-REVIEW-01): μόνο ο έλεγχος της απάντησης· το payload φυλάγεται στο m14-trip-ack */); assert.equal(h(fn('safeLoc')), '81f02266162b91c1');
  assert.equal(h(s.match(/var args=\{prof:tProf[^\n]*?\};/)[0]), 'c26fbc46e9465769');
});

test('Έναρξη με το ★: στιγμιότυπο = όρια του ★, τα παλιά κλειδιά ίδια· έναρξη με άλλο σκάφος: το alkyon-limits παίρνει τα όρια ΤΗΣ ΕΞΟΔΟΥ, το ★ δεν αλλάζει', () => {
  const srv = new FakeServer(), d = mk(srv, { seed: true }); d.V.migrate(); const kay = d.V.add('kayak', 'Καγιάκ');
  let sn = d.start(null); assert.equal(sn.vesselId, 'v_legacy'); assert.deepEqual(J(sn.vesselSnap.limits), { wind: 25, gust: 32, wave: 2.2 }); assert.deepEqual(d.lim(), LIM); d.end(); assert.deepEqual(d.lim(), LIM);
  sn = d.start(kay); assert.equal(sn.vesselSnap.kind, 'kayak'); assert.deepEqual(d.lim(), KAY); assert.equal(d.V.main().id, 'v_legacy'); assert.equal(d.V.main().limits.wind, 25);
  assert.equal(d.V.forTime(Date.now()).id, kay); assert.equal(d.ls.get('alkyon-boat').boat.name, 'CAPTAIN SOU', 'το όνομα στα παλιά κλειδιά μένει του ★');
  d.V.fromLocal(); d.V.fromLocal(); assert.equal(d.V.main().limits.wind, 25, 'τα όρια της εξόδου ΔΕΝ περνούν στο ★'); assert.deepEqual(d.lim(), KAY);
  d.end(); assert.deepEqual(d.lim(), LIM, 'μετά την έξοδο ισχύει ξανά το ★'); assert.equal(d.V.get(kay).limits.wind, 10); assert.equal(d.V.main().limits.wind, 25);
  /* ό,τι ανεβαίνει είναι πάντα τα όρια του ★ */
  d.start(kay); assert.deepEqual(J(d.V.blobLimits(d.ls.get('alkyon-limits'))), LIM); assert.deepEqual(J(d.ctx.AK.store.setBlob ? d.ctx.AK.store.setBlob()['alkyon-limits'] : LIM), LIM); d.end();
  assert.deepEqual(J(d.V.blobLimits({ wind: 1, wave: 1, gust: 1 })), { wind: 1, wave: 1, gust: 1 }, 'εκτός εξόδου αυτούσια');
});

test('ChatGPT 1: απομακρυσμένη αλλαγή ★ σε πιο χαλαρό σκάφος ενώ τρέχει έξοδος → τα όρια της εξόδου δεν αλλάζουν· μετά την έξοδο ισχύει το νέο ★', async () => {
  const { a, b, kay } = await pair(); a.V.setMain(kay); await a.sync(); await b.sync(); assert.equal(b.V.main().id, kay);
  a.start(null); assert.deepEqual(a.lim(), KAY);                      // έξοδος με καγιάκ (★)
  assert.equal(b.V.setMain('v_legacy'), 'now'); await b.sync();       // η άλλη συσκευή βάζει ★ το Captain Sou (25 kn)
  await a.sync(); await a.sync(); assert.equal(a.V.main().id, 'v_legacy', 'το ★ ήρθε'); assert.deepEqual(a.lim(), KAY, 'η έξοδος κρατά 10/15/0,5'); assert.deepEqual(a.snap(), { wind: 10, gust: 15, wave: 0.5 });
  a.end(); assert.deepEqual(a.lim(), LIM);
});

test('ChatGPT 2: απομακρυσμένη αλλαγή ορίων του σκάφους της εξόδου: πιο χαλαρά → αγνοούνται στην έξοδο· αυστηρότερα → ισχύουν αμέσως', async () => {
  const { a, b } = await pair(); a.start(null); assert.deepEqual(a.lim(), LIM);
  b.V.setLimits('v_legacy', { wind: 30, gust: 40, wave: 2.5 }); await b.sync(); await a.sync(); await a.sync();
  assert.equal(a.V.main().limits.wind, 30, 'η εγγραφή ήρθε'); assert.deepEqual(a.lim(), LIM, 'η έξοδος δεν χαλάρωσε');
  b.V.setLimits('v_legacy', { wind: 18, gust: 40, wave: 2.5 }); await b.sync(); await a.sync(); await a.sync();
  assert.deepEqual(a.lim(), { wind: 18, wave: 2.2, gust: 32 }, 'το αυστηρότερο πέρασε, τα άλλα έμειναν του στιγμιότυπου');
  a.end(); assert.deepEqual(a.lim(), { wind: 18, wave: 2.5, gust: 40 }, 'μετά την έξοδο: ό,τι έχει το σκάφος');
});

test('ChatGPT 3: επανασύνδεση μετά από offline: ό,τι άλλαξε αλλού στο μεταξύ δεν χαλαρώνει την έξοδο· οι άλλες συσκευές δεν παίρνουν τα όρια της εξόδου στο ★ τους', async () => {
  const { srv, a, b, kay } = await pair();
  a.start(kay); a.ctx.navigator.onLine = false;                        // έξοδος με καγιάκ, χωρίς σήμα· ★ = Captain Sou
  b.V.setLimits(kay, { wind: 14, gust: 20, wave: 0.8 }); b.V.setLimits('v_legacy', { wind: 28 }); await b.sync();
  a.ctx.navigator.onLine = true; await a.sync(); await a.sync();
  assert.deepEqual(a.lim(), KAY); assert.deepEqual(a.snap(), { wind: 10, gust: 15, wave: 0.5 });
  await b.sync(); await b.sync();
  assert.equal(b.V.main().id, 'v_legacy'); assert.equal(b.V.main().limits.wind, 28, 'το ★ της άλλης συσκευής ΔΕΝ έγινε 10 kn'); assert.equal(b.lim().wind, 28);
  const blob = srv.get('u1', 'settings', 'main'); if (blob && blob.data && blob.data['alkyon-limits']) assert.ok(blob.data['alkyon-limits'].wind >= 25, 'στον server ποτέ τα όρια της εξόδου: ' + JSON.stringify(blob.data['alkyon-limits']));
  a.end(); assert.equal(a.lim().wind, 28); await a.sync(); await b.sync(); assert.equal(b.V.main().limits.wind, 28); assert.equal(b.V.get(kay).limits.wind, 14);
});

test('ChatGPT 4: καμία χαλάρωση σε σχέση με τα όρια που ίσχυαν αμέσως πριν, ακόμα και μετά από τοπική αυστηροποίηση (τοπικά + απομακρυσμένα, με τη σειρά)', async () => {
  const { a, b, kay } = await pair(); a.start(kay); let prev = a.lim();
  const never = () => { const L = a.lim(); for (const k of ['wind', 'gust', 'wave']) assert.ok(L[k] <= prev[k], k + ': ' + L[k] + ' > ' + prev[k]); prev = L; };
  assert.equal(a.V.setLimits(kay, { wind: 8 }), 'now'); never(); assert.equal(a.lim().wind, 8);
  assert.equal(a.V.setLimits(kay, { wind: 12 }), 'later'); never(); assert.equal(a.lim().wind, 8);
  a.ls.set('alkyon-limits', { wind: 20, wave: 0.4, gust: 30 }); a.V.fromLocal(); never(); assert.deepEqual(a.lim(), { wind: 8, wave: 0.4, gust: 15 });   // παλιά κάρτα: κύμα αυστηρότερο, τα άλλα κρατιούνται
  b.V.setMain(kay); b.V.setLimits(kay, { wind: 30, gust: 40, wave: 2.5 }); await b.sync(); await a.sync(); await a.sync(); never();
  assert.equal(a.V.setMain('v_legacy'), 'now'); never(); assert.equal(a.lim().wind, 8, 'με στιγμιότυπο η αλλαγή ★ δεν αγγίζει τα όρια της εξόδου');
  a.load('v4/vessels.js'); a.V = a.ctx.AK.vessels; never();           // επανεκκίνηση εφαρμογής μέσα στην έξοδο
  assert.equal(a.V.canDel(kay), 'trip');
  a.end(); assert.equal(a.V.main().id, 'v_legacy');
});

test('ChatGPT P1: απομακρυσμένη διαγραφή του σκάφους της εξόδου → μένουν τα τελευταία (αυστηρότερα) όρια της εξόδου, και μετά από συγχρονισμό και επανεκκίνηση', async () => {
  const { a, b, kay } = await pair(); a.start(kay); a.V.setLimits(kay, { wind: 8 }); assert.deepEqual(a.lim(), { wind: 8, wave: 0.5, gust: 15 }); await a.sync();
  await b.sync(); assert.equal(b.V.del(kay), true); await b.sync(); await a.sync(); await a.sync();
  assert.equal(a.V.get(kay), null, 'η διαγραφή ήρθε'); assert.deepEqual(a.lim(), { wind: 8, wave: 0.5, gust: 15 }); assert.deepEqual(a.snap(), { wind: 8, gust: 15, wave: 0.5 });
  a.load('v4/vessels.js'); a.V = a.ctx.AK.vessels; a.V.fromLocal(); assert.deepEqual(a.lim(), { wind: 8, wave: 0.5, gust: 15 }); assert.equal(a.V.main().limits.wind, 25, 'το ★ ανέγγιχτο');
  a.ls.set('alkyon-limits', { wind: 20, wave: 0.5, gust: 15 }); a.V.fromLocal(); assert.equal(a.lim().wind, 8, 'ούτε η παλιά κάρτα τη χαλαρώνει');
  a.end(); assert.deepEqual(a.lim(), LIM);
});

test('ChatGPT P1: Στεριά / Λίμνη — το στιγμιότυπο είναι τα όρια που ίσχυαν ήδη (του ★)· η Έναρξη δεν αλλάζει κανένα όριο, ούτε με float tube στη λίστα', () => {
  const d = mk(new FakeServer(), { seed: true }); d.V.migrate(); const ft = d.V.add('float', 'Float tube'); d.V.add('shore', '');
  for (const prof of ['shore', 'lake', 'spear']) { const before = d.lim(); const sn = d.V.startSnap(null); d.ls.set('alkyon-safe', Object.assign({ active: true, id: 's-' + prof, start: Date.now() - 6e5, prof }, sn)); d.V.mirrorMain();
    assert.equal(sn.vesselId, 'v_legacy'); assert.deepEqual(d.lim(), before, prof); assert.deepEqual(d.lim(), LIM); d.end(); assert.deepEqual(d.lim(), LIM); }
  assert.equal(d.V.get(ft).limits.wind, 8); assert.equal(d.V.main().id, 'v_legacy');
  /* β1 (δηλωμένη αλλαγή, ChatGPT P1 21/12): σκάφος επιλογής παίρνει η Βάρκα, και το Ψαροντούφεκο ΜΟΝΟ όταν το διάλεξες στη ζώνη· Στεριά/Λίμνη/ρολόι ποτέ */
  /* m-start-c (δηλωμένη αλλαγή 21/12): η Στεριά ΑΠΟ ΤΗ ΖΩΝΗ παίρνει την κάρτα «Ακτή» αν υπάρχει (startVsl = id της κάρτας, ποτέ σκάφος)· Λίμνη / ρολόι / χωρίς ζώνη ποτέ */
  assert.match(SRC('v4/trip.js'), /var zv=!o\.fromWatch&&\(s\.prof==='boat'\|\|\(\(s\.prof==='spear'\|\|s\.prof==='shore'\)&&!!startCtx\)\);[^\n]*\n\s*var sn0=B\.vessels\.startSnap\(zv\?startVsl:null\)/, 'Βάρκα, και Ψαροντούφεκο / Στεριά μόνο από τη ζώνη');
  assert.ok(!/s\.prof==='lake'[^\n]{0,40}startCtx/.test(SRC('v4/trip.js')), 'η Λίμνη μένει στο ★');
});

test('ChatGPT P1: νυχτερινά όρια και σημείωση server/ρολογιού στον κώδικα της Έναρξης', () => {
  const t = SRC('v4/trip.js');
  assert.match(t, /NSon&&Lx&&nite\(hs\[i\]\)&&vOv0\(hs\[i\],B\.nightLims\(Lx\)\)/); assert.match(t, /Οι ειδοποιήσεις καιρού και το ρολόι χρησιμοποιούν τα όρια του ★ /);
  assert.ok(!/Έναρξη εξόδου, η Πρόγνωση και το ρολόι χρησιμοποιούν το κύριο σκάφος/.test(SRC('v4/vessels-view.js')), 'το παλιό (ανακριβές) κείμενο έφυγε');
});

test('Έξοδος χωρίς στιγμιότυπο (παλιά έκδοση / ρολόι): όπως το m-fishctx-boats (όρια του ★, «μόνο αυστηρότερα»)', () => {
  const d = mk(new FakeServer(), { seed: true }); d.V.migrate(); const kay = d.V.add('kayak', 'K'); d.V.setMain(kay);
  d.ls.set('alkyon-safe', { active: true, id: 'w1', start: Date.now() - 6e5, prof: 'boat' }); assert.equal(d.V.tripSnap(), null); assert.equal(d.V.tripLimits(), null);
  assert.equal(d.V.setMain('v_legacy'), 'later'); assert.deepEqual(d.lim(), KAY);
});

test('Κώδικας: η Έναρξη γράφει vesselId + vesselSnap, η σειρά σκαφών μόνο με 2+ σκάφη και διακόπτη fishstart· ρυθμίσεις και ειδοποιήσεις ανεβάζουν τα όρια του ★', () => {
  const t = SRC('v4/trip.js');
  assert.match(t, /B\.vessels\.startSnap\(/); assert.match(t, /flag\('fishstart'\)|flags\.on\('fishstart'\)|B\.flag\('fishstart'/);
  assert.match(SRC('v4/store.js'), /k==='alkyon-limits'&&v&&B\.vessels&&B\.vessels\.blobLimits/); assert.match(SRC('v4/alerts-view.js'), /B\.vessels\.blobLimits\(L0\)/);
  assert.ok(!/alkyon-vessels-pend/.test(SRC('v4/store.js').match(/var SETS=\[[^\]]*\]/)[0]) /* δηλωμένη αλλαγή m14 (Μ13.43): το store.js το φυλάει τοπικά στην αλλαγή λογαριασμού· στο SETS δεν μπαίνει */);
});
