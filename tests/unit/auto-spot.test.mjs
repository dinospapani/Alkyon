// Alkyon · auto-spot (5/12/2026, 1.14.127): «Προτεινόμενο σημείο» από ≥3 ψάρια σε ≥2 μέρες μέσα σε ~300 m.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';

const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

/* το πραγματικό v4/autospot.js σε vm, με ψεύτικο AK */
function load({ bites = [], spots = [], en = false, near = null, mem = {} } = {}) {
  const T = (el, e) => en ? e : el;
  const saved = [], events = [];
  const store = { raw: k => k === 'bites' ? bites : k === 'spots' ? spots : [], save: (k, o) => { saved.push([k, o]); return 'new1'; } };
  const ls = { get: (k, d) => (k in mem ? mem[k] : d), set: (k, v) => { mem[k] = v; } };
  const pest = b => !!b.pest || /λαγοκέφαλ/i.test(b.species || '');
  const AK = { T, EN: en, h: () => ({ append() {} }), ls, store, pest, emit: (n, d) => events.push([n, d]), toast() {}, nearKnown: near };
  vm.runInNewContext(SRC('v4/autospot.js'), { window: { AK, addEventListener() {} }, setTimeout: () => 0, document: { querySelector: () => null }, console });
  return { A: AK.autoSpot, saved, mem, events };
}
/* ~100 m ανατολικά ≈ 0.0011° lon στο 34.7° */
const at = (i, date, extra) => Object.assign({ id: 'b' + i, date, time: '07:00', species: 'Λαβράκι', lat: 34.7400, lon: 32.4000 + i * 0.0004 }, extra);

test('auto-spot: 3 ψάρια σε 2 μέρες μέσα σε 300 m → μία πρόταση· στην ίδια μέρα ή 2 ψάρια → καμία', () => {
  assert.equal(load({ bites: [at(1, '2026-11-01'), at(2, '2026-11-01'), at(3, '2026-11-08')] }).A.list().length, 1);
  assert.equal(load({ bites: [at(1, '2026-11-01'), at(2, '2026-11-01'), at(3, '2026-11-01')] }).A.list().length, 0);
  assert.equal(load({ bites: [at(1, '2026-11-01'), at(2, '2026-11-08')] }).A.list().length, 0);
  // «πολλά ψάρια» (cnt) μετρούν: 1 εγγραφή ×2 + 1 άλλη μέρα = 3
  const r = load({ bites: [at(1, '2026-11-01', { cnt: 2 }), at(2, '2026-11-08')] }).A.list();
  assert.equal(r.length, 1); assert.equal(r[0].n, 3); assert.equal(r[0].days, 2);
  // 3 ψάρια, το ένα 1,2 km μακριά → καμία
  assert.equal(load({ bites: [at(1, '2026-11-01'), at(2, '2026-11-08'), at(30, '2026-11-09')] }).A.list().length, 0);
});

test('auto-spot: δεν μετρούν δίχτυα/παραγάδια (gear), χαμένα, λαγοκέφαλοι, σβησμένα, χωρίς θέση', () => {
  const base = [at(1, '2026-11-01'), at(2, '2026-11-08')];
  for (const x of [{ gear: 'g1' }, { miss: true }, { pest: true }, { species: 'Λαγοκέφαλος' }, { deleted: true }, { lat: null }]) {
    assert.equal(load({ bites: base.concat([at(3, '2026-11-09', x)]) }).A.list().length, 0, JSON.stringify(x));
  }
  assert.equal(load({ bites: base.concat([at(3, '2026-11-09')]) }).A.list().length, 1);
});

test('auto-spot: δικό σου σημείο ≤300 m → καμία πρόταση· στα ~700 m → πρόταση', () => {
  const bites = [at(1, '2026-11-01'), at(2, '2026-11-08'), at(3, '2026-11-09')];
  assert.equal(load({ bites, spots: [{ name: 'Ξέρα', lat: 34.7410, lon: 32.4004 }] }).A.list().length, 0);
  assert.equal(load({ bites, spots: [{ name: 'Ξέρα', lat: 34.7463, lon: 32.4004 }] }).A.list().length, 1);
  assert.equal(load({ bites, spots: [{ name: 'Ξέρα', lat: 34.7410, lon: 32.4004, deleted: true }] }).A.list().length, 1);
});

test('auto-spot: «Όχι»/«Απόρριψη» δεν ξαναπροτείνεται, ούτε όταν το κέντρο μετακινηθεί λίγο με νέο ψάρι', () => {
  const bites = [at(1, '2026-11-01'), at(2, '2026-11-08'), at(3, '2026-11-09')];
  const { A, mem } = load({ bites });
  const c = A.list()[0]; A.dismiss(c);
  assert.equal(mem['alkyon-v4-asno'].length, 1);
  assert.equal(load({ bites, mem }).A.list().length, 0);
  assert.equal(load({ bites: bites.concat([at(4, '2026-11-20'), at(5, '2026-11-21')]), mem }).A.list().length, 0);
});

test('auto-spot: forBite μόνο για το ψάρι της ομάδας· τίποτα δεν αποθηκεύεται χωρίς «Ναι»', () => {
  const bites = [at(1, '2026-11-01'), at(2, '2026-11-08'), at(3, '2026-11-09'), at(40, '2026-11-09')];
  const { A, saved } = load({ bites });
  assert.ok(A.forBite('b3')); assert.equal(A.forBite('b40'), null); assert.equal(A.forBite(null), null);
  A.list(); assert.equal(saved.length, 0);
});

test('auto-spot: όνομα = συχνότερο είδος · κοντινότερη τοποθεσία (≤15 km), αλλιώς συντεταγμένες· ΕΛ/EN', () => {
  const bites = [at(1, '2026-11-01'), at(2, '2026-11-08', { species: 'Σαργός' }), at(3, '2026-11-09')];
  const near = () => ({ name: 'Πάφος', km: 2.1 });
  assert.equal(load({ bites, near }).A.nameFor(load({ bites }).A.list()[0]), 'Λαβράκι · Πάφος');
  const far = () => ({ name: 'Πάφος', km: 40 });
  assert.match(load({ bites, near: far }).A.nameFor(load({ bites }).A.list()[0]), /^Λαβράκι · 34\.740, 32\.40\d$/);
  const q = bites.map(b => Object.assign({}, b, { species: '' }));
  assert.match(load({ bites: q, en: true }).A.nameFor(load({ bites: q }).A.list()[0]), /^Spot · 34\.740/);
});

test('auto-spot: save γράφει κανονικό σημείο (όνομα, θέση, διάμεσο βάθος, σημείωση)', () => {
  const bites = [at(1, '2026-11-01', { depth: 12 }), at(2, '2026-11-08', { depth: 18 }), at(3, '2026-11-09', { depth: 15 })];
  const { A, saved, events } = load({ bites });
  const c = A.list()[0]; A.save(c, '  Η ξέρα μου ');
  assert.equal(saved.length, 1); const [k, o] = saved[0];
  assert.equal(k, 'spots'); assert.equal(o.name, 'Η ξέρα μου'); assert.equal(o.type, ''); assert.equal(o.depth, 15);
  assert.ok(Math.abs(o.lat - 34.74) < 1e-4); assert.match(o.notes, /3 ψάρια σε 3 μέρες/);
  assert.ok(events.some(e => e[0] === 'store' && e[1] === 'alkyon-spots'));
});

test('auto-spot: συνδέσεις — φόρμα (νέο ψάρι, όχι χαμένο), γρήγορη καταγραφή, Ημερολόγιο, index/sw, help ΕΛ/EN', () => {
  const bf = SRC('v4/bite-form.js');
  assert.match(bf, /if\(!e&&!rec\.miss&&B\.autoSpot\) B\.autoSpot\.offer\(id\)/);
  assert.match(bf, /if\(!miss&&!quiet&&B\.autoSpot\) B\.autoSpot\.offer\(id\)/);
  assert.match(SRC('v4/log-view.js'), /B\.autoSpot\.card\(\)/);
  assert.match(SRC('v4/index.html'), /<script src="myspots\.js"><\/script>\n<script src="autospot\.js"><\/script>/);
  assert.match(SRC('v4/sw.js'), /'autospot\.js'/);
  const hp = SRC('v4/help.js');
  assert.match(hp, /Προτεινόμενο σημείο: όταν έχεις 3/); assert.match(hp, /Suggested spot: when you have 3/);
  assert.match(hp, /\['1\.14\.127',\[T\('Προτεινόμενο σημείο/);
  // σε ενεργή έξοδο δεν ρωτά
  assert.match(SRC('v4/autospot.js'), /act=\(ls\.get\('alkyon-safe',\{\}\)\|\|\{\}\)\.active;\s*\n?\s*if\(act\) return;/);
});
