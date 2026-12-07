/* voice-offline (§18, 3/12/2026, μικρή εκδοχή): υπενθύμιση για ψάρια με φωνητική σημείωση χωρίς είδος,
   η κανονική φόρμα με «▶ Άκου» και 🎤, σήμα 🎙 στο Ημερολόγιο, φωνητική ειδοποίηση όταν οι εντολές χάνουν σήμα.
   Η ηχογράφηση δεν σβήνεται με τη συμπλήρωση. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const C = SRC('v4/cards.js'), F = SRC('v4/bite-form.js'), L = SRC('v4/log-view.js'), H = SRC('v4/help.js');

test('voice-offline: pending = voice note, not lost, no species, not deleted', () => {
  assert.match(C, /function vnPending\(\)\{ try\{ return B\.store\.raw\('bites'\)\.filter\(function\(b\)\{ return b&&!b\.deleted&&b\.vnote&&!b\.miss&&!b\.species; \}\)/);
});
test('voice-offline: reminder when the signal returns (and at start if online), at most every 30′, opens the normal catch form', () => {
  assert.match(C, /var VN_GAP=30\*60000;/);
  assert.match(C, /function vnRemind\(force\)\{ if\(navigator\.onLine===false\) return false;/);
  /* voice-auto 1.14.186 (δηλωμένη αλλαγή): με σήμα πρώτα η αυτόματη μετατροπή (vnAuto)· αν δεν συμπληρώθηκε τίποτα → η ίδια υπενθύμιση, ίδια καθυστέρηση 4″ */
  assert.match(C, /window\.addEventListener\('online',function\(\)\{ setTimeout\(vnOnline,4000\); \}\);/);
  assert.match(C, /function vnOnline\(\)\{ vnAuto\(\)\.then\(function\(n\)\{ if\(!n\) vnRemind\(false\); \}\); \}/);
  assert.match(C, /\{label:T\('Συμπλήρωσε ›','Complete ›'\),fn:function\(\)\{ var b=vnPending\(\)\[0\]; if\(b&&B\.biteForm\) B\.biteForm\(b\); \}\}/);
});
test('voice-offline: the recording is not deleted when the catch is completed (only undo / delete)', () => {
  const dels = C.match(/aDel\(/g) || [];
  assert.equal(dels.length, 2, 'aDel only defined + used by «ακύρωση»: ' + dels.length);
  assert.doesNotMatch(F, /vnote\.del|aDel/);
});
test('voice-offline: catch form shows «▶ Play the voice note» and 🎤 for a catch that needs completing', () => {
  assert.match(F, /var micB=\(!e\|\|e\.vnote&&!e\.species\)&&B\.voice&&B\.voice\.ok\?/);
  assert.match(F, /e&&e\.vnote&&B\.vnote\?h\('div',\{class:'vnplay'\},h\('button',\{class:'btn full',type:'button',text:T\('▶ Άκου τη φωνητική σημείωση','▶ Play the voice note'\)/);
  assert.match(F, /Nothing is saved without “Save”/); assert.match(F, /tap the microphone at the top right/);
});
test('voice-offline: 🎙 mark in the Logbook; spoken warning when voice commands lose signal; ΕΛ/EN help', () => {
  assert.match(L, /b\.vnote&&!b\.miss&&!b\.species\?h\('span',\{class:'vnb'/);
  assert.match(C, /B\.say\(T\('Χωρίς σήμα\. Οι φωνητικές εντολές σταμάτησαν\. Πάτα το ψάρι\.','No signal\. Voice commands stopped\. Tap the fish button\.'\),null,'vnet',0\)/);
  assert.match(H, /Φωνή χωρίς σήμα: το 🎤 γράφει αμέσως/); assert.match(H, /Voice without signal: 🎤 logs the catch at once/);
});
