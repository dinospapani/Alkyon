// m-tk-p2var (Dinos 24/12 09:08 «Ναι για παραλλαγή»): στο φύλλο «＋ Άλλο χρώμα», όταν όλα είναι «?»,
// το κουμπί γράφει «Αποθήκευση · n παραλλαγές» (όχι «κομμάτια»), γιατί δεν είναι τεμάχια.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../v4/tackle-view.js', import.meta.url), 'utf8');
const svP = (src.match(/function svP\(\)\{[^\n]*/) || [''])[0];
test('svP: «παραλλαγή / παραλλαγές» όταν όλα είναι «?»', () => {
  assert.match(svP, /T\('παραλλαγή','variant'\):T\('παραλλαγές','variants'\)/);
});
test('svP: δεν γράφει πια «κομμάτι / κομμάτια» στο κουμπί', () => {
  assert.doesNotMatch(svP, /'κομμάτια?'/);
});
test('svP: τεμάχια μένουν όταν υπάρχει μέτρηση', () => {
  assert.match(svP, /T\('τεμάχιο','piece'\):T\('τεμάχια','pieces'\)/);
});
