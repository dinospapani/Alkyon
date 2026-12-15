/* trip-summary (§16, 2/12/2026): «Σύνοψη εξόδου» = Τι δούλεψε / Τι δεν δούλεψε / Τι να δοκιμάσεις.
   Ελέγχει: υπολογισμό από τα ψάρια/χαμένα της εξόδου, φρένα του προσωπικού μοντέλου, βεβαιότητα,
   ότι ο βαθμός είναι ΜΟΝΟ ο αποθηκευμένος (t.scoreH) και ότι δεν αγγίζεται κανένας υπολογισμός βαθμού. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

function load({ model = null, pp = true } = {}) {
  const saved = [];
  const B = {
    h: () => ({ append() {} }), T: (a) => a, EN: false, num: (v) => String(v),
    pest: (b) => !!b.pest,
    store: { raw: () => [], get: () => null, save: (k, x) => { saved.push([k, x]); return x.id || 'id1'; } },
    adv: { model: () => model, utcMin: () => 120 },
  };
  const win = { AK: B };
  if (pp) win.PP = { phaseAt: () => 2, moonOf: (ms) => (ms && ms.__moon) || 0, biteMs: (b) => b.__ms != null ? b.__ms : null, LIGHT_EL: ['Νύχτα', 'Αυγή', 'Πρωί', 'Μεσημέρι', 'Απόγευμα', 'Σούρουπο'], LIGHT_EN: [] };
  const ctx = vm.createContext({ window: win, Date, Math, Object, Array, JSON, isFinite, isNaN, String, Number, document: {} });
  ctx.window.window = ctx.window; if (win.PP) ctx.PP = win.PP; /* στον browser το window.PP είναι και global */
  vm.runInContext(SRC('v4/tripsum.js'), ctx);
  return { S: B.tripSum, saved };
}
const J = x => JSON.parse(JSON.stringify(x)); /* πίνακες από άλλο vm realm */
const at = (hh, mm) => new Date(2026, 11, 2, hh, mm).getTime();
const bite = (hh, mm, o) => Object.assign({ date: '2026-12-02', time: String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0'), trip: 'S1' }, o);
const TRIP = { id: 't1', sid: 'S1', startMs: at(6, 0), endMs: at(10, 0), lat: 34.7, lon: 32.5, cond0: { ptrend: 'stable', wind: 5 }, scoreH: [['06', 60], ['07', 72], ['08', 50]] };
const EVS = [
  bite(6, 30, { species: 'Σαργός', cnt: 2, kg: 1.2, tech: 'Βυθού', bait: 'Γαρίδα', wind: 6, wave: 0.4, depth: 18, place: 'Ξέρα' }),
  bite(6, 45, { species: 'Σαργός', kg: 0.5, tech: 'Βυθού', bait: 'Γαρίδα', wind: 7, depth: 22, place: 'Ξέρα' }),
  bite(7, 0, { miss: true, species: 'Συναγρίδα', tech: 'Καθετή ρηχή' }),
  bite(8, 0, { species: 'Λαγοκέφαλος', pest: true }),
  bite(9, 0, { gear: 'g1', species: 'Μπαρμπούνι', cnt: 5 }),
];

test('trip-summary: «Τι δούλεψε» from the trip catches only (no pests, gear apart)', () => {
  const { S } = load();
  const F = J(S._facts(TRIP, EVS));
  assert.equal(F.worked.n, 3);
  assert.equal(F.worked.kg, 1.7);
  assert.deepEqual(F.worked.species, [['Σαργός', 3]]);
  assert.equal(F.worked.first, at(6, 30)); assert.equal(F.worked.last, at(6, 45));
  assert.deepEqual(F.worked.bestHour, { h: 6, n: 3 });
  assert.deepEqual(F.worked.places, [['Ξέρα', 3]]);
  assert.deepEqual(F.worked.tech, [['Βυθού', 3]]);
  assert.deepEqual(F.worked.bait, [['Γαρίδα', 3]]);
  assert.deepEqual(F.worked.wind, [6, 7]); assert.deepEqual(F.worked.depth, [18, 22]);
  assert.equal(F.gear, 5, 'gear catches counted apart from the rod');
});

test('trip-summary: «Τι δεν δούλεψε» = gaps ≥ 60′ without a bite, lost fish, what had no fish', () => {
  const { S } = load();
  const F = J(S._facts(TRIP, EVS));
  /* 06:00–06:30 (30′) δεν μετρά· 07:00–10:00 (3 ώρες) μετρά· ο λαγοκέφαλος και το δίχτυ δεν «σπάνε» το κενό */
  assert.deepEqual(F.gaps, [[at(7, 0), at(10, 0)]]);
  assert.equal(F.lost.length, 1); assert.equal(F.lost[0].sp, 'Συναγρίδα');
  assert.deepEqual(F.tried, ['Καθετή ρηχή']);
});

test('trip-summary: zero-catch trip → no «worked», whole trip is one gap, trip technique tried', () => {
  const { S } = load();
  const F = J(S._facts(Object.assign({}, TRIP, { tech: 'Συρτή' }), []));
  assert.equal(F.worked, null);
  assert.deepEqual(F.gaps, [[at(6, 0), at(10, 0)]]);
  assert.deepEqual(F.tried, ['Συρτή']);
});

test('trip-summary: «Τι να δοκιμάσεις» locked until the personal model is ready (same brakes)', () => {
  const { S } = load();
  assert.deepEqual(JSON.parse(JSON.stringify(S._advice(TRIP, null))), { ready: false });
  const M = { ready: false, progress: { sessions: 3, hours: 7.6, catches: 4, need: { sessions: 10, hours: 30, catches: 15 } } };
  assert.deepEqual(JSON.parse(JSON.stringify(S._advice(TRIP, M))), { ready: false, progress: { s: 3, ns: 10, h: 8, nh: 30, c: 4, nc: 15 } });
});

/* ιστορικό: x έξοδοι με ψάρι στη συνθήκη, y έξοδοι με τη συνθήκη χωρίς ψάρι. Τα ψάρια έχουν τις συνθήκες στο ίδιο το ψάρι (ptrend/wind) */
const hist = (spec) => spec.flatMap(([cond, withFish, without, perTrip = 1]) => [
  ...Array.from({ length: withFish }, (_, n) => ({ t: { startMs: 1, endMs: 2, lat: 34.7, lon: 32.5, cond0: cond }, fish: Array.from({ length: perTrip }, () => Object.assign({ __ms: 5, lat: 34.7, lon: 32.5 }, cond)) })),
  ...Array.from({ length: without }, () => ({ t: { startMs: 1, endMs: 2, lat: 34.7, lon: 32.5, cond0: cond }, fish: [] })),
]);
const MOD = (gain) => ({ ready: true, S: 20, H: 60, C: 40, valid: { gain }, factors: {
  block: [null, null, { m: 1.9, c: 20, h: 15 }],                          /* καλύτερο: Πρωί (2) = ήδη στην έξοδο */
  ptrend: [{ m: 2.5, c: 40, h: 3 }, { m: 1.4, c: 9, h: 6 }, { m: 1, c: 10, h: 10 }, { m: 1.3, c: 5, h: 5 }],
  wind: [{ m: 1, c: 10, h: 10 }, { m: 1.4, c: 6, h: 2.5 }, { m: 1.2, c: 3, h: 3 }],
} });

test('trip-summary: confidence counts OUTINGS, not fish (one big trip counts once)', () => {
  const { S } = load();
  const H = hist([
    [{ ptrend: 'fast' }, 2, 0, 30],   /* 60 ψάρια αλλά μόνο 2 έξοδοι → δεν εμφανίζεται */
    [{ ptrend: 'slow' }, 4, 1],       /* 4 από 5 → Μέση */
    [{ wind: 10 }, 6, 2],             /* 6 από 8 → Υψηλή (με αποδεδειγμένο μοντέλο) */
    [{ wind: 20 }, 3, 0],             /* 3 από 3 → Χαμηλή */
    [{ ptrend: 'rise' }, 1, 4],
  ]);
  const o = J(S._outings('ptrend', 0, H, 0)); assert.deepEqual(o, { n: 2, w: 2 });
  const A = J(S._advice(TRIP, MOD(0.1), H));
  assert.equal(A.ready, true); assert.equal(A.had, 1); assert.equal(A.proved, true);
  assert.deepEqual(A.items.map(i => [i.k, i.i, i.w, i.n, i.conf]), [['ptrend', 1, 4, 5, 'mid'], ['wind', 1, 6, 8, 'hi']]);
  assert.ok(!A.items.some(i => i.k === 'ptrend' && i.i === 0), '2 outings with 60 fish must not show');
  /* χωρίς απόδειξη του μοντέλου (gain ≤ 0,05) δεν βγαίνει ποτέ «Υψηλή» */
  const A2 = J(S._advice(TRIP, MOD(0), H));
  assert.ok(A2.items.every(i => i.conf !== 'hi')); assert.equal(A2.proved, false);
  /* όταν το καλύτερο δεν έχει αρκετές εξόδους, δεν «πέφτει» σε ψάρια: διαλέγει την επόμενη συνθήκη με αρκετές εξόδους */
  const A3 = J(S._advice(TRIP, MOD(0.1), hist([[{ wind: 20 }, 3, 0]])));
  assert.deepEqual(A3.items.map(i => [i.k, i.i, i.conf]), [['wind', 2, 'lo']]);
});

test('trip-summary: score = only the stored AlkyonScore of the trip; nothing recalculated', () => {
  const { S } = load();
  assert.deepEqual(JSON.parse(JSON.stringify(S._score(TRIP))), { avg: 61, best: 72 });
  assert.equal(S._score({}), null);
  const s = SRC('v4/tripsum.js');
  assert.doesNotMatch(s, /AlkyonScore\.|hourScore|scoreCore|score-core|PF\.score|PP\.score|PP\.day|bestspot/i);
});

test('trip-summary: snapshot keeps only the advice, as given at the end', () => {
  const { S } = load({ model: { ready: false, progress: null } });
  const sn = S.snapshot(TRIP);
  assert.equal(sn.v, 1); assert.ok(sn.at > 0); assert.equal(sn.try.ready, false);
  assert.deepEqual(Object.keys(sn).sort(), ['at', 'try', 'v']);
});

test('trip-summary: wired at End trip (after the sea question) and in trip details; ΕΛ/EN help', () => {
  const t = SRC('v4/trip.js'), l = SRC('v4/log-view.js'), ix = SRC('v4/index.html'), sw = SRC('v4/sw.js'), hp = SRC('v4/help.js');
  /* tackle-loss (1.14.150): μετά τη θάλασσα η ερώτηση «Έχασες εξοπλισμό;» (μόνο όταν χρειάζεται) και ΜΕΤΑ η σύνοψη, πάντα τελευταία */
  assert.match(t, /var sum=function\(\)\{ if\(B\.tripSum\) B\.tripSum\.show\(id\); \}, loss=function\(\)\{ lossQuestion\(id,s,sum\); \}, sea=function\(\)\{ seaQuestion\(id,pos,loss\); \}/);
  /* trip-type (1.14.172): δηλωμένη αλλαγή test — η ερώτηση θάλασσας κοιτάζει τον τύπο της εξόδου που έκλεισε (load().prof), αλλιώς του Προφίλ */
  assert.match(t, /function seaQuestion\(id,pos,next\)\{[^\n]*\n  if\(\(load\(\)\.prof\|\|B\.prof\(\)\)==='lake'\|\|!pos\)\{ fin\(\); return; \}/);
  /* ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ (sea-ask Ε, 1.14.288): η ερώτηση τέλους εξόδου έγινε η κλίμακα «Λάδι … Πολλοί αφροί» με νέο τίτλο (ίδια θέση στη σειρά) */
  assert.match(t, /How was the sea where you fished\?'\),body:body,onclose:fin\}\); \}/);
  assert.match(l, /if\(B\.tripSum&&t\.startMs\)\{ var tsb=h\('button',\{class:'btn full tsumb',type:'button',text:T\('Δες τη σύνοψη','See the summary'\)/);
  assert.match(SRC('v4/tripsum.js'), /B\.toast\(T\('Η έξοδος αποθηκεύτηκε\.','Trip saved\.'\),12000,\{label:T\('Δες τη σύνοψη','See the summary'\)/);
  assert.match(ix, /<script src="whycatch\.js"><\/script>\n<script src="tripsum\.js"><\/script>/);
  assert.match(sw, /'whycatch\.js', 'tripsum\.js', /);
  assert.match(hp, /Σύνοψη εξόδου: με το κουμπί «Δες τη σύνοψη»/); assert.match(hp, /Trip summary: with the “See the summary” button/); assert.match(hp, /μετρά εξόδους, όχι ψάρια/); assert.match(hp, /counts trips, not fish/);
});
