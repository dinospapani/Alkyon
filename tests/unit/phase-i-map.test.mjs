// phase-i-map 1.14.200 (Φάση I Καλύτερα σημεία, Dinos 8/12 10:31 «Ναι και στα 2»): απάντηση πρώτα, φίλτρα σε «Αναζήτηση» κάτω από τη λίστα, γραμμή «τι σημαίνει»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const R = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const S = R('v4/bestspot.js'), C = R('v4/refine.css');
test('η λίστα πριν από τα φίλτρα· τα φίλτρα μέσα στο details.bsflt', () => {
  assert.match(S, /body\.append\(list,fl\);/);
  assert.match(S, /var fl=h\('details',\{class:'bsflt'\}\)/);
});
test('ο βαθμός τόπου και η σειρά δεν αλλάζουν (score/pick ίδια)', () => {
  const sum = S.slice(S.indexOf('function summary('), S.indexOf('function keep('));
  assert.doesNotMatch(sum, /\.score\s*=[^=]|pick\(/);
});
test('design lock: χωρίς μεταβλητές σχεδίου ή backdrop-filter', () => {
  const blk = C.slice(C.indexOf('phase-i-map 1.14.200'));
  assert.ok(blk.length > 0); assert.doesNotMatch(blk, /--[a-z0-9-]+\s*:/); assert.doesNotMatch(blk, /backdrop-filter/);
});
