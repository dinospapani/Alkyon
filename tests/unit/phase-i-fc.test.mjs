// phase-i-fc 1.14.199 (Φάση I Πρόγνωση, Dinos 8/12 09:39 «Ναι» στα 1–3): «Γιατί» ορατό · Δείκτης/Βεβαιότητα σε μία σειρά · «Θα βγω» πάνω σε άλλη μέρα · «Επόμενη καλή μέρα» και σε άλλη κακή μέρα
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const R = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const F = R('v4/forecast-view.js'), C = R('v4/refine.css');
test('«Γιατί» με τον ίδιο κανόνα της Αρχικής (explainHour, 3 παράγοντες ≥ 2, όχι για ώρα που πέρασε)· κανένας βαθμός δεν αλλάζει', () => {
  assert.match(F, /function simpleWhy\(o\)/);
  assert.match(F, /Math\.abs\(x\.d\)>=2; \}\)\.slice\(0,3\)/);
  assert.match(F, /if\(day\.date===o\.td&&pk\.hr<nowHr\(\)\) return null;/);
  assert.doesNotMatch(F.slice(F.indexOf('function simpleWhy'), F.indexOf('function simplify')), /\.(score|best|bite)\s*=[^=]/);
});
test('«Επόμενη καλή μέρα» σε άλλη μέρα που δεν αξίζει: ίδιος κανόνας με το Σήμερα (μετά από αυτή, ασφαλής, ≥ 60)', () => {
  assert.match(F, /if\(!o\.isToday&&!hero\.querySelector\('\.next'\)&&\(!o\.d\.safe\|\|o\.d\.best<50\)\)/);
  assert.match(F, /x\.date>o\.d\.date&&x\.safe&&x\.best>=60/);
});
test('«Θα βγω αυτή τη μέρα» πάνω μόνο σε μέρα που δεν είναι σήμερα (σήμερα στα «Περισσότερα»)', () => {
  assert.match(F, /var pb=!o\.isToday&&o\.d\.date>=o\.td\?mh\.querySelector\('\.planbtn'\):null;/);
});
test('design lock: χωρίς νέες μεταβλητές σχεδίου ή backdrop-filter στα νέα CSS', () => {
  const blk = C.slice(C.indexOf('phase-i-fc 1.14.199'));
  assert.ok(blk.length > 0);
  assert.doesNotMatch(blk, /--[a-z0-9-]+\s*:/);
  assert.doesNotMatch(blk, /backdrop-filter/);
});
