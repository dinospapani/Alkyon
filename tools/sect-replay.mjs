// Alkyon · m-sect-rec: συνθετικές διαδρομές ντριφτ για δοκιμή στο γραφείο και σύνοψη ενός αρχείου καταγραφής.
//   node tools/sect-replay.mjs make --kn 0.8 --dir 135 --sec 300 --noise 5 --tau 60 --seed 7 > drift.json
//   node tools/sect-replay.mjs info drift.json
//   node tools/sect-replay.mjs eval --runs 60            (m-sect-drift-core: Monte Carlo του εκτιμητή ντριφτ, ~1,5 s ανά 10 διαδρομές)
//   node tools/sect-replay.mjs drift drift.json           (ο εκτιμητής πάνω σε ένα αρχείο καταγραφής)
// Ο θόρυβος GPS είναι ΣΥΣΧΕΤΙΣΜΕΝΟΣ στον χρόνο (Gauss–Markov, σ = noise m, τ = tau s): με λευκό θόρυβο τα tests βγαίνουν ψεύτικα αισιόδοξα
// (έλεγχος κανόνα 18, 23/12). Οι τιμές σ και τ είναι υπόθεση ώσπου να υπάρξει πραγματική καταγραφή.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url);
const G = require('../v4/sectgeo.js'), T = require('../v4/sectrack.js'), D = require('../v4/sectdrift.js');

/* mulberry32: και οι μικροί σπόροι (1, 2, 7…) δίνουν καλή πρώτη τιμή (το xorshift χωρίς προθέρμανση έδινε πρώτο σφάλμα 3–4 σ) */
export function rng(seed) { let s = (seed >>> 0) + 0x9E3779B9; const u = () => { s = (s + 0x6D2B79F5) >>> 0; let z = s; z = Math.imul(z ^ (z >>> 15), z | 1); z ^= z + Math.imul(z ^ (z >>> 7), z | 61); return (((z ^ (z >>> 14)) >>> 0) + 0.5) / 4294967296; };
  return { u, n: () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u()) }; }
/* legs: [{sec, kn, dir}] διαδοχικά σκέλη· dt: διάστημα στιγμάτων (s)· jitter: τυχαία απόκλιση του διαστήματος (s)· drop: πιθανότητα να λείπει ένα στίγμα */
export function synth({ legs = [{ sec: 300, kn: 0.8, dir: 135 }], dt = 1, jitter = 0, noise = 5, tau = 60, seed = 1, drop = 0, acc = null } = {}) {
  const r = rng(seed), rec = T.recorder(), pl = G.plane(0, 0); let x = 0, y = 0, t = 0, ex = 0, ey = 0;
  const a = (step) => Math.exp(-step / Math.max(1e-6, tau)), put = () => { const ll = pl.toLL(x + ex, y + ey); if (rec.push({ t: Math.round(t * 1000), lat: ll.lat, lon: ll.lon, acc: acc == null ? Math.max(3, noise) : acc }) !== 'ok') throw new Error('synth: στίγμα δεν γράφτηκε'); };
  ex = r.n() * noise; ey = r.n() * noise; put();
  for (const leg of legs) { const v = G.vecOf(leg.dir, G.ms(leg.kn)); let left = leg.sec;
    while (left > 1e-9) { let step = Math.max(0.2, dt + (jitter ? (r.u() * 2 - 1) * jitter : 0)); if (left - step < 0.2) step = left;   /* το υπόλοιπο του σκέλους μπαίνει στο τελευταίο βήμα: ποτέ στίγματα πιο κοντά από 0,2 s */
      const k = a(step), q = Math.sqrt(1 - k * k);
      x += v.x * step; y += v.y * step; t += step; left -= step; ex = ex * k + r.n() * noise * q; ey = ey * k + r.n() * noise * q;
      if (!(drop && r.u() < drop)) put(); } }
  return rec.dump({ app: 'synth', device: `seed ${seed} σ ${noise} τ ${tau}` });
}
export function info(file) { const f = file.fixes, n = f.length; if (n < 2) return { n };
  const d = []; for (let i = 1; i < n; i++) d.push(f[i][0] - f[i - 1][0]); d.sort((p, q) => p - q);
  const dx = f[n - 1][1] - f[0][1], dy = f[n - 1][2] - f[0][2], sec = (f[n - 1][0] - f[0][0]) / 1000, len = Math.hypot(dx, dy);
  return { n, sec: Math.round(sec), medianDtMs: d[Math.floor(d.length / 2)], maxDtMs: d[d.length - 1], netM: Math.round(len), netDir: len ? Math.round(G.vecBearing(dx, dy)) : null, netKn: +(G.kn(len / Math.max(1, sec))).toFixed(2), marks: (file.marks || []).length }; }

/* m-sect-drift-core: πόσο καλά δουλεύει ο εκτιμητής ντριφτ σε N συνθετικές διαδρομές ενός σεναρίου.
   make(seed) → αρχείο sect-track· truth(sec) → αληθινή κατεύθυνση, ή {dir, kn}, ή null (δεν κρίνεται)· kn 0 = η βάρκα στέκεται.
   wrongStablePct: ποσοστό του χρόνου με «stable» που είναι λάθος (κατεύθυνση > 30° ή ταχύτητα > 0,3 kn έξω, ή βάρκα που στέκεται). Γυρίζει ποσοστά, όχι κείμενο. */
export function evalOne(make, { runs = 40, truth = null, opt = null } = {}) {
  let any = 0, stab = 0, tot = 0, flick = 0, cov = 0, wrong = 0; const first = [], errs = [];
  for (let s = 1; s <= runs; s++) { const r = D.run(make(s), opt); let was = false, seen = false;
    for (const l of r.line) { tot++; const st = l.state === 'stable';
      if (st) { stab++; if (!seen) { seen = true; first.push(l.t / 1000); }
        let d = truth ? truth(l.t / 1000) : null; if (d != null) { if (typeof d === 'number') d = { dir: d };
          if (d.kn === 0) wrong++; else { const e = Math.abs(G.angDiff(d.dir, l.dir)); errs.push(e); if (e <= l.dirErr) cov++; if (e > 30 || (d.kn != null && Math.abs(l.kn - d.kn) > 0.3)) wrong++; } } }
      if (was && !st) flick++; was = st; }
    if (seen) any++; }
  const q = (a, p) => { if (!a.length) return null; const b = [...a].sort((x, y) => x - y); return Math.round(b[Math.min(b.length - 1, Math.floor(p * b.length))]); };
  return { runs, anyStablePct: +(100 * any / runs).toFixed(1), stableTimePct: +(100 * stab / Math.max(1, tot)).toFixed(1), firstP50: q(first, 0.5), firstP90: q(first, 0.9),
    dirErrP50: q(errs, 0.5), dirErrP90: q(errs, 0.9), coverPct: errs.length ? +(100 * cov / errs.length).toFixed(0) : null, flickPerRun: +(flick / runs).toFixed(2), wrongStablePct: +(100 * wrong / Math.max(1, tot)).toFixed(1) }; }
export function scenarios() { const one = (kn, noise = 5, tau = 60, sec = 600) => ({ make: (s) => synth({ legs: [{ sec, kn, dir: 135 }], noise, tau, seed: s }), truth: kn ? () => 135 : null });
  const L = { 'ακίνητη σ5 τ60': one(0), 'ακίνητη σ8 τ120': one(0, 8, 120), 'ακίνητη σ3 τ300': one(0, 3, 300) };
  for (const k of [0.2, 0.3, 0.5, 0.8, 1.0, 1.5]) L[k + ' kn'] = one(k);
  L['0.5 kn σ8 τ120'] = one(0.5, 8, 120);
  L['στροφή 0.8 kn 135→200'] = { make: (s) => synth({ legs: [{ sec: 300, kn: 0.8, dir: 135 }, { sec: 300, kn: 0.8, dir: 200 }], seed: s }), truth: (t) => t < 300 ? 135 : (t > 420 ? 200 : null) };
  L['0.8 kn, στίγματα ακανόνιστα, 20 % λείπουν'] = { make: (s) => synth({ legs: [{ sec: 600, kn: 0.8, dir: 135 }], seed: s, jitter: 0.4, drop: 0.2 }), truth: () => 135 };
  L['0.8 kn, στίγμα ανά 3 s'] = { make: (s) => synth({ legs: [{ sec: 600, kn: 0.8, dir: 135 }], seed: s, dt: 3 }), truth: () => 135 };
  const two = (legs, tr) => ({ make: (s) => synth({ legs, seed: s }), truth: tr });
  L['0.8 kn και μετά στέκεται (ψάρι, σκάλωμα)'] = two([{ sec: 300, kn: 0.8, dir: 135 }, { sec: 300, kn: 0, dir: 135 }], (t) => t < 300 ? { dir: 135, kn: 0.8 } : (t > 330 ? { kn: 0 } : null));
  L['0.9 → 0.4 kn (πλωτή άγκυρα, πέφτει ο αέρας)'] = two([{ sec: 300, kn: 0.9, dir: 135 }, { sec: 300, kn: 0.4, dir: 135 }], (t) => t < 300 ? { dir: 135, kn: 0.9 } : (t > 330 ? { dir: 135, kn: 0.4 } : null));
  L['επιστροφή με 1.5 kn για 100 s χωρίς σημάδι'] = two([{ sec: 250, kn: 0.8, dir: 135 }, { sec: 100, kn: 1.5, dir: 315 }, { sec: 250, kn: 0.8, dir: 135 }], (t) => (t < 250 || t > 380) ? { dir: 135, kn: 0.8 } : (t > 280 && t < 350 ? { kn: 0 } : null));
  return L; }

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const [cmd, ...rest] = process.argv.slice(2), opt = {}; let file = null;
  for (let i = 0; i < rest.length; i++) { if (rest[i].startsWith('--')) opt[rest[i].slice(2)] = +rest[++i]; else file = rest[i]; }
  if (cmd === 'make') process.stdout.write(JSON.stringify(synth({ legs: [{ sec: opt.sec || 300, kn: opt.kn ?? 0.8, dir: opt.dir ?? 135 }], noise: opt.noise ?? 5, tau: opt.tau ?? 60, seed: opt.seed ?? 1, dt: opt.dt ?? 1, jitter: opt.jitter ?? 0, drop: opt.drop ?? 0 })) + '\n');
  else if (cmd === 'info' && file) console.log(JSON.stringify(info(JSON.parse(fs.readFileSync(file, 'utf8'))), null, 1));
  else if (cmd === 'eval') { const L = scenarios(), out = {}; for (const k of Object.keys(L)) { out[k] = evalOne(L[k].make, { runs: opt.runs || 40, truth: L[k].truth }); console.error(k); } console.log(JSON.stringify({ cfgV: require('../v4/sectcfg.js').v, scenarios: out }, null, 1)); }
  else if (cmd === 'drift' && file) { let r; try { r = D.run(JSON.parse(fs.readFileSync(file, 'utf8'))); } catch (e) { console.error('drift: ' + e.message); process.exit(2); } const seg = []; for (const l of r.line) { const p = seg[seg.length - 1]; if (!p || p.state !== l.state) seg.push({ fromSec: Math.round(l.t / 1000), state: l.state, why: l.why }); } console.log(JSON.stringify({ segments: seg, last: r.last, stats: r.stats }, null, 1)); }
  else { console.error('χρήση: make [--kn --dir --sec --noise --tau --seed --dt --jitter --drop] | info <αρχείο> | eval [--runs] | drift <αρχείο>'); process.exit(2); }
}
