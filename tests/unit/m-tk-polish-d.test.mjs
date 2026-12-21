// m-tk-polish-d: «Κανένα» στα χρώματα του μοντέλου (Βιβλιοθήκη) + κενό χρώμα δεν πατά το «Άλλο χρώμα…»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const V = readFileSync(new URL('../../v4/tackle-view.js', import.meta.url), 'utf8');
test('model colours (colPick) end with «Other colour…» and «None»', () => {
  assert.match(V, /h\('small',\{text:T\('Άλλο χρώμα…','Other colour…'\)\}\)\)\); row\.append\(noCol\(row,function\(\)\{ libI=mI; upd\(\); \}\)\); \}/);
  assert.match(V, /function colPick\(d\)\{ var cs=colList\(d\), mI=d&&libImg\(d\)\?d\.img:null;/, 'None/Other → model photo, not a colour photo (agent P2)');
  assert.match(V, /onclick:function\(\)\{ coOther=true; libI=mI;/);
});
test('colMine: empty colour does not press the title-less «Other colour…» tile', () => {
  assert.match(V, /function\(y\)\{ return !!c0\.trim\(\)&&!y\.classList\.contains\('tknocol'\)&&y\.title===c0; \}\)\[0\];/);
  assert.match(V, /else if\(c0\.trim\(\)\) coOther=true; \}/);
  assert.match(V, /if\(!co\.__nbL\)\{ co\.__nbL=1; co\.addEventListener\('input'/, 'one listener (agent P3)');
});
test('model colour without a photo → coloured circle, not the code letter (ChatGPT P2)', () => {
  assert.match(V, /var hx=mcHex\(x\.n\); return hx!=='transparent'\?h\('span',\{class:'tkcolsw tkcolsw-c'/);
});
