// Alkyon · Κύμα · πρωτόκολλο «verification-v2» με την προσθήκη «v2.1» (claude/alkyon-verification-v2-step0-2026-12-24.md, κλειδωμένο 24/12/2026).
// Ερώτηση: «αν εμπιστευόσουν την πρόγνωση στις 20:00 το προηγούμενο βράδυ (D1) ή στις 05:00 το πρωί (D2), πόσο συχνά θα έβγαινες
// με αέρα πάνω από το όριό σου μέσα στο 05:00–19:00;». Δίπλα στο v1 (tools/vf-verify-lib.mjs), που ΔΕΝ αλλάζει.
// Καθαρές συναρτήσεις πάνω σε γραμμές πινάκων: δεν διαβάζουν δίκτυο, βάση ή ρολόι. Ώρα = ms UTC. Ταχύτητες σε κόμβους.
import { ms, verIndex, valAt, usableObs, obsAt, obsKnown, rng, THR, TOL_MIN } from './vf-verify-lib.mjs';
import { STATIONS, LOCKED as STATIONS_LOCKED, dirClass } from './vf-verify2-stations.mjs';

export const PROTOCOL = 'verification-v2.1';
export const H = 3600e3, TZ = 'Asia/Nicosia', WIN = [5, 19], D1_HOUR = 20, D2_HOUR = 5;
export const START_DAY = '2026-12-22';                 /* πρώτη μέρα εξόδου με D1 μέσα στη συλλογή (ξεκίνησε 21/12 05:48 ώρα Κύπρου) */
export const CHECKPOINTS = [60, 90, 180, 365];         /* 60 = περιγραφικό· 90 / 180 / 365 = επίσημες αξιολογήσεις */
export const ALPHA = { 90: 0.015, 180: 0.015, 365: 0.02 };
export const REF = 'icon_seamless';                    /* αυτό που δείχνει σήμερα η εφαρμογή («best match» του παρόχου = icon_seamless στην Κύπρο, δοκιμή 24/12) */
export const FAMILY = ['ecmwf_ifs', 'icon_eu', 'icon_global', 'gfs_global'];   /* μεμονωμένα ωριαία μοντέλα· παγωμένη οικογένεια σύγκρισης */
export const DKINDS = ['D1', 'D2'], CLASSES = ['coast', 'land'];
export const BLOCKS = [3, 5, 7], REPS = 40000, SEED = 1, BAD_MAX = 0.01;
export const MIN_EPISODES = 30, MIN_BELOW_DAYS = 30, PRACTICAL_PTS = 5, STRICT_KN = 3, SENS_HOURS = 12, DIR_MIN_KN = 5, RUN_MAX_H = 169, PERSIST_MAX_AGE_MIN = 120, MAX_GAP_DAYS = 30;
const R = (x, d = 1) => (x == null || !isFinite(x) ? null : Math.round(x * 10 ** d) / 10 ** d);
const T10 = x => Math.round(x * 10);                    /* σύγκριση με το όριο σε δέκατα του κόμβου: 11,0 δεν γίνεται 10,9999 */
const ge = (x, u) => T10(x) >= T10(u), lt = (x, u) => T10(x) < T10(u);
const pct = (a, b) => (b ? R(100 * a / b, 1) : null);
const push = (m, k, v) => { const a = m.get(k); if (a) a.push(v); else m.set(k, [v]); };
const upperT = (a, x) => { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m].t <= x) lo = m + 1; else hi = m; } return lo; };

/* ---- Ημερολόγιο (ώρα Κύπρου, ημερολογιακά· ποτέ «+24 ώρες») ---- */
const FMT = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' });
const parts = T => { const o = {}; for (const p of FMT.formatToParts(new Date(T))) o[p.type] = p.value; return o; };
export const dayKey = T => { const p = parts(T); return p.year + '-' + p.month + '-' + p.day; };
export const localHourOf = T => +parts(T).hour;
/* τοπική ημερομηνία «YYYY-MM-DD» + ώρα → στιγμή UTC. Δοκιμάζει UTC+2 και UTC+3 και κρατά όποια δίνει πίσω την ίδια τοπική μέρα και ώρα. */
export function localTime(day, hour) {
  const [y, m, d] = day.split('-').map(Number);
  for (const off of [2, 3]) { const T = Date.UTC(y, m - 1, d, hour - off); if (dayKey(T) === day && localHourOf(T) === hour) return T; }
  throw new Error('η ώρα ' + hour + ':00 δεν υπάρχει στις ' + day);
}
export const addDays = (day, n) => { const [y, m, d] = day.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
export const dayDiff = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
/* μέρα εξόδου: οι 15 ώρες 05:00 … 19:00 και οι δύο στιγμές απόφασης (D1 = 20:00 της προηγούμενης ημερολογιακής μέρας, D2 = 05:00 της ίδιας) */
export function outing(day) {
  const hours = []; for (let h = WIN[0]; h <= WIN[1]; h++) hours.push(localTime(day, h));
  return { day, hours, D1: localTime(addDays(day, -1), D1_HOUR), D2: localTime(day, D2_HOUR) };
}

/* ---- Πρόγνωση που ΗΤΑΝ στα χέρια μας τη στιγμή D ---- */
/* runs του μοντέλου ταξινομημένα κατά t. Ίδιος κανόνας με τον Πίνακα Β του v1 (vf-verify-lib.mjs, buildPairs): το ΝΕΟΤΕΡΟ run με run_utc ≤ D,
   available_utc ≤ D (run χωρίς available_utc γίνεται δεκτό, όπως στο v1), όχι παλαιότερο από 169 ώρες από το T, που έχει τιμή για το T σε έκδοση
   με ώρα λήψης ≤ D· αν το νεότερο δεν φτάνει ως το T, πάει σε παλαιότερο (fb). ixOf(run, var) → εκδόσεις (verIndex). Επιστρέφει κόμβους. */
export function pickAt(runs, ixOf, T, D, v = 1) {
  let fb = false;
  for (let i = upperT(runs, D) - 1; i >= 0; i--) { const r = runs[i]; if (T - r.t >= RUN_MAX_H * H) break; if (r.av != null && r.av > D) continue;
    const ix = ixOf(r.id, v), x = valAt(ix, T, D); if (x == null) { if (ix.some(q => q.rt <= D)) fb = true; continue; }
    return { f: x / 10, run: r.id, fb, age: (D - r.t) / H }; }
  return null;
}

/* ---- Μετρήσεις ανά μέρα-σταθμό ---- */
/* για κάθε ώρα του παραθύρου: η πλησιέστερη μέτρηση μέσα στην ανοχή (ισοπαλία → η προγενέστερη, όπως το obsAt του v1) */
function obsDay(u, tol, og) {
  const hs = og.hours.map(T => { const x = obsAt(u.rows, T, tol); return x ? { T, o: x.o.ws, wd: x.o.vrb || x.o.wd == null || T10(x.o.ws) < T10(DIR_MIN_KN) ? null : x.o.wd } : null; });
  return { hs, n: hs.filter(Boolean).length };
}
const maxOver = (hs, idx) => { let m = null, at = -1; for (const i of idx) { const h = hs[i]; if (h && (m == null || h.o > m)) { m = h.o; at = i; } } return { max: m, at }; };

/* ---- Όλα τα δεδομένα σε μέρες-σταθμούς ---- */
/* db = { points, models, runs, fc, obs, stations } όπως στο v1. opt: stations (πίνακας σταθμών· προεπιλογή ο παγωμένος), start (πρώτη μέρα),
   ref, family. Επιστρέφει { days, st, models, sd, meta }:
   sd[σταθμός][δείκτης μέρας] = { obs: { hs, n, full, max, dcls }, f: { μοντέλο: { D1: {...}, D2: {...} } } }. */
export function build(db, opt = {}) {
  const table = opt.stations || STATIONS, start = opt.start || START_DAY, meta = { protocol: PROTOCOL, stations_locked: opt.stations ? 'test' : STATIONS_LOCKED, start, skipped: {}, stations: {}, runs_no_avail: {},
    overrides: ['stations', 'start', 'ref', 'family', 'reps', 'seed'].filter(k => opt[k] != null) };   /* κάθε απόκλιση από τα κλειδωμένα γράφεται στην αναφορά (μόνο τα tests έχουν) */
  const tab = new Map(table.map(s => [s.code, s])), pRow = db.points.filter(p => p.kind === 'station' && p.station);
  const wind = db.models.filter(m => m.kind === 'wind'), mById = new Map(wind.map(m => [m.id, m]));
  const fcRaw = new Map(), fcIx = new Map(), NONE = [], step = new Map();
  for (const r of db.fc) { if (r.var !== 1) continue; push(fcRaw, r.run_id + '|' + r.point_id, r); }
  const runs = db.runs.filter(r => mById.has(r.model_id) && r.status !== 'failed').map(r => ({ id: r.id, m: mById.get(r.model_id), t: ms(r.run_utc), av: r.available_utc ? ms(r.available_utc) : null }));
  const byModel = new Map(), runModel = new Map(); for (const r of runs) { push(byModel, r.m.code, r); runModel.set(r.id, r.m.code); if (r.av == null) meta.runs_no_avail[r.m.code] = (meta.runs_no_avail[r.m.code] || 0) + 1; }
  for (const rs of byModel.values()) rs.sort((a, b) => a.t - b.t);
  /* βήμα μοντέλου = το ΣΥΧΝΟΤΕΡΟ βήμα των σειρών του (μία αδέσποτη σειρά δεν αλλάζει την ομάδα του) */
  const stepN = new Map(); for (const r of db.fc) { if (r.var !== 1) continue; const mc = runModel.get(r.run_id); if (!mc) continue; const k = mc + '|' + (r.step_min || 60); stepN.set(k, (stepN.get(k) || 0) + 1); }
  for (const [k, n] of stepN) { const [mc, sm] = k.split('|'); const cur = step.get(mc); if (!cur || n > cur.n) step.set(mc, { n, sm: +sm }); }
  const models = [...byModel.keys()].sort().map(code => { const m = wind.find(x => x.code === code), sm = (step.get(code) || { sm: 60 }).sm;
    return { code, step_h: sm / 60, group: m.mode === 'product' ? 'product' : sm > 60 ? 'coarse' : 'hourly' }; });
  /* σταθμοί που μπαίνουν */
  const st = [], seenLoc = new Set(), us = [];
  for (const p of pRow) { const row = tab.get(p.code); if (!row) { meta.skipped[p.code] = 'not_in_table'; continue; }
    const u = usableObs(db.obs, p.station); if (u.skip || !u.rows.length) { meta.skipped[p.code] = u.skip || 'no_obs'; continue; }
    const s0 = (db.stations || []).find(s => s.code === p.station && s.colocated_with), lk = s0 ? s0.colocated_with : p.station; if (seenLoc.has(lk)) { meta.skipped[p.code] = 'colocated'; continue; } seenLoc.add(lk);
    st.push({ code: p.code, pid: p.id, row }); us.push(u); meta.stations[p.code] = { src: u.src, sensor: u.sensor, cls: row.cls, coast_m: row.coast_m, edge: !!row.edge }; }
  /* μέρες: από τη σταθερή αρχή ως την τελευταία μέρα με μέτρηση */
  /* μια μέρα μετρά μόνο όταν το παράθυρό της έχει ΚΛΕΙΣΕΙ μέσα στα δεδομένα (υπάρχει μέτρηση στις 19:00 ή αργότερα εκείνη τη μέρα): αλλιώς η «μέρα 90»
     θα έβγαινε με μισή μέρα και θα άλλαζε σε επόμενη εκτέλεση. Και η μέτρηση σταματά στο πρώτο κενό πάνω από MAX_GAP_DAYS μέρες χωρίς καμία κλειστή μέρα:
     μία μέτρηση με λάθος ημερομηνία (π.χ. στο 2028) δεν ξεκλειδώνει σημείο ελέγχου. */
  const closed = new Set(); for (const u of us) for (const o of u.rows) { const h = new Date(o.t).getUTCHours(); if (h < 16 || h > 21) continue; if (localHourOf(o.t) >= WIN[1]) closed.add(dayKey(o.t)); }
  let last = null, prev = addDays(start, -1); for (const d of [...closed].sort()) { if (d < start) continue; if (dayDiff(prev, d) > MAX_GAP_DAYS) break; last = prev = d; }
  const nAll = last ? Math.max(0, dayDiff(start, last) + 1) : 0, days = []; for (let i = 0; i < nAll; i++) days.push(outing(addDays(start, i)));
  const sd = st.map((s, si) => { const u = us[si], tol = TOL_MIN[u.src] ?? 10;
    const ixOf = (run, v) => { const k = run + '|' + s.pid; let x = fcIx.get(k); if (!x) { x = fcRaw.has(k) ? verIndex(fcRaw.get(k)) : NONE; fcIx.set(k, x); } return x; };
    return days.map(og => { const o = obsDay(u, tol, og), all = og.hours.map((_, i) => i), mx = maxOver(o.hs, all), full = o.n === og.hours.length;
      const obs = { hs: o.hs, n: o.n, full, max: mx.max, dcls: mx.at >= 0 ? dirClass(s.row, o.hs[mx.at].wd) : null }, f = {};
      for (const m of models) { const rs = byModel.get(m.code), per = {};
        for (const dk of DKINDS) { const D = og[dk];
          /* αραιό μοντέλο (3 ή 6 ώρες): οι ώρες που δίνει μετρούν από την ώρα του run που ήταν διαθέσιμο στο D, όχι από υπόθεση για τη φάση του */
          let idx = all; if (m.step_h !== 1) { let r0 = null; for (let i = upperT(rs, D) - 1; i >= 0; i--) if (rs[i].av == null || rs[i].av <= D) { r0 = rs[i]; break; } idx = r0 ? all.filter(i => (og.hours[i] - r0.t) % (m.step_h * H) === 0) : []; }
          const fs = idx.map(i => pickAt(rs, ixOf, og.hours[i], D)), nf = fs.filter(Boolean).length, common = idx.filter((i, k) => fs[k] && o.hs[i]);
          const om = maxOver(o.hs, idx), fmax = nf ? Math.max(...fs.filter(Boolean).map(x => x.f)) : null;
          per[dk] = { idx, fs, nf, full: idx.length > 0 && nf === idx.length && idx.every(i => o.hs[i]), sens: common.length >= Math.min(SENS_HOURS, idx.length), fmax, omax: om.max,
            fb: fs.some(x => x && x.fb), runs: new Set(fs.filter(Boolean).map(x => x.run)).size }; }
        f[m.code] = per; }
      /* persistence: η τελευταία μέτρηση που είχαμε ΠΑΡΑΛΑΒΕΙ ως το D, σταθερή για όλο το παράθυρο */
      const pers = {}; for (const dk of DKINDS) { const k = obsKnown(u.known, og[dk], PERSIST_MAX_AGE_MIN); pers[dk] = { fmax: k ? k.ws : null, omax: mx.max, full: !!k && full }; }
      return { obs, f, pers }; }); });
  meta.days_all = nAll; meta.last_day = last;
  return { days, st, models, sd, meta };
}

/* ---- Κλειδαριά: από τα δεδομένα, ποτέ από το ρολόι ---- */
/* n = ημερολογιακές μέρες από τη σταθερή αρχή ως την τελευταία μέρα με μέτρηση. Κάτω από 60 → μόνο πλήθη. Αλλιώς τα δεδομένα ΚΟΒΟΝΤΑΙ στο
   τελευταίο σημείο ελέγχου (60 περιγραφικό· 90 / 180 / 365 επίσημα): τη μέρα 100 βγαίνει ό,τι και τη μέρα 90. */
export function gate(n) {
  const cp = CHECKPOINTS.filter(c => c <= n).pop() || 0;
  return { days: n, checkpoint: cp, stage: cp === 0 ? 'counts' : cp < 90 ? 'descriptive' : 'formal', alpha: ALPHA[cp] ?? null, use: cp || n };
}

/* ---- Μητρώο επεισοδίων: ΜΟΝΟ από μετρήσεις, πριν από οποιοδήποτε μοντέλο ---- */
/* κατάσταση μέρας ανά κατηγορία σταθμών: 'x' = υπέρβαση σε ≥ 1 πλήρη μέρα-σταθμό · 'c' = υπήρχε πλήρης μέρα-σταθμός, καμία υπέρβαση · '?' = μέρα με κενά.
   Συνεχόμενες μέρες υπέρβασης = ένα επεισόδιο· ΜΙΑ μέρα με κενά ανάμεσα σε δύο μέρες υπέρβασης τις ενώνει, δύο ή περισσότερες τις χωρίζουν. */
export function registry(B, nDays, cls, thr) {
  const status = []; for (let d = 0; d < nDays; d++) { let any = false, x = false; B.st.forEach((s, si) => { if (s.row.cls !== cls) return; const o = B.sd[si][d].obs; if (!o.full) return; any = true; if (ge(o.max, thr)) x = true; }); status.push(x ? 'x' : any ? 'c' : '?'); }
  let episodes = 0, open = false, gap = 0; for (const s of status) { if (s === 'x') { if (!open) episodes++; open = true; gap = 0; } else if (s === '?' && open && gap === 0) gap = 1; else { open = false; gap = 0; } }
  return { cls, thr, status, episodes, exceed_days: status.filter(s => s === 'x').length, unknown_days: status.filter(s => s === '?').length };
}

/* ---- Πίνακας ενός μοντέλου (ή του persistence) για μία στιγμή απόφασης, κατηγορία και όριο ---- */
/* rows: [{ d (δείκτης μέρας), f (μέγιστο πρόγνωσης), o (μέγιστο μέτρησης) }] από ΠΛΗΡΕΙΣ μέρες-σταθμούς.
   «είπε ήρεμα, βγήκε αέρας» (ΨΑ-πρόγνωσης) = από όσες έλεγε < όριο, πόσες βγήκαν ≥ όριο. Χωρίς παρονομαστή → null, ποτέ 0 %. */
export function table(rows, thr) {
  let below = 0, fs = 0, fsStrict = 0, hit = 0, miss = 0, fa = 0; const bd = new Set();
  for (const x of rows) { const fb = lt(x.f, thr), ob = ge(x.o, thr);
    if (fb) { below++; bd.add(x.d); if (ob) { fs++; miss++; if (ge(x.o, thr + STRICT_KN)) fsStrict++; } } else if (ob) hit++; else fa++; }
  const n = rows.length, alarms = hit + fa, events = hit + miss;
  return { thr, n, below, below_pct: pct(below, n), below_days: bd.size, false_safe: fs, false_safe_pct: pct(fs, below), false_safe_strict_pct: pct(fsStrict, below),
    miss_pct: pct(miss, events), false_alarm_pct: pct(fa, alarms), pod: events ? R(hit / events, 2) : null, far: alarms ? R(fa / alarms, 2) : null,
    csi: hit + miss + fa ? R(hit / (hit + miss + fa), 2) : null, freq: events ? R(alarms / events, 2) : null };
}
/* τρία σφάλματα σε ωριαίες τιμές πλήρων ημερών-σταθμών: όλα · όταν η ΠΡΟΓΝΩΣΗ ≥ όριο · όταν η ΜΕΤΡΗΣΗ ≥ όριο (το τρίτο είναι εν μέρει τεχνητό) */
export function errors(pairs, thr) {
  const agg = a => { if (!a.length) return { n: 0, bias: null, mae: null, rmse: null, p90abs: null }; let b = 0, m = 0, q = 0; const ab = []; for (const x of a) { const e = x.f - x.o; b += e; m += Math.abs(e); q += e * e; ab.push(Math.abs(e)); } ab.sort((x, y) => x - y);
    return { n: a.length, bias: R(b / a.length, 2), mae: R(m / a.length, 2), rmse: R(Math.sqrt(q / a.length), 2), p90abs: R(ab[Math.min(ab.length - 1, Math.round(0.9 * (ab.length - 1)))], 2) }; };
  return { all: agg(pairs), when_fc: agg(pairs.filter(x => ge(x.f, thr))), when_obs: agg(pairs.filter(x => ge(x.o, thr))) };
}

/* ---- Αβεβαιότητα: ζευγαρωτό bootstrap σε ημερολογιακές μέρες, κυκλικά μπλοκ ---- */
/* day[d] = [aN, aD, bN, bD]: αριθμητής και παρονομαστής του «είπε ήρεμα, βγήκε αέρας» για το μοντέλο (a) και την αναφορά (b) τη μέρα d, στο ΚΟΙΝΟ δείγμα
   (μέρες χωρίς δεδομένα = μηδενικά· μένουν μέσα στα μπλοκ). Τα ίδια μπλοκ για κάθε κελί: τα τραβήγματα εξαρτώνται μόνο από σπόρο, μήκος μπλοκ και πλήθος ημερών.
   p με κεντραρισμένες διαφορές (υπό «καμία διαφορά»): πόσο συχνά |διαφορά* − διαφορά| ≥ |διαφορά|. Τελικό p = το ΜΕΓΑΛΥΤΕΡΟ των τριών μηκών μπλοκ.
   Επανάληψη με μηδενικό παρονομαστή πετιέται· πάνω από 1 % → «δεν φτάνει το δείγμα» (ok: false). */
export function bootCompare(day, o = {}) {
  const n = day.length, reps = o.reps || REPS, seed = o.seed ?? SEED, Ls = o.blocks || BLOCKS, flat = new Float64Array(4 * n); let A = 0, Ad = 0, Bn = 0, Bd = 0;
  for (let d = 0; d < n; d++) { const x = day[d] || [0, 0, 0, 0]; flat.set(x, 4 * d); A += x[0]; Ad += x[1]; Bn += x[2]; Bd += x[3]; }
  if (!n || !Ad || !Bd) return { ok: false, why: 'no_denominator', diff: null, p: 1 };
  const stat = A / Ad - Bn / Bd, out = { ok: true, diff: R(100 * stat, 1), raw: 100 * stat, a_pct: pct(A, Ad), b_pct: pct(Bn, Bd), p: 0, by_block: [], reps };
  for (const L of Ls) { const rnd = rng(seed * 1000 + L), nb = Math.ceil(n / L), diffs = []; let cnt = 0, bad = 0;
    for (let r = 0; r < reps; r++) { let a = 0, ad = 0, b = 0, bd = 0, left = n;
      for (let k = 0; k < nb; k++) { const s = Math.floor(rnd() * n); for (let j = 0; j < L && left > 0; j++, left--) { const q = 4 * ((s + j) % n); a += flat[q]; ad += flat[q + 1]; b += flat[q + 2]; bd += flat[q + 3]; } }
      if (!ad || !bd) { bad++; continue; } const v = a / ad - b / bd; diffs.push(v); if (Math.abs(v - stat) >= Math.abs(stat) - 1e-12) cnt++; }
    const ok = bad / reps <= BAD_MAX, p = ok ? (1 + cnt) / (1 + diffs.length) : 1; diffs.sort((x, y) => x - y);
    const q = f => diffs.length ? R(100 * diffs[Math.min(diffs.length - 1, Math.max(0, Math.round(f * (diffs.length - 1))))], 1) : null;
    out.by_block.push({ L, p: R(p, 5), bad_pct: R(100 * bad / reps, 2), lo: q(0.025), hi: q(0.975) }); if (!ok) { out.ok = false; out.why = 'bad_replicates'; } if (p > out.p) out.p = p; }
  if (!out.ok) out.p = 1; return out;
}
/* διάστημα 95 % για ένα ποσοστό (αριθμητής / παρονομαστής ανά μέρα), μπλοκ 3 ημερών ανά μέρα (όλοι οι σταθμοί μιας μέρας μαζί)· περιγραφικό, σταθερές επαναλήψεις */
export const CI_REPS = 2000, CI_BLOCK = 3;
export function bootRate(day, o = {}) {
  const n = day.length, reps = o.reps || CI_REPS, L = CI_BLOCK, rnd = rng((o.seed ?? SEED) * 1000 + 99), nb = Math.ceil(n / L), v = []; let N = 0, Dn = 0; for (const x of day) { N += x[0]; Dn += x[1]; }
  if (!n || !Dn) return null;
  for (let r = 0; r < reps; r++) { let a = 0, d = 0, left = n; for (let k = 0; k < nb; k++) { const s = Math.floor(rnd() * n); for (let j = 0; j < L && left > 0; j++, left--) { const x = day[(s + j) % n]; a += x[0]; d += x[1]; } } if (d) v.push(a / d); }
  if (v.length < 0.99 * reps) return null; v.sort((x, y) => x - y); const q = f => R(100 * v[Math.round(f * (v.length - 1))], 1); return [q(0.025), q(0.975)];
}
/* Holm πάνω σε ΟΛΗ την οικογένεια (και τα κελιά χωρίς δείγμα, με p = 1). Επιστρέφει προσαρμοσμένα p με την ίδια σειρά. */
export function holm(ps) {
  const m = ps.length, order = ps.map((p, i) => [p, i]).sort((a, b) => a[0] - b[0]), adj = new Array(m); let run = 0;
  order.forEach(([p, i], k) => { run = Math.max(run, Math.min(1, (m - k) * p)); adj[i] = run; }); return adj;
}

/* ---- Αναφορά ---- */
const rowsOf = (B, nDays, code, dk, cls, pers) => { const rows = []; B.st.forEach((s, si) => { if (cls && s.row.cls !== cls) return; for (let d = 0; d < nDays; d++) { const c = B.sd[si][d], x = pers ? c.pers[dk] : c.f[code][dk]; if (x.full && x.fmax != null && x.omax != null) rows.push({ d, si, f: x.fmax, o: x.omax, dcls: c.obs.dcls }); } }); return rows; };
const hourPairs = (B, nDays, code, dk, cls) => { const out = []; B.st.forEach((s, si) => { if (s.row.cls !== cls) return; for (let d = 0; d < nDays; d++) { const c = B.sd[si][d], x = c.f[code][dk]; if (!x.full) continue; x.idx.forEach((i, k) => out.push({ f: x.fs[k].f, o: c.obs.hs[i].o })); } }); return out; };
export function report(db, opt = {}) {
  const B = build(db, opt), g = gate(B.meta.days_all), nDays = Math.min(g.use, B.days.length), ref = opt.ref || REF, family = opt.family || FAMILY, reps = opt.reps || REPS;
  const out = { protocol: PROTOCOL, gate: g, meta: B.meta, models: B.models, ref, family, not_covered: NOT_COVERED };
  /* πλήθη: βγαίνουν πάντα */
  out.registry = []; for (const cls of CLASSES) for (const thr of THR) { const r = registry(B, nDays, cls, thr); out.registry.push({ cls, thr, episodes: r.episodes, exceed_days: r.exceed_days, unknown_days: r.unknown_days }); }
  out.coverage = { obs_full: {}, models: {} };
  B.st.forEach((s, si) => { let n = 0; for (let d = 0; d < nDays; d++) if (B.sd[si][d].obs.full) n++; out.coverage.obs_full[s.code] = n; });
  for (const m of B.models) { out.coverage.models[m.code] = {}; for (const dk of DKINDS) out.coverage.models[m.code][dk] = rowsOf(B, nDays, m.code, dk, null).length; }
  out.coverage.detail = {}; for (const m of B.models) { const c = out.coverage.detail[m.code] = {}; for (const dk of DKINDS) { let sens = 0, fb = 0, two = 0; B.sd.forEach(row => { for (let d = 0; d < nDays; d++) { const x = row[d].f[m.code][dk]; if (x.sens) sens++; if (x.full && x.fb) fb++; if (x.full && x.runs > 1) two++; } }); c[dk] = { sens_12of15: sens, older_run_used: fb, two_runs_in_day: two }; } }
  if (g.stage === 'counts') return out;                 /* κάτω από 60 μέρες: κανένα ποσοστό και κανένα σφάλμα ανά μοντέλο, ούτε στο JSON */
  /* πίνακες ανά μοντέλο (ο καθένας με το δικό του δείγμα) */
  out.tables = {}; for (const m of B.models) { const t = out.tables[m.code] = { group: m.group, step_h: m.step_h, cells: [] };
    for (const dk of DKINDS) for (const cls of CLASSES) { const rows = rowsOf(B, nDays, m.code, dk, cls), hp = hourPairs(B, nDays, m.code, dk, cls);
      for (const thr of THR) { const c = { dk, cls, thr, ...table(rows, thr), errors: errors(hp, thr), by_dir: {} };
        const dd = Array.from({ length: nDays }, () => [0, 0]), per = new Map(); for (const x of rows) { if (!lt(x.f, thr)) continue; dd[x.d][1]++; const q = per.get(x.si) || [0, 0]; q[1]++; if (ge(x.o, thr)) { dd[x.d][0]++; q[0]++; } per.set(x.si, q); }
        c.false_safe_ci = bootRate(dd, { seed: opt.seed }); const ps = [...per.values()].filter(q => q[1]).map(q => q[0] / q[1]); c.false_safe_station_mean_pct = ps.length ? R(100 * ps.reduce((a, b) => a + b, 0) / ps.length, 1) : null; c.stations_with_below = ps.length;
        for (const k of ['sea', 'unsure', 'land', null]) { const sub = rows.filter(x => x.dcls === k), tt = table(sub, thr); c.by_dir[k || 'nodir'] = { n: tt.n, below: tt.below, false_safe: tt.false_safe, false_safe_pct: tt.false_safe_pct }; }
        t.cells.push(c); } } }
  out.persistence = { cells: [] }; for (const dk of DKINDS) for (const cls of CLASSES) { const rows = rowsOf(B, nDays, null, dk, cls, true); for (const thr of THR) out.persistence.cells.push({ dk, cls, thr, ...table(rows, thr) }); }
  if (g.stage !== 'formal') return out;                 /* 60–89 μέρες: πίνακες, καμία σύγκριση μοντέλων */
  /* επίσημη σύγκριση: κάθε μοντέλο της οικογένειας απέναντι στην αναφορά, στο ΚΟΙΝΟ δείγμα */
  const cells = []; for (const code of family) for (const dk of DKINDS) for (const cls of CLASSES) for (const thr of THR) {
    const cell = { model: code, ref, dk, cls, thr, p: 1, why: null }; cells.push(cell);
    const ma = B.models.find(m => m.code === code), mb = B.models.find(m => m.code === ref); if (!ma || !mb) { cell.why = 'no_model'; continue; }
    if (ma.step_h !== 1 || mb.step_h !== 1) { cell.why = 'not_hourly'; continue; }   /* μόνο ωριαία απέναντι σε ωριαίο: αλλιώς δεν είναι το ίδιο δείγμα ωρών */
    const day = Array.from({ length: nDays }, () => [0, 0, 0, 0]), ba = new Set(), bb = new Set(), ra = [], rb = []; let common = 0;
    B.st.forEach((s, si) => { if (s.row.cls !== cls) return; for (let d = 0; d < nDays; d++) { const c = B.sd[si][d], a = c.f[code][dk], b = c.f[ref][dk]; if (!a.full || !b.full) continue; common++; ra.push({ d, f: a.fmax, o: a.omax }); rb.push({ d, f: b.fmax, o: b.omax });
      const ob = ge(a.omax, thr); if (lt(a.fmax, thr)) { day[d][1]++; ba.add(d); if (ob) day[d][0]++; } if (lt(b.fmax, thr)) { day[d][3]++; bb.add(d); if (ob) day[d][2]++; } } });
    const reg = out.registry.find(r => r.cls === cls && r.thr === thr), ctx = t => ({ below_pct: t.below_pct, false_alarm_pct: t.false_alarm_pct, csi: t.csi });
    Object.assign(cell, { common, episodes: reg.episodes, below_days_model: ba.size, below_days_ref: bb.size, model_common: ctx(table(ra, thr)), ref_common: ctx(table(rb, thr)) });
    if (reg.episodes < MIN_EPISODES) { cell.why = 'few_episodes'; continue; } if (ba.size < MIN_BELOW_DAYS || bb.size < MIN_BELOW_DAYS) { cell.why = 'few_below_days'; continue; }
    const bc = bootCompare(day, { reps, seed: opt.seed }); Object.assign(cell, { diff_pts: bc.diff, diff_raw: bc.raw ?? null, model_pct: bc.a_pct, ref_pct: bc.b_pct, by_block: bc.by_block, p: bc.p }); if (!bc.ok) cell.why = bc.why; }
  const adj = holm(cells.map(c => c.p)); cells.forEach((c, i) => { c.p_holm = R(adj[i], 5); c.p = R(c.p, 5);
    c.verdict = c.why ? 'δεν φτάνει το δείγμα' : c.p_holm < g.alpha && Math.abs(c.diff_raw) >= PRACTICAL_PTS ? (c.diff_raw < 0 ? 'χαμηλότερο ποσοστό από την αναφορά' : 'υψηλότερο ποσοστό από την αναφορά') : 'καμία διαφορά που να στέκει'; });
  out.compare = { alpha: g.alpha, family_size: cells.length, reps, cells };
  out.not_computed = NOT_COMPUTED;
  return out;
}
export const NOT_COMPUTED = 'Τα δευτερεύοντα του πρωτοκόλλου §5 (σφάλμα διεύθυνσης, ριπές, ώρα που «πιάνει» ο αέρας) δεν υπολογίζονται ακόμη από αυτό το εργαλείο· είναι περιγραφικά και δεν μπαίνουν σε κανένα συμπέρασμα.';
export const NOT_COVERED = 'Ανοιχτή θάλασσα και κάβοι· κύμα· ρεύμα· νύχτα (19:00–05:00)· σταθμός Φανερωμένη· οι σταθμοί είναι σε ξηρά ή ακτή και τα κελιά των μοντέλων συχνά επίσης.';
