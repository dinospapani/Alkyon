/* m-sect-rec (24/12/2026): γεωμετρία, στίγματα και καταγραφή της νέας Τομής βυθού (brief m-sect-core, Βήμα 1). Tests συμπεριφοράς. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { ROOT } from './harness.mjs';
import { synth, info, rng } from '../../tools/sect-replay.mjs';
const require = createRequire(import.meta.url);
const G = require(path.join(ROOT, 'v4/sectgeo.js')), T = require(path.join(ROOT, 'v4/sectrack.js'));
const near = (a, b, tol, m) => assert.ok(Math.abs(a - b) <= tol, `${m || ''} ${a} ≉ ${b} (±${tol})`);

test('γεωμετρία: απόσταση, διόπτευση, σημείο σε απόσταση (Λεμεσός), πήγαινε-έλα', () => {
  const a = { lat: 34.65, lon: 33.02 }, b = G.dest(a.lat, a.lon, 135, 250);
  near(G.dist(a.lat, a.lon, b.lat, b.lon), 250, 0.05); near(G.bearing(a.lat, a.lon, b.lat, b.lon), 135, 0.05);
  near(G.dist(34, 33, 35, 33), 111195, 30, '1° πλάτους');
});
test('γωνίες: το 359 → 0 είναι +1°, όχι −359· τομείς ορίζοντα ΕΛ / EN', () => {
  assert.equal(G.angDiff(359, 0), 1); assert.equal(G.angDiff(0, 359), -1); assert.equal(G.angDiff(10, 190), 180); assert.equal(G.angDiff(350, 20), 30); assert.equal(G.norm360(-90), 270);
  assert.equal(G.sector8(140), 'ΝΑ'); assert.equal(G.sector8(140, true), 'SE'); assert.equal(G.sector8(359), 'Β'); assert.equal(G.sector8(22.4), 'Β'); assert.equal(G.sector8(22.6), 'ΒΑ'); assert.equal(G.sector8(NaN), '');
});
test('τοπικό επίπεδο: μέτρα ανατολικά / βόρεια, και πίσω σε συντεταγμένες χωρίς απώλεια', () => {
  const pl = G.plane(34.65, 33.02), d = G.dest(34.65, 33.02, 90, 800), p = pl.toXY(d.lat, d.lon);
  near(p.x, 800, 0.5); near(p.y, 0, 0.5); const ll = pl.toLL(p.x, p.y); near(ll.lat, d.lat, 1e-9); near(ll.lon, d.lon, 1e-9);
  near(G.vecBearing(1, 1), 45, 1e-9); const v = G.vecOf(225, 10); near(v.x, -7.071, 0.001); near(v.y, -7.071, 0.001);
});
test('απόκλιση από γραμμή: δεξιά θετικό, αριστερά αρνητικό, μπροστά / πίσω', () => {
  let o = G.offLine(0, 0, 0, 5, 30); near(o.along, 30, 1e-9); near(o.cross, 5, 1e-9);            /* πορεία Β, σημείο 5 m ανατολικά = δεξιά */
  o = G.offLine(0, 0, 90, 20, 8); near(o.along, 20, 1e-9); near(o.cross, -8, 1e-9);            /* πορεία Α, σημείο 8 m βόρεια = αριστερά */
  o = G.offLine(0, 0, 180, 0, 15); near(o.along, -15, 1e-9);                                    /* πορεία Ν, σημείο βόρεια = πίσω */
});
test('μονάδες: 1 m/s = 1,944 kn, πήγαινε-έλα', () => { near(G.kn(1), 1.9438, 0.0001); near(G.ms(G.kn(0.37)), 0.37, 1e-12); });

const fx = (t, x = 0, y = 0, acc = 4) => { const ll = G.plane(34.65, 33.02).toLL(x, y); return { t, lat: ll.lat, lon: ll.lon, acc }; };
test('στίγματα: εκτός σειράς, χωρίς συντεταγμένες και ανακριβή απορρίπτονται και μετριούνται· τα κενά σημαδεύονται', () => {
  const tr = T.tracker();
  assert.equal(tr.push(fx(1000)), 'ok'); assert.equal(tr.push(fx(1000)), 'order'); assert.equal(tr.push(fx(900)), 'order');
  assert.equal(tr.push({ t: 2000, lat: NaN, lon: 33 }), 'bad'); assert.equal(tr.push(null), 'bad'); assert.equal(tr.push(fx(2000, 0, 0, 25)), 'acc');
  assert.equal(tr.push(fx(3000)), 'ok'); assert.equal(tr.last().gap, false); assert.equal(tr.push(fx(9500)), 'ok'); assert.equal(tr.last().gap, true);
  assert.deepEqual(tr.stats(), { ok: 3, bad: 2, order: 2, acc: 1, noacc: 0, gaps: 1, reset: 0, held: 3 });
  assert.equal(T.tracker({ maxAcc: 30 }).push(fx(1, 0, 0, 25)), 'ok', 'το όριο ακρίβειας είναι ρύθμιση');
});
test('μνήμη κατά ΧΡΟΝΟ: κρατά 420″ (όχι πλήθος στιγμάτων)· παράθυρο και πραγματικός ρυθμός με άνισα διαστήματα', () => {
  const tr = T.tracker(); let t = 0; for (let i = 0; i < 400; i++) { t += (i % 3 === 0 ? 2000 : 1000); tr.push(fx(t, i, 0)); }
  const all = tr.all(); assert.ok(all[all.length - 1].t - all[0].t <= 420000); assert.ok(all[all.length - 1].t - all[0].t > 415000);
  const w = tr.window(60); assert.ok(w.length >= 40 && w.length <= 50, String(w.length)); assert.ok(w[w.length - 1].t - w[0].t <= 60000);
  assert.equal(tr.rate(120), 1000, 'μεσαίο διάστημα, όχι μέσος όρος');
  assert.equal(T.tracker().rate(), null);
});
test('καταγραφή: εξάγει ΜΟΝΟ μέτρα και χρόνους από την αρχή· καμία συντεταγμένη, ημερομηνία ή όνομα στο αρχείο', () => {
  const rec = T.recorder(), t0 = Date.parse('2026-12-24T08:00:00Z');
  rec.push(fx(t0, 0, 0)); rec.push(fx(t0 + 1000, 3, -4, 6)); assert.equal(rec.mark('off'), true); rec.push(fx(t0 + 2500, 6, -8)); assert.equal(rec.mark('drop', t0 + 2000), true);
  assert.equal(rec.mark('άλλο'), false); assert.equal(rec.push(fx(t0 + 2500, 9, 9)), 'order');
  const f = rec.dump({ app: '1.14.373', device: 'Pixel' }), s = JSON.stringify(f);
  assert.deepEqual(f.fixes[0].slice(0, 3), [0, 0, 0]); assert.deepEqual(f.fixes[1].slice(0, 4), [1000, 3, -4, 6]); assert.deepEqual(f.marks, [[1000, 'off'], [2000, 'drop']]);
  assert.ok(!/34\.6|33\.0/.test(s), 'καμία συντεταγμένη'); assert.ok(!/2026|T08:/.test(s.replace('1.14.373', '')) && !s.includes(String(t0).slice(0, 6)), 'καμία ημερομηνία / απόλυτος χρόνος');
  assert.ok(f.fixes.every(r => r[0] < 1e9) && f.marks.every(m => m[0] < 1e9), 'οι χρόνοι είναι από την αρχή, όχι epoch');
  assert.equal(f.device, 'Pixel'); assert.equal(rec.dump({ app: 'x'.repeat(99), device: 'Ντίνος 34.65°N, 33.02°E <b>' }).device, ' 34.65N 33.02E b'.slice(0, 40)); assert.equal(rec.dump({ app: 'x'.repeat(99) }).app.length, 20);
  f.fixes[0][1] = 999; assert.equal(rec.dump().fixes[0][1], 0, 'το αρχείο είναι αντίγραφο, όχι η εσωτερική μνήμη');
  assert.deepEqual(Object.keys(f).sort(), ['alkyon', 'app', 'cols', 'counts', 'device', 'fixes', 'info', 'marks', 'units', 'v']);
  assert.equal(T.recorder().mark('off'), false, 'σημάδι πριν από το πρώτο στίγμα δεν γράφεται');
});
test('αναπαραγωγή = ζωντανή ροή: το αρχείο ξαναγίνεται στίγματα με ίδιους χρόνους και ίδιες αποστάσεις, γύρω από ψεύτικη αρχή', () => {
  const live = T.tracker({ maxAcc: 99 }), rec = T.recorder(), src = []; for (let i = 0; i < 120; i++) src.push(fx(5000 + i * 1000 + (i % 7) * 37, i * 0.4, -i * 0.4));
  src.forEach(f => { live.push(f); rec.push(f); });
  const again = T.tracker({ maxAcc: 99 }); T.replay(JSON.parse(JSON.stringify(rec.dump()))).forEach(f => assert.equal(again.push(f), 'ok'));
  const A = live.all(), B = again.all(); assert.equal(A.length, B.length);
  assert.equal(A[119].t - A[0].t, B[119].t - B[0].t);
  near(G.dist(A[0].lat, A[0].lon, A[119].lat, A[119].lon), G.dist(B[0].lat, B[0].lon, B[119].lat, B[119].lon), 0.15);
  near(G.bearing(B[0].lat, B[0].lon, B[119].lat, B[119].lon), 135, 0.2); near(B[0].lat, 0, 1e-9);
  assert.throws(() => T.replay({ fixes: [] }), /άκυρο/); assert.throws(() => T.replay({ alkyon: 'sect-track', v: 1, fixes: [[0, 'a', null]] }), /γραμμή 0/); assert.throws(() => T.replay({ alkyon: 'sect-track', v: 2, fixes: [] }), /άκυρο/);
  rec.mark('off'); assert.deepEqual(T.replayMarks(rec.dump(), { t: 500 }), [{ t: 500 + rec.durationMs(), kind: 'off' }]);
});
test('συνθετική διαδρομή: ίδιος σπόρος → ίδιο αρχείο· καθαρή μετατόπιση σωστή· ο θόρυβος είναι συσχετισμένος, όχι λευκός', () => {
  const a = synth({ legs: [{ sec: 600, kn: 0.8, dir: 135 }], noise: 5, tau: 60, seed: 7 }), b = synth({ legs: [{ sec: 600, kn: 0.8, dir: 135 }], noise: 5, tau: 60, seed: 7 });
  assert.deepEqual(a, b); assert.notDeepEqual(a.fixes, synth({ legs: [{ sec: 600, kn: 0.8, dir: 135 }], noise: 5, tau: 60, seed: 8 }).fixes);
  const i = info(a); assert.equal(i.n, 601); assert.equal(i.medianDtMs, 1000); near(i.netM, 247, 20); near(i.netDir, 135, 5); near(i.netKn, 0.8, 0.07);
  /* συσχέτιση του σφάλματος ανάμεσα σε διαδοχικά δευτερόλεπτα (ακίνητη βάρκα): κοντά στο e^(−1/60) ≈ 0,98, όχι κοντά στο 0 */
  const s = synth({ legs: [{ sec: 3000, kn: 0, dir: 0 }], noise: 5, tau: 60, seed: 3 }).fixes; let num = 0, den = 0; for (let k = 1; k < s.length; k++) { num += s[k][1] * s[k - 1][1]; den += s[k - 1][1] * s[k - 1][1]; }
  assert.ok(num / den > 0.9, 'αυτοσυσχέτιση ' + (num / den).toFixed(2));
});
test('συνθετική διαδρομή με κενά και άνισα διαστήματα περνά από τον tracker χωρίς στίγμα εκτός σειράς', () => {
  const f = synth({ legs: [{ sec: 200, kn: 0.5, dir: 300 }, { sec: 200, kn: 0.6, dir: 340 }], jitter: 0.4, drop: 0.1, seed: 11, noise: 4 }), tr = T.tracker({ maxAcc: 99 });
  const r = T.replay(f).map(x => tr.push(x)); assert.ok(r.every(x => x === 'ok')); assert.ok(f.fixes.length < 401 && f.fixes.length > 300); assert.ok(info(f).maxDtMs > 1400);
});
/* έλεγχος agent 23/12 */
test('άλμα ρολογιού (στίγμα στο μέλλον ή ρολόι προς τα πίσω) δεν κλειδώνει τη ροή: μετά από 5 «εκτός σειράς» ξαναρχίζει, με κενό', () => {
  for (const jumpT of [9e12, 5]) { const tr = T.tracker(); for (let i = 1; i <= 10; i++) tr.push(fx(1e6 + i * 1000, i, 0)); let t = jumpT; assert.equal(tr.push(fx(t)), jumpT > 1e7 ? 'ok' : 'order');
    const res = []; for (let i = 1; i <= 12; i++) res.push(tr.push(fx(jumpT > 1e7 ? 1e6 + (10 + i) * 1000 : jumpT + i * 1000, i, 0)));
    assert.ok(res.slice(-6).every(r => r === 'ok'), String(res)); assert.equal(tr.stats().reset, 1); assert.ok(tr.all()[0].gap, 'το πρώτο στίγμα μετά το άλμα σημαδεύεται ως κενό'); assert.ok(tr.stats().held >= 6 && tr.stats().held <= 9); }
  const rec = T.recorder(); for (let i = 0; i < 5; i++) rec.push(fx(1e6 + i * 1000, i, 0)); for (let i = 0; i < 8; i++) rec.push(fx(100 + i * 1000, 5 + i, 0));
  const f = rec.dump(), ts = f.fixes.map(r => r[0]); assert.ok(ts.every((v, i) => i === 0 || v > ts[i - 1]), 'οι χρόνοι του αρχείου μένουν αύξοντες'); assert.equal(f.counts.jump, 1); assert.ok(f.marks.some(m => m[1] === 'jump')); assert.ok(ts[ts.length - 1] < 2e4);
});
test('άκυρες τιμές αισθητήρα (−1, null, πορεία 360+) γίνονται null· στίγμα χωρίς ακρίβεια μετριέται και, με requireAcc, απορρίπτεται', () => {
  const tr = T.tracker(); tr.push(Object.assign(fx(1000), { acc: -1, spd: -1, hdg: -1 })); tr.push(Object.assign(fx(2000), { acc: null, spd: 0.4, hdg: 360 })); tr.push(Object.assign(fx(3000), { acc: 0, spd: 0, hdg: 0 })); tr.push(Object.assign(fx(4000), { acc: 10 }));
  const a = tr.all(); assert.deepEqual([a[0].acc, a[0].spd, a[0].hdg], [null, null, null]); assert.deepEqual([a[1].spd, a[1].hdg], [0.4, null]); assert.deepEqual([a[2].acc, a[2].spd, a[2].hdg], [0, 0, 0]); assert.equal(a.length, 4, 'ακρίβεια ίση με το όριο περνά');
  assert.equal(tr.stats().noacc, 2); assert.equal(T.tracker({ requireAcc: true }).push(Object.assign(fx(1), { acc: -1 })), 'acc');
  const rec = T.recorder(); rec.push(Object.assign(fx(1000), { acc: -1, spd: -1, hdg: 359.7 })); assert.deepEqual(rec.dump().fixes[0].slice(3), [null, null, 0, null]);   /* m-sect-rec2: + στήλη rt */
});
test('παράθυρο με now, ηλικία του νεότερου στίγματος και πραγματική κάλυψη· ρυθμός με κενό', () => {
  const tr = T.tracker(); for (let i = 0; i < 30; i++) tr.push(fx(1000 + i * 1000, i, 0)); tr.push(fx(1000 + 45000, 45, 0)); for (let i = 46; i < 60; i++) tr.push(fx(1000 + i * 1000, i, 0));
  assert.equal(tr.age(1000 + 59000 + 4000), 4000); assert.equal(tr.age(), null); assert.equal(T.tracker().age(5), null);
  assert.deepEqual(tr.span(60), { n: 45, coverMs: 59000, gaps: 1 }); assert.equal(tr.window(10, 1000 + 80000).length, 0, 'μπαγιάτικα στίγματα δεν μπαίνουν στο παράθυρο όταν δοθεί now'); assert.equal(tr.window(30, 1000 + 70000).length, 15);
  assert.equal(tr.rate(60), 1000, 'το κενό των 16″ δεν μετρά στον ρυθμό');
});
test('γεωμετρία στα άκρα: norm360 ποτέ 360, αντιμεσημβρινός, πλάτος 65°, μηδενικό διάνυσμα, γνωστή διόπτευση', () => {
  assert.equal(G.norm360(-1e-15), 0); assert.equal(G.norm360(360), 0); assert.equal(G.norm360(720.5), 0.5); assert.equal(G.vecBearing(0, 0), null);
  const pl = G.plane(10, 179.999), ll = pl.toLL(400, 0); assert.ok(ll.lon < -179.99 && ll.lon >= -180, String(ll.lon)); near(pl.toXY(ll.lat, ll.lon).x, 400, 0.01); near(G.dist(10, 179.999, 10, -179.999), 219, 1);
  const p65 = G.plane(65, 20), d = G.dest(65, 20, 60, 3000), q = p65.toXY(d.lat, d.lon); near(Math.hypot(q.x, q.y), 3000, 3); near(G.vecBearing(q.x, q.y), 60, 0.2);
  near(G.bearing(34.6786, 33.0413, 34.9167, 33.6333), 63.7, 0.3, 'Λεμεσός → Λάρνακα'); near(G.dist(34.6786, 33.0413, 34.9167, 33.6333), 60300, 400);
});
test('στρογγύλεμα 0,1 m: ντριφτ 0,2 kn χωρίς θόρυβο βγαίνει σωστό σε 60″· σημάδι εκτός ορίων δεν γράφει ποτέ απόλυτο χρόνο· όριο γραμμών', () => {
  const f = synth({ legs: [{ sec: 60, kn: 0.2, dir: 250 }], noise: 0, seed: 2 }), i = info(f); near(i.netKn, 0.2, 0.01); near(i.netDir, 250, 1);
  const rec = T.recorder({ maxRows: 3 }); for (let k = 0; k < 6; k++) rec.push(fx(1000 + k * 1000, k, 0)); assert.equal(rec.count(), 3); assert.equal(rec.dump().counts.dropped, 3);
  rec.mark('off', Date.now()); rec.mark('drop', -5); assert.deepEqual(rec.dump().marks, [[2000, 'off'], [0, 'drop']]);
});
test('γεννήτρια: το πρώτο σφάλμα θέσης έχει σωστή διασπορά σε πολλούς σπόρους (όχι 3–4 σ για μικρούς σπόρους)· με jitter κανένα στίγμα πιο κοντά από 0,2 s', () => {
  let s2 = 0; const N = 200; for (let s = 1; s <= N; s++) { const r = synth({ legs: [{ sec: 2, kn: 0, dir: 0 }], noise: 5, tau: 60, seed: s }); assert.deepEqual(r.fixes[0].slice(0, 3), [0, 0, 0]); }
  for (let s = 1; s <= N; s++) { const z = rng(s).n(); s2 += z * z; } const sd = Math.sqrt(s2 / N); assert.ok(sd > 0.8 && sd < 1.2, 'σ πρώτης τιμής ' + sd.toFixed(2));
  for (let s = 1; s <= 40; s++) { const f = synth({ legs: [{ sec: 30.07, kn: 0.5, dir: 10 }, { sec: 20.11, kn: 0.5, dir: 40 }], jitter: 0.4, seed: s, noise: 3 }); for (let k = 1; k < f.fixes.length; k++) assert.ok(f.fixes[k][0] - f.fixes[k - 1][0] >= 199, s + ':' + k); }
});
test('τα νέα αρχεία δεν φορτώνονται ακόμη από την εφαρμογή και δεν αγγίζουν window / document / αποθήκευση', () => {
  const R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  for (const f of ['v4/index.html', 'v4/lazy.js', 'v4/sw.js']) assert.ok(!/sectgeo|sectrack/.test(R(f)), f);
  for (const f of ['v4/sectgeo.js', 'v4/sectrack.js']) assert.ok(!/\b(document|localStorage|indexedDB|navigator|fetch)\b/.test(R(f).replace(/\/\*[\s\S]*?\*\//g, '')), f);
});
