/* 5/12/2026 · forecast-simple: απλή Πρόγνωση (εκδοχή A), ρύθμιση Απλή/Πλήρης, ίδιο παράθυρο για Τσίμπημα/Θάλασσα */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const R = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
test('απλή προβολή εξ ορισμού· «Πλήρης» μόνο με τη ρύθμιση', () => {
  const fv = R('v4/forecast-view.js');
  assert.match(fv, /function fcFull\(\)\{ return ls\.get\('alkyon-v4-fcfull',false\)===true; \}/);
  assert.match(fv, /if\(!fcFull\(\)\) simplify\(page,hero,k0,/);
  assert.match(R('v4/profile-view.js'), /alkyon-v4-fcfull/);
});
test('το κουτί «Θάλασσα» κοιτά τις ίδιες ώρες με το «Τσίμπημα»', () => {
  const fv = R('v4/forecast-view.js');
  assert.match(fv, /var bw=bWin, sx=seaState\(bd,winHours\(bd,bw\)\)/);
  assert.match(fv, /function seaState\(d,hs0\)/);
});
test('έκδοση, cache και «Τι νέο» ίδια', () => {
  const v = /ALKYON_VERSION='([\d.]+)'/.exec(R('version.js'))[1];
  assert.equal(/const V = 'alkyon4-([\d.]+)'/.exec(R('v4/sw.js'))[1], v);
  assert.equal(/var NEWS=\[\s*\['([\d.]+)'/.exec(R('v4/help.js'))[1], v);
});
test('moon-times: «Επόμενες καλές ώρες σελήνης» και η σελήνη πάντα στην ώρα του γραφήματος', () => {
  assert.match(R('v4/forecast-view.js'), /Επόμενες καλές ώρες σελήνης/);
  const pc = R('v4/pwchart.js');
  assert.match(pc, /σελήνη: εκτός περιόδου/);
  assert.match(pc, /mq\.good\?T\(' ✓ καλή'/);
});
