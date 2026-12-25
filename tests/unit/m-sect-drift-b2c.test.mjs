/* m-sect-drift-b2c · ζώνη στόχου βάθους και πότε να ρίξεις (sectzone v2): καθαρή λογική, χωρίς οθόνη. Οι αριθμοί είναι υποθέσεις, όχι μετρήσεις θάλασσας. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url), ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const Z = require(path.join(ROOT, 'v4', 'sectzone.js'));
const prof = f => { const P = []; for (let d = -100; d <= 200; d += 5) P.push({ d, z: f(d) }); return P; };
const KN1 = 1 / 0.514444;                   /* 1 m/s, για καθαρούς χρόνους */
const zone = { lo: 55, hi: 65 };
const slope = k => d => 40 + d * k;         /* 40 m κάτω σου */
const near = (a, b, e = 0.01) => assert.ok(Math.abs(a - b) < e, a + ' ≠ ' + b);

test('sectzone: χωρίς ζώνη ή με άκυρη ζώνη δεν βγαίνει τίποτα', () => {
  for (const z of [null, undefined, {}, { lo: 'a', hi: 5 }, { lo: NaN, hi: 60 }]) assert.equal(Z.plan({ zone: z, under: 60, P: prof(slope(0.2)), kn: 1 }).cue, '');
});
test('sectzone: η ζώνη καθαρίζεται (ανάποδα όρια, ελάχιστο άνοιγμα, όρια 1–1500)', () => {
  assert.deepEqual(Z.clean({ lo: 65, hi: 55 }), { lo: 55, hi: 65 });
  assert.deepEqual(Z.clean({ lo: 60, hi: 60 }), { lo: 60, hi: 62 });
  assert.deepEqual(Z.clean({ lo: -5, hi: 9999 }), { lo: 1, hi: 1500 });
  assert.deepEqual(Z.clean({ lo: 1500, hi: 1500 }), { lo: 1498, hi: 1500 });
});
test('sectzone: η στιγμή της ρίψης είναι η είσοδος της ΒΑΡΚΑΣ στη ζώνη· η βύθιση δεν τη μετακινεί', () => {
  const a = Z.plan({ zone, under: 40, P: prof(slope(0.1)), kn: KN1, sink: () => 30 }), b = Z.plan({ zone, under: 40, P: prof(slope(0.1)), kn: KN1, sink: () => 120 }), c = Z.plan({ zone, under: 40, P: prof(slope(0.1)), kn: KN1 });
  for (const r of [a, b, c]) { assert.equal(r.cue, 'drop'); near(r.inM, 150); near(r.tIn, 150); }
});
test('sectzone: «ζώνη σε» πάνω από 90 s, «μάζεψε» ως 90 s, «ετοιμάσου» ως 30 s', () => {
  const at = k => Z.plan({ zone, under: 40, P: prof(slope(k)), kn: KN1 });
  assert.equal(at(0.1).cue, 'drop');      /* 150 s */
  assert.equal(at(0.2).cue, 'reel');      /* 75 s */
  assert.equal(at(0.6).cue, 'ready');     /* 25 s */
});
test('sectzone: το σημείο εισόδου βγαίνει με παρεμβολή ανάμεσα στα δείγματα, όχι στο επόμενο δείγμα', () => {
  near(Z.plan({ zone, under: 40, P: prof(slope(0.23)), kn: KN1 }).inM, 15 / 0.23, 0.05);   /* 65,2 m, όχι 70 */
  near(Z.plan({ zone: { lo: 20, hi: 30 }, under: 40, P: prof(d => 40 - d * 0.13), kn: KN1 }).inM, 10 / 0.13, 0.05);   /* ρηχαίνει: μπαίνει από το βαθύ όριο */
});
test('sectzone: υστέρηση: από «ετοιμάσου» δεν γυρίζει σε «μάζεψε» για μικρή αλλαγή, ούτε από «μάζεψε» σε «ζώνη σε»', () => {
  const P = prof(slope(0.4));   /* είσοδος στα 37,5 m */
  assert.equal(Z.plan({ zone, under: 40, P, kn: KN1 }).cue, 'reel');                       /* 37,5 s */
  assert.equal(Z.plan({ zone, under: 40, P, kn: KN1, prev: 'ready' }).cue, 'ready');       /* κάτω από 45 s μένει */
  assert.equal(Z.plan({ zone, under: 40, P, kn: KN1 * 0.7, prev: 'ready' }).cue, 'reel');  /* 53,6 s: γυρίζει */
  const Q = prof(slope(0.15));  /* 100 m */
  assert.equal(Z.plan({ zone, under: 40, P: Q, kn: KN1 }).cue, 'drop');
  assert.equal(Z.plan({ zone, under: 40, P: Q, kn: KN1, prev: 'reel' }).cue, 'reel');
});
test('sectzone: αδρός χάρτης ή ντριφτ κάτω από 0,3 kn → μόνο απόσταση, ποτέ αντίστροφη μέτρηση', () => {
  assert.equal(Z.plan({ zone, under: 40, P: prof(slope(0.6)), kn: 0.29, prev: 'ready' }).cue !== 'dist', true);   /* υστέρηση: από 0,3 → 0,29 δεν γυρίζει σε «απέχει» */
  for (const o of [{ coarse: true, kn: KN1 }, { kn: 0.2 }, { kn: 0.29 }, { kn: 0.25, prev: 'ready' }]) { const r = Z.plan({ zone, under: 40, P: prof(slope(0.6)), ...o }); assert.equal(r.cue, 'dist'); near(r.inM, 25); }
});
test('sectzone: μέσα στη ζώνη → πότε βγαίνεις (με παρεμβολή)· αν συνεχίζει πέρα από την τομή το λέει (more)', () => {
  const a = Z.plan({ zone, under: 60, P: prof(d => 60 + d * 0.1), kn: KN1 }); assert.equal(a.cue, 'in'); near(a.outM, 50); near(a.tOut, 50); assert.equal(a.more, false);
  const b = Z.plan({ zone, under: 60, P: prof(() => 60), kn: KN1 }); assert.equal(b.cue, 'in'); assert.equal(b.more, true); assert.equal(b.outM, 200);
  const c = Z.plan({ zone, under: 60, P: null, kn: 0 }); assert.equal(c.cue, 'in'); assert.equal(c.outM, null);
});
test('sectzone: το «μέσα στη ζώνη» κρίνεται από το βάθος κάτω σου· κρατά ως 2,5 m έξω από το όριο αν ήσουν ήδη μέσα', () => {
  assert.equal(Z.plan({ zone, under: 60, P: prof(slope(0.2)), kn: KN1 }).cue, 'in');
  assert.notEqual(Z.plan({ zone, under: 40, P: prof(() => 60), kn: KN1 }).cue, 'in');
  assert.equal(Z.plan({ zone, under: 65.8, P: null, kn: 0, prev: 'in' }).cue, 'in');
  assert.notEqual(Z.plan({ zone: { lo: 60, hi: 62 }, under: 63, P: null, kn: 0, prev: 'in' }).cue, 'in');   /* στενή ζώνη 2 m: περιθώριο μόνο 0,5 m */
  assert.notEqual(Z.plan({ zone, under: 65.8, P: null, kn: 0 }).cue, 'in');
  assert.notEqual(Z.plan({ zone, under: 68, P: null, kn: 0, prev: 'in' }).cue, 'in');
  assert.equal(Z.plan({ zone, under: 68, P: null, kn: 0, prev: 'in', hold: true }).cue, 'in');   /* αμέσως μετά το «ρίξε»: ως 5 m */
  assert.notEqual(Z.plan({ zone, under: 71, P: null, kn: 0, prev: 'in', hold: true }).cue, 'in');
  assert.notEqual(Z.plan({ zone, under: 68, P: null, kn: 0, hold: true }).cue, 'in');
});
test('sectzone: «μη ρίξεις, βγαίνεις» όταν η έξοδος έρχεται πριν από βύθιση × 1,4· ποτέ όταν η ζώνη συνεχίζει', () => {
  const P = prof(d => 60 + d * 0.1);   /* έξοδος σε 50 s */
  assert.equal(Z.plan({ zone, under: 60, P, kn: KN1, sink: () => 40 }).cue, 'leave');   /* 56 > 50 */
  assert.equal(Z.plan({ zone, under: 60, P, kn: KN1, sink: () => 30 }).cue, 'in');      /* 42 < 50 */
  assert.equal(Z.plan({ zone, under: 60, P, kn: KN1, sink: () => null }).cue, 'in');
  assert.equal(Z.plan({ zone, under: 60, P: prof(() => 60), kn: KN1, sink: () => 500 }).cue, 'in');
  assert.equal(Z.plan({ zone, under: 60, P, kn: KN1, sink: () => 30, prev: 'leave' }).cue, 'leave');   /* υστέρηση ×1,5: 63 > 50 */
  assert.equal(Z.plan({ zone, under: 60, P, kn: KN1, sink: () => 20, prev: 'leave' }).cue, 'in');      /* 42 < 50: το παίρνει πίσω */
  assert.equal(Z.plan({ zone, under: 60, P, kn: KN1, sink: () => 40, coarse: true }).cue, 'in');     /* αδρός χάρτης: ποτέ «βγαίνεις», ούτε χρόνος εξόδου */
  assert.equal(Z.plan({ zone, under: 60, P, kn: KN1, sink: () => 40, coarse: true }).tOut, null);
  assert.equal(Z.plan({ zone, under: 66.5, P, kn: KN1, sink: () => 400, prev: 'in' }).cue, 'in');     /* στο περιθώριο της υστέρησης: ούτε έξοδος ούτε «βγαίνεις» */
  assert.equal(Z.plan({ zone, under: 60, P: prof(() => 60), kn: KN1, sink: () => 30, prev: 'leave' }).cue, 'in');   /* εκτός αν η ζώνη συνεχίζει πέρα από την τομή */
  let asked = null; Z.plan({ zone, under: 61, P, kn: KN1, sink: z => { asked = z; return 10; } }); assert.equal(asked, 61);   /* βύθιση ως το βάθος κάτω σου */
});
test('sectzone: χωρίς σταθερό ντριφτ, με μοτέρ / άγκυρα ή σχεδόν ακίνητη βάρκα → «περιμένω», ποτέ χρόνος', () => {
  for (const o of [{ P: null, kn: 1 }, { P: prof(slope(0.2)), kn: 0 }, { P: prof(slope(0.2)), kn: 0.1 }, { P: prof(slope(0.2)), kn: NaN }, { P: prof(slope(0.2)), kn: 1, blocked: true }]) {
    const r = Z.plan({ zone, under: 40, ...o }); assert.equal(r.cue, 'wait'); assert.equal(r.tIn, null);
  }
});
test('sectzone: «καμία ζώνη» μόνο με έγκυρο βυθό σε όλη την τομή μπροστά· ζώνη μόνο πίσω σου δεν μετρά', () => {
  assert.equal(Z.plan({ zone, under: 40, P: prof(() => 40), kn: KN1 }).cue, 'far');
  assert.equal(Z.plan({ zone, under: 40, P: prof(d => d < 0 ? 60 : 40), kn: KN1 }).cue, 'far');
});
test('sectzone: κενό του χάρτη μπροστά → «άγνωστος βυθός», ούτε «καμία ζώνη» ούτε ζώνη πίσω από το κενό', () => {
  assert.equal(Z.plan({ zone, under: 40, P: prof(d => d === 30 ? null : slope(0.2)(d)), kn: KN1 }).cue, 'unknown');
  assert.equal(Z.plan({ zone, under: 40, P: prof(d => d === 150 ? null : 40), kn: KN1 }).cue, 'unknown');
});
test('sectzone: κενό του χάρτη μέσα στη ζώνη ΔΕΝ είναι έξοδος: «άγνωστη συνέχεια», χωρίς χρόνο', () => {
  const r = Z.plan({ zone, under: 60, P: prof(d => d === 40 ? null : 60), kn: KN1, sink: () => 500 }); assert.equal(r.cue, 'in'); assert.equal(r.unk, true); assert.equal(r.outM, null); assert.equal(r.tOut, null); assert.equal(r.more, false);
});
test('sectzone: όταν χάρτης και βυθόμετρο διαφωνούν → μέσα στη ζώνη χωρίς πρόβλεψη εξόδου· έξω από τη ζώνη καμία πρόβλεψη', () => {
  const a = Z.plan({ zone, under: 60, P: prof(() => 100), kn: KN1, mismatch: true }); assert.equal(a.cue, 'in'); assert.equal(a.tOut, null);
  assert.equal(Z.plan({ zone, under: 40, P: prof(() => 60), kn: KN1, mismatch: true }).cue, 'mismatch');
});
test('sectzone: ο χρόνος γράφεται με λέξεις και χωρίς ψεύτικη ακρίβεια', () => {
  const el = { min: ' λεπ.', sec: ' δευτ.', dec: ',' };
  assert.equal(Z.tm(200, el), '~3 λεπ.'); assert.equal(Z.tm(150, el), '~2,5 λεπ.'); assert.equal(Z.tm(95, el), '~1,5 λεπ.'); assert.equal(Z.tm(89, el), '~90 δευτ.'); assert.equal(Z.tm(34, el), '~30 δευτ.'); assert.equal(Z.tm(3, el), '~10 δευτ.');
  assert.equal(Z.tm(150), '~2.5 min'); assert.equal(Z.tm(20), '~20 s'); assert.equal(Z.tm(NaN), '');
});
test('sectzone: τα δείγματα της τομής μπορούν να έρθουν ανακατεμένα ή με σκουπίδια', () => {
  const P = prof(slope(0.2)).reverse(); P.push(null, { d: 'x', z: 60 }); near(Z.plan({ zone, under: 40, P, kn: KN1 }).inM, 75);
});
test('sectev: το συμβάν κρατά τη ζώνη στόχου, την ένδειξη και τα δευτερόλεπτα από το «ρίξε»· άκυρες τιμές πετιούνται', async () => {
  const E = require(path.join(ROOT, 'v4', 'sectev.js')); const st = E.memStore ? E.memStore() : null; if (!st) return;
  const ev = E.make({ store: st, uid: () => 'u1', sess: 's1', app: '1.0' }); await ev.open();
  const a = await ev.add({ kind: 'drop', t: 1e12, zone: { lo: 80, hi: 90 }, cue: 'in', cueAgo: 4 }); const ra = await ev.get(a.id); assert.deepEqual([ra.zone, ra.cue, ra.cueAgo], [{ lo: 80, hi: 90 }, 'in', 4]);
  const b = await ev.add({ kind: 'bite', t: 1e12 + 5000, zone: { lo: 90, hi: 80 }, cue: { x: 1 }, cueAgo: -3 }); const rb = await ev.get(b.id); assert.deepEqual([rb.zone, rb.cue, rb.cueAgo], [undefined, undefined, undefined]);
});
test('sectzone: στενή ζώνη που πέφτει ανάμεσα σε δύο δείγματα των 5 m βρίσκεται', () => {
  const r = Z.plan({ zone: { lo: 60, hi: 62 }, under: 40, P: prof(d => 40 + d * 0.5), kn: KN1 }); near(r.inM, 40, 0.05); assert.notEqual(r.cue, 'far');
});
