/* 29/11/2026 · βιβλιοθήκη εξοπλισμού: το παραγόμενο μπλοκ μαρκών (tools/tackle-data/*.json → tackle-lib.js).
   Ελέγχει ότι το tackle-lib.js είναι ενημερωμένο, ότι δεν υπάρχουν διπλές εγγραφές και ότι τα στοιχεία είναι στη σωστή μορφή για τη φόρμα (tackle-view.js). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { ROOT } from './harness.mjs';

const load = () => { const ctx = { window: { LANG: 'el' } }; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'tackle-lib.js'), 'utf8'), ctx); return ctx.window.TACKLE_LIB; };

test('tackle-lib.js matches tools/tackle-data (build --check)', () => {
  execFileSync(process.execPath, [path.join(ROOT, 'tools/build-tackle-lib.mjs'), '--check'], { stdio: 'pipe' });
});

test('no duplicate kind + brand + model', () => {
  const seen = new Set();
  for (const r of load()) { const k = r[0] + '|' + (r[1] + ' ' + r[2]).trim().toLowerCase(); assert.ok(!seen.has(k), 'duplicate ' + k); seen.add(k); }
});

test('DTD official figures fill the form', () => {
  const L = load();
  const f = (b, m) => L.find((r) => r[1] === b && r[2] === m);
  const rf = f('DTD', 'Real Fish 2.5');
  assert.equal(rf[3].kind, 'egi'); assert.equal(JSON.stringify(rf[3].w), '[9.8]'); assert.match(rf[3].spec, /70 mm · sink 6,5 s\/m/);
  assert.equal(JSON.stringify(f('DTD', 'Color Oita 4.0')[3].w), '[27]');
  assert.equal(f('DTD', 'Incun 70')[3].kind, 'minnow');
  assert.ok(L.filter((r) => r[1] === 'DTD').length >= 160);
  /* παλιές εγγραφές μένουν όπως ήταν */
  assert.equal(JSON.stringify(f('DUEL', 'EZ-Q Cast Rattle #3.0')[3].w), '[14]');
});
