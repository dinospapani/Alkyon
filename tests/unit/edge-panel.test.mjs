/* B6 (1.14.118): πλαϊνό μενού. Δεν πιάνει σύρσιμο από την άκρη της οθόνης (χειρονομία «Πίσω» του Android / σύρσιμο χάρτη), μόνο από τη λαβή·
   δεν γράφει στο ιστορικό (θα μπέρδευε το «πίσω» των φύλλων)· κλείνει από τις Ρυθμίσεις. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
test('μόνο η λαβή ακούει (pointer), όχι το document/body ή touchstart στην άκρη· χωρίς pushState', () => {
  const s = rd('v4/edge.js');
  assert.ok(!/document\.addEventListener\('(touchstart|pointerdown|touchmove)/.test(s) && !/window\.addEventListener\('(touchstart|pointerdown)/.test(s));
  assert.ok(s.includes("tab.addEventListener('pointerdown'") && !/pushState|history\.back/.test(s));
  assert.ok(s.includes("ls.get(KEY,true)!==false"), 'ανοιχτό εξ ορισμού, κλείνει από τη ρύθμιση');
});
test('φορτώνεται στην εφαρμογή και στο offline, ρύθμιση στο Προφίλ', () => {
  assert.ok(rd('v4/index.html').includes('<script src="edge.js"></script>') && rd('v4/sw.js').includes("'edge.js'"));
  assert.ok(rd('v4/profile-view.js').includes("row('edge',T('Πλαϊνό μενού','Side menu')"));
  assert.ok(/\.edgetab\{[^}]*z-index:49/.test(rd('v4/app.css')), 'κάτω από φύλλα και κάτω μπάρα');
});
