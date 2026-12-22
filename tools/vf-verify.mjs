#!/usr/bin/env node
// Alkyon · Κύμα · Βήμα 3α: πίνακες σύγκρισης πρόγνωσης ανέμου με μετρήσεις (πρωτόκολλο «verification-v1»).
//   node tools/vf-verify.mjs <φάκελος εξαγωγής> [--mean] [--json αρχείο] [--boot 2000] [--seed 1]
// ΜΟΝΟ ΑΝΑΓΝΩΣΗ ΑΡΧΕΙΩΝ: δεν συνδέεται στη βάση, δεν θέλει κλειδί, δεν γράφει πουθενά εκτός από το --json που του δίνεις.
// Ο φάκελος (ΕΚΤΟΣ repo) έχει έξι αρχεία JSON, ένα ανά πίνακα, όπως τα δίνει ένα απλό SELECT (πίνακας από γραμμές):
//   points.json    select id, code, kind, station from vf_points where id < 1000
//   models.json    select id, code, kind, mode from vf_models
//   stations.json  select code, src, loc, colocated_with from vf_stations
//   runs.json      select id, model_id, run_utc, available_utc, ident, status from vf_runs where model_id < 100
//   fc.json        select run_id, point_id, var, ver, t0, step_min, vals, retrieved_utc from vf_fc where point_id < 1000 and var in (1, 2, 3)
//   obs.json       select station, t, src, sensor, ws, wd, wd_vrb, wg, loc, hist, retrieved_utc, updated_utc from vf_obs
//                  (χωρίς retrieved_utc το script δουλεύει, αλλά δεν βγάζει επιχειρησιακό persistence: δεν ξέρει πότε είχαμε τη μέτρηση)
// --mean = ανάλυση ευαισθησίας (ωριαίος μέσος αντί για πλησιέστερη μέτρηση). Τυπώνει μόνο συγκεντρωτικά· όλα τα νούμερα είναι στο --json.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
import { report, MIN_DAYS, STRONG_EVENTS, THR, PRACTICAL_KN } from './vf-verify-lib.mjs';

/* δέχεται καθαρό πίνακα JSON, ή κείμενο που περιέχει έναν πίνακα γραμμών (π.χ. αποθηκευμένη απάντηση εργαλείου), ή μία γραμμή με ένα πεδίο-πίνακα */
export function loadRows(txt) {
  let j; try { j = JSON.parse(txt); } catch (e) { const b = txt.lastIndexOf(']'); let a = txt.indexOf('[{'); if (a < 0) a = txt.indexOf('[]'); if (a < 0 || b <= a) throw new Error('δεν βρέθηκε πίνακας JSON'); try { j = JSON.parse(txt.slice(a, b + 1)); } catch (e2) { throw new Error('δεν βρέθηκε πίνακας JSON'); } }
  if (j && !Array.isArray(j) && typeof j.result === 'string') return loadRows(j.result);
  if (!Array.isArray(j)) throw new Error('δεν είναι πίνακας γραμμών');
  if (j.length === 1 && j[0] && typeof j[0] === 'object' && Object.keys(j[0]).length === 1) { const v = Object.values(j[0])[0]; if (v === null) return []; if (Array.isArray(v)) return v; }
  return j;
}
const pad = (s, n) => String(s ?? '–').padStart(n);
export function toText(r) {
  const L = [], m = r.meta, used = Object.keys(m.points).filter(k => !m.skipped[k]).length, pn = i => r.points[i];
  L.push(`Alkyon · σύγκριση πρόγνωσης–μέτρησης ανέμου · ${r.protocol} · μετρήσεις: ${m.obsMode === 'mean' ? 'ωριαίος μέσος (ευαισθησία)' : 'πλησιέστερη στην ώρα'}`);
  L.push(`Περίοδος μετρήσεων: ${m.from || '–'} → ${m.to || '–'} (${(m.days || 0).toFixed(1)} μέρες)`);
  if ((m.days || 0) < MIN_DAYS) L.push(`⚠ Λιγότερες από ${MIN_DAYS} μέρες: ΜΟΝΟ περιγραφικά. Κανένα νούμερο εδώ δεν λέει ποιο μοντέλο είναι καλύτερο.`);
  L.push(`Σταθμοί: ${used} σε χρήση` + (Object.keys(m.skipped).length ? ` · εκτός: ${Object.entries(m.skipped).map(([k, v]) => k + ' (' + v + ')').join(', ')}` : ''));
  L.push('', 'ΠΩΣ ΔΙΑΒΑΖΕΤΑΙ (όλα σε κόμβους):', '  σφάλμα = πρόγνωση − μέτρηση. ΑΡΝΗΤΙΚΟ = η πρόγνωση έδειχνε ΛΙΓΟΤΕΡΟ αέρα από όσο φύσηξε.',
    '  ⚠ Μέσο σφάλμα κοντά στο 0 ΔΕΝ σημαίνει ασφαλές: προφυλαγμένοι σταθμοί (πρόγνωση πάνω) σβήνουν τους εκτεθειμένους (πρόγνωση κάτω). Δες «≥3», «≥5» και τον πίνακα ανά σταθμό.',
    '  n = ζεύγη · MAE = μέσο απόλυτο σφάλμα · P90 = το 90% των σφαλμάτων είναι ως εκεί · P95↓ = στο 95% των ωρών ο αέρας ΔΕΝ ξεπέρασε την πρόγνωση πάνω από τόσο (εκατοστημόριο, όχι μέσος των χειρότερων)',
    '  ≥3 / ≥5 = % των ωρών που ο αέρας βγήκε πάνω από την πρόγνωση κατά τουλάχιστον 3 / 5 κόμβους · MAEστ = MAE με κάθε σταθμό ίσο βάρος',
    '  ×persist = MAE μοντέλου ÷ MAE του «θα μείνει όπως η τελευταία μέτρηση που είχαμε τότε», στις ίδιες ώρες (κάτω από 1 = το μοντέλο βοηθά) · διαθ = % των ωρών με μέτρηση που είχαν και πρόγνωση',
    '  ηλικία = πόσων ωρών ήταν το run πίσω από την πρόγνωση τη στιγμή της απόφασης (διάμεσος) · παλ. = % των ωρών που το νεότερο run δεν έφτανε ως εκεί και μετρά παλαιότερο');
  const head = 'μοντέλο'.padEnd(22) + 'ζώνη'.padEnd(11);
  L.push('', 'Α · ΑΚΡΙΒΕΙΑ ΜΟΝΤΕΛΟΥ (ώρες από την ώρα του run· η ίδια ώρα μετρά μία φορά για κάθε run που την προβλέπει)', head + pad('n', 6) + pad('σφάλμα', 8) + pad('MAE', 6) + pad('RMSE', 6) + pad('P90', 6) + pad('P95↓', 6) + pad('MAEστ', 7));
  for (const c in r.A) for (const x of r.A[c]) if (x.n) L.push(c.padEnd(22) + x.bin.padEnd(11) + pad(x.n, 6) + pad(x.bias, 8) + pad(x.mae, 6) + pad(x.rmse, 6) + pad(x.p90abs, 6) + pad(x.p95under, 6) + pad(x.by_station.mae, 7));
  L.push('', 'Β · ΤΙ ΜΠΟΡΟΥΣΕ ΝΑ ΔΕΙΞΕΙ ΤΟ ALKYON (η πιο πρόσφατη πρόγνωση που υπήρχε Χ ώρες ΠΡΙΝ· το run πίσω της μπορεί να είναι αρκετές ώρες παλαιότερο)', 'μοντέλο'.padEnd(22) + 'πριν'.padEnd(8) + pad('n', 6) + pad('σφάλμα', 8) + pad('MAE', 6) + pad('P95↓', 6) + pad('≥3', 7) + pad('≥5', 7) + pad('MAEστ', 7) + pad('×persist', 9) + pad('διαθ', 7) + pad('ηλικία', 8) + pad('παλ.', 7));
  for (const c in r.B) for (const x of r.B[c]) if (x.n) L.push(c.padEnd(22) + (x.lead_h + ' h').padEnd(8) + pad(x.n, 6) + pad(x.bias, 8) + pad(x.mae, 6) + pad(x.p95under, 6) + pad(x.under.by3_pct + '%', 7) + pad(x.under.by5_pct + '%', 7) + pad(x.by_station.mae, 7) + pad(x.vs_persistence.ratio, 9) + pad(x.availability_pct + '%', 7) + pad(x.provenance.run_age_h_median + ' h', 8) + pad(x.provenance.fallback_pct + '%', 7));
  const idn = {}; for (const c in r.B) for (const x of r.B[c]) for (const k in (x.provenance.ident_pct || {})) if (k !== 'exact' && k !== 'product') idn[c] = Math.max(idn[c] || 0, x.provenance.ident_pct[k]);
  L.push(Object.keys(idn).length ? 'Runs με εκτιμώμενη ή μικτή ταυτότητα μέσα στον Β (μέγιστο % ανά μοντέλο): ' + Object.entries(idn).map(([k, v]) => k + ' ' + v + '%').join(' · ') : 'Όλα τα runs του Β έχουν ακριβή ταυτότητα (ή είναι προϊόν).');
  if (r.persistence.every(x => !x.n)) L.push('Persistence: η εξαγωγή δεν έχει ώρα παραλαβής των μετρήσεων → δεν υπολογίστηκε.');
  const gp = Object.values(r.B).reduce((s, t) => s + t.reduce((a, x) => a + (x.gust ? x.gust.n : 0), 0), 0);
  L.push('', gp ? `Ριπές: ${gp} ζεύγη, μόνο διερευνητικά (στο --json), χωρίς κατάταξη.` : 'Ριπές: καμία μέτρηση ριπής στα δεδομένα → δεν συγκρίθηκαν.');
  const prod = Object.keys(r.stations_B).filter(c => (m.runs[c] || {}).product);
  L.push('', 'ΑΝΑ ΣΤΑΘΜΟ (πίνακας Β, χωριστά για απόφαση 2 και 18 ώρες πριν· εδώ μόνο τα «προϊόντα», όλα τα μοντέλα και οι 4 ορίζοντες στο --json)', '  ώρες≥11 = ώρες που μετρήθηκαν ≥ 11 κόμβοι και είχαν πρόγνωση · το σφάλμα δίπλα είναι ΜΟΝΟ σε αυτές τις ώρες',
    'μοντέλο'.padEnd(18) + 'πριν'.padEnd(6) + 'σταθμός'.padEnd(13) + pad('n', 5) + pad('σφάλμα', 8) + pad('MAE', 6) + pad('≥3', 7) + pad('≥5', 7) + pad('χειρότ.', 8) + pad('ώρες≥11', 8) + pad('σφάλμα', 8));
  for (const c of prod) for (const g of r.stations_B[c]) if (g.lead_h === 2 || g.lead_h === 18) for (const x of g.rows) L.push(c.padEnd(18) + (g.lead_h + ' h').padEnd(6) + x.p.padEnd(13) + pad(x.n, 5) + pad(x.bias, 8) + pad(x.mae, 6) + pad(x.under.by3_pct + '%', 7) + pad(x.under.by5_pct + '%', 7) + pad(x.under.worst, 8) + pad(x.strong_wind.hours, 8) + pad(x.strong_wind.err_when_obs, 8));
  L.push('', `ΔΥΝΑΤΟΣ ΑΕΡΑΣ (πίνακας Β) · «γεγονός» = επεισόδια σταθμών που απέχουν ως 3 ώρες μετρούν ένα, ίδιο για όλα τα μοντέλα · ισχυρό συμπέρασμα μόνο με ≥ ${STRONG_EVENTS} γεγονότα`,
    '  «δεν το έδειχνε» = % των ωρών με μετρημένο αέρα ≥ όριο όπου η πρόγνωση ήταν κάτω από το όριο · «άδικα» = % των προειδοποιήσεων της πρόγνωσης που δεν βγήκαν');
  for (const t of THR) { const tr = r.truth_exceed.find(q => q.thr === t);
    if (!tr.hours) { L.push(`≥${t} κόμβοι: καμία ώρα με ΜΕΤΡΗΣΗ πάνω από το όριο σε όλη την περίοδο.`);
      for (const c in r.exceed_B) r.exceed_B[c].forEach(b => { const e = b.thr.find(q => q.thr === t); if (e.fa) L.push(c.padEnd(22) + (b.lead_h + ' h πριν').padEnd(12) + `${e.fa} ώρες με πρόγνωση ≥${t} που δεν βγήκαν (άδικες προειδοποιήσεις)`); }); continue; }
    L.push(`≥${t} κόμβοι · μετρήθηκαν ${tr.hours} ώρες σε ${tr.events} γεγονότα:`);
    for (const c in r.exceed_B) r.exceed_B[c].forEach(b => { const e = b.thr.find(q => q.thr === t), who = c.padEnd(22) + (b.lead_h + ' h πριν').padEnd(12); if (!e.n) return;
      if (!e.hours) { L.push(who + `ΧΩΡΙΣ ΚΑΛΥΨΗ: καμία από τις ώρες υπέρβασης δεν είχε πρόγνωση` + (e.fa ? ` · ${e.fa} προειδοποιήσεις, όλες άδικα` : '')); return; }
      L.push(who + `${e.hours} ώρες, ${e.events} από ${e.truth_events} γεγονότα, ${e.days} μέρες, ${e.stations} σταθμοί (${pn(e.top.p)} ${e.top.pct}%) · δεν το έδειχνε ${e.missed_pct}% · σφάλμα ${e.err_when_obs} · άδικα ${e.false_alarm_pct == null ? 'καμία προειδοποίηση' : e.false_alarm_pct + '%'}` + (e.strong ? '' : ' · περιγραφικά')); }); }
  const cnt = {}; for (const x of r.compare_B) cnt[x.verdict] = (cnt[x.verdict] || 0) + 1;
  L.push('', `ΣΥΓΚΡΙΣΕΙΣ ΜΟΝΤΕΛΩΝ στο ίδιο δείγμα (${r.compare_B.length}): ` + (Object.entries(cnt).map(([k, v]) => v + ' ' + k).join(' · ') || 'καμία') + ` · «καλύτερο» μόνο με ≥ ${MIN_DAYS} μέρες, αξιόπιστη διαφορά και ≥ ${PRACTICAL_KN} κόμβο`);
  for (const x of r.compare_B) if (x.verdict !== 'too-early') L.push(`${x.a} / ${x.b}`.padEnd(46) + x.bin.padEnd(11) + pad(x.n, 7) + pad(x.mae_a, 7) + pad(x.mae_b, 7) + '  ' + (x.verdict === 'a' ? 'καλύτερο: ' + x.a : x.verdict === 'b' ? 'καλύτερο: ' + x.b : x.verdict));
  return L.join('\n');
}
export function parseArgs(a) {
  const o = { dir: null, mean: false, json: null, boot: 2000, seed: 1 }, num = (v, d) => (v != null && v !== '' && Number.isFinite(+v) ? +v : d);
  for (let i = 0; i < a.length; i++) { const x = a[i];
    if (x === '--mean') o.mean = true; else if (x === '--json') o.json = a[++i] ?? null; else if (x === '--boot') o.boot = num(a[++i], 2000); else if (x === '--seed') o.seed = num(a[++i], 1);
    else if (x.startsWith('--')) throw new Error('άγνωστη επιλογή ' + x); else if (o.dir == null) o.dir = x; else throw new Error('δεύτερος φάκελος: ' + x); }
  return o;
}
export function run(argv) {
  const o = parseArgs(argv); if (!o.dir) throw new Error('node tools/vf-verify.mjs <φάκελος εξαγωγής> [--mean] [--json αρχείο] [--boot 2000] [--seed 1]');
  const db = {}; for (const t of ['points', 'models', 'stations', 'runs', 'fc', 'obs']) db[t] = loadRows(fs.readFileSync(path.join(o.dir, t + '.json'), 'utf8'));
  const r = report(db, { obsMode: o.mean ? 'mean' : 'nearest', boot: o.boot, seed: o.seed });
  if (o.json) fs.writeFileSync(o.json, JSON.stringify(r));
  return toText(r);
}
const self = () => { try { return import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href; } catch (e) { return false; } };
if (process.argv[1] && self()) { try { console.log(run(process.argv.slice(2))); } catch (e) { console.error(String(e.message || e)); process.exit(2); } }
