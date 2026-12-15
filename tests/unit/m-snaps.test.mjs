/* m-snaps (Dinos 15/12/2026 16:35): λίγα στιγμιότυπα πρόγνωσης (4 σε 32 πραγματικές εξόδους, 3 χρήστες με «Ναι»).
   (1) ξαναδοκιμή της πρόγνωσης της εξόδου όταν έρθει σήμα / ξανανοίξει η εφαρμογή / κάθε 10′, έως 12 φορές· ό,τι αργό σημειώνεται.
   (2) η συγκατάθεση στο τέλος της εξόδου, [Ναι] [Όχι] [Όχι τώρα], το πολύ 3 φορές· μένει opt-in. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const S = fs.readFileSync(path.join(ROOT, 'v4/trip-extra.js'), 'utf8');

test('m-snaps (1): ξαναδοκιμή όταν έρθει σήμα, στο άνοιγμα και κάθε 10′, έως 12 φορές ανά έξοδο', () => {
  assert.match(S, /var SNT=\{id:'',n:0,last:0\}, SN_MAX=12, SN_EVERY=10\*60000;/);
  assert.match(S, /function snapRetry\(force\)\{[^\n]*SNT\.n>=SN_MAX\|\|navigator\.onLine===false\) return;/);
  assert.match(S, /addEventListener\('online',function\(\)\{ setTimeout\(function\(\)\{ snapRetry\(true\); \},3000\); \}\)/);
  assert.match(S, /visibilitychange[^\n]*snapRetry\(false\)/);
  assert.match(S, /setInterval\(function\(\)\{ if\(on\(\)\) snapRetry\(false\); \},60000\);/);
  assert.match(S, /SNT\.n\+\+; SNT\.last=Date\.now\(\);/, 'κάθε προσπάθεια μετριέται');
  assert.match(S, /at:Date\.now\(\)/, 'η ώρα της πρόγνωσης γράφεται (αργό → εκτός αξιολόγησης)');
});

test('m-snaps (2): η ερώτηση στο τέλος της εξόδου, όχι στην έναρξη· Ναι / Όχι / Όχι τώρα, έως 3 φορές· opt-in', () => {
  assert.doesNotMatch(S, /setTimeout\(snapAsk,6000\)/, 'όχι πια στην έναρξη');
  assert.match(S, /B\.on\('tripend',function\(e\)\{[^\n]*\n\s*if\(!st\(\)\.sosAt\) setTimeout\(function\(\)\{ snapAsk\(0\); \},8000\);/);
  assert.match(S, /var SASK='alkyon-snapask', SASK_MAX=3;/);
  assert.match(S, /function snapAskDue\(\)\{ if\(ls\.get\(SOK,null\)!==null\) return false;/);
  assert.match(S, /T\('Όχι τώρα','Not now'\)/); assert.match(S, /T\('Ναι, κράτα την πρόγνωση','Yes, save the forecast'\)/); assert.match(S, /T\('Όχι, ευχαριστώ','No, thanks'\)/);
  assert.match(S, /if\(!st\(\)\.sosAt\) setTimeout\(function\(\)\{ snapAsk\(0\); \},8000\);/, 'ποτέ μετά από SOS');
  assert.match(S, /function snapOk\(\)\{ return ls\.get\(SOK,null\)===true; \}/, 'χωρίς «Ναι» τίποτα');
});
