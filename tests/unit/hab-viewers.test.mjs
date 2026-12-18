// hab-viewers 1.14.323 (Dinos 18/12 16:35): «Βιότοπος βυθού» για τον διαχειριστή ΚΑΙ τη λίστα hab_viewers (rpc hab_ok)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const R = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
test('η πύλη ρωτά πρώτα το rpc hab_ok και πέφτει στον έλεγχο διαχειριστή αν ο server δεν απαντήσει', () => {
  const h = R('v4/habitat.js');
  assert.match(h, /C\.rest\('rpc\/hab_ok',\{method:'POST'/);
  assert.match(h, /srvOk\(\)\.then\(function\(y\)\{ if\(y===true\|\|y===false\) return y;/);
  assert.match(h, /B\.portNotes\.isAdmin\(\)/);
  assert.match(h, /if\(!C\|\|!C\.session\|\|!C\.session\(\)\|\|!C\.rest\) return Promise\.resolve\(false\);/);
});
test('έκδοση ≥ 1.14.323 (m-fcpoint: δηλωμένη αλλαγή — όχι καρφωμένη έκδοση)', () => {
  const v = /'1\.14\.(\d+)'/.exec(R('version.js'))[1];
  assert.ok(+v >= 323); assert.match(R('v4/sw.js'), new RegExp('alkyon4-1\\.14\\.' + v));
});
