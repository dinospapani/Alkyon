// m-wave-verif2 (Dinos 24/12/2026 05:12 «Ναι»): εργαλείο του πρωτοκόλλου «verification-v2» με την προσθήκη «v2.1»
// (claude/alkyon-verification-v2-step0-2026-12-24.md, brief claude/alkyon-m-wave-verif2-brief-2026-12-24.md).
// Εδώ αποδεικνύονται οι κανόνες του με ΨΕΥΤΙΚΑ δεδομένα: ώρα Κύπρου και αλλαγή ώρας, καμία πληροφορία από το μέλλον, πληρότητα, μητρώο επεισοδίων
// μόνο από μετρήσεις, «είπε ήρεμα, βγήκε αέρας», κοινό δείγμα, έλεγχος τύχης, κλειδαριά ημερών. Το εργαλείο δεν αγγίζει βάση ή δίκτυο.
import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { execFileSync } from 'node:child_process';
import * as V1 from '../../tools/vf-verify-lib.mjs';
import * as V from '../../tools/vf-verify2-lib.mjs'; import * as ST from '../../tools/vf-verify2-stations.mjs'; import { toText, parseArgs, run } from '../../tools/vf-verify2.mjs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), H = 3600e3, iso = t => new Date(t).toISOString();
const TAB = [{ code: 'CA', name: 'ακτή Α', coast_m: 200, cls: 'coast', edge: false, land_km: [99, 99, 99, 0.5, 0.5, 5, 99, 99] }, { code: 'CB', name: 'ακτή Β', coast_m: 300, cls: 'coast', edge: false, land_km: [99, 99, 99, 0.5, 0.5, 5, 99, 99] }, { code: 'LA', name: 'ξηρά Α', coast_m: 4000, cls: 'land', edge: false, land_km: [99, 99, 99, 99, 99, 99, 99, 99] }];

/* ψεύτικος κόσμος: N μέρες από το start· μέτρηση κάθε ώρα του παραθύρου· κάθε μοντέλο ένα run τη μέρα (12:00 UTC της προηγούμενης, διαθέσιμο +5 h) με 60 ωριαίες τιμές.
   obs(si, d, h) και fc[μοντέλο](si, d, h) δίνουν κόμβους ή null (h = τοπική ώρα 5…19, d = δείκτης μέρας). */
function world({ n = 3, start = '2027-01-10', codes = ['CA', 'LA'], obs = () => 6, fc = { refm: () => 6 }, modes = {}, step = {}, hz = {}, wd = () => 180 } = {}) {
  const db = { points: codes.map((c, i) => ({ id: i + 1, code: c, kind: 'station', station: c })), stations: codes.map(c => ({ code: c, src: 'DoM', loc: 1, colocated_with: null })), models: [], runs: [], fc: [], obs: [] };
  Object.keys(fc).forEach((code, i) => db.models.push({ id: i + 1, code, kind: 'wind', mode: modes[code] || 'run' }));
  let rid = 0;
  for (let d = 0; d < n; d++) { const day = V.addDays(start, d), og = V.outing(day), runT = Date.UTC(...V.addDays(day, -1).split('-').map((x, k) => (k === 1 ? +x - 1 : +x)), 12);
    codes.forEach((c, si) => og.hours.forEach((T, k) => { const v = obs(si, d, k + 5); if (v != null) db.obs.push({ station: c, t: iso(T), src: 'DoM', sensor: '', ws: Math.round(v * 10), wd: wd(si, d, k + 5), wd_vrb: false, wg: null, loc: 1, hist: null, retrieved_utc: iso(T + 12 * 60e3), updated_utc: null }); }));
    db.models.forEach(m => { const id = ++rid, sh = step[m.code] || 1; db.runs.push({ id, model_id: m.id, run_utc: iso(runT), available_utc: iso(runT + 5 * H), ident: 'exact', status: 'ok' });
      codes.forEach((c, si) => { const vals = []; for (let t = runT; t < runT + (hz[m.code] || 60) * H; t += sh * H) { const k = og.hours.indexOf(t), v = k < 0 ? 5 : fc[m.code](si, d, k + 5); vals.push(v == null ? null : Math.round(v * 10)); }
        db.fc.push({ run_id: id, point_id: si + 1, var: 1, ver: 1, t0: iso(runT), step_min: sh * 60, vals, retrieved_utc: iso(runT + 5 * H) }); }); }); }
  return db;
}
const O = { stations: TAB, start: '2027-01-10', reps: 2000 };

test('ώρα Κύπρου: 15 ώρες 05–19, D1 = 20:00 της προηγούμενης, D2 = 05:00· χειμώνας, καλοκαίρι και οι δύο μέρες αλλαγής ώρας', () => {
  const w = V.outing('2027-01-15'); assert.equal(w.hours.length, 15); assert.equal(iso(w.hours[0]), '2027-01-15T03:00:00.000Z'); assert.equal(iso(w.hours[14]), '2027-01-15T17:00:00.000Z');
  assert.equal(iso(w.D1), '2027-01-14T18:00:00.000Z'); assert.equal(w.D2, w.hours[0]); assert.equal((w.D2 - w.D1) / H, 9);
  const s = V.outing('2027-07-15'); assert.equal(iso(s.hours[0]), '2027-07-15T02:00:00.000Z'); assert.equal(iso(s.D1), '2027-07-14T17:00:00.000Z');
  const a = V.outing('2027-03-28'), b = V.outing('2027-10-31');                      /* Κύπρος: 28/3/2027 03:00 → 04:00 · 31/10/2027 04:00 → 03:00 */
  assert.equal((a.D2 - a.D1) / H, 8, 'την άνοιξη η νύχτα έχει μία ώρα λιγότερη'); assert.equal((b.D2 - b.D1) / H, 10, 'το φθινόπωρο μία περισσότερη');
  for (const og of [a, b, w, s]) { for (let i = 1; i < 15; i++) assert.equal(og.hours[i] - og.hours[i - 1], H); assert.deepEqual(og.hours.map(V.localHourOf), [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19]); }
  assert.equal(V.addDays('2027-02-28', 1), '2027-03-01'); assert.equal(V.dayDiff('2026-12-22', '2027-03-21'), 89);
});

test('ίδιο αποτέλεσμα όποια ζώνη ώρας κι αν έχει το μηχάνημα', () => {
  const code = "import('./tools/vf-verify2-lib.mjs').then(V=>{const a=V.outing('2027-03-28'),b=V.outing('2027-10-31');console.log(JSON.stringify([a.hours[0],a.D1,b.hours[14],b.D1]))})";
  const out = z => execFileSync(process.execPath, ['-e', code], { cwd: ROOT, env: { ...process.env, TZ: z }, encoding: 'utf8' }).trim();
  assert.equal(out('America/Los_Angeles'), out('Asia/Tokyo')); const a = V.outing('2027-03-28'); assert.equal(JSON.parse(out('America/Los_Angeles'))[0], a.hours[0]);
});

test('pickAt: ποτέ run ή έκδοση που ήρθε μετά τη στιγμή της απόφασης· run χωρίς ώρα διαθεσιμότητας όπως στο v1· πτώση σε παλαιότερο run', () => {
  const T0 = Date.parse('2027-01-10T00:00:00Z'), T = T0 + 30 * H, D = T0 + 20 * H, ver = (ret, vals, t0 = T0) => V1.verIndex([{ ver: 1, t0: iso(t0), step_min: 60, vals, retrieved_utc: iso(ret) }]);
  const full = Array.from({ length: 48 }, () => 80), runs = [{ id: 1, t: T0, av: T0 + 5 * H }, { id: 2, t: T0 + 12 * H, av: D + 60e3 }], ix = { 1: ver(T0 + 5 * H, full), 2: ver(T0 + 17 * H, full.map(() => 200), T0 + 12 * H) };
  assert.equal(V.pickAt(runs, r => ix[r], T, D).run, 1, 'το νέο run έγινε διαθέσιμο 1 λεπτό ΜΕΤΑ το D');
  runs[1].av = D; assert.equal(V.pickAt(runs, r => ix[r], T, D).f, 20, 'διαθέσιμο ακριβώς στο D: μετρά');
  ix[2] = ver(D + 60e3, full.map(() => 200), T0 + 12 * H); assert.equal(V.pickAt(runs, r => ix[r], T, D).run, 1, 'η έκδοση παραλήφθηκε μετά το D');
  runs[1].av = null; ix[2] = ver(T0 + 17 * H, full.map(() => 200), T0 + 12 * H); assert.equal(V.pickAt(runs, r => ix[r], T, D).run, 2, 'χωρίς available_utc: δεκτό, όπως στο v1');
  ix[2] = ver(T0 + 17 * H, [200, 200], T0 + 12 * H); const p = V.pickAt(runs, r => ix[r], T, D); assert.equal(p.run, 1); assert.equal(p.fb, true, 'το νεότερο δεν έφτανε ως το T');
  assert.equal(V.pickAt([{ id: 1, t: T - 169 * H, av: null }], () => ver(T0, full, T - 169 * H), T, D), null, 'run παλαιότερο από 169 ώρες δεν μετρά');
});

test('ισοτιμία με τον Πίνακα Β του v1: ίδια πρόγνωση για την ίδια ώρα και στιγμή απόφασης', () => {
  const db = world({ n: 4, fc: { ma: (si, d, h) => 5 + d + h / 10 } }), b = V1.buildPairs(db), runs = db.runs.map(r => ({ id: r.id, t: V1.ms(r.run_utc), av: V1.ms(r.available_utc) })).sort((x, y) => x.t - y.t);
  const ixOf = r => V1.verIndex(db.fc.filter(q => q.run_id === r && q.point_id === 1)); let n = 0;
  for (const x of b.B.ma) { if (x.p !== 0) continue; const p = V.pickAt(runs, ixOf, x.T, x.D); assert.ok(p, 'το v2 βρίσκει πρόγνωση όπου βρίσκει και το v1'); assert.equal(p.f, x.f); assert.equal(p.run, x.run); n++; }
  assert.ok(n > 50, 'συγκρίθηκαν ' + n + ' ζεύγη');
});

test('πληρότητα: 15 / 15 ώρες αλλιώς «μέρα με κενά»· η μέτρηση κρίνεται χωρίς κανένα μοντέλο', () => {
  const db = world({ n: 3, codes: ['CA'], obs: (si, d, h) => (d === 1 && h === 14 ? null : d === 2 ? 14 : 6) }), B = V.build(db, O);
  assert.deepEqual(B.sd[0].map(c => c.obs.full), [true, false, true]); assert.equal(B.sd[0][1].obs.n, 14); assert.equal(B.sd[0][1].f.refm.D1.full, false); assert.equal(B.sd[0][1].f.refm.D1.sens, true, '14 από 15 κοινές ώρες: μόνο στην ανάλυση ευαισθησίας');
  const r = V.registry(B, 3, 'coast', 11); assert.deepEqual(r.status, ['c', '?', 'x']); assert.equal(r.unknown_days, 1);
  const noModels = V.build({ ...db, models: [], runs: [], fc: [] }, O); assert.deepEqual(V.registry(noModels, 3, 'coast', 11).status, r.status, 'το μητρώο είναι ίδιο με και χωρίς μοντέλα');
  const gap = V.build(world({ n: 2, codes: ['CA'], fc: { refm: (si, d, h) => (d === 0 && h === 9 ? null : 6) } }), O); assert.equal(gap.sd[0][0].obs.full, true); assert.equal(gap.sd[0][0].f.refm.D1.full, false, 'λείπει μία ώρα πρόγνωσης');
});

test('επεισόδια: συνεχόμενες μέρες = ένα· ΜΙΑ μέρα με κενά τις ενώνει, δύο τις χωρίζουν· ήρεμη μέρα τις χωρίζει', () => {
  const ep = pat => { const db = world({ n: pat.length, codes: ['CA'], obs: (si, d, h) => (pat[d] === '?' ? (h === 5 ? null : 6) : pat[d] === 'x' ? 14 : 6) }); return V.registry(V.build(db, O), pat.length, 'coast', 11).episodes; };
  assert.equal(ep('xxx'), 1); assert.equal(ep('x?x'), 1); assert.equal(ep('x??x'), 2); assert.equal(ep('xcx'), 2); assert.equal(ep('cxxcx?xc'), 2); assert.equal(ep('?x?'), 1); assert.equal(ep('ccc'), 0);
});

test('«είπε ήρεμα, βγήκε αέρας»: γνωστό αποτέλεσμα, οριακές τιμές, και μοντέλο που λέει πάντα «αέρας»', () => {
  const rows = [{ d: 0, f: 8, o: 12 }, { d: 1, f: 8, o: 9 }, { d: 2, f: 10.9, o: 11 }, { d: 3, f: 11, o: 10.9 }, { d: 4, f: 13, o: 15 }, { d: 5, f: 9, o: 14 }], t = V.table(rows, 11);
  assert.equal(t.n, 6); assert.equal(t.below, 4); assert.equal(t.false_safe, 3); assert.equal(t.false_safe_pct, 75); assert.equal(t.below_days, 4); assert.equal(t.below_pct, 66.7);
  assert.equal(t.false_safe_strict_pct, 25, 'μόνο το 14,0 είναι ≥ 11 + 3'); assert.equal(t.false_alarm_pct, 50); assert.equal(t.miss_pct, 75); assert.equal(t.csi, 0.2);
  assert.equal(V.table([{ d: 0, f: 4.1 + 6.9, o: 11 }], 11).below, 0, '4,1 + 6,9 είναι 11, όχι 10,9999');
  const loud = V.table(rows.map(x => ({ ...x, f: 30 })), 11); assert.equal(loud.below, 0); assert.equal(loud.false_safe_pct, null, 'χωρίς «ήρεμα» δεν υπάρχει ποσοστό, ποτέ 0 %'); assert.equal(loud.false_alarm_pct, 33.3);
  const e = V.errors([{ f: 8, o: 12 }, { f: 12, o: 10 }, { f: 13, o: 15 }], 11); assert.equal(e.all.bias, -1.33); assert.equal(e.when_fc.n, 2); assert.equal(e.when_fc.bias, 0); assert.equal(e.when_obs.bias, -3);
});

test('μοντέλο ανά 3 ώρες: συγκρίνεται μόνο στις ώρες που δίνει, με μέγιστο μέτρησης στις ίδιες ώρες, δικός του πίνακας', () => {
  const db = world({ n: 2, codes: ['CA'], obs: (si, d, h) => (h === 10 ? 20 : 6), fc: { refm: () => 6, c3: () => 6 }, step: { c3: 3 } }), B = V.build(db, O), x = B.sd[0][0].f.c3.D1;
  assert.equal(B.models.find(m => m.code === 'c3').group, 'coarse'); assert.equal(x.idx.length, 5, 'ώρες 03, 06, 09, 12, 15 UTC'); assert.equal(x.full, true);
  assert.equal(x.omax, 6, 'η ριπή της ώρας 10 τοπική (08 UTC) δεν είναι ώρα του μοντέλου'); assert.equal(B.sd[0][0].f.refm.D1.omax, 20);
});

test('κατεύθυνση την ώρα του μεγίστου: θάλασσα / αβέβαιο / στεριά· κάτω από 5 κόμβους ή χωρίς διεύθυνση → καμία κατηγορία', () => {
  const mk = (wd, obs = (si, d, h) => (h === 12 ? 16 : 6)) => V.build(world({ n: 1, codes: ['CA'], obs, wd: () => wd }), O).sd[0][0].obs.dcls;
  assert.equal(mk(180), 'sea'); assert.equal(mk(225), 'unsure'); assert.equal(mk(0), 'land'); assert.equal(mk(null), null); assert.equal(mk(180, () => 4), null, 'μέγιστο 4 κόμβοι: η διεύθυνση δεν μετρά');
  assert.equal(ST.dir8(350), 0); assert.equal(ST.dir8(22.5), 1); assert.equal(ST.dir8(337.5), 0); assert.equal(ST.dir8(337.4), 7); assert.equal(ST.dir8(-10), 0); assert.equal(ST.kmClass(3), 'sea'); assert.equal(ST.kmClass(3.1), 'unsure'); assert.equal(ST.kmClass(10.1), 'land');
});

test('παγωμένος πίνακας σταθμών: 15 σταθμοί, 7 ακτή και 8 ξηρά, έγκυρες τιμές', () => {
  assert.equal(ST.STATIONS.length, 15); assert.equal(new Set(ST.STATIONS.map(s => s.code)).size, 15); assert.equal(ST.STATIONS.filter(s => s.cls === 'coast').length, 7);
  for (const s of ST.STATIONS) { assert.equal(s.land_km.length, 8); assert.ok(s.land_km.every(k => k >= 0 && k <= 99)); assert.equal(s.cls, s.coast_m <= 1000 ? 'coast' : 'land'); }
  const g = c => ST.STATIONS.find(s => s.code === c); assert.equal(ST.dirClass(g('LCLK'), 225), 'unsure', 'ΝΔ στο αεροδρόμιο Λάρνακας: 8,6 km ξηράς'); assert.equal(ST.dirClass(g('LIMASSOL'), 270), 'unsure'); assert.equal(ST.dirClass(g('LCPH'), 200), 'sea'); assert.equal(g('TEPAK').edge, true); assert.equal(g('LCRA').cls, 'land');
  assert.ok(!ST.STATIONS.some(s => s.code === 'FANEROMENI'));
});

test('persistence: μόνο μέτρηση που είχε ΠΑΡΑΛΗΦΘΕΙ ως τη στιγμή της απόφασης', () => {
  const db = world({ n: 2, codes: ['CA'] }), og = V.outing('2027-01-11'), add = (t, ws, ret) => db.obs.push({ station: 'CA', t: iso(t), src: 'DoM', sensor: '', ws: ws * 10, wd: 180, wd_vrb: false, wg: null, loc: 1, hist: null, retrieved_utc: iso(ret), updated_utc: null });
  add(og.D1 - 30 * 60e3, 9, og.D1 - 10 * 60e3); add(og.D1 - 5 * 60e3, 25, og.D1 + 60e3);            /* η δεύτερη μετρήθηκε πριν το D1 αλλά παραλήφθηκε μετά */
  const c = V.build(db, O).sd[0][1]; assert.equal(c.pers.D1.fmax, 9); assert.equal(c.pers.D1.full, true);
  assert.equal(c.pers.D2.full, false, 'καμία μέτρηση τις 2 ώρες πριν τις 05:00 → χωρίς persistence'); assert.equal(V.build(db, O).sd[0][0].pers.D1.full, false, 'πρώτη μέρα: τίποτα πριν από τις 20:00');
});

test('κλειδαριά από τα δεδομένα: κάτω από 60 μόνο πλήθη· 60–89 περιγραφικά· 90 / 180 / 365 επίσημα με το δικό τους α· κόβει στο τελευταίο σημείο', () => {
  const g = n => { const x = V.gate(n); return [x.stage, x.checkpoint, x.alpha, x.use]; };
  assert.deepEqual(g(59), ['counts', 0, null, 59]); assert.deepEqual(g(60), ['descriptive', 60, null, 60]); assert.deepEqual(g(89), ['descriptive', 60, null, 60]); assert.deepEqual(g(90), ['formal', 90, 0.015, 90]);
  assert.deepEqual(g(100), ['formal', 90, 0.015, 90]); assert.deepEqual(g(179), ['formal', 90, 0.015, 90]); assert.deepEqual(g(180), ['formal', 180, 0.015, 180]); assert.deepEqual(g(364), ['formal', 180, 0.015, 180]); assert.deepEqual(g(400), ['formal', 365, 0.02, 365]);
  assert.ok(Math.abs(Object.values(V.ALPHA).reduce((a, b) => a + b, 0) - 0.05) < 1e-12, 'το συνολικό 5 % μοιράζεται στις τρεις επίσημες αξιολογήσεις');
});

/* κόσμος για την επίσημη σύγκριση: αέρας 14 kn τις ζυγές μέρες, 6 τις μονές (45 φουρτούνες σε 90 μέρες)· η αναφορά λέει πάντα 8 («ήρεμα»)·
   το καλό μοντέλο λέει 15 τις ζυγές και 8 τις μονές· το «ίδιο» λέει ό,τι και η αναφορά. */
const cmpWorld = n => world({ n, codes: ['CA', 'CB'], obs: (si, d) => (d % 2 === 0 ? 14 : 6), fc: { refm: () => 8, good: (si, d) => (d % 2 === 0 ? 15 : 8), same: () => 8 } });
const CO = { ...O, ref: 'refm', family: ['good', 'same'] };

test('κάτω από 60 μέρες: ούτε το κείμενο ούτε το JSON έχουν ποσοστό ή σφάλμα ανά μοντέλο', () => {
  const r = V.report(cmpWorld(59), CO), j = JSON.stringify(r); assert.equal(r.gate.stage, 'counts'); assert.equal(r.tables, undefined); assert.equal(r.compare, undefined); assert.equal(r.persistence, undefined);
  for (const k of ['false_safe', 'bias', 'mae', 'csi', 'diff_pts', 'verdict']) assert.ok(!j.includes('"' + k), 'το JSON δεν έχει «' + k + '»');
  assert.equal(r.registry.find(x => x.cls === 'coast' && x.thr === 11).episodes, 30); assert.equal(r.coverage.models.good.D1, 118); assert.ok(toText(r).includes('ΜΟΝΟ ΠΛΗΘΗ'));
});

test('60–89 μέρες: πίνακες ανά μοντέλο, καμία σύγκριση', () => {
  const r = V.report(cmpWorld(75), CO), c = r.tables.refm.cells.find(x => x.dk === 'D1' && x.cls === 'coast' && x.thr === 11); assert.equal(r.gate.checkpoint, 60); assert.equal(r.compare, undefined);
  assert.equal(c.n, 120, '60 μέρες × 2 σταθμοί: οι μέρες 61–75 δεν μπαίνουν'); assert.equal(c.below_pct, 100); assert.equal(c.false_safe_pct, 50); assert.equal(r.tables.good.cells.find(x => x.dk === 'D2' && x.cls === 'coast' && x.thr === 11).false_safe_pct, 0);
  const t = toText(r); assert.ok(t.includes('ΠΕΡΙΓΡΑΦΙΚΑ')); assert.ok(t.includes('ΑΥΤΟ ΔΕΙΧΝΕΙ Η ΕΦΑΡΜΟΓΗ')); assert.ok(t.includes('ΤΙ ΔΕΝ ΚΑΛΥΠΤΕΙ')); assert.ok(!t.includes('ΕΠΙΣΗΜΗ ΣΥΓΚΡΙΣΗ'));
});

test('μέρα 90: επίσημη σύγκριση απέναντι στην αναφορά· «χαμηλότερο ποσοστό» μόνο με όλες τις προϋποθέσεις· Holm σε όλη την οικογένεια', () => {
  const r = V.report(cmpWorld(90), CO), cell = (m, thr, cls = 'coast', dk = 'D1') => r.compare.cells.find(c => c.model === m && c.thr === thr && c.cls === cls && c.dk === dk);
  assert.equal(r.compare.family_size, 2 * 2 * 2 * 3); assert.equal(r.compare.alpha, 0.015);
  const g = cell('good', 11); assert.equal(g.diff_pts, -50); assert.equal(g.episodes, 45); assert.equal(g.below_days_model, 45); assert.equal(g.below_days_ref, 90); assert.equal(g.verdict, 'χαμηλότερο ποσοστό από την αναφορά'); assert.ok(g.p_holm < 0.015);
  assert.equal(cell('same', 11).verdict, 'καμία διαφορά που να στέκει'); assert.equal(cell('same', 11).diff_pts, 0);
  assert.equal(cell('good', 17).verdict, 'δεν φτάνει το δείγμα'); assert.equal(cell('good', 17).why, 'few_episodes'); assert.equal(cell('good', 11, 'land').p, 1, 'κελί χωρίς σταθμούς μένει στην οικογένεια με p = 1');
  const t = toText(r); assert.ok(t.includes('ΕΠΙΣΗΜΗ ΣΥΓΚΡΙΣΗ (μέρα 90)')); assert.ok(t.includes('Δεν σημαίνει «συνολικά καλύτερο μοντέλο»')); assert.ok(!/συνολικά καλύτερο(?! μοντέλο»)/.test(t));
});

test('μέρα 100 = μέρα 90: οι μέρες μετά το σημείο ελέγχου δεν αλλάζουν τίποτα', () => {
  const a = V.report(cmpWorld(90), CO), b = V.report(cmpWorld(100), CO); assert.equal(b.gate.days, 100); assert.equal(b.gate.checkpoint, 90);
  assert.deepEqual(b.compare, a.compare); assert.deepEqual(b.tables, a.tables); assert.deepEqual(b.registry, a.registry);
});

test('κοινό δείγμα: μέρα που λείπει από το ένα μοντέλο βγαίνει από τη σύγκριση και για την αναφορά· ο δικός του πίνακας κρατά το δικό του δείγμα', () => {
  const db = world({ n: 90, codes: ['CA', 'CB'], obs: (si, d) => (d % 2 === 0 ? 14 : 6), fc: { refm: () => 8, good: (si, d, h) => (d < 10 && h === 9 ? null : d % 2 === 0 ? 15 : 8) }, hz: { good: 36 } });   /* run 36 ωρών: δεν υπάρχει παλαιότερο run να καλύψει το κενό */
  const r = V.report(db, { ...CO, family: ['good'] }), c = r.compare.cells.find(x => x.thr === 11 && x.cls === 'coast' && x.dk === 'D1');
  assert.equal(c.common, 160); assert.equal(c.below_days_ref, 80, 'οι 10 πρώτες μέρες δεν μετρούν ούτε για την αναφορά'); assert.equal(r.tables.refm.cells.find(x => x.thr === 11 && x.cls === 'coast' && x.dk === 'D1').n, 180);
});

test('έλεγχος τύχης: ίδιο αποτέλεσμα με τον ίδιο σπόρο, χωρίς παρονομαστή δεν δίνει p, μεγάλη διαφορά φαίνεται, καμία διαφορά δεν φαίνεται', () => {
  const big = Array.from({ length: 90 }, (_, d) => [d % 3 === 0 ? 1 : 0, 2, d % 3 === 0 ? 0 : 1, 2]), a = V.bootCompare(big, { reps: 2000 }), b = V.bootCompare(big, { reps: 2000 });
  assert.deepEqual(a, b); assert.equal(a.diff, -16.7); assert.equal(a.by_block.length, 3); assert.ok(a.p < 0.01, 'p = ' + a.p); assert.ok(a.by_block[0].hi < 0);
  const rr = V1.rng(5), mixed = Array.from({ length: 90 }, () => [rr() < 0.3 ? 1 : 0, 2, rr() < 0.5 ? 1 : 0, 2]); assert.notDeepEqual(V.bootCompare(mixed, { reps: 500, seed: 7 }).by_block, V.bootCompare(mixed, { reps: 500, seed: 8 }).by_block, 'άλλος σπόρος, άλλα τραβήγματα');
  const none = V.bootCompare(Array.from({ length: 90 }, () => [1, 2, 1, 2]), { reps: 500 }); assert.equal(none.diff, 0); assert.equal(none.p, 1);
  assert.equal(V.bootCompare(Array.from({ length: 30 }, () => [0, 0, 1, 2]), { reps: 100 }).ok, false); assert.equal(V.bootCompare([], { reps: 100 }).p, 1);
  const sparse = Array.from({ length: 60 }, (_, d) => (d === 0 ? [1, 1, 0, 1] : [0, 0, 0, 0])), s = V.bootCompare(sparse, { reps: 500 }); assert.equal(s.ok, false); assert.equal(s.why, 'bad_replicates'); assert.equal(s.p, 1);
});

test('Holm: γνωστό παράδειγμα· τα κελιά με p = 1 μετρούν στο μέγεθος της οικογένειας', () => {
  const r = V.holm([0.01, 0.04, 0.03]).map(x => Math.round(x * 1e6) / 1e6); assert.deepEqual(r, [0.03, 0.06, 0.06]);
  assert.deepEqual(V.holm([0.001, 1, 1, 1]).map(x => Math.round(x * 1e6) / 1e6), [0.004, 1, 1, 1]); assert.deepEqual(V.holm([]), []);
});

test('προσομοίωση: δύο μοντέλα ίδιας πραγματικής ακρίβειας σπάνια βγαίνουν «διαφορετικά»', () => {
  const rnd = V1.rng(42), sims = 200; let falsePos = 0;
  for (let s = 0; s < sims; s++) { const day = []; let wind = false;
    for (let d = 0; d < 120; d++) { wind = rnd() < (wind ? 0.6 : 0.3);                        /* ο αέρας κρατά μέρες: γι' αυτό τα μπλοκ */
      const x = [0, 0, 0, 0]; for (let st = 0; st < 4; st++) { if (rnd() < 0.7) { x[1]++; if (wind && rnd() < 0.5) x[0]++; } if (rnd() < 0.7) { x[3]++; if (wind && rnd() < 0.5) x[2]++; } } day.push(x); }
    if (V.bootCompare(day, { reps: 300, seed: s + 1 }).p < 0.05) falsePos++; }
  assert.ok(falsePos / sims <= 0.1, 'ψεύτικοι νικητές ' + falsePos + ' στις ' + sims + ' (όριο 10 % με α = 5 %)');
});

test('εργαλείο γραμμής εντολών: διαβάζει φάκελο, γράφει JSON, δεν έχει επιλογή που να παρακάμπτει τους κανόνες', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vf2-')), db = world({ n: 5, start: V.START_DAY, codes: ['POLIS', 'PAPHOS'], fc: { icon_seamless: () => 6, ecmwf_ifs: () => 7 }, modes: { icon_seamless: 'product' } });
  for (const t of ['points', 'models', 'stations', 'runs', 'fc', 'obs']) fs.writeFileSync(path.join(dir, t + '.json'), JSON.stringify(db[t]));
  const js = path.join(dir, 'out.json'), txt = run([dir, '--json', js]), r = JSON.parse(fs.readFileSync(js, 'utf8'));
  assert.equal(r.protocol, 'verification-v2.1'); assert.equal(r.gate.days, 5); assert.equal(r.meta.stations.POLIS.cls, 'coast'); assert.equal(r.meta.stations.PAPHOS.cls, 'land'); assert.equal(r.ref, 'icon_seamless');
  assert.ok(txt.includes('ΜΟΝΟ ΠΛΗΘΗ')); assert.ok(txt.includes('ΠΩΣ ΔΙΑΒΑΖΕΤΑΙ')); assert.ok(txt.includes('είπε ήρεμα, βγήκε αέρας')); assert.ok(txt.includes('μέρα με κενά'));
  for (const bad of ['--boot', '--seed', '--force', '--days', '--today']) assert.throws(() => parseArgs(['x', bad, '1']), /άγνωστη επιλογή/);
  assert.equal(execFileSync(process.execPath, [path.join(ROOT, 'tools', 'vf-verify2.mjs'), dir], { encoding: 'utf8' }).trim(), txt.trim());
  fs.rmSync(dir, { recursive: true, force: true });
});

test('σταθμός εκτός πίνακα ή χωρίς μετρήσεις δεν μπαίνει και δηλώνεται', () => {
  const db = world({ n: 2, codes: ['CA', 'ZZ'] }); db.points.push({ id: 9, code: 'LA', kind: 'station', station: 'LA' }); const B = V.build(db, O);
  assert.deepEqual(B.st.map(s => s.code), ['CA']); assert.equal(B.meta.skipped.ZZ, 'not_in_table'); assert.equal(B.meta.skipped.LA, 'no_obs');
});

test('το v1 δεν άλλαξε: ίδιο πρωτόκολλο και ίδιες σταθερές', () => {
  assert.equal(V1.PROTOCOL, 'verification-v1'); assert.deepEqual(V1.THR, [11, 17, 22]); assert.deepEqual(V1.TOL_MIN, { DoM: 10, METAR: 20 }); assert.equal(V.REPS, 40000); assert.deepEqual(V.BLOCKS, [3, 5, 7]);
  assert.deepEqual(V.CHECKPOINTS, [60, 90, 180, 365]); assert.equal(V.REF, 'icon_seamless'); assert.deepEqual(V.FAMILY, ['ecmwf_ifs', 'icon_eu', 'icon_global', 'gfs_global']); assert.equal(V.START_DAY, '2026-12-22');
});

test('η τελευταία μέρα μετρά μόνο όταν το παράθυρό της έχει κλείσει: μισή μέρα δεν ανοίγει το σημείο ελέγχου', () => {
  const full = cmpWorld(90), half = cmpWorld(90); half.obs = half.obs.filter(o => !(V.dayKey(V1.ms(o.t)) === V.addDays('2027-01-10', 89) && V.localHourOf(V1.ms(o.t)) > 12));
  assert.equal(V.build(full, CO).meta.days_all, 90); const b = V.build(half, CO); assert.equal(b.meta.days_all, 89, 'η 90ή μέρα έχει μετρήσεις μόνο ως τις 12:00'); assert.equal(V.report(half, CO).gate.stage, 'descriptive');
  assert.equal(V.build(world({ n: 1, start: '2027-01-05' }), O).meta.days_all, 0, 'δεδομένα πριν από τη σταθερή αρχή δεν μετρούν');
});

test('σύγκριση μόνο ωριαίου με ωριαίο· διάστημα 95 % και μέσος ανά σταθμό στον πίνακα· οι αποκλίσεις από τα κλειδωμένα γράφονται', () => {
  const db = world({ n: 90, codes: ['CA', 'CB'], obs: (si, d) => (d % 2 === 0 ? 14 : 6), fc: { refm: () => 8, c3: () => 8 }, step: { c3: 3 } }), r = V.report(db, { ...CO, family: ['c3'] });
  assert.ok(r.compare.cells.every(c => c.why === 'not_hourly' && c.p === 1 && c.verdict === 'δεν φτάνει το δείγμα'));
  const c = r.tables.refm.cells.find(x => x.dk === 'D1' && x.cls === 'coast' && x.thr === 11); assert.equal(c.false_safe_pct, 50); assert.equal(c.false_safe_station_mean_pct, 50); assert.equal(c.stations_with_below, 2);
  assert.ok(Array.isArray(c.false_safe_ci) && c.false_safe_ci[0] <= 50 && c.false_safe_ci[1] >= 50, 'διάστημα γύρω από το 50 %: ' + c.false_safe_ci); assert.ok(c.errors.all.rmse != null && c.errors.all.p90abs != null);
  assert.deepEqual(r.meta.overrides, ['stations', 'start', 'ref', 'family', 'reps']); assert.ok(toText(r).includes('ΟΧΙ ΜΕ ΤΑ ΚΛΕΙΔΩΜΕΝΑ')); assert.equal(r.coverage.detail.refm.D1.sens_12of15, 180);
  const g = V.report(cmpWorld(90), CO).compare.cells.find(x => x.model === 'good' && x.thr === 11 && x.cls === 'coast' && x.dk === 'D1'); assert.equal(g.model_common.below_pct, 50); assert.equal(g.ref_common.below_pct, 100); assert.equal(g.model_common.csi, 1); assert.equal(g.ref_common.csi, 0);
});

test('αραιό μοντέλο με άλλη φάση (runs 03 / 09 UTC, βήμα 6 ωρών) βρίσκει τις ώρες του· μία αδέσποτη σειρά 3 ωρών δεν κάνει αραιό ένα ωριαίο μοντέλο', () => {
  const db = world({ n: 2, codes: ['CA'], fc: { refm: () => 6, c6: () => 7 }, step: { c6: 6 } }); for (const r of db.runs) if (r.model_id === 2) { r.run_utc = iso(V1.ms(r.run_utc) + 3 * H); r.available_utc = iso(V1.ms(r.available_utc) + 2 * H); }
  for (const f of db.fc) if (db.runs.find(r => r.id === f.run_id).model_id === 2) f.t0 = iso(V1.ms(f.t0) + 3 * H);
  const B = V.build(db, O), x = B.sd[0][1].f.c6.D1; assert.equal(B.models.find(m => m.code === 'c6').step_h, 6); assert.deepEqual(x.idx.map(i => new Date(B.days[1].hours[i]).getUTCHours()), [3, 9, 15]); assert.equal(x.full, true); assert.equal(x.fmax, 5, 'τιμές του run εκτός του δικού του παραθύρου: 5 στον ψεύτικο κόσμο');
  const one = world({ n: 3, codes: ['CA'] }); one.fc[0].step_min = 180; assert.equal(V.build(one, O).models[0].group, 'hourly');
});

test('λείπει η αναφορά ή μοντέλο της οικογένειας: το κελί μένει στην οικογένεια με p = 1· το --json χωρίς όνομα αρχείου απορρίπτεται', () => {
  const r = V.report(cmpWorld(90), { ...CO, family: ['good', 'ghost'] }); assert.equal(r.compare.family_size, 24); assert.ok(r.compare.cells.filter(c => c.model === 'ghost').every(c => c.why === 'no_model' && c.p === 1 && c.p_holm === 1));
  assert.ok(V.report(cmpWorld(90), { ...CO, ref: 'nope' }).compare.cells.every(c => c.why === 'no_model'));
  assert.throws(() => parseArgs(['x', '--json']), /όνομα αρχείου/); assert.throws(() => parseArgs(['x', '--json', '--other']), /όνομα αρχείου/);
});

test('μία μέτρηση με λάθος ημερομηνία στο μέλλον δεν ξεκλειδώνει σημείο ελέγχου', () => {
  const db = world({ n: 10, codes: ['CA'] }), og = V.outing('2028-06-01'); db.obs.push({ ...db.obs[0], t: iso(og.hours[14]), retrieved_utc: iso(og.hours[14] + 60e3) });
  const B = V.build(db, O); assert.equal(B.meta.days_all, 10); assert.equal(B.meta.last_day, V.addDays('2027-01-10', 9)); assert.equal(V.report(db, O).gate.stage, 'counts');
  const gap = world({ n: 40, codes: ['CA'], obs: (si, d) => (d >= 5 && d < 34 ? null : 6) }); assert.equal(V.build(gap, O).meta.days_all, 40, 'κενό 29 ημερών (βλάβη σταθμών) δεν σταματά τη μέτρηση');
  const long = world({ n: 45, codes: ['CA'], obs: (si, d) => (d >= 5 && d < 40 ? null : 6) }); assert.equal(V.build(long, O).meta.days_all, 5, 'κενό πάνω από 30 μέρες: η μέτρηση σταματά εκεί και το λέει το πλήθος');
});
