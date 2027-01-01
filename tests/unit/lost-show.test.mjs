/* lost-show (2/12/2026): τα χαμένα τσιμπήματα (και από το ρολόι) φαίνονται μέσα στην έξοδο: χρονολόγιο, χάρτης, δικό τους εικονίδιο. Τα «Ψάρια» της εξόδου δεν τα μετρούν. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('lost-show: tripAll = fish + lost (no pests, no deleted), sorted by time', () => {
  const s = SRC('v4/log-view.js');
  assert.match(s, /function tripAll\(t\)\{ return S\(\)\.bites\(\)\.concat\(S\(\)\.misses\(\)\)\.filter\(function\(b\)\{ return !b\.deleted&&/);
  assert.match(s, /\.sort\(function\(a,b\)\{ return \(a\.tq==='none'\)-\(b\.tq==='none'\)\|\|ms\(a\)-ms\(b\); \}\); \}/);   /* m-past-fish: όσα έχουν άγνωστη ώρα πάνε τελευταία */
});
test('lost-show: trip detail timeline + map use tripAll; Catches and technique count only fish', () => {
  const s = SRC('v4/log-view.js'), d = s.slice(s.indexOf('function tripDetail('));
  assert.match(d, /var bs=tripAll\(t\), bf=bs\.filter\(function\(b\)\{ return !b\.miss; \}\);/);
  assert.match(d, /\[T\('Ψάρια','Catches'\),String\(B\.tripFish\.count\(t\)\)\]/);
  assert.match(d, /\[t\.tech\]\.concat\(bf\.map\(/);
  assert.match(d, /miniMap\(t,bs,mw/);
  assert.match(d, /class:'li fishrow'\+\(b\.miss\?' miss':''\)/);
  assert.match(d, /b\.miss\?T\('Χαμένο τσίμπημα','Lost bite'\)/);
  assert.match(d, /b0\.miss\?'tl-miss'/);
  assert.match(s, /var bs=tripAll\(t\), sp=\{\}; bs\.forEach\(function\(b\)\{ if\(b\.species&&!b\.miss\)/);
});
test('lost-show: lost bite thumbnail has its own look (red ✕), map paints lost red', () => {
  const s = SRC('v4/log-view.js'), c = SRC('v4/log.css');
  assert.match(s, /if\(b\.miss&&!b\.photo\)\{ w\.classList\.add\('thmiss'\);/);
  assert.match(c, /\.th\.thmiss\{[^}]*color:var\(--poor\)/);
  assert.match(s, /g\.fillStyle=b\.miss\?'#F06A55'/);
});
