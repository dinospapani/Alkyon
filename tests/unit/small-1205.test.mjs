// Alkyon · small-1205 (5/12/2026, 1.14.128): το CSS της σελήνης (moon-look) δεν πιάνει το κουμπί «ΨΑΡΕΥΩ» του χάρτη.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('small-1205: κανένας κανόνας με σκέτο «.mph» στο refine.css (μόνο span.mph για τη σελήνη)', () => {
  const css = SRC('v4/refine.css');
  assert.doesNotMatch(css, /(^|[},\s])\.mph[\s{,]/m);
  assert.match(css, /span\.mph\{position:relative;display:inline-block;width:22px;height:22px/);
  assert.match(SRC('v4/forecast-view.js'), /<span class="mph"/);
  assert.match(SRC('v4/map-view.js'), /h\('button',\{type:'button',class:'mph'/);
});
