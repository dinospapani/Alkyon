// m-fcd-species (C3, 1.14.304, Dinos 17/12 04:19 «Ναι»): κάρτα ανά είδος, ένα χρώμα ανά βαθμό με λέξη, μπάρα χρόνου, «Πάτου (δόλωμα)»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const R = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const fn = (src, name) => { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name); let d = 0, j = src.indexOf('{', i); for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}') { d--; if (!d) break; } } return src.slice(i, j + 1); };
const M = R('v4/forecast-more.js'), C = R('v4/refine.css');
const ctx = { EN: false, T: a => a, String }; vm.runInNewContext([fn(M, 'lvlK'), fn(M, 'lvlShort'), fn(M, 'techShort'), fn(M, 'techLong')].join('\n'), ctx);

test('βαθμός: μία λέξη (Καλές/Μέτριες/Λίγες) με τα ίδια όρια (0,75 / 0,45)', () => {
  assert.equal(ctx.lvlShort(1), 'Καλές'); assert.equal(ctx.lvlShort(0.75), 'Καλές'); assert.equal(ctx.lvlShort(0.6), 'Μέτριες'); assert.equal(ctx.lvlShort(0.45), 'Μέτριες'); assert.equal(ctx.lvlShort(0.2), 'Λίγες');
});
test('ένα χρώμα ανά βαθμό = τα χρώματα του Δείκτη, σε κάρτα, υπόμνημα, μπάρα χρόνου και «Προτεινόμενη τεχνική»', () => {
  for (const [k, v] of [[2, 'idx-high'], [1, 'idx-mid']]) assert.match(C, new RegExp('\\.sph \\.splv\\.lv' + k + ',\\.spleg \\.k\\.lv' + k + '\\{background:var\\(--' + v + '\\)'));
  assert.match(C, /\.sptl i\.lv2\{background:var\(--idx-high\)\}\.sptl i\.lv1\{background:var\(--idx-mid\)\}\.sptl i\.lv0\{background:var\(--idx-low\)\}/);
  assert.match(C, /\.bar\.lv2 \.bt i\{background:var\(--idx-high\)\}/);
});
test('«Βυθού» → «Πάτου (δόλωμα)» στην κάρτα, «Ψάρεμα πάτου (με δόλωμα)» στο άνοιγμα· EN ίδιο', () => {
  assert.equal(ctx.techShort('Βυθού με δόλωμα'), 'Πάτου (δόλωμα)'); assert.equal(ctx.techShort('Βυθού'), 'Πάτου'); assert.equal(ctx.techShort('Βυθού από στεριά'), 'Πάτου από στεριά'); assert.equal(ctx.techShort('Spinning'), 'Spinning');
  assert.equal(ctx.techLong('Βυθού με δόλωμα'), 'Ψάρεμα πάτου (με δόλωμα)'); assert.equal(ctx.techLong('Βυθού'), 'Ψάρεμα πάτου');
  const en = { EN: true, T: (a, b) => b, String }; vm.runInNewContext(fn(M, 'techShort'), en); assert.equal(en.techShort('Bottom fishing'), 'Bottom fishing');
});
test('κάρτα: μπάρα χρόνου 00–24 στον ίδιο άξονα (διάστημα spanFor, και πέρα από τα μεσάνυχτα), «τώρα» μόνο σήμερα, TalkBack με την πλήρη φράση', () => {
  assert.match(M, /if\(sp\)\{ var a=sp\.s, b2=sp\.e\+1; if\(b2<=a\) b2\+=24;/);
  assert.match(M, /if\(sel\.di===0\) tl\.append\(h\('b',\{class:'now'/);
  assert.match(M, /var aria=r\.name\+', '\+T\('σχετική δραστηριότητα: ','relative activity: '\)\+lvlTxt\(r\.p\/mx\)/);
  assert.doesNotMatch(M, /Γραίγος|Τραμουντάνα|Λεβάντες|Σιρόκος|Όστρια|Γαρμπής|Πουνέντες|Μαΐστρος/);
});
