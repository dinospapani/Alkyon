// small2-1208 1.14.209 (Dinos 8/12 20:18)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const R = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
test('Κ1.32: έλεγχος πριν βγεις ανά τύπο', () => {
  const o = R('v4/offline.js');
  assert.match(o, /function precheck\(prof\)\{/);
  assert.match(o, /if\(prof!=='boat'\) rows=rows\.filter\(function\(r\)\{ return r\.k!=='depth'; \}\); if\(prof==='lake'\) rows=rows\.filter\(function\(r\)\{ return r\.k!=='rules'; \}\);/);
  assert.match(o, /b\.refresh=paint;/);
  assert.match(R('v4/trip.js'), /precheckLink\(function\(\)\{ return tProf; \},\{compact:true\}\)/ /* m-tripstart β2 (δηλωμένη αλλαγή test) */);
});
test('Κ1.27δ: λεπτή κλίμακα πίεσης (0,5 / 1,5 / 3,5)', () => {
  const l = R('v4/log-view.js');
  assert.match(l, /k=a<0\.5\?'st':\(d<0\?'f':'r'\)\+\(a<=1\.5\?'l':a<=3\.5\?'m':'s'\)/);
  const hp = R('v4/help.js'), i = hp.indexOf("['1.14.209'"); assert.ok(i > 0); assert.match(hp.slice(i, i + 900), /Pre-departure check/);
});
