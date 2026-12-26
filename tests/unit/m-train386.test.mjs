// train-386: (α) καταιγίδα ως 40 km ⇒ ποτέ «✓» / «Νύχτα · μέσα στα όρια», και το «✕» μένει «✕»· (β) το βέλος του σταυρού γυρίζει με τον χάρτη
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { ROOT } from './harness.mjs';
const top = fs.readFileSync(path.join(ROOT, 'v4/wxtop.js'), 'utf8'), pill = fs.readFileSync(path.join(ROOT, 'v4/wxpill.js'), 'utf8');
const src = top.match(/^function gSt\(s,ms\)\{.*$/m)[0];
const g = (f, sd) => new Function('A', 'unc', 'tlPt', 'fcAt', src.replace(/\/\*.*?\*\//g, '') + ';return gSt')({ x: { kind: 'rain' } }, () => ({ stormDay: !!sd, d: 1 }), () => f, () => f)({ pt: 1 }, 5);
test('κεραυνός πάνω στο σημείο ή ως 40 km ανεβάζει την ώρα· μακριά, άγνωστο ή μέρες 5–7 όχι', () => {
  assert.equal(g({ t: [5], c: [95], n: [false] }), true); assert.equal(g({ t: [5], c: [3], n: [true] }), true); assert.equal(g({ t: [5], c: [null], n: [true] }), true);
  assert.equal(g({ t: [5], c: [3], n: [false] }), false); assert.equal(g({ t: [6], c: [95], n: [true] }), false); assert.equal(g({ t: [5], c: [3], n: [true] }, true), false); });
test('το «✕» κρίνεται πριν από την κοντινή καταιγίδα, η νύχτα μετά', () => {
  const c = top.slice(top.indexOf("return {k:'wave',lv:2}") - 400, top.indexOf("return {k:'night',lv:1}") + 40); assert.ok(c.indexOf('lv:2') < c.indexOf('gSt(') && c.indexOf('gSt(') < c.indexOf("k:'night'")); });
test('βέλος σταυρού: μοίρες μείον B.mapRot()', () => {
  const a = pill.match(/^function arrow\(deg\)\{.*$/m)[0]; const f = rot => new Function('B', a + ';return arrow')({ mapRot: () => rot, arrowSvg: d => String(d) });
  assert.match(f(0)(90), />90</); assert.match(f(-90)(90), />180</); assert.match(f(-180)(270), />90</); assert.equal(f(0)(null), ''); });
