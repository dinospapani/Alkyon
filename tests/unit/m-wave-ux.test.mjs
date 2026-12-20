/* m-wave-ux (Dinos 20/12 05:00 «οκ»): κουτί «⚠ Μόνο σε προφυλαγμένα» στην κύρια κάρτα και σύντομα pills ώρας.
   Ελέγχει τη δομή του κώδικα· η εμφάνιση ελέγχεται με screenshots (360/390, σκούρο/φωτεινό). */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const FV = fs.readFileSync(path.join(ROOT, 'v4/forecast-view.js'), 'utf8');
test('κάρτα: όλη η μέρα «⚠ προφυλαγμένα» → πορτοκαλί κουτί και τίτλος, όχι κόκκινο «Μείνε μέσα»· καταιγίδα/απαγόρευση πρώτα', () => {
  assert.match(FV, /if\(shelOnly&&stay&&!CL\)\{[^\n]*Μόνο προφυλαγμένα νερά/);
  assert.match(FV, /else if\(shelOnly&&!stRed\) card\.append\(h\('div',\{class:'fcasea shel'/);
  assert.doesNotMatch(FV, /shelOnly&&!stay\) card\.append/);
  assert.match(FV, /stRed&&!\(bad\|\|\(stay&&!unkOnly&&!shelOnly\)\)/);
  const i = FV.indexOf("if(CL) card.append(h('div',{class:'fcasea bad'"), j = FV.indexOf("else if(shelOnly&&!stRed)"); assert.ok(i > 0 && j > i, 'η απαγόρευση πρώτη');
});
test('pills ώρας: σύντομο ορατό κείμενο (⚠ Προφυλαγμένα / ⛔ Εκτός), πλήρες στο aria-label', () => {
  assert.match(FV, /class:'fcapill shel',title:shelTxt\(q,fc\)\.slice\(2\),'aria-label':shelTxt\(q,fc\)\.slice\(2\)\},h\('span',\{'aria-hidden':'true',text:'⚠ '\+T\('Προφυλαγμένα'/);
  assert.match(FV, /class:'fcapill ov',title:T\('Εκτός των ορίων σου'[^\n]*text:'⛔ '\+T\('Εκτός','Over'\)/);
});
test('στενή οθόνη (≤ 370 px): το «· τώρα» κρύβεται μόνο δίπλα σε pill «⚠ Προφυλαγμένα», ώστε να χωρά', () => {
  const css = fs.readFileSync(path.join(ROOT, 'v4/refine.css'), 'utf8');
  assert.match(FV, /h\('span',\{class:'fcah1t',text:' · '\+tag\}\)/);
  assert.match(css, /@media \(max-width:370px\)\{[^\n]*\.fca \.fcah1:has\(\.fcapill\.shel\) \.fcah1t\{display:none\}/);
});
