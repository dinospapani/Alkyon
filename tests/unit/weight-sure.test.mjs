// weight-sure 1.14.195 (Κ1.7, Dinos 7/12 21:17): «Σίγουρα;» για αφύσικο βάρος/μήκος — λογική του extras.js χωρίς browser
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const X = readFileSync(new URL('../../v4/extras.js', import.meta.url), 'utf8');
const a = X.indexOf('var SZMAX='), b = X.indexOf('B.weightFromLen=function'), c = X.indexOf('\n', b);
const B = {}; new Function('B', X.slice(X.indexOf('var LW='), X.indexOf('B.weightFromLen=function')) + X.slice(a, c + 1) + X.slice(b, c))(B);
test('species limits: 20 kg squid / flying squid asks; normal does not; big pelagics never; unknown → general 60 kg (+30%)', () => {
  assert.ok(B.sizeOdd('Loligo vulgaris', 20, null).kg); assert.ok(B.sizeOdd('Todarodes sagittatus', 20, null).kg);
  assert.equal(B.sizeOdd('Loligo vulgaris', 1.5, 40), null); assert.equal(B.sizeOdd('Thunnus thynnus', 400, 300), null); assert.equal(B.sizeOdd('Xiphias gladius', 300, 400), null);
  assert.ok(B.sizeOdd('Octopus macropus', 20, null)); assert.ok(B.sizeOdd('Unknownus fishus', 90, null)); assert.equal(B.sizeOdd('Unknownus fishus', 70, null), null); assert.equal(B.sizeOdd('', 99, 999), null);
});
test('length: 200 cm dentex asks; length/weight mismatch > 2.5× asks; within range does not', () => {
  assert.ok(B.sizeOdd('Dentex dentex', null, 200).cm); const o = B.sizeOdd('Dentex dentex', 5, 40); assert.ok(o.lw && o.est > 0.7 && o.est < 0.9);
  assert.equal(B.sizeOdd('Dentex dentex', 1.2, 40), null); assert.ok(B.sizeOdd('Dentex dentex', 0.2, 60).lw);
});
test('form: never blocks (same «Ναι, αποθήκευση / Διόρθωση»), per fish when several, skips auto-estimated kg and unchanged old catch; NEWS ΕΛ/EN, version', () => {
  const F = readFileSync(new URL('../../v4/bite-form.js', import.meta.url), 'utf8');
  assert.match(F, /function sizeQ\(name,k,c,auto,e\)/); assert.match(F, /if\(e&&e\.kg===k&&e\.len===c\) return null;/);
  assert.match(F, /per=k>0\?k\/n:null, o=B\.sizeOdd\(la,auto\?null:per,c\)/); assert.match(F, /είναι πολύ πάνω από το συνηθισμένο \(έως ~/); assert.match(F, /is far above the usual \(up to ~/);
  const H = readFileSync(new URL('../../v4/help.js', import.meta.url), 'utf8'); assert.match(H, /\['1\.14\.195',\[T\('Νέο ψάρι: αν το βάρος ή το μήκος/); assert.match(H, /It never stops you\./);
  assert.match(readFileSync(new URL('../../version.js', import.meta.url), 'utf8'), /'1\.14\.(19[5-9]|[2-9]\d\d)'/);
});
