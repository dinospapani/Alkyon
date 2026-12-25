/* m-sect-drift-b2c · ζώνη στόχου βάθους και ακολουθία ρίψης (sectzone): καθαρή λογική, χωρίς οθόνη. Οι αριθμοί είναι υποθέσεις, όχι μετρήσεις θάλασσας. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url), ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const Z = require(path.join(ROOT, 'v4', 'sectzone.js'));
/* τομή: 100 m πίσω ως 200 m μπροστά ανά 5 m, βάθος από συνάρτηση της απόστασης */
const prof = f => { const P = []; for (let d = -100; d <= 200; d += 5) P.push({ d, z: f(d) }); return P; };
const slope = d => 40 + d * 0.2;            /* 40 m κάτω σου, +1 m κάθε 5 m: 55 m στα 75 m, 65 m στα 125 m */
const KN1 = 1 / 0.514444;                   /* 1 m/s, για καθαρούς χρόνους */
const zone = { lo: 55, hi: 65 };

test('sectzone: χωρίς ζώνη ή με άκυρη ζώνη δεν βγαίνει τίποτα', () => {
  for (const z of [null, undefined, {}, { lo: 'a', hi: 5 }, { lo: NaN, hi: 60 }]) assert.equal(Z.plan({ zone: z, under: 60, P: prof(slope), kn: 1 }).cue, '');
});
test('sectzone: η ζώνη καθαρίζεται (ανάποδα όρια, ελάχιστο άνοιγμα, όρια 1–1500)', () => {
  assert.deepEqual(Z.clean({ lo: 65, hi: 55 }), { lo: 55, hi: 65 });
  assert.deepEqual(Z.clean({ lo: 60, hi: 60 }), { lo: 60, hi: 62 });
  assert.deepEqual(Z.clean({ lo: -5, hi: 9999 }), { lo: 1, hi: 1500 });
  assert.deepEqual(Z.clean({ lo: 1500, hi: 1500 }), { lo: 1498, hi: 1500 });
});
test('sectzone: ζώνη μπροστά, με βύθιση → «ρίξε σε», «ετοιμάσου», «τώρα», «πέρασες» ανάλογα με τον χρόνο', () => {
  const at = sink => Z.plan({ zone, under: 40, P: prof(slope), kn: KN1, sink: () => sink });
  const a = at(30); assert.equal(a.cue, 'drop'); assert.equal(a.inM, 75); assert.ok(Math.abs(a.tIn - 75) < 0.01); assert.ok(Math.abs(a.tDrop - 45) < 0.01); assert.equal(a.sinkSec, 30);
  assert.equal(at(65).cue, 'ready');      /* 75 − 65 = 10 s */
  assert.equal(at(75).cue, 'now');        /* 0 s */
  assert.equal(at(80).cue, 'now');        /* −5 s */
  assert.equal(at(90).cue, 'late');       /* −15 s */
});
test('sectzone: η βύθιση ζητείται για το βάθος στο σημείο εισόδου της ζώνης', () => {
  let asked = null; Z.plan({ zone, under: 40, P: prof(slope), kn: KN1, sink: z => { asked = z; return 20; } }); assert.equal(asked, 55);
});
test('sectzone: αδρός χάρτης ή άγνωστη βύθιση → μόνο απόσταση και χρόνος ως τη ζώνη, ποτέ αντίστροφη μέτρηση ρίψης', () => {
  for (const o of [{ coarse: true, sink: () => 30 }, { sink: () => null }, { sink: () => { throw new Error('x'); } }, { sink: () => -3 }, {}]) {
    const r = Z.plan({ zone, under: 40, P: prof(slope), kn: KN1, ...o }); assert.equal(r.cue, 'dist'); assert.equal(r.inM, 75); assert.equal(r.tDrop, null);
  }
});
test('sectzone: μέσα στη ζώνη → πότε βγαίνεις· αν η ζώνη συνεχίζει πέρα από την τομή το λέει (more)', () => {
  const a = Z.plan({ zone, under: 60, P: prof(d => 60 + d * 0.1), kn: KN1 }); assert.equal(a.cue, 'in'); assert.equal(a.outM, 55); assert.equal(a.more, false);   /* 65,5 m στα 55 m */
  const b = Z.plan({ zone, under: 60, P: prof(() => 60), kn: KN1 }); assert.equal(b.cue, 'in'); assert.equal(b.more, true); assert.equal(b.outM, 200);
  const c = Z.plan({ zone, under: 60, P: null, kn: 0 }); assert.equal(c.cue, 'in'); assert.equal(c.outM, null);
});
test('sectzone: το «μέσα στη ζώνη» κρίνεται από το βάθος κάτω σου, όχι από τον χάρτη της τομής', () => {
  assert.equal(Z.plan({ zone, under: 60, P: prof(slope), kn: KN1 }).cue, 'in');     /* βυθόμετρο 60 ενώ ο χάρτης λέει 40 */
  assert.notEqual(Z.plan({ zone, under: 40, P: prof(() => 60), kn: KN1 }).cue, 'in');
});
test('sectzone: χωρίς σταθερό ντριφτ, με μοτέρ / άγκυρα ή σχεδόν ακίνητη βάρκα → «περιμένω», ποτέ χρόνος', () => {
  for (const o of [{ P: null, kn: 1 }, { P: prof(slope), kn: 0 }, { P: prof(slope), kn: 0.1 }, { P: prof(slope), kn: NaN }, { P: prof(slope), kn: 1, blocked: true }]) {
    const r = Z.plan({ zone, under: 40, sink: () => 30, ...o }); assert.equal(r.cue, 'wait'); assert.equal(r.tIn, null); assert.equal(r.tDrop, null);
  }
});
test('sectzone: η ζώνη δεν είναι μπροστά → «far»· ζώνη μόνο πίσω σου δεν μετρά', () => {
  assert.equal(Z.plan({ zone, under: 40, P: prof(() => 40), kn: KN1 }).cue, 'far');
  assert.equal(Z.plan({ zone, under: 40, P: prof(d => d < 0 ? 60 : 40), kn: KN1 }).cue, 'far');
});
test('sectzone: κενό του χάρτη πριν από τη ζώνη → δεν υποσχόμαστε τη ζώνη πίσω από άγνωστο βυθό', () => {
  const r = Z.plan({ zone, under: 40, P: prof(d => d === 30 ? null : slope(d)), kn: KN1, sink: () => 30 }); assert.equal(r.cue, 'far'); assert.equal(r.inM, null);
});
test('sectzone: κενό του χάρτη μέσα στη ζώνη μετρά ως έξοδος (δεν ξέρουμε τι έχει)', () => {
  const r = Z.plan({ zone, under: 60, P: prof(d => d === 40 ? null : 60), kn: KN1 }); assert.equal(r.outM, 40); assert.equal(r.more, false);
});
test('sectzone: ο χρόνος γράφεται χωρίς ψεύτικη ακρίβεια (λεπτά πάνω από 90 s, δεκάδες δευτερολέπτων κάτω)', () => {
  assert.equal(Z.tm(200), '~3′'); assert.equal(Z.tm(90), '~2′'); assert.equal(Z.tm(89), '~90″'); assert.equal(Z.tm(34), '~30″'); assert.equal(Z.tm(3), '~10″'); assert.equal(Z.tm(-5), '~10″'); assert.equal(Z.tm(NaN), '');
});
test('sectzone: τα δείγματα της τομής μπορούν να έρθουν ανακατεμένα ή με σκουπίδια', () => {
  const P = prof(slope).reverse(); P.push(null, { d: 'x', z: 60 }); assert.equal(Z.plan({ zone, under: 40, P, kn: KN1, sink: () => 30 }).inM, 75);
});
