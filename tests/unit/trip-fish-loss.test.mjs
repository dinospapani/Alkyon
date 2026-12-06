/* trip-fish-loss (6/12/2026, 1.14.157, Dinos 14:52): 🐟 πάντα (μικρότερο στο ΠΗΓΑΙΝΩ) · «Έχασες εξοπλισμό;» σε κάθε έξοδο, και ψαροντούφεκο. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
test('fish button stays in UNDERWAY mode, smaller (≥ 44 px)', () => {
  const C = SRC('v4/map.css'); assert.ok(!C.includes('body.mapclean.mode-run .fishbtns{display:none!important}'));
  const m = C.match(/body\.mapclean\.mode-run \.fishbtns \.fb\{width:(\d+)px;height:(\d+)px/); assert.ok(m && +m[1] >= 44 && +m[2] >= 44);
});
test('loss question on every trip, spearfishing included; skipped only when a loss was already logged', () => {
  const T = SRC('v4/trip.js'), f = T.slice(T.indexOf('function lossQuestion('), T.indexOf('function zeroQuestion('));
  assert.ok(!/prof\(\)==='spear'\)\)\{ go\(\); return; \}/.test(f)); assert.ok(!/var had=/.test(f));
  assert.match(f, /if\(\(Array\.isArray\(s\.tkLoss\)&&s\.tkLoss\.length\)\|\|!B\.tkLossSheet\)\{ go\(\); return; \}/);
  assert.match(f, /spear\?T\('Έχασες μύτη, καμάκι, σημαδούρα/);
});
test('What’s new 1.14.157 + version', () => {
  assert.match(SRC('v4/help.js'), /\['1\.14\.157',\[T\('Χάρτης σε έξοδο: το πράσινο 🐟 φαίνεται πάντα/);
  const v = SRC('version.js').match(/ALKYON_VERSION='([\d.]+)'/)[1]; assert.ok(SRC('v4/sw.js').includes("'alkyon4-" + v + "'"));
});
