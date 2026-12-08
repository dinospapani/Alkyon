// hab-admin 1.14.211 (Dinos 8/12 21:50): «Βιότοπος βυθού» μόνο για τον διαχειριστή
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const R = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
test('πύλη διαχειριστή στη στρώση, στο μενού, στο πάτημα και στη βοήθεια', () => {
  const h = R('v4/habitat.js');
  assert.match(h, /B\.portNotes\.isAdmin\(\)/);
  assert.match(h, /on:function\(\)\{ return on&&ok\(\); \}/);
  assert.match(h, /set:function\(v\)\{ if\(v&&!ok\(\)\) return;/);
  assert.match(h, /function tap\(e\)\{ if\(!on\|\|!ok\(\)\|\|/);
  assert.match(h, /var vis=on&&ok\(\)&&/);
  assert.match(R('v4/map-view.js'), /B\.habitat&&\(!B\.habitat\.ok\|\|B\.habitat\.ok\(\)\)\?tile\('hab'/);
  assert.match(R('v4/seamarks.js'), /B\.habitat\.ok&&!B\.habitat\.ok\(\)\)\?T\('Πριν ρίξεις άγκυρα/);
  const hp = R('v4/help.js'); assert.match(hp, /Seabed habitat\/\.test\(it\[0\]\)&&B\.habitat&&B\.habitat\.ok&&!B\.habitat\.ok\(\)\) return;/);
  assert.match(hp, /\['1\.14\.211',\[T\('Χάρτης: η στρώση «Βιότοπος βυθού» αποσύρθηκε προσωρινά\.'/);
});
