// m-tk-polish-e: σειρά Tab στα γενικά χρώματα + πιο χαμηλά πλακίδια «Χρώματα του μοντέλου» στα 360 px
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const V = readFileSync(new URL('../../v4/tackle-view.js', import.meta.url), 'utf8');
const CSS = readFileSync(new URL('../../v4/log.css', import.meta.url), 'utf8');
const gen = V.slice(V.indexOf('function genCols(){'), V.indexOf('function noCol('));
test('general colours: «Other…» and «None» come first in the DOM (Tab follows what you see)', () => {
  assert.match(gen, /row\.append\(ox,noCol\(row\)\); cl\.forEach\(function\(b\)\{ row\.append\(b\); \}\);/);
  assert.match(gen, /cl\.push\(b\); \}\);/, 'colour tiles are collected');
  assert.ok(!/row\.append\(b\); \}\);/.test(gen.split('cl.forEach')[0]), 'colour tiles are not appended before Other/None (agent P3)');
  assert.ok(!/row\.lastChild/.test(gen), 'Other is pressed by reference, not by position');
  assert.match(gen, /if\(c0&&!hit\)\{ coOther=true; ox\.setAttribute\('aria-pressed','true'\); \}/);
});
test('general colours: noCol is created after coOther is known (pressed state right)', () => {
  assert.ok(gen.indexOf('if(c0&&!hit)') < gen.indexOf('noCol(row)'));
});
test('model colours at ≤379 px: lower tiles, name clamps to 2 lines, general row and palette untouched', () => {
  const m = CSS.slice(CSS.indexOf('/* m-tk-polish-e'));
  assert.match(m, /@media \(max-width:379px\)\{/);
  assert.match(m, /\.tkcolg:not\(\.tkcolgen\) \.tkcol img,\.tkcolg:not\(\.tkcolgen\) \.tkcol \.tkcolsw:not\(\.tkcolsw-c\)\{width:auto;max-width:100%;height:60px;aspect-ratio:1\/1\}/);
  assert.match(m, /-webkit-line-clamp:2/);
  assert.match(m, /\.tkcol small\{min-height:0/);
  assert.ok(!/tkmcpal/.test(m), 'palette in the multi-colour sheet not affected');
});
