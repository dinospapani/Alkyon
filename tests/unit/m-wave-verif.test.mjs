// m-wave-verif (Dinos 21/12 21:55 «Ναι», 22/12 21:31 «Πάμε»): script του Βήματος 3α, πρωτόκολλο «verification-v1»
// (claude/alkyon-wave-step3-plan-2026-12-21.md). Εδώ αποδεικνύονται οι κανόνες του: καμία πληροφορία από το μέλλον, ίδιο δείγμα,
// ανεξάρτητα επεισόδια, αντιστοίχιση μετρήσεων. Όλα με ψεύτικα δεδομένα· το script δεν αγγίζει βάση ή δίκτυο.
import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import os from 'node:os'; import { execFileSync } from 'node:child_process';
import * as V from '../../tools/vf-verify-lib.mjs'; import { loadRows, toText, parseArgs, run } from '../../tools/vf-verify.mjs';
const R2 = x => Math.round(x * 100) / 100;
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), H = 3600e3, T0 = Date.parse('2026-12-21T00:00:00Z'), iso = t => new Date(t).toISOString();

/* μικρός ψεύτικος κόσμος: 2 σταθμοί ΤΜ, 2 μοντέλα run + 1 προϊόν */
function world(o = {}) {
  const db = { points: [{ id: 1, code: 'S1', kind: 'station', station: 'S1' }, { id: 2, code: 'S2', kind: 'station', station: 'S2' }, { id: 31, code: 'SEA', kind: 'sea', station: null }],
    models: [{ id: 1, code: 'ma', kind: 'wind', mode: 'run' }, { id: 2, code: 'mb', kind: 'wind', mode: 'run' }, { id: 3, code: 'prod', kind: 'wind', mode: 'product' }, { id: 11, code: 'wave', kind: 'wave', mode: 'est' }],
    stations: [{ code: 'S1', src: 'DoM', loc: 1, colocated_with: null }, { code: 'S2', src: 'DoM', loc: 1, colocated_with: null }], runs: [], fc: [], obs: [] };
  let rid = 0;
  db.run = (model_id, at, { avail = 5, ident = 'exact', status = 'ok' } = {}) => { db.runs.push({ id: ++rid, model_id, run_utc: iso(at), available_utc: avail == null ? null : iso(at + avail * H), ident, status }); return rid; };
  db.series = (run_id, point_id, t0, vals, { v = 1, ver = 1, ret } = {}) => db.fc.push({ run_id, point_id, var: v, ver, t0: iso(t0), step_min: 60, vals, retrieved_utc: iso(ret ?? t0 + 5 * H) });
  db.ob = (station, t, ws, x = {}) => db.obs.push({ station, t: iso(t), src: x.src || 'DoM', sensor: x.sensor || '', ws: ws == null ? null : Math.round(ws * 10), wd: x.wd ?? 270, wd_vrb: !!x.vrb, wg: x.wg == null ? null : Math.round(x.wg * 10), loc: x.loc === undefined ? 1 : x.loc, hist: x.hist || null, retrieved_utc: x.ret === null ? null : iso(x.ret ?? t + 12 * 60e3), updated_utc: x.upd ? iso(x.upd) : null });
  return db;
}
const hours = n => Array.from({ length: n }, (_, i) => i);

test('seriesAt: τιμή ανά ώρα από την ΠΡΩΤΗ έκδοση που την έχει· κενό δεν γίνεται 0· έκδοση μετά το D αγνοείται', () => {
  const rows = [{ ver: 1, t0: iso(T0), step_min: 60, vals: [100, null, 120], retrieved_utc: iso(T0 + 1 * H) }, { ver: 2, t0: iso(T0), step_min: 60, vals: [999, 110, 999, 130], retrieved_utc: iso(T0 + 4 * H) }];
  const all = V.seriesAt(rows);
  assert.deepEqual([...all.entries()].sort((a, b) => a[0] - b[0]).map(e => e[1]), [100, 110, 120, 130], 'η νεότερη έκδοση συμπληρώνει μόνο ό,τι έλειπε');
  const early = V.seriesAt(rows, T0 + 2 * H);
  assert.equal(early.has(T0 + 1 * H), false, 'η ώρα που λείπει ΔΕΝ γίνεται 0 και δεν παίρνει τιμή από έκδοση που ήρθε μετά'); assert.equal(early.size, 2);
  assert.equal(V.seriesAt([{ ver: 1, t0: iso(T0), step_min: 180, vals: [1, 2], retrieved_utc: iso(T0) }]).has(T0 + 3 * H), true, 'βήμα 3 ωρών');
});

test('Πίνακας Β: ποτέ run ή σειρά που ήρθε ΜΕΤΑ την ώρα απόφασης', () => {
  const db = world(), T = T0 + 48 * H, D = T - V.DLEAD[0] * H;   /* ζώνη 0–3 h → D = T − 2 h */
  db.ob('S1', T, 10);
  const old = db.run(1, T0, { avail: 5 }); db.series(old, 1, T0, hours(60).map(() => 80), { ret: T0 + 5 * H });
  const late = db.run(1, T0 + 36 * H, { avail: 11.5 }); db.series(late, 1, T0 + 36 * H, hours(30).map(() => 200), { ret: T0 + 47.6 * H });   /* διαθέσιμο 30′ ΜΕΤΑ το D */
  const b = V.buildPairs(db).B.ma.filter(x => x.T === T);
  const z0 = b.find(x => x.bin === 0); assert.equal(z0.run, old, 'στη ζώνη 0–3 h το νέο run δεν ήταν ακόμη διαθέσιμο → μετρά το παλιό'); assert.equal(z0.f, 8);
  for (const x of b) assert.ok(x.D < x.T && x.D === x.T - V.DLEAD[x.bin] * H, 'η απόφαση είναι πάντα πριν από την ώρα ισχύος');
  /* run διαθέσιμο, αλλά η ΣΕΙΡΑ του σημείου λήφθηκε μετά το D */
  const db2 = world(); db2.ob('S1', T, 10);
  const r1 = db2.run(1, T0, { avail: 5 }); db2.series(r1, 1, T0, hours(60).map(() => 80));
  const r2 = db2.run(1, T0 + 36 * H, { avail: 5 }); db2.series(r2, 1, T0 + 36 * H, hours(30).map(() => 200), { ret: D + 60e3 });
  assert.equal(V.buildPairs(db2).B.ma.find(x => x.T === T && x.bin === 0).run, r1, 'σειρά με ώρα λήψης μετά το D δεν μετρά, ακόμη κι αν το run είχε βγει');
  /* νεότερη ΕΚΔΟΣΗ της ίδιας σειράς μετά το D: μετρά η τιμή της έκδοσης που είχαμε */
  const db3 = world(); db3.ob('S1', T, 10); const r = db3.run(1, T0 + 36 * H, { avail: 3 });
  db3.series(r, 1, T0 + 36 * H, hours(30).map(i => (i === 12 ? null : 90)), { ret: T0 + 39 * H }); db3.series(r, 1, T0 + 36 * H, hours(30).map(() => 150), { ver: 2, ret: D + 60e3 });
  assert.equal(V.buildPairs(db3).B.ma.find(x => x.T === T && x.bin === 0), undefined, 'η ώρα που έλειπε στο D δεν συμπληρώνεται από έκδοση που ήρθε αργότερα');
});

test('Πίνακας Β, τυχαίος κόσμος με πολλές εκδόσεις: κάθε ζεύγος είναι ΑΚΡΙΒΩΣ το νεότερο run που ήταν στα χέρια μας στο D', () => {
  const rnd = V.rng(7), db = world();
  for (let h = 0; h < 96; h++) { db.ob('S1', T0 + h * H, 5 + rnd() * 10); db.ob('S2', T0 + h * H + 5 * 60e3, 5 + rnd() * 10); }
  for (let k = 0; k < 14; k++) { const at = T0 - 24 * H + k * 6 * H, id = db.run(1 + (k % 2), at, { avail: 3 + rnd() * 6 });
    for (const p of [1, 2]) { const ret = at + (4 + rnd() * 8) * H; db.series(id, p, at, hours(72).map(() => (rnd() < 0.25 ? null : Math.round(50 + rnd() * 100))), { ret });
      db.series(id, p, at, hours(72).map(() => Math.round(50 + rnd() * 100)), { ver: 2, ret: ret + (1 + rnd() * 10) * H }); } }
  const x = V.buildPairs(db), runs = new Map(db.runs.map(r => [r.id, r])); let n = 0, older = 0;
  /* ανεξάρτητος, αργός υπολογισμός: για κάθε (σημείο, T, ζώνη) ψάχνουμε όλα τα runs του μοντέλου */
  const naive = (model, pid, T, D) => { let best = null; for (const r of db.runs) { if (r.model_id !== model || Date.parse(r.run_utc) > D || Date.parse(r.available_utc) > D) continue;
      let v = null; for (const f of db.fc.filter(q => q.run_id === r.id && q.point_id === pid && q.var === 1).sort((a, b) => a.ver - b.ver)) { if (Date.parse(f.retrieved_utc) > D) continue; const i = (T - Date.parse(f.t0)) / H; if (Number.isInteger(i) && i >= 0 && i < f.vals.length && f.vals[i] != null) { v = f.vals[i]; break; } }
      if (v != null && (!best || Date.parse(r.run_utc) > Date.parse(best.r.run_utc))) best = { r, v }; } return best; };
  for (const [c, mid] of [['ma', 1], ['mb', 2]]) { const got = new Map(x.B[c].map(q => [q.s, q]));
    for (const [pi, th] of x.truth) for (const T of th.keys()) for (let b = 0; b < V.BINS.length; b++) { const D = T - V.DLEAD[b] * H, w = naive(mid, pi + 1, T, D), g = got.get(((T / H) * 32 + pi) * 8 + b);
      if (!w) { assert.equal(g, undefined); continue; } n++; assert.equal(g.run, w.r.id); assert.equal(g.f, w.v / 10); assert.equal(g.D, D); if (db.runs.some(r => r.model_id === mid && Date.parse(r.run_utc) > Date.parse(w.r.run_utc) && Date.parse(r.run_utc) <= T)) older++; } }
  assert.ok(n > 400, 'το test όντως έβγαλε ζεύγη (' + n + ')'); assert.ok(older > 50, 'και σε πολλά από αυτά υπήρχε νεότερο run που ΔΕΝ έπρεπε να χρησιμοποιηθεί (' + older + ')');
});

test('Persistence: μόνο ό,τι ΕΙΧΑΜΕ ΠΑΡΑΛΑΒΕΙ ως την ώρα απόφασης, με την τιμή που ξέραμε τότε· το «ιδανικό» κρατιέται χωριστά', () => {
  const db = world(), T = T0 + 10 * H, D = T - 2 * H; db.ob('S1', T, 20);
  db.ob('S1', D + 5 * 60e3, 99); db.ob('S1', D, 15, { ret: D + 60 * 60e3 }); db.ob('S1', D - 20 * 60e3, 7, { ret: D - 5 * 60e3 });
  const x = V.buildPairs(db), op = x.P.op.find(q => q.T === T && q.bin === 0), id = x.P.ideal.find(q => q.T === T && q.bin === 0);
  assert.equal(op.f, 7, 'η μέτρηση των 08:00 παραλήφθηκε 09:00 → στις 08:00 ξέραμε μόνο αυτή των 07:40'); assert.equal(op.o, 20); assert.equal(R2(op.age), 0.33);
  assert.equal(id.f, 15, 'ιδανικό: η μέτρηση της ώρας D σαν να ήταν αμέσως διαθέσιμη· ποτέ μέτρηση ΜΕΤΑ το D');
  /* διορθωμένο δελτίο μετά το D: μετρά η τιμή που ήταν ενεργή στο D */
  const o = { t: D - 10 * 60e3, ws: 12, loc: 1, ret: D - 5 * 60e3, upd: D + 30 * 60e3, was: [{ from: D - 5 * 60e3, until: D + 30 * 60e3, ws: 8, loc: 1 }], amb: [] };
  assert.equal(V.knownWs(o, D), 8); assert.equal(V.knownWs(o, D + H), 12); assert.equal(V.knownWs(o, D - H), null); assert.equal(V.knownWs({ ...o, was: [] }, D), null, 'διορθώθηκε μετά το D και δεν ξέρουμε τι ίσχυε → δεν χρησιμοποιείται');
  assert.equal(V.knownWs({ t: D, ws: 5, ret: null, upd: null, was: [] }, D + H), null, 'χωρίς ώρα παραλαβής δεν υποθέτουμε ότι την είχαμε');
  assert.equal(V.obsKnown([{ t: D - 3 * H, ws: 1, ret: D - 3 * H, upd: null, was: [] }], D), null, 'μέτρηση παλαιότερη από 2 ώρες δεν είναι «τώρα»'); assert.equal(V.obsBefore([{ t: D - 30 * 60e3, ws: 1 }], D, 10), null);
  /* η ποιότητα κρίνεται με ό,τι ξέραμε ΤΟΤΕ. Προηγούμενη μέτρηση 6 kn· μέτρηση 8 kn που διορθώθηκε ΜΕΤΑ το D (σε 12 kn), με 4 παραλλαγές: */
  const sc = (locAtD, locNow, ambSeen) => { const w = world(); w.ob('S1', T, 20); w.ob('S1', D - 30 * 60e3, 6, { ret: D - 25 * 60e3 });
    const h = [{ applied: true, ws: 80, loc: locAtD, from: iso(D - 5 * 60e3), until: iso(D + 30 * 60e3) }]; if (ambSeen) h.push({ applied: false, amb: true, ws: 70, seen: iso(ambSeen) });
    w.ob('S1', D - 10 * 60e3, 12, { ret: D - 5 * 60e3, upd: D + 30 * 60e3, loc: locNow, hist: h }); return V.buildPairs(w).P.op.find(q => q.T === T && q.bin === 0).f; };
  assert.equal(sc(1, 1), 8); assert.equal(sc(1, 2), 8, 'ο σταθμός «μετακινήθηκε» ΜΕΤΑ το D: τότε η μέτρηση ήταν έγκυρη'); assert.equal(sc(2, 1), 6, 'στο D η μέτρηση ήταν δηλωμένη σε άλλη θέση: τότε δεν θα τη χρησιμοποιούσαμε');
  assert.equal(sc(1, 1, D + 40 * 60e3), 8, 'αμφιβολία που φάνηκε ΜΕΤΑ το D δεν σβήνει ό,τι ξέραμε'); assert.equal(sc(1, 1, D - 60e3), 6, 'αμφιβολία γνωστή ΠΡΙΝ από το D → δεν τη χρησιμοποιούμε');
  const dn = world(); dn.ob('S1', T, 20); dn.ob('S1', D, 15, { ret: null }); assert.equal(V.buildPairs(dn).P.op.length, 0); assert.ok(V.buildPairs(dn).P.ideal.length > 0);
  const hist = [{ applied: true, ws: 80, from: iso(D - 5 * 60e3), until: iso(D + 30 * 60e3) }, { applied: false, amb: false, ws: 999 }], dc = world(); dc.ob('S1', T, 20); dc.ob('S1', D - 10 * 60e3, 12, { ret: D - 5 * 60e3, upd: D + 30 * 60e3, hist });
  assert.equal(V.buildPairs(dc).P.op.find(q => q.T === T && q.bin === 0).f, 8, 'από την εξαγωγή ως το ζεύγος: η τιμή πριν από τη διόρθωση');
  const pm = V.buildPairs(db, { obsMode: 'mean' }).P.ideal.find(q => q.T === T && q.bin === 0); assert.equal(pm.f, 11, 'με ωριαίο μέσο: μόνο μετρήσεις ως το D (7 και 15)');
});

test('Αντιστοίχιση: πλησιέστερη μέτρηση ±10′ (METAR ±20′), διεύθυνση μόνο ≥ 5 kn και όχι VRB, ριπή κενή ≠ 0', () => {
  const rows = [{ t: T0 - 9 * 60e3, ws: 4 }, { t: T0 + 4 * 60e3, ws: 6 }, { t: T0 + 30 * 60e3, ws: 9 }];
  assert.deepEqual([V.obsAt(rows, T0, 10).o.ws, V.obsAt(rows, T0, 10).dt], [6, 4]); assert.equal(V.obsAt([], T0, 10), null); assert.equal(V.obsHour([], T0), null);
  assert.equal(V.obsAt([{ t: T0 + 11 * 60e3, ws: 6 }], T0, 10), null, '11′ μακριά → κανένα ζεύγος για το ΤΜ'); assert.equal(V.obsAt([{ t: T0 + 18 * 60e3, ws: 6 }], T0, 20).dt, 18, 'METAR ως 20′');
  assert.equal(V.obsAt([{ t: T0 - 5 * 60e3, ws: 1 }, { t: T0 + 5 * 60e3, ws: 2 }], T0, 10).o.ws, 1, 'ισοπαλία → η παλαιότερη');
  const db = world(), T = T0 + 30 * H, r = db.run(1, T0); db.series(r, 1, T0, hours(40).map(() => 100)); db.series(r, 1, T0, hours(40).map(() => 90), { v: 2 }); db.series(r, 1, T0, hours(40).map(() => 180), { v: 3 });
  db.ob('S1', T, 4, { wd: 90 }); db.ob('S1', T + H, 12, { vrb: true, wd: null }); db.ob('S1', T + 2 * H, 12, { wd: 100 });
  db.ob('S1', T + 3 * H - 40 * 60e3, 9, { wg: 22 }); db.ob('S1', T + 3 * H - 20 * 60e3, 9, { wg: null }); db.ob('S1', T + 3 * H, 9, { wg: 15 });
  const a = V.pairsA(V.buildPairs(db).A.ma), at = t => a.find(x => x.T === t);
  assert.equal(at(T).od, null, 'κάτω από 5 kn: χωρίς διεύθυνση'); assert.equal(at(T + H).od, null, 'VRB: χωρίς διεύθυνση'); assert.equal(at(T + 2 * H).od, 100); assert.equal(at(T + 2 * H).fd, 90);
  assert.equal(at(T + 2 * H).og, null, 'καμία μέτρηση με ριπή στην ώρα → κενό, ΟΧΙ μηδέν'); assert.equal(at(T + 3 * H).og, 22, 'μέγιστη ριπή στο (T−1h, T]');
  assert.equal(V.gustMetrics(a).n, 1, 'ριπές: μόνο ζεύγη με ριπή και στις δύο πλευρές'); assert.equal(V.gustMetrics(a).exploratory, true);
});

test('Μετρήσεις που μπαίνουν: δηλωμένος αισθητήρας, αρχική θέση, χωρίς αμφίβολη διόρθωση· δύο αδήλωτοι αισθητήρες → το σημείο μένει έξω', () => {
  const db = world(); db.ob('S1', T0, 5); db.ob('S1', T0 + H, 5, { loc: 2 }); db.ob('S1', T0 + 2 * H, null); db.ob('S1', T0 + 3 * H, 5, { hist: [{ applied: false, amb: true }] }); db.ob('S1', T0 + 4 * H, 5, { hist: [{ applied: true, amb: false }] }); db.ob('S1', T0 + 5 * H, 5, { src: 'METAR' });
  const u = V.usableObs(db.obs, 'S1'); assert.equal(u.rows.length, 2); assert.deepEqual(u.drop, { other_sensor: 0, no_ws: 1, moved: 1, amb: 1 });
  db.ob('S2', T0, 5); db.ob('S2', T0, 6, { sensor: 'RUNWAY 01' }); assert.equal(V.usableObs(db.obs, 'S2').skip, 'sensors'); assert.equal(V.buildPairs(db).meta.skipped.S2, 'sensors');
  const o = [{ station: 'LCLK', t: iso(T0), src: 'DoM', sensor: 'RUNWAY 22', ws: 50, loc: 1 }, { station: 'LCLK', t: iso(T0), src: 'DoM', sensor: 'RUNWAY 04', ws: 70, loc: 1 }, { station: 'LCLK', t: iso(T0), src: 'METAR', sensor: '', ws: 60, loc: 1 }];
  const l = V.usableObs(o, 'LCLK'); assert.equal(l.rows.length, 1); assert.equal(l.rows[0].ws, 5, 'ένας δηλωμένος αισθητήρας ανά αεροδρόμιο'); assert.equal(V.usableObs(o.map(x => ({ ...x, station: 'LCRA' })), 'LCRA').rows[0].ws, 6, 'LCRA: METAR');
});

test('Σταθμοί στην ίδια θέση μετρούν μία φορά', () => {
  const db = world(); db.stations[1].colocated_with = 'S1'; db.ob('S1', T0 + 30 * H, 5); db.ob('S2', T0 + 30 * H, 5); const r = db.run(1, T0); db.series(r, 1, T0, hours(40).map(() => 50)); db.series(r, 2, T0, hours(40).map(() => 50));
  const x = V.buildPairs(db); assert.equal(x.meta.skipped.S2, 'colocated'); assert.ok(V.pairsA(x.A.ma).length > 0 && V.pairsA(x.A.ma).every(q => x.pts[q.p] === 'S1'));
  const d2 = world(); d2.stations[1].colocated_with = 'S1'; d2.ob('S2', T0 + 30 * H, 5); assert.equal(V.buildPairs(d2).meta.skipped.S2, undefined, 'αν ο δίδυμος δεν έχει μετρήσεις, ο άλλος ΔΕΝ πετιέται');
});

test('Πίνακας Α: ορίζοντας από την ώρα του run· run με εκτιμώμενη ταυτότητα δεν μετρά ως ακριβές· σημεία θάλασσας και κύμα έξω', () => {
  const db = world(); for (const h of [1, 4, 30, 100, 167]) db.ob('S1', T0 + h * H, 10);
  const r = db.run(1, T0); db.series(r, 1, T0, hours(169).map(() => 100)); const e = db.run(2, T0, { ident: 'estimated' }); db.series(e, 1, T0, hours(169).map(() => 100));
  const f = db.run(1, T0 + 6 * H, { status: 'failed' }); db.series(f, 1, T0 + 6 * H, hours(10).map(() => 100)); const w = db.run(11, T0); db.series(w, 31, T0, hours(10).map(() => 100), { v: 10 });
  const x = V.buildPairs(db), am = V.pairsA(x.A.ma); assert.deepEqual(am.map(q => q.bin).sort(), [0, 1, 4, 6, 7]); assert.equal(V.pairsA(x.A.mb).length, 0); assert.equal(x.A.wave, undefined); assert.ok(am.every(q => q.run === r));
  assert.deepEqual(x.meta.runs, { ma: { exact: 1 }, mb: { estimated: 1 } }, 'τα runs μετριούνται μία φορά, όχι ανά σταθμό· τα αποτυχημένα έξω'); assert.equal(x.B.mb.length > 0, true, 'στον Β μετρά ό,τι είχαμε στα χέρια μας');
  assert.equal(V.binOf(3), 1); assert.equal(V.binOf(168), -1); assert.equal(V.binOf(-1), -1);
});

test('Μετρικά: bias = πρόγνωση − μέτρηση· P95 υποεκτίμησης· διανυσματικό RMSE· ίσο βάρος ανά σταθμό', () => {
  const m = V.metrics([{ f: 10, o: 14, fd: 0, od: 0 }, { f: 10, o: 8, fd: 90, od: 270 }]);
  assert.equal(m.bias, -1); assert.equal(m.mae, 3); assert.equal(m.rmse, 3.16); assert.equal(m.p95under, 3.8); assert.equal(m.dir_mae, 90); assert.equal(m.vrmse, 13.04);
  assert.equal(V.metrics([]).n, 0);
  const st = [{ p: 'a', f: 10, o: 10 }, { p: 'a', f: 10, o: 10 }, { p: 'a', f: 10, o: 10 }, { p: 'b', f: 10, o: 6 }], s = V.metricsByStation(st, 1);
  assert.equal(s.mae, 2, 'κάθε σταθμός ίσο βάρος'); assert.equal(V.metricsByStation(st, 2).mae, 0, 'σταθμός με πολύ λίγα ζεύγη δεν μπαίνει'); assert.equal(V.metricsByStation(st).stations, 0);
  assert.deepEqual(V.under([{ f: 10, o: 13 }, { f: 10, o: 16 }, { f: 10, o: 9 }, { f: 10, o: 12.9 }]), { n: 4, by3_pct: 50, by5_pct: 25, worst: 6 });
  assert.deepEqual(V.under([{ f: 1.1, o: 4.1 }, { f: 3.2, o: 8.2 }]), { n: 2, by3_pct: 100, by5_pct: 50, worst: 5 }, 'ακριβώς στο όριο μετρά (4,1 − 1,1 είναι 3 κόμβοι, όχι 2,9999…)'); assert.equal(V.metrics([{ f: 10, o: 10 }, { f: 10, o: 10 }, { f: 10, o: 10 }, { f: 10, o: 6 }]).mae, 1);
});

test('Υπερβάσεις: ώρες, επεισόδια, ανεξάρτητα γεγονότα και μέρες χωριστά· τα επεισόδια ορίζονται από τις μετρήσεις, όχι από το βήμα του μοντέλου', () => {
  const P = (p, h, f, o) => ({ p, T: T0 + h * H, f, o });
  const pairs = [P(0, 1, 5, 12), P(0, 2, 12, 13), P(0, 4, 5, 12), P(0, 9, 5, 15), P(0, 10, 5, 15), P(0, 30, 20, 5), P(1, 1, 5, 12), P(0, 1, 5, 12)];
  const e = V.exceed(pairs, 11);
  assert.equal(e.n, 7, 'το ίδιο (σταθμός, ώρα) μετρά μία φορά'); assert.equal(e.hours, 6); assert.equal(e.episodes, 3, 'σταθμός 0: 1–4 και 9–10 · σταθμός 1: 1'); assert.equal(e.events, 2, 'τα επεισόδια των δύο σταθμών στην ίδια ώρα είναι ΕΝΑ γεγονός'); assert.equal(e.days, 1);
  assert.deepEqual([e.hit, e.miss, e.fa, e.cn], [1, 5, 1, 0]); assert.equal(e.missed_pct, 83.3); assert.equal(e.false_alarm_pct, 50); assert.equal(e.episodes_missed, 2); assert.equal(e.events_missed, 1); assert.equal(e.strong, false);
  assert.deepEqual(e.top, { p: 0, pct: 83 }); assert.equal(e.err_when_obs, -7);
  /* μοντέλο με βήμα 6 ωρών: οι μετρήσεις δείχνουν ΕΝΑ επεισόδιο 12 ωρών· χωρίς τις μετρήσεις θα έβγαιναν 3 */
  const th = new Map([[0, new Map(hours(13).map(h => [T0 + h * H, 14]))]]), reg = V.eventRegistry(th, 11), six = [P(0, 0, 5, 14), P(0, 6, 5, 14), P(0, 12, 5, 14)];
  assert.equal(V.exceed(six, 11).episodes, 3); assert.equal(V.exceed(six, 11, reg).episodes, 1); assert.equal(V.exceed(six, 11, reg).events, 1); assert.equal(V.exceed(six, 11, reg).truth_hours, 13);
  /* το μητρώο γεγονότων είναι ΙΔΙΟ για όλα τα μοντέλα: σταθμός Α με αέρα 00:00 και 06:00, σταθμός Β 00:00, 03:00, 06:00 = ΕΝΑ γεγονός,
     είτε το μοντέλο καλύπτει μόνο τον Α είτε και τους δύο */
  const t2 = new Map([[0, new Map([[T0, 14], [T0 + 6 * H, 14]])], [1, new Map([[T0, 14], [T0 + 3 * H, 14], [T0 + 6 * H, 14]])]]), r2 = V.eventRegistry(t2, 11);
  assert.deepEqual([r2.hours, r2.episodes, r2.events], [5, 3, 1]); const onlyA = [P(0, 0, 5, 14), P(0, 6, 5, 14)], both = [...onlyA, P(1, 0, 5, 14), P(1, 3, 5, 14), P(1, 6, 5, 14)];
  assert.equal(V.exceed(onlyA, 11, r2).events, 1); assert.equal(V.exceed(both, 11, r2).events, 1); assert.equal(V.exceed(onlyA, 11, r2).truth_events, 1); assert.equal(V.exceed(onlyA, 11, r2).episodes, 2);
  /* γεγονός που το μοντέλο δεν είχε καθόλου πρόγνωση = «χωρίς κάλυψη», όχι «δεν έγινε» */
  const t3 = new Map([[0, new Map([[T0, 14], [T0 + 40 * H, 14]])]]), r3 = V.eventRegistry(t3, 11), e3 = V.exceed([P(0, 0, 12, 14), P(0, 20, 5, 5)], 11, r3);
  assert.deepEqual([e3.events, e3.truth_events, e3.events_uncovered, e3.events_missed, e3.truth_hours, e3.hours], [1, 2, 1, 0, 2, 1]);
  assert.deepEqual([V.eventRegistry(new Map([[0, new Map([[T0, 14], [T0 + 3 * H, 14], [T0 + 7 * H, 14]])]]), 11).episodes, V.eventRegistry(new Map(), 11).events], [2, 0], 'κενό ακριβώς 3 ωρών ενώνει, 4 ωρών χωρίζει');
  /* «ισχυρό» μετρά ΓΕΓΟΝΟΤΑ: 30 σταθμοί την ίδια ώρα = 1 γεγονός· 30 χωριστές φορές = 30 */
  assert.equal(V.exceed(hours(30).map(i => P(i, 5, 12, 12)), 11).strong, false); assert.equal(V.exceed(hours(30).map(i => P(i, 5, 12, 12)), 11).episodes, 30);
  const many = hours(30).map(i => P(0, i * 10, 12, 12)); assert.equal(V.exceed(many, 11).strong, true); assert.equal(V.exceed(many, 11).events, 30);
  assert.equal(V.exceed([P(0, 21, 5, 12), P(0, 22, 5, 12)], 11).days, 2, 'μέρες με ώρα Κύπρου (22:00 UTC = επόμενη μέρα)'); assert.equal(V.exceed([P(0, 22, 5, 12), P(0, 23, 5, 12)], 11).days, 1);
  assert.equal(V.exceed([], 11).hours, 0); assert.equal(V.exceed([P(0, 1, 5, 5)], 11).top, null); assert.equal(V.exceed([P(0, 1, 5, 12), P(0, 1, 20, 12)], 11).err_when_obs, -7, 'δύο ζεύγη για την ίδια ώρα (ανακατεμένοι ορίζοντες): μετρά το πρώτο· γι\' αυτό η αναφορά δίνει κάθε ορίζοντα χωριστά');
});

test('Ίδιο δείγμα: η σύγκριση κρατά μόνο ό,τι έχουν ΟΛΑ τα μοντέλα· η διαθεσιμότητα μετριέται απέναντι στις ΜΕΤΡΗΣΕΙΣ, ανά ζώνη', () => {
  const k = (h, f, bin = 0) => ({ s: h * 8 + bin, p: 0, T: T0 + h * H, bin, f, o: 10, D: T0 + h * H - V.DLEAD[bin] * H });
  const by = { ma: [1, 2, 3, 4].map(h => k(h, 10)), mb: [3, 4, 5].map(h => k(h, 14)) }, s = V.sameSample(by, ['ma', 'mb']);
  assert.equal(s.n, 2); assert.equal(s.by.ma.length, 2); assert.equal(s.by.mb.length, 2); assert.deepEqual(s.by.ma.map(x => x.s), s.by.mb.map(x => x.s));
  const truth = new Map([[0, new Map(hours(10).map(h => [T0 + h * H, { o: 10 }]))]]);
  assert.equal(V.availability(by.ma, truth, 0), 40, '4 από τις 10 ώρες με μέτρηση· όχι 4 από τις 5 που έτυχε να έχουν τα μοντέλα'); assert.equal(V.availability(by.mb, truth, 0), 30); assert.equal(V.availability(by.ma, truth, 1), 0);
  assert.equal(V.availability(by.ma, truth, 0, T0 + 1 * H), 28.6, 'ώρες με απόφαση πριν από την αρχή της συλλογής δεν μετρούν ούτε πάνω ούτε κάτω (2 από 7)');
});

test('Ετυμηγορία: μέρες του ΚΟΙΝΟΥ δείγματος· «καλύτερο» μόνο με αξιόπιστη ΚΑΙ ≥ 0,5 kn διαφορά· λίγα blocks ή λίγες επαναλήψεις → κανένα συμπέρασμα', () => {
  const rnd = V.rng(3), mk = (n, ea, eb) => { const a = [], b = []; for (let h = 0; h < n; h++) { const o = 10 + rnd() * 5, s = h, T = T0 + h * H; a.push({ s, T, f: o + ea + (rnd() - 0.5), o }); b.push({ s, T, f: o + eb + (rnd() - 0.5), o }); } return [a, b]; };
  const [a, b] = mk(24 * 30, 0.5, 3);
  assert.equal(V.verdict(a.slice(0, 24 * 10), b.slice(0, 24 * 10), { n: 300 }).verdict, 'too-early', '10 μέρες κοινού δείγματος, όσες μέρες κι αν έχει το αρχείο');
  const v = V.verdict(a, b, { n: 300, comparisons: 28 }); assert.equal(v.verdict, 'a'); assert.equal(v.days, 31); assert.deepEqual(v.boots.map(x => x.blockH), [24, 48, 72]);
  assert.ok(v.boots.every(x => x.reps >= 20 / (0.05 / 28)), 'οι επαναλήψεις ανεβαίνουν ώστε το άκρο να μην είναι η ακραία επανάληψη (' + v.boots[0].reps + ')');
  assert.equal(V.verdict(b, a, { n: 300 }).verdict, 'b'); assert.deepEqual(V.verdict(a, b, { n: 300, seed: 5 }), V.verdict(a, b, { n: 300, seed: 5 }));
  const [c, d] = mk(24 * 30, 1, 1.2); assert.equal(V.verdict(c, d, { n: 300 }).verdict, 'equivalent', 'διαφορά 0,2 kn: όχι πρακτικά σημαντική');
  /* ακριβώς κάτω από το όριο: 0,4997 kn στρογγυλεύεται σε 0,500 στην οθόνη, αλλά η ετυμηγορία κρίνεται με πλήρη ακρίβεια */
  const ea = [], eb = []; for (let h = 0; h < 24 * 30; h++) { const T = T0 + h * H; ea.push({ s: h, T, f: 10.2, o: 10 }); eb.push({ s: h, T, f: 10.6997, o: 10 }); }
  const vb = V.verdict(ea, eb, { n: 300 }); assert.equal(vb.boots[0].diff, -0.5); assert.ok(Math.abs(vb.boots[0].raw.diff) < 0.5); assert.notEqual(vb.verdict, 'a', 'διαφορά 0,4997: ΟΧΙ «καλύτερο»');
  eb.forEach(x => { x.f = 10.7003; }); assert.equal(V.verdict(ea, eb, { n: 300 }).verdict, 'a');
  assert.deepEqual(V.bootDiff(a, b, { blockH: 24 }), V.bootDiff([...a].reverse(), [...b].sort(() => 0.5 - rnd()), { blockH: 24 }), 'η σειρά των γραμμών της εξαγωγής δεν αλλάζει το αποτέλεσμα');
  const [e, f] = mk(24 * 16, 0.5, 3); assert.equal(V.verdict(e, f, { n: 300 }).verdict, 'inconclusive', '16 μέρες: με blocks 72 ωρών είναι λιγότερα από 8 → κανένα συμπέρασμα, όσο μεγάλη κι αν φαίνεται η διαφορά');
  assert.equal(V.verdict(a, b, { n: 300, comparisons: 1e6 }).verdict, 'inconclusive', 'τόσες συγκρίσεις που δεν φτάνουν οι επαναλήψεις → κανένα συμπέρασμα');
  const few = V.bootDiff(a.slice(0, 48), b.slice(0, 48), { blockH: 24 }); assert.equal(few.ok, false); assert.equal(few.lo, null); assert.equal(few.blocks, 2);
  const w = V.bootDiff(a, b, { blockH: 24, alpha: 0.05 }), w2 = V.bootDiff(a, b, { blockH: 24, alpha: 0.05 / 50 }); assert.ok(w2.hi - w2.lo > w.hi - w.lo, 'διόρθωση για πολλές συγκρίσεις = πιο φαρδύ διάστημα');
  /* χωρίς πραγματική διαφορά: σε 40 δοκιμές δεν βγαίνει ποτέ «καλύτερο» */
  let wrong = 0; for (let i = 0; i < 40; i++) { const [g, h] = mk(24 * 30, 1, 1); if (['a', 'b'].includes(V.verdict(g, h, { n: 300, seed: i }).verdict)) wrong++; } assert.equal(wrong, 0);
});

test('Αναφορά από άκρη σε άκρη: πίνακες Α και Β, συγκρίσεις μόνο σε ίδιο δείγμα, ακριβή runs και προϊόν χωριστά', () => {
  const rnd = V.rng(11), db = world();
  for (let h = 0; h < 72; h++) for (const s of ['S1', 'S2']) db.ob(s, T0 + h * H, 8 + rnd() * 8, { wg: 15 });
  for (let k = 0; k < 10; k++) { const at = T0 - 48 * H + k * 12 * H; for (const m of [1, 2]) { const id = db.run(m, at, { avail: 4 }); for (const p of [1, 2]) for (const v of [1, 2, 3]) db.series(id, p, at, hours(m === 2 ? 30 : 100).map(() => Math.round(80 + rnd() * 80)), { v, ret: at + 5 * H }); }
    const pr = db.run(3, at + H, { avail: null, ident: 'product' }); for (const p of [1, 2]) db.series(pr, p, at, hours(100).map(() => 100), { ret: at + H }); }
  const r = V.report(db, { boot: 200 });
  assert.equal(r.protocol, 'verification-v1'); assert.equal(r.A.ma.length, 8); assert.ok(r.B.ma[0].n > 0 && r.B.prod[0].n > 0);
  assert.ok(r.compare_B.length > 0); assert.ok(r.compare_B.every(x => x.a !== 'prod' && x.b !== 'prod'), 'το «προϊόν» δεν συγκρίνεται με ακριβή runs');
  assert.ok(r.compare_B.every(x => x.verdict === 'too-early'), '3 μέρες δεδομένων: καμία ετυμηγορία');
  for (const c of r.compare_B) { const i = V.BINS.findIndex(b => b.join('–') + ' h' === c.bin); assert.ok(c.n <= Math.min(r.B.ma[i].n, r.B.mb[i].n)); assert.equal(c.availability_a, r.B.ma[i].availability_pct); }
  assert.ok(r.B.ma[4].availability_pct > r.B.mb[4].availability_pct, 'το μοντέλο με κοντά runs έχει μικρότερη διαθεσιμότητα στις 36 h'); assert.ok(r.persistence[0].n > 0 && r.ideal_persistence[0].n > 0);
  assert.deepEqual(r.B.ma[0].provenance.ident_pct, { exact: 100 }); assert.deepEqual(r.B.prod[0].provenance.ident_pct, { product: 100 }); assert.ok(r.B.ma[0].provenance.run_age_h_median >= 4, 'το run πίσω από την πρόγνωση είναι ώρες παλαιότερο από την απόφαση');
  assert.equal(r.B.ma[0].provenance.fallback_pct, 0);
  /* νεότερο run που φτάνει μόνο 10 ώρες (όπως τα ενδιάμεσα του icon_eu): για ώρα πιο μακριά μετρά το παλαιότερο, και αυτό ΓΡΑΦΕΤΑΙ */
  const df = world(), Tf = T0 + 40 * H; df.ob('S1', Tf, 10); const long = df.run(1, T0, { avail: 2 }); df.series(long, 1, T0, hours(60).map(() => 70), { ret: T0 + 3 * H }); const short = df.run(1, T0 + 12 * H, { avail: 2 }); df.series(short, 1, T0 + 12 * H, hours(10).map(() => 200), { ret: T0 + 15 * H });
  const bf = V.buildPairs(df).B.ma.find(q => q.T === Tf && q.bin === 3); assert.deepEqual([bf.run, bf.f, bf.fb, bf.age, bf.id], [long, 7, true, 22, 'exact']); assert.equal(V.provenance([bf]).fallback_pct, 100); assert.equal(V.provenance([]).n, 0);
  assert.ok(r.B.ma[0].vs_persistence.n > 0 && r.B.ma[0].vs_persistence.n <= r.B.ma[0].n && r.B.ma[0].vs_persistence.ratio > 0, 'MAE απέναντι στο persistence στο ίδιο δείγμα');
  assert.deepEqual(r.stations_B.ma.map(g => g.lead_h), [2, 5, 9, 18], 'ανά σταθμό: κάθε ορίζοντας χωριστά'); assert.deepEqual(r.stations_B.ma[0].rows.map(x => x.p), ['S1', 'S2']); assert.equal(r.stations_B.ma[0].rows[0].n, r.B.ma[0].n / 2); assert.ok(r.B.ma[0].gust.n > 0);
  assert.equal(r.truth_exceed.length, 3); assert.ok(r.truth_exceed[0].hours > 0); assert.equal(r.exceed_B.ma[0].thr[0].truth_events, r.exceed_B.mb[0].thr[0].truth_events);
  assert.deepEqual(JSON.stringify(V.report(db, { boot: 200 })), JSON.stringify(r), 'ίδια δεδομένα → ίδια αναφορά');
  const m = V.report(db, { boot: 100, obsMode: 'mean' }); assert.equal(m.meta.obsMode, 'mean'); assert.ok(m.B.ma[0].n > 0);
  /* ωριαίος μέσος: μοναδική μέτρηση 10:10 ανήκει στην ώρα 11:00 (διάστημα 10:00–11:00], όχι στις 10:00 */
  const dm = world(); dm.ob('S1', T0 + 10 * H + 10 * 60e3, 9); assert.deepEqual([...V.buildPairs(dm, { obsMode: 'mean' }).truth.get(0).keys()], [T0 + 11 * H]); assert.deepEqual([...V.buildPairs(dm).truth.get(0).keys()], [T0 + 10 * H]);
  /* αέρας που μετρήθηκε αλλά κανένα μοντέλο δεν είχε πρόγνωση: ΔΕΝ γράφεται «καμία ώρα πάνω από το όριο» */
  const dw = world(); for (let h = 0; h < 6; h++) dw.ob('S1', T0 + h * H, 15); const rw = dw.run(1, T0 + 100 * H); dw.series(rw, 1, T0 + 100 * H, [50]); const tw = toText(V.report(dw));
  assert.match(tw, /≥11 κόμβοι · μετρήθηκαν 6 ώρες σε 1 γεγονότα/); assert.doesNotMatch(tw, /≥11 κόμβοι: καμία ώρα/); assert.match(tw, /≥17 κόμβοι: καμία ώρα με ΜΕΤΡΗΣΗ/);
  const dz = world(); for (let h = 20; h < 26; h++) dz.ob('S1', T0 + h * H, 15); dz.ob('S1', T0 + 60 * H, 3); const rz = dz.run(1, T0 + 50 * H, { avail: 1 }); dz.series(rz, 1, T0 + 50 * H, hours(20).map(() => 30), { ret: T0 + 51 * H });
  assert.match(toText(V.report(dz)), /ma\s+2 h πριν\s+ΧΩΡΙΣ ΚΑΛΥΨΗ/, 'πρόγνωση μόνο σε ήρεμες ώρες: «χωρίς κάλυψη», όχι «δεν έγινε»');
  /* πρόγνωση 23 kn με μέτρηση 5 kn, χωρίς καμία πραγματική υπέρβαση: η άδικη προειδοποίηση ΦΑΙΝΕΤΑΙ στο κείμενο */
  const dfa = world(); for (let h = 20; h < 26; h++) dfa.ob('S1', T0 + h * H, 5); const rfa = dfa.run(1, T0, { avail: 1 }); dfa.series(rfa, 1, T0, hours(40).map(() => 230), { ret: T0 + 2 * H }); const tfa = toText(V.report(dfa));
  assert.match(tfa, /≥22 κόμβοι: καμία ώρα με ΜΕΤΡΗΣΗ/); assert.match(tfa, /ma\s+2 h πριν\s+6 ώρες με πρόγνωση ≥22 που δεν βγήκαν/);
  /* πίνακας ανά σταθμό: αέρας ΜΟΝΟ στον S2 δεν γράφεται ως «γεγονός χωρίς κάλυψη» του S1 */
  const ds = world(); for (let h = 20; h < 26; h++) { ds.ob('S1', T0 + h * H, 5); ds.ob('S2', T0 + h * H, 15); } const rs = ds.run(1, T0, { avail: 1 }); for (const pp of [1, 2]) ds.series(rs, pp, T0, hours(40).map(() => 60), { ret: T0 + 2 * H });
  const st = V.report(ds).stations_B.ma[0].rows; assert.deepEqual([st[0].p, st[0].strong_wind.truth_events, st[0].strong_wind.events_uncovered, st[0].strong_wind.truth_hours], ['S1', 0, 0, 0]); assert.deepEqual([st[1].p, st[1].strong_wind.truth_events, st[1].strong_wind.events_missed], ['S2', 1, 1]);
  const txt = toText(r); assert.match(txt, /verification-v1/); assert.match(txt, /ΜΟΝΟ περιγραφικά/); assert.match(txt, /ΑΡΝΗΤΙΚΟ = η πρόγνωση έδειχνε ΛΙΓΟΤΕΡΟ αέρα/); assert.match(txt, /ΑΝΑ ΣΤΑΘΜΟ/); assert.match(txt, /too-early/);
});

test('Κενά και ελλιπή δεδομένα: τίποτα δεν σκάει και το κενό δεν γίνεται ποτέ 0', () => {
  const e = { points: [], models: [], stations: [], runs: [], fc: [], obs: [] }; const r0 = V.report(e); assert.deepEqual(r0.compare_B, []); assert.equal(r0.meta.days, 0); assert.match(toText(r0), /0 σε χρήση/);
  const db = world(), T = T0 + 30 * H; db.ob('S1', T, 10); db.ob('S1', T + H, 10); db.obs.push({ station: 'S1', t: iso(T + 2 * H), src: 'DoM', ws: 100 });   /* χωρίς sensor / hist / loc */
  const r = db.run(1, T0, { avail: null }); db.fc.push({ run_id: r, point_id: 1, var: 1, ver: 1, t0: iso(T0), step_min: 60, vals: null, retrieved_utc: iso(T0 + H) });
  db.series(r, 1, T0, hours(40).map(i => (i === 31 ? null : 100)), { ver: 2, ret: T0 + 2 * H }); db.run(2, T0);   /* μοντέλο με run αλλά χωρίς σειρές */
  const x = V.buildPairs(db), am = V.pairsA(x.A.ma); assert.deepEqual(am.map(q => q.T).sort(), [T, T + 2 * H], 'η ώρα με κενή πρόγνωση ΔΕΝ γίνεται ζεύγος με πρόγνωση 0'); assert.ok(am.every(q => q.f === 10)); assert.equal(V.pairsA(x.A.mb).length, 0);
  const c = new V.Col(); for (let i = 0; i < 3000; i++) c.push(i % 7, T0 + i * H, i, 12.3, 4.5, null, 270, null, 0); const cp = c.pairs(2); assert.equal(cp.length, 3000); assert.deepEqual(cp[2999], { p: 3, T: T0 + 2999 * H, run: 2999, bin: 2, f: 12.3, o: 4.5, fd: null, od: 270, fg: null, og: 0 }, 'η συμπαγής αποθήκη κρατά το κενό ως κενό και το 0 ως 0');
  assert.ok(x.B.ma.length > 0 && x.B.ma.every(q => q.f === 10), 'run χωρίς available_utc: κρίνεται από την ώρα λήψης της σειράς'); assert.ok(V.report(db).A.ma[4].n === 2);
  assert.throws(() => V.ms('2026-12-21 10:00:00'), /zone/, 'ώρα χωρίς ζώνη δεν γίνεται δεκτή'); assert.equal(V.ms('2026-12-21T10:00:00+00:00'), V.ms('2026-12-21T12:00:00+02:00'));
  assert.equal(V.valAt(V.verIndex([{ ver: 1, t0: iso(T0), step_min: 180, vals: [1, 2], retrieved_utc: iso(T0) }]), T0 + H), null, 'ώρα ανάμεσα σε δύο βήματα δεν παίρνει τιμή');
});

test('Το script μόνο διαβάζει αρχεία: καμία βάση, κανένα δίκτυο, κανένα κλειδί', () => {
  const allow = { 'tools/vf-verify-lib.mjs': [], 'tools/vf-verify.mjs': ['node:fs', 'node:path', 'node:url', './vf-verify-lib.mjs'] };
  for (const f in allow) { const src = fs.readFileSync(path.join(ROOT, f), 'utf8'), imp = [...src.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g)].map(m => m[1]);
    assert.deepEqual(imp.sort(), [...allow[f]].sort(), f + ': μόνο αυτά τα imports'); for (const bad of [/\bimport\s*\(/, /\brequire\s*\(/, /fetch\s*\(/, /https?:\/\//, /process\.env/, /SERVICE_ROLE|OM_KEY/]) assert.doesNotMatch(src, bad, f + ' ' + bad); }
  const cli = fs.readFileSync(path.join(ROOT, 'tools/vf-verify.mjs'), 'utf8'), w = cli.match(/fs\.(write\w*|append\w*|create\w*|rm\w*|unlink\w*|mkdir\w*|rename\w*|copy\w*)/g) || []; assert.deepEqual(w, ['fs.writeFileSync'], 'γράφει μόνο το --json');
  assert.deepEqual(loadRows('[{"a":1}]'), [{ a: 1 }]); assert.deepEqual(loadRows('δες [1] και μετά [{"a":1},{"a":2}] τέλος'), [{ a: 1 }, { a: 2 }]); assert.deepEqual(loadRows('[{"j":[{"a":1}]}]'), [{ a: 1 }]); assert.deepEqual(loadRows('[{"j":null}]'), []);
  assert.throws(() => loadRows('{"a":1}')); assert.throws(() => loadRows('τίποτα [1] εδώ'), /JSON/); assert.deepEqual(loadRows(JSON.stringify({ result: 'x <d>\n[{"a":3}]\n</d> y' })), [{ a: 3 }]);
  assert.deepEqual(parseArgs(['--boot', '300', 'dir', '--seed', '0', '--mean']), { dir: 'dir', mean: true, json: null, boot: 300, seed: 0 }); assert.throws(() => parseArgs(['a', 'b'])); assert.throws(() => parseArgs(['--x'])); assert.throws(() => run([]));
});

test('Από άκρη σε άκρη ως πρόγραμμα: φάκελος με κενό στο όνομα, μέσω συνδέσμου, γράφει μόνο το --json', () => {
  const db = world(), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vf verify ')); for (let h = 0; h < 30; h++) db.ob('S1', T0 + h * H, 9); const r = db.run(1, T0 - 6 * H, { avail: 2 }); db.series(r, 1, T0 - 6 * H, hours(40).map(() => 100), { ret: T0 - 3 * H });
  for (const t of ['points', 'models', 'stations', 'runs', 'fc', 'obs']) fs.writeFileSync(path.join(dir, t + '.json'), JSON.stringify(db[t]));
  const link = path.join(dir, 'link.mjs'); fs.symlinkSync(path.join(ROOT, 'tools/vf-verify.mjs'), link); const before = fs.readdirSync(dir).sort();
  const out = execFileSync('node', [link, dir, '--boot', '50'], { encoding: 'utf8' }); assert.match(out, /verification-v1/); assert.match(out, /ma\s+2 h\s+\d+\s+1\b/); assert.deepEqual(fs.readdirSync(dir).sort(), before, 'χωρίς --json δεν γράφει τίποτα');
  execFileSync('node', [path.join(ROOT, 'tools/vf-verify.mjs'), dir, '--json', path.join(dir, 'out.json')], { encoding: 'utf8' }); assert.equal(JSON.parse(fs.readFileSync(path.join(dir, 'out.json'), 'utf8')).protocol, 'verification-v1');
  assert.throws(() => execFileSync('node', [path.join(ROOT, 'tools/vf-verify.mjs')], { encoding: 'utf8', stdio: 'pipe' }), 'χωρίς φάκελο: σφάλμα, όχι σιωπή'); fs.rmSync(dir, { recursive: true });
});
