/* m-tk-data (Dinos 20/12 04:55 «Ναι σε όλα»): δεδομένα Βιβλιοθήκης στον builder, χωρίς αλλαγή οθόνης.
   1) ένωση μαρκών (λίστα claude/alkyon-m-tk-form-brands-2026-12-19.md) · 2) καμία απώλεια μοντέλου. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
import { mergeBrand, BRAND_MERGE } from '../../tools/tackle-data/rules.mjs';

const KINDS = ['rod', 'reel', 'line', 'leader', 'hook', 'lure', 'acc'];
const load = (lang = 'el') => { const ctx = { window: { LANG: lang } }; for (const k of KINDS) vm.runInNewContext(fs.readFileSync(path.join(ROOT, `tackle-lib-${k}.js`), 'utf8'), ctx); return ctx.window.TACKLE_LIB; };

test('brand merge: one spelling per company, in both languages', () => {
  for (const lang of ['el', 'en']) {
    const brands = new Set(load(lang).map((r) => r[1]));
    for (const [from, to] of Object.entries(BRAND_MERGE)) { assert.ok(!brands.has(from), lang + ': old spelling ' + from); assert.ok(brands.has(to), lang + ': ' + to); }
    assert.ok(!brands.has('Angel'), lang + ': Angel → Angel Lures'); assert.ok(brands.has('Angel Lures'));
  }
});

test('brand merge: brand repeated at the start of the model name is removed, full text kept for Angel', () => {
  assert.deepEqual(mergeBrand(['lure', "Hot's", 'Hots Y2 80 g', { w: [80] }]), ['lure', 'Hots', 'Y2 80 g', { w: [80], was: "hot's hots y2 80 g" }]);
  assert.deepEqual(mergeBrand(['lure', 'Zip Bait', 'Zip Baits ZBL Fakie Dog']), ['lure', 'ZipBaits', 'ZBL Fakie Dog', { was: 'zip bait zip baits zbl fakie dog' }]);
  assert.deepEqual(mergeBrand(['lure', 'Angel', 'Lures Sharp Jig 40g', { model: 'Angel Lures Sharp Jig 40g' }]), ['lure', 'Angel Lures', 'Sharp Jig 40g', { model: 'Angel Lures Sharp Jig 40g' }]);
  assert.deepEqual(mergeBrand(['reel', 'Penn', 'Battle']), ['reel', 'PENN', 'Battle']);
  assert.equal(mergeBrand(['lure', 'Angel', 'Something']), null, 'Angel without «Lures» is left alone');
  assert.equal(mergeBrand(['lure', 'Maria', 'La Segunda Maria']), null, 'already the target brand');
  const L = load();
  assert.ok(L.some((r) => r[1] === 'Hots' && r[2] === 'Y2 80 g' && r[3].was === "hot's hots y2 80 g"), 'old full text kept in was');
  assert.ok(!L.some((r) => r[3] && r[3].was && r[3].was === (r[1] + ' ' + r[2]).toLowerCase()), 'was only when the text changed');
  const V = fs.readFileSync(path.join(ROOT, 'v4/tackle-view.js'), 'utf8'), S = fs.readFileSync(path.join(ROOT, 'v4/tackle-suggest.js'), 'utf8');
  assert.match(V, /w0=rows\[i\]\[3\]&&rows\[i\]\[3\]\.was; if\(want\.indexOf\(f0\)>=0\|\|\(w0&&want\.indexOf\(w0\)>=0\)\)/, 'saved items still find their library row');
  assert.match(S, /r\[3\]\.was===n/, 'no «suggest to library» for already known models');
  assert.ok(L.some((r) => r[1] === 'Maria' && r[2] === 'Baila Baila Jig 100 g'));
});

test('no model lost: 29119 rows, a duplicate gives its missing fields instead of being dropped', () => {
  const L = load();
  assert.equal(L.length, 29119);
  const src = fs.readFileSync(path.join(ROOT, 'tools/build-tackle-lib.mjs'), 'utf8');
  assert.match(src, /if \(seen\.has\(key\)\) \{ dup\+\+;[^\n]*η διπλή δεν χάνεται/);
  assert.match(src, /baseEl\.map\(\(r\) => mb\(r\)\)/, 'base keys use the merged brand');
  assert.match(src, /const fa0 = applyFill\(r\) \|\| r[^\n]*let a = withDup\(mb\(fa0\)\)/, 'fills (keyed by the old brand) are applied before the merge');
});

const lure = () => load().filter((r) => r[0] === 'lure');
test('ser: series members carry the series name, same brand, one series each, el = en', () => {
  const L = lure(), en = load('en').filter((r) => r[0] === 'lure');
  const series = new Set(L.filter((r) => r[3] && /^σειρά(\s|$)/.test(r[3].spec || '')).map((r) => r[1] + '|' + r[2]));
  const mem = L.filter((r) => r[3] && r[3].ser);
  assert.ok(mem.length > 900, 'about 1000 models in a series: ' + mem.length);
  for (const r of mem) assert.ok(series.has(r[1] + '|' + r[3].ser), 'unknown series ' + r[1] + ' ' + r[3].ser);
  const by = (b, s) => mem.filter((r) => r[1] === b && r[3].ser === s).length;
  assert.equal(by('Rapala', 'X-Rap'), 47); assert.equal(by('DUO', 'Realis Jerkbait'), 24); assert.equal(by('Jackall', 'TENYA'), 59);
  assert.ok(!mem.some((r) => r[2] === 'Scatter Rap Tail Dancer'), 'Scatter Rap is not Tail Dancer');
  assert.equal(en.filter((r) => r[3] && r[3].ser).length, mem.length);
});

test('se (squid-jig size) and l (mm) are added, model names unchanged', () => {
  const L = lure(), f = (b, m) => L.find((r) => r[1] === b && r[2] === m);
  assert.equal(f('Shimano', 'Sephia Clinch Excounter #3.8')[3].se, 3.8);
  assert.equal(f('Yamashita', 'Naory Range Hunter 1.5B')[3].se, 1.5);
  assert.equal(f('DTD', 'Real Fish 1.0')[3].se, 1);
  assert.equal(f('DTD', 'Real Fish 2.5')[3].se, 2.5);
  assert.equal(f('DTD', 'Real Fish 2.5')[3].l, 70);
  const eg = L.filter((r) => r[3] && /^(egi|trsq)$/.test(r[3].kind || '') && !/^σειρά/.test(r[3].spec || ''));
  assert.ok(eg.filter((r) => r[3].se != null).length >= 850, 'egi with size');
  for (const r of eg.filter((x) => x[3].se != null)) assert.ok(r[3].se >= 1 && r[3].se <= 5);
  for (const r of L.filter((x) => x[3] && x[3].l != null)) assert.ok(r[3].l >= 15 && r[3].l <= 600, r[2] + ' ' + r[3].l);
  assert.ok(!L.some((r) => r[3] && /(^|·\s*)(σειρά|series|set|σετ)(\s|$|·|:)/i.test(r[3].spec || '') && (r[3].l != null || r[3].se != null)), 'no single size on a series/set row (also «· σειρά ·» mid-spec)');
  assert.ok(!L.some((r) => r[3] && r[3].l != null && /sabiki|τσαπαρ|×/i.test(r[2] + ' ' + (r[3].spec || ''))), 'no length from a sabiki leader or a «110 × 60 mm» size');
});
