// m-start-noboat (28/12/2026): Έναρξη χωρίς κανένα σκάφος. Τα όρια της εξόδου γράφονται προσωρινά στο alkyon-limits· τα κανονικά (ή «δεν υπήρχαν»)
// κρατιούνται στο alkyon-limits-hold και επιστρέφουν στο τέλος. Ποτέ σκάφος από προσωρινά όρια, ποτέ ανέβασμά τους. Πραγματικό store.js + vessels.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { FakeServer, device, ROOT } from './harness.mjs';

const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), J = x => x == null ? x : JSON.parse(JSON.stringify(x));
const OLD = { wind: 18, gust: 28, wave: 1.4 }, OTHER = { wind: 10, gust: 15, wave: 0.5 }, HOLD = 'alkyon-limits-hold';
/* had: υπήρχε προηγούμενο alkyon-limits. Για «με προηγούμενο και 0 σκάφη» το v_legacy είναι σβησμένο (αλλιώς η μετάβαση θα το είχε φτιάξει). */
function mk(srv, { had = false, load = true } = {}) {
  const d = device(srv); if (had) { d.ls.set('alkyon-limits', OLD); d.ls.set('alkyon-tomb', [{ k: 'vessels', id: 'v_legacy', t: 1 }]); }
  d.load('v4/fishctx.js'); d.boot = () => { d.load('v4/vessels.js'); d.V = d.ctx.AK.vessels; }; if (load) d.boot();
  const set0 = d.ctx.localStorage.setItem; d.ctx.localStorage.setItem = (k, v) => { if (d.block === k) throw new Error('QuotaExceededError'); return set0(k, v); }; const ls0 = d.ls.set; d.ls.set = (k, v) => { if (d.block === k) return false; return ls0(k, v); };
  d.lim = () => J(d.ls.get('alkyon-limits', null)); d.hold = () => J(d.ls.get(HOLD, null)); d.blob = () => J(d.V.blobLimits(d.ls.get('alkyon-limits', null)));
  d.start = (L, id = 's1') => { const sn = d.V.startSnapOther(L); d.ls.set('alkyon-safe', { active: true, id, start: Date.now() - 6e5, prof: 'boat', vesselId: null, vesselSnap: sn.vesselSnap }); d.V.mirrorMain(); };
  d.kill = () => d.ls.set('alkyon-safe', Object.assign({}, d.ls.get('alkyon-safe', {}), { active: false }));
  d.end = () => { d.kill(); d.V.applyPending(); };
  return d;
}
const row = (srv, uid) => { const r = srv.get(uid, 'settings', 'main'); return r ? r.data['alkyon-limits'] : undefined; };

for (const had of [false, true]) {
  test('χωρίς σκάφος (προηγούμενα όρια: ' + had + '): στην έξοδο τα όρια της εξόδου, στο τέλος ό,τι υπήρχε, κανένα σκάφος, τίποτα δεν ανεβαίνει', async () => {
    const srv = new FakeServer(), d = mk(srv, { had }); assert.equal(d.V.list().length, 0);
    d.start(); assert.deepEqual(d.lim(), OTHER); assert.deepEqual(d.blob(), had ? OLD : undefined); assert.equal(d.V.list().length, 0);
    d.V.migrate(); d.V.fromLocal(); d.V.afterSync(); assert.equal(d.V.list().length, 0, 'κανένα σκάφος με τα προσωρινά όρια');
    await d.sync(); await d.sync(); assert.deepEqual(J(row(srv, 'u1')), had ? OLD : undefined, 'ο λογαριασμός δεν είδε τα όρια της εξόδου'); assert.deepEqual(d.lim(), OTHER);
    d.end(); assert.deepEqual(d.lim(), had ? OLD : null); assert.equal(d.hold(), null); assert.equal(d.V.list().length, 0);
  });
  test('άνοιγμα της εφαρμογής (προηγούμενα όρια: ' + had + '): έξοδος ενεργή → ίδια όρια, κανένα σκάφος· έξοδος τελειωμένη → επιστροφή πριν από τη μετάβαση', () => {
    const d = mk(new FakeServer(), { had }); d.start(); d.boot(); assert.deepEqual(d.lim(), OTHER); assert.equal(d.V.list().length, 0); assert.deepEqual(d.hold().old, had ? OLD : null);
    d.ls.set('alkyon-limits', null); d.boot(); assert.deepEqual(d.lim(), OTHER, 'χάθηκαν → ξαναγράφονται'); assert.deepEqual(d.hold().old, had ? OLD : null, 'τα κανονικά δεν πειράζονται');
    d.kill(); d.boot(); assert.deepEqual(d.lim(), had ? OLD : null); assert.equal(d.hold(), null); assert.equal(d.V.list().length, 0);
  });
}
test('τελειωμένη έξοδος με προηγούμενα όρια και χωρίς σβησμένο v_legacy: η μετάβαση κάνει ό,τι σήμερα, με τα ΚΑΝΟΝΙΚΑ όρια', () => {
  const d = mk(new FakeServer(), { load: false }); d.ls.set('alkyon-limits', OTHER); d.ls.set(HOLD, { id: 's1', had: 1, old: OLD, tmp: [10, 15, 0.5] }); d.ls.set('alkyon-safe', { active: false, id: 's1' });
  d.boot(); assert.equal(d.V.list().length, 1); assert.deepEqual(J(d.V.main().limits), OLD);
});
test('συγχρονισμός μέσα στην έξοδο: τα νέα όρια του λογαριασμού πάνε στα κανονικά, η έξοδος δεν χαλαρώνει, δεν ανεβαίνει τίποτα δικό της', async () => {
  const srv = new FakeServer(), a = mk(srv, { had: true }), N = { wind: 25, gust: 35, wave: 2 }; await a.sync(); a.start(); await a.sync();
  const r = srv.get('u1', 'settings', 'main'); srv.upsert('u1', { kind: 'settings', id: 'main', data: Object.assign({}, r.data, { 'alkyon-limits': N, _u: Date.now() + 5e3 }) });
  await a.sync(); await a.sync(); assert.deepEqual(a.lim(), OTHER); assert.deepEqual(a.hold().old, N); assert.deepEqual(J(row(srv, 'u1')), N); assert.equal(a.V.list().length, 0);
  const p = srv.posts; await a.sync(); assert.equal(srv.posts, p, 'κανένα άσκοπο ανέβασμα'); a.end(); assert.deepEqual(a.lim(), N);
});
test('αντίγραφο μέσα στην έξοδο (γράφει απευθείας το κλειδί): γίνεται κανονικό όριο, η έξοδος μένει', () => {
  const d = mk(new FakeServer()); d.start(); d.ls.set('alkyon-limits', { wind: 30, gust: 40, wave: 2.5 }); d.V.restore([]); assert.deepEqual(d.lim(), OTHER); d.end(); assert.deepEqual(d.lim() && d.lim().wind, 30);
});
test('ο χρήστης αλλάζει όρια μέσα στην έξοδο: αυστηρότερο αμέσως, χαλαρότερο μετά· τα κανονικά ποτέ δεν χαλαρώνουν από αυστηρότερη αλλαγή', () => {
  const d = mk(new FakeServer(), { had: true }); d.start();
  d.ls.set('alkyon-limits', { wind: 8, gust: 15, wave: 0.5 }); d.V.fromLocal(); assert.deepEqual(d.lim(), { wind: 8, gust: 15, wave: 0.5 }); assert.equal(J(d.V.tripLimits()).wind, 8); assert.deepEqual(d.hold().old, { wind: 8, gust: 28, wave: 1.4 });
  d.ls.set('alkyon-limits', { wind: 8, gust: 22, wave: 0.5 }); d.V.fromLocal(); assert.deepEqual(d.lim(), { wind: 8, gust: 15, wave: 0.5 }, 'χαλαρότερο δεν ισχύει τώρα'); assert.equal(d.V.list().length, 0);
  d.end(); assert.deepEqual(d.lim(), { wind: 8, gust: 22, wave: 1.4 });
});
test('σκάφος που προστέθηκε μέσα στην έξοδο: η έξοδος κρατά τα δικά της, στο τέλος ισχύουν του νέου ★', () => {
  const d = mk(new FakeServer(), { had: true }); d.start({ wind: 9, gust: 14, wave: 0.4 }); const id = d.V.add('boat', 'Νέο'); assert.equal(d.V.main().id, id); assert.deepEqual(d.lim(), { wind: 9, gust: 14, wave: 0.4 });
  assert.deepEqual(d.blob(), { wind: 14, gust: 24, wave: 0.9 }); d.boot(); assert.deepEqual(d.lim(), { wind: 9, gust: 14, wave: 0.4 }); assert.equal(d.V.main().limits.wind, 14, 'το σκάφος δεν πήρε τα όρια της εξόδου');
  d.end(); assert.deepEqual(d.lim(), { wind: 14, gust: 24, wave: 0.9 }); assert.equal(d.hold(), null);
});
test('γεμάτη μνήμη στην έναρξη: τα κανονικά μένουν ακέραια, κανένα σκάφος, και μόλις ελευθερωθεί χώρος μπαίνουν τα όρια της εξόδου', () => {
  for (const block of [HOLD, 'alkyon-limits']) { const d = mk(new FakeServer(), { had: true }); d.block = block; d.start(); assert.deepEqual(d.lim(), OLD, block); assert.equal(d.hold(), null, block); assert.equal(d.V.list().length, 0); d.V.fromLocal(); assert.deepEqual(d.lim(), OLD);
    assert.deepEqual(J(d.V.tripLimits()), { wind: 10, gust: 15, wave: 0.5 }, 'το στιγμιότυπο που διαβάζουν οι συναγερμοί μένει'); d.block = null; d.V.mirrorMain(); assert.deepEqual(d.lim(), OTHER); d.end(); assert.deepEqual(d.lim(), OLD); }
});
test('γεμάτη μνήμη στο τέλος: το HOLD δεν σβήνεται, κανένα σκάφος, τίποτα προσωρινό δεν ανεβαίνει· μετά επιστρέφουν', () => {
  const d = mk(new FakeServer(), { had: true }); d.start(); d.block = 'alkyon-limits'; d.end(); assert.ok(d.hold()); assert.deepEqual(d.blob(), OLD); d.V.migrate(); assert.equal(d.V.list().length, 0); d.block = null; d.boot(); assert.deepEqual(d.lim(), OLD); assert.equal(d.hold(), null);
});
test('γεμάτη μνήμη στον συγχρονισμό: η έξοδος δεν χαλαρώνει και οι ρυθμίσεις ξαναέρχονται στον επόμενο', async () => {
  const srv = new FakeServer(), a = mk(srv, { had: true }), N = { wind: 25, gust: 35, wave: 2 }; await a.sync(); a.start(); await a.sync(); const r = srv.get('u1', 'settings', 'main');
  srv.upsert('u1', { kind: 'settings', id: 'main', data: Object.assign({}, r.data, { 'alkyon-limits': N, _u: Date.now() + 5e3 }) }); a.block = HOLD; await a.sync(); assert.deepEqual(a.lim(), OTHER);
  a.block = null; await a.sync(); await a.sync(); assert.deepEqual(a.lim(), OTHER); a.end(); assert.deepEqual(J(row(srv, 'u1')), N); assert.deepEqual(a.lim(), N);
});
test('σκάφος μέσα στην έξοδο, η έξοδος έκλεισε αλλά η επιστροφή δεν έτρεξε ακόμη: ανεβαίνουν μόνο τα όρια του σκάφους', () => {
  const d = mk(new FakeServer()); d.start(); d.V.add('boat', 'Νέο'); d.kill(); assert.deepEqual(d.blob(), { wind: 14, gust: 24, wave: 0.9 }); d.V.applyPending(); assert.deepEqual(d.lim(), { wind: 14, gust: 24, wave: 0.9 }); assert.equal(d.hold(), null);
});
test('διακοπή πριν ολοκληρωθεί αυστηρότερη αλλαγή του χρήστη: το άνοιγμα την ολοκληρώνει, και μένει μετά την έξοδο', () => {
  const d = mk(new FakeServer(), { had: true }); d.start(); d.ls.set('alkyon-limits', { wind: 8, gust: 15, wave: 0.5 }); d.boot(); assert.equal(d.lim().wind, 8); assert.equal(J(d.V.tripLimits()).wind, 8); d.end(); assert.equal(d.lim().wind, 8);
  const e = mk(new FakeServer(), { had: true }); e.start(); e.ls.set('alkyon-limits', { wind: 8, gust: 15, wave: 0.5 }); e.block = 'alkyon-safe'; e.V.fromLocal(); assert.equal(e.hold().old.wind, 8, 'η πρόθεση γράφτηκε πρώτη'); assert.equal(e.lim().wind, 8, 'ισχύει το αυστηρότερο'); e.V.mirrorMain(); assert.equal(e.lim().wind, 8); e.V.afterSync(); assert.equal(e.lim().wind, 8, 'ούτε ο συγχρονισμός την ακυρώνει'); e.boot(); assert.equal(e.lim().wind, 8); e.block = null; e.boot(); assert.equal(J(e.V.tripLimits()).wind, 8); assert.equal(e.lim().wind, 8);
});
test('γεμάτη μνήμη μόνο για το HOLD και ο χρήστης σφίγγει: 8 στο στιγμιότυπο και στα όρια, και μετά το άνοιγμα', () => {
  const d = mk(new FakeServer()); d.start(); d.block = HOLD; d.ls.set('alkyon-limits', { wind: 8, gust: 15, wave: 0.5 }); d.V.fromLocal(); assert.equal(J(d.V.tripLimits()).wind, 8); assert.equal(d.lim().wind, 8); d.boot(); assert.equal(d.lim().wind, 8); assert.equal(J(d.V.tripLimits()).wind, 8); assert.equal(d.V.list().length, 0); d.block = null; d.boot(); assert.equal(d.lim().wind, 8); d.end(); assert.equal(d.hold(), null);
});
test('διακοπή ανάμεσα στο HOLD και στα όρια της δεύτερης εξόδου: τα προσωρινά της πρώτης δεν γίνονται κανονικά ούτε σκάφος', () => {
  const d = mk(new FakeServer()), T2 = { wind: 12, gust: 18, wave: 0.6 }; d.start(); d.ls.set(HOLD, { id: 's2', had: 0, old: null, tmp: [12, 18, 0.6], from: [10, 15, 0.5] }); d.ls.set('alkyon-safe', { active: true, id: 's2', start: Date.now(), vesselId: null, vesselSnap: J(d.V.startSnapOther(T2)).vesselSnap });
  d.block = 'alkyon-limits'; d.boot(); d.V.fromLocal(); d.V.afterSync(); assert.equal(d.blob(), undefined, 'μπλοκαρισμένο: τίποτα προσωρινό δεν ανεβαίνει'); assert.deepEqual(J(d.V.tripLimits()), T2); d.block = null;
  d.boot(); assert.deepEqual(d.lim(), T2); assert.deepEqual(J(d.V.tripLimits()), T2);
  assert.equal(d.hold().from, undefined); d.ls.set('alkyon-limits', { wind: 10, gust: 15, wave: 0.5 }); d.V.fromLocal(); assert.deepEqual(J(d.V.tripLimits()), OTHER, 'ίδια τιμή με την πρώτη έξοδο, αλλά τώρα την έβαλε ο χρήστης'); d.ls.set('alkyon-safe', Object.assign({}, d.ls.get('alkyon-safe'), { id: 's3', vesselSnap: J(d.V.startSnapOther(T2)).vesselSnap })); d.ls.set(HOLD, { id: 's3', had: 0, old: null, tmp: [12, 18, 0.6] }); d.ls.set('alkyon-limits', T2); assert.equal(d.blob(), undefined); d.end(); assert.equal(d.lim(), null); assert.equal(d.V.list().length, 0);
});
test('κλειστή ρύθμιση, χωρίς σκάφος (έξοδος χωρίς στιγμιότυπο, όπως σήμερα): κανένα HOLD, τα όρια δεν αλλάζουν', () => {
  const d = mk(new FakeServer(), { had: true }); assert.equal(d.V.startSnap(null), null); d.ls.set('alkyon-safe', { active: true, id: 'o1', start: Date.now(), prof: 'boat' }); d.V.mirrorMain(); d.boot(); assert.equal(d.hold(), null); assert.deepEqual(d.lim(), OLD); d.end(); assert.deepEqual(d.lim(), OLD); assert.equal(d.hold(), null);
});
test('διακοπή αφού γράφτηκαν τα όρια, πριν σβήσει το σημάδι εκκρεμότητας: το άνοιγμα το σβήνει και μετράει η επόμενη αλλαγή του χρήστη', () => {
  const d = mk(new FakeServer()); d.start({ wind: 12, gust: 18, wave: 0.6 }); d.ls.set(HOLD, Object.assign({}, d.hold(), { from: [10, 15, 0.5] })); d.boot(); assert.equal(d.hold().from, undefined); d.ls.set('alkyon-limits', OTHER); d.boot(); assert.deepEqual(J(d.V.tripLimits()), OTHER); assert.deepEqual(d.lim(), OTHER);
});
test('μόνο οι ριπές πιο αυστηρές από τον κανονικό άνεμο: μετά την έξοδο ποτέ πιο χαλαρές', () => {
  const d = mk(new FakeServer(), { had: true }); d.start(); d.ls.set('alkyon-limits', { wind: 10, gust: 12, wave: 0.5 }); d.V.fromLocal(); assert.equal(d.lim().gust, 12); d.end(); assert.deepEqual(d.lim(), { wind: 12, gust: 12, wave: 1.4 });
});
test('αντίγραφο με όρια ίδια με της εξόδου: γίνονται τα κανονικά', () => { const d = mk(new FakeServer(), { had: true }); d.start(); assert.equal(d.V.heldLimits(OTHER), true); d.V.restore([]); d.end(); assert.deepEqual(d.lim(), OTHER); });
test('Ακτή χωρίς κάρτα: τα γενικά όρια παγώνουν, ο συγχρονισμός δεν τα χαλαρώνει στην έξοδο', async () => {
  const srv = new FakeServer(), a = mk(srv, { had: true }); await a.sync(); const sn = a.V.startSnapBase(); assert.deepEqual(J(sn.vesselSnap.limits), OLD); a.ls.set('alkyon-safe', { active: true, id: 'b1', start: Date.now(), prof: 'shore', vesselId: null, vesselSnap: sn.vesselSnap }); a.V.mirrorMain();
  const r = srv.get('u1', 'settings', 'main'); srv.upsert('u1', { kind: 'settings', id: 'main', data: Object.assign({}, r.data, { 'alkyon-limits': { wind: 25, gust: 35, wave: 2 }, _u: Date.now() + 5e3 }) }); await a.sync(); await a.sync(); assert.deepEqual(a.lim(), OLD); a.end(); assert.equal(a.lim().wind, 25);
});
test('με σκάφος ή χωρίς έξοδο: το HOLD δεν γράφεται ποτέ (σημερινή συμπεριφορά)', () => {
  const d = mk(new FakeServer(), { load: false }); d.ls.set('alkyon-limits', OLD); d.boot(); assert.equal(d.V.list().length, 1); d.start(); assert.equal(d.hold(), null); d.end(); assert.equal(d.hold(), null); assert.deepEqual(d.lim(), OLD);
});
test('δεύτερη έξοδος πριν επιστρέψουν τα όρια της πρώτης: τα κανονικά δεν χάνονται· έξοδος χωρίς δικά της όρια (ρολόι) → επιστρέφουν αμέσως', () => {
  const d = mk(new FakeServer(), { had: true }); d.start(); d.start({ wind: 12, gust: 18, wave: 0.6 }, 's2'); assert.deepEqual(d.lim(), { wind: 12, gust: 18, wave: 0.6 }); assert.deepEqual(d.hold().old, OLD);
  d.ls.set('alkyon-safe', { active: true, id: 's3', start: Date.now(), fromWatch: 1 }); d.V.mirrorMain(); assert.deepEqual(d.lim(), OLD); assert.equal(d.hold(), null);
});
test('γενικά όρια για τα κείμενα της Έναρξης: του ★, αλλιώς του χρήστη, αλλιώς 14/24/0,9 — και μέσα στην έξοδο ποτέ τα προσωρινά', () => {
  let d = mk(new FakeServer()); assert.deepEqual(J(d.V.baseLimits()), { wind: 14, gust: 24, wave: 0.9 }); d.start(); assert.deepEqual(J(d.V.baseLimits()), { wind: 14, gust: 24, wave: 0.9 });
  d = mk(new FakeServer(), { had: true }); d.start(); assert.deepEqual(J(d.V.baseLimits()), OLD);
});
test('φρουρός: το κλειδί μένει μόνο σε αυτό το κινητό· αντίγραφο, ειδοποιήσεις και ρυθμίσεις περνούν από το blobLimits', () => {
  assert.ok(!SRC('v4/store.js').match(/var SETS=[^\n]*/)[0].includes(HOLD)); assert.ok(!SRC('v4/tackle-core.js').match(/var SETK=[^\n]*/)[0].includes(HOLD));
  assert.match(SRC('v4/tackle-core.js'), /blobLimits\(o\['alkyon-limits'\]\)/); assert.match(SRC('v4/tackle-core.js'), /heldLimits\(d\.settings\[k\]\)/); assert.match(SRC('v4/trip.js'), /startCtx\.nw&&startCtx\.p==='shore'&&B\.vessels\.startSnapBase/); assert.equal(SRC('v4/alerts-view.js').split('B.vessels.blobLimits(L0)').length - 1, 2);
});
