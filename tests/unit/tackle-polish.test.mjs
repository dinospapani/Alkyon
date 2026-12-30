/* tackle-polish (5/12/2026, 1.14.137): εικόνες 3D στα πάνω κουτιά του Εξοπλισμού· η γραμμή στατιστικών του σετ δεν κόβεται και δεν πέφτει πάνω στην προειδοποίηση */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('tackle-polish: top category boxes use the 3D kind images (k-*.webp) where they exist, line icon otherwise', () => {
  const V = SRC('v4/tackle-view.js');
/* m-tk-listb (Dinos 29/12 21:32, δηλωμένη αλλαγή): τα κουμπιά κατηγορίας είναι μόνο κείμενο, ώστε να χωρούν όλα χωρίς οριζόντια κύλιση· οι εικόνες μένουν στις γραμμές και στο «Είδος» της φόρμας */
  assert.match(V, /'tkcat ty-'\+t\[0\],t\[1\],cnt\(\{c:t\[0\]\}\)/);
  for (const k of ['set', 'rod', 'reel', 'line', 'leader', 'hook', 'lure']) assert.ok(fs.existsSync(path.join(ROOT, 'img/tk3/k-' + k + '.webp')), 'k-' + k + '.webp');
  const HAS = SRC('v4/tackle-art.js').match(/\/\*@@T3LIST\*\/B\.tkArt\.HAS3D=(\{[^}]*\})/); const has = JSON.parse(HAS[1]);
  for (const k of ['set', 'rod', 'reel', 'line', 'leader', 'hook', 'lure']) assert.equal(has['k-' + k], 1, 'HAS3D k-' + k);
  assert.match(SRC('v4/log.css'), /\.tkcat \.tkci\.k3\{width:44px;height:36px;/);
});
test('tackle-polish: set stats line not clamped to 2 lines (polish.css .li .tx small), warning below it', () => {
  const L = SRC('v4/log.css');
  assert.match(L, /:root \.li \.tx small\.tkperf,:root \.tkcb small\.tkperf\{display:block!important;-webkit-line-clamp:unset!important;overflow:visible!important;max-height:none!important\}/);
  assert.match(L, /:root \.tkx \.tkw2\{display:block;width:fit-content;max-width:100%;margin-top:6px;clear:both\}/);
});
test('tackle-polish: «What\'s new» 1.14.137 ΕΛ/EN', () => {
  const H = SRC('v4/help.js');
  assert.match(H, /\['1\.14\.137',\[T\('Εξοπλισμός: τα πάνω κουτιά/); assert.match(H, /Set card: the «fish · mostly … · best … · ago» line is shown in full/);
});
