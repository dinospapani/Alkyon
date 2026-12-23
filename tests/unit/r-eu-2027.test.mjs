/* r-eu-2027 (Dinos 23/12/2026 11:15 «ναι σε όλα»): χέλι σε θάλασσα / ακτή / ψαροντούφεκο (ΚΥ, ΕΛ), κυνηγός με την ημερομηνία του ψαριού
   (κλειστός 1/1–14/8, 15/8–31/12 με όριο), κάρτα «Κανόνες της ΕΕ» και σε Κύπρο / Ελλάδα. Ο κανονισμός του 2027 δεν έχει δημοσιευτεί: EUMED_Y=2026. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const BF = R('v4/bite-form.js');
const a = BF.indexOf("    else if((rg==='cy'||rg==='gr')&&euSp(la,sp.value)==='eel')"), b = BF.indexOf("    else if((B.PEST_L||[]).indexOf(la)>=0");
const run = (o) => { assert.ok(a > 0 && b > a);
  const eu = BF.match(/  function euSp\(la,nm\)\{[\s\S]*?\n(?=  var EUMED_Y)/)[0];
  const nrmS = x => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ς/g, 'σ');
  const f = new Function('rg', 'la', 'spr', 'when', 'nowLocal', 'T', 'EUMED_Y', 'sp', 'nrmS', eu + "var t='',warn=false; if(false){}\n" + BF.slice(a, b) + "\nreturn {t:t,warn:warn};");
  return f(o.rg, o.la, !!o.spr, { value: o.dt || '' }, () => '2026-12-23T11:00', (el, en) => o.en ? en : el, +BF.match(/var EUMED_Y=(\d{4});/)[1], { value: o.nm || '' }, nrmS); };

test('χέλι: Ελλάδα και Κύπρος και εκτός Λίμνης· άλλες χώρες και άλλα «χέλια» όχι', () => {
  const gr = run({ rg: 'gr', la: 'Anguilla anguilla' }); assert.ok(gr.warn); assert.match(gr.t, /ΥΑ 643\/39462\/2013/); assert.match(gr.t, /όχι μουγγρί ή σμέρνα/); assert.match(gr.t, /Αφήνεται αμέσως/); assert.ok(!/Ελευθέρωσέ/.test(gr.t));
  const cy = run({ rg: 'cy', la: 'Anguilla anguilla' }); assert.ok(cy.warn); assert.match(cy.t, /απαγορεύεται η ερασιτεχνική αλιεία του και δεν κρατιέται \(κανόνες ΕΕ για τη Μεσόγειο\)/);
  assert.match(run({ rg: 'cy', la: 'Anguilla anguilla', spr: true }).t, /Δεν επιτρέπεται να χτυπηθεί/);
  const cy27 = run({ rg: 'cy', la: 'Anguilla anguilla', dt: '2027-01-01T00:00' }); assert.ok(cy27.warn); assert.match(cy27.t, /: δεν κρατιέται \(κανόνας ΕΕ για τη Μεσόγειο\)\. Αφήνεται αμέσως\./); assert.ok(!/απαγορεύεται η ερασιτεχνική αλιεία/.test(cy27.t), 'Κύπρος 2027 πριν από τη δημοσίευση: μόνο η μόνιμη βάση');
  assert.match(run({ rg: 'cy', la: 'Anguilla anguilla', dt: '2027-01-01T00:00', spr: true }).t, /Να μη χτυπηθεί\./);
  assert.match(run({ rg: 'gr', la: 'Anguilla anguilla', dt: '2027-01-01T00:00' }).t, /ΥΑ 643\/39462\/2013/);
  for (const o of [{ rg: 'other', la: 'Anguilla anguilla' }, { rg: 'cy', la: 'Anguilla rostrata' }, { rg: 'cy', la: 'Conger conger' }, { rg: 'gr', la: 'Muraena helena' }]) assert.deepEqual(run(o), { t: '', warn: false });
  assert.ok(!/[Α-Ωα-ωά-ώ]/.test(run({ rg: 'cy', la: 'Anguilla anguilla', en: true }).t));
});
test('κυνηγός: κρίνεται με την ημερομηνία του ψαριού· κλειστός ως 14/8, ανοιχτός 15/8–31/12 χωρίς προειδοποίηση', () => {
  const la = 'Coryphaena hippurus';
  const jul = run({ rg: 'cy', la, dt: '2026-07-20T09:00' }); assert.ok(jul.warn); assert.match(jul.t, /κλειστός για ερασιτέχνες ως 14\/8 \(κανόνας ΕΕ, Μεσόγειος\)\. Δεν κρατιέται· αν πιάστηκε, αφήνεται αμέσως\./); assert.ok(!/δημοσιευτεί/.test(jul.t));
  assert.match(run({ rg: 'cy', la, dt: '2026-07-20T09:00', spr: true }).t, /Δεν κρατιέται και δεν επιτρέπεται να χτυπηθεί\./);
  assert.ok(run({ rg: 'gr', la, dt: '2026-08-14T23:59' }).warn);
  const aug = run({ rg: 'gr', la, dt: '2026-08-15T00:00' }); assert.equal(aug.warn, false); assert.match(aug.t, /15\/8–31\/12: ως 10 kg ή 5 ψάρια ανά άτομο την ημέρα/); assert.match(aug.t, /Αν εκεί που ψαρεύεις ισχύει αυστηρότερο όριο \(π\.χ\. ανά σκάφος\), ισχύει το αυστηρότερο/); assert.ok(!/όχι ανά σκάφος/.test(aug.t));
  assert.equal(run({ rg: 'cy', la, dt: '2026-12-31T20:00' }).warn, false);
  assert.equal(run({ rg: 'cy', la }).warn, false, 'χωρίς ώρα ψαριού: σήμερα (23/12)');
});
test('κυνηγός 2027: ώσπου να δημοσιευτεί ο κανονισμός, το λέει· παλιά ψάρια (πριν το 2026) και άλλες χώρες χωρίς κείμενο', () => {
  const la = 'Coryphaena hippurus';
  const j27 = run({ rg: 'cy', la, dt: '2027-01-05T08:00' }); assert.ok(j27.warn); assert.match(j27.t, /για το 2027 αναμένεται ξανά κλειστός για ερασιτέχνες ως 14\/8 \(εκκρεμεί η δημοσίευση του κανονισμού της ΕΕ\)\. Να μην κρατηθεί\./);
  assert.equal(run({ rg: 'gr', la, dt: '2027-01-01T00:00' }).t, j27.t); assert.match(run({ rg: 'cy', la, dt: '2027-08-14T23:59' }).t, /αναμένεται ξανά κλειστός/); assert.ok(!/Δεν κρατιέται/.test(j27.t), 'πριν από τη δημοσίευση δεν το λέμε ως ισχύον');
  assert.match(run({ rg: 'cy', la, dt: '2027-09-01T08:00' }).t, /Έλεγξε τον κανονισμό της ΕΕ για το 2027/);
  assert.match(run({ rg: 'gr', la, dt: '2028-03-01T08:00' }).t, /για το 2028 αναμένεται ξανά κλειστός/);
  assert.deepEqual(run({ rg: 'cy', la, dt: '2025-07-01T08:00' }), { t: '', warn: false });
  assert.deepEqual(run({ rg: 'other', la, dt: '2027-01-05T08:00' }), { t: '', warn: false });
  assert.deepEqual(run({ rg: 'cy', la: 'Coryphaena equiselis', dt: '2027-01-05T08:00' }), { t: '', warn: false });
  assert.ok(!/[Α-Ωα-ωά-ώ]/.test(run({ rg: 'cy', la, dt: '2027-01-05T08:00', en: true }).t));
});
test('μπαλάς (P. bogaraveo): καμία απαγόρευση σε Κύπρο / Ελλάδα (ισχύει μόνο στην Αλμποράν)· το χέλι της Λίμνης όπως πριν', () => {
  assert.deepEqual(run({ rg: 'cy', la: 'Pagellus bogaraveo', dt: '2027-01-05T08:00' }), { t: '', warn: false });
  assert.match(BF, /rg==='gr'&&\/\^Anguilla\\b\/\.test\(la\|\|''\)\)\{ t=T\('⚠ Χέλι: απαγορεύεται η ερασιτεχνική αλιεία του όλο τον χρόνο/);
  const lake = BF.indexOf("if(prof==='lake'){"); assert.ok(lake > 0 && lake < a, 'η Λίμνη κρίνεται πρώτη');
});
test('Οδηγός › Νόμοι: η κάρτα ΕΕ έχει χέλι και κυνηγό, με πηγές, και φαίνεται και σε Κύπρο / Ελλάδα· το pack ίδιο με την πηγή', () => {
  const w = {}; new Function('window', R('laws-world.js'))(w); const E = w.ALKYON_LAWS_EU;
  const el = E.i.map(x => x[0]).join('\n'), en = E.i.map(x => x[1]).join('\n');
  assert.match(el, /Χέλι \(Anguilla anguilla\): η ερασιτεχνική αλιεία απαγορεύεται/); assert.match(el, /Κυνηγός \/ λαμπούκα \(Coryphaena hippurus\): για ερασιτέχνες μόνο 15\/8–31\/12, ως 10 kg ή 5 ψάρια ανά άτομο την ημέρα/);
  assert.match(el, /Για το 2027 αναμένεται ο ίδιος κανόνας \(συμφωνία του Συμβουλίου 16\/12\/2026· εκκρεμεί η δημοσίευση\)/); assert.match(el, /άρθρο 120ζ και Παράρτημα XXI/); assert.ok(!/[Α-Ωα-ωά-ώ]/.test(en));
  assert.ok(E.src.some(x => /2026\/266/.test(x[0])) && E.src.some(x => /2023\/2124/.test(x[0])));
  assert.deepEqual(JSON.parse(R('packs/laws-world.json')).eu, JSON.parse(JSON.stringify(E)));
  const G = R('v4/guide-core.js'), i = G.indexOf('function lawLocal(L,c){'), j = G.indexOf('function renderLaw(){');
  assert.match(G.slice(i, j), /if\(window\.ALKYON_LAWS_EU\)\{ const E=window\.ALKYON_LAWS_EU; L\.append\(h\('div',\{class:'laweu'\},lawCard\(/);
});
test('όνομα χωρίς λατινικό (εκτός λίστας ειδών): «Λαμπούκα», «Dolphinfish», «Mahi-mahi», άτονο «Χελι»· με άλλο λατινικό ποτέ από το όνομα', () => {
  for (const nm of ['Λαμπούκα', 'λαμπουκα', 'Dolphinfish', 'Mahi-mahi', 'mahi mahi', 'Dorado', 'Κυνηγος', 'Μανάλι']) assert.match(run({ rg: 'cy', la: '', nm, dt: '2026-07-01T10:00' }).t, /Κυνηγός: κλειστός/, nm);
  for (const nm of ['Χελι', 'χέλι', 'Eel', 'European eel']) assert.match(run({ rg: 'gr', la: '', nm }).t, /Χέλι \(όχι μουγγρί ή σμέρνα\)/, nm);
  for (const nm of ['Μουγγρί', 'Σμέρνα', 'Conger eel', 'Moray eel', 'Sand eel', 'Κυνηγός γοφαριού', 'Χελιδονόψαρο']) assert.deepEqual(run({ rg: 'cy', la: '', nm, dt: '2026-07-01T10:00' }), { t: '', warn: false }, nm);
  assert.deepEqual(run({ rg: 'cy', la: 'Conger conger', nm: 'Χέλι' }), { t: '', warn: false });
});
