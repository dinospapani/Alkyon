/* m-sect-drift-core (24/12/2026): εκτίμηση ντριφτ της νέας Τομής βυθού (brief m-sect-core, Βήμα 2). Tests ΣΥΜΠΕΡΙΦΟΡΑΣ πάνω σε συνθετικές
   διαδρομές με συσχετισμένο θόρυβο GPS (σταθεροί σπόροι: τα αποτελέσματα δεν αλλάζουν από τρέξιμο σε τρέξιμο). Οι αριθμοί είναι υποθέσεις. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { ROOT } from './harness.mjs';
import { synth, evalOne } from '../../tools/sect-replay.mjs';
const require = createRequire(import.meta.url);
const G = require(path.join(ROOT, 'v4/sectgeo.js')), T = require(path.join(ROOT, 'v4/sectrack.js')), C = require(path.join(ROOT, 'v4/sectcfg.js')), D = require(path.join(ROOT, 'v4/sectdrift.js'));
const drift = (kn, o = {}) => (s) => synth({ legs: [{ sec: o.sec || 600, kn, dir: 135 }], noise: o.noise ?? 5, tau: o.tau ?? 60, seed: s });
const firstStable = (r, after = 0) => r.line.find((l) => l.state === 'stable' && l.t >= after * 1000) || null;
const off135 = (l) => Math.abs(G.angDiff(135, l.dir));

test('ρυθμίσεις: κάθε αριθμός του ντριφτ είναι δηλωμένος ως υπόθεση, με έκδοση', () => {
  assert.ok(Number.isInteger(C.v) && C.v >= 1);
  for (const k of Object.keys(C.drift)) { assert.equal(typeof C.drift[k], 'number', k); assert.equal(C.src['drift.' + k], 'assume', k); }
  assert.ok(C.drift.gateOutM < C.drift.gateInM && C.drift.knFloorOut < C.drift.knFloorIn && C.drift.halfRelOut > C.drift.halfRelIn && C.drift.minSec < C.drift.maxSec, 'υστέρηση προς τη σωστή πλευρά');
  const c = D.estimator({ gateInM: 'x', zzz: 5, stepSec: 0, minFix: -3, maxSec: 240, settleOffSec: 0 }).cfg;
  assert.equal(c.gateInM, C.drift.gateInM); assert.equal(c.zzz, undefined); assert.equal(c.stepSec, C.drift.stepSec, 'μηδέν ή αρνητικό αγνοείται (δεν κολλά)'); assert.equal(c.minFix, C.drift.minFix);
  assert.equal(c.maxSec, 240, 'έγκυρη ρύθμιση περνά'); assert.equal(c.settleOffSec, 0, 'οι αναμονές δέχονται 0');
  assert.ok(Object.isFrozen(C.drift)); c.maxSec = 1; assert.equal(D.estimator({ maxSec: 240 }).cfg.maxSec, 240, 'το αντίγραφο ρυθμίσεων δεν αλλάζει τον εκτιμητή');
});
test('ευθεία: ακριβής διαδρομή → ακριβής ταχύτητα· ένα στίγμα 60 m έξω δεν τη χαλά', () => {
  const v = G.vecOf(70, G.ms(1)), p = []; for (let s = -200; s <= 0; s += 2) p.push({ s, x: v.x * s, y: v.y * s, a: 4 });
  let e = D.calc(p, 200, C.drift); assert.ok(Math.abs(e.kn - 1) < 1e-6 && Math.abs(e.dir - 70) < 1e-6 && e.rms < 1e-6 && e.rel < 1e-6);
  p[50].x += 60; e = D.calc(p, 200, C.drift); assert.ok(Math.abs(e.kn - 1) < 0.01 && Math.abs(e.dir - 70) < 0.5, 'το άλμα πετάχτηκε');
  assert.equal(D.calc(p.slice(-10), 200, C.drift), null, 'παράθυρο χωρίς κάλυψη → καμία εκτίμηση');
});
test('χωρίς στίγμα → none· η έξοδος δεν δίνει αριθμούς όσο δεν είναι stable', () => {
  const E = D.estimator(); let g = E.get(0); assert.equal(g.state, 'none'); assert.deepEqual(g.why, ['nofix']); assert.equal(g.kn, null); assert.equal(g.dir, null);
  const r = D.run(drift(0.8, { sec: 60 })(1)); assert.ok(r.line.every((l) => l.state !== 'stable' && l.kn === null && l.dir === null), '60″ δεν φτάνουν');
  assert.deepEqual(D.STATES, ['none', 'settling', 'estimating', 'stable', 'lost']);
});
test('ακίνητη βάρκα: ποτέ «stable» με θόρυβο σ 5 m· σχεδόν ποτέ και με πολύ χειρότερο (σ 8 m, τ 120 s)', () => {
  const a = evalOne(drift(0, { sec: 450 }), { runs: 5 }); assert.equal(a.anyStablePct, 0, JSON.stringify(a));
  const b = evalOne(drift(0, { noise: 8, tau: 120, sec: 450 }), { runs: 5 }); assert.ok(b.stableTimePct <= 2, JSON.stringify(b));
});
test('ντριφτ 0,8 kn: όλα «stable» σε λίγο πάνω από 2 λεπτά, σωστή κατεύθυνση, χωρίς τρεμόπαιγμα', () => {
  const a = evalOne(drift(0.8, { sec: 450 }), { runs: 8, truth: () => 135 });
  assert.equal(a.anyStablePct, 100, JSON.stringify(a)); assert.ok(a.firstP90 <= 170 && a.firstP50 >= 85, JSON.stringify(a));
  assert.ok(a.dirErrP90 <= 12 && a.coverPct >= 70 && a.flickPerRun <= 0.2 && a.stableTimePct >= 70, JSON.stringify(a));
});
test('αργό ντριφτ 0,3 kn: γίνεται «stable», αλλά θέλει λεπτά (τα 90″ δεν φτάνουν)', () => {
  const a = evalOne(drift(0.3), { runs: 6, truth: () => 135 });
  assert.ok(a.anyStablePct >= 80 && a.firstP50 >= 180 && a.dirErrP90 <= 25, JSON.stringify(a));
});
test('στροφή του ντριφτ 135° → 200°: δύο λεπτά μετά δείχνει τη νέα κατεύθυνση', () => {
  const a = evalOne((s) => synth({ legs: [{ sec: 300, kn: 0.8, dir: 135 }, { sec: 300, kn: 0.8, dir: 200 }], seed: s }), { runs: 6, truth: (t) => t > 420 ? 200 : null });
  assert.ok(a.dirErrP90 <= 20 && a.dirErrP50 <= 8, JSON.stringify(a));
});
test('«Έσβησα»: τα στίγματα πριν από το σημάδι και όσο η βάρκα τσουλά δεν μετρούν', () => {
  for (const seed of [1, 2, 3]) { const f = synth({ legs: [{ sec: 150, kn: 1.2, dir: 0 }, { sec: 400, kn: 0.8, dir: 135 }], seed });
    const plain = firstStable(D.run(f)); assert.ok(plain && plain.t < 150000, 'χωρίς σημάδι το πέρασμα με 1,2 kn (ρελαντί ή μοτέρ) βγαίνει «ντριφτ»');
    f.marks.push([150000, 'off']); const r = D.run(f), at = (s) => r.line.find((l) => l.t >= s * 1000);
    assert.equal(at(151).state, 'settling'); assert.deepEqual(at(151).why, ['settle-off']); assert.equal(at(190).state, 'estimating');
    const st = firstStable(r, 150); assert.ok(st && st.t >= (150 + C.drift.settleOffSec + C.drift.minSec * C.drift.cover) * 1000, 'όχι «stable» πριν μαζευτεί ελάχιστο παράθυρο μετά το σημάδι');
    assert.ok(off135(st) <= 20, `seed ${seed}: πρώτη κατεύθυνση ${st.dir}`); assert.ok(r.line.filter((l) => l.t > 150000 && l.state === 'stable').every((l) => off135(l) <= 30)); }
});
test('ταχύτητα μηχανής (8 kn) κόβει μόνη της το παράθυρο, χωρίς σημάδι· ντριφτ 1,5 kn δεν θεωρείται μηχανή', () => {
  const f = synth({ legs: [{ sec: 200, kn: 0.8, dir: 135 }, { sec: 60, kn: 8, dir: 300 }, { sec: 300, kn: 0.8, dir: 135 }], seed: 5 }), r = D.run(f);
  const mid = r.line.filter((l) => l.t > 215000 && l.t <= 260000); assert.ok(mid.length && mid.every((l) => l.state === 'settling' && l.why[0] === 'settle-engine'));
  const st = firstStable(r, 260); assert.ok(st && off135(st) <= 20, JSON.stringify(st));
  const a = evalOne(drift(1.5, { sec: 400 }), { runs: 6, truth: () => 135 }); assert.ok(a.flickPerRun <= 0.15 && a.stableTimePct >= 75, JSON.stringify(a));
});
test('μοτέρ πλώρης ή δηλωμένος τρόπος άλλος από «ελεύθερο»: ποτέ «stable»', () => {
  let f = drift(0.8, { sec: 500 })(2); f.marks.push([10000, 'motor_on'], [300000, 'motor_off']); let r = D.run(f);
  assert.ok(r.line.filter((l) => l.t >= 10000 && l.t < 300000).every((l) => l.state !== 'stable'));
  assert.ok(r.line.some((l) => l.t > 150000 && l.t < 300000 && l.why.includes('motor')), 'λέει γιατί');
  assert.equal(r.line.find((l) => l.t >= 301000).state, 'settling'); assert.ok(firstStable(r, 300), 'μετά το OFF ξαναβρίσκει ντριφτ');
  f = drift(0.8, { sec: 400 })(2); f.marks.push([10000, 'motor']); r = D.run(f); assert.ok(r.line.every((l) => l.state !== 'stable'), 'και το παλιό σημάδι «motor» (εναλλαγή)');
  assert.equal(D.estimator().mark('bottom'), false, 'άσχετο σημάδι δεν κόβει τίποτα');
});
test('τρόπος: πλωτή άγκυρα μετριέται με ετικέτα· «gear» / «motor» ποτέ stable· κάθε αλλαγή τρόπου κόβει το παράθυρο', () => {
  const fx = T.replay(drift(0.8, { sec: 500 })(2)); let E = D.estimator(); E.setMode('drogue'); for (const x of fx) if (x.t <= 300000) E.push(x);
  let g = E.get(300000); assert.equal(g.state, 'stable'); assert.equal(g.mode, 'drogue');
  assert.equal(E.setMode('free'), 'free'); g = E.get(300000); assert.equal(g.state, 'settling'); assert.deepEqual(g.why, ['mode']); assert.equal(g.kn, null);
  for (const x of fx) if (x.t > 300000 && x.t <= 380000) { E.push(x); assert.notEqual(E.get(x.t).state, 'stable', 'όχι stable πάνω σε στίγματα του προηγούμενου τρόπου'); }
  for (const x of fx) if (x.t > 380000) E.push(x); assert.equal(E.get(500000).state, 'stable'); assert.equal(E.setMode('άγνωστο'), 'free'); assert.equal(E.get(500000).state, 'stable', 'ίδιος τρόπος δεν κόβει');
  for (const m of ['gear', 'motor', 'anchor']) { E = D.estimator(); E.setMode(m); for (const x of fx) E.push(x); g = E.get(500000); assert.equal(g.state, 'estimating'); assert.ok(g.why.includes('mode')); assert.equal(g.kn, null); assert.ok(g.raw && g.raw.kn > 0.5, 'η μέτρηση φαίνεται μόνο ως raw'); }
});
test('σημάδι πριν από το πρώτο στίγμα κρατιέται· σημάδι στο μέλλον δεν παγώνει τίποτα· περιττό «Μοτέρ OFF» αγνοείται', () => {
  const fx = T.replay(drift(0.8, { sec: 300 })(2)); let E = D.estimator(); assert.equal(E.mark('motor_on'), true); for (const x of fx) E.push(x);
  let g = E.get(300000); assert.equal(g.motor, true); assert.notEqual(g.state, 'stable'); assert.equal(E.mark('motor'), true); assert.equal(E.get(300000).motor, false, 'η εναλλαγή δεν αντιστρέφεται');
  E = D.estimator(); for (const x of fx) E.push(x); assert.equal(E.get(300000).state, 'stable'); assert.equal(E.mark('motor_off'), false); assert.equal(E.get(300000).state, 'stable');
  assert.equal(E.mark('off', 300000 + 3600000), true); g = E.get(300000); assert.equal(g.state, 'settling');
  E = D.estimator({ settleOffSec: 0 }); for (const x of fx) { if (x.t === 100000) E.mark('off', 9e12); E.push(x); } assert.equal(E.get(300000).state, 'stable', 'το σημάδι μπήκε στο νεότερο στίγμα, όχι στο μέλλον');
});
test('άλμα ρολογιού GPS (πίσω 10 λεπτά ή ένα στίγμα μία ώρα μπροστά): δεν μένει παγωμένο «stable», ξαναρχίζει', () => {
  const fx = T.replay(drift(0.8, { sec: 300 })(3)); let E = D.estimator(); for (const x of fx) E.push(x); assert.equal(E.get(300000).state, 'stable');
  let last = null; for (const x of fx) { last = { ...x, t: x.t - 600000 }; E.push(last); if (x.t === 60000) assert.notEqual(E.get(last.t).state, 'stable'); }
  assert.equal(E.get(last.t).state, 'stable', 'ξαναβρήκε ντριφτ στη νέα κλίμακα χρόνου'); assert.ok(E.stats().reset >= 1);
  E = D.estimator(); for (const x of fx) if (x.t <= 150000) E.push(x); E.push({ ...fx[151], t: fx[151].t + 3600000 });
  for (const x of fx) if (x.t > 151000) E.push({ ...x, t: x.t + 3600000 }); assert.equal(E.get(300000 + 3600000).state, 'stable');
});
test('η βάρκα σταματά (ψάρι, σκάλωμα) ή γυρνά ανάποδα με 1,5 kn χωρίς σημάδι: το «stable» δεν μένει λάθος για λεπτά', () => {
  const stop = (s) => synth({ legs: [{ sec: 300, kn: 0.8, dir: 135 }, { sec: 240, kn: 0, dir: 135 }], seed: s });
  const a = evalOne(stop, { runs: 5, truth: (t) => t > 340 ? { kn: 0 } : null }); assert.ok(a.wrongStablePct <= 6, JSON.stringify(a));   /* ≈ ως ένα λεπτό μετά το σταμάτημα, όχι 1,5–4 λεπτά */
  const back = (s) => synth({ legs: [{ sec: 250, kn: 0.8, dir: 135 }, { sec: 100, kn: 1.5, dir: 315 }], seed: s });
  const b = evalOne(back, { runs: 5, truth: (t) => t > 290 ? { kn: 0 } : null }); assert.ok(b.wrongStablePct <= 6, JSON.stringify(b));
  const r = D.run(stop(1)); assert.ok(r.line.some((l) => l.t > 300000 && l.why[0] === 'change'), 'λέει ότι άλλαξε');
});
test('κενό στιγμάτων: μικρό το αντέχει, μεγάλο κόβει· παλιά στίγματα → lost· κακή ακρίβεια δεν μπαίνει', () => {
  const fx = T.replay(drift(0.8, { sec: 500 })(3)); let E = D.estimator();
  for (const x of fx) if (!(x.t > 250000 && x.t < 262000)) E.push(x);
  assert.equal(E.get(500000).state, 'stable', 'κενό 12″');
  E = D.estimator(); for (const x of fx) if (!(x.t > 250000 && x.t < 295000)) { E.push(x); if (x.t === 250000) assert.equal(E.get(x.t).state, 'stable');
    if (x.t >= 295000 && x.t < 295000 + C.drift.regainSec * 1000) { const g = E.get(x.t); assert.equal(g.state, 'estimating', 'κενό 45″: το παλιό stable δεν επιστρέφει αμέσως'); assert.ok(g.why.includes('regain')); assert.equal(g.kn, null); } }
  assert.equal(E.get(500000).state, 'stable');
  E = D.estimator(); for (const x of fx) if (x.t <= 250000 || x.t >= 250000 + C.drift.gapCutMs + 5000) { E.push(x); if (x.t === 250000 + C.drift.gapCutMs + 5000) { assert.equal(E.get(x.t).state, 'estimating'); assert.deepEqual(E.get(x.t).why, ['short'], 'το παράθυρο ξανάρχισε'); } if (x.t === 350000) assert.notEqual(E.get(x.t).state, 'stable'); }
  assert.equal(E.get(500000).state, 'stable'); assert.equal(E.get(500000 + C.drift.staleMs + 1).state, 'lost'); assert.deepEqual(E.get(520000).why, ['stale']); assert.equal(E.get(520000).kn, null);
  E = D.estimator(); for (const x of fx) E.push({ ...x, acc: 25 }); assert.equal(E.get(500000).state, 'none'); assert.deepEqual(E.get(500000).why, ['acc'], 'λέει γιατί'); assert.equal(E.stats().acc, fx.length);
  E = D.estimator(); for (const x of fx) E.push(x.t > 300000 ? { ...x, acc: 25 } : x); assert.equal(E.get(500000).state, 'lost'); assert.deepEqual(E.get(500000).why, ['acc']); assert.equal(E.get().state, 'stable', 'χωρίς now δεν φαίνεται: το now είναι υποχρεωτικό για οθόνη');
  E = D.estimator(); const far = G.dest(0, 0, 0, 400); for (const x of fx) { if (x.t <= 200000) E.push(x); else if (x.t >= 240000) { const p = G.dest(x.lat, x.lon, 0, 400); E.push({ ...x, lat: p.lat, lon: p.lon }); if (x.t === 240000) assert.deepEqual(E.get(x.t).why, ['settle-engine'], 'κενό 40″ με 400 m = μηχανή'); } } assert.ok(far);
});
test('ένα στίγμα ανά 5–6 s: τα 8 kn δεν βγαίνουν ποτέ «ντριφτ»· άλμα GPS 25 m δεν θεωρείται μηχανή', () => {
  for (const dt of [5, 6]) { const r = D.run(synth({ legs: [{ sec: 240, kn: 8, dir: 40 }], dt, seed: 3 })); assert.ok(r.line.every((l) => l.state !== 'stable'), 'dt ' + dt); assert.ok(r.line.some((l) => l.why[0] === 'settle-engine' || l.why.includes('fast'))); }
  const E = D.estimator({ engKn: 99 }); for (const x of T.replay(synth({ legs: [{ sec: 200, kn: 4, dir: 40 }], seed: 3 }))) E.push(x); const g = E.get(200000); assert.equal(g.state, 'estimating'); assert.ok(g.why.includes('fast'), 'δεύτερο φράγμα και χωρίς ανιχνευτή μηχανής');
  const fx = T.replay(drift(0.8, { sec: 400, noise: 2 })(4)), F = D.estimator(); let eng = 0;
  for (const x of fx) { const p = x.t >= 250000 ? G.dest(x.lat, x.lon, 45, 25) : x; F.push({ ...x, lat: p.lat, lon: p.lon }); if (F.get(x.t).why[0] === 'settle-engine') eng++; } assert.equal(eng, 0);
});
test('τρύπα μεγαλύτερη από το ένα τρίτο του παραθύρου δεν μετρά ως κάλυψη', () => {
  const p = []; for (let s = -90; s <= 0; s += 1) if (s < -60 || s > -5) p.push({ s, x: 0.4 * s, y: 0, a: 4 });
  assert.equal(D.calc(p, 90, C.drift), null); assert.ok(D.calc(p.concat().map((q) => ({ ...q })).concat([]).filter(() => true), 90, { ...C.drift, gapFrac: 0.9 }));
});
test('μόνο θέσεις: η ταχύτητα και η πορεία της συσκευής δεν αλλάζουν τίποτα', () => {
  const fx = T.replay(drift(0.8, { sec: 400 })(4)), A = D.estimator(), B = D.estimator();
  for (const x of fx) { A.push(x); B.push({ ...x, spd: 9, hdg: 271 }); }
  assert.deepEqual(A.get(400000), B.get(400000)); assert.equal(A.get(400000).state, 'stable');
});
test('κακό GPS (δηλωμένη ακρίβεια 9 m): η πύλη μεγαλώνει, το «stable» αργεί αλλά έρχεται', () => {
  const mk = (acc) => (s) => synth({ legs: [{ sec: 500, kn: 0.6, dir: 135 }], seed: s, acc });
  const a = evalOne(mk(4), { runs: 4 }), b = evalOne(mk(9), { runs: 4 }); assert.ok(b.firstP50 > a.firstP50 + 15 && b.anyStablePct === 100, JSON.stringify([a, b]));
});
test('δεν φορτώνεται από την εφαρμογή και δεν αγγίζει DOM / αποθήκευση', () => {
  for (const f of ['sectdrift.js', 'sectcfg.js']) { const s = fs.readFileSync(path.join(ROOT, 'v4', f), 'utf8'); assert.ok(!/document\.|window\.|localStorage|sessionStorage|indexedDB|navigator\.|fetch\(|XMLHttpRequest|Date\.now|Math\.random/.test(s), f); }
  for (const f of ['v4/sw.js', 'v4/lazy.js', 'v4/index.html', 'v4/trip.js', 'v4/section.js']) { const p = path.join(ROOT, f); if (fs.existsSync(p)) assert.ok(!/sectdrift|sectcfg/.test(fs.readFileSync(p, 'utf8')), f); }
});
