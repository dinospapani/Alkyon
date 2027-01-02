/* safety-end (6/12/2026, 1.14.158, Dinos 14:32 εύρημα 8: Telegram «Είσαι καλά;» χωρίς έξοδο, trip-mxbqnkr0 έμεινε active). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const TR = SRC('v4/trip.js');
test('unsynced end is retried: tick after the end, online, return to the app, boot', () => {
  /* m-safety-1 γ (22/12, δηλωμένο): το retryEnd επιστρέφει υπόσχεση και ζωγραφίζει τη μόνιμη ένδειξη· ίδιες συνθήκες */
  assert.ok(TR.includes("function retryEnd(){ try{ var s=load(), p=[]; if(s.id&&!s.active&&s.synced===false&&!(s.noAlert&&!s.sosAt)) p.push(pushTrip()); p.push(pendFlush());"));
  assert.match(TR, /if\(!s\.active\)\{ clearInterval\(timer\); timer=null; retryEnd\(\); return; \}/);
  /* m-safety-contact-app (24/12, δηλωμένο): στο «online» ξαναγίνεται και ο έλεγχος δεύτερης εξόδου και το διάβασμα της επαφής· οι ίδιες δύο ενέργειες μένουν */
  assert.ok(TR.includes("window.addEventListener('online',function(){ if(load().active){ pushTrip(); pendFlush().then(endPaint,endPaint); setTimeout(o2After,4000); setTimeout(coCheck,6000); } else retryEnd(); if(Cl()) setTimeout(pullContact,2500); });"));
  assert.match(TR, /if\(!document\.hidden&&!load\(\)\.active\) setTimeout\(retryEnd,2000\);/);
});
test('new start: earlier trip of THIS device not confirmed as ended → closed silently on the server, only if still active', () => {
  assert.match(TR, /if\(d\.id&&d\.id!==nid&&\(d\.active\|\|d\.synced!==true\)&&!\(d\.noAlert&&!d\.sosAt&&!d\.naU\)&&!\(d\.tuid===''&&!d\.onSrv&&!d\.sosU\)&&!pendAdd\(sid\(d\),d\.naU\|\|tripU\(d\)\|\|\(d\.tuid===undefined\?'\?':''\),d\.hbk\)\) return full\(\);/ /* δηλωμένη αλλαγή DOT-M14-FINAL3: δεν γράφτηκε στην ουρά → η νέα έξοδος δεν ξεκινά */);
  /* m-safety-end2 (δηλωμένη αλλαγή): το PATCH έγινε pendOne — active σιωπηλά, alerted με μήνυμα, και επιβεβαίωση με ανάγνωση */
  assert.match(TR, /P\('&status=eq\.active',\{status:'done',done_sent:true\}\)/);
  assert.match(TR, /P\('&status=eq\.alerted',\{status:'done'\}\)/);
  assert.match(TR, /\n  setTimeout\(pendFlush,8000\);/);
});
test('What’s new 1.14.158 + version', () => {
  assert.match(SRC('v4/help.js'), /\['1\.14\.158',\[T\('Ασφάλεια: αν το «Τέλος εξόδου» δεν φτάσει στον server/);
  const v = SRC('version.js').match(/ALKYON_VERSION='([\d.]+)'/)[1]; assert.ok(SRC('v4/sw.js').includes("'alkyon4-" + v + "'"));
});
