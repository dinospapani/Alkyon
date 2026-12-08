// phase-i-trip 1.14.202 (Φάση I Έξοδος, Dinos 8/12 14:00 «Ναι και στα 2»)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const R = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
test('τα .bform των φύλλων δεν είναι πια περιοχή κύλισης (clip), ώστε τα sticky κουμπιά να κολλούν στο φύλλο', () => {
  const C = R('v4/log.css'), i = C.indexOf('phase-i-trip 1.14.202');
  assert.ok(i > 0); assert.match(C.slice(i), /\.sheet \.bform\{overflow-x:clip;overflow-y:visible\}/);
  assert.ok(C.indexOf('.sheet .bform{min-width:0;overflow-x:hidden}') < i, 'το παλιό hidden μένει πρώτο (εφεδρεία όπου δεν υπάρχει clip)');
});
test('«Έλεγχος πριν βγεις» με λέξεις, ίδιοι αριθμοί', () => {
  const O = R('v4/offline.js');
  assert.match(O, /T\(' από ',' of '\)\+R\.rows\.length\+T\(' εντάξει',' OK'\)/);
  assert.doesNotMatch(O, /ok\+'\/'\+R\.rows\.length/);
});
