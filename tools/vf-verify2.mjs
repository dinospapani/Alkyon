#!/usr/bin/env node
// Alkyon · Κύμα · «verification-v2» (με την προσθήκη v2.1): «αν εμπιστευόσουν την πρόγνωση το προηγούμενο βράδυ ή το πρωί,
// πόσο συχνά θα έβγαινες με αέρα πάνω από το όριό σου;». Δίπλα στο tools/vf-verify.mjs (v1), που δεν αλλάζει.
//   node tools/vf-verify2.mjs <φάκελος εξαγωγής> [--json αρχείο]
// ΜΟΝΟ ΑΝΑΓΝΩΣΗ ΑΡΧΕΙΩΝ: ο ίδιος φάκελος με το v1 (points, models, stations, runs, fc, obs .json). Δεν συνδέεται σε βάση, δεν θέλει κλειδί.
// ΔΕΝ υπάρχει επιλογή που να παρακάμπτει την κλειδαριά των ημερών, να αλλάζει επαναλήψεις, σπόρο, όρια ή σταθμούς: είναι κλειδωμένα στο πρωτόκολλο.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
import { loadRows } from './vf-verify.mjs';
import { report, CHECKPOINTS, MIN_EPISODES, MIN_BELOW_DAYS, PRACTICAL_PTS, WIN } from './vf-verify2-lib.mjs';

const pad = (s, n) => String(s ?? '–').padStart(n), CLS = { coast: 'ακτή', land: 'ξηρά' }, DK = { D1: '20:00 χθες', D2: '05:00 σήμερα' }, pc = v => (v == null ? '–' : v + '%');
const GROUP = { hourly: 'μεμονωμένο, ανά ώρα', coarse: 'ανά 3 ή 6 ώρες: συγκρίνεται μόνο στις ώρες που δίνει, δικός του πίνακας', product: 'μείγμα μοντέλων' };
export function toText(r) {
  const L = [], g = r.gate;
  L.push(`Alkyon · πόσο συχνά η πρόγνωση «είπε ήρεμα και βγήκε αέρας» · ${r.protocol}`);
  L.push(`Μέρες από ${r.meta.start} ως ${r.meta.last_day || '–'}: ${g.days}` + (g.checkpoint ? ` · χρησιμοποιούνται οι πρώτες ${g.checkpoint} (σημείο ελέγχου· οι επόμενες περιμένουν το επόμενο)` : ''));
  L.push(`Σταθμοί σε χρήση: ${Object.keys(r.meta.stations).length} (πίνακας κλειδωμένος ${r.meta.stations_locked})` + (Object.keys(r.meta.skipped).length ? ` · εκτός: ${Object.entries(r.meta.skipped).map(([k, v]) => k + ' (' + v + ')').join(', ')}` : ''));
  if (r.meta.overrides && r.meta.overrides.length) L.push('⚠ ΟΧΙ ΜΕ ΤΑ ΚΛΕΙΔΩΜΕΝΑ: αλλαγμένα ' + r.meta.overrides.join(', ') + ' (μόνο για δοκιμές).');
  L.push('', 'ΠΩΣ ΔΙΑΒΑΖΕΤΑΙ', `  Μέρα εξόδου = ${WIN[0]}:00–${WIN[1]}:00 ώρα Κύπρου. Μετρά ο πιο δυνατός αέρας της μέρας (μέση ταχύτητα, κόμβοι), όχι κάθε ώρα χωριστά.`,
    '  Απόφαση «20:00 χθες» / «05:00 σήμερα» = η πρόγνωση που υπήρχε εκείνη τη στιγμή, ποτέ κάτι που ήρθε αργότερα.',
    '  «είπε ήρεμα, βγήκε αέρας» = από τις μέρες που η πρόγνωση έμενε ΚΑΤΩ από το όριο, σε πόσες μετρήθηκε αέρας ΠΑΝΩ από το όριο. Αυτό μετρά για την ασφάλεια.',
    '  «είπε αέρα, βγήκε ήρεμα» = από τις μέρες που η πρόγνωση έδειχνε πάνω από το όριο, σε πόσες δεν βγήκε. Χαμένη έξοδος, όχι κίνδυνος.',
    '  «κάτω» = σε πόσες μέρες (%) το μοντέλο έλεγε «κάτω από το όριο». Μοντέλο που δεν λέει σχεδόν ποτέ «ήρεμα» δεν κάνει λάθος, αλλά δεν βοηθά.',
    '  «μέρα με κενά» = έλειπε μέτρηση ή πρόγνωση σε κάποια ώρα· δεν μετρά ούτε ως ήρεμη ούτε ως μέρα με αέρα.',
    '  CSI = πόσο καλά πετυχαίνει συνολικά τις μέρες με αέρα (1 = τέλεια).');
  L.push('', 'ΤΙ ΔΕΝ ΚΑΛΥΠΤΕΙ: ' + r.not_covered);
  L.push('', 'ΜΕΤΡΗΣΕΙΣ (πριν από οποιοδήποτε μοντέλο)', 'κατηγορία  όριο  φουρτούνες  μέρες με αέρα  μέρες με κενά   (φουρτούνα = συνεχόμενες μέρες με αέρα πάνω από το όριο μετρούν μία)');
  for (const x of r.registry) L.push(CLS[x.cls].padEnd(10) + pad('≥' + x.thr, 5) + pad(x.episodes, 12) + pad(x.exceed_days, 15) + pad(x.unknown_days, 15));
  L.push('', 'ΚΑΛΥΨΗ: πλήρεις μέρες ανά σταθμό: ' + Object.entries(r.coverage.obs_full).map(([k, v]) => k + ' ' + v).join(' · '));
  L.push('Πλήρεις μέρες-σταθμοί με πρόγνωση (20:00 χθες / 05:00 σήμερα): ' + Object.entries(r.coverage.models).map(([k, v]) => `${k} ${v.D1} / ${v.D2}`).join(' · '));
  if (g.stage === 'counts') { L.push('', `⚠ ${g.days} μέρες: κάτω από ${CHECKPOINTS[0]}. ΜΟΝΟ ΠΛΗΘΗ. Κανένα ποσοστό και κανένα σφάλμα ανά μοντέλο δεν υπολογίζεται πριν από τη μέρα ${CHECKPOINTS[0]}.`); return L.join('\n'); }
  const head = 'απόφαση'.padEnd(15) + 'κατηγ.'.padEnd(7) + pad('όριο', 5) + pad('μέρες', 7) + pad('κάτω', 7) + pad('ήρεμα→αέρας (95 %)', 22) + pad('(+3 kn)', 9) + pad('αέρα→ήρεμα', 12) + pad('CSI', 6) + pad('σφάλμα', 8) + pad('MAE', 6);
  for (const code in r.tables) { const t = r.tables[code]; L.push('', `${code}${code === r.ref ? '  ← ΑΥΤΟ ΔΕΙΧΝΕΙ Η ΕΦΑΡΜΟΓΗ' : ''}  (${GROUP[t.group]})`, head);
    for (const c of t.cells) L.push(DK[c.dk].padEnd(15) + CLS[c.cls].padEnd(7) + pad('≥' + c.thr, 5) + pad(c.n, 7) + pad(pc(c.below_pct), 7) + pad(c.below ? pc(c.false_safe_pct) + (c.false_safe_ci ? ' (' + c.false_safe_ci[0] + '–' + c.false_safe_ci[1] + ')' : '') : 'χωρίς «ήρεμα»', 22) + pad(pc(c.false_safe_strict_pct), 9) + pad(pc(c.false_alarm_pct), 12) + pad(c.csi, 6) + pad(c.errors.all.bias, 8) + pad(c.errors.all.mae, 6)); }
  L.push('', '«Θα μείνει όπως είναι τώρα» (η τελευταία μέτρηση που είχαμε τη στιγμή της απόφασης), για σύγκριση:');
  for (const c of r.persistence.cells) L.push(DK[c.dk].padEnd(15) + CLS[c.cls].padEnd(7) + pad('≥' + c.thr, 5) + pad(c.n, 7) + pad(pc(c.below_pct), 7) + pad(c.below ? pc(c.false_safe_pct) : 'χωρίς «ήρεμα»', 13));
  L.push('', 'Τα σφάλματα «όταν η πρόγνωση έλεγε αέρα» και «όταν μετρήθηκε αέρας», και οι πίνακες «αέρας πάνω από νερό / αβέβαιο / πάνω από στεριά», είναι στο --json. Το δεύτερο σφάλμα είναι εν μέρει τεχνητό και δεν χρησιμοποιείται ποτέ για διόρθωση.');
  if (g.stage !== 'formal') { L.push('', `⚠ Μέρα ${g.checkpoint}: ΠΕΡΙΓΡΑΦΙΚΑ. Καμία σύγκριση μοντέλων πριν από τη μέρα 90.`); return L.join('\n'); }
  const cmp = r.compare, cnt = {}; for (const c of cmp.cells) cnt[c.verdict] = (cnt[c.verdict] || 0) + 1;
  L.push('', `ΕΠΙΣΗΜΗ ΣΥΓΚΡΙΣΗ (μέρα ${g.checkpoint}) · κάθε μοντέλο απέναντι σε αυτό που δείχνει η εφαρμογή (${r.ref}), στις ίδιες μέρες και σταθμούς`,
    `  ${cmp.cells.length} συγκρίσεις · ` + Object.entries(cnt).map(([k, v]) => v + ' «' + k + '»').join(' · '),
    `  «χαμηλότερο ποσοστό» γράφεται μόνο με: ≥ ${MIN_EPISODES} φουρτούνες, ≥ ${MIN_BELOW_DAYS} μέρες «ήρεμα» για κάθε μοντέλο, διαφορά ≥ ${PRACTICAL_PTS} μονάδες, και διαφορά που αντέχει τον έλεγχο τύχης (α = ${cmp.alpha}, διορθωμένο για ${cmp.family_size} συγκρίσεις).`,
    '  Δεν σημαίνει «συνολικά καλύτερο μοντέλο»: διάβασέ το μαζί με το «κάτω», το «αέρα→ήρεμα» και το CSI του πίνακά του.');
  for (const c of cmp.cells) if (!c.why) L.push(c.model.padEnd(14) + DK[c.dk].padEnd(15) + CLS[c.cls].padEnd(7) + pad('≥' + c.thr, 5) + pad(pc(c.model_pct), 8) + ' έναντι' + pad(pc(c.ref_pct), 8) + pad((c.diff_pts > 0 ? '+' : '') + c.diff_pts, 8) + '  ' + c.verdict + ` · κάτω ${pc(c.model_common.below_pct)} / ${pc(c.ref_common.below_pct)} · αέρα→ήρεμα ${pc(c.model_common.false_alarm_pct)} / ${pc(c.ref_common.false_alarm_pct)} · CSI ${c.model_common.csi ?? '–'} / ${c.ref_common.csi ?? '–'}`);
  L.push('', r.not_computed);
  return L.join('\n');
}
export function parseArgs(a) {
  const o = { dir: null, json: null };
  for (let i = 0; i < a.length; i++) { const x = a[i]; if (x === '--json') { o.json = a[++i] ?? null; if (!o.json || o.json.startsWith('--')) throw new Error('το --json θέλει όνομα αρχείου'); } else if (x.startsWith('--')) throw new Error('άγνωστη επιλογή ' + x); else if (o.dir == null) o.dir = x; else throw new Error('δεύτερος φάκελος: ' + x); }
  return o;
}
export function run(argv) {
  const o = parseArgs(argv); if (!o.dir) throw new Error('node tools/vf-verify2.mjs <φάκελος εξαγωγής> [--json αρχείο]');
  const db = {}; for (const t of ['points', 'models', 'stations', 'runs', 'fc', 'obs']) db[t] = loadRows(fs.readFileSync(path.join(o.dir, t + '.json'), 'utf8'));
  const r = report(db);
  if (o.json) fs.writeFileSync(o.json, JSON.stringify(r));
  return toText(r);
}
const self = () => { try { return import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href; } catch (e) { return false; } };
if (process.argv[1] && self()) { try { console.log(run(process.argv.slice(2))); } catch (e) { console.error(String(e.message || e)); process.exit(2); } }
