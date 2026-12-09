// lure-all 1.14.212 (Dinos 8/12 22:19): φίλτρο «Όλα · 23» στα είδη τεχνητών
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const R = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
test('φίλτρα ομάδων: «Όλα» προεπιλογή, σύντομα ονόματα, ΕΛ/EN και «Τι νέο»', () => {
  const v = R('v4/tackle-view.js');
  assert.match(v, /class:'chips tkchips'/);
  assert.match(v, /if\(chips\) filt\('all'\);/);
  assert.match(v, /T\('Πετάγματος','Casting'\)/);
  assert.match(R('v4/log.css'), /\.tkchips \.chip\{min-height:44px/);
  const hp = R('v4/help.js'), i = hp.indexOf("['1.14.212'"); assert.ok(i > 0); assert.match(hp.slice(i, i + 600), /All 23/);
});
