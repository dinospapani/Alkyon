// Alkyon · m-sect-rec: συνθετικές διαδρομές ντριφτ για δοκιμή στο γραφείο και σύνοψη ενός αρχείου καταγραφής.
//   node tools/sect-replay.mjs make --kn 0.8 --dir 135 --sec 300 --noise 5 --tau 60 --seed 7 > drift.json
//   node tools/sect-replay.mjs info drift.json
// Ο θόρυβος GPS είναι ΣΥΣΧΕΤΙΣΜΕΝΟΣ στον χρόνο (Gauss–Markov, σ = noise m, τ = tau s): με λευκό θόρυβο τα tests βγαίνουν ψεύτικα αισιόδοξα
// (έλεγχος κανόνα 18, 23/12). Οι τιμές σ και τ είναι υπόθεση ώσπου να υπάρξει πραγματική καταγραφή.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url);
const G = require('../v4/sectgeo.js'), T = require('../v4/sectrack.js');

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

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const [cmd, ...rest] = process.argv.slice(2), opt = {}; let file = null;
  for (let i = 0; i < rest.length; i++) { if (rest[i].startsWith('--')) opt[rest[i].slice(2)] = +rest[++i]; else file = rest[i]; }
  if (cmd === 'make') process.stdout.write(JSON.stringify(synth({ legs: [{ sec: opt.sec || 300, kn: opt.kn ?? 0.8, dir: opt.dir ?? 135 }], noise: opt.noise ?? 5, tau: opt.tau ?? 60, seed: opt.seed ?? 1, dt: opt.dt ?? 1, jitter: opt.jitter ?? 0, drop: opt.drop ?? 0 })) + '\n');
  else if (cmd === 'info' && file) console.log(JSON.stringify(info(JSON.parse(fs.readFileSync(file, 'utf8'))), null, 1));
  else { console.error('χρήση: make [--kn --dir --sec --noise --tau --seed --dt --jitter --drop] | info <αρχείο>'); process.exit(2); }
}
