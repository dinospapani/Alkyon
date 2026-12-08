// small-1208 1.14.207 (Dinos 8/12 18:18 «Ναι ξεκίνα»)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const R = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
test('τεχνητά έναρξης εξόδου: keep() και κράτημα στο typeParts', () => {
  assert.match(R('v4/lure.js'), /keep:function\(ids\)\{ if\(!ids\) return; box=ids\.filter/);
  const t = R('v4/trip.js');
  assert.match(t, /function typeParts\(\)\{ if\(lb&&lb\.box\) keepBox=lb\.box\(\);/);
  assert.match(t, /if\(keepBox&&lb&&lb\.keep\)\{ lb\.keep\(keepBox\);/);
});
test('🎯 με --safe-b, έκδοση και «Τι νέο» ΕΛ/EN', () => {
  assert.match(R('v4/map.css'), /\.bsPill\{position:fixed;left:50%;transform:translateX\(-50%\);bottom:calc\(var\(--safe-b,0px\) \+ 104px\)/);
  const hp = R('v4/help.js'), i = hp.indexOf("['1.14.207'"); assert.ok(i > 0);
  assert.match(hp.slice(i, i + 600), /Trip start/);
});
