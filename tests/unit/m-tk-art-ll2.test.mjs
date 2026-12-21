/* m-tk-art-ll2 (Dinos 21/12/2026 22:13, ChatGPT P2 του m-tk-art-gear): το Παραγάδι ως κοφίνι με τυλιγμένη μάνα. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const B3 = fs.readFileSync(path.join(ROOT, 'tools/tackle-art/blender3d.py'), 'utf8');
const LL = B3.slice(B3.indexOf('def ll(m):'), B3.indexOf('def trap(m):'));

test('κοφίνι: πλεκτό σώμα, φελλός στο χείλος, μάνα σε σπείρα μέσα', () => {
  assert.match(LL, /'tub'/); assert.match(LL, /m\['wicker'\]/); assert.match(LL, /m\['wickerd'\]/);
  assert.match(LL, /m\['cork'\]/, 'cork rim for the hooks');
  assert.match(LL, /tube\('coil%d' % layer/, 'coiled mainline');
  assert.match(B3, /wicker=mat\('wicker'/); assert.match(B3, /wickerd=mat\('wickerd'/);
});

test('αγκίστρια με παράμαλλα στο μπροστινό χείλος, λιγότερα στην τετράγωνη κάρτα', () => {
  assert.match(LL, /n = 3 if SQUARE else 5/);
  assert.match(LL, /hook\('h%d' % i/); assert.match(LL, /tube\('sn%d' % i/);
});

test('σημαδούρα: δίπλα στη φαρδιά εικόνα, πίσω στην τετράγωνη (να γεμίζει την κάρτα)', () => {
  assert.match(LL, /if SQUARE:[\s\S]*ellip\('buoy'[\s\S]*else:[\s\S]*ellip\('buoy'/);
});
