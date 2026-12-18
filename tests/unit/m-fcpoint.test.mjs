/* m-fcpoint + m-zone-details (Dinos 17/12/2026 20:07 «Ναι»): «Σημείο πρόγνωσης» ως κλειδί, ετικέτα με τοπωνύμιο ΤΚΧ, ζώνες χωρίς ετικέτα ημερομηνίας, «ριπές N <μονάδα>». */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const R = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
test('κλειδί fcpoint: μετατροπή σε κάθε άνοιγμα (όχι σημαία μία φορά), «Σημείο πρόγνωσης» για server/παλιές εκδόσεις', () => {
  const F = R('v4/forecast-view.js');
  assert.match(F, /B\.fcpIs=function/); assert.match(F, /function fcpMig\(\)[\s\S]{0,300}p\.kind='fcpoint'; p\.name='Σημείο πρόγνωσης'/); assert.match(F, /\nfcpMig\(\);/);
  assert.doesNotMatch(F, /fcpMig[\s\S]{0,200}alkyon-mpfix/);
});
test('ετικέτα: «Πρόγνωση · <τοπωνύμιο ≤ 1 km>» αλλιώς «Σημείο πρόγνωσης», στη γλώσσα του UI', () => {
  const F = R('v4/forecast-view.js'), D = R('v4/dlsnames.js');
  assert.match(F, /T\('Πρόγνωση · ','Forecast · '\)\+n\.name:T\('Σημείο πρόγνωσης','Forecast point'\)/);
  assert.match(D, /near:function\(lat,lon,km\)[\s\S]{0,600}name:EN&&best\[1\]\?best\[1\]:best\[0\]/);
});
test('ζώνες: καμία ετικέτα ημερομηνίας πάνω στον χάρτη, περίοδος στο φύλλο', () => {
  const M = R('v4/map-view.js');
  assert.doesNotMatch(M, /bindTooltip\(T\('Από ','From '\)\+zDate/); assert.match(M, /B\.zonePeriod&&st\.k!=='off'\?B\.zonePeriod\(z\)/);
  assert.match(R('v4/zone-rules.js'), /B\.zonePeriod=function/);
});
test('ριπές με μονάδα στην πάνω μπάρα (κανόνας 17/12)', () => {
  assert.match(R('v4/map-view.js'), /T\('ριπές ','gusts '\)\+cxWind\(r\[2\]\)/);
  assert.doesNotMatch(R('v4/wxtop.js'), /T\('ριπές ','gusts '\)\+windNum\(/);
});
