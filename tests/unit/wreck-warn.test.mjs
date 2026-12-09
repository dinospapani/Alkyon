// wreck-warn 1.14.218 (Dinos 9/12 09:42): ναυάγια > 10 m δεν είναι ⚠ ούτε συναγερμός πορείας· ναυάγιο χωρίς βάθος μένει ⚠.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const s = fs.readFileSync(new URL('../../v4/shallows.js', import.meta.url), 'utf8');
test('isHaz: ναυάγιο με βάθος > LIM όχι κίνδυνος', () => {
  const m = s.match(/function isHaz\(s\)\{([^}]*)\}/); assert.ok(m);
  const LIM = 10; const isHaz = new Function('LIM', 's', m[1].replace(/^\s*return/, 'return'));
  assert.equal(isHaz(LIM, [0, 0, 35.7, 'w', '']), false); assert.equal(isHaz(LIM, [0, 0, null, 'w', '']), true);
  assert.equal(isHaz(LIM, [0, 0, 8, 'w', '']), true); assert.equal(isHaz(LIM, [0, 0, 30, 'r', '']), true);
});
test('η προειδοποίηση πορείας (hazardCheck) και ο χάρτης φιλτράρουν με isHaz', () => {
  /* dls-data Γ (δηλωμένη αλλαγή test): η λίστα έγινε allShoals() = SH + βράχοι ΤΚΧ· το φίλτρο isHaz μένει ίδιο */
  assert.match(s, /near=allShoals\(\)\.filter\(function\(s2\)\{ return isHaz\(s2\)&&/);
  assert.match(s, /function allShoals\(\)\{[^\n]*SH\|\|\[\]/);
  /* shoal-calm 1.14.234 (δηλωμένη αλλαγή test): ο χάρτης σε βρόχο for (continue αντί για return) και κρύβει και βράχους στη στεριά· το φίλτρο isHaz μένει */
  assert.match(s, /\|\|!isHaz\(s\)\|\|inland\(s\)\) continue;/);
});
