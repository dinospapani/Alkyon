// Alkyon · Κύμα · Βήμα 3α (m-wave-verif): σύγκριση πρόγνωσης ανέμου με μετρήσεις σταθμών, πρωτόκολλο «verification-v1»
// (claude/alkyon-wave-step3-plan-2026-12-21.md, ΚΛΕΙΔΩΜΕΝΟ 21/12/2026). Καθαρές συναρτήσεις: καμία σύνδεση σε βάση ή δίκτυο, καμία εγγραφή.
// Κάθε αλλαγή κανόνα εδώ = νέα έκδοση πρωτοκόλλου (PROTOCOL), με ημερομηνία και λόγο, ΠΡΙΝ δούμε τα αποτελέσματα που επηρεάζει.
// Μονάδες της βάσης: ταχύτητα / ριπή kn×10 · διεύθυνση μοίρες · χρόνοι ISO UTC με ζώνη. Εδώ μέσα οι ταχύτητες γίνονται kn.
// ΣΦΑΛΜΑ = ΠΡΟΓΝΩΣΗ − ΜΕΤΡΗΣΗ παντού: αρνητικό = η πρόγνωση ήταν ΧΑΜΗΛΟΤΕΡΗ από τον πραγματικό άνεμο (το επικίνδυνο λάθος).
export const PROTOCOL = 'verification-v1';
export const H = 3600e3;
export const BINS = [[0, 3], [3, 6], [6, 12], [12, 24], [24, 48], [48, 72], [72, 120], [120, 168]];   /* ζώνες ορίζοντα, ώρες: [από, έως) */
/* Πίνακας Β: μία ώρα απόφασης ανά ζώνη, D = T − DLEAD ώρες (μέσα στη ζώνη της). Σταθερές, ώστε κάθε ώρα ισχύος να μετρά μία φορά ανά ζώνη. */
export const DLEAD = [2, 5, 9, 18, 36, 60, 96, 144];
export const THR = [11, 17, 22];                       /* 4 / 5 / 6 Bf, κόμβοι */
export const TOL_MIN = { DoM: 10, METAR: 20 };         /* πλησιέστερη μέτρηση στο T */
export const DIR_MIN_KN = 5, EP_GAP_H = 3, STRONG_EVENTS = 30, PRACTICAL_KN = 0.5, MIN_DAYS = 14, BLOCKS_H = [24, 48, 72];
export const MIN_BLOCKS = 8, MIN_STATION_N = 10, BOOT_MAX = 200000;
export const PERSIST_MAX_AGE_MIN = 120;   /* persistence όπως θα το είχαμε στ' αλήθεια: η τελευταία μέτρηση που ΕΙΧΑΜΕ ΠΑΡΑΛΑΒΕΙ ως το D, όχι παλαιότερη από τόσο */
/* Ένας ΔΗΛΩΜΕΝΟΣ αισθητήρας ανά σημείο. Ό,τι δεν είναι εδώ: Τμήμα Μετεωρολογίας (DoM) με τον μοναδικό αισθητήρα του σταθμού·
   αν βρεθούν δύο αισθητήρες χωρίς δήλωση, το σημείο ΔΕΝ μπαίνει (δεν ανακατεύουμε όργανα σιωπηλά). */
export const SENSOR = { LCLK: { src: 'DoM', sensor: 'RUNWAY 22' }, LCPH: { src: 'DoM', sensor: 'RUNWAY 29' }, LCRA: { src: 'METAR', sensor: '' }, LIMASSOL: { src: 'DoM', sensor: 'PORT GATE' } };

/* χρόνος → ms. Κείμενο χωρίς ζώνη ΔΕΝ γίνεται δεκτό (θα διαβαζόταν ως τοπική ώρα του υπολογιστή). */
export const ms = t => { if (typeof t === 'number') return t; if (typeof t !== 'string' || !/(Z|[+-]\d\d(:?\d\d)?)$/.test(t)) throw new Error('time without zone: ' + t); const v = Date.parse(t); if (!isFinite(v)) throw new Error('bad time: ' + t); return v; };
export const binOf = h => BINS.findIndex(b => h >= b[0] && h < b[1]);
const R = (x, d = 2) => (x == null || !isFinite(x) ? null : Math.round(x * 10 ** d) / 10 ** d);
const push = (m, k, v) => { const a = m.get(k); if (a) a.push(v); else m.set(k, [v]); };
/* πρώτη θέση με a[i].t > x (a ταξινομημένο κατά t) */
const upper = (a, x) => { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m].t <= x) lo = m + 1; else hi = m; } return lo; };

/* ---- Πρόγνωση ---- */
/* Εκδόσεις μιας σειράς (run, σημείο, μεταβλητή), με τη σειρά ver. Η τιμή μιας ώρας = της ΠΡΩΤΗΣ έκδοσης που την έχει, με ώρα λήψης ≤ D.
   NULL = λείπει, ποτέ 0. */
export function verIndex(rows) { return [...rows].sort((a, b) => a.ver - b.ver).map(r => ({ rt: ms(r.retrieved_utc), t0: ms(r.t0), st: (r.step_min || 60) * 60e3, vals: r.vals || [] })); }
export function valAt(ix, T, D = Infinity) {
  for (const v of ix) { if (v.rt > D) continue; const i = (T - v.t0) / v.st; if (i < 0 || i >= v.vals.length || !Number.isInteger(i)) continue; const x = v.vals[i]; if (x != null) return x; }
  return null;
}
export function seriesAt(rows, D = Infinity) { const ix = verIndex(rows), out = new Map(); for (const v of ix) for (let i = 0; i < v.vals.length; i++) { const T = v.t0 + i * v.st; if (out.has(T)) continue; const x = valAt(ix, T, D); if (x != null) out.set(T, x); } return out; }

/* ---- Μετρήσεις ---- */
/* Ποιες μετρήσεις ενός σταθμού μπαίνουν: δηλωμένη πηγή / αισθητήρας, με ταχύτητα, στην αρχική θέση (loc 1), χωρίς αμφίβολη διόρθωση. */
export function usableObs(obs, code) {
  const d = SENSOR[code], src = d ? d.src : 'DoM', all = obs.filter(o => o.station === code && o.src === src);
  const sensors = [...new Set(all.map(o => o.sensor || ''))];
  if (!d && sensors.length > 1) return { src, rows: [], drop: { sensors: sensors.length }, skip: 'sensors' };
  const sensor = d ? d.sensor : (sensors[0] ?? ''), drop = { other_sensor: 0, no_ws: 0, moved: 0, amb: 0 }, rows = [], known = [];
  for (const o of all) {
    if ((o.sensor || '') !== sensor) { drop.other_sensor++; continue; }
    /* known = ΟΛΕΣ οι μετρήσεις του αισθητήρα με το ιστορικό τους, ΧΩΡΙΣ φίλτρα ποιότητας: το επιχειρησιακό persistence πρέπει πρώτα να
       ξαναφτιάξει τι ξέραμε στο D και ΜΕΤΑ να κρίνει ποιότητα με ό,τι ήταν γνωστό τότε (όχι με τη σημερινή θέση ή μια μεταγενέστερη αμφιβολία). */
    { const hs = Array.isArray(o.hist) ? o.hist.filter(Boolean) : [];
      known.push({ t: ms(o.t), ret: o.retrieved_utc ? ms(o.retrieved_utc) : null, upd: o.updated_utc ? ms(o.updated_utc) : null, ws: o.ws == null ? null : o.ws / 10, loc: o.loc ?? null,
        was: hs.filter(h => h.applied === true && h.from && h.until).map(h => ({ from: ms(h.from), until: ms(h.until), ws: h.ws == null ? null : h.ws / 10, loc: h.loc ?? null })),
        amb: hs.filter(h => h.amb === true).map(h => (h.seen ? ms(h.seen) : -Infinity)) }); }
    if (o.ws == null) { drop.no_ws++; continue; }
    if (o.loc != null && o.loc > 1) { drop.moved++; continue; }
    if (Array.isArray(o.hist) && o.hist.some(h => h && h.amb === true)) { drop.amb++; continue; }
    rows.push({ t: ms(o.t), ws: o.ws / 10, wd: o.wd_vrb ? null : (o.wd ?? null), vrb: !!o.wd_vrb, wg: o.wg == null ? null : o.wg / 10 });
  }
  rows.sort((a, b) => a.t - b.t); known.sort((a, b) => a.t - b.t);
  return { src, sensor, rows, known, drop };
}
/* πλησιέστερη μέτρηση στο T μέσα στην ανοχή· ισοπαλία → η παλαιότερη. rows ταξινομημένα κατά t. */
export function obsAt(rows, T, tolMin) {
  const i = upper(rows, T), a = rows[i - 1], b = rows[i], da = a ? T - a.t : Infinity, db = b ? b.t - T : Infinity, o = da <= db ? a : b, d = Math.min(da, db);
  return o && d <= tolMin * 60e3 ? { o, dt: Math.round((o.t - T) / 60e3) } : null;
}
/* τελευταία μέτρηση ΠΡΙΝ ή ΑΚΡΙΒΩΣ στο D (ποτέ μετά: θα ήταν πληροφορία από το μέλλον), όχι παλαιότερη από την ανοχή */
export function obsBefore(rows, D, tolMin) { const o = rows[upper(rows, D) - 1]; return o && D - o.t <= tolMin * 60e3 ? o : null; }
/* Η ταχύτητα μιας μέτρησης ΟΠΩΣ ΤΗΝ ΞΕΡΑΜΕ τη στιγμή D (o = γραμμή του known). Πρώτα ποια έκδοση ίσχυε τότε: κενό αν δεν την είχαμε παραλάβει
   (ή αν η εξαγωγή δεν έχει ώρα παραλαβής)· αν διορθώθηκε μετά το D, η έκδοση του ιστορικού που ήταν ενεργή στο D (αν δεν βρίσκεται, κενό).
   ΜΕΤΑ τα φίλτρα ποιότητας, με ό,τι ήταν γνωστό ΤΟΤΕ: η θέση εκείνης της έκδοσης (loc > 1 → έξω) και μόνο αμφιβολίες που είχαν φανεί ως το D. */
export function knownWs(o, D) {
  if (o.ret == null || o.ret > D) return null;
  const v = o.upd == null || o.upd <= D ? o : (o.was || []).find(x => x.from <= D && D < x.until); if (!v || v.ws == null) return null;
  if (v.loc != null && v.loc > 1) return null; if ((o.amb || []).some(t => t <= D)) return null;
  return v.ws;
}
/* επιχειρησιακό persistence: η πιο πρόσφατη μέτρηση με ώρα ≤ D που ήταν ΣΤΑ ΧΕΡΙΑ ΜΑΣ στο D (και τότε έγκυρη), όχι παλαιότερη από maxAgeMin */
export function obsKnown(known, D, maxAgeMin = PERSIST_MAX_AGE_MIN) { for (let i = upper(known, D) - 1; i >= 0 && D - known[i].t <= maxAgeMin * 60e3; i--) { const v = knownWs(known[i], D); if (v != null) return { ws: v, t: known[i].t }; } return null; }
/* ωριαίος μέσος (T−1h, T] για την ανάλυση ευαισθησίας· ριπή = μέγιστη στο ίδιο διάστημα, ΜΟΝΟ από μετρήσεις που έχουν ριπή (κενό ≠ 0). */
export function obsHour(rows, T) {
  const j = upper(rows, T); let i = upper(rows, T - H), s = 0, n = 0, g = null;
  for (; i < j; i++) { s += rows[i].ws; n++; if (rows[i].wg != null && (g == null || rows[i].wg > g)) g = rows[i].wg; }
  return n ? { mean: s / n, n, gust: g } : null;
}

/* Συμπαγής αποθήκη ζευγών του πίνακα Α (εκεί μαζεύονται εκατομμύρια: κάθε run × σημείο × ώρα). Στήλες αντί για αντικείμενα· κενό = NaN. */
export class Col {
  constructor() { this.n = 0; this._grow(1024); }
  _grow(c) { const g = (o, K) => { const a = new K(c); if (o) a.set(o); return a; }; this.h = g(this.h, Int32Array); this.run = g(this.run, Int32Array); this.p = g(this.p, Uint8Array);
    for (const k of ['f', 'o']) this[k] = g(this[k], Float64Array); for (const k of ['fd', 'od', 'fg', 'og']) this[k] = g(this[k], Float32Array); this.cap = c; }
  push(p, T, run, f, o, fd, od, fg, og) { if (this.n === this.cap) this._grow(this.cap * 2); const i = this.n++, N = v => (v == null ? NaN : v);
    this.p[i] = p; this.h[i] = T / H; this.run[i] = run; this.f[i] = f; this.o[i] = o; this.fd[i] = N(fd); this.od[i] = N(od); this.fg[i] = N(fg); this.og[i] = N(og); }
  pairs(bin = null) { const a = new Array(this.n), V = x => (x !== x ? null : x), r1 = x => Math.round(x * 10) / 10;
    for (let i = 0; i < this.n; i++) a[i] = { p: this.p[i], T: this.h[i] * H, run: this.run[i], bin, f: this.f[i], o: this.o[i], fd: V(this.fd[i]), od: V(this.od[i]), fg: V(this.fg[i]) == null ? null : r1(this.fg[i]), og: V(this.og[i]) == null ? null : r1(this.og[i]) }; return a; }
}
/* όλα τα ζεύγη Α ενός μοντέλου ως αντικείμενα (για ελέγχους· η αναφορά τα παίρνει ζώνη-ζώνη) */
export const pairsA = cols => cols.flatMap((c, b) => c.pairs(b));

/* ---- Ζεύγη ---- */
/* db = { points, models, runs, fc, obs, stations }. Επιστρέφει { A, B, P, meta, truth, pts }.
   Ζεύγος του Β: { s, p (αριθμός σημείου στο pts), T, bin, f, o, fd, od, fg, og, run, D }, s = αριθμητικό κλειδί δείγματος (σημείο, T, ζώνη).
   A[μοντέλο] = μία Col ανά ζώνη (κάθε run μετρά· στον Α δεν συγκρίνονται μοντέλα).
   Πίνακας Α = ακρίβεια μοντέλου, ορίζοντας από την ώρα του run, μόνο runs με ακριβή ταυτότητα.
   Πίνακας Β = τι μπορούσε να δείξει το Alkyon την ώρα απόφασης D = T − DLEAD[ζώνη]: το ΝΕΟΤΕΡΟ run με run_utc ≤ D και available_utc ≤ D που έχει
   τιμή για το T σε έκδοση με ώρα λήψης ≤ D. Ποτέ τιμή που ήρθε μετά το D. Μετρά ό,τι είχαμε στα χέρια μας, και run με εκτιμώμενη ταυτότητα.
   P.op = επιχειρησιακό persistence: η τελευταία μέτρηση που ΕΙΧΑΜΕ ΠΑΡΑΛΑΒΕΙ ως το D (όπως την ξέραμε τότε), ως πρόγνωση για το T.
   P.ideal = ιδανικό persistence: η μέτρηση της ώρας D σαν να ήταν διαθέσιμη αμέσως (μόνο για αναφορά· ΔΕΝ ήταν στα χέρια μας στο D).
   Κάθε ζεύγος του Β κρατά και την προέλευσή του: id (exact / estimated / mixed / product), age = ηλικία του run στο D σε ώρες,
   fb = true αν υπήρχε νεότερο διαθέσιμο run που ΔΕΝ είχε τιμή για το T και πήγαμε σε παλαιότερο. */
export function buildPairs(db, opt = {}) {
  const mode = opt.obsMode || 'nearest', pts = db.points.filter(p => p.kind === 'station' && p.station).map(p => p.code);
  const pRow = new Map(db.points.map(p => [p.code, p])), meta = { protocol: PROTOCOL, obsMode: mode, points: {}, skipped: {}, runs: {} };
  const wind = db.models.filter(m => m.kind === 'wind'), mById = new Map(wind.map(m => [m.id, m]));
  const fcRaw = new Map(), fcIx = new Map(), NONE = [];
  let arch = Infinity; for (const r of db.fc) { push(fcRaw, r.run_id + '|' + r.point_id + '|' + r.var, r); }
  const ixOf = k => { let v = fcIx.get(k); if (!v) { v = fcRaw.has(k) ? verIndex(fcRaw.get(k)) : NONE; fcIx.set(k, v); } return v; };
  const runs = db.runs.filter(r => mById.has(r.model_id) && r.status !== 'failed').map(r => ({ id: r.id, ident: r.ident, m: mById.get(r.model_id), t: ms(r.run_utc), av: r.available_utc ? ms(r.available_utc) : null }));
  const byModel = new Map(); for (const r of runs) { push(byModel, r.m.code, r); const id = r.m.mode === 'product' ? 'product' : (r.ident || 'none'), c = meta.runs[r.m.code] = meta.runs[r.m.code] || {}; c[id] = (c[id] || 0) + 1; }
  for (const rs of byModel.values()) rs.sort((a, b) => a.t - b.t);
  const A = {}, B = {}, P = { op: [], ideal: [] }, truthBy = new Map(), seenLoc = new Set(); for (const m of wind) { A[m.code] = BINS.map(() => new Col()); B[m.code] = []; }
  let tmin = Infinity, tmax = -Infinity;
  for (let pi = 0; pi < pts.length; pi++) { const code = pts[pi], p = pRow.get(code);
    const u = usableObs(db.obs, p.station); meta.points[code] = { src: u.src, sensor: u.sensor, n: u.rows.length, drop: u.drop };
    if (u.skip || !u.rows.length) { meta.skipped[code] = u.skip || 'no_obs'; continue; }
    const stn = (db.stations || []).find(s => s.code === p.station && s.colocated_with), lk = stn ? stn.colocated_with : p.station;   /* ίδιο όργανο / θέση → ένα κλειδί */
    if (seenLoc.has(lk)) { meta.skipped[code] = 'colocated'; continue; } seenLoc.add(lk);
    const tol = TOL_MIN[u.src] ?? 10;
    const truth = T => { if (mode === 'mean') { const h = obsHour(u.rows, T); return h ? { o: h.mean, od: null, og: h.gust } : null; }
      const x = obsAt(u.rows, T, tol); if (!x) return null; const h = obsHour(u.rows, T);
      return { o: x.o.ws, od: x.o.ws >= DIR_MIN_KN && !x.o.vrb && x.o.wd != null ? x.o.wd : null, og: h ? h.gust : null }; };
    /* υποψήφιες ώρες: πλησιέστερη → η κοντινότερη ακέραια ώρα· ωριαίος μέσος → η ώρα που ΚΛΕΙΝΕΙ το διάστημα (T−1h, T] της μέτρησης */
    const th = new Map(); for (const o of u.rows) { const T = (mode === 'mean' ? Math.ceil(o.t / H) : Math.round(o.t / H)) * H; if (!th.has(T)) { const y = truth(T); if (y) th.set(T, y); } }
    truthBy.set(pi, th);
    for (const T of th.keys()) { if (T < tmin) tmin = T; if (T > tmax) tmax = T; }
    /* --- Α --- */
    for (const r of runs) { if (r.m.mode === 'run' && r.ident !== 'exact') continue;   /* run με εκτιμώμενη ταυτότητα δεν μετρά ως «ακριβές run» */
      const s = ixOf(r.id + '|' + p.id + '|1'); if (!s.length) continue; const sd = ixOf(r.id + '|' + p.id + '|2'), sg = ixOf(r.id + '|' + p.id + '|3');
      for (let T = Math.ceil(r.t / H) * H, e = r.t + 168 * H; T < e; T += H) { const y = th.get(T); if (!y) continue; const b = binOf((T - r.t) / H); if (b < 0) continue; const v = valAt(s, T); if (v == null) continue; const g = valAt(sg, T);
        A[r.m.code][b].push(pi, T, r.id, v / 10, y.o, valAt(sd, T), y.od, g == null ? null : g / 10, y.og); } }
    /* --- Β --- */
    for (const [T, y] of th) for (let b = 0; b < BINS.length; b++) { const D = T - DLEAD[b] * H, s = ((T / H) * 32 + pi) * 8 + b;
      const pi_ = mode === 'mean' ? obsHour(u.rows, D) : obsBefore(u.rows, D, tol); if (pi_) P.ideal.push({ s, p: pi, T, bin: b, f: mode === 'mean' ? pi_.mean : pi_.ws, o: y.o, fd: null, od: null, fg: null, og: null, D });
      const po = obsKnown(u.known, D); if (po) P.op.push({ s, p: pi, T, bin: b, f: po.ws, o: y.o, fd: null, od: null, fg: null, og: null, D, age: (D - po.t) / H });
      for (const [mc, rs] of byModel) { let i = upper(rs, D) - 1, fb = false;
        for (; i >= 0; i--) { const r = rs[i]; if (T - r.t >= 169 * H) break; if (r.av != null && r.av > D) continue;
          const ix1 = ixOf(r.id + '|' + p.id + '|1'), v = valAt(ix1, T, D); if (v == null) { if (ix1.some(q => q.rt <= D)) fb = true; continue; }   /* το νεότερο run που ΗΤΑΝ στα χέρια μας στο D και έχει το T */
          const d = valAt(ixOf(r.id + '|' + p.id + '|2'), T, D), g = valAt(ixOf(r.id + '|' + p.id + '|3'), T, D);
          B[mc].push({ s, p: pi, T, bin: b, f: v / 10, o: y.o, fd: d, od: y.od, fg: g == null ? null : g / 10, og: y.og, run: r.id, D, id: r.m.mode === 'product' ? 'product' : (r.ident || 'none'), age: (D - r.t) / H, fb }); break; } } }
  }
  for (const r of db.fc) { const t = ms(r.retrieved_utc); if (t < arch) arch = t; }
  meta.from = isFinite(tmin) ? new Date(tmin).toISOString() : null; meta.to = isFinite(tmax) ? new Date(tmax).toISOString() : null;
  meta.days = isFinite(tmin) ? (tmax - tmin) / (24 * H) : 0; meta.archive_from = isFinite(arch) ? new Date(arch).toISOString() : null;
  return { A, B, P, meta, truth: truthBy, pts, arch };
}

/* ---- Μετρικά ---- */
const pct = (a, q) => { if (!a.length) return null; const s = Float64Array.from(a).sort(), i = (s.length - 1) * q, lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo); };
const rad = Math.PI / 180, uv = (s, d) => [-s * Math.sin(d * rad), -s * Math.cos(d * rad)];
const raw = pairs => { let sb = 0, sa = 0, sq = 0; for (const x of pairs) { const e = x.f - x.o; sb += e; sa += Math.abs(e); sq += e * e; } const n = pairs.length; return { n, bias: sb / n, mae: sa / n, rmse: Math.sqrt(sq / n) }; };
export function metrics(pairs) {
  const n = pairs.length; if (!n) return { n: 0 };
  let vq = 0, vn = 0, da = 0; const ab = [], un = [], r = raw(pairs);
  for (const x of pairs) { const e = x.f - x.o; ab.push(Math.abs(e)); un.push(Math.max(0, -e));
    if (x.fd != null && x.od != null) { const a = uv(x.f, x.fd), b = uv(x.o, x.od); vq += (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2; vn++; let dd = Math.abs(x.fd - x.od) % 360; if (dd > 180) dd = 360 - dd; da += dd; } }
  return { n, bias: R(r.bias), mae: R(r.mae), rmse: R(r.rmse), p90abs: R(pct(ab, 0.9)), p95under: R(pct(un, 0.95)), vrmse: vn ? R(Math.sqrt(vq / vn)) : null, n_dir: vn, dir_mae: vn ? R(da / vn, 1) : null };
}
/* κάθε σταθμός ίσο βάρος: μέσος όρος των (αστρογγύλευτων) μετρικών ανά σταθμό· σταθμός με λιγότερα από MIN_STATION_N ζεύγη δεν μπαίνει */
export function metricsByStation(pairs, minN = MIN_STATION_N) {
  const g = new Map(); for (const x of pairs) push(g, x.p, x);
  const m = [...g.values()].filter(a => a.length >= minN).map(raw), avg = f => R(m.reduce((a, x) => a + x[f], 0) / m.length);
  return m.length ? { stations: m.length, bias: avg('bias'), mae: avg('mae'), rmse: avg('rmse') } : { stations: 0 };
}
/* ριπές: ΜΟΝΟ διερευνητικά, χωρίς κατάταξη· μόνο ζεύγη όπου και οι δύο πλευρές έχουν ριπή */
export function gustMetrics(pairs) { const g = pairs.filter(x => x.fg != null && x.og != null).map(x => ({ f: x.fg, o: x.og })); if (!g.length) return { exploratory: true, n: 0 }; const r = raw(g); return { exploratory: true, n: r.n, bias: R(r.bias), mae: R(r.mae) }; }
/* Η ερώτηση του καπετάνιου: σε τι ποσοστό των ωρών ο πραγματικός άνεμος βγήκε πιο δυνατός από την πρόγνωση κατά ≥ 3 και ≥ 5 kn, και το χειρότερο. */
export function under(pairs) { const n = pairs.length; if (!n) return { n: 0 }; let a = 0, b = 0, w = -Infinity; for (const x of pairs) { const d = x.o - x.f, t = Math.round(d * 1e4) / 1e3; if (t >= 30) a++; if (t >= 50) b++; if (d > w) w = d; }   /* σύγκριση σε δέκατα: 4,1 − 1,1 είναι 3, όχι 2,9999… */ return { n, by3_pct: R(100 * a / n, 1), by5_pct: R(100 * b / n, 1), worst: R(w, 1) }; }

const NIC = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Nicosia', year: 'numeric', month: '2-digit', day: '2-digit' });
export const dayOf = T => NIC.format(new Date(T));
/* ΜΗΤΡΩΟ ΓΕΓΟΝΟΤΩΝ ενός ορίου, ΜΟΝΟ από τις μετρήσεις (truth: σημείο → ώρα → μέτρηση), πριν από οποιοδήποτε μοντέλο:
   επεισόδιο = ώρες ≥ όριο στον ίδιο σταθμό με απόσταση ≤ EP_GAP_H· γεγονός = επεισόδια (οποιωνδήποτε σταθμών) που απέχουν ≤ EP_GAP_H
   μεταξύ τους, ΑΚΟΜΗ ΚΙ ΑΝ ΔΕΝ ΕΠΙΚΑΛΥΠΤΟΝΤΑΙ (μια μέρα με αέρα σε 15 σταθμούς είναι ένα γεγονός, όχι 15 ανεξάρτητες παρατηρήσεις).
   Επιστρέφει { hours, episodes, events, ep: σημείο → (ώρα → αριθμός επεισοδίου), ev: [αριθμός γεγονότος ανά επεισόδιο] }. */
export function eventRegistry(truth, thr) {
  const eps = [], ep = new Map(); let hours = 0;
  for (const [p, th] of truth) { const ts = []; for (const [t, y] of th) if ((typeof y === 'number' ? y : y.o) >= thr) ts.push(t); ts.sort((a, b) => a - b); hours += ts.length;
    const m = new Map(); ep.set(p, m); let cur = null; for (const t of ts) { if (!cur || t - cur.b > EP_GAP_H * H) { cur = { a: t, b: t, i: eps.length }; eps.push(cur); } cur.b = t; m.set(t, cur.i); } }
  const ev = new Array(eps.length); let n = -1, end = -Infinity; for (const e of [...eps].sort((x, y) => x.a - y.a)) { if (e.a - end > EP_GAP_H * H) n++; ev[e.i] = n; if (e.b > end) end = e.b; }
  return { thr, hours, episodes: eps.length, events: n + 1, ep, ev };
}
/* Υπερβάσεις ορίου ενός μοντέλου σε ΕΝΑΝ ορίζοντα απόφασης: ΩΡΕΣ, ΕΠΕΙΣΟΔΙΑ ανά σταθμό, ΑΝΕΞΑΡΤΗΤΑ ΓΕΓΟΝΟΤΑ, ΜΕΡΕΣ (ώρα Κύπρου).
   Κάθε (σταθμός, T) μετρά μία φορά (τα ζεύγη πρέπει να είναι ενός ορίζοντα· αλλιώς μετρά το πρώτο). Τα επεισόδια και τα γεγονότα έρχονται από
   το μητρώο των μετρήσεων (reg), ΙΔΙΟ για όλα τα μοντέλα: ένα μοντέλο «αξιολογήθηκε» σε ένα γεγονός αν είχε πρόγνωση έστω σε μία ώρα του,
   το «έχασε» αν καμία από αυτές δεν ήταν ≥ όριο, αλλιώς το γεγονός είναι «χωρίς κάλυψη» για αυτό. Ισχυρό συμπέρασμα μόνο με ≥ STRONG_EVENTS
   γεγονότα που αξιολογήθηκαν. Χωρίς reg, το μητρώο φτιάχνεται από τα ίδια τα ζεύγη (μόνο για δοκιμές).
   top = ο σταθμός με τις περισσότερες ώρες υπέρβασης και το μερίδιό του. err_when_obs = μέσο σφάλμα (πρόγνωση − μέτρηση) στις ώρες υπέρβασης. */
export function exceed(pairs, thr, reg = null) {
  const u = new Map(); for (const x of pairs) { const k = x.p + '|' + x.T; if (!u.has(k)) u.set(k, x); }
  if (!reg) { const t = new Map(); for (const x of u.values()) { if (!t.has(x.p)) t.set(x.p, new Map()); t.get(x.p).set(x.T, x.o); } reg = eventRegistry(t, thr); }
  let hit = 0, miss = 0, fa = 0, cn = 0, se = 0; const byP = new Map(), days = new Set(), epS = new Map(), evS = new Map();
  for (const x of u.values()) { const fo = x.f >= thr, oo = x.o >= thr; if (fo && oo) hit++; else if (oo) miss++; else if (fo) fa++; else cn++; if (!oo) continue;
    byP.set(x.p, (byP.get(x.p) || 0) + 1); days.add(dayOf(x.T)); se += x.f - x.o;
    const e = reg.ep.get(x.p) && reg.ep.get(x.p).get(x.T); if (e == null) continue; epS.set(e, epS.get(e) || fo); const g = reg.ev[e]; evS.set(g, evS.get(g) || fo); }
  const n = hit + miss, top = [...byP.entries()].sort((a, b) => b[1] - a[1])[0], lost = m => [...m.values()].filter(w => !w).length;
  return { thr, n: u.size, hours: n, truth_hours: reg.hours, episodes: epS.size, events: evS.size, truth_events: reg.events, events_uncovered: reg.events - evS.size, days: days.size, stations: byP.size,
    top: top ? { p: top[0], pct: R(100 * top[1] / n, 0) } : null, hit, miss, fa, cn, missed_pct: n ? R(100 * miss / n, 1) : null, false_alarm_pct: hit + fa ? R(100 * fa / (hit + fa), 1) : null, err_when_obs: n ? R(se / n) : null,
    freq_bias: n ? R((hit + fa) / n) : null, csi: hit + miss + fa ? R(hit / (hit + miss + fa)) : null, episodes_missed: epS.size ? lost(epS) : null, events_missed: evS.size ? lost(evS) : null, strong: evS.size >= STRONG_EVENTS };
}

/* ---- Ίδιο δείγμα ---- */
/* κρατά μόνο τα ζεύγη με κλειδί δείγματος s που υπάρχει σε ΟΛΕΣ τις λίστες */
export function sameSample(by, codes) {
  const sets = codes.map(c => new Set(by[c].map(x => x.s))), cs = new Set(); for (const k of sets[0]) if (sets.every(s => s.has(k))) cs.add(k);
  const out = {}; codes.forEach(c => { out[c] = by[c].filter(x => cs.has(x.s)); }); return { n: cs.size, by: out };
}
/* Διαθεσιμότητα ανά ζώνη: από τις (σημείο, ώρα) που είχαν ΜΕΤΡΗΣΗ και η ώρα απόφασής τους ήταν μετά την αρχή της συλλογής, σε πόσες είχε
   πρόγνωση το μοντέλο. Παρονομαστής = οι μετρήσεις, όχι ό,τι έτυχε να έχουν τα μοντέλα. */
export function availability(pairs, truth, bin, arch = -Infinity) {
  let den = 0; for (const th of truth.values()) for (const T of th.keys()) if (T - DLEAD[bin] * H >= arch) den++;
  let n = 0; for (const x of pairs) if (x.bin === bin && x.D >= arch) n++; return den ? R(100 * n / den, 1) : null;
}

/* ---- Αβεβαιότητα: paired block bootstrap ---- */
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/* Διαφορά MAE (Α − Β) στο ΙΔΙΟ δείγμα. Τα blocks είναι χρονικά (όλοι οι σταθμοί της ίδιας περιόδου μαζί). alpha ήδη διορθωμένο για πολλές
   συγκρίσεις. Οι επαναλήψεις ανεβαίνουν μόνες τους σε ≥ 20 / alpha (αλλιώς το άκρο του διαστήματος θα ήταν απλώς η ακραία επανάληψη)·
   με λιγότερα από MIN_BLOCKS blocks ή αν θα χρειάζονταν πάνω από BOOT_MAX επαναλήψεις, ΔΕΝ δίνεται διάστημα (ok: false). */
export function bootDiff(pa, pb, o = {}) {
  const blockH = o.blockH || 24, alpha = o.alpha || 0.05, need = Math.ceil(20 / alpha), n = Math.max(o.n || 2000, need), rnd = rng(o.seed ?? 1), mb = new Map(pb.map(x => [x.s, x])), blocks = new Map();
  for (const a of pa) { const b = mb.get(a.s); if (!b) continue; const id = Math.floor(a.T / (blockH * H)); let g = blocks.get(id); if (!g) { g = [0, 0, 0]; blocks.set(id, g); } g[0] += Math.abs(a.f - a.o); g[1] += Math.abs(b.f - b.o); g[2]++; }
  const bl = [...blocks.entries()].sort((a, b) => a[0] - b[0]).map(e => e[1]), tot = bl.reduce((s, g) => s + g[2], 0), raw_ = tot ? bl.reduce((s, g) => s + g[0] - g[1], 0) / tot : null;   /* blocks με τη σειρά του χρόνου: ίδιο αποτέλεσμα όπως κι αν ήρθε η εξαγωγή */
  const base = { blockH, blocks: bl.length, n: tot, reps: 0, diff: R(raw_, 3), lo: null, hi: null, ok: false, raw: { diff: raw_, lo: null, hi: null } };
  if (bl.length < (o.minBlocks ?? MIN_BLOCKS) || need > BOOT_MAX) return base;
  const ds = new Float64Array(n); for (let i = 0; i < n; i++) { let sa = 0, sb = 0, c = 0; for (let j = 0; j < bl.length; j++) { const g = bl[Math.floor(rnd() * bl.length)]; sa += g[0]; sb += g[1]; c += g[2]; } ds[i] = (sa - sb) / c; }
  const lo = pct(ds, alpha / 2), hi = pct(ds, 1 - alpha / 2);
  return { ...base, reps: n, lo: R(lo, 3), hi: R(hi, 3), ok: true, raw: { diff: raw_, lo, hi } };   /* raw = χωρίς στρογγύλευση· ΜΟΝΟ αυτό κρίνει την ετυμηγορία */
}
/* Ετυμηγορία για ένα ζεύγος μοντέλων ΣΤΟ ΙΔΙΟ ΔΕΙΓΜΑ (pa, pb με τα ίδια s). «a» / «b» = καλύτερο ΜΟΝΟ αν: το κοινό δείγμα καλύπτει ≥ MIN_DAYS
   διαφορετικές μέρες, υπάρχει διάστημα και με τα ΤΡΙΑ μεγέθη block, κανένα δεν περιέχει το 0, και η διαφορά είναι ≥ PRACTICAL_KN.
   «equivalent» μόνο αν όλα τα διαστήματα είναι μέσα στο ±PRACTICAL_KN. «too-early» κάτω από MIN_DAYS μέρες. Αλλιώς «inconclusive». */
export function verdict(pa, pb, o = {}) {
  const days = new Set(pa.map(x => dayOf(x.T))).size, alpha = (o.alpha || 0.05) / Math.max(1, o.comparisons || 1);
  if (days < MIN_DAYS) return { verdict: 'too-early', days, boots: [] };
  const bs = BLOCKS_H.map(blockH => bootDiff(pa, pb, { blockH, n: o.n, seed: o.seed, alpha, minBlocks: o.minBlocks }));
  if (bs.some(b => !b.ok)) return { verdict: 'inconclusive', days, boots: bs };
  const sig = bs.every(b => b.raw.lo > 0) || bs.every(b => b.raw.hi < 0), d = bs[0].raw.diff;   /* αποφάσεις με πλήρη ακρίβεια· η στρογγύλευση είναι μόνο για την οθόνη */
  if (sig && Math.abs(d) >= PRACTICAL_KN) return { verdict: d < 0 ? 'a' : 'b', days, boots: bs };
  if (bs.every(b => b.raw.lo > -PRACTICAL_KN && b.raw.hi < PRACTICAL_KN)) return { verdict: 'equivalent', days, boots: bs };
  return { verdict: 'inconclusive', days, boots: bs };
}

/* ---- Αναφορά ---- */
/* προέλευση των ζευγών του Β: τι ποσοστό ήταν ακριβές run / εκτιμώμενο / μικτό / προϊόν, διάμεση ηλικία του run στο D, ποσοστό «πήγαμε σε παλαιότερο run» */
export function provenance(pairs) { const n = pairs.length; if (!n) return { n: 0 }; const id = {}; let fb = 0; for (const x of pairs) { id[x.id] = (id[x.id] || 0) + 1; if (x.fb) fb++; }
  for (const k in id) id[k] = R(100 * id[k] / n, 1); return { n, ident_pct: id, run_age_h_median: R(pct(pairs.map(x => x.age), 0.5), 1), fallback_pct: R(100 * fb / n, 1) }; }
export function report(db, opt = {}) {
  const { A, B, P, meta, truth, pts, arch } = buildPairs(db, opt), codes = Object.keys(B), lab = i => BINS[i].join('–') + ' h', split = a => { const o = BINS.map(() => []); for (const x of a) o[x.bin].push(x); return o; };
  const Bb = {}; for (const c of codes) Bb[c] = split(B[c]); const Pop = split(P.op), Pid = split(P.ideal), regs = THR.map(t => eventRegistry(truth, t));
  const row = (x, i) => ({ bin: lab(i), ...metrics(x), by_station: metricsByStation(x), under: under(x), gust: gustMetrics(x) });
  const out = { protocol: PROTOCOL, meta, points: pts, lead_h: DLEAD, A: {}, B: {}, persistence: Pop.map((x, i) => ({ bin: lab(i), lead_h: DLEAD[i], ...metrics(x), obs_age_h_median: x.length ? R(pct(x.map(q => q.age), 0.5), 2) : null })),
    ideal_persistence: Pid.map((x, i) => ({ bin: lab(i), lead_h: DLEAD[i], ...metrics(x) })), truth_exceed: regs.map(g => ({ thr: g.thr, hours: g.hours, episodes: g.episodes, events: g.events })), exceed_B: {}, stations_B: {}, compare_B: [] };
  for (const c of codes) { out.A[c] = A[c].map((col, i) => row(col.pairs(i), i));
    /* Β: δίπλα σε κάθε γραμμή η διαθεσιμότητα, η προέλευση και το MAE απέναντι στο επιχειρησιακό persistence ΣΤΟ ΙΔΙΟ ΔΕΙΓΜΑ (< 1 = το μοντέλο βοηθά) */
    out.B[c] = Bb[c].map((x, i) => { const s = sameSample({ m: x, p: Pop[i] }, ['m', 'p']), mm = s.n ? raw(s.by.m).mae : null, mp = s.n ? raw(s.by.p).mae : null;
      return { ...row(x, i), lead_h: DLEAD[i], availability_pct: availability(x, truth, i, arch), provenance: provenance(x), vs_persistence: { n: s.n, mae: R(mm), mae_persistence: R(mp), ratio: mp ? R(mm / mp) : null } }; });
    out.exceed_B[c] = Bb[c].map((x, i) => ({ bin: lab(i), lead_h: DLEAD[i], thr: THR.map((t, k) => exceed(x, t, regs[k])) }));
    /* ανά σταθμό ΚΑΙ ανά ορίζοντα απόφασης (2 / 5 / 9 / 18 h, ποτέ ανακατεμένοι): προφυλαγμένοι και εκτεθειμένοι σταθμοί δεν αλληλοεξουδετερώνονται σιωπηλά */
    out.stations_B[c] = [0, 1, 2, 3].map(i => { const g = new Map(); for (const x of Bb[c][i]) push(g, x.p, x);
      return { lead_h: DLEAD[i], rows: [...g.entries()].sort((a, b) => a[0] - b[0]).map(([p, x]) => ({ p: pts[p], ...metrics(x), under: under(x), strong_wind: exceed(x, THR[0], eventRegistry(new Map([[p, truth.get(p)]]), THR[0])) })) }; }); }   /* εδώ το μητρώο είναι ΤΟΥ ΣΤΑΘΜΟΥ: αέρας σε άλλον σταθμό δεν είναι «γεγονός χωρίς κάλυψη» για αυτόν */
  /* Συγκρίσεις ΜΟΝΟ στο ίδιο δείγμα, στον πίνακα Β, ανά ζώνη· ακριβή runs και «προϊόντα» χωριστά, με ΜΙΑ κοινή διόρθωση για όλες τις συγκρίσεις. */
  const mode = c => db.models.find(m => m.code === c).mode, run = codes.filter(c => mode(c) === 'run'), prod = codes.filter(c => mode(c) !== 'run'), todo = [];
  for (const grp of [run, prod]) for (let i = 0; i < grp.length; i++) for (let j = i + 1; j < grp.length; j++) for (let b = 0; b < BINS.length; b++) { const s = sameSample({ a: Bb[grp[i]][b], b: Bb[grp[j]][b] }, ['a', 'b']); if (s.n) todo.push([grp[i], grp[j], b, s]); }
  for (const [a, b, i, s] of todo) out.compare_B.push({ a, b, bin: lab(i), lead_h: DLEAD[i], n: s.n, mae_a: R(raw(s.by.a).mae), mae_b: R(raw(s.by.b).mae), mae_a_station: metricsByStation(s.by.a).mae ?? null, mae_b_station: metricsByStation(s.by.b).mae ?? null,
    availability_a: out.B[a][i].availability_pct, availability_b: out.B[b][i].availability_pct, ...verdict(s.by.a, s.by.b, { comparisons: todo.length, n: opt.boot, seed: opt.seed }) });
  return out;
}
