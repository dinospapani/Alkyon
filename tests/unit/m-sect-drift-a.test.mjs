/* m-sect-drift-a (25/12/2026, Dinos 06:06 «συνέχισε χωρίς το ναι μου»): (Α) αυστηρότερη συμφωνία δύο μετρήσεων ντριφτ, με υστέρηση μόνο στη ζωντανή ένδειξη·
   (Β) πλέγμα βάθους που ακολουθεί τη βάρκα (sectgrid.js)· (Γ) τοπική βάση συμβάντων (sectev.js). Χωρίς οθόνη· οι αριθμοί είναι υποθέσεις (sectcfg.js). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { ROOT } from './harness.mjs';
const require = createRequire(import.meta.url);
const R = (f) => require(path.join(ROOT, 'v4', f));
const G = R('sectgeo.js'), T = R('sectrack.js'), CFG = R('sectcfg.js'), K = R('sectcalc.js'), X = R('sectgrid.js'), E = R('sectev.js');
const C = K.make({ cast: { sinkTime: () => 30, KIND: {} } });
const HOME = { lat: 34.6, lon: 33 }, MIN = 60000;
const g = (t, o = {}) => ({ state: 'stable', kn: 0.8, dir: 135, dirErr: 6, knErr: 0.1, winSec: 200, distM: 80, why: [], raw: null, motor: false, mode: 'free', t, ageMs: 0, cfgV: 1, ...o });
const est = (t, o = {}) => g(t, { state: 'estimating', kn: null, dir: null, dirErr: null, why: ['hold'], raw: null, distM: 40, ...o });
function feed(L, t0, sec, o = {}, p = HOME) { for (let s = 0; s <= sec; s++) L.note(g(t0 + s * 1000, o), p); return t0 + sec * 1000; }
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, a + ' ≠ ' + b);
const tickAll = async (n = 6) => { for (let i = 0; i < n; i++) await Promise.resolve(); };

/* ---------- Α ---------- */
test('Α · ρυθμίσεις: confDeg 25, confErrK 0,5, confHystDeg 5, calcV 2· το v του ντριφτ και τα 130 s δεν άλλαξαν· νέα μπλοκ grid / ev με πηγή «υπόθεση»', () => {
  assert.deepEqual([CFG.calc.confDeg, CFG.calc.confErrK, CFG.calc.confHystDeg, CFG.calcV, CFG.v, CFG.calc.recheckMinSec, CFG.dataV], [25, 0.5, 5, 2, 1, 130, 1]);
  for (const k of Object.keys(CFG.grid)) assert.equal(CFG.src['grid.' + k], 'assume'); for (const k of Object.keys(CFG.ev)) assert.equal(CFG.src['ev.' + k], 'assume');
  assert.ok(Object.isFrozen(CFG.grid) && Object.isFrozen(CFG.ev)); assert.ok(CFG.grid.resumeKn < CFG.grid.maxKn); assert.ok(CFG.ev.preSec + CFG.ev.postSec <= T.DEF.keepMs / 1000, 'το παράθυρο χωρά στη μνήμη στιγμάτων');
});
test('Α · η αβεβαιότητα μετρά ΕΝΑΝΤΙΟΝ της συμφωνίας: ίδια διαφορά 15°, με μεγάλο dirErr δεν επιβεβαιώνει', () => {
  const two = (e1, e2, dir = 150) => { const L = C.driftLog(); let t = feed(L, 0, 130, { dirErr: e1 }); L.next(null, g(t), HOME); t = feed(L, t + 2 * MIN, 130, { dir, dirErr: e2 }); L.next(null, g(t), HOME); return C.pickDrift(L, est(t + MIN), HOME).trust; };
  assert.equal(two(6, 6), 'confirmed', '15 + 0,5 × 8,5 = 19,2'); assert.equal(two(14, 14), 'confirmed', '15 + 0,5 × 19,8 = 24,9'); assert.equal(two(15, 15), 'single', '15 + 10,6 = 25,6');
  assert.equal(two(0, 0, 160), 'confirmed', 'ακριβώς 25°'); assert.equal(two(0, 0, 161), 'single'); assert.equal(two(35, 35, 135), 'confirmed', '0 + 24,7'); assert.equal(two(36, 36, 135), 'single', 'ίδια κατεύθυνση αλλά και οι δύο πολύ αβέβαιες: 25,5');
});
test('Α · συγκρίνεται μόνο η ΝΕΟΤΕΡΗ καλή μέτρηση άλλου ντριφτ: παλιότερη που «ταιριάζει» δεν επιβεβαιώνει', () => {
  const L = C.driftLog(); let t = feed(L, 0, 130, { dir: 200 }); L.next(null, g(t), HOME);            /* παλιά, ταιριάζει με την τελευταία */
  t = feed(L, t + MIN, 130, { dir: 135 }); L.next(null, g(t), HOME);                                  /* η νεότερη άλλου ντριφτ: δεν ταιριάζει */
  t = feed(L, t + MIN, 130, { dir: 200 }); L.next(null, g(t), HOME);
  const d = C.pickDrift(L, est(t + MIN), HOME); assert.deepEqual([d.src, d.trust, d.dir, d.n], ['prev', 'single', 200, 3]);
  const L2 = C.driftLog(); t = feed(L2, 0, 130, { dir: 200 }); L2.next(null, g(t), HOME); t = feed(L2, t + MIN, 100, { dir: 135 }); L2.next(null, g(t), HOME); t = feed(L2, t + MIN, 130, { dir: 200 }); L2.next(null, g(t), HOME);
  assert.equal(C.pickDrift(L2, est(t + MIN), HOME).trust, 'confirmed', 'η ενδιάμεση των 100 s δεν είναι «καλή»: συγκρίνεται η επόμενη καλή');
});
test('Α · υστέρηση μόνο στη ζωντανή ένδειξη: ζεύγος που συμφώνησε μένει ως 30, αλλά το κλείδωμα αφετηρίας κρίνεται αυστηρά', () => {
  const L = C.driftLog(); let t = feed(L, 0, 130, { dirErr: 0 }); L.next(null, g(t), HOME); t += MIN;
  const live = (dir) => { for (let s = 0; s < 3; s++) { t += 1000; L.note(g(t, { dir, dirErr: 0 }), HOME); } return C.pickDrift(L, g(t, { dir, dirErr: 0 }), HOME).trust; };
  for (let s = 0; s <= 130; s++) { t += 1000; L.note(g(t, { dir: 163, dirErr: 0 }), HOME); }
  assert.equal(C.pickDrift(L, g(t, { dir: 163, dirErr: 0 }), HOME).trust, 'single', '28° χωρίς προηγούμενη συμφωνία: όχι');
  assert.equal(live(159), 'confirmed', '24°'); assert.equal(live(163), 'confirmed', '28°: μένει (υστέρηση)'); assert.equal(live(165), 'confirmed', 'ακριβώς 30°'); assert.equal(live(166), 'single', '31°: φεύγει');
  assert.equal(live(163), 'single', 'και δεν ξαναμπαίνει πριν πέσει κάτω από 25'); assert.equal(live(160), 'confirmed'); assert.equal(live(164), 'confirmed');
  const lk = L.next({ target: HOME, sinkSec: 40 }, est(t + 1000), HOME).lock; assert.deepEqual([lk.drift.src, lk.drift.trust, lk.start.confirm], ['prev', 'single', 'likely'], 'στο κλείδωμα 29° δεν φτάνει: μακριά αφετηρία');
});
test('Α · η υστέρηση δεν επιβιώνει από φόρτωμα, αλλαγή τρόπου ή μάνδαλο διαφωνίας', () => {
  const mk = () => { const L = C.driftLog(); let t = feed(L, 0, 130, { dirErr: 0 }); L.next(null, g(t), HOME); t += MIN; for (let s = 0; s <= 130; s++) { t += 1000; L.note(g(t, { dir: 155, dirErr: 0 }), HOME); } assert.equal(C.pickDrift(L, g(t, { dir: 155, dirErr: 0 }), HOME).trust, 'confirmed'); return { L, t }; };
  let { L, t } = mk(); assert.equal(typeof L.dump().conf, 'string'); const L2 = C.driftLog(L.dump()); assert.equal(L2.dump().conf, null);
  ({ L, t } = mk()); L.note(g(t + 1000, { mode: 'drogue' }), HOME); assert.equal(L.dump().conf, null, 'άλλος τρόπος');
  ({ L, t } = mk()); L.note(est(t + 1000), HOME); assert.equal(L.dump().conf, null, 'το «σταθερό» κόπηκε: η επόμενη είναι νέα μέτρηση'); for (let s = 2; s <= 140; s++) L.note(g(t + s * 1000, { dir: 163, dirErr: 0 }), HOME); assert.equal(C.pickDrift(L, g(t + 140000, { dir: 163, dirErr: 0 }), HOME).trust, 'single', 'νέα μέτρηση στις 28°: όχι υστέρηση από την παλιά');
  ({ L, t } = mk()); L.note(g(t - 50000, { dir: 155, dirErr: 0 }), HOME); assert.equal(L.dump().conf, null, 'το ρολόι πήγε πίσω');
  ({ L, t } = mk()); L.next(null, g(t + 1000), HOME); assert.equal(L.undo(), true); assert.equal(L.dump().conf, null, 'μετά από αναίρεση');
  { const O = C.driftLog(); let u = feed(O, 0, 150, { dirErr: 0 }); O.next(null, g(u), HOME); u += MIN; for (let s = 0; s <= 130; s++) { u += 1000; O.note(g(u, { dir: 155, dirErr: 0 }), HOME); } assert.equal(C.pickDrift(O, g(u, { dir: 155, dirErr: 0 }), HOME).trust, 'confirmed'); O.next(null, g(u), HOME);
    for (let s = 1; s <= 16; s++) C.pickDrift(O, est(u + s * 1000, { raw: { kn: 0.8, dir: 250, dirErr: 5, rel: 0.2, rms: 3, acc: 4 }, distM: 40 }), HOME); assert.equal(C.pickDrift(O, est(u + 17000, { raw: { kn: 0.8, dir: 250, dirErr: 5, rel: 0.2, rms: 3, acc: 4 }, distM: 40 }), HOME).why[0], 'prev-disagree'); assert.equal(O.dump().conf, null, 'μάνδαλο διαφωνίας'); }
});

/* ---------- Β ---------- */
const DEG = 1 / (G.R * Math.PI / 180);
function grid(lat, lon, halfM = 1500, n = 31, fill = 50) { const hy = halfM * DEG, hx = hy / Math.cos(lat * Math.PI / 180), dx = 2 * hx / n, dy = 2 * hy / n; return { w: n, h: n, x0: lon - hx, y0: lat + hy, dx, dy: -dy, data: new Float32Array(n * n).fill(fill) }; }
function loader() { const calls = []; const fn = (b) => { let res, rej; const p = new Promise((a, c) => { res = a; rej = c; }); calls.push({ b, ok: (gr) => res(gr === undefined ? grid(b.lat, b.lon) : gr), fail: () => rej(new Error('x')) }); return p; }; return { fn, calls }; }
const north = (m) => G.dest(HOME.lat, HOME.lon, 0, m);
test('Β · όρια και βάθος βγαίνουν αυστηρά από το ίδιο το πλέγμα: ποτέ 0 αντί για «άγνωστο», ποτέ έξω, ποτέ παρεμβολή με κενό κελί', () => {
  const gr = grid(HOME.lat, HOME.lon), b = X.bounds(gr); assert.ok(b.s < HOME.lat && b.n > HOME.lat && b.w < HOME.lon && b.e > HOME.lon); assert.ok(b.n > b.s, 'αρνητικό dy: τα όρια βγαίνουν με min / max');
  assert.equal(X.bounds({ w: 1, h: 5, x0: 0, y0: 0, dx: 1, dy: 1, data: [1] }), null); assert.equal(X.bounds(null), null); assert.equal(X.bounds({ ...gr, data: new Float32Array(5) }), null, 'λιγότερα δεδομένα από w × h');
  assert.ok(Math.abs(X.edgeM(b, HOME.lat, HOME.lon) - 1500 * 30 / 31) < 2); assert.ok(X.edgeM(b, north(1600).lat, HOME.lon) < 0);
  near(X.depth(gr, HOME.lat, HOME.lon, 15000).z, 50); assert.equal(X.depth(gr, north(1490).lat, HOME.lon, 15000).why, 'outside', 'ανάμεσα στο κέντρο του ακραίου κελιού και την άκρη: έξω');
  const hole = grid(HOME.lat, HOME.lon); hole.data[15 * 31 + 15] = NaN; assert.equal(X.depth(hole, HOME.lat, HOME.lon, 15000).why, 'no-data');
  const nd = grid(HOME.lat, HOME.lon); nd.nodata = -9999; nd.data[15 * 31 + 16] = -9999; assert.equal(X.depth(nd, HOME.lat, HOME.lon + nd.dx * 0.4, 15000).why, 'no-data', 'γειτονικό κελί χωρίς δεδομένα: όχι παρεμβολή');
  const big = grid(HOME.lat, HOME.lon); big.data[15 * 31 + 15] = 3.4e38; assert.equal(X.depth(big, HOME.lat, HOME.lon, 15000).why, 'no-data');
  assert.equal(X.depth(grid(HOME.lat, HOME.lon, 1500, 31, 0), HOME.lat, HOME.lon, 15000).why, 'no-data', 'τέσσερα μηδενικά δεν αποδεικνύουν στεριά (το 0 μπορεί να είναι «άγνωστο»): ούτε στεριά ούτε βάθος 0'); assert.equal(X.depth(grid(HOME.lat, HOME.lon, 1500, 31, -3), HOME.lat, HOME.lon, 15000).why, 'land', 'υψόμετρο και στα 4 = στεριά');
  const ld = grid(HOME.lat, HOME.lon); ld.land = new Uint8Array(31 * 31); ld.land[15 * 31 + 15] = 1; assert.equal(X.depth(ld, HOME.lat, HOME.lon, 15000).why, 'land');
  const sl = grid(HOME.lat, HOME.lon); for (let j = 0; j < 31; j++) for (let i = 0; i < 31; i++) sl.data[j * 31 + i] = 10 + i; const z = X.depth(sl, HOME.lat, HOME.lon + sl.dx * 0.5, 15000).z; assert.ok(Math.abs(z - 25.5) < 1e-3, 'διγραμμική παρεμβολή ανάμεσα σε κέντρα κελιών: ' + z);
  const mix = grid(HOME.lat, HOME.lon, 1500, 31, 40); mix.data[15 * 31 + 16] = 0; assert.equal(X.depth(mix, HOME.lat, HOME.lon + mix.dx * 0.4, 15000).why, 'no-data', 'δίπλα σε κελί 0: κανένας αριθμός από παρεμβολή με αυτό');
  let inC = 0; for (let k2 = 0; k2 < 200; k2++) { const gg = grid(HOME.lat + k2 * 0.0137, HOME.lon + k2 * 0.0071), bb = X.bounds(gg); for (const [la, lo] of [[bb.s, bb.w], [bb.n, bb.e], [bb.s, bb.e], [bb.n, bb.w]]) if (X.depth(gg, la, lo, 15000).z != null) inC++; } assert.equal(inC, 800, 'σημείο ακριβώς στη γωνία των ορίων είναι μέσα');
  assert.ok(Math.abs(X.resM(gr) - 97) <= 1);
});
test('Β · πρώτο φόρτωμα, μετά «ok»· κοντά στην άκρη ζητά νέο· η απάντηση μπαίνει μόνο αν η βάρκα είναι μέσα της και πιο βαθιά από πριν', async () => {
  const L = loader(), S = X.make({ load: L.fn }); let o = S.update({ ...HOME, kn: 0.5, now: 0 }); assert.deepEqual([o.state, o.loading, L.calls.length], ['loading', true, 1]);
  assert.deepEqual([L.calls[0].b.lat, L.calls[0].b.halfM], [HOME.lat, 1500]); assert.ok(L.calls[0].b.n > L.calls[0].b.s && L.calls[0].b.e > L.calls[0].b.w);
  assert.equal(S.update({ ...HOME, kn: 0.5, now: 1000 }).state, 'loading'); assert.equal(L.calls.length, 1, 'ένα αίτημα τη φορά'); assert.deepEqual(S.at(HOME.lat, HOME.lon).why, ['no-grid']);
  L.calls[0].ok(); await tickAll(); o = S.update({ ...HOME, kn: 0.5, now: 2000 }); assert.deepEqual([o.state, o.loading, o.n, o.err], ['ok', false, 1, null]); assert.ok(o.edgeM > 1400 && o.resM > 90);
  { const a = S.at(HOME.lat, HOME.lon); near(a.z, 50); assert.deepEqual([a.ok, a.why, a.resM], [true, [], o.resM]); } assert.deepEqual(S.at(north(5000).lat, HOME.lon).why, ['outside']); assert.deepEqual(S.at(NaN, 1).why, ['bad-input']);
  const p = north(1100); o = S.update({ ...p, kn: 0.5, now: 3000 }); assert.deepEqual([o.state, o.loading, L.calls.length], ['edge', true, 2], 'λιγότερο από 400 m από την άκρη');
  L.calls[1].ok(grid(HOME.lat - 0.1, HOME.lon)); await tickAll(); o = S.update({ ...p, kn: 0.5, now: 4000 }); assert.equal(o.n, 1, 'πλέγμα που δεν περιέχει τη βάρκα πετιέται'); assert.equal(o.err, 'useless');
  o = S.update({ ...p, kn: 0.5, now: 4000 + CFG.grid.retryMs }); assert.equal(L.calls.length, 3); L.calls[2].ok(); await tickAll(); o = S.update({ ...p, kn: 0.5, now: 30000 }); assert.deepEqual([o.state, o.n, o.fails], ['ok', 2, 0]);
  assert.equal(S.at(HOME.lat, HOME.lon).ok, true, 'το παλιό μένει στη μνήμη'); assert.equal(S.at(north(2400).lat, HOME.lon).ok, true);
});
test('Β · αίτημα που δεν γυρίζει ποτέ δεν μπλοκάρει: όριο χρόνου, αναμονή που διπλασιάζεται, και η αργοπορημένη απάντηση κρίνεται κανονικά', async () => {
  const L = loader(), S = X.make({ load: L.fn }); S.update({ ...HOME, kn: 0, now: 0 }); let o = S.update({ ...HOME, kn: 0, now: 20000 }); assert.equal(o.state, 'loading');
  o = S.update({ ...HOME, kn: 0, now: 20001 }); assert.deepEqual([o.state, o.why, o.fails, o.retryInMs, o.loading], ['failed', ['timeout'], 1, 15000, false]);
  S.update({ ...HOME, kn: 0, now: 35000 }); assert.equal(L.calls.length, 1); S.update({ ...HOME, kn: 0, now: 35001 }); assert.equal(L.calls.length, 2, 'ξαναδοκιμή μετά από 15 s');
  L.calls[1].fail(); await tickAll(); o = S.update({ ...HOME, kn: 0, now: 36000 }); assert.deepEqual([o.why, o.fails, o.retryInMs], [['net'], 2, 29001], '30 s από τη στιγμή της αποτυχίας (τελευταίος χτύπος 35.001)');
  L.calls[0].ok(); await tickAll(); o = S.update({ ...HOME, kn: 0, now: 37000 }); assert.deepEqual([o.state, o.fails], ['ok', 0], 'η πρώτη απάντηση ήρθε αργά αλλά είναι χρήσιμη');
  const L2 = loader(), S2 = X.make({ load: L2.fn }); let t = 0; for (let i = 0; i < 6; i++) { S2.update({ ...HOME, kn: 0, now: t }); L2.calls[L2.calls.length - 1].ok(null); await tickAll(); t += S2.update({ ...HOME, kn: 0, now: t }).retryInMs; }
  const f = S2.update({ ...HOME, kn: 0, now: t - 1 }); assert.deepEqual([f.state, f.why, f.retryInMs <= 120000], ['failed', ['no-cover'], true], 'null = δεν υπάρχει κάλυψη· η αναμονή ως 120 s');
  const S3 = X.make({ load: () => { throw new Error('σύγχρονο'); } }); S3.update({ ...HOME, kn: 0, now: 0 }); await tickAll(); assert.deepEqual(S3.update({ ...HOME, kn: 0, now: 1 }).why, ['net'], 'και σύγχρονο σφάλμα του φορτωτή');
  { const L4 = loader(), S4 = X.make({ load: L4.fn }), at = []; for (let s = 0; s <= 300; s++) { const n0 = L4.calls.length; S4.update({ ...HOME, kn: 0.4, now: s * 1000 }); if (L4.calls.length > n0) { at.push(s); L4.calls[L4.calls.length - 1].fail(); await tickAll(); } }
    assert.deepEqual(at, [0, 15, 45, 105, 225], '300 χτύποι εκτός κάλυψης με συνεχείς αποτυχίες: 15, 30, 60, 120 s ανάμεσα· η αναμονή δεν μηδενίζεται σε κάθε χτύπο'); }
  assert.deepEqual(X.make({}).update({ ...HOME, now: 0 }).why, ['no-loader']); assert.deepEqual(S.update({ lat: 1 }).why, ['bad-input']);
});
test('Β · σε πορεία δεν φορτώνει (πάνω από 6 kn, ώσπου να πέσει κάτω από 5)· χωρίς ταχύτητα ισχύει ό,τι ίσχυε· το τέλος της πορείας μηδενίζει την αναμονή', async () => {
  const L = loader(), S = X.make({ load: L.fn }); assert.equal(S.update({ ...HOME, kn: 20, now: 0 }).state, 'transit'); assert.equal(L.calls.length, 0);
  assert.equal(S.update({ ...HOME, kn: 5.5, now: 1000 }).state, 'transit', 'ανάμεσα σε 5 και 6: ακόμη πορεία'); assert.equal(S.update({ ...HOME, kn: null, now: 2000 }).state, 'transit');
  assert.equal(S.update({ ...HOME, kn: 4.9, now: 3000 }).state, 'loading'); assert.equal(L.calls.length, 1); assert.equal(S.update({ ...HOME, kn: 5.5, now: 4000 }).state, 'loading', 'ανάμεσα σε 5 και 6 μετά από στάση: όχι πορεία');
  const S2 = X.make({ load: L.fn }); assert.equal(S2.update({ ...HOME, now: 0 }).state, 'loading', 'χωρίς ταχύτητα από την αρχή: δεν είναι πορεία');
});
test('Β · το περιθώριο μεγαλώνει με την ταχύτητα (ως 900 m)· προφόρτωση γύρω από στόχο και σε πορεία, και χρήση της όταν φτάσεις', async () => {
  const L = loader(), S = X.make({ load: L.fn }); S.update({ ...HOME, kn: 0.5, now: 0 }); L.calls[0].ok(); await tickAll();
  const p = north(800); assert.equal(S.update({ ...p, kn: 0.5, now: 1000 }).state, 'ok', '650 m από την άκρη, αργά'); assert.equal(S.update({ ...p, kn: 4.5, now: 2000 }).state, 'edge', 'στα 4,5 kn θέλει 695 m'); assert.equal(L.calls.length, 2);
  const L2 = loader(), S2 = X.make({ load: L2.fn }), tg = north(8000); S2.update({ ...HOME, kn: 22, now: 0 }); assert.equal(S2.prefetch({ ...tg, now: 10 }), true); assert.equal(S2.prefetch({ ...tg, now: 20 }), false, 'ήδη τρέχει');
  L2.calls[0].ok(); await tickAll(); assert.equal(S2.update({ ...HOME, kn: 22, now: 1000 }).pre, true); assert.equal(S2.at(tg.lat, tg.lon).ok, true, 'το βάθος του στόχου υπάρχει πριν φτάσεις'); assert.equal(S2.prefetch({ ...tg, now: 1100 }), false, 'ήδη καλυμμένος');
  const o = S2.update({ ...tg, kn: 22, now: 2000 }); assert.deepEqual([o.state, o.n, o.pre], ['ok', 1, false], 'φτάνοντας, το προφορτωμένο γίνεται το πλέγμα της βάρκας ακόμη και σε πορεία');
  const L3 = loader(), S3 = X.make({ load: L3.fn }); assert.equal(S3.prefetch({ ...tg, now: 0 }), true); let u = S3.update({ ...HOME, kn: 0.5, now: 10 }); assert.deepEqual([u.state, u.loading, u.preLoading, L3.calls.length], ['loading', true, true, 2], 'η προφόρτωση δεν μπλοκάρει το πλέγμα της βάρκας');
  L3.calls[0].ok(null); L3.calls[1].ok(); await tickAll(); u = S3.update({ ...HOME, kn: 0.5, now: 20 }); assert.deepEqual([u.state, u.fails, u.pre], ['ok', 0, false], 'αποτυχία προφόρτωσης δεν τιμωρεί τη βάρκα');
  const tg2 = north(20000); S3.prefetch({ ...tg, now: 30 }); S3.update({ ...HOME, kn: 0.5, now: 30 + 20001 }); assert.equal(S3.prefetch({ ...tg2, now: 30 + 20002 }), true, 'η πρώτη προφόρτωση έληξε: νέα για άλλο στόχο'); L3.calls[3].ok(); await tickAll(); L3.calls[2].ok(); await tickAll(); assert.equal(S3.at(tg2.lat, tg2.lon).ok, true, 'η παλιά απάντηση δεν πατά τη νεότερη'); assert.deepEqual(S3.at(tg.lat, tg.lon).why, ['outside']);
  const L4 = loader(), S4 = X.make({ load: L4.fn }); S4.update({ ...HOME, kn: 0, now: 0 }); S4.clear(); L4.calls[0].ok(); await tickAll(); assert.deepEqual(S4.at(HOME.lat, HOME.lon).why, ['no-grid'], 'απάντηση μετά το clear() πετιέται'); assert.equal(S4._n().grids, 0);
  const L5 = loader(), S5 = X.make({ load: L5.fn }); S5.update({ ...HOME, kn: 0, now: 0 }); const dry = grid(HOME.lat, HOME.lon, 1500, 31, -4); L5.calls[0].ok(dry); await tickAll(); const p2 = north(1300); S5.update({ ...p2, kn: 0, now: 1000 }); L5.calls[1].ok(grid(p2.lat, p2.lon, 1500, 31, 12)); await tickAll(); S5.update({ ...HOME, kn: 0, now: 2000 });
  assert.deepEqual(S5.at(HOME.lat, HOME.lon).why, ['land'], 'η στεριά του καλύτερου πλέγματος δεν ακυρώνεται από άλλο πλέγμα');
  const L6 = loader(), S6 = X.make({ load: L6.fn }); let nb = 0; for (let i = 0; i < 50; i++) { S6.update({ ...HOME, kn: 0, now: 100000 - i * 1000 }); if (L6.calls.length > nb) { nb = L6.calls.length; L6.calls[nb - 1].fail(); await tickAll(); } } assert.ok(L6.calls.length <= 4, 'ρολόι που πάει πίσω σε κάθε χτύπο δεν ακυρώνει την αναμονή: ' + L6.calls.length);
});

/* ---------- Γ ---------- */
function track(n = 200, t0 = 1e6, dy = 0.5) { const tr = T.tracker({}); let t = t0; const step = (k = 1) => { for (let i = 0; i < k; i++) { const p = G.dest(HOME.lat, HOME.lon, 0, (t - t0) / 1000 * dy); tr.push({ t, lat: p.lat, lon: p.lon, acc: 5 }); t += 1000; } return t - 1000; }; step(n); return { tr, step, now: () => t - 1000, skip: (sec) => { t += sec * 1000; } }; }
const NOW = 1e12;
const mkS = (store, uid = 'u1', o = {}) => { let n = 0; return E.make({ store, uid: typeof uid === 'function' ? uid : () => uid, sess: 'trip1', app: '1.14.378', rnd: () => ((n++ * 7919) % 36) / 36, ...o }); };
const DR = { state: 'stable', kn: 0.62, dir: 135, dirErr: 8, trust: 'single', src: 'live', junk: 'x' };
test('Γ · «Έριξα»: γράφεται ΑΜΕΣΩΣ με το πριν-παράθυρο (ελλιπές), και στα +120 s συμπληρώνεται· μόνο γνωστά πεδία μέσα σε όρια', async () => {
  const st = E.memStore(), S = mkS(st), K1 = track(200); assert.deepEqual(await S.open(), { ok: true, why: [], n: 0, hidden: 0, skipped: 0 });
  const t = K1.now(), a = await S.add({ kind: 'drop', t, phase: 'fall', rig: { kind: 'slow', w: 150.26, pe: 1.5, name: 'Ελεύθερο κείμενο' }, z: 63.44, zSrc: 'chart', mode: 'free', motor: false, seq: 3, drift: DR, note: 'κείμενο', sp: 'Όχι κωδικός' }, { tracker: K1.tr });
  assert.deepEqual([a.ok, a.pos, a.dup, a.dropped], [true, true, false, 0]); assert.match(a.cast, /^trip1\.[a-z0-9]{6}$/); assert.equal(S.pending(), 1);
  let r = st._raw['ev:' + a.id]; assert.ok(r, 'στην αποθήκη πριν κλείσει το παράθυρο'); assert.deepEqual([r.partial, r.cover, r.uid, r.sess, r.kind, r.v, r.calcV, r.dataV, r.app, r.castDt], [true, { pre: 180, post: 0 }, 'u1', 'trip1', 'drop', 1, CFG.calcV, 1, '1.14.378', 0]);
  assert.deepEqual(r.rig, { kind: 'slow', w: 150.3, pe: 1.5 }); assert.deepEqual(r.drift, { state: 'stable', kn: 0.62, dir: 135, dirErr: 8, trust: 'single', src: 'live' }); assert.deepEqual([r.z, r.zSrc, r.seq, r.phase, r.mode, r.motor], [63.4, 'chart', 3, 'fall', 'free', false]);
  assert.ok(!('note' in r) && !('sp' in r) && !('name' in r.rig) && !('posStale' in r) && !('rod' in r)); assert.ok(Math.abs(r.pos.lat - K1.tr.last().lat) < 1e-9); assert.equal(r.track.length, 181); assert.deepEqual(r.track[r.track.length - 1], [0, 0, 0, 5, 0]); assert.deepEqual(r.track[0], [-1800, 0, -180, 5, 0], '90 m νότια, σε μισά μέτρα');
  K1.step(119); assert.equal(await S.tick(K1.now(), K1.tr), 0, 'στα +119 s όχι ακόμη'); K1.step(1); assert.equal(await S.tick(K1.now(), K1.tr), 1); assert.equal(S.pending(), 0);
  r = await S.get(a.id); assert.deepEqual([r.partial, r.cover], [false, { pre: 180, post: 120 }]); assert.ok(r.track.length <= CFG.ev.trackMax); assert.deepEqual(r.track[r.track.length - 1], [1200, 0, 120, 5, 0]); assert.ok(r.track.some((x) => x[0] === 0), 'το στίγμα του συμβάντος μένει μετά την αραίωση');
  const S0 = mkS(E.memStore()); assert.deepEqual((await S0.add({ kind: 'drop', t: 1 }, {})).why, ['not-open']); const p = S0.open(), q = S0.add({ kind: 'drop', t: 1 }, {}); assert.equal((await q).ok, true, 'πάτημα πριν τελειώσει το άνοιγμα δεν χάνεται'); assert.equal(S0.open(), p, 'το άνοιγμα γίνεται μία φορά'); assert.equal((await p).ok, true);
});
test('Γ · ριξιά ανά καλάμι: τα επόμενα συμβάντα δένονται με το «Έριξα» του καλαμιού τους και κρατούν τον χρόνο από αυτό· συνεχίζει μετά από επανεκκίνηση', async () => {
  const st = E.memStore(), S = mkS(st), K1 = track(30); await S.open(); const ad = (kind, o = {}) => S.add({ kind, t: K1.step(5), ...o }, { tracker: K1.tr });
  const d1 = await ad('drop'), b1 = await ad('bottom'), bi = await ad('bite', { phase: 'bottom' }), d2 = await ad('drop'), f2 = await ad('fish', { sp: 'dentex', kg: 2.456, lenCm: 52.4 });
  assert.deepEqual([b1.cast, bi.cast, f2.cast], [d1.cast, d1.cast, d2.cast]); assert.notEqual(d1.cast, d2.cast); assert.equal(S.list({ cast: d1.cast }).length, 3); assert.deepEqual(S.list({ kind: 'fish' }).map((m) => m.id), [f2.id]);
  const fr = await S.get(f2.id); assert.deepEqual([fr.sp, fr.kg, fr.lenCm, fr.castDt, (await S.get(bi.id)).castDt], ['dentex', 2.46, 52, 5000, 10000]);
  const r2 = await ad('drop', { rod: 2 }), u1 = await ad('up'), f3 = await ad('fish', { rod: 2 }), x9 = await ad('bite', { rod: 9 }); assert.deepEqual([u1.cast, f3.cast, x9.cast], [d2.cast, r2.cast, d2.cast], 'δεύτερο καλάμι: δική του ριξιά· άκυρος αριθμός καλαμιού = χωρίς αριθμό'); assert.equal((await S.get(f3.id)).rod, 2);
  assert.deepEqual((await S.add({ kind: 'jump', t: 1 }, {})).why, ['bad-kind']); assert.deepEqual((await S.add({ kind: 'drop' }, {})).why, ['no-now']);
  const S2 = mkS(st); await S2.open(); const g2 = await S2.add({ kind: 'fish', t: K1.step(5) }, { tracker: K1.tr }), g3 = await S2.add({ kind: 'lost', t: K1.step(5), rod: 2 }, { tracker: K1.tr }); assert.deepEqual([g2.cast, g3.cast], [d2.cast, r2.cast], 'μετά από επανεκκίνηση η τελευταία ριξιά κάθε καλαμιού συνεχίζει'); assert.equal((await S2.get(g2.id)).castDt, 30000);
  const S3 = mkS(st, 'u1', { sess: 'trip2' }); await S3.open(); assert.equal((await S3.add({ kind: 'fish', t: K1.step(5) }, { tracker: K1.tr })).cast, null, 'άλλη έξοδος: καμία ριξιά ανοιχτή');
  assert.equal(E.make({ store: st, uid: 'u1', sess: '3f2c9a1e-77aa-4c0e-9d11-0a1b2c3d4e5f' }).cfg.preSec, 180, 'η έξοδος μπορεί να έχει UUID');
});
test('Γ · διπλό πάτημα δεν γράφει δεύτερο συμβάν· αναίρεση διπλού «Έριξα» γυρίζει την προηγούμενη ριξιά· αναίρεση μόνο του τελευταίου, ως 180 s', async () => {
  const st = E.memStore(), S = mkS(st), K1 = track(100); await S.open(); const tk = { tracker: K1.tr };
  const f1 = await S.add({ kind: 'fish', t: K1.now() }, tk), f2 = await S.add({ kind: 'fish', t: K1.now() + 300 }, tk), f3 = await S.add({ kind: 'fish', t: K1.now() + 300, rod: 2 }, tk); assert.deepEqual([f2.id, f2.dup, f3.dup], [f1.id, true, false]); assert.equal(S.count(), 2);
  assert.equal((await S.add({ kind: 'fish', t: K1.now() + 2400, rod: 2 }, tk)).dup, false, 'μετά από 2 s είναι άλλο ψάρι');
  const d1 = await S.add({ kind: 'drop', t: K1.step(10) }, tk), d2 = await S.add({ kind: 'drop', t: K1.step(10) }, tk); assert.equal(await S.undo(K1.now() + 180001), false); assert.equal(await S.undo(K1.now() - 5001), false); assert.equal(await S.undo(K1.now() + 180000), true);
  assert.equal((await S.add({ kind: 'bottom', t: K1.step(5) }, tk)).cast, d1.cast, 'το «Πάτωσε» ανήκει στην πρώτη ριξιά'); assert.equal(st._raw['ev:' + d2.id], undefined);
  const S2 = mkS(E.memStore()); await S2.open(); await S2.add({ kind: 'drop', t: 1000 }, {}); assert.equal(await S2.undo(2000), true); assert.equal(await S2.undo(2000), false, 'μία φορά'); assert.equal((await S2.add({ kind: 'bottom', t: 3000 }, {})).cast, null, 'η αναιρεμένη μοναδική ριξιά δεν δένει τα επόμενα');
});
test('Γ · θέση: φρέσκο στίγμα → θέση και ίχνος· 10–60 s παλιό → «μπαγιάτικη» χωρίς ίχνος· πιο παλιό → χωρίς θέση· το πρώτο στίγμα των επόμενων 30 s τη διορθώνει', async () => {
  const st = E.memStore(), S = mkS(st), K1 = track(100); await S.open(); const tk = { tracker: K1.tr }, t0 = K1.now();
  const a = await S.add({ kind: 'bite', t: t0 + 10000 }, tk); let r = await S.get(a.id); assert.deepEqual([a.pos, r.posStale, r.fixAgeMs, r.track !== null], [true, undefined, 10000, true]);
  const b = await S.add({ kind: 'lost', t: t0 + 10001 }, tk); r = await S.get(b.id); assert.deepEqual([b.pos, r.posStale, r.track, r.fixAgeMs, r.partial], [true, true, null, 10001, true]); assert.ok(r.pos);
  const c = await S.add({ kind: 'snag', t: t0 + 60001 }, tk); r = await S.get(c.id); assert.deepEqual([c.pos, r.pos, r.track], [false, null, null]); assert.equal(S.pending(), 3);
  K1.skip(70); const tf = K1.step(1); assert.equal(await S.tick(tf, K1.tr), 1, 'το δεύτερο έκλεισε (πέρασαν 30 s)· το τρίτο περιμένει ακόμη'); assert.equal(await S.tick(t0 + 60001 + 30000, K1.tr), 1);
  r = await S.get(c.id); assert.deepEqual([r.posLateMs, r.posStale, r.partial, r.track], [tf - (t0 + 60001), undefined, true, null]); assert.ok(Math.abs(r.pos.lat - K1.tr.last().lat) < 1e-9, 'η θέση είναι του πρώτου στίγματος μετά');
  r = await S.get(b.id); assert.deepEqual([r.posStale, r.posLateMs], [true, undefined], 'για το δεύτερο δεν ήρθε στίγμα μέσα σε 30 s: μένει η μπαγιάτικη');
  const d = await S.add({ kind: 'fish', t: K1.now() - 20000 }, tk); r = await S.get(d.id); assert.deepEqual([d.pos, r.fixAgeMs > 10000, r.posStale], [true, true, true], 'ώρα λίγο πίσω: το τελευταίο στίγμα ΠΡΙΝ από εκείνη την ώρα, όχι το τωρινό');
  assert.equal((await S.add({ kind: 'up', t: 5 }, {})).pos, false, 'χωρίς tracker');
});
test('Γ · κλείσιμο εφαρμογής: μένει ό,τι υπήρχε, σημαδεμένο ελλιπές· ρολόι λίγο πίσω δεν κλείνει τίποτα, πολύ πίσω κλείνει ως ελλιπές', async () => {
  const st = E.memStore(), S = mkS(st), K1 = track(150); await S.open(); const tk = { tracker: K1.tr };
  const d = await S.add({ kind: 'fish', t: K1.now() }, tk); K1.step(40); assert.equal(await S.tick(K1.now() - 44000, K1.tr), 0, '4 s πίσω: ανοχή'); assert.equal(await S.flush(K1.now(), K1.tr), 1); let r = await S.get(d.id); assert.deepEqual([r.partial, r.cover.post], [true, 40]); assert.equal(r.track[r.track.length - 1][0], 400);
  const e = await S.add({ kind: 'fish', t: K1.step(5) }, tk); assert.equal(await S.tick(K1.now() - 500000, K1.tr), 1, 'το ρολόι πήγε πολύ πίσω: κλείνει ως ελλιπές'); assert.equal((await S.get(e.id)).partial, true);
  const f = await S.add({ kind: 'fish', t: K1.step(5) }, tk), n0 = (await S.get(f.id)).track.length; assert.ok(n0 > 100); const tr2 = T.tracker({}); tr2.push({ t: K1.now() + 121000, lat: 1, lon: 1, acc: 5 }); assert.equal(await S.tick(K1.now() + 121000, tr2), 1); r = await S.get(f.id); assert.deepEqual([r.partial, r.cover.post], [true, 0], 'ώριμο αλλά χωρίς στίγματα μετά: ελλιπές, όχι «πλήρες»'); assert.equal(r.track.length, n0, 'το πριν-παράθυρο δεν χάνεται');
});
test('Γ · ό,τι σβήστηκε δεν ξαναγράφεται από εκκρεμές κλείσιμο· σβήσιμο που απέτυχε στην αποθήκη δεν μετρά ως σβησμένο, δεν ξαναφαίνεται και ξαναδοκιμάζεται', async () => {
  const st = E.memStore(), S = mkS(st), K1 = track(100); await S.open(); const tk = { tracker: K1.tr };
  const b = await S.add({ kind: 'fish', t: K1.step(1) }, tk); const p1 = S.tick(K1.now() + 121000, K1.tr), p2 = S.remove(b.id); await Promise.all([p1, p2]); assert.equal(st._raw['ev:' + b.id], undefined, 'κλείσιμο και διαγραφή μαζί: μένει σβησμένο');
  const c = await S.add({ kind: 'fish', t: K1.step(5) }, tk); await S.add({ kind: 'drop', t: K1.step(5) }, tk); const w = S.wipe(), q = S.flush(K1.now(), K1.tr); assert.equal(await w, 2); await q; assert.deepEqual(Object.keys(st._raw), []); assert.equal(S.count(), 0); assert.equal(await S.get(c.id), null);
  assert.equal((await S.add({ kind: 'bottom', t: K1.step(5) }, tk)).cast, null, 'μετά το «σβήσε όλα» δεν μένει παλιά ριξιά');
  const st2 = E.memStore(), S2 = mkS(st2); await S2.open(); const f = await S2.add({ kind: 'fish', t: 1000 }, {}); const del0 = st2.del; let broken = true; st2.del = (k) => (broken ? Promise.reject(new Error('x')) : del0(k));
  assert.deepEqual([await S2.wipe(), S2.count(), S2.failed()], [0, 0, 1], 'μηδέν σβησμένα, ένα σε αναμονή'); assert.ok(st2._raw['ev:' + f.id]);
  broken = false; const g = await S2.add({ kind: 'fish', t: 9000 }, {}); assert.equal(await S2.remove(g.id), true); assert.deepEqual([S2.failed(), Object.keys(st2._raw)], [0, []], 'στο επόμενο σβήσιμο φεύγει και το παλιό');
  st2.del = () => Promise.reject(new Error('x')); const h = await S2.add({ kind: 'drop', t: 20000 }, {}); const S3 = mkS(st2, 'u1', { maxEvents: 1, maxKey: 1 }); await S3.open(); const k = await S3.add({ kind: 'drop', t: 30000 }, {}); assert.deepEqual([k.ok, k.dropped, S3.count()], [true, 1, 1], 'αποτυχία σβησίματος μέσα στο όριο δεν ακυρώνει την εγγραφή'); assert.ok(h.ok);
});
test('Γ · ανά λογαριασμό: χωρίς συνεδρία τίποτα δεν γράφεται ή φαίνεται· άλλου λογαριασμού κρύβονται και σβήνονται ΜΟΝΟ με purgeOthers· νεότερο σχήμα παραλείπεται, αλλά το «σβήσε όλα» το παίρνει', async () => {
  const st = E.memStore(); let who = 'u1'; const S = mkS(st, () => who), K1 = track(50); await S.open(); const a = await S.add({ kind: 'fish', t: K1.step(1), sp: 'dentex' }, { tracker: K1.tr }); await S.add({ kind: 'drop', t: K1.step(1) }, { tracker: K1.tr });
  who = ''; assert.deepEqual((await S.add({ kind: 'fish', t: K1.step(1) }, { tracker: K1.tr })).why, ['no-user']); assert.deepEqual([S.list().length, S.count(), await S.get(a.id), await S.remove(a.id), await S.wipe(), await S.purgeOthers(), await S.patch(a.id, { kg: 1 })], [0, 0, null, false, 0, 0, false]);
  assert.equal((await S.exportAnon()).events.length, 0); assert.equal(Object.keys(st._raw).length, 2, 'χωρίς συνεδρία δεν σβήνεται τίποτα');
  who = 'u2'; assert.deepEqual([S.list().length, await S.get(a.id), await S.remove(a.id), await S.wipe()], [0, null, false, 0]); const o = await mkS(st, 'u2').open(); assert.deepEqual([o.n, o.hidden], [0, 2]);
  const b = await S.add({ kind: 'bite', t: K1.step(1) }, { tracker: K1.tr }); assert.equal(S.list().length, 1); assert.equal(b.cast, null, 'η ριξιά του άλλου λογαριασμού… δεν δένει: βλ. σημείωση'); assert.equal(Object.keys(st._raw).length, 3);
  st._raw['ev:zz'] = { v: 2, id: 'zz', uid: 'u2', kind: 'fish', t: 5, pos: { lat: 1, lon: 1 } }; st._raw['ev:yy'] = { v: 2, id: 'yy', uid: 'u1', kind: 'fish', t: 5 }; st._raw['ev:bad'] = { v: 1, id: 'other', uid: 'u2', kind: 'fish', t: 5 }; st._raw['ev:__proto__'] = { v: 1, id: '__proto__', uid: 'u1', kind: 'fish', t: 5 }; st._raw['settings'] = { x: 1 };
  const S2 = mkS(st, 'u2'), o2 = await S2.open(); assert.deepEqual([o2.n, o2.hidden, o2.skipped], [1, 3, 3]); assert.equal(await S2.purgeOthers(), 3); assert.deepEqual(Object.keys(st._raw).sort(), ['ev:' + b.id, 'ev:bad', 'ev:yy', 'ev:zz', 'settings'].sort(), 'μόνο οι γνωστές εγγραφές του άλλου λογαριασμού· τίποτα ξένο ή νεότερο');
  assert.equal(await S2.wipe(), 3, 'οι δικές του: η γνωστή και οι δύο που δεν διαβάστηκαν (έχουν θέση)'); assert.deepEqual(Object.keys(st._raw).sort(), ['ev:yy', 'settings']);
  const bad = { get: () => Promise.reject(new Error('x')), put: () => Promise.reject(new Error('x')), del: () => Promise.resolve(), keys: () => Promise.reject(new Error('x')) }; const S3 = mkS(bad); assert.deepEqual((await S3.open()).why, ['store']); const f = await S3.add({ kind: 'fish', t: 1 }, {}); assert.deepEqual([f.ok, f.why], [false, ['not-open']]); assert.equal(S3.count(), 0);
  { const stP = E.memStore(); stP.put = () => Promise.reject(new Error('x')); const SP = mkS(stP); await SP.open(); const fp = await SP.add({ kind: 'fish', t: 1 }, {}); assert.deepEqual([fp.ok, fp.why, SP.count(), SP.pending()], [false, ['store'], 0, 0], 'η αποθήκη δεν έγραψε: το συμβάν δεν μένει ούτε στη μνήμη'); }
  { const st4 = E.memStore(); st4._raw['ev:old'] = { v: 1, id: 'old', uid: 'u1', kind: 'fish', t: 5, pos: { lat: 1, lon: 1 } }; st4._raw['ev:nouid'] = { v: 1, id: 'nouid', kind: 'fish', t: 5 }; const keys0 = st4.keys; let once = true; st4.keys = () => (once ? (once = false, Promise.reject(new Error('x'))) : keys0());
    const S4 = mkS(st4); assert.deepEqual((await S4.open()).why, ['store']); assert.deepEqual((await S4.add({ kind: 'fish', t: 9 }, {})).why, ['not-open'], 'μετά από αποτυχημένο άνοιγμα δεν γράφει πάνω σε άδειο ευρετήριο'); assert.deepEqual([(await S4.open()).n, S4.count()], [1, 1], 'το επόμενο άνοιγμα ξαναδιαβάζει');
    const S5 = mkS(st4); S5.open(); assert.equal(await S5.wipe(), 2, '«σβήσε όλα» αμέσως μετά το open(): περιμένει το διάβασμα· παίρνει και τη χαλασμένη χωρίς λογαριασμό'); assert.deepEqual(Object.keys(st4._raw), []);
    const st5 = E.memStore(); st5._raw['ev:a'] = { v: 1, id: 'a', uid: 'u1', kind: 'fish', t: 5 }; const get0 = st5.get; st5.get = (k) => (k === 'ev:a' ? Promise.reject(new Error('x')) : get0(k)); const S6 = mkS(st5); await S6.open(); assert.deepEqual([S6.count(), S6.unread()], [0, 1], 'εγγραφή που δεν διαβάστηκε: δεν φαίνεται, και η οθόνη το μαθαίνει'); }
  assert.throws(() => E.make({ store: {} }), /αποθήκη/);
});
test('Γ · όριο: πρώτα φεύγουν τα παλιότερα «Έριξα / Πάτωσε»· ψάρια, τσιμπιές, χαμένα και σκαλώματα μένουν ώσπου να γεμίσει το δικό τους όριο· ο χρόνος από το «Έριξα» δεν χάνεται', async () => {
  const st = E.memStore(), S = mkS(st, 'u1', { maxEvents: 6, maxKey: 3, dupMs: 0 }); await S.open(); const kinds = ['fish', 'drop', 'bottom', 'bite', 'drop', 'bottom', 'drop', 'nobottom', 'lost']; let t = 1000, drops = 0;
  for (const kind of kinds) drops += (await S.add({ kind, t: t += 1000 }, {})).dropped; assert.equal(drops, 3); assert.deepEqual(S.list().map((m) => m.kind), ['fish', 'bite', 'bottom', 'drop', 'nobottom', 'lost']); assert.equal(Object.keys(st._raw).length, 6);
  await S.tick(t + 31000, null); const last = await S.add({ kind: 'snag', t: t += 100000 }, {}); assert.equal(last.dropped, 2); assert.deepEqual(S.list().map((m) => m.kind), ['bite', 'drop', 'nobottom', 'lost', 'snag'], 'τέταρτο «κύριο»: φεύγει το παλιότερο κύριο, και ένα απλό για να χωρέσει');
  const x = await S.exportAnon(); assert.deepEqual(x.events.map((e) => [e.kind, e.dtMs]), [['bite', 2000], ['drop', 0], ['nobottom', 1000], ['lost', 2000], ['snag', 102000]], 'η τσιμπιά κρατά τον χρόνο από το «Έριξα» της, κι ας έφυγε εκείνο το «Έριξα»');
});
test('Γ · συμπλήρωση μετά (είδος, μέγεθος, τεχνητό, αέρας) μόνο με κωδικούς και αριθμούς· εξαγωγή χωρίς θέση, ημερομηνία ή ταυτότητα, ακόμη κι από πειραγμένη εγγραφή', async () => {
  const st = E.memStore(), S = mkS(st), K1 = track(200, 1798171975000); await S.open(); const d = await S.add({ kind: 'drop', t: K1.now(), z: 63.4, zSrc: 'chart', drift: DR, rig: { kind: 'slow', w: 150 } }, { tracker: K1.tr });
  const b = await S.add({ kind: 'bottom', t: K1.step(47) }, { tracker: K1.tr }), f = await S.add({ kind: 'fish', t: K1.step(30), z: 212 }, { tracker: K1.tr }); await S.flush(K1.now(), K1.tr);
  assert.equal(await S.patch(f.id, { sp: 'dentex', lenCm: 52, kg: 2.4, lure: { type: 'slow-jig', color: 'pink_glow', name: 'x y' }, wind: { kn: 12, dir: 360 }, note: 'όχι' }), true); assert.equal(await S.patch(f.id, { sp: 'Συναγρίδα', note: 'x' }), false, 'τίποτα έγκυρο'); assert.equal(await S.patch('nope', { kg: 1 }), false);
  const r = await S.get(f.id); assert.deepEqual([r.sp, r.lenCm, r.kg, r.lure, r.wind], ['dentex', 52, 2.4, { type: 'slow-jig', color: 'pink_glow' }, { kn: 12, dir: 0 }]);
  const raw = st._raw['ev:' + b.id]; raw.rig = { kind: 'slow', w: 150, note: 'Κάβο Γκρέκο' }; raw.sp = 'Ελεύθερο κείμενο'; raw.cover.lat = 34.6; raw.track.push([1, 2, 3, 4, 0, 34.6, 33.0]); raw.track.push([34.7123, 33.0456, 1, 5, 0]); raw.where = 'Κάβο Γκρέκο'; raw.castDt = 47000;
  const x = await S.exportAnon(), txt = JSON.stringify(x); assert.deepEqual([x.format, x.v, x.calcV, x.events.length], ['alkyon-sect-events', 1, CFG.calcV, 3]);
  assert.deepEqual(x.events.map((e) => [e.kind, e.cast, e.dtMs]), [['drop', 1, 0], ['bottom', 1, 47000], ['fish', 1, 77000]], 'χρόνος από το «Έριξα» της ριξιάς: ο χρόνος βύθισης βγαίνει, η ώρα όχι');
  assert.deepEqual([x.events[0].zClass, x.events[0].zSrc, x.events[2].zClass, x.events[0].z], ['60-70', 'chart', '200-250', undefined]); assert.deepEqual(x.events[0].drift, { state: 'stable', kn: 0.62, dir: 135, dirErr: 8, trust: 'single', src: 'live' }); assert.deepEqual(x.events[1].rig, { kind: 'slow', w: 150 });
  for (const bad of ['34.6', '33.0', '"lat"', '"lon"', '"pos"', 'u1', 'trip1', '1798171', d.id, b.id, '"t"', '"uid"', '"sess"', '"id"', 'Γκρέκο', 'κείμενο', '"where"', '"note"', '34.7123', '33.0456']) assert.ok(!txt.includes(bad), 'η εξαγωγή δεν περιέχει ' + bad);
  assert.deepEqual([E.zClass(4.9), E.zClass(50), E.zClass(199), E.zClass(NaN)], ['0-5', '50-60', '190-200', null]);
});
test('Γ · αντίγραφο ασφαλείας (Ε6.14): με συντεταγμένες, χωρίς ταυτότητα λογαριασμού· η επαναφορά καθαρίζει κάθε εγγραφή, δεν πατά ό,τι υπάρχει και μπαίνει στον τωρινό λογαριασμό', async () => {
  const st = E.memStore(), S = mkS(st), K1 = track(200); await S.open(); const tk = { tracker: K1.tr };
  const d = await S.add({ kind: 'drop', t: K1.now(), z: 63.4, zSrc: 'chart', drift: DR, rig: { kind: 'slow', w: 150 } }, tk), f = await S.add({ kind: 'fish', t: K1.step(60), sp: 'dentex', kg: 2.4, rod: 2 }, tk); await S.flush(K1.now(), K1.tr);
  const x = await S.exportFull(); assert.deepEqual([x.ok, x.data.format, x.data.v, x.data.n, x.data.hasPositions], [true, 'alkyon-sect-backup', 1, 2, true]); const txt = JSON.stringify(x.data);
  assert.ok(Math.abs(x.data.events[0].pos.lat - 34.6) < 0.01 && x.data.events[0].track.length > 100, 'έχει θέση και ίχνος'); assert.ok(!txt.includes('"uid"') && !txt.includes('u1'), 'χωρίς ταυτότητα λογαριασμού');
  assert.deepEqual((await mkS(st, '').exportFull()).why, ['no-user']); assert.deepEqual((await mkS(E.memStore()).exportFull()).why, ['not-open']);
  const st2 = E.memStore(), S2 = mkS(st2, 'u9'); await S2.open(); const bad = JSON.parse(txt); bad.events.push({ v: 1, id: 'zz', kind: 'fish', t: 5 }, { v: 2, id: 'abc-123456', kind: 'fish', t: 5 }, { v: 1, id: 'abc-123456', kind: 'jump', t: 5 }, null);
  bad.events[1].uid = 'someone'; bad.events[1].note = 'Κάβο Γκρέκο'; bad.events[1].rig = { kind: 'slow', w: 150, name: 'x' }; bad.events[1].pos = { lat: 999, lon: 0 }; bad.events[1].track = [[0, 0, 0, 5, 0]]; bad.events[1].sp = 'Ελεύθερο';
  let r = await S2.importFull(JSON.stringify(bad), { now: NOW }); assert.deepEqual([r.ok, r.added, r.skipped, r.bad], [true, 2, 0, 4]); assert.equal(S2.count(), 2);
  const g1 = await S2.get(d.id), g2 = await S2.get(f.id); assert.deepEqual([g1.uid, g1.kind, g1.z, g1.cast, g1.partial, g1.rig], ['u9', 'drop', 63.4, d.cast, true, { kind: 'slow', w: 150 }]); assert.ok(g1.pos && g1.track.length > 100);
  assert.deepEqual([g2.uid, g2.kg, g2.rod, g2.pos, g2.track, g2.note, g2.sp, g2.rig, g2.castDt], ['u9', 2.4, 2, null, null, undefined, undefined, { kind: 'slow', w: 150 }, undefined], 'άκυρη θέση → χωρίς θέση και χωρίς ίχνος· ελεύθερο κείμενο δεν περνά');
  r = await S2.importFull(bad, { now: NOW }); assert.deepEqual([r.added, r.skipped, r.bad], [0, 2, 4], 'δεύτερη φορά: τίποτα δεν πατιέται'); await S2.patch(f.id, { kg: 9 }); await S2.importFull(bad, { now: NOW }); assert.equal((await S2.get(f.id)).kg, 9);
  const S3 = mkS(st2, 'u1'); await S3.open(); r = await S3.importFull(bad, { now: NOW }); assert.deepEqual([r.added, r.skipped], [0, 2], 'εγγραφή άλλου λογαριασμού με το ίδιο id δεν πατιέται'); assert.equal(S3.count(), 0);
  for (const junk of [null, 'όχι json', { format: 'alkyon-sect-events', v: 1, events: [] }, { format: 'alkyon-sect-backup', v: 2, events: [] }, { format: 'alkyon-sect-backup', v: 1 }]) assert.deepEqual((await S2.importFull(junk, { now: NOW })).why, ['bad-file']);
});
test('Γ · επαναφορά: ποτέ δεν σβήνει υπάρχον συμβάν, αρνείται ό,τι δεν χωρά, προεπισκόπηση χωρίς εγγραφή, και το αντίγραφο λέει πόσα του λείπουν', async () => {
  const mk = (t, kind, id) => ({ v: 1, id: id + '-aaaaaa', kind, t, sess: 'trip1', pos: { lat: 34.6, lon: 33 } }), file = (ev, x) => Object.assign({ format: 'alkyon-sect-backup', v: 1, n: ev.length, events: ev }, x || {});
  const st = E.memStore(), S = mkS(st, 'u1', { maxEvents: 5, maxKey: 3 }); await S.open(); let r = await S.importFull(file([mk(10, 'fish', 'a'), mk(20, 'fish', 'b'), mk(30, 'drop', 'c'), mk(40, 'drop', 'd'), mk(50, 'up', 'e')]), { now: NOW });
  assert.deepEqual([r.ok, r.added, r.over, r.dropped, S.count()], [true, 5, 0, 0, 5]);
  r = await S.importFull(file([mk(9e11, 'fish', 'f'), mk(9e11 + 1, 'drop', 'g'), mk(1, 'up', 'h')]), { now: NOW }); assert.deepEqual([r.added, r.over, r.dropped, S.count()], [0, 3, 0, 5], 'γεμάτο: νεότερα ή παλαιότερα του αρχείου, τίποτα δικό του δεν φεύγει');
  for (const id of ['a', 'b', 'c', 'd', 'e']) assert.ok(await S.get(id + '-aaaaaa'), id);
  await S.remove('a-aaaaaa'); await S.remove('c-aaaaaa'); r = await S.importFull(file([mk(100, 'fish', 'i'), mk(200, 'fish', 'j'), mk(300, 'bite', 'k'), mk(150, 'up', 'l')]), { dry: true, now: NOW });
  assert.deepEqual([r.dry, r.added, r.over, S.count(), await S.get('k-aaaaaa')], [true, 2, 2, 3, null], 'προεπισκόπηση: μετρά, δεν γράφει');
  r = await S.importFull(file([mk(100, 'fish', 'i'), mk(200, 'fish', 'j'), mk(300, 'bite', 'k'), mk(150, 'up', 'l')]), { now: NOW }); assert.deepEqual([r.added, r.over, S.count()], [2, 2, 5], 'χώρος 2: μπαίνουν τα νεότερα'); assert.ok(await S.get('k-aaaaaa') && await S.get('j-aaaaaa') && !(await S.get('i-aaaaaa')));
  assert.deepEqual((await S.importFull(file([1, 2, 3, 4, 5, 6].map((i) => mk(i, 'up', 'z' + i))), { now: NOW })).why, ['too-big'], 'πάνω από το όριο πλήθους: άρνηση πριν γραφτεί κάτι'); assert.equal(S.count(), 5);
  const S2 = mkS(E.memStore(), 'u1'); await S2.open();
  r = await S2.importFull(file([mk(5, ['fish'], 'a'), mk(1e300, 'fish', 'b'), mk(4e12 + 1, 'fish', 'c'), mk(-1, 'fish', 'd'), Object.assign(mk(5, 'fish', 'e'), { v: 0.5 }), Object.assign(mk(5, 'fish', 'f'), { v: -1 }),
    Object.assign(mk(6, 'fish', 'g'), { app: '<img src=x onerror=1>', phase: ['fall'], mode: ['drift'], zSrc: ['chart'], z: 40, drift: { state: ['ok'] } }), mk(7, 'fish', 'g')], { n: 99 }), { now: NOW });
  assert.deepEqual([r.ok, r.added, r.bad, r.skipped, r.why], [true, 1, 6, 1, ['n-mismatch']], 'πίνακας αντί για λέξη, t εκτός ορίων, έκδοση δεκαδική ή αρνητική → άκυρα· διπλό id μέσα στο αρχείο → μία φορά· άλλο πλήθος από το δηλωμένο → σημάδι');
  const g = await S2.get('g-aaaaaa'); assert.deepEqual([g.app, g.phase, g.mode, g.zSrc, g.drift, g.z], ['', undefined, undefined, undefined, undefined, 40], 'ελεύθερο κείμενο στο app και πίνακες αντί για λέξεις δεν περνούν');
  assert.deepEqual((await S2.importFull(file([]))).why, ['no-now'], 'χωρίς «τώρα» δεν γίνεται επαναφορά');
  r = await S2.importFull(file([mk(NOW + 864e5 + 1, 'fish', 'fut'), mk(NOW + 3600e3, 'fish', 'soon'), Object.assign(mk(50, 'drop', 'oc'), { cast: 'evil.x' })], { n: '3' }), { now: NOW }); assert.deepEqual([r.added, r.bad, r.why, (await S2.get('oc-aaaaaa')).cast], [2, 1, ['n-mismatch'], null], 'πάνω από μία μέρα στο μέλλον → άκυρο· ριξιά άλλης εξόδου δεν περνά· πλήθος ως κείμενο → σημάδι');
  for (const bad of [file([], { v: 0.5 }), file([], { v: -1 }), file([], { v: 0 }), []]) assert.deepEqual((await S2.importFull(bad, { now: NOW })).why, ['bad-file']);
  assert.deepEqual((await S2.add({ kind: 'fish', t: 1e300 })).why, ['no-now']); assert.deepEqual((await S2.add({ kind: ['fish'], t: 5 })).why, ['bad-kind']);
  /* ριξιές: «Έριξα» της ίδιας εξόδου που ήρθε από αντίγραφο συνεχίζει στο ίδιο στιγμιότυπο, όπως μετά από επανεκκίνηση */
  const S3 = mkS(E.memStore(), 'u1'); await S3.open(); await S3.importFull(file([Object.assign(mk(1000, 'drop', 'q'), { cast: 'trip1.abcdef' })]), { now: NOW }); const f3 = await S3.add({ kind: 'fish', t: 31000 }); assert.deepEqual([f3.cast, (await S3.get(f3.id)).castDt], ['trip1.abcdef', 30000]);
  /* γεμάτη βάση με νεότερα συμβάντα: το νέο συμβάν ΜΕΝΕΙ (φεύγει το παλαιότερο άλλο), το add δεν λέει «εντάξει» για κάτι που χάθηκε */
  const S8 = mkS(E.memStore(), 'u1', { maxEvents: 3, maxKey: 3 }); await S8.open(); await S8.importFull(file([mk(9e11, 'fish', 'a'), mk(9e11 + 1, 'fish', 'b'), mk(9e11 + 2, 'fish', 'c')]), { now: NOW }); const f8 = await S8.add({ kind: 'fish', t: 5e11 });
  assert.deepEqual([f8.ok, f8.dropped, !!(await S8.get(f8.id)), await S8.get('a-aaaaaa'), S8.count()], [true, 1, true, null, 3]);
  /* αντίγραφο με ελλείψεις: δεν λέει «εντάξει» */
  const st4 = E.memStore(), S4 = mkS(st4, 'u1'); await S4.open(); await S4.importFull(file([mk(10, 'fish', 'a'), mk(20, 'fish', 'b'), mk(30, 'fish', 'c')]), { now: NOW }); let x = await S4.exportFull(); assert.deepEqual([x.ok, x.missed, x.data.n, x.data.t0, x.data.t1], [true, 0, 3, 10, 30]);
  const get0 = st4.get; st4.get = (k) => k === 'ev:b-aaaaaa' ? Promise.reject(new Error('io')) : get0(k); x = await S4.exportFull(); assert.deepEqual([x.ok, x.why, x.missed, x.data.n], [false, ['missed'], 1, 2], 'εγγραφή που δεν διαβάστηκε μετριέται'); st4.get = get0;
  st4._raw['ev:new-bbbbbb'] = { v: 9, id: 'new-bbbbbb', uid: 'u1', kind: 'fish', t: 5 }; const S5 = mkS(st4, 'u1'); await S5.open(); x = await S5.exportFull(); assert.deepEqual([x.ok, x.missed, x.data.n], [false, 1, 3], 'δική του εγγραφή νεότερου σχήματος: λείπει και το λέει');
  /* η αποθήκη πετά σύγχρονα ή αρνείται: μετριέται ως failed, η υπόλοιπη επαναφορά συνεχίζει, η επανάληψη συμπληρώνει */
  const st6 = E.memStore(), S6 = mkS(st6, 'u1'); await S6.open(); const put0 = st6.put; st6.put = (k, v) => { if (k === 'ev:b-aaaaaa') throw new Error('sync'); return put0(k, v); };
  r = await S6.importFull(file([mk(10, 'fish', 'a'), mk(20, 'fish', 'b'), mk(30, 'fish', 'c')]), { now: NOW }); assert.deepEqual([r.ok, r.added, r.failed, r.bad, r.why], [false, 2, 1, 0, ['store']]); st6.put = put0; r = await S6.importFull(file([mk(10, 'fish', 'a'), mk(20, 'fish', 'b'), mk(30, 'fish', 'c')]), { now: NOW }); assert.deepEqual([r.ok, r.added, r.skipped], [true, 1, 2]);
  /* αλλαγή λογαριασμού ενώ τρέχει: σταματά, τίποτα δεν γράφεται στον νέο ούτε βγαίνει του παλιού */
  let who = 'u1'; const st7 = E.memStore(), S7 = E.make({ store: st7, uid: () => who, sess: 'trip1', app: '1.0' }); await S7.open(); await S7.importFull(file([mk(10, 'fish', 'a')]), { now: NOW });
  let p = S7.importFull(file([mk(20, 'fish', 'b'), mk(30, 'fish', 'c')]), { now: NOW }); who = 'u2'; r = await p; assert.deepEqual([r.ok, r.added, r.why], [false, 0, ['user-changed']]); assert.equal(Object.keys(st7._raw).length, 1);
  who = 'u1'; p = S7.exportFull(); who = 'u2'; x = await p; assert.deepEqual([x.ok, x.why, x.data], [false, ['user-changed'], null]); assert.equal(S7.hidden(), 1); who = 'u1'; assert.equal(S7.hidden(), 0);
});
test('Γ · αραίωση ίχνους: κρατά πρώτη, τελευταία, το στίγμα του συμβάντος και τα σημάδια κενού', () => {
  const R0 = []; for (let i = -300; i <= 300; i++) R0.push([i * 10, i, 0, 5, i === 77 || i === -250 ? 1 : 0]); const o = E.thin(R0, 100); assert.ok(o.length <= 100 && o.length >= 95, String(o.length));
  assert.deepEqual([o[0][0], o[o.length - 1][0]], [-3000, 3000]); assert.ok(o.some((r) => r[0] === 0)); assert.equal(o.filter((r) => r[4]).length, 2); assert.equal(E.thin(R0.slice(0, 50), 100).length, 50);
  for (let i = 1; i < o.length; i++) assert.ok(o[i][0] > o[i - 1][0], 'η σειρά μένει');
  const R1 = []; for (let i = -500; i < 500; i++) R1.push([i * 10, i, 0, 5, i % 2 ? 1 : 0]); const o1 = E.thin(R1, 240); assert.equal(o1.length, 240, 'πάρα πολλά κενά: σκληρό όριο'); assert.deepEqual([o1[0][0], o1[239][0]], [-5000, 4990]); assert.ok(o1.some((r) => r[0] === 0));
});
test('φρουροί: τα νέα αρχεία δεν έχουν δίκτυο, συγχρονισμό, ρολόι ή DOM, και δεν φορτώνονται ακόμη από την εφαρμογή', () => {
  for (const f of ['sectgrid.js', 'sectev.js']) { const s = fs.readFileSync(path.join(ROOT, 'v4', f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const re of [/\bfetch\s*\(/, /XMLHttpRequest/, /\bcloud\b/, /B\.store/, /Date\.now/, /new Date/, /document\./, /localStorage/, /indexedDB/, /navigator\./, /console\./]) assert.ok(!re.test(s), f + ' περιέχει ' + re); }
  for (const f of ['v4/sw.js', 'v4/lazy.js', 'v4/index.html', 'v4/section.js', 'v4/store.js']) { const p = path.join(ROOT, f); if (fs.existsSync(p)) assert.ok(!/sectgrid|sectev/.test(fs.readFileSync(p, 'utf8')), f); }
});
