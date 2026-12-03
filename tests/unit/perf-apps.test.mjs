/* perf-apps (§22, 3/12/2026): ταχύτητα χωρίς αλλαγή αποτελέσματος. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('perf-apps: wind particles — settings read once per frame, not once per particle (same drawing)', () => {
  const s = SRC('windmap.js'), i = s.indexOf('function loop(ts){'), body = s.slice(i, s.indexOf('\nfunction moved(', i));
  const loopStart = body.indexOf('for(var i=0;i<parts.length;i++){');
  assert.ok(loopStart > 0);
  const before = body.slice(0, loopStart), inside = body.slice(loopStart);
  assert.match(before, /var sea=seaOn\(\), LWm=window\.AlkyonLandWx\?AlkyonLandWx\(\):'mid';/);
  assert.doesNotMatch(inside, /seaOn\(\)|AlkyonLandWx\(\)|ls\.get|localStorage/, 'nothing slow inside the per-particle loop');
});

test('perf-apps: map markers — clustering unchanged, only markers near the screen are added; refreshed when the map stops', () => {
  const s = SRC('v4/map-view.js');
  assert.match(s, /function cluster\(items,ll\)\{ var out=\[\]; items\.forEach/, 'clustering code untouched');
  assert.equal((s.match(/\.addTo\(into\(g(Spots|Fish)\)\)/g) || []).length, 3, 'spots, spot groups, fish');
  assert.match(s, /bb=map\.getBounds\(\)\.pad\(0\.5\)/);
  assert.match(s, /map\.on\('moveend',function\(\)\{ cull\(\);/);
});

test('perf-apps: startup time recorded locally (never sent) and shown in System check, ΕΛ/EN', () => {
  const sh = SRC('v4/shell.js'), sc = SRC('v4/syscheck.js');
  assert.match(sh, /B\.ls\.set\('alkyon-perf',a\.slice\(-10\)\)/);
  assert.doesNotMatch(sh.slice(sh.indexOf('perf-apps (§22')), /fetch\(|AlkyonErr|sendBeacon/);
  assert.match(sc, /\['speed',T\('Ταχύτητα εκκίνησης','Startup speed'\)/);
  assert.match(SRC('v4/help.js'), /Χάρτης πιο ομαλός/); assert.match(SRC('v4/help.js'), /Smoother map/);
});
