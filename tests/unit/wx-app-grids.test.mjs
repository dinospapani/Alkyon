/* wx-app-grids (6/12/2026, 1.14.164): θερμοκρασία νερού σε σταθερό πλέγμα· κάρτα «Κλήσεις καιρού σήμερα»· ο Έλεγχος συστήματος δεν παίρνει από μνήμη. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
test('SST bounds snap to a fixed grid (like rain) → same request for the same sea', () => {
  const X = SRC('v4/wxfx.js'); assert.match(X, /var qd=Math\.max\(0\.25,Math\.pow\(2,Math\.ceil\(Math\.log\(Math\.max\(n-s,e-w\)\/8\)\/Math\.LN2\)\)\); s=Math\.max\(-80,Math\.floor\(s\/qd\)\*qd\);/);
  const snap = (s, n, w, e) => { const qd = Math.max(0.25, Math.pow(2, Math.ceil(Math.log(Math.max(n - s, e - w) / 8) / Math.LN2))); return [Math.floor(s / qd) * qd, Math.ceil(n / qd) * qd, Math.floor(w / qd) * qd, Math.ceil(e / qd) * qd]; };
  assert.deepEqual(snap(34.31, 35.42, 32.08, 34.11), snap(34.36, 35.49, 32.12, 34.2));
});
test('System check: real network for weather/sea (no-store), weather-calls card from AlkyonWx.stats', () => {
  const S = SRC('v4/syscheck.js'); assert.equal((S.match(/,\{cache:'no-store'\}\)\.then\(function\(r\)\{ return r\.ok\?R\('ok'/g) || []).length, 2);
  assert.match(S, /h\('section',\{class:'card wxstat'\},h\('h2',\{text:T\('Κλήσεις καιρού σήμερα','Weather calls today'\)\}\)/);
  assert.match(SRC('v4/wxsrc.js'), /c=\(init&&init\.cache==='no-store'\)\?null:mem\.get\(n\.key\);/);
});
test('What’s new 1.14.164 + version', () => {
  assert.match(SRC('v4/help.js'), /\['1\.14\.164',\[T\('Χάρτης › Θερμοκρασία νερού: η περιοχή που φορτώνεται «κουμπώνει»/);
  const v = SRC('version.js').match(/ALKYON_VERSION='([\d.]+)'/)[1]; assert.ok(SRC('v4/sw.js').includes("'alkyon4-" + v + "'"));
});
