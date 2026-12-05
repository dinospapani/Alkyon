// Alkyon · small-1203 (5/12/2026): μέγεθος κεφαλόποδων στο «Τι μου δουλεύει», Λογαριασμός, «Αναφορά προβλήματος», watchdog, CI.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';

const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

/* το πραγματικό v4/lure-adv.js σε vm, με ψεύτικο AK (μόνο όσα χρειάζεται το B.lureFishSize) */
function loadAdv(bites, tackle, en = false) {
  const T = (el, e) => en ? e : el;
  const store = { raw: k => k === 'bites' ? bites : k === 'tackle' ? tackle : [], get: (k, id) => tackle.find(t => t.id === id) || null };
  const AK = { h: () => ({}), T, EN: en, ls: { get: (k, d) => d, set() {} }, store, num: (x) => String(Math.round(x * 10) / 10) };
  const ctx = { window: { AK }, setTimeout: () => 0, console };
  vm.runInNewContext(SRC('v4/lure-adv.js'), ctx);
  return AK;
}
const egi = (id, n) => ({ id, type: 'lure', kind: 'egi', sizeEgi: n });
const sq = (tk, extra) => Object.assign({ species: 'Καλαμάρι', latin: 'Loligo vulgaris', lure: { tk } }, extra);

test('small-1203: καλαμάρι μετρά με το μέγεθος Μικρό/Μεσαίο/Μεγάλο (sz) της φόρμας', () => {
  const tackle = [egi('a', '2.5'), egi('b', '3.0')];
  const bites = [
    sq('a', { sz: 's' }), sq('a', { sz: 's' }), sq('a', { sz: 'm' }), sq('a', { sz: 's' }),
    sq('b', { sz: 'm' }), sq('b', { sz: 'm' }), sq('b', { sz: 'l' }), sq('b', { sz: 'm', cnt: 2 }), sq('b', { sz: 'm' }), sq('b', { sz: 's' }),
  ];
  const AK = loadAdv(bites, tackle), r = AK.lureFishSize();
  assert.equal(r.length, 1); assert.equal(r[0].ceph, true);
  assert.equal(r[0].big.k, '#3.0'); assert.equal(r[0].big.top, 'm'); assert.equal(r[0].big.n, 7); assert.equal(r[0].big.sz.m, 5);
  assert.equal(AK.lureFishSizeText(r[0]), 'τα μεγαλύτερα σε #3.0 · κυρίως μεσαία, 5 από 7 (#2.5: 4, #3.0: 7)');
  assert.equal(loadAdv(bites, tackle, true).lureFishSizeText(r[0]), 'biggest on #3.0 · mostly medium, 5 of 7 (#2.5: 4, #3.0: 7)');
});

test('small-1203: χωρίς sz, το μέγεθος βγαίνει από cm/kg με τα όρια της φόρμας', () => {
  const tackle = [egi('a', '2.5'), egi('b', '3.5')];
  const bites = [
    sq('a', { len: 12 }), sq('a', { len: 14 }), sq('a', { len: 18 }),          // s, s, m
    sq('b', { len: 26 }), sq('b', { len: 30 }), sq('b', { len: 20 }),          // l, l, m
    { species: 'Σουπιά', latin: 'Sepia officinalis', lure: { tk: 'a' }, kg: 0.2 }, // σουπιά: άλλο είδος
  ];
  const r = loadAdv(bites, tackle).lureFishSize();
  assert.equal(r.length, 1); assert.equal(r[0].big.k, '#3.5'); assert.equal(r[0].big.top, 'l');
  // όρια φόρμας: καλαμάρι < 15 / 15–25 / > 25 cm· σουπιά < 0,3 / 0,3–1 / > 1 kg· χταπόδι < 0,5 / 0,5–1,5 / > 1,5 kg
  const one = (b) => { const A = loadAdv([b, b, b, Object.assign({}, b, { lure: { tk: 'b' } }), Object.assign({}, b, { lure: { tk: 'b' } }), Object.assign({}, b, { lure: { tk: 'b' } })], tackle).lureFishSize(); return A[0].big.top; };
  assert.equal(one({ species: 'Σουπιά', latin: 'Sepia officinalis', lure: { tk: 'a' }, kg: 0.5 }), 'm');
  assert.equal(one({ species: 'Σουπιά', latin: 'Sepia officinalis', lure: { tk: 'a' }, kg: 1.2 }), 'l');
  assert.equal(one({ species: 'Χταπόδι', latin: 'Octopus vulgaris', lure: { tk: 'a' }, kg: 0.4 }), 's');
  assert.equal(one({ species: 'Καλαμάρι', lure: { tk: 'a' }, len: 25 }), 'm');
});

test('small-1203: κεφαλόποδα χωρίς μέγεθος, cm ή kg δεν μετράνε· τα άλλα ψάρια όπως πριν', () => {
  const tackle = [{ id: 'm1', type: 'lure', kind: 'minnow', len: 9 }, { id: 'm2', type: 'lure', kind: 'minnow', len: 14 }];
  const fish = (tk, len) => ({ species: 'Λαβράκι', latin: 'Dicentrarchus labrax', lure: { tk }, len });
  const bites = [fish('m1', 30), fish('m1', 34), fish('m1', 32), fish('m2', 50), fish('m2', 46), fish('m2', 48),
    sq('m1', {}), sq('m1', {}), sq('m1', {}), sq('m2', {}), sq('m2', {}), sq('m2', {})];
  const AK = loadAdv(bites, tackle), r = AK.lureFishSize();
  assert.equal(r.length, 1); assert.equal(r[0].ceph, false); assert.equal(r[0].big.k, '12–16 cm'); assert.equal(r[0].big.len, 48);
  assert.equal(AK.lureFishSizeText(r[0]), 'τα μεγαλύτερα σε 12–16 cm · 48 cm (8–12 cm: 3, 12–16 cm: 3)');
});
