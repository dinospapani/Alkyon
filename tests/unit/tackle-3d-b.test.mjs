/* tackle-3d-b (5/12/2026, 1.14.132): εικόνες 3D (Blender) για ψαροντούφεκο, βέργα, λάστιχο, μαχαίρι. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('tackle-3d-b: τα 4 αρχεία υπάρχουν (webp, μικρά) και είναι στη λίστα HAS3D / T3 ως σταθερές εικόνες', () => {
  const ta = SRC('v4/tackle-art.js');
  for (const t of ['gun', 'shaft', 'band', 'knife']) {
    const f = path.join(ROOT, 'img/tk3/g-' + t + '.webp'), b = fs.readFileSync(f);
    assert.equal(b.subarray(0, 4).toString(), 'RIFF'); assert.equal(b.subarray(8, 12).toString(), 'WEBP');
    assert.ok(b.length > 3000 && b.length < 60000, t + ' ' + b.length);
    assert.match(ta, new RegExp('"g-' + t + '":1')); assert.match(ta, new RegExp("T3\\['" + t + "'\\]='g-" + t + "'"));
  }
});

test('tackle-3d-b: «Τι νέο» 1.14.132 ΕΛ/EN', () => {
  assert.match(SRC('v4/help.js'), /\['1\.14\.132',\[T\('Εξοπλισμός: ψαροντούφεκο[^']+','Tackle: speargun[^']+'\)\]\]/);
});
