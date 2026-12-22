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
  const sensor = d ? d.sensor : (sensors[0] ?? ''), drop = { other_sensor: 0, no_ws: 0, moved: 0, amb: 0 }, rows = [];
  for (const o of all) {
    if ((o.sensor || '') !== sensor) { drop.other_sensor++; continue; }
    if (o.ws == null) { drop.no_ws++; continue; }
    if (o.loc != null && o.loc > 1) { drop.moved++; continue; }
    if (Array.isArray(o.hist) && o.hist.some(h => h && h.amb === true)) { drop.amb++; continue; }
    rows.push({ t: ms(o.t), ws: o.ws / 10, wd: o.wd_vrb ? null : (o.wd ?? null), vrb: !!o.wd_vrb, wg: o.wg == null ? null : o.wg / 10 });
  }
  rows.sort((a, b) => a.t - b.t);
  return { src, sensor, rows, drop };
}
/* πλησιέστερη μέτρηση στο T μέσα στην ανοχή· ισοπαλία → η παλαιότερη. rows ταξινομημένα κατά t. */
export function obsAt(rows, T, tolMin) {
  const i = upper(rows, T), a = rows[i - 1], b = rows[i], da = a ? T - a.t : Infinity, db = b ? b.t - T : Infinity, o = da <= db ? a : b, d = Math.min(da, db);
  return o && d <= tolMin * 60e3 ? { o, dt: Math.round((o.t - T) / 60e3) } : null;
}
/* τελευταία μέτρηση ΠΡΙΝ ή ΑΚΡΙΒΩΣ στο D (ποτέ μετά: θα ήταν πληροφορία από το μέλλον), όχι παλαιότερη από την ανοχή */
export function obsBefore(rows, D, tolMin) { const o = rows[upper(rows, D) - 1]; return o && D - o.t <= tolMin * 60e3 ? o : null; }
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
   P[μοντέλο-ανεξάρτητο] = persistence: η μέτρηση της ώρας απόφασης ως πρόγνωση (υποθέτει ότι ήταν διαθέσιμη αμέσως· είναι ευνοϊκό γι' αυτήν). */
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
  const A = {}, B = {}, P = [], truthBy = new Map(), seenLoc = new Set(); for (const m of wind) { A[m.code] = BINS.map(() => new Col()); B[m.code] = []; }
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
    const th = new Map(); for (const o of u.rows) { const T = Math.round(o.t / H) * H; if (!th.has(T)) { const y = truth(T); if (y) th.set(T, y); } }
    truthBy.set(pi, th);
    for (const T of th.keys()) { if (T < tmin) tmin = T; if (T > tmax) tmax = T; }
    /* --- Α --- */
    for (const r of runs) { if (r.m.mode === 'run' && r.ident !== 'exact') continue;   /* run με εκτιμώμενη ταυτότητα δεν μετρά ως «ακριβές run» */
      const s = ixOf(r.id + '|' + p.id + '|1'); if (!s.length) continue; const sd = ixOf(r.id + '|' + p.id + '|2'), sg = ixOf(r.id + '|' + p.id + '|3');
      for (let T = Math.ceil(r.t / H) * H, e = r.t + 168 * H; T < e; T += H) { const y = th.get(T); if (!y) continue; const b = binOf((T - r.t) / H); if (b < 0) continue; const v = valAt(s, T); if (v == null) continue; const g = valAt(sg, T);
        A[r.m.code][b].push(pi, T, r.id, v / 10, y.o, valAt(sd, T), y.od, g == null ? null : g / 10, y.og); } }
    /* --- Β --- */
    for (const [T, y] of th) for (let b = 0; b < BINS.length; b++) { const D = T - DLEAD[b] * H, s = ((T / H) * 32 + pi) * 8 + b;
      const pv = mode === 'mean' ? obsHour(u.rows, D) : obsBefore(u.rows, D, tol); if (pv) P.push({ s, p: pi, T, bin: b, f: mode === 'mean' ? pv.mean : pv.ws, o: y.o, fd: null, od: null, fg: null, og: null, D });
      for (const [mc, rs] of byModel) { let i = upper(rs, D) - 1;
        for (; i >= 0; i--) { const r = rs[i]; if (T - r.t >= 169 * H) break; if (r.av != null && r.av > D) continue;
          const v = valAt(ixOf(r.id + '|' + p.id + '|1'), T, D); if (v == null) continue;   /* το νεότερο run που ΗΤΑΝ στα χέρια μας στο D και έχει το T */
          const d = valAt(ixOf(r.id + '|' + p.id + '|2'), T, D), g = valAt(ixOf(r.id + '|' + p.id + '|3'), T, D);
          B[mc].push({ s, p: pi, T, bin: b, f: v / 10, o: y.o, fd: d, od: y.od, fg: g == null ? null : g / 10, og: y.og, run: r.id, D }); break; } } }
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
export function under(pairs) { const n = pairs.length; if (!n) return { n: 0 }; let a = 0, b = 0, w = -Infinity; for (const x of pairs) { const d = x.o - x.f; if (d >= 3) a++; if (d >= 5) b++; if (d > w) w = d; } return { n, by3_pct: R(100 * a / n, 1), by5_pct: R(100 * b / n, 1), worst: R(w, 1) }; }

const NIC = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Nicosia', year: 'numeric', month: '2-digit', day: '2-digit' });
export const dayOf = T => NIC.format(new Date(T));
/* Επεισόδια υπέρβασης από τις ΜΕΤΡΗΣΕΙΣ ενός σταθμού: συνεχόμενες ώρες ≥ όριο με κενό ≤ EP_GAP_H. Επιστρέφει ώρα → [αρχή, τέλος] επεισοδίου. */
export function episodesOf(th, thr) {
  const ts = []; for (const [t, y] of th) if ((typeof y === 'number' ? y : y.o) >= thr) ts.push(t); ts.sort((a, b) => a - b);
  const id = new Map(); let cur = null; for (const t of ts) { if (!cur || t - cur[1] > EP_GAP_H * H) cur = [t, t]; cur[1] = t; id.set(t, cur); } return id;
}
/* Υπερβάσεις ορίου: χωριστά ΩΡΕΣ, ΕΠΕΙΣΟΔΙΑ ανά σταθμό, ΑΝΕΞΑΡΤΗΤΑ ΓΕΓΟΝΟΤΑ και ΜΕΡΕΣ (ώρα Κύπρου). Κάθε (σταθμός, T) μετρά μία φορά.
   Τα επεισόδια ορίζονται από τις μετρήσεις (truth: σημείο → ώρα → μέτρηση), ώστε μοντέλο με βήμα 3 ή 6 ωρών να μη «σπάει» ένα επεισόδιο σε πολλά.
   Γεγονός = επεισόδια διαφορετικών σταθμών που επικαλύπτονται χρονικά (κενό ≤ EP_GAP_H) μετρούν ΕΝΑ: μια μέρα με αέρα σε 15 σταθμούς δεν είναι
   15 ανεξάρτητες παρατηρήσεις. Ισχυρό συμπέρασμα μόνο με ≥ STRONG_EVENTS γεγονότα. «Χάθηκε» = καμία ώρα του με πρόγνωση δεν ήταν ≥ όριο.
   top = ο σταθμός με τις περισσότερες ώρες υπέρβασης και το μερίδιό του. err_when_obs = μέσο σφάλμα (πρόγνωση − μέτρηση) στις ώρες υπέρβασης. */
export function exceed(pairs, thr, truth = null) {
  const u = new Map(); for (const x of pairs) { const k = x.p + '|' + x.T; if (!u.has(k)) u.set(k, x); }
  let hit = 0, miss = 0, fa = 0, cn = 0, se = 0; const byP = new Map(), days = new Set();
  for (const x of u.values()) { const fo = x.f >= thr, oo = x.o >= thr; if (fo && oo) hit++; else if (oo) miss++; else if (fo) fa++; else cn++; if (oo) { push(byP, x.p, x); days.add(dayOf(x.T)); se += x.f - x.o; } }
  const eps = new Map();
  for (const [p, a] of byP) { const th = truth && truth.get(p) ? truth.get(p) : new Map(a.map(x => [x.T, x.o])), id = episodesOf(th, thr);
    for (const x of a) { const e = id.get(x.T) || [x.T, x.T]; let o = eps.get(e); if (!o) { o = { a: e[0], b: e[1], warned: false }; eps.set(e, o); } if (x.f >= thr) o.warned = true; } }
  const el = [...eps.values()].sort((x, y) => x.a - y.a), ev = []; for (const e of el) { const l = ev[ev.length - 1]; if (l && e.a - l.b <= EP_GAP_H * H) { l.b = Math.max(l.b, e.b); l.warned = l.warned || e.warned; } else ev.push({ a: e.a, b: e.b, warned: e.warned }); }
  const n = hit + miss, top = [...byP.entries()].sort((a, b) => b[1].length - a[1].length)[0];
  return { thr, n: u.size, hours: n, episodes: el.length, events: ev.length, days: days.size, stations: byP.size, top: top ? { p: top[0], pct: R(100 * top[1].length / n, 0) } : null, hit, miss, fa, cn,
    missed_pct: n ? R(100 * miss / n, 1) : null, false_alarm_pct: hit + fa ? R(100 * fa / (hit + fa), 1) : null, err_when_obs: n ? R(se / n) : null,
    freq_bias: n ? R((hit + fa) / n) : null, csi: hit + miss + fa ? R(hit / (hit + miss + fa)) : null, episodes_missed: el.length ? el.filter(e => !e.warned).length : null, events_missed: ev.length ? ev.filter(e => !e.warned).length : null, strong: ev.length >= STRONG_EVENTS };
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
  const bl = [...blocks.values()], tot = bl.reduce((s, g) => s + g[2], 0), base = { blockH, blocks: bl.length, n: tot, reps: 0, diff: tot ? R(bl.reduce((s, g) => s + g[0] - g[1], 0) / tot, 3) : null, lo: null, hi: null, ok: false };
  if (bl.length < (o.minBlocks ?? MIN_BLOCKS) || need > BOOT_MAX) return base;
  const ds = new Float64Array(n); for (let i = 0; i < n; i++) { let sa = 0, sb = 0, c = 0; for (let j = 0; j < bl.length; j++) { const g = bl[Math.floor(rnd() * bl.length)]; sa += g[0]; sb += g[1]; c += g[2]; } ds[i] = (sa - sb) / c; }
  return { ...base, reps: n, lo: R(pct(ds, alpha / 2), 3), hi: R(pct(ds, 1 - alpha / 2), 3), ok: true };
}
/* Ετυμηγορία για ένα ζεύγος μοντέλων ΣΤΟ ΙΔΙΟ ΔΕΙΓΜΑ (pa, pb με τα ίδια s). «a» / «b» = καλύτερο ΜΟΝΟ αν: το κοινό δείγμα καλύπτει ≥ MIN_DAYS
   διαφορετικές μέρες, υπάρχει διάστημα και με τα ΤΡΙΑ μεγέθη block, κανένα δεν περιέχει το 0, και η διαφορά είναι ≥ PRACTICAL_KN.
   «equivalent» μόνο αν όλα τα διαστήματα είναι μέσα στο ±PRACTICAL_KN. «too-early» κάτω από MIN_DAYS μέρες. Αλλιώς «inconclusive». */
export function verdict(pa, pb, o = {}) {
  const days = new Set(pa.map(x => dayOf(x.T))).size, alpha = (o.alpha || 0.05) / Math.max(1, o.comparisons || 1);
  if (days < MIN_DAYS) return { verdict: 'too-early', days, boots: [] };
  const bs = BLOCKS_H.map(blockH => bootDiff(pa, pb, { blockH, n: o.n, seed: o.seed, alpha, minBlocks: o.minBlocks }));
  if (bs.some(b => !b.ok)) return { verdict: 'inconclusive', days, boots: bs };
  const sig = bs.every(b => b.lo > 0) || bs.every(b => b.hi < 0), d = bs[0].diff;
  if (sig && Math.abs(d) >= PRACTICAL_KN) return { verdict: d < 0 ? 'a' : 'b', days, boots: bs };
  if (bs.every(b => b.lo > -PRACTICAL_KN && b.hi < PRACTICAL_KN)) return { verdict: 'equivalent', days, boots: bs };
  return { verdict: 'inconclusive', days, boots: bs };
}

/* ---- Αναφορά ---- */
export function report(db, opt = {}) {
  const { A, B, P, meta, truth, pts, arch } = buildPairs(db, opt), codes = Object.keys(B), lab = i => BINS[i].join('–') + ' h', split = a => { const o = BINS.map(() => []); for (const x of a) o[x.bin].push(x); return o; };
  const Bb = {}; for (const c of codes) Bb[c] = split(B[c]); const Pb = split(P);
  const row = (x, i) => ({ bin: lab(i), ...metrics(x), by_station: metricsByStation(x), under: under(x), gust: gustMetrics(x) });
  const out = { protocol: PROTOCOL, meta, points: pts, lead_h: DLEAD, A: {}, B: {}, persistence: Pb.map((x, i) => ({ bin: lab(i), ...metrics(x) })), exceed_B: {}, stations_B: {}, compare_B: [] };
  for (const c of codes) { out.A[c] = A[c].map((col, i) => row(col.pairs(i), i));
    /* Β: δίπλα σε κάθε γραμμή η διαθεσιμότητα και το MAE απέναντι στο persistence ΣΤΟ ΙΔΙΟ ΔΕΙΓΜΑ (< 1 = καλύτερο από το «θα μείνει όπως τώρα») */
    out.B[c] = Bb[c].map((x, i) => { const s = sameSample({ m: x, p: Pb[i] }, ['m', 'p']), mm = s.n ? raw(s.by.m).mae : null, mp = s.n ? raw(s.by.p).mae : null;
      return { ...row(x, i), lead_h: DLEAD[i], availability_pct: availability(x, truth, i, arch), vs_persistence: { n: s.n, mae: R(mm), mae_persistence: R(mp), ratio: mp ? R(mm / mp) : null } }; });
    out.exceed_B[c] = Bb[c].map((x, i) => ({ bin: lab(i), thr: THR.map(t => exceed(x, t, truth)) }));
    /* ανά σταθμό (αποφάσεις ως 24 h πριν): προφυλαγμένοι και εκτεθειμένοι σταθμοί δεν πρέπει να αλληλοεξουδετερώνονται σιωπηλά */
    const g = new Map(); for (let i = 0; i <= 3; i++) for (const x of Bb[c][i]) push(g, x.p, x);
    out.stations_B[c] = [...g.entries()].sort((a, b) => a[0] - b[0]).map(([p, x]) => ({ p: pts[p], ...metrics(x), under: under(x), strong_wind: exceed(x, THR[0], truth) })); }
  /* Συγκρίσεις ΜΟΝΟ στο ίδιο δείγμα, στον πίνακα Β, ανά ζώνη· ακριβή runs και «προϊόντα» χωριστά, με ΜΙΑ κοινή διόρθωση για όλες τις συγκρίσεις. */
  const mode = c => db.models.find(m => m.code === c).mode, run = codes.filter(c => mode(c) === 'run'), prod = codes.filter(c => mode(c) !== 'run'), todo = [];
  for (const grp of [run, prod]) for (let i = 0; i < grp.length; i++) for (let j = i + 1; j < grp.length; j++) for (let b = 0; b < BINS.length; b++) { const s = sameSample({ a: Bb[grp[i]][b], b: Bb[grp[j]][b] }, ['a', 'b']); if (s.n) todo.push([grp[i], grp[j], b, s]); }
  for (const [a, b, i, s] of todo) out.compare_B.push({ a, b, bin: lab(i), n: s.n, mae_a: R(raw(s.by.a).mae), mae_b: R(raw(s.by.b).mae), mae_a_station: metricsByStation(s.by.a).mae ?? null, mae_b_station: metricsByStation(s.by.b).mae ?? null,
    availability_a: out.B[a][i].availability_pct, availability_b: out.B[b][i].availability_pct, ...verdict(s.by.a, s.by.b, { comparisons: todo.length, n: opt.boot, seed: opt.seed }) });
  return out;
}
