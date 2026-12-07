/* voice-off (1.14.187, Dinos 7/12 14:08 «εκτός λειτουργίας για τους χρήστες μέχρι να αποφασίσουμε"):
   η αυτόματη μετατροπή φωνητικών σημειώσεων (voice-auto 1.14.186) δουλεύει μόνο για τον διαχειριστή· για τους άλλους δεν στέλνεται τίποτα
   και η ρύθμιση δεν φαίνεται. Στα αυτόματα tests ανοίγει μόνο με alkyon-stt-test = 1. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const C = SRC('v4/cards.js'), S = SRC('v4/say.js'), H = SRC('v4/help.js');

test('voice-off: the gate is the admin check (portNotes.isAdmin), cached in alkyon-vauto-ok, tests only with alkyon-stt-test', () => {
  assert.match(C, /function vaTest\(\)\{ try\{ return !!navigator\.webdriver&&localStorage\.getItem\('alkyon-stt-test'\)==='1'; \}/);
  assert.match(C, /function vaGate\(\)\{ if\(vaTest\(\)\) return Promise\.resolve\(true\);/);
  assert.match(C, /B\.loadScripts\(\['portnotes\.js'\]\)\.then\(function\(\)\{ return B\.portNotes&&B\.portNotes\.isAdmin\?B\.portNotes\.isAdmin\(\):false; \}\)/);
  assert.match(C, /B\.ls\.set\('alkyon-vauto-ok',y\)/);
});
test('voice-off: nothing is sent before the gate says yes', () => {
  assert.match(C, /vaBusy=true; return vaGate\(\)\.then\(function\(ok\)\{ if\(!ok\)\{ vaBusy=false; return 0; \} return vaRun\(url,L\); \}/);
  const i = C.indexOf('function vaRun('), j = C.indexOf('fetch(url', i), k = C.indexOf('function vnAuto(');
  assert.ok(i > k && j > i, 'the only fetch to /wx/stt is inside vaRun, after the gate');
  assert.equal((C.match(/fetch\(url/g) || []).length, 1);
});
test('voice-off: the Profile › Voice switch is shown only when allowed; «What\'s new» does not announce it', () => {
  assert.match(S, /B\.vnoteTodo&&B\.vnoteTodo\.ok&&B\.vnoteTodo\.ok\(\)\?sw\(T\('Αυτόματη μετατροπή φωνητικών σημειώσεων'/);
  assert.doesNotMatch(H, /'1\.14\.186'/);
  assert.match(H, /\['1\.14\.187',\[T\('Μικρές βελτιώσεις στη φωνή/);
});
