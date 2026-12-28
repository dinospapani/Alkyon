/* m-wave-ux (Dinos 20/12 05:00 «οκ»): κουτί «⚠ Μόνο σε προφυλαγμένα» στην κύρια κάρτα και σύντομα pills ώρας.
   Ελέγχει τη δομή του κώδικα· η εμφάνιση ελέγχεται με screenshots (360/390, σκούρο/φωτεινό). */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const FV = fs.readFileSync(path.join(ROOT, 'v4/forecast-view.js'), 'utf8');
test('κάρτα: όλη η μέρα «⚠ προφυλαγμένα» → πορτοκαλί κουτί και τίτλος, όχι κόκκινο «Μείνε μέσα»· καταιγίδα/απαγόρευση πρώτα', () => {
  assert.match(FV, /if\(shelOnly&&stay&&!CL\)\{[^\n]*Μόνο προφυλαγμένα νερά/);
  assert.match(FV, /else if\(shelOnly\)\{/);
  assert.doesNotMatch(FV, /shelOnly&&!stay\) card\.append/);
  assert.match(FV, /\n  if\(stRed&&!CL\) card\.insertBefore\(/); assert.match(FV, /else if\(!\(stRed&&!\(bad\|\|stay\)\)\) card\.append\(h\('div',\{class:'fcasea '\+\(bad/);
  const i = FV.indexOf("if(CL) card.append(h('div',{class:'fcasea bad'"), j = FV.indexOf("else if(shelOnly){"); assert.ok(i > 0 && j > i, 'η απαγόρευση πρώτη');
});
test('pills ώρας: σύντομο ορατό κείμενο (⚠ Προφυλαγμένα / ⛔ Εκτός), πλήρες στο aria-label', () => {
  assert.match(FV, /class:'fcapill shel',title:shelTxt\(q,fc\)\.slice\(2\),'aria-label':shelTxt\(q,fc\)\.slice\(2\)\},h\('span',\{'aria-hidden':'true',text:'⚠ '\+T\('Προφυλαγμένα'/);
  assert.match(FV, /class:'fcapill ov',title:T\('Εκτός των ορίων σου'[^\n]*text:'⛔ '\+T\('Εκτός','Over'\)/);
});
test('στενή οθόνη (≤ 370 px): το «· τώρα» κρύβεται μόνο δίπλα σε pill «⚠ Προφυλαγμένα», ώστε να χωρά', () => {
  const css = fs.readFileSync(path.join(ROOT, 'v4/refine.css'), 'utf8');
  assert.match(FV, /h\('span',\{class:'fcah1t'\+\(psd\?' fcapst':''\),text:tag\}\)/); // ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ m-fc-hours: η λέξη («τώρα», «πέρασε») στη 2η γραμμή, δίπλα στον Δείκτη
  assert.match(css, /@media \(max-width:370px\)\{[^\n]*\.fca \.fcah1:has\(\.fcapill:is\(\.shel,\.ov,\.unk\)\) \.fcah1t\{display:none\}/);
  assert.doesNotMatch(css.slice(css.indexOf('m-wave-ux: στα στενά')), /font-size:12px/, 'κρατά τα 13 px');
});

/* ---- review ChatGPT abf0420: συμπεριφορά με τις πραγματικές συναρτήσεις ---- */
function fnSrc(src, name) {
  const m = new RegExp('(^|[\\s;}])function ' + name + '\\(').exec(src); if (!m) throw new Error(name);
  let i = src.indexOf('{', m.index + m[0].length), d = 0, j = i;
  for (; j < src.length; j++) { const c = src[j]; if (c === '{') d++; else if (c === '}') { d--; if (d === 0) break; } }
  return src.slice(m.index + m[1].length, j + 1);
}
const HOUR = 3600000, NOW = Date.now();
const tOf = k => new Date(NOW + k * HOUR).toISOString().slice(0, 13) + ':00';
const SHEL = { src: 'coast', open: 1.6, spot: 0.5, lo: 0.4, hi: 0.6, cons: 0.7, breaking: false, depthQ: 'emodnet', durQ: 'complete', fetchKm: 6, distKm: 1 };
function box(ws) {
  const B = { prof: () => 'boat', nightStrict: () => false, waveNow: (la, lo, ms) => { const k = Math.round((ms - Math.floor(NOW / HOUR) * HOUR) / HOUR); return ws[k] || null; },
    waveCov: () => ({ st: 'ok', need: false }), fcpIs: p => !!(p && p.kind === 'fcpoint') };
  const b = { wvLoad: () => {}, FP: () => 'boat', /* δηλωμένη αλλαγή m-dam-fc */ B, PF: { lims: () => ({ wind: 20, gust: 30, wave: 1.0 }) }, st: { place: { id: 'p', kind: 'fcpoint', lat: 34.735, lon: 32.44 }, fc: null }, waveFactor: () => 1,
    today: () => 'x', nowHr: () => 0, bestRun: () => null, window: {}, Math, Date, JSON, isFinite, String };
  vm.createContext(b);
  vm.runInContext(['LIM', 'wvQ', 'wvF', 'waveOf', 'wvV', 'wvGate', 'gateOf', 'gateWhy', 'shelOk', 'seaPlace', 'safeV', 'vv', 'locPend', 'aggGate', 'dayGateK'].map(n => fnSrc(FV, n)).join('\n'), b);
  return b;
}
function dayOf(hrs) { return { date: 'd', rise: 0, set: 24 * 60, safe: false, why: null, win: null, best: null, hours: hrs }; }
test('πλακίδιο ημέρας = κάρτα (πραγματικά gateOf/aggGate/dayGateK): ⚠+⚠ → ⚠· ⚠+⛔, ⚠+?, ⚠+καταιγίδα → ⛔', () => {
  const q = (k, o) => Object.assign({ hr: k, t: tOf(k), wind: 8, gust: 10, wave: 1.2, safe: false, code: 1 }, o || {});
  const run = (ws, hrs) => { const b = box(ws), d = dayOf(hrs), fc = { tz: 0, days: [d] }; b.wvGate(fc); return [b.dayGateK(fc, d), b.aggGate(hrs, fc), hrs.map(x => b.gateOf(x, fc)).join('+')]; };
  assert.deepEqual(run({ 1: SHEL, 2: SHEL }, [q(1), q(2)]).slice(0, 2), ['shel', 'shel']);
  assert.deepEqual(run({ 1: SHEL, 2: SHEL }, [q(1), q(2, { wind: 25 })]).slice(0, 2), ['no', 'no']);
  assert.deepEqual(run({ 1: SHEL, 2: { src: 'model', open: 0.8, spot: 0.8, cons: 0.8, hi: 0.8, nolocal: true } }, [q(1), q(2, { wave: 0.8 })]), ['no', 'no', 'shel+unk']); /* review 0c3db30: πραγματικά ⚠+? */
  assert.deepEqual(run({ 1: SHEL, 2: SHEL }, [q(1), q(2, { code: 95 })]).slice(0, 2), ['no', 'no']);
});
test('κάρτα: μία ημερήσια τιμή ανοιχτά (μέγιστο, «έως»)· διαδρομή μη αξιολογημένη για σκάφος· καταιγίδα κρίνεται και χωρίς παράθυρο', () => {
  assert.match(FV, /opM=mxOf\(function\(w\)\{ return w\.open; \}\)/);
  assert.match(FV, /T\('ανοιχτά έως ','offshore up to '\)\+U\.wave\(opM\)/);
  assert.doesNotMatch(FV, /shelTxt\(shQ,fc\)/, 'το κείμενο της μίας ώρας δεν μπαίνει πια στην ημερήσια κάρτα');
  assert.match(FV, /Η διαδρομή μέχρι το σημείο δεν έχει αξιολογηθεί\./);
  assert.match(FV, /if\(!W\) return k<24&&\(!isT\|\|q\.hr>=nh\);/);
  assert.match(FV, /var agg=lake\?'ok':aggGate\(whs,fc\)/);
});

test('review 0c3db30: τιμή σημείου με τη διόρθωση (wvV) όπως το «Κύμα εδώ»· όριο ημέρας/νύχτας όταν διαφέρουν', () => {
  assert.match(FV, /var spM=null; shH\.forEach\(function\(q\)\{ var v=wvV\(q,fc\);/);
  assert.doesNotMatch(FV, /mxOf\(function\(w\)\{ return w\.spot; \}\)/);
  assert.match(FV, /T\('όριο ημέρας ','day limit '\)\+U\.wave\(limD\)\+T\(' · νύχτας ',' · night '\)\+U\.wave\(limN\)/);
});
test('review fd896bc: καταιγίδα χωρίς παράθυρο → «Στις επόμενες ώρες της ημέρας», όχι «Μέσα στο παράθυρό σου»', () => {
  /* δηλωμένη αλλαγή (m-storm-multi #2): με παράθυρο διακρίνεται και η επιστροφή */
  assert.match(FV, /WXS\.inWin\?\(W\?\(stWhere\(\)==='ret'\?[^:]*:T\('Μέσα στο παράθυρό σου\. ','Inside your window\. '\)\):T\('Στις επόμενες ώρες της ημέρας\. ','In the coming hours of the day\. '\)\)/);
});
