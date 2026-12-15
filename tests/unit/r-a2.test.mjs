/* r-a2 (Dinos 15/12/2026 22:20 «Ναι», μετά από έλεγχο agents + ChatGPT): σειρά καρτών ΚΥ/ΕΛ όπως τα πακέτα, γλυκά νερά Ελλάδας, χέλι,
   ψαροντούφεκο ΕΕ (αυγή–σούρουπο, όχι φιάλη), Ελλάδα όχι τον Μάιο, αγγλικά χωρίς ελληνικές λέξεις, κοκκινοφτέρα = rudd. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const BF = R('v4/bite-form.js');

test('σειρά καρτών = πακέτα περιοχής (CY σκάφος/ακτή, GR ακτή)· GR σκάφος όπως πριν', () => {
  const m = BF.match(/var MORD=(\{.*?\});/); assert.ok(m); const MORD = Function('return ' + m[1])();
  const cards = c => Object.fromEntries(Object.entries(JSON.parse(R('packs/region/' + c + '.json')).cards).map(([k, v]) => [k, v.map(x => x.card)]));
  const cy = cards('CY'), gr = cards('GR');
  assert.deepEqual(MORD.cy.boat, cy.boat); assert.deepEqual(MORD.cy.shore, cy.shore); assert.deepEqual(MORD.gr.shore, gr.shore);
  assert.equal(MORD.gr.boat, undefined);
  assert.match(BF, /function methList\(\)\{ var L=methOrd\(METH\[prof\]\|\|METH\.boat\);/);
});
test('Ελλάδα γλυκά νερά (ΠΔ 373/1985): ακτή, 2 kg ή 3 ψάρια ανεξαρτήτως βάρους· χέλι όλο τον χρόνο (ΥΑ 643/39462/2013)', () => {
  assert.match(BF, /μόνο από την ακτή, χωρίς σκάφος· έως 2 kg ή έως 3 ψάρια ανά 24 ώρες, ανεξαρτήτως βάρους/);
  assert.match(BF, /up to 2 kg or up to 3 fish per 24 hours, regardless of weight/);
  assert.match(BF, /rg==='gr'&&\/\^Anguilla\\b\/\.test\(la\|\|''\)\)\{ t=T\('⚠ Χέλι: απαγορεύεται η ερασιτεχνική αλιεία του όλο τον χρόνο/);
  assert.match(BF, /ΥΑ 643\/39462\/2013/);
});
test('ψαροντούφεκο: ΕΕ-27, «Δεν επιτρέπεται αυτή την ώρα» (αυγή–σούρουπο, Καν. 2019/1241 άρθ. 7), Ελλάδα Μάιος· γραμμή νόμου για τις άλλες χώρες ΕΕ', () => {
  const eu = BF.match(/var EU27=\/\^\(([a-z|]+)\)\$\//)[1].split('|'); assert.equal(eu.length, 27); for (const c of ['cy', 'gr', 'it', 'es', 'fr', 'hr', 'mt']) assert.ok(eu.includes(c));
  assert.ok(!eu.includes('gb') && !eu.includes('tr') && !eu.includes('no'));
  assert.match(BF, /Δεν επιτρέπεται αυτή την ώρα: στην ΕΕ το ψαροντούφεκο επιτρέπεται μόνο από την αυγή ως το σούρουπο και χωρίς φιάλη \(Καν\. \(ΕΕ\) 2019\/1241, άρθ\. 7\)/);
  assert.match(BF, /if\(cc==='gr'&&mo===5\)/); assert.match(BF, /if\(spr\)\{ var sw=spearWhen\(\);/);
  assert.match(BF, /EU: only without breathing apparatus, from dawn to dusk \(Reg\. \(EU\) 2019\/1241, art\. 7\)/);
});
test('αγγλικά χωρίς ελληνικές λέξεις στις τεχνικές/αρματωσιές· οι αποθηκευμένες ελληνικές τιμές ίδιες', () => {
  for (const f of ['v4/bite-form.js', 'v4/common.js']) {
    const s = R(f);
    for (const w of ['(zoka)', '(salagkia)', '(prakarola)', '(fylakas)', '(apiko)', '(petachtari)', 'Kontofylakas', "'Fylakas", 'salagkia, drag-line']) assert.ok(!s.includes(w), f + ': ' + w);
  }
  for (const v of ["['Σαλαγκιά','Octopus drag lure']", "['Απίκο','Pole, no reel']", "['Ζόκα','Baited jig head']", "['Κοντοφύλακας','Short-leader sinker rig']"]) assert.ok(BF.includes(v), v);
});
test('κοκκινοφτέρα = rudd (όχι roach) σε φόρμα, χάρτη φραγμάτων, νόμους, πακέτα· ο κανόνας επιστροφής ίδιος (Rutilus μένει μέχρι επίσημο έλεγχο)', () => {
  for (const f of ['v4/bite-form.js', 'v4/map-view.js', 'laws-local.js', 'i18n-en.js', 'packs/laws2-CY.json', 'packs/laws-local.json']) assert.ok(!/\broach\b/.test(R(f)), f);
  assert.match(BF, /eel and rudd must be released/);
  assert.match(BF, /LKREL=\/\^\(Cyprinus\|Micropterus\|Anguilla\|Rutilus\|Scardinius\)\\b\//);
});
