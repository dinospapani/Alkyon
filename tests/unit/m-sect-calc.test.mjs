/* m-sect-calc (24/12/2026): υπολογισμοί της νέας Τομής βυθού χωρίς οθόνη (brief m-sect-core, Βήμα 3· Dinos 24/12 22:17 «Ναι» στο σχέδιο v3).
   Βύθιση ανά αρματωσιά, ποιο ντριφτ ισχύει, προσωρινό βέλος, αφετηρία, «ρίξε τώρα», δέσμη βυθομέτρου. Οι αριθμοί είναι υποθέσεις (sectcfg.js). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { ROOT } from './harness.mjs';
import { synth } from '../../tools/sect-replay.mjs';
const require = createRequire(import.meta.url);
const R = (f) => require(path.join(ROOT, 'v4', f));
const G = R('sectgeo.js'), T = R('sectrack.js'), CFG = R('sectcfg.js'), D = R('sectdrift.js'), K = R('sectcalc.js'), S = R('sectsnd.js');
const ctx = { window: {}, Math }; vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(ROOT, 'v4/castsim.js'), 'utf8'), ctx);
const cast = ctx.window.AlkyonCast, C = K.make({ cast }), c = CFG.calc;
const near = (a, b, e = 0.06) => assert.ok(Math.abs(a - b) <= e, a + ' ≠ ' + b);
const HOME = { lat: 34.6, lon: 33 };
/* ψεύτικη έξοδος του εκτιμητή, στον χρόνο των στιγμάτων (ms) */
const g = (t, o = {}) => ({ state: 'stable', kn: 0.8, dir: 135, dirErr: 6, knErr: 0.1, winSec: 200, distM: 80, why: [], raw: null, motor: false, mode: 'free', t, ageMs: 0, cfgV: 1, ...o });
const est = (t, o = {}) => g(t, { state: 'estimating', kn: null, dir: null, dirErr: null, why: ['hold'], raw: { kn: 0.8, dir: 135, dirErr: 10, rel: 0.2, rms: 3, acc: 4 }, distM: 40, ...o });
/* ένα ολόκληρο ντριφτ «σταθερό» για sec δευτερόλεπτα από το t0 (ένα χτύπο ανά δευτερόλεπτο) */
function feed(L, t0, sec, o = {}, p = HOME) { for (let s = 0; s <= sec; s++) L.note(g(t0 + s * 1000, o), p); return t0 + sec * 1000; }
const MIN = 60000;

test('ρυθμίσεις: κάθε νέος αριθμός είναι δηλωμένος ως υπόθεση· δική τους έκδοση, η έκδοση του ντριφτ δεν άλλαξε', () => {
  assert.equal(CFG.v, 1, 'το v είναι του ντριφτ: το cfgV του εκτιμητή μένει ίδιο'); assert.ok(Number.isInteger(CFG.calcV) && CFG.calcV >= 1);
  for (const b of ['calc', 'beam']) for (const k of Object.keys(CFG[b])) { assert.equal(typeof CFG[b][k], 'number', k); assert.equal(CFG.src[b + '.' + k], 'assume', k); assert.ok(Object.isFrozen(CFG[b])); }
  assert.equal(D.estimator().get(0).cfgV, 1);
  assert.equal(c.leadOn, 0, 'η προπορεία σε μέτρα είναι κλειστή'); assert.ok(c.startMinM === 25 && c.startMaxM === 150 && c.prevMaxMin === 40 && c.confMaxMin === 20);
  const k2 = K.make({ cast, leadOn: 1, startMaxM: 'x', zzz: 3, waitConfSec: -5 }).cfg; assert.equal(k2.leadOn, 1); assert.equal(k2.startMaxM, 150); assert.equal(k2.zzz, undefined); assert.equal(k2.waitConfSec, 25);
  k2.startMaxM = 1; assert.equal(K.make({ cast }).cfg.startMaxM, 150);
});

/* ---------- βύθιση ---------- */
test('βύθιση από πίνακα: ο χρόνος του castsim, εύρος −15 / +40 %, ετικέτα table· αλλάζει όταν αλλάζει ο πίνακας που δίνεται', () => {
  const s = C.sink({ rig: { kind: 'slow', w: 150 }, depthM: 60 }); assert.equal(s.ok, true); assert.equal(s.src, 'table');
  near(s.sec, cast.sinkTime('slow', 60), 0.06); near(s.lo, s.sec * 0.85, 0.1); near(s.hi, s.sec * 1.4, 0.1); assert.equal(s.in.key, 'slow|150'); assert.equal(s.calcV, CFG.calcV);
  const fake = { KIND: { slow: [1, 1, 2] }, sinkTime: (k, z) => z / 2 }; near(K.make({ cast: fake }).sink({ rig: { kind: 'slow', w: 150 }, depthM: 60 }).sec, 30);
  const src = fs.readFileSync(path.join(ROOT, 'v4/sectcalc.js'), 'utf8'); assert.ok(!/KIND\s*=|sinker:\s*\[/.test(src), 'κανένας αριθμός του castsim αντιγραμμένος');
});
test('βύθιση: άγνωστο είδος, το γενικό «other», είδος που δεν βυθίζεται, χωρίς πίνακα → κανένας αριθμός', () => {
  const why = (rig, K2 = C) => { const s = K2.sink({ rig, depthM: 60 }); assert.equal(s.ok, false); assert.equal(s.sec, null); assert.equal(s.lo, null); assert.equal(s.hi, null); return s.why[0]; };
  assert.equal(why({ kind: 'sabiki', w: 40 }), 'unknown-kind'); assert.equal(why({ kind: 'other', w: 40 }), 'unknown-kind'); assert.equal(why({ kind: 'constructor', w: 40 }), 'unknown-kind'); assert.equal(why({ kind: 7, w: 40 }), 'unknown-kind');
  assert.equal(why({ kind: 'popper', w: 40 }), 'no-sink'); assert.equal(why({ kind: 'jerk', w: 20 }), 'no-sink', '0,1 m/s θα έδινε 600 s στα 60 m');
  assert.equal(why({ kind: 'slow', w: 150 }, K.make({})), 'no-table'); assert.equal(why({ kind: 'slow', w: 150 }, K.make({ cast: { KIND: { slow: 1 }, sinkTime: () => { throw new Error('x'); } } })), 'no-table');
  for (const z of [0, -5, NaN, Infinity, null, '60']) assert.equal(C.sink({ rig: { kind: 'slow', w: 150 }, depthM: z }).why[0], 'bad-input', String(z));
  assert.equal(C.sink({ depthM: 60 }).why[0], 'bad-input'); assert.equal(C.sink().why[0], 'bad-input');
});
test('δική μου βύθιση: 1–2 μετρήσεις = απλή αναλογία ±25 %· άκυρες και ξένες μετρήσεις αγνοούνται· άγνωστο είδος δουλεύει με δική μου μέτρηση', () => {
  const rig = { kind: 'slow', w: 150 };
  let s = C.sink({ rig, depthM: 48, meas: [{ z: 40, sec: 50 }] }); assert.equal(s.src, 'mine'); near(s.sec, 60); near(s.lo, 45, 0.06); near(s.hi, 75, 0.06); assert.equal(s.n, 1); assert.equal(s.fit, false);
  s = C.sink({ rig, depthM: 60, meas: [{ z: 40, sec: 50 }, { z: 80, sec: 90 }] }); near(s.sec, 60 * 140 / 120); assert.equal(s.fit, false, 'δύο σημεία δεν ορίζουν καθυστέρηση εισόδου');
  s = C.sink({ rig, depthM: 60, meas: [{ z: 40, sec: 50 }, { z: 40, sec: 5 }, { z: 40, sec: 400 }, { z: -1, sec: 9 }, { z: 40, sec: 20, key: 'jig|200' }, null] }); assert.equal(s.n, 1, 'έξω από 0,2–3 m/s ή άλλης αρματωσιάς: εκτός'); near(s.sec, 75);
  s = C.sink({ rig, depthM: 60, meas: [{ z: 40, sec: 5 }] }); assert.equal(s.src, 'table', 'καμία έγκυρη μέτρηση → πίνακας');
  s = C.sink({ rig: { kind: 'sabiki', w: 40 }, depthM: 30, meas: [{ z: 30, sec: 40 }] }); assert.equal(s.ok, true); near(s.sec, 40);
  assert.equal(C.rigKey({ id: 'tk9', kind: 'slow', w: 150 }), 'id:tk9'); assert.equal(C.rigKey({ kind: 'sinker', w: 3.5 }), 'sinker|3.5'); assert.equal(C.rigKey({ kind: 'jig', w: 28.3495 }), 'jig|28.3'); assert.equal(C.rigKey({ kind: 'jig' }), null);
});
test('δική μου βύθιση: ευθεία με καθυστέρηση μόνο με 3+ μετρήσεις σε αρκετά διαφορετικά βάθη και λογικό αποτέλεσμα· εύρος 3–4 ±20 %, 5+ από τα υπόλοιπα', () => {
  const rig = { kind: 'slow', w: 150 }, line = (z) => 4 + z / 1.0;
  let s = C.sink({ rig, depthM: 70, meas: [40, 60, 80].map((z) => ({ z, sec: line(z) })) }); assert.equal(s.fit, true); near(s.sec, 74); near(s.lo, 74 * 0.8, 0.06); near(s.hi, 74 * 1.2, 0.06);
  s = C.sink({ rig, depthM: 70, meas: [50, 52, 55].map((z) => ({ z, sec: line(z) })) }); assert.equal(s.fit, false, 'βάθη πολύ κοντά (λόγος < 1,4)');
  s = C.sink({ rig, depthM: 70, meas: [{ z: 40, sec: 70 }, { z: 60, sec: 80 }, { z: 80, sec: 90 }] }); assert.equal(s.fit, false, 'καθυστέρηση εισόδου 50 s: πίσω στην αναλογία'); near(s.sec, 70 * 240 / 180);
  s = C.sink({ rig, depthM: 70, meas: [{ z: 40, sec: 60 }, { z: 60, sec: 55 }, { z: 80, sec: 50 }] }); assert.equal(s.fit, false, 'αρνητική κλίση');
  s = C.sink({ rig, depthM: 70, meas: [40, 50, 60, 70, 80, 90].map((z) => ({ z, sec: line(z) })) }); assert.equal(s.fit, true); near(s.lo, 74 * 0.9, 0.06); near(s.hi, 74 * 1.1, 0.06);
  s = C.sink({ rig, depthM: 70, meas: [40, 50, 60, 70, 80, 90].map((z, i) => ({ z, sec: line(z) * (i % 2 ? 1.3 : 0.7) })) }); assert.ok(s.hi / s.sec <= 1.251 && s.hi / s.sec > 1.1, 'σκόρπιες μετρήσεις: φαρδύτερο, ως ±25 %');
});
test('δική μου βύθιση: ως 1,25 × το πιο βαθύ μετρημένο· πιο βαθιά «mine-far» με το φαρδύ εύρος του πίνακα', () => {
  const rig = { kind: 'slow', w: 150 }, meas = [{ z: 40, sec: 50 }];
  assert.equal(C.sink({ rig, depthM: 50, meas }).src, 'mine'); assert.equal(C.sink({ rig, depthM: 32, meas }).src, 'mine'); assert.equal(C.sink({ rig, depthM: 31, meas }).src, 'mine-far', 'και πολύ πιο ρηχά από όσο μετρήθηκε');
  assert.equal(C.sink({ rig, depthM: 50 }).kindOnly, true, 'ο πίνακας δεν ξέρει βάρος'); assert.equal(C.sink({ rig: { kind: 'slow', w: 40 }, depthM: 50 }).sec, C.sink({ rig: { kind: 'slow', w: 300 }, depthM: 50 }).sec); assert.equal(C.sink({ rig, depthM: 50, meas }).kindOnly, false); const f = C.sink({ rig, depthM: 50.5, meas }); assert.equal(f.src, 'mine-far'); near(f.lo, f.sec * 0.85, 0.1); near(f.hi, f.sec * 1.4, 0.1);
});

/* ---------- προσωρινό βέλος ---------- */
test('προσωρινό βέλος: μόνο κατεύθυνση και κώνος, ποτέ ταχύτητα· μισό άνοιγμα 2 × αβεβαιότητα, ελάχιστο 30°, πάνω από 50° κανένα βέλος', () => {
  let a = C.tempArrow(est(1000)); assert.deepEqual([a.ok, a.dir, a.halfDeg], [true, 135, 30]); assert.ok(!('kn' in a));
  assert.equal(C.tempArrow(est(1000, { raw: { kn: 0.8, dir: 350, dirErr: 22 } })).halfDeg, 44);
  assert.equal(C.tempArrow(est(1000, { raw: { kn: 0.8, dir: 350, dirErr: 25 } })).halfDeg, 50);
  a = C.tempArrow(est(1000, { raw: { kn: 0.8, dir: 350, dirErr: 25.5 } })); assert.deepEqual([a.ok, a.why[0], a.dir, a.halfDeg], [false, 'wide', null, null], '51°: κανένα βέλος, όχι στενότερος κώνος');
});
test('προσωρινό βέλος: όχι σε ακίνητη / αργή βάρκα, θορυβώδες GPS, μοτέρ, άγκυρα, «σταθερό», χαμένα στίγματα, ή χωρίς τωρινό χρόνο', () => {
  const no = (o, w) => { const a = C.tempArrow(o); assert.equal(a.ok, false, w); assert.equal(a.why[0], w); };
  no(est(1, { distM: 24 }), 'small'); no(est(1, { raw: { kn: 0.29, dir: 10, dirErr: 5 } }), 'small');
  for (const w of ['slow', 'fast', 'regain', 'noise']) no(est(1, { why: ['small', w] }), w);
  no(est(1, { motor: true }), 'mode'); for (const m of ['motor', 'gear', 'anchor']) no(est(1, { mode: m }), 'mode'); assert.equal(C.tempArrow(est(1, { mode: 'drogue' })).ok, true);
  no(g(1), 'no-raw'); no(est(1, { state: 'settling' }), 'no-raw'); no(est(1, { state: 'lost' }), 'no-raw'); no(est(1, { raw: { kn: 0.8, dir: null, dirErr: 5 } }), 'no-raw');
  no(est(1, { ageMs: null }), 'no-now'); no(g(null, { state: 'none', ageMs: null }), 'nofix'); no(null, 'bad-input');
});

/* ---------- ημερολόγιο και ποιο ντριφτ ισχύει ---------- */
test('χωρίς τωρινό χρόνο καμία έξοδος: μπαγιάτικο «σταθερό» δεν περνά ποτέ ως ζωντανό', () => {
  const E = D.estimator(), L = C.driftLog(); const f = synth({ legs: [{ sec: 300, kn: 1, dir: 90 }], seed: 2 }), fx = T.replay(f, { ...HOME, t: 5e6 }); for (const x of fx) E.push(x);
  const stale = E.get(); assert.equal(stale.state, 'stable'); assert.equal(stale.ageMs, null);
  assert.equal(L.note(stale, HOME).why[0], 'no-now'); assert.equal(C.pickDrift(L, stale, HOME).why[0], 'no-now'); assert.equal(C.tempArrow(stale).why[0], 'no-now');
  const lost = E.get(fx[fx.length - 1].t + 60000); assert.equal(lost.state, 'lost'); assert.equal(C.pickDrift(L, lost, HOME).why[0], 'lost');
});
test('ζωντανό «σταθερό» → live· μία μόνο μέτρηση = single· χωρίς καμία μέτρηση «θέλει ντριφτ»', () => {
  const L = C.driftLog(); let d = C.pickDrift(L, est(1000), HOME); assert.deepEqual([d.ok, d.why[0], d.kn, d.dir], [false, 'need-drift', null, null]);
  const t = feed(L, 0, 150); d = C.pickDrift(L, g(t), HOME); assert.deepEqual([d.ok, d.src, d.trust, d.kn, d.dir, d.dirErr, d.ageMin, d.n], [true, 'live', 'single', 0.8, 135, 6, 0, 1]);
  assert.equal(C.pickDrift(L, g(t, { motor: true }), HOME).why[0], 'mode'); assert.equal(C.pickDrift(L, g(t, { mode: 'anchor' }), HOME).why[0], 'mode');
});
test('προηγούμενο ντριφτ: χρησιμοποιείται όσο το νέο υπολογίζει, με ηλικία και αβεβαιότητα που μεγαλώνει 0,5° το λεπτό', () => {
  const L = C.driftLog(); let t = feed(L, 0, 150); L.next(null, g(t), HOME);
  let d = C.pickDrift(L, est(t + 10 * MIN, { raw: null }), HOME); assert.deepEqual([d.src, d.trust, d.kn, d.dir, d.ageMin, d.dirErr, d.n], ['prev', 'single', 0.8, 135, 10, 11, 1]);
  assert.equal(C.pickDrift(L, est(t + 40 * MIN, { raw: null }), HOME).ok, true, 'ακριβώς 40 λεπτά'); assert.equal(C.pickDrift(L, est(t + 40 * MIN + 1000, { raw: null }), HOME).why[0], 'need-drift');
  assert.equal(C.pickDrift(L, est(t - 5000, { raw: null }), HOME).why[0], 'need-drift', 'αρνητική ηλικία (άλμα ρολογιού): απορρίπτεται');
  const far = (m) => G.dest(HOME.lat, HOME.lon, 20, m); assert.equal(C.pickDrift(L, est(t + MIN, { raw: null }), far(499)).ok, true); assert.equal(C.pickDrift(L, est(t + MIN, { raw: null }), far(501)).why[0], 'need-drift');
  assert.equal(C.pickDrift(L, est(t + MIN, { raw: null }), null).why[0], 'need-drift', 'χωρίς θέση δεν αποδεικνύεται ότι είσαι κοντά');
  assert.equal(C.pickDrift(L, est(t + MIN, { raw: null, mode: 'drogue' }), HOME).why[0], 'need-drift', 'άλλος τρόπος');
  assert.equal(C.pickDrift(L, est(t + MIN, { raw: null, state: 'lost' }), HOME).why[0], 'lost', 'χαμένα στίγματα: ποτέ αυτόματα το προηγούμενο');
});
test('μέτρηση κάτω από 60 s «σταθερό» δεν κρατιέται· 60–119 s χρησιμοποιείται αλλά δεν επιβεβαιώνει· κάθε έξοδος από «σταθερό» μηδενίζει τη διάρκεια', () => {
  let L = C.driftLog(), t = feed(L, 0, 59); L.next(null, g(t), HOME); assert.equal(L.list().length, 0);
  L = C.driftLog(); t = feed(L, 0, 100); L.next(null, g(t), HOME); t = feed(L, t + 60000, 100, { dir: 140 }); L.next(null, g(t), HOME); assert.equal(L.list().length, 2);
  assert.equal(C.pickDrift(L, est(t + MIN, { raw: null }), HOME).trust, 'single', 'δύο μετρήσεις των 100 s δεν επιβεβαιώνουν');
  L = C.driftLog(); t = feed(L, 0, 130); L.next(null, g(t), HOME); t = feed(L, t + MIN, 100); L.next(null, g(t), HOME); assert.equal(C.pickDrift(L, est(t + MIN, { raw: null }), HOME).trust, 'single', 'καλή παλιά + νεότερη των 100 s: όχι');
  L = C.driftLog(); t = feed(L, 0, 100); L.next(null, g(t), HOME); t = feed(L, t + MIN, 130); L.next(null, g(t), HOME); assert.equal(C.pickDrift(L, est(t + MIN, { raw: null }), HOME).trust, 'single', 'νεότερη καλή + παλιά των 100 s: όχι');
  L = C.driftLog(); t = feed(L, 0, 100); L.note(est(t + 500), null); assert.deepEqual(L.dump().cur.meas.pos, HOME); L = C.driftLog(); for (let s = 0; s <= 100; s++) L.note(g(s * 1000), s === 100 ? null : HOME); assert.deepEqual(L.dump().cur.meas.pos, HOME, 'ένας χτύπος χωρίς θέση δεν αχρηστεύει τη μέτρηση');
  L = C.driftLog(); t = feed(L, 0, 100); L.note(est(t + 1000), HOME); t = feed(L, t + 2000, 100); assert.equal(L.dump().cur.meas.sec, 100, 'δύο κομμάτια των 100 s δεν γίνονται 200');
  L = C.driftLog(); for (let s = 0; s <= 100; s += 20) L.note(g(s * 1000), HOME); assert.equal(L.dump().cur.meas, null, 'χτύποι πιο αραιοί από το όριο «χάθηκαν» δεν αθροίζονται');
});
test('επιβεβαιωμένο: δύο καλές μετρήσεις από ΔΙΑΦΟΡΕΤΙΚΑ ντριφτ που συμφωνούν (διαφορά + μισή συνδυασμένη αβεβαιότητα ≤ 25°, λόγος ≤ 1,5), η νεότερη ≤ 20 λεπτά', () => {
  const two = (o2, gapMin = 2, askMin = 1) => { const L = C.driftLog(); let t = feed(L, 0, 130); L.next(null, g(t), HOME); t = feed(L, t + gapMin * MIN, 130, o2); L.next(null, g(t), HOME); return C.pickDrift(L, est(t + askMin * MIN, { raw: null }), HOME); };
  let d = two({ dir: 150 }); assert.deepEqual([d.src, d.trust, d.dir, d.n], ['prev', 'confirmed', 150, 2]); assert.equal(d.dirErr, 15, 'η διαφορά των δύο μετρήσεων μπαίνει στην αβεβαιότητα');
  assert.equal(two({ dir: 155 }).trust, 'confirmed', '20° + 0,5 × √(6² + 6²) = 24,2'); assert.equal(two({ dir: 156 }).trust, 'single', '21° + 4,2 = 25,2');   /* m-sect-drift-a: ως 24/12 το όριο ήταν 30° χωρίς τον όρο αβεβαιότητας */
  assert.equal(two({ dir: 345 }, 2, 1).trust, 'single'); { const L = C.driftLog(); let t = feed(L, 0, 130, { dir: 350 }); L.next(null, g(t), HOME); t = feed(L, t + MIN, 130, { dir: 10 }); L.next(null, g(t), HOME); assert.equal(C.pickDrift(L, est(t + MIN, { raw: null }), HOME).trust, 'confirmed', '350° και 10° απέχουν 20°'); }
  assert.equal(two({ kn: 1.19 }).trust, 'confirmed', 'λόγος 1,49'); assert.equal(two({ kn: 1.21 }).trust, 'single', 'λόγος 1,51');
  assert.equal(two({}, 2, 19).trust, 'confirmed'); assert.equal(two({}, 2, 21).trust, 'single', '20–40 λεπτά: μόνο για μακριά αφετηρία'); assert.equal(two({}, 2, 39).ok, true); assert.equal(two({}, 2, 41).ok, false);
  { const L = C.driftLog(); let t = feed(L, 0, 130); L.note(est(t + 1000), HOME); t = feed(L, t + 2000, 130); L.next(null, g(t), HOME); assert.equal(C.pickDrift(L, est(t + MIN, { raw: null }), HOME).trust, 'single', 'δύο μετρήσεις του ΙΔΙΟΥ ντριφτ δεν επιβεβαιώνουν'); }
});
test('το ζωντανό επιβεβαιώνει παλιά μέτρηση μόνο αφού μείνει «σταθερό» 120 s· αλλαγή τρόπου ή μοτέρ ανοίγει νέο ντριφτ', () => {
  const L = C.driftLog(); let t = feed(L, 0, 130); L.next(null, g(t), HOME); t = feed(L, t + MIN, 100, { dir: 140 });
  assert.equal(C.pickDrift(L, g(t, { dir: 140 }), HOME).trust, 'single'); t = feed(L, t + 1000, 25, { dir: 140 }); const d = C.pickDrift(L, g(t, { dir: 140 }), HOME); assert.deepEqual([d.src, d.trust, d.dirErr], ['live', 'confirmed', 6]);
  { const O = C.driftLog(); let u = feed(O, 0, 130); O.next(null, g(u), HOME); u = feed(O, u + 25 * MIN, 130); assert.equal(C.pickDrift(O, g(u), HOME).trust, 'confirmed', 'η νεότερη είναι το ζωντανό· η παλιά ως 40 λεπτά');
    assert.equal(C.pickDrift(O, g(u + 10 * MIN), HOME).trust, 'single', 'pick χωρίς note για αυτόν τον χτύπο: το ζωντανό δεν μετρά ως ώριμο');
    const lk = O.next({ target: HOME, sinkSec: 150, sinkHiSec: 175 }, est(u + 1000, { raw: null, state: 'settling' }), HOME).lock; assert.equal(lk.drift.trust, 'confirmed'); const l2 = lk; l2.target.lat = 0; assert.equal(O.lock().target.lat, HOME.lat, 'το κλείδωμα που γυρίζει είναι αντίγραφο'); }
  { const O = C.driftLog(); let u = feed(O, 0, 130, { kn: 1.6 }); const lk = O.next({ target: HOME, sinkSec: 150, sinkHiSec: 175 }, est(u + 1000, { raw: null, state: 'settling' }), HOME).lock; assert.ok(lk.start.warn.includes('bottom-tight'), 'το πάνω άκρο της βύθισης φτάνει και στην κλειδωμένη αφετηρία: ' + lk.start.warn); }
  const M = C.driftLog(); t = feed(M, 0, 130); const s0 = M.seq(); t = feed(M, t + 1000, 130, { mode: 'drogue' }); assert.equal(M.seq(), s0 + 1); assert.equal(M.list().length, 1); assert.equal(M.list()[0].mode, 'free');
  M.note(g(t + 1000, { mode: 'drogue', motor: true, state: 'estimating', kn: null, dir: null }), HOME); assert.equal(M.seq(), s0 + 2); assert.equal(M.list().length, 2);
});
test('διαφωνία: το ζωντανό πρόχειρο ντριφτ απορρίπτει το προηγούμενο μόνο πάνω από max(45°, 2 × αβεβαιότητα) ή λόγο 2,5, για 15 s συνεχώς· μάνδαλο ως το επόμενο «σταθερό»', () => {
  const mk = () => { const L = C.driftLog(); const t = feed(L, 0, 130); L.next(null, g(t), HOME); return [L, t + 5 * MIN]; };
  const run = (raw, secs = 20, o = {}) => { const [L, t] = mk(); let d; for (let s = 0; s <= secs; s++) d = C.pickDrift(L, est(t + s * 1000, { raw, ...o }), HOME); return [d, L, t + secs * 1000]; };
  assert.equal(run({ kn: 0.8, dir: 179, dirErr: 10 })[0].ok, true, '44°'); let [d, L, t] = run({ kn: 0.8, dir: 181, dirErr: 10 }); assert.equal(d.why[0], 'prev-disagree', '46°');
  assert.equal(run({ kn: 0.8, dir: 181, dirErr: 10 }, 14)[0].ok, true, '14 s δεν φτάνουν'); assert.equal(run({ kn: 0.8, dir: 185, dirErr: 26 })[0].ok, true, '50° αλλά αβεβαιότητα 26°');
  assert.equal(run({ kn: 1.9, dir: 135, dirErr: 5 })[0].ok, true, 'λόγος 2,4'); assert.equal(run({ kn: 2.1, dir: 135, dirErr: 5 })[0].why[0], 'prev-disagree', 'λόγος 2,6');
  assert.equal(run({ kn: 0.8, dir: 225, dirErr: 10 }, 20, { distM: 10 })[0].ok, true, 'πρόχειρο ντριφτ κάτω από την πύλη του βέλους δεν απορρίπτει'); assert.equal(run({ kn: 0.8, dir: 225, dirErr: 10 }, 20, { why: ['noise'] })[0].ok, true);
  assert.equal(C.pickDrift(L, est(t + 1000, { raw: { kn: 0.8, dir: 135, dirErr: 5 } }), HOME).why[0], 'prev-disagree', 'το μάνδαλο κρατά ακόμη κι αν ξανασυμφωνήσουν');
  const L2 = C.driftLog(L.dump()); assert.equal(C.pickDrift(L2, est(t + 2000, { raw: null }), HOME).why[0], 'prev-disagree', 'το μάνδαλο επιβιώνει από dump → load');
  let u = feed(L, t + 3000, 50, { dir: 225 }); assert.equal(C.pickDrift(L, g(u, { dir: 225 }), HOME).src, 'live'); assert.equal(L.next({ target: HOME, sinkSec: 60 }, est(u + 1000, { raw: null, state: 'settling' }), HOME).why[0], 'prev-disagree', '50 s «σταθερό» δεν λύνουν το μάνδαλο: το απορριμμένο ντριφτ δεν ξαναχρησιμοποιείται'); assert.equal(L.undo(), true);
  u = feed(L, u + 1000, 15, { dir: 225 }); const nx2 = L.next({ target: HOME, sinkSec: 60 }, est(u + 1000, { raw: null, state: 'settling' }), HOME); assert.deepEqual([nx2.ok, nx2.lock.drift.dir, nx2.lock.start.brg], [true, 225, 45], 'όταν το νέο «σταθερό» γίνει μέτρηση (60 s), το μάνδαλο λύνεται και ισχύει η ΝΕΑ μέτρηση');
  { const [M, t0] = mk(), bad = { kn: 0.8, dir: 225, dirErr: 5 }; C.pickDrift(M, est(t0, { raw: bad }), HOME); assert.equal(C.pickDrift(M, est(t0 + 15000, { raw: bad }), HOME).ok, true, 'δύο χτύποι με κενό 15 s δεν είναι «συνεχώς»');
    C.pickDrift(M, est(t0 + 16000, { raw: bad }), HOME); for (let s = 17; s <= 60; s++) C.pickDrift(M, est(t0 + s * 1000, { raw: null }), HOME); assert.equal(C.pickDrift(M, est(t0 + 61000, { raw: bad }), HOME).ok, true, 'το πρόχειρο ντριφτ χάθηκε ενδιάμεσα: ο μετρητής ξαναρχίζει'); }
  { const [M, t0] = mk(), bad = { kn: 0.8, dir: 225, dirErr: 5 }; for (let s = 0; s <= 20; s++) C.pickDrift(M, est(t0 + s * 1000, { raw: bad }), HOME); const nx = M.next({ target: HOME, sinkSec: 60 }, est(t0 + 21000, { raw: null, state: 'settling' }), HOME);
    assert.deepEqual([nx.ok, nx.why[0], nx.lock.from], [false, 'prev-disagree', null], '«Νέο ντριφτ» πάνω σε απορριμμένο προηγούμενο: καμία αφετηρία από αυτό'); assert.equal(C.pickDrift(M, est(t0 + 22000, { raw: null }), HOME).why[0], 'prev-disagree'); }
  { const [M, t0] = mk(), bad = { kn: 0.8, dir: 225, dirErr: 5 }; for (let s = 0; s <= 10; s++) C.pickDrift(M, est(t0 + s * 1000, { raw: bad }), HOME); M.next(null, est(t0 + 11000), HOME); const M2 = C.driftLog(JSON.stringify(M.dump())); assert.equal(M2.undo(), true);
    assert.equal(M2.dump().dis.since, null, 'ο μετρητής 15 s δεν επιβιώνει από load, ούτε μέσα από την αναίρεση'); assert.equal(C.pickDrift(M2, est(t0 + 10 * MIN, { raw: bad }), HOME).ok, true); }
  { const [M, t0] = mk(), bad = { kn: 0.8, dir: 225, dirErr: 5 }; for (let s = 0; s <= 10; s++) C.pickDrift(M, est(t0 + s * 1000, { raw: bad }), HOME); C.pickDrift(M, est(t0 + 11000, { raw: bad, distM: 5 }), HOME); let x; for (let s = 12; s <= 20; s++) x = C.pickDrift(M, est(t0 + s * 1000, { raw: bad }), HOME); assert.equal(x.ok, true, 'ένας χτύπος κάτω από την πύλη μηδενίζει τον μετρητή');
    M.next(null, est(t0 + 21000), HOME); for (let s = 22; s <= 24; s++) C.pickDrift(M, est(t0 + s * 1000, { raw: null }), HOME); assert.equal(M.undo(), true); assert.equal(C.pickDrift(M, est(t0 + 25000, { raw: bad }), HOME).ok, true, 'η αναίρεση δεν ξαναφέρνει τον μετρητή'); }
  { const [M, t0] = mk(), bad = { kn: 0.8, dir: 225, dirErr: 5 }; M.note(est(t0), HOME); for (let s = 0; s <= 10; s++) C.pickDrift(M, est(t0 + s * 1000, { raw: bad }), HOME); M.note(est(t0 - 60000), HOME); assert.equal(M.dump().dis.since, null, 'το ρολόι πήγε πίσω: ο μετρητής μηδενίζεται'); }
  { const [M, t0] = mk(); for (let s = 0; s <= 10; s++) C.pickDrift(M, est(t0 + s * 1000, { raw: { kn: 0.8, dir: 225, dirErr: 5 } }), HOME); C.pickDrift(M, est(t0 + 11000, { raw: { kn: 0.8, dir: 135, dirErr: 5 } }), HOME);
    let x; for (let s = 12; s <= 22; s++) x = C.pickDrift(M, est(t0 + s * 1000, { raw: { kn: 0.8, dir: 225, dirErr: 5 } }), HOME); assert.equal(x.ok, true, 'ο μετρητής ξαναρχίζει όταν συμφωνήσουν ενδιάμεσα'); }
});
test('ημερολόγιο: αναίρεση του «Νέο ντριφτ», JSON, όριο μνήμης, άλμα ρολογιού, άκυρο αρχείο', () => {
  const L = C.driftLog(); let t = feed(L, 0, 130); const before = JSON.stringify(L.dump()); assert.equal(L.next({ target: HOME, sinkSec: 60 }, g(t), HOME).ok, true); assert.ok(L.lock()); assert.equal(L.seq(), 1);
  assert.equal(L.undo(), true); assert.equal(JSON.stringify(L.dump()), before, 'γυρίζουν πίσω μετρήσεις, αριθμός και κλείδωμα'); assert.equal(L.undo(), false); assert.equal(L.lock(), null);
  const j = JSON.stringify(L.dump()); const L2 = C.driftLog(j); assert.equal(L2.dump().cur.meas.kn, 0.8); assert.equal(L2.dump().cur.run, null, 'το διάστημα «σταθερό» δεν επιβιώνει από κενό');
  for (const bad of ['{', '{"v":2}', 5, { v: 1 }, null]) assert.equal(C.driftLog().load(bad), false, String(bad));
  const W = C.driftLog({ v: 1, seq: 4, done: [null, { seq: 1, mode: 'free', meas: { kn: 'x' } }, { seq: 2, mode: 'free', meas: { kn: 0.8, dir: 135, dirErr: 6, t: 1000, sec: 130, pos: HOME } }], lock: { x: 1 }, cur: { seq: 'a' } });
  assert.equal(W.list().length, 1, 'μισοχαλασμένο αρχείο: ό,τι δεν έχει το σχήμα πετιέται'); assert.equal(W.lock(), null); assert.equal(W.passCheck(g(5000), HOME).why[0], 'no-lock'); assert.equal(C.pickDrift(W, est(MIN, { raw: null }), HOME).src, 'prev');
  const dmp = L.dump(); dmp.done.push('x'); dmp.seq = 99; assert.equal(L.seq(), 0, 'το dump είναι αντίγραφο'); assert.equal(C.pickDrift(undefined, g(1), HOME).why[0], 'bad-input'); assert.equal(C.pickDrift(L, null, HOME).why[0], 'bad-input');
  const B = C.driftLog(); let tt = 0; for (let i = 0; i < 12; i++) { tt = feed(B, tt + MIN, 61); B.next(null, g(tt), HOME); } assert.equal(B.list().length, c.doneKeep);
  const J = C.driftLog(); t = feed(J, 1e6, 130); J.note(g(5000), HOME); assert.equal(J.dump().cur.meas, null, 'το ρολόι πήγε πίσω: η τρέχουσα μέτρηση πετιέται'); assert.equal(J.list().length, 0);
  assert.equal(J.note(null, HOME).why[0], 'bad-input'); assert.equal(J.note(g(null, { state: 'none', ageMs: null }), HOME).why[0], 'nofix');
});

/* ---------- αφετηρία ---------- */
const dr = (o = {}) => ({ ok: true, why: [], src: 'live', trust: 'single', kn: 0.8, dir: 135, dirErr: 6, ageMin: 0, n: 1, ...o });
test('αφετηρία: χωρίς μετρημένο ντριφτ, χωρίς βύθιση ή κάτω από 0,25 kn δεν βγαίνει αριθμός', () => {
  const no = (o, w) => { const s = C.start(o); assert.equal(s.ok, false); assert.equal(s.why[0], w); for (const k of ['m', 'requiredM', 'brg', 'sideM', 'toTargetSec', 'waitSec']) assert.equal(s[k], null, k); };
  no({ sinkSec: 60 }, 'need-drift'); no({ drift: { ok: false, why: ['lost'] }, sinkSec: 60 }, 'lost'); no({ drift: { ok: false, why: ['prev-disagree'] }, sinkSec: 60 }, 'prev-disagree');
  for (const s of [0, -1, NaN, null]) no({ drift: dr(), sinkSec: s }, 'bad-input'); no({ drift: dr({ kn: 0.24 }), sinkSec: 60 }, 'slow'); assert.equal(K.make({ cast, minKn: 0 }).start({ drift: dr({ kn: 0 }), sinkSec: 60 }).why[0], 'slow'); assert.equal(C.start({ drift: dr({ kn: 0.25 }), sinkSec: 60 }).ok, true); no(undefined, 'need-drift');
});
test('αφετηρία χωρίς επιβεβαίωση: αναμονή 30 + max(105, 60 m ÷ ταχύτητα) → 419 / 263 / 176 / 135 s· τύπος L = v × (Τ + βύθιση + 20) + 10', () => {
  for (const [kn, T] of [[0.3, 419], [0.5, 263], [0.8, 176], [1.5, 135], [2.5, 135]]) assert.equal(C.start({ drift: dr({ kn }), sinkSec: 30 }).waitSec, T, String(kn));
  const s = C.start({ drift: dr({ kn: 0.8 }), sinkSec: 67 }), v = G.ms(0.8), T = 30 + 60 / v; near(s.requiredM, v * (T + 67 + 20) + 10, 0.06); assert.equal(s.m, s.requiredM); assert.equal(s.limited, null);
  assert.deepEqual([s.confirm, s.warn, s.label, s.brg, s.shortfallM], ['likely', [], 'first-est', 315, 0]); assert.equal(s.toTargetSec, Math.round(T + 87)); assert.equal(s.waitLeftSec, Math.round(T));
  assert.equal(s.sideM, Math.round(s.m * Math.sin(12 * Math.PI / 180)), 'πλάγια: μήκος × ημ(2 × αβεβαιότητα)'); assert.equal(C.start({ drift: dr({ dirErr: 80 }), sinkSec: 67 }).sideM, Math.round(s.m), 'η γωνία κόβεται στις 90° πριν από το ημίτονο');
  assert.equal(C.start({ drift: dr({ n: 2 }), sinkSec: 67 }).label, 'unconfirmed', 'δύο μετρήσεις που δεν συμφωνούν: μακριά αφετηρία, άλλη ετικέτα');
  assert.equal(C.start({ drift: dr({ dir: 350 }), sinkSec: 67 }).brg, 170); assert.equal(C.start({ drift: dr({ dirErr: -40 }), sinkSec: 67 }).sideM, 0);
});
test('αφετηρία επιβεβαιωμένη: αναμονή 25 s, ετικέτα από την πηγή· ελάχιστο 25 m', () => {
  const s = C.start({ drift: dr({ trust: 'confirmed', src: 'prev', n: 2 }), sinkSec: 67 }); assert.equal(s.waitSec, 25); near(s.m, G.ms(0.8) * 112 + 10, 0.06); assert.deepEqual([s.confirm, s.label, s.warn], ['done', 'prev', []]);
  const lo = C.start({ drift: dr({ trust: 'confirmed', kn: 0.3 }), sinkSec: 30 }); near(lo.requiredM, 21.6, 0.06); assert.deepEqual([lo.m, lo.limited, lo.label], [25, 'min', 'live']);
});
test('χωρίς επιβεβαίωση το πολύ 5 λεπτά ως τον στόχο: 0,3 και 0,5 kn «ίσως θα ξαναελεγχθεί»· κάτω από 130 s αναμονής ποτέ «ίσως»', () => {
  let s = C.start({ drift: dr({ kn: 0.3 }), sinkSec: 67 }); near(s.requiredM, G.ms(0.3) * (419.2 + 87) + 10, 0.2); assert.equal(s.limited, 'time'); near(s.m, G.ms(0.3) * 300 + 10, 0.06); assert.equal(s.toTargetSec, 300);
  assert.deepEqual([s.confirm, s.warn, s.waitLeftSec], ['maybe', ['maybe-no-recheck'], 213]);
  s = C.start({ drift: dr({ kn: 0.5 }), sinkSec: 60 }); assert.deepEqual([s.limited, s.confirm, s.warn, s.waitLeftSec, s.waitSec], ['time', 'maybe', ['maybe-no-recheck'], 220, 263]);
  assert.equal(C.start({ drift: dr({ kn: 0.3, trust: 'confirmed' }), sinkSec: 400 }).limited, null, 'το όριο χρόνου δεν αφορά το επιβεβαιωμένο');
});
test('όριο 150 m: «κόπηκε η αναμονή» όταν χωρά η βύθιση, «δεν πατώνεις» με μέτρα που λείπουν όταν δεν χωρά, «οριακά» όταν χωρά μόνο ο κεντρικός χρόνος', () => {
  let s = C.start({ drift: dr({ kn: 1.5 }), sinkSec: 26 }); assert.equal(s.limited, null); s = C.start({ drift: dr({ kn: 1.5 }), sinkSec: 27 }); assert.deepEqual([s.limited, s.m, s.warn, s.confirm], ['max', 150, ['capped-max', 'maybe-no-recheck'], 'maybe']);
  s = C.start({ drift: dr({ kn: 1.5 }), sinkSec: 100 }); assert.deepEqual([s.limited, s.m, s.warn, s.shortfallM, s.waitLeftSec], ['max', 150, ['capped-max', 'no-recheck'], 0, 61]);
  s = C.start({ drift: dr({ kn: 1.5 }), sinkSec: 162 }); assert.deepEqual([s.limited, s.m, s.warn, s.waitLeftSec], ['max', 150, ['no-bottom', 'capped-max', 'no-recheck'], 0]); near(s.shortfallM, G.ms(1.5) * 182 + 10 - 150, 0.06);
  s = C.start({ drift: dr({ kn: 1.5, trust: 'confirmed' }), sinkSec: 162 }); assert.deepEqual([s.warn, s.confirm], [['no-bottom', 'capped-max'], 'done']);
  s = C.start({ drift: dr({ kn: 1.5, trust: 'confirmed' }), sinkSec: 150 }); assert.deepEqual([s.limited, s.warn], ['max', ['capped-max']]);
  assert.equal(C.start({ drift: dr({ kn: 1.7 }), sinkSec: 1 }).limited, null); assert.equal(C.start({ drift: dr({ kn: 1.8 }), sinkSec: 1 }).limited, 'max', 'από ~1,76 kn η μακριά αναμονή μόνη της ξεπερνά τα 150 m');
  s = C.start({ drift: dr({ kn: 1.5 }), sinkSec: 150, sinkHiSec: 170 }); assert.deepEqual(s.warn, ['bottom-tight', 'capped-max', 'no-recheck'], 'με το πάνω άκρο της βύθισης δεν πατώνεις'); assert.ok(!C.start({ drift: dr({ kn: 1.5 }), sinkSec: 100, sinkHiSec: 140 }).warn.includes('bottom-tight'));
  s = C.start({ drift: dr({ kn: 0.9 }), sinkSec: 60 }); assert.deepEqual([s.confirm, s.waitLeftSec >= s.waitSec], ['likely', true]); assert.equal(C.start({ drift: dr({ kn: 1.5 }), sinkSec: 67 }).confirm, 'none', 'μένουν 94 s: ο εκτιμητής δεν προλαβαίνει ποτέ');
  s = C.start({ drift: dr({ kn: 0.3 }), sinkSec: 320 }); assert.deepEqual([s.limited, s.warn], ['time', ['no-bottom', 'no-recheck']], 'ο έλεγχος πάτου γίνεται στο τελικό μήκος, και μετά το όριο χρόνου');
});
test('κλείδωμα: το «Νέο ντριφτ» παγώνει την αφετηρία από τις κλειστές μετρήσεις· το νέο «σταθερό» δεν τη μετακινεί, δίνει μόνο πόσο πλάγια θα περάσεις', () => {
  const L = C.driftLog(), target = HOME; let t = feed(L, 0, 150, { dir: 90 });
  const up = G.dest(target.lat, target.lon, 270, 100), nx = L.next({ target, sinkSec: 60 }, g(t + 5 * MIN, { state: 'settling', kn: null, dir: null }), up), lk = nx.lock;
  assert.deepEqual([nx.ok, nx.why], [true, []]); assert.equal(lk.start.ageMin, 5, 'η ηλικία της μέτρησης πάει μαζί με την αφετηρία');
  assert.equal(lk.start.ok, true); assert.equal(lk.drift.src, 'prev'); assert.equal(lk.start.brg, 270); near(G.dist(target.lat, target.lon, lk.from.lat, lk.from.lon), lk.start.m, 0.5); near(G.bearing(target.lat, target.lon, lk.from.lat, lk.from.lon), 270, 0.5);
  const frozen = JSON.stringify(L.lock()); t = feed(L, t + 6 * MIN, 130, { dir: 110 }, up); assert.equal(JSON.stringify(L.lock()), frozen, 'η αφετηρία δεν ξαναϋπολογίζεται μέσα στο πέρασμα');
  let pc = L.passCheck(g(t, { dir: 110 }), up); assert.deepEqual([pc.ok, pc.missM, pc.side, pc.passed, pc.early], [true, 34, 'left', false, false], '100 m × ημ20° = 34 m· ο στόχος μένει αριστερά'); assert.equal(pc.alongM, 94); assert.equal(pc.errM, Math.round(94 * Math.sin(12 * Math.PI / 180) + 5), 'το «πλάγια» βγαίνει πάντα με ±');
  assert.equal(L.passCheck(g(t + 1000, { dir: 110 }), up).early, true, 'χτύπος που δεν τον είδε το note: το «σταθερό» δεν μετρά ως ώριμο'); assert.equal(L.passCheck(g(t, { mode: 'anchor' }), up).why[0], 'mode'); assert.equal(L.passCheck(g(t, { motor: true }), up).why[0], 'mode'); assert.equal(pc.etaSec, Math.round(94 / G.ms(0.8)));
  assert.equal(L.passCheck(g(t, { dir: 70 }), up).side, 'right'); pc = L.passCheck(g(t, { dir: 90 }), G.dest(target.lat, target.lon, 90, 30)); assert.deepEqual([pc.passed, pc.etaSec, pc.missM], [true, 0, 0]);
  assert.equal(L.passCheck(est(t), up).why[0], 'need-drift'); assert.equal(L.passCheck(g(t), null).why[0], 'no-pos'); assert.equal(L.passCheck(g(t, { ageMs: null }), up).why[0], 'no-now'); assert.equal(C.driftLog().passCheck(g(t), up).why[0], 'no-lock');
  const N = C.driftLog(), n0 = N.next({ target, sinkSec: 60 }, est(1000, { raw: null }), up), l0 = n0.lock; assert.deepEqual([n0.ok, n0.why[0], l0.start.ok, l0.start.why[0], l0.from], [false, 'need-drift', false, 'need-drift', null], 'πρώτο σταμάτημα: μέτρηση ντριφτ, καμία αφετηρία');
  assert.deepEqual(N.next(null, est(2000, { raw: null }), up), { ok: false, why: ['no-target'], lock: null }); assert.deepEqual(N.next({ target, sinkSec: 60 }, est(3000, { ageMs: null }), up), { ok: false, why: ['no-now'], lock: null }); assert.equal(N.seq(), 3, 'ο αριθμός ντριφτ ανεβαίνει και χωρίς κλείδωμα');
});

/* ---------- «ρίξε τώρα» ---------- */
test('«ρίξε τώρα»: μόνο χρόνος βύθισης με εύρος και πηγή· καμία προπορεία σε μέτρα όσο ο διακόπτης είναι κλειστός', () => {
  const o = C.dropNow({ rig: { kind: 'slow', w: 150 }, depthM: 60, drift: dr() }); assert.deepEqual(Object.keys(o).sort(), ['calcV', 'hi', 'kindOnly', 'lo', 'n', 'ok', 'sinkSec', 'src', 'why']); assert.ok(!('leadM' in o)); near(o.sinkSec, 66.7); assert.equal(o.kindOnly, true, 'η οθόνη μπορεί να πει «ανά είδος, μέτρησε τη δική σου»');
  const bad = C.dropNow({ rig: { kind: 'popper', w: 30 }, depthM: 60 }); assert.deepEqual([bad.ok, bad.why[0], bad.sinkSec], [false, 'no-sink', null]);
  const K1 = K.make({ cast, leadOn: 1 }), on = K1.dropNow({ rig: { kind: 'slow', w: 150 }, depthM: 60, drift: dr() }); assert.equal(on.leadM, Math.round(G.ms(0.8) * 66.7)); assert.equal(on.unverified, true);
  assert.ok(!('leadM' in K1.dropNow({ rig: { kind: 'slow', w: 150 }, depthM: 60, drift: dr({ src: 'prev' }) })), 'ποτέ με ντριφτ από προηγούμενο πέρασμα'); assert.ok(!('leadM' in K1.dropNow({ rig: { kind: 'slow', w: 150 }, depthM: 60 })));
});

/* ---------- δέσμη βυθομέτρου ---------- */
const LOW = S.byId('airmar-tm275lhw-low'), HW = S.byId('airmar-tm275lhw-highwide');
test('δέσμη: 2 × βάθος × εφ(γωνία / 2), ακέραια μέτρα με «~»· CHIRP → εύρος· ετικέτα «υπολογισμός» με τις δύο πηγές, κανάλι και αναφορά dB', () => {
  for (const [z, w] of [[24, 11], [35, 16], [90, 40], [100, 44]]) { const b = S.beam({ depthM: z, depthSrc: 'chart', rec: HW }); assert.equal(b.txt, '~' + w + ' m', String(z)); near(b.fa.lo, 2 * z * Math.tan(12.5 * Math.PI / 180), 1e-9); }
  let b = S.beam({ depthM: 24, depthSrc: 'mine', rec: LOW }); assert.equal(b.txt, '~7–11 m'); assert.deepEqual([b.ok, b.label, b.ch, b.db, b.angSrc, b.depthSrc, b.ps, b.draw], [true, 'calc', 'Low', 'unknown', 'sensor', 'mine', null, true]);
  assert.equal(S.beam({ depthM: 100, depthSrc: 'chart', rec: LOW }).txt, '~28–44 m'); assert.equal(b.edgeM, Math.round(b.wideM * 1.7)); assert.equal(b.calcV, CFG.calcV);
  b = S.beam({ depthM: 30, depthSrc: 'chart', angleDeg: 20 }); assert.deepEqual([b.txt, b.angSrc, b.ch], ['~11 m', 'mine', null]);
  assert.equal(S.beam({ depthM: 2, depthSrc: 'chart', angleDeg: 9 }).txt, '< 1 m', 'ποτέ «~0 m»');
  const ell = { ...HW, id: 'x-ell', beam: 'ellipse', fa: [10, 10], ps: [40, 40] }; b = S.beam({ depthM: 20, depthSrc: 'chart', rec: ell }); assert.equal(b.txt, '~3 m × ~15 m'); near(b.wideM, 2 * 20 * Math.tan(20 * Math.PI / 180), 1e-9);
});
test('δέσμη: χωρίς γωνία κανένας αριθμός (ποτέ γενική γωνία)· άκυρα δεδομένα· βεντάλια / live μόνο ως κείμενο', () => {
  const no = (o, w) => { const b = S.beam(o); assert.equal(b.ok, false); assert.equal(b.why[0], w); assert.equal(b.txt, null); assert.equal(b.fa, null); assert.equal(b.edgeM, null); };
  no({ depthM: 30, depthSrc: 'chart' }, 'no-angle'); no({ depthSrc: 'chart', rec: HW }, 'bad-input'); for (const z of [0, -3, NaN]) no({ depthM: z, depthSrc: 'chart', rec: HW }, 'bad-input'); no({ depthM: 30, rec: HW }, 'bad-input'); no({ depthM: 30, depthSrc: 'gps', rec: HW }, 'bad-input');
  for (const a of [0, 0.5, 121, 180, NaN, '25']) no({ depthM: 30, depthSrc: 'chart', angleDeg: a }, 'bad-input'); no({ depthM: 30, depthSrc: 'chart', rec: { ...HW, src: '' } }, 'bad-rec'); no({ depthM: 30, depthSrc: 'chart', rec: HW, angleDeg: 20 }, 'bad-input');
  no({ depthM: 30, depthSrc: 'chart', rec: { ...HW, id: 'x-fan', beam: 'fan', draw: false } }, 'text-only'); no(undefined, 'bad-input');
});
test('κύκλος δέσμης στον χάρτη: μόνο από 22 px διάμετρο και πάνω (m-sect-beam· ήταν 12)', () => {
  assert.deepEqual(S.beamCircle(21, 1), { draw: false, rPx: 0 }); assert.deepEqual(S.beamCircle(22, 1), { draw: true, rPx: 11 }); assert.deepEqual(S.beamCircle(60, 2), { draw: true, rPx: 15 });
  for (const [w, m] of [[40, 0], [40, -1], [0, 1], [NaN, 1], [40, NaN]]) assert.equal(S.beamCircle(w, m).draw, false);
});
test('αισθητήρια: η μία εγγραφή (δύο κανάλια) είναι έγκυρη, με πηγή κατασκευαστή και ημερομηνία ελέγχου· χωρίς πηγή απορρίπτεται', () => {
  assert.equal(S.LIST.length, 2); for (const r of S.LIST) { assert.deepEqual(S.valid(r), [], r.id); assert.ok(/^https:\/\/www\.airmar\.com\//.test(r.src)); assert.equal(r.checked, '2026-12-24'); assert.equal(r.db, 'unknown'); }
  assert.deepEqual([LOW.khz, LOW.fa, HW.khz, HW.fa], [[42, 65], [25, 16], [150, 250], [25, 25]]);
  const bad = (o, e) => assert.ok(S.valid({ ...HW, ...o }).includes(e), e);
  bad({ src: undefined }, 'src'); bad({ src: 'http://airmar.com/x' }, 'src'); bad({ src: 'δεν θυμάμαι' }, 'src'); bad({ checked: '' }, 'checked'); bad({ checked: '24/12/2026' }, 'checked'); bad({ checked: '2026-02-31' }, 'checked'); bad({ checked: '2027-02-29' }, 'checked'); bad({ checked: '2100-02-29' }, 'checked'); bad({ checked: '2026-13-01' }, 'checked'); assert.equal(S.valid({ ...HW, checked: '2028-02-29' }).length, 0);
  assert.ok(Object.isFrozen(S.LIST) && Object.isFrozen(LOW) && Object.isFrozen(LOW.alias) && LOW.alias !== HW.alias);
  bad({ db: -6 }, 'db'); bad({ beam: 'tube' }, 'beam'); bad({ fa: [25] }, 'fa'); bad({ ps: [25, 200] }, 'ps'); bad({ ps: [20, 20] }, 'cone'); bad({ khz: [250, 150] }, 'khz'); bad({ id: 'Bad Id' }, 'id'); bad({ alias: [''] }, 'alias'); bad({ beam: 'fan' }, 'draw'); bad({ ch: '' }, 'ch');
  assert.deepEqual(S.valid(null), ['rec']); assert.equal(S.valid({ ...HW, db: -3 }).length, 0); assert.equal(S.valid({ ...HW, db: '-10' }).length, 0);
});
test('αισθητήρια: αναζήτηση με ό,τι γράφει ο χρήστης, κανάλια με το φαρδύτερο πρώτο, ρύθμιση χρήστη', () => {
  for (const q of ['275', 'tm275lhw', 'TM275LH-W', 'TM275 LHW', 'airmar', 'Airmar 275', 'tm275c-lhw']) assert.equal(S.find(q).length, 2, q); for (const q of ['', '2', 'garmin', 'airmar gt54']) assert.equal(S.find(q).length, 0, q);
  assert.deepEqual(S.channels(LOW).map((r) => r.ch), ['High Wide', 'Low'], 'ίδια μέγιστη γωνία: πρώτο το κανάλι που την κρατά σε όλη τη ζώνη (ψηλότερη συχνότητα)'); assert.equal(S.byId('x'), null); assert.deepEqual(S.channels(null), []);
  const d = S.defaults(); assert.deepEqual(d, { sensor: null, angleDeg: null, pos: 'stern', anchorOn: true, driftOn: false }); assert.deepEqual(S.validSetting(d), []);
  assert.deepEqual(S.validSetting({ ...d, sensor: HW.id }), []); assert.deepEqual(S.validSetting({ ...d, angleDeg: 20 }), []); assert.deepEqual(S.validSetting({ ...d, sensor: HW.id, angleDeg: 20 }), ['both']);
  assert.deepEqual(S.validSetting({ ...d, sensor: 'nope', pos: 'roof', anchorOn: 1 }), ['sensor', 'pos', 'anchorOn']); assert.deepEqual(S.validSetting({ ...d, angleDeg: 150 }), ['angleDeg']);
});

/* ---------- ολόκληρη αλυσίδα με συνθετικά στίγματα ---------- */
function chain(file, { t0 = 1e6, L = C.driftLog(), E = D.estimator(), each = null } = {}) { const fx = T.replay(file, { ...HOME, t: t0 }); let gl = null, p = null, arrows = 0, ticks = 0, firstArrow = null;
  for (const x of fx) { if (E.push(x) !== 'ok') continue; gl = E.get(x.t); p = { lat: x.lat, lon: x.lon }; L.note(gl, p); ticks++; const a = C.tempArrow(gl); if (a.ok) { arrows++; if (firstArrow == null) firstArrow = (x.t - t0) / 1000; } if (each) each(gl, p, a); }
  return { L, E, g: gl, p, arrowPct: 100 * arrows / ticks, firstArrow, end: fx[fx.length - 1].t }; }
test('αλυσίδα: ακίνητη βάρκα σχεδόν ποτέ βέλος, με θόρυβο σ 5 m και με πολύ χειρότερο (σ 8 m, τ 120 s)· ποτέ αφετηρία', () => {
  for (const [noise, tau, lim] of [[5, 60, 1], [8, 120, 1]]) { let sum = 0; for (let s = 1; s <= 5; s++) { const r = chain(synth({ legs: [{ sec: 600, kn: 0, dir: 0 }], noise, tau, seed: s })); sum += r.arrowPct; assert.equal(C.pickDrift(r.L, r.g, r.p).ok, false, noise + ':' + s); }
    assert.ok(sum / 5 <= lim, 'σ ' + noise + ': βέλος στο ' + (sum / 5).toFixed(2) + ' % του χρόνου'); }
});
test('αλυσίδα 0,8 kn: βέλος πριν από το «σταθερό» προς τη σωστή μεριά· μετά ζωντανό ντριφτ και αφετηρία ~100–135 m κόντρα στο ντριφτ', () => {
  for (const seed of [1, 2, 3]) { let wrong = 0, n = 0; const r = chain(synth({ legs: [{ sec: 420, kn: 0.8, dir: 135 }], seed }), { each: (gg, p, a) => { if (a.ok) { n++; if (Math.abs(G.angDiff(135, a.dir)) > a.halfDeg) wrong++; } } });
    assert.ok(r.firstArrow != null && r.firstArrow < 200, 'βέλος στα ' + r.firstArrow); assert.ok(wrong <= 0.1 * n, 'το αληθινό ντριφτ έξω από τον κώνο ' + wrong + ' / ' + n);
    const d = C.pickDrift(r.L, r.g, r.p); assert.deepEqual([d.ok, d.src, d.trust], [true, 'live', 'single']); assert.ok(Math.abs(d.kn - 0.8) < 0.2 && Math.abs(G.angDiff(135, d.dir)) < 20, JSON.stringify(d));
    const s = C.start({ drift: d, sinkSec: C.sink({ rig: { kind: 'slow', w: 150 }, depthM: 60 }).sec }); assert.ok(s.ok && s.m >= 95 && s.m <= 140, String(s.m)); assert.ok(Math.abs(G.angDiff(315, s.brg)) < 20); assert.equal(s.label, 'first-est'); }
});
test('αλυσίδα, δύο περάσματα στα 0,5 kn: το δεύτερο «Νέο ντριφτ» κλειδώνει κοντή, επιβεβαιωμένη αφετηρία· το πρώτο μακριά', () => {
  const L = C.driftLog(), E = D.estimator(); let r = chain(synth({ legs: [{ sec: 480, kn: 0.5, dir: 135 }], seed: 4 }), { L, E });
  E.mark('off'); let lk = L.next({ target: HOME, sinkSec: 60 }, E.get(r.end), r.p).lock; assert.equal(lk.drift.trust, 'single'); assert.equal(lk.start.label, 'first-est'); assert.ok(lk.start.m > 80, String(lk.start.m));
  r = chain(synth({ legs: [{ sec: 480, kn: 0.5, dir: 135 }], seed: 9 }), { L, E, t0: r.end + 120000 }); assert.equal(C.pickDrift(L, r.g, r.p).trust, 'confirmed', 'το ζωντανό επιβεβαιώνει το προηγούμενο');
  E.mark('off'); lk = L.next({ target: HOME, sinkSec: 60 }, E.get(r.end), r.p).lock; assert.deepEqual([lk.drift.src, lk.drift.trust, lk.start.confirm, lk.start.waitSec], ['prev', 'confirmed', 'done', 25]); assert.ok(lk.start.m > 30 && lk.start.m < 50, String(lk.start.m));
});

test('τα νέα αρχεία δεν φορτώνονται από την εφαρμογή και δεν αγγίζουν DOM / αποθήκευση / ρολόι του κινητού', () => {
  for (const f of ['sectcalc.js', 'sectsnd.js']) { const s = fs.readFileSync(path.join(ROOT, 'v4', f), 'utf8'); assert.ok(!/document\.|window\.|localStorage|sessionStorage|indexedDB|navigator\.|fetch\(|XMLHttpRequest|Date\.now|new Date|Math\.random/.test(s), f); }
  for (const f of ['v4/lazy.js', 'v4/index.html', 'v4/trip.js', 'v4/section.js', 'v4/sectrec.js', 'v4/profile-view.js']) { const p = path.join(ROOT, f); if (fs.existsSync(p)) assert.ok(!/sectcalc|sectsnd/.test(fs.readFileSync(p, 'utf8')), f); }
});
