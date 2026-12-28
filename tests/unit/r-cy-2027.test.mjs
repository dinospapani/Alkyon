/* r-cy-2027 (Dinos 27/12/2026): όροι υδατοφρακτών Κύπρου 2027 (ΤΑΘΕ): 2 καλάμια, λουτσιοπέρκα ≥ 30 cm από 1/1/2027· ονόματα φραγμάτων· Άχνα / Πολεμίδια. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const BF = R('v4/bite-form.js'), CORE = R('v4/core.js'), MV = R('v4/map-view.js');

/* πραγματικές λίστες ειδών + spcanon.js + latinOfG, και το σκέλος «Λίμνη» του law() όπως είναι γραμμένο */
function world({ fprof = 'boat', now = '2026-12-27T12:00:00', en = false } = {}) {
  const w = { LANG: en ? 'en' : 'el', localStorage: { getItem: k => (k === 'alkyon-fprof' ? JSON.stringify(fprof) : null), setItem() {} }, document: { documentElement: {} }, console };
  w.window = w; w.addEventListener = () => {}; w.__now = now;
  const c = vm.createContext(w);
  vm.runInContext(`{ const D=Date, t=()=>new D(window.__now).getTime(); Date=class extends D{ constructor(...a){ if(a.length) super(...a); else super(t()); } static now(){ return t(); } }; }`, c);
  for (const f of ['knowledge.js', 'species.js', 'v4/spcanon.js', 'regions.js']) vm.runInContext(R(f), c);
  const i = CORE.indexOf('var cyDay='), j = CORE.indexOf('/* φράγμα Κύπρου εδώ;');
  vm.runInContext('var B={}; function pad(n){ return (n<10?"0":"")+n; }\n' + CORE.slice(i, j), c);
  const a = BF.indexOf('function latinOfG'), b = BF.indexOf('\n', BF.indexOf('var r=(window.SPECIES_DB', a)); vm.runInContext(BF.slice(a, b), c);
  const p = BF.indexOf('LKREL='), q = BF.indexOf('; /* nc263', p), m = BF.indexOf("    if(prof==='lake'){ var dR="), n = BF.indexOf("    else if(rg==='other'", m);
  assert.ok(p > 0 && m > 0 && n > m);
  vm.runInContext(`function lake(o){ var T=function(a,b){ return LANG==='en'?b:a; }, prof='lake', wk=o.wk||'', rg=o.rg||'cy', sp={value:o.n||''}, when={value:o.d||''}, L=o.L||0, t='', warn=false, ok=false, curLL=function(){ return o.ll||null; };
    var la=o.la||latinOfG(o.n,'lake'); var ${BF.slice(p, q)};
${BF.slice(m, n)}
    return {t:t,warn:warn,ok:ok}; }`, c);
  return { w, lake: o => { w.__o = o; return JSON.parse(vm.runInContext('JSON.stringify(lake(__o))', c)); }, ev: s => vm.runInContext(s, c) };
}
const Y26 = '2026-12-31T23:59', Y27 = '2027-01-01T00:00';

test('ονόματα στη Λίμνη Κύπρου: λαυράκι, κοκκινοφτέρα κ.ά. → «επιστρέφονται» (πριν: τίποτα)', () => {
  const W = world();
  for (const n of ['Λαυράκι', 'λαυράκι', 'Sea bass', 'Black bass', 'Κοκκινοφτέρα', 'Roach', 'Rudd', 'Κυπρίνος', 'Χέλι'])
    for (const d of [Y26, Y27]) { const r = W.lake({ n, d }); assert.match(r.t, /επιστρέφονται υποχρεωτικά/, n + d); assert.equal(r.warn, true, n); }
});
test('το «Λαυράκι» δεν αλλάζει πουθενά αλλού: θάλασσα, χωρίς ψάρεμα, προφίλ Λίμνη, Ελλάδα (και μετά Κύπρο → Ελλάδα στην ίδια φόρμα)', () => {
  for (const fprof of ['boat', 'lake']) { const W = world({ fprof });
    for (const pf of ["'boat'", "'lake'", 'undefined']) assert.equal(W.ev(`latinOfG('Λαυράκι',${pf})`), 'Dicentrarchus labrax', fprof + pf);
    assert.equal(W.ev("spKey('Λαυράκι')"), 'dicentrarchus labrax');
    assert.equal(W.lake({ n: 'Λαυράκι' }).warn, true); const g = W.lake({ n: 'Λαυράκι', rg: 'gr' }); assert.equal(g.warn, false); assert.ok(!/φράγματα της Κύπρου/.test(g.t)); }
  assert.equal(world().ev("latinOfG('Πέρκα','boat')"), 'Serranus scriba');
});
test('λουτσιοπέρκα: 30 cm μόνο για ψάρι από 1/1/2027, με κάθε γραφή· 2026 χωρίς ελάχιστο', () => {
  const W = world();
  for (const n of ['Λουτσιοπέρκα', 'Λουτσιόπερκα', 'Pikeperch', 'Zander']) {
    assert.match(W.lake({ n, d: Y27, L: 29 }).t, /κάτω από 30 cm: ελευθέρωσέ την/, n); assert.equal(W.lake({ n, d: Y27, L: 29 }).warn, true);
    const k = W.lake({ n, d: Y27, L: 30 }); assert.equal(k.ok, true); assert.equal(k.warn, false);
    const z = W.lake({ n, d: Y27 }); assert.match(z.t, /Μέτρησέ την/); assert.equal(z.warn, false);
    const o = W.lake({ n, d: Y26, L: 25 }); assert.equal(o.warn, false, n); assert.ok(!/30 cm/.test(o.t)); }
  assert.ok(!/30 cm/.test(W.lake({ n: 'Λουτσιοπέρκα', rg: 'other', d: Y27, L: 20 }).t)); assert.equal(W.lake({ n: 'Λουτσιοπέρκα', rg: 'other', d: Y27, L: 20 }).warn, false);
});
test('καλάμια: ένα ως 31/12/2026, δύο από 1/1/2027· 2028 → «έλεγξε τους όρους»', () => {
  const W = world();
  assert.match(W.lake({ n: 'Γατόψαρο', d: Y26 }).t, /ένα καλάμι με ένα αγκίστρι/); assert.match(W.lake({ n: 'Γατόψαρο', d: Y27 }).t, /έως 2 καλάμια ανά άτομο, 1 αγκίστρι ανά καλάμι/);
  for (const n of ['Γατόψαρο', 'Κυπρίνος', 'Λουτσιοπέρκα', 'Τούρνα', 'Πέστροφα', 'Οξύρρυγχος']) { { const q = W.lake({ n, d: '2028-01-01T00:00', L: 90 }); assert.match(q.t, /2028/, n); assert.equal(q.ok, false, n); assert.equal(q.warn, false, n); assert.ok(!/✓|30 cm|2 καλάμια/.test(q.t), n); } assert.ok(!/2028/.test(W.lake({ n, d: '2027-12-31T23:59' }).t), n); }
});
test('οξύρρυγχος και πέστροφα: τα ίδια όρια και τα δύο έτη', () => {
  const W = world();
  for (const d of [Y26, Y27]) for (const [n, L, w] of [['Οξύρυγχος', 69, true], ['Οξύρρυγχος', 70, false], ['Πέστροφα', 19, true], ['Πέστροφα', 20, false]]) assert.equal(W.lake({ n, d, L }).warn, w, n + L);
});
test('τούρνα: ποτέ «επιστρέφεται» / «Αφέθηκε» στην Κύπρο· Άχνα και Πολεμίδια: όλα πίσω, Άχνα κλειστή 1/1–30/6, σύγκρουση όρων για την τούρνα', () => {
  const W = world(), A = { lat: 35.056, lon: 33.815 }, P = { lat: 34.7187, lon: 32.9888 }, K = { lat: 34.7278, lon: 32.9178 };
  const t = W.lake({ n: 'Τούρνα', ll: K }); assert.match(t.t, /απαγορεύεται να επιστραφεί/); assert.equal(t.warn, false);
  for (const ll of [A, P]) { const r = W.lake({ n: 'Τούρνα', ll, d: '2026-12-31T10:00' }); assert.match(r.t, /συγκρούονται/); assert.equal(r.warn, false); const g = W.lake({ n: 'Γατόψαρο', ll }); assert.match(g.t, /όλα τα ψάρια επιστρέφονται ζωντανά/); assert.equal(g.warn, true); }
  for (const [d, shut] of [['2027-01-01T08:00', 1], ['2027-06-30T23:59', 1], ['2027-07-01T00:00', 0], ['2026-12-31T10:00', 0]]) assert.equal(/Άχνα είναι κλειστή/.test(W.lake({ n: 'Γατόψαρο', ll: A, d }).t), !!shut, d);
  { const u = W.lake({ n: 'Τούρνα', ll: A, d: Y27 }), e = W.lake({ n: '', ll: A, d: Y27 }); assert.match(u.t, /Άχνα είναι κλειστή.*συγκρούονται/); assert.equal(u.warn, false); assert.match(e.t, /Άχνα είναι κλειστή/); assert.equal(e.warn, false); }
  assert.ok(!/Άχνα/.test(W.lake({ n: 'Γατόψαρο', ll: P, d: Y27 }).t)); assert.equal(W.lake({ n: 'Γατόψαρο', ll: A, rg: 'gr' }).warn, false);
});
test('damRules: χωρίς ημερομηνία ακολουθεί το σήμερα και αλλάζει τα μεσάνυχτα με ανοιχτή εφαρμογή', () => {
  const W = world({ now: '2026-12-31T21:59:59Z' }), g = () => JSON.parse(W.ev('JSON.stringify(B.damRules())'));
  assert.deepEqual(g(), { day: '2026-12-31', y: 2026, ask: 0, rods: 1, zander: 0, achnaShut: false });
  W.w.__now = '2026-12-31T22:00:01Z' /* μεσάνυχτα Κύπρου, και με συσκευή σε UTC */; assert.deepEqual(g(), { day: '2027-01-01', y: 2027, ask: 0, rods: 2, zander: 30, achnaShut: true });
  W.w.__now = '2027-12-31T22:00:01Z'; assert.equal(g().ask, 2028); assert.equal(g().achnaShut, false);
});
test('damText / damHM: ώρα Κύπρου και με συσκευή σε UTC· Άχνα κλείνει στις 00:00 της 1/1 και ανοίγει στις 00:00 της 1/7· 2028 χωρίς ώρες', () => {
  const W = world(), a = CORE.indexOf('B.damText='), z = CORE.indexOf('\n})(window.AK);', a), h = CORE.indexOf('B.damHM='), t = ms => W.ev(`B.damText(35.0553,33.8143,Date.parse('${ms}'))`);
  W.ev("var T=function(a){ return a; }; B.damHours=function(){ return {a:Date.parse('2026-12-31T04:00:00Z'),b:Date.parse('2026-12-31T15:45:00Z'),ok:true}; };\n" + CORE.slice(h, CORE.indexOf('\n', h)) + '\n' + CORE.slice(a, z));
  assert.equal(W.ev("B.damHM(Date.parse('2026-12-31T04:00:00Z'))"), '06:00');
  assert.ok(!t('2026-12-31T21:59:59Z').shut); assert.match(t('2026-12-31T22:00:01Z').t, /Άχνα είναι κλειστή/); assert.ok(t('2027-06-30T20:59:59Z').shut); assert.ok(!t('2027-06-30T21:00:01Z').shut);
  const n = t('2027-12-31T22:00:01Z'); assert.match(n.t, /όρους φραγμάτων του 2028/); assert.ok(!/\d\d:\d\d/.test(n.t));
});
test('χάρτης: η κατάσταση και οι όροι υπολογίζονται όταν ανοίγει το φύλλο· είδη 2027 σε Αρμίνου / Κανναβιού· κανένα κείμενο με σταθερό 2026', () => {
  const line = MV.split('\n').find(l => l.startsWith('var DAMSP=')); assert.ok(!/το 2026|λουτσιόπερκα|οξύρυγχος/.test(MV));
  const S = JSON.parse(line.slice(line.indexOf('{'), line.lastIndexOf('}') + 1)); assert.ok(!/αλβούρνος/.test(S['Αρμίνου']) && /λβούρνος/.test(S['Κανναβιού'])); assert.equal(Object.keys(S).length, 19);
  for (const v of Object.values(S)) { const [a, b] = v.split('|'); if (!/ιριδίζουσα/.test(a)) assert.equal(a.split(', ').length, b.split(', ').length, v); }
  const i = MV.indexOf('var DST='), j = MV.indexOf('\nvar ov={}', i), W = world({ now: '2026-12-31T12:00:00' });
  W.ev('var T=function(a,b){ return a; };\n' + MV.slice(i, j));
  const st = k => W.ev(`damSt('${k}')[0]`), law = k => W.ev(`damLaw('${k}').join(' | ')`);
  assert.match(st('open'), /Ανοιχτό το 2026/); assert.match(law('open'), /1\sκαλάμι ανά άτομο/); assert.ok(!/30\scm/.test(law('open'))); assert.match(st('seasonal'), /Ανοιχτό έως 31 Δεκεμβρίου/);
  W.w.__now = '2027-01-01T00:01:00';
  assert.match(st('open'), /Ανοιχτό το 2027/); assert.match(law('open'), /έως 2\sκαλάμια/); assert.match(law('open'), /2 λουτσιοπέρκες ≥\s30\scm/); assert.match(st('seasonal'), /Κλειστό τώρα, έως και 30 Ιουνίου/);
  assert.equal(law('seasonal'), ''); assert.equal(law('closed'), ''); assert.match(st('cr'), /όλα τα ψάρια επιστρέφονται ζωντανά/); assert.ok(!/Κρατάς/.test(law('cr')));
  W.w.__now = '2027-07-01T00:01:00'; assert.match(st('seasonal'), /Ανοιχτό/); assert.match(st('seasonal'), /όλα τα ψάρια επιστρέφονται/); assert.ok(!/Κρατάς/.test(law('seasonal')));
  W.w.__now = '2028-07-02T00:01:00'; for (const k of ['open', 'cr', 'seasonal', 'closed']) { assert.ok(!/Ανοιχτό|Κλειστό/.test(st(k)), k); assert.match(law(k), /όρους του 2028/); assert.ok(!/30|καλάμια/.test(law(k))); }
});
test('πακέτο CY: καλάμια και λουτσιοπέρκα με παράθυρο ημερομηνιών, κανένα κενό ή επικάλυψη στην αλλαγή έτους', () => {
  const r = Object.fromEntries(JSON.parse(R('packs/region/CY.json')).rules.map(x => [x.id, x]));
  assert.deepEqual([r['cy-dam-rods-2026'].when.date.to, r['cy-dam-rods-2027'].when.date.from, r['cy-dam-size-zander-2027'].when.date.from], ['2026-12-31', '2027-01-01', '2027-01-01']);
  assert.ok(r['cy-dam-release'].when.species.includes('Rutilus rutilus')); assert.match(r['cy-dam-closed'].msg.el, /Σολέα, Βυζακιά/);
  for (const k of Object.keys(r).filter(k => /^cy-dam-/.test(k) && k !== 'cy-dam-rods-2026')) assert.equal(r[k].expires, '2028-01-01', k);
});
test('νόμοι: ενότητα 2027 με «από 1/1/2027», γραμμή για ως 31/12/2026, αγγλικά χωρίς ελληνικά', () => {
  const L = R('laws-local.js'); assert.match(L, /Υδατοφράκτες \(φράγματα\) 2027, από 1\/1\/2027/); assert.match(L, /Έως 31\/12\/2026 \(όροι 2026\): ένα καλάμι/); assert.match(L, /έως δύο καλάμια ανά άτομο/); assert.match(L, /oroi-erasitechnikon-adeion-alieias-ydatofraktes/);
});
