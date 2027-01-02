// m-start-closed (24/12/2026, Κύρια · Dinos 19:58 «Ναι», brief v3, Μ2.32): κλειστά είδη στην Έναρξη εξόδου.
// Ο κανόνας είναι μέσα στο μπλοκ /*@@CLOSED … @@CLOSED-END*/ του v4/trip.js· εδώ τρέχει απομονωμένος, με ψεύτικα B / tProf / tgs / lb.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { ROOT } from './harness.mjs';

const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), TRIP = SRC('v4/trip.js');
const BLOCK = TRIP.slice(TRIP.indexOf('/*@@CLOSED'), TRIP.indexOf('/*@@CLOSED-END*/'));
function mk({ day = '2027-01-10', prof = 'boat', country = 'cy', point = null, techs = [], en = false } = {}) {
  const [y, m, d] = day.split('-').map(Number);
  class FD extends Date { constructor(...a) { if (a.length) super(...a); else super(y, m - 1, d, 0, 30, 0); } }
  const core = SRC('v4/core.js'), rg = core.slice(core.indexOf('window.AK.region=function'), core.indexOf('window.AK.country=function'));
  const AK = {}; vm.runInNewContext(rg.replace(/window\.AK\./g, 'AK.'), { AK, isNaN });
  const kb = {}; vm.runInNewContext(SRC('knowledge.js').replace('window.SPKB=', 'SPKB='), kb);
  const ctx = { Date: FD, tProf: prof, tgs: [], lb: { techs: () => techs }, fcPt: () => point, window: { SPKB: kb.SPKB }, T: (a, b) => en ? b : a,
    h: (t, a) => ({ tag: t, a, hidden: !!(a && a.hidden), kids: [], replaceChildren(...k) { this.kids = k; } }),
    B: { pad: n => String(n).padStart(2, '0'), region: AK.region, country: () => country } };
  vm.runInNewContext(BLOCK + '\nthis.api={clDol,clIsDol,clReg,clMsg,clAdd,clFromTgs,clTechs,clRowTx,clLine,clP,clVis,grey:()=>clGrey,setTgs:v=>{tgs=v;},tgs:()=>tgs,setProf:v=>{tProf=v;},Y:CL_Y};', ctx);
  return ctx.api;
}

test('Ασφάλεια (μπλοκάρει το release): τα δεδομένα της εξόδου δεν άλλαξαν (pushTrip / safeLoc / args του ▶ ίδια με το main)', () => {
  const h = x => crypto.createHash('sha256').update(x || '').digest('hex').slice(0, 16);
  const fn = name => { const i = TRIP.indexOf('\nfunction ' + name + '('); const j = TRIP.indexOf('\nfunction ', i + 5); return TRIP.slice(i, j); };
  assert.equal(h(fn('pushTrip')), '2501ac60c22a75af' /* δηλωμένη αλλαγή DOT-398-FINAL-1: μία γραμμή, έλεγχος πριν από την πρώτη «ενεργή» (gate)· πριν: δηλωμένη αλλαγή m14 (Μ1.57, DOT-M14-REVIEW-01): μόνο ο έλεγχος της απάντησης· το payload φυλάγεται στο m14-trip-ack */); assert.equal(h(fn('safeLoc')), '81f02266162b91c1');
  assert.equal(h(TRIP.match(/var args=\{prof:tProf[^\n]*?\};/)[0]), 'c26fbc46e9465769');
  assert.ok(!/clGrey/.test(TRIP.match(/var args=\{prof:tProf[^\n]*?\};/)[0]), 'το γκρι είδος δεν φτάνει στα args');
});

test('Η χρονιά του κανόνα είναι ίδια με το EUMED_Y της φόρμας «Νέο ψάρι» και το DOLY της Πρόγνωσης', () => {
  const a = +SRC('v4/bite-form.js').match(/var EUMED_Y=(\d{4})/)[1], b = +SRC('v4/forecast-view.js').match(/var DOLY=(\d{4})/)[1];
  assert.equal(mk().Y, a); assert.equal(mk().Y, b);
});

test('Ίδιος κανόνας ημερομηνίας με την Πρόγνωση (B.fcDol.shut): κάθε μέρα 2026–2027, Λεμεσός', () => {
  const fv = SRC('v4/forecast-view.js'), ds = fv.match(/function dolShut\(date,p\)\{[^\n]*?\}\n/)[0];
  const shut = vm.runInNewContext('(' + ds.trim().replace('function dolShut', 'function') + ')', { dolReg: () => true });
  for (let t = Date.UTC(2026, 0, 1); t <= Date.UTC(2027, 11, 31); t += 864e5) { const d = new Date(t).toISOString().slice(0, 10); assert.equal(!!mk({ day: d }).clDol(d), !!shut(d), d); }
});

test('Πότε ισχύει: 1/1–14/8 κλειστός, 15/8 όχι· χρονιά χωρίς δημοσιευμένο κανονισμό = «unk», όχι «shut»· ποτέ «ανοιχτός»', () => {
  assert.equal(mk({ day: '2026-07-10' }).clDol(), 'shut'); assert.equal(mk({ day: '2026-08-14' }).clDol(), 'shut'); assert.equal(mk({ day: '2026-08-15' }).clDol(), null);
  assert.equal(mk({ day: '2027-01-01' }).clDol(), 'unk'); assert.equal(mk({ day: '2027-08-14' }).clDol(), 'unk'); assert.equal(mk({ day: '2027-08-15' }).clDol(), null);
  assert.ok(!/ανοιχτ|open/i.test(BLOCK.replace(/\/\*[\s\S]*?\*\//g, '')), 'η Έναρξη δεν γράφει ποτέ «ανοιχτός»');
});

test('Περιοχή όπως η φόρμα: σημείο αν υπάρχει, αλλιώς χώρα χρήστη· εκτός ΚΥ / ΕΛ και στη λίμνη κανένας κανόνας', () => {
  assert.equal(mk({ country: 'gr' }).clDol(), 'unk'); assert.equal(mk({ country: 'de' }).clDol(), null); assert.equal(mk({ country: '' }).clDol(), null);
  assert.equal(mk({ country: 'de', point: { lat: 34.67, lon: 33.04 } }).clDol(), 'unk', 'σημείο στη Λεμεσό κερδίζει τη χώρα');
  assert.equal(mk({ country: 'cy', point: { lat: 43.3, lon: 5.3 } }).clDol(), null, 'σημείο στη Μασσαλία: κανένας κανόνας, όπως η φόρμα');
  assert.equal(mk({ country: 'cy', prof: 'lake' }).clDol(), null);
  assert.equal(mk({ country: 'de', prof: 'shore', point: { lat: 34.67, lon: 33.04 } }).clDol(), null, 'το αποθηκευμένο σημείο μετρά μόνο για Σκάφος');
});

test('Ταύτιση: λατινικό, αλλιώς όνομα και συνώνυμα, χωρίς τόνους και κεφαλαία· άλλα είδη όχι', () => {
  const a = mk();
  for (const x of [{ latin: 'Coryphaena hippurus' }, { name: 'Κυνηγός' }, { name: 'ΚΥΝΗΓΟΣ' }, { name: 'κυνηγος' }, { name: 'Mahi-mahi' }, { name: 'mahi' }, { name: 'dolphinfish' }, { name: 'Λαμπούγκα' }, { name: 'lampuga' }, { name: 'kynigos' }])
    assert.equal(a.clIsDol(x), true, JSON.stringify(x));
  for (const x of [{ name: 'Παλαμίδα', latin: 'Sarda sarda' }, { name: 'Κυνηγός', latin: 'Sarda sarda' }, { name: 'Τονάκι' }, { name: '' }, null, { name: 'Dolphin' }, { name: 'Dorado' }, { name: 'dorado' }, { name: 'Μανάλι' }, { name: 'Μαγιάτικο' }])
    assert.equal(a.clIsDol(x), false, JSON.stringify(x));
});

test('Κείμενα: 2026 «κλειστός … αφήνεται αμέσως»· ψαροντούφεκο «δεν επιτρέπεται να χτυπηθεί»· 2027 παρελθοντικός χρόνος, «Να μην κρατηθεί»· ΕΛ / EN· χωρίς παύλες', () => {
  let a = mk({ day: '2026-07-10' }); a.clAdd({ name: 'Κυνηγός', latin: 'Coryphaena hippurus', tech: 'troll' }, 'last');
  assert.deepEqual([...a.clMsg()], ['Κυνηγός: κλειστός για ερασιτέχνες ως 14/8. Αν πιαστεί, αφήνεται αμέσως.']); assert.equal(a.clRowTx(), '⛔ Κυνηγός · κλειστός ως 14/8'); assert.deepEqual([...a.clTechs()], ['troll']);
  a.setProf('spear'); assert.deepEqual([...a.clMsg()], ['Κυνηγός: κλειστός για ερασιτέχνες ως 14/8. Δεν επιτρέπεται να χτυπηθεί.']);
  a = mk({ day: '2027-01-10' }); a.clAdd({ name: 'Κυνηγός' }, 'hand');
  assert.deepEqual([...a.clMsg()], ['Κυνηγός: ο κανόνας του 2027 δεν έχει επιβεβαιωθεί. Το 2026 ήταν κλειστός ως 14/8. Να μην κρατηθεί.']); assert.equal(a.clRowTx(), '⚠ Κυνηγός · κανόνας 2027 εκκρεμεί');
  a.setProf('spear'); assert.match(a.clMsg()[0], /Να μη χτυπηθεί\.$/);
  a = mk({ day: '2027-01-10', en: true }); a.clAdd({ name: 'Mahi-mahi' }, 'hand');
  assert.deepEqual([...a.clMsg()], ['Mahi-mahi: the 2027 rule is not confirmed. In 2026 it was closed until 14 Aug. Do not keep it.']); assert.equal(a.clRowTx(), '⚠ Mahi-mahi · 2027 rule pending');
  a = mk({ day: '2026-07-10', en: true }); a.clAdd({ name: 'Mahi-mahi' }, 'hand'); assert.deepEqual([...a.clMsg()], ['Mahi-mahi: closed to recreational fishing until 14 Aug. If caught, release it at once.']);
  const strs = BLOCK.match(/T\('[^']*','[^']*'\)/g).join(' '); assert.ok(!/[—–]/.test(strs), 'κείμενα χωρίς παύλες');
  // οι φράσεις υποχρέωσης υπάρχουν ήδη στη φόρμα «Νέο ψάρι»
  const bf = SRC('v4/bite-form.js'); for (const p of ['κλειστός για ερασιτέχνες ως 14/8', 'αφήνεται αμέσως', 'δεν επιτρέπεται να χτυπηθεί', 'Απαγορεύεται η κράτηση (ερασιτεχνική αλιεία)']) assert.ok(bf.toLowerCase().includes(p.toLowerCase()), p);
});

test('Γραμμή παρεμπίπτοντος: Τρόλινγκ στη θάλασσα 1/6–14/8, όχι νωρίτερα, όχι χωρίς Τρόλινγκ, όχι στη λίμνη', () => {
  assert.equal(mk({ day: '2026-06-01', techs: ['troll'] }).clMsg().length, 1); assert.equal(mk({ day: '2026-08-14', techs: ['troll'], prof: 'shore' }).clMsg().length, 1);
  assert.equal(mk({ day: '2026-05-31', techs: ['troll'] }).clMsg().length, 0); assert.equal(mk({ day: '2026-07-10', techs: ['jig'] }).clMsg().length, 0);
  assert.equal(mk({ day: '2026-08-15', techs: ['troll'] }).clMsg().length, 0); assert.equal(mk({ day: '2026-07-10', techs: ['troll'], prof: 'lake' }).clMsg().length, 0);
  assert.equal(mk({ day: '2026-07-10', techs: ['troll'], country: 'de' }).clMsg().length, 0);
});

test('Στόχοι από το Σχέδιο: ο Κυνηγός φεύγει από τους στόχους και γίνεται γκρι· οι άλλοι μένουν· εκτός περιόδου τίποτα δεν αλλάζει· μία γκρι ανά είδος', () => {
  let a = mk({ day: '2027-02-01' }); a.setTgs([{ name: 'Κυνηγός', latin: 'Coryphaena hippurus' }, { name: 'Παλαμίδα', latin: 'Sarda sarda' }]); a.clFromTgs();
  assert.deepEqual([...a.tgs()].map(x => x.name), ['Παλαμίδα']); assert.deepEqual([...a.grey()].map(g => g.src), ['plan']); a.clAdd({ name: 'mahi' }, 'hand'); assert.equal(a.grey().length, 1);
  // ίδιο είδος και στην τελευταία έξοδο: μία γραμμή, παίρνει την τεχνική και γίνεται «last» (ώστε το ▶ να μην το σβήσει από την τελευταία έξοδο)
  a.clAdd({ name: 'Κυνηγός', latin: 'Coryphaena hippurus', tech: 'troll' }, 'last'); assert.equal(a.grey().length, 1); assert.equal(a.grey()[0].src, 'last'); assert.deepEqual([...a.clTechs()], ['troll']);
  // ✕ σε γκρι της τελευταίας εξόδου: κρύβεται (off), δεν σβήνεται· χωρίς γραμμή και χωρίς τεχνική
  a.grey()[0].off = 1; assert.equal(a.clVis().length, 0); assert.equal(a.clTechs().length, 0); assert.equal(a.clMsg().length, 0); assert.equal(a.grey().length, 1);
  // Λίμνη: κανένας κανόνας → τίποτα δεν φαίνεται, ακόμη κι αν υπάρχει γκρι από πριν
  a.grey()[0].off = 0; a.setProf('lake'); assert.equal(a.clVis().length, 0); assert.equal(a.clMsg().length, 0);
  a = mk({ day: '2026-09-01' }); a.setTgs([{ name: 'Κυνηγός', latin: 'Coryphaena hippurus' }]); a.clFromTgs(); assert.equal(a.tgs().length, 1); assert.equal(a.grey().length, 0);
});

test('Ξιφίας / τόνος: μένουν στόχοι, μόνο γραμμή ⚠ με τη φράση της φόρμας· ίδια λίστα με τη φόρμα (ΚΥ 2 είδη, ΕΛ 3)· εκτός ΚΥ / ΕΛ τίποτα', () => {
  const X = { name: 'Ξιφίας', latin: 'Xiphias gladius' }, A = { name: 'Μακρύπτερος τόνος', latin: 'Thunnus alalunga' }, R = { name: 'Τόνος', latin: 'Thunnus thynnus' };
  let a = mk({ day: '2026-10-01', country: 'cy' }); a.setTgs([X, A, R]); assert.deepEqual([...a.clMsg()], ['⚠ Ξιφίας: απαγορεύεται η κράτηση (ερασιτεχνική αλιεία).', '⚠ Τόνος: απαγορεύεται η κράτηση (ερασιτεχνική αλιεία).']); assert.equal(a.tgs().length, 3);
  a = mk({ day: '2026-10-01', country: 'gr' }); a.setTgs([X, A, R]); assert.equal(a.clMsg().length, 3);
  a = mk({ day: '2026-10-01', country: 'de' }); a.setTgs([X, A, R]); assert.equal(a.clMsg().length, 0);
  const bf = SRC('v4/bite-form.js'); assert.match(bf, /rg==='cy'&&\(la==='Thunnus thynnus'\|\|la==='Xiphias gladius'\)\)\|\|\(rg==='gr'&&\(la==='Thunnus thynnus'\|\|la==='Xiphias gladius'\|\|la==='Thunnus alalunga'\)\)/);
});

test('Σύνδεση με το φύλλο: η εφαρμογή δεν προτείνει κλειστό είδος, το γκρι δεν είναι κουμπί επιλογής, η τεχνική του ενώνεται, η τελευταία έξοδος το κρατά, το ▶ δεν μπλοκάρεται', () => {
  assert.match(TRIP, /if\(clDol\(\)\) out=out\.filter\(function\(x\)\{ return !clIsDol\(x\); \}\);[^\n]*\n\s*return out\.slice\(0,8\); \}/);
  assert.match(TRIP, /h\('div',\{class:'tpair tpshut'\},/); assert.match(TRIP, /\n    clSweep\(\); \/\* m-start-closed \*\/ ls\.set\('alkyon-gps'/, 'επανέλεγχος πριν γραφτούν οι στόχοι'); assert.match(TRIP, /class:'tpshx','aria-label':T\('Αφαίρεση: Κυνηγός','Remove: Mahi-mahi'\)/);
  assert.match(TRIP, /var p0=\(L\.pairs\|\|\[\]\)\.filter\(function\(x\)\{ return x&&x\.name&&!\(clDol\(\)&&clIsDol\(x\)\); \}\)\[0\]/, '«Ίδια με την τελευταία» δεν γράφει κλειστό είδος');
  assert.match(TRIP, /pairsOn\.map\(function\(x\)\{ return x\.tech; \}\)\.concat\(clTechs\(\)\)/);
  assert.match(TRIP, /LLp\.pairs=pairsOn\.concat\(clGrey\.filter\(function\(g\)\{ return g\.src==='last'; \}\)\)/);
  assert.match(TRIP, /if\(!out\.length&&!clVis\(\)\.length\) \(L\.techs/, 'δεν μπαίνει άλλο είδος στη θέση του κλειστού');
  assert.match(TRIP, /if\(clDol\(\)&&clIsDol\(\{name:nm,latin:la\}\)\)\{ clAdd\(\{name:nm,latin:la,tech:null\},'hand'\); pairDraw\(\); return; \}/);
  assert.match(TRIP, /,fishCard,clP,retCard,info\);/, 'η γραμμή κάτω από την κάρτα «Ψάρεμα και εργαλεία»'); assert.match(TRIP, /info\.append\(gpsLine,cond,nightLn\);/); assert.match(TRIP, /function restorePairs\(\)\{ try\{ clGrey=clGrey\.filter\(function\(g\)\{ return g\.src!=='last'; \}\);[^\n]*if\(tProf==='spear'\) return;/, 'καθάρισμα πριν από κάθε return');
  assert.match(TRIP, /if\(g\.src==='last'\) g\.off=1;/); assert.match(TRIP, /class:'tclosed',role:'status'/); assert.match(TRIP, /fsPaint\(\); \} clLine\(\); \}\);/); assert.match(TRIP, /clFromTgs\(\); restorePairs\(\); clLine\(\); c3Draw\(\);/);
  assert.ok(!/go\.disabled=[^;]*cl(Dol|Grey|Msg)/.test(TRIP), 'το ▶ δεν εξαρτάται από τον κανόνα');
  const css = SRC('v4/map.css'); assert.match(css, /\.tpair\.tpshut\{/); assert.match(css, /\.tpshx\{[^}]*min-width:44px;min-height:44px/); assert.match(css, /\.tclosed\{/);
});

test('Επανέλεγχος πριν από το ▶ (ο κανόνας άρχισε να ισχύει με το φύλλο ανοιχτό): το κλειστό είδος βγαίνει από στόχους και ζευγάρια, τα άλλα μένουν· εκτός περιόδου τίποτα', () => {
  const P = { name: 'Παλαμίδα', latin: 'Sarda sarda', tech: 'troll' }, K = { name: 'Κυνηγός', latin: 'Coryphaena hippurus', tech: 'troll' };
  const run = day => { const [y, m, d] = day.split('-').map(Number); class FD extends Date { constructor(...a) { if (a.length) super(...a); else super(y, m - 1, d, 0, 30, 0); } }
    const ctx = { Date: FD, tProf: 'boat', tgs: [K, P].map(x => ({ name: x.name, latin: x.latin })), pairsOn: [K, P], applied: 0, pairsApply() { ctx.applied++; }, lb: { techs: () => [] }, fcPt: () => null, window: { SPKB: [] }, T: a => a,
      h: () => ({ replaceChildren() {} }), B: { pad: n => String(n).padStart(2, '0'), region: () => null, country: () => 'cy' } };
    vm.runInNewContext(BLOCK + '\nclSweep(); this.out={tgs:tgs.map(x=>x.name),on:pairsOn.map(x=>x.name),grey:clGrey.map(g=>g.src)};', ctx); return [JSON.parse(JSON.stringify(ctx.out)), ctx.applied]; };
  assert.deepEqual(run('2026-07-10'), [{ tgs: ['Παλαμίδα'], on: ['Παλαμίδα'], grey: ['hand'] }, 1]);
  assert.deepEqual(run('2026-09-10'), [{ tgs: ['Κυνηγός', 'Παλαμίδα'], on: ['Κυνηγός', 'Παλαμίδα'], grey: [] }, 0]);
});
