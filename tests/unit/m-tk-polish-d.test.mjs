// m-tk-polish-d: «Κανένα» στα χρώματα του μοντέλου (Βιβλιοθήκη) + κενό χρώμα δεν πατά το «Άλλο χρώμα…»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const V = readFileSync(new URL('../../v4/tackle-view.js', import.meta.url), 'utf8');
test('model colours (colPick) end with «Other colour…» and «None»', () => {
  assert.match(V, /h\('small',\{text:T\('Άλλο χρώμα…','Other colour…'\)\}\)\)\); row\.append\(noCol\(row\)\); \}/);
});
test('colMine: empty colour does not press the title-less «Other colour…» tile', () => {
  assert.match(V, /function\(y\)\{ return !!c0&&y\.title===c0; \}\)\[0\];/);
});
