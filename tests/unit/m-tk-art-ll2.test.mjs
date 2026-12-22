/* m-tk-art-ll2 (Dinos 21/12/2026 22:13, ChatGPT P2 του m-tk-art-gear): το Παραγάδι ως κοφίνι με τυλιγμένη μάνα. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const B3 = fs.readFileSync(path.join(ROOT, 'tools/tackle-art/blender3d.py'), 'utf8');
const i0 = B3.indexOf('def ll(m):'), LL = B3.slice(i0, B3.indexOf('\ndef ', i0 + 5));

test('κοφίνι: πλεκτό σώμα, φελλός στο χείλος, μάνα σε σπείρα μέσα', () => {
  assert.match(LL, /'tub'/); assert.match(LL, /m\['wicker'\]/); assert.match(LL, /m\['wickerd'\]/);
  assert.match(LL, /m\['foam'\]/, 'dark foam rim (agent P2)'); assert.match(LL, /m\['mainl'\]/, 'muted mainline (agent P2)');
  assert.match(LL, /tube\('coil%d' % layer/, 'coiled mainline');
  assert.match(B3, /wicker=mat\('wicker'/); assert.match(B3, /wickerd=mat\('wickerd'/); assert.match(B3, /foam=mat\('foam'/); assert.match(B3, /mainl=mat\('mainl'/);
});

test('αγκίστρια με παράμαλλα στο μπροστινό χείλος, λιγότερα στην τετράγωνη κάρτα', () => {
  assert.match(LL, /n = 3 if SQUARE else 4/);
  assert.match(LL, /hook\('h%d' % i/); assert.match(LL, /tube\('sn%d' % i/);
});

test('σημαδούρα: δίπλα στη φαρδιά εικόνα, πίσω στην τετράγωνη (να γεμίζει την κάρτα)', () => {
  assert.match(LL, /if SQUARE:[\s\S]*ellip\('buoy'[\s\S]*else:[\s\S]*ellip\('buoy'/);
});

test('οι εικόνες: webp με διαφάνεια, 480×300 και 420×420, μικρές', () => {
  for (const [f, w, h] of [['img/tk3/g-ll.webp', 480, 300], ['img/tk3/k-ll.webp', 420, 420]]) {
    const b = fs.readFileSync(path.join(ROOT, f)); assert.equal(b.subarray(8, 12).toString(), 'WEBP', f);
    const i = b.indexOf('VP8X'); assert.ok(i > 0, f + ' extended'); assert.ok(b[i + 8] & 0x10, f + ' alpha');
    assert.deepEqual([1 + b.readUIntLE(i + 12, 3), 1 + b.readUIntLE(i + 15, 3)], [w, h], f);
    assert.ok(b.length > 5000 && b.length < 60000, f + ' ' + b.length);
  }
});

test('m-tk-art-ll3: αγκίστρια Παραγαδιού με δικό τους, πιο φωτεινό υλικό (ChatGPT P2)', () => {
  assert.match(B3, /hookb=mat\('hookb'/);
  const i = B3.indexOf('def hook('), H = B3.slice(i, B3.indexOf('\ndef ', i + 5));
  assert.match(H, /m\['hookb'\]/); assert.doesNotMatch(H, /m\['bright'\]/);
});
