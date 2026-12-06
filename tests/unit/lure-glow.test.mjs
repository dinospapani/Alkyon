/* lure-glow (6/12/2026, 1.14.149, παρτίδα σημείο 7): εικόνες τεχνητών/αξεσουάρ. Ο έλεγχος στον browser (μάσκες, εικονοστοιχεία): tests/run.py «1.14.120 … εικόνες 3D». */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const TA = SRC('v4/tackle-art.js'), CSS = SRC('v4/log.css');
const ver = s => s.split('.').map(Number), atLeast = (v, w) => { const a = ver(v), b = ver(w); for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i]; return true; };
const ctx = vm.createContext({ window: {} }); ctx.window.window = ctx.window; vm.runInContext(TA, ctx);
const A = ctx.window.AK.tkArt3d;
test('lure-glow: same back/belly colour → class «same»; different colours → as before', () => {
  assert.match(A('lure', 'minnow', ['glow', 'glow']), /class="tk3 glow same"/);
  assert.match(A('lure', 'jig', ['pink', 'pink']), /class="tk3 same"/);
  assert.match(A('lure', 'jig', ['#123456', '#123456']), /class="tk3 same"/);
  assert.doesNotMatch(A('lure', 'minnow', ['pink', 'silver']), /same/);
  assert.doesNotMatch(A('lure', 'minnow', ['pink']), /same/, 'one colour: the belly is a lighter shade, not the same');
  assert.match(A('lure', 'soft', ['glow']), /class="tk3 glow"/, 'the 1.14.120 glow class stays');
});
test('lure-glow: .same layers use the union of the back and belly masks', () => {
  assert.match(CSS, /\.tk3\.same i,\.tk3\.same i\+i\{-webkit-mask:var\(--m\) 0 0\/200% 100% no-repeat,var\(--m\) 100% 0\/200% 100% no-repeat;mask:var\(--m\) 0 0\/200% 100% no-repeat,var\(--m\) 100% 0\/200% 100% no-repeat\}/);
});
test('lure-glow: images fixed with the recorded tool (glow beads solid, LED without halo)', () => {
  assert.ok(fs.existsSync(path.join(ROOT, 'tools/tackle-art/fix-acc-1149.py')));
  for (const f of ['g-acc-beads.webp', 'g-acc-led.webp']) assert.ok(fs.statSync(path.join(ROOT, 'img/tk3', f)).size > 3000, f);
});
test('lure-glow: «What\'s new» 1.14.149 ΕΛ/EN + How it works, version', () => {
  const H = SRC('v4/help.js'); assert.match(H, /\['1\.14\.149',\[T\('Εικόνες εξοπλισμού: χωρίς αχνή γραμμή στη μέση/); assert.match(H, /Tackle pictures: no faint line in the middle/);
  assert.match(H, /Tackle › lure pictures: when back and belly have the same colour/);
  const v = SRC('version.js').match(/ALKYON_VERSION='([\d.]+)'/)[1]; assert.ok(atLeast(v, '1.14.149'), v); assert.ok(SRC('v4/sw.js').includes("'alkyon4-" + v + "'"));
});
