/* 1/12/2026 · 1.14.115 dtd-colours: χρώματα του κατασκευαστή (cols) και φωτογραφία ανά χρώμα DTD (img/tackle/dtd/c/<σειρά>-<κωδ>.webp, από τον κατάλογο με άδεια DTD). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';

const ctx = { window: { LANG: 'el' } };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'tackle-lib-lure.js'), 'utf8'), ctx);
const L = ctx.window.TACKLE_LIB_K.lure;
const withCols = L.filter((r) => r[3] && r[3].cols);

test('cols: μορφή, μόνο σε DTD, κάθε * έχει αρχείο', () => {
  assert.ok(withCols.length >= 500, 'μοντέλα με χρώματα ' + withCols.length);
  let n = 0;
  for (const r of withCols) {
    assert.match(r[3].cols, /^[A-Z]{1,3}\*?(,[A-Z]{1,3}\*?)*$/);
    if (!/\*/.test(r[3].cols)) continue;
    assert.equal(r[1], 'DTD'); const sid = /^dtd\/(\d+)\.webp$/.exec(r[3].img)[1];
    for (const c of r[3].cols.split(',').filter((x) => x.endsWith('*'))) { n++; assert.ok(fs.existsSync(path.join(ROOT, 'img/tackle/dtd/c', sid + '-' + c.slice(0, -1).toLowerCase() + '.webp')), r[2] + ' ' + c); }
  }
  assert.ok(n >= 900, 'φωτογραφίες ' + n);
});

test('Neon 2.0: B G R O P Y, φωτογραφία σε όλα εκτός του P', () => {
  const r = L.find((x) => x[1] === 'DTD' && x[2] === 'Neon 2.0');
  assert.equal(r[3].cols, 'B*,G*,R*,O*,P,Y*');
});

test('κάθε αρχείο στο dtd/c ανήκει σε μοντέλο (όχι ορφανά) και είναι μικρό', () => {
  const used = new Set();
  for (const r of withCols) { const m = /^dtd\/(\d+)\.webp$/.exec(r[3].img || ''); if (m) r[3].cols.split(',').filter((x) => x.endsWith('*')).forEach((c) => used.add(m[1] + '-' + c.slice(0, -1).toLowerCase() + '.webp')); }
  const dir = path.join(ROOT, 'img/tackle/dtd/c'); const files = fs.readdirSync(dir);
  for (const f of files) { assert.ok(used.has(f), 'ορφανό ' + f); assert.ok(fs.statSync(path.join(dir, f)).size < 20000, f); }
});

test('φόρμα: ονόματα χρωμάτων EL/EN και libImg δέχεται dtd/c/', () => {
  const v = fs.readFileSync(path.join(ROOT, 'v4/tackle-view.js'), 'utf8');
  assert.match(v, /\/\^dtd\\\/\(c\\\/\)\?\[a-z0-9-\]\+\\\.webp\$\//);
  for (const c of ['B', 'G', 'R', 'O', 'P', 'Y', 'W', 'RH', 'NS']) assert.match(v, new RegExp('[{,\\s]' + c + ":T\\('"), c);
});
