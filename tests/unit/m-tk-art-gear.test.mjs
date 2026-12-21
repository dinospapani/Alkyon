/* m-tk-art-gear (Dinos 21/12/2026 18:56): εικόνες 3D (Blender) για δίχτυ, παραγάδι, κλουβί. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const webp = f => { const b = fs.readFileSync(path.join(ROOT, f)); assert.equal(b.subarray(0, 4).toString(), 'RIFF', f); assert.equal(b.subarray(8, 12).toString(), 'WEBP', f); return b; };
const dims = b => { const i = b.indexOf('VP8X'); return i > 0 ? [1 + b.readUIntLE(i + 12, 3), 1 + b.readUIntLE(i + 15, 3)] : null; };

test('g-<είδος> 480×300 και k-<είδος> 420×420 υπάρχουν, είναι webp με διαφάνεια και όχι τεράστια', () => {
  for (const t of ['net', 'll', 'trap']) {
    const g = webp('img/tk3/g-' + t + '.webp'), k = webp('img/tk3/k-' + t + '.webp');
    assert.deepEqual(dims(g), [480, 300], 'g-' + t); assert.deepEqual(dims(k), [420, 420], 'k-' + t);
    assert.ok(g.length > 3000 && g.length < 100000, 'g-' + t + ' ' + g.length);
    assert.ok(k.length > 3000 && k.length < 100000, 'k-' + t + ' ' + k.length);
  }
});

test('στη λίστα HAS3D και ως σταθερές εικόνες (T3), όχι βαμμένες', () => {
  const ta = SRC('v4/tackle-art.js'), blk = ta.slice(ta.indexOf('/*@@T3LIST*/'), ta.indexOf('/*@@T3END*/'));
  for (const t of ['net', 'll', 'trap']) {
    assert.match(blk, new RegExp('"g-' + t + '":1')); assert.match(blk, new RegExp('"k-' + t + '":1'));
    assert.match(blk, new RegExp("T3\\['" + t + "'\\]='g-" + t + "'"));
  }
  assert.match(ta, /var T3PAINT=\{line:'g-line'\};/, 'only the line is painted');
});

test('το πλέγμα «Είδος» παίρνει πρώτα την εικόνα 3D και κρατά το σχέδιο PGI όπου λείπει', () => {
  const V = SRC('v4/tackle-view.js');
  assert.match(V, /function\(k\)\{ return \(B\.tkKindArt&&B\.tkKindArt\(k\)\)\|\|PGI\[k\]\|\|artOf\(/);
  assert.match(V, /var PGT=\['net','ll','trap'\], PGI=\{net:'<svg/, 'SVG kept as fallback and for the «My gear» rows');
});

test('το εργαλείο Blender έχει τα τρία αντικείμενα και την τετράγωνη εκδοχή', () => {
  const B3 = SRC('tools/tackle-art/blender3d.py');
  assert.match(B3, /ITEMS = dict\(gun=gun, shaft=shaft, band=band, knife=knife, net=net, ll=ll, trap=trap\)/);
  assert.match(B3, /SQUARE = os\.environ\.get\('TK3_SQUARE'\) == '1'/);
});
