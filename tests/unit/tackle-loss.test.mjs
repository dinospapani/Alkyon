/* tackle-loss (6/12/2026, 1.14.150, brief claude/alkyon-tackle-loss-brief-2026-12-06.md, Dinos 10:15 «Εγκρίνω, Ναι και στα 3»).
   «Έχασα εξοπλισμό» χωρίς ψάρι: μέσα στην έξοδο (tkLoss), ποτέ ως ψάρι. Ο έλεγχος στον browser: tests/run.py «tackle-loss». */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const TR = SRC('v4/trip.js'), BF = SRC('v4/bite-form.js'), MV = SRC('v4/map-view.js'), LV = SRC('v4/log-view.js'), LA = SRC('v4/lure-adv.js');
const ver = s => s.split('.').map(Number), atLeast = (v, w) => { const a = ver(v), b = ver(w); for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i]; return true; };
test('tackle-loss: kept in the trip (state while running, trip record at the end), never as a catch', () => {
  assert.match(TR, /function lossAdd\(x\)\{ var s=load\(\); if\(!s\.active\|\|!x\) return false; if\(x\.lid&&\(s\.tkLoss\|\|\[\]\)\.some\(function\(e\)\{ return e\.lid===x\.lid; \}\)\) return true; s\.tkLoss=\(s\.tkLoss\|\|\[\]\)\.concat\(\[x\]\); save\(s\);/); /* m-tk-lossn (δηλωμένη): γυρίζει πραγματικό αποτέλεσμα, όχι δεύτερη φορά το ίδιο lid */
  assert.match(TR, /if\(Array\.isArray\(s\.tkLoss\)&&s\.tkLoss\.length\) rec\.tkLoss=s\.tkLoss\.slice\(\);/);
  const sheet = BF.slice(BF.indexOf('B.tkLossSheet=function('), BF.indexOf("sh=B.sheet({title:T('Έχασα εξοπλισμό','Lost tackle'),body:body,onclose:done}); };"));
  assert.doesNotMatch(sheet, /save\('bites'/, 'no catch record is written');
  assert.match(TR, /\|\|\(Array\.isArray\(s\.tkLoss\)&&s\.tkLoss\.length\)\) s\.recw\.k=1;/, 'declared loss marks the trip as kept'); assert.match(TR, /if\(s\.recw\.k\|\|[^\n]*\{ keep\(\); return; \}/, 'a short trip with a declared loss is kept');
});
test('tackle-loss: −1 only where it makes sense (not metres of leader), +1 on undo/delete', () => {
  assert.match(BF, /var LOSST=\['lure','hook','acc','line','leader'\];/);
  assert.match(BF, /if\(len\)\{ if\(mm&&o\.qty!=null\) o\.qty=Math\.max\(0,Math\.round\(\(\(\+o\.qty\|\|0\)\+d\*mm\)\*10\)\/10\); \}/, 'line/leader: metres');
  assert.match(BF, /T\('Σου έμειναν ','You have '\)/, 'remaining-metres warning');
  assert.doesNotMatch(BF, /used1\.length===1/, 'm-tk-lossn (δηλωμένη, Λ3): κανένα νήμα προεπιλεγμένο'); assert.match(BF, /var need=a\.filter\(function\(x\)\{ return x\.type==='line'&&!sel\[x\.id\]\.m&&!sel\[x\.id\]\.dk; \}\); sv\.disabled=!!need\.length;/, 'κύριο νήμα: μέτρα ή «Δεν ξέρω»');
  assert.doesNotMatch(BF, /nameN\[n\]>1/, 'm-tk-lossn (δηλωμένη): φεύγουν τα #1/#2, ξεχωρίζει το διακριτικό'); assert.match(BF, /function lossDet\(x\)\{/);
});
/* trip-fish-loss 1.14.157 (Dinos 6/12 14:52, δηλωμένη αλλαγή): η ερώτηση έρχεται σε κάθε έξοδο (και ψαροντούφεκο)· μένει: όχι αν δηλώθηκε ήδη απώλεια. */
test('tackle-loss: button in the 🐟 menu only during a trip; question at End trip unless a loss was already declared', () => {
  assert.match(MV, /if\(B\.tkLossSheet&&B\.trip&&B\.trip\.active&&B\.trip\.active\(\)\)\{/);
  assert.match(TR, /loss=function\(\)\{ lossQuestion\(id,s,sum\); \}, sea=function\(\)\{ seaQuestion\(id,pos,loss\); \}/);
  assert.match(TR, /if\(\(Array\.isArray\(s\.tkLoss\)&&s\.tkLoss\.length\)\|\|!B\.tkLossSheet\)\{ go\(\); return; \}/);
});
test('tackle-loss: Logbook › Trip card and «Where I lose lures» read trip losses with a position', () => {
  assert.match(LV, /h\('h2',\{text:T\('Χαμένος εξοπλισμός','Lost tackle'\)\}\)/);
  assert.match(LA, /if\(e&&e\.lat!=null&&!e\.posOld\) src\.push\(\{tkLost:e\.tk\|\|\[\],lat:e\.lat,lon:e\.lon/);
});
test('tackle-loss: «What\'s new» 1.14.150 ΕΛ/EN + How it works, version', () => {
  const H = SRC('v4/help.js'); assert.match(H, /\['1\.14\.150',\[T\('Έξοδος: νέο «Έχασα εξοπλισμό»/); assert.match(H, /Trip: new «Lost tackle» \(hold the «fish»\)/);
  assert.match(H, /Lost tackle: on a trip, hold the green «fish» › «Lost tackle»/);
  const v = SRC('version.js').match(/ALKYON_VERSION='([\d.]+)'/)[1]; assert.ok(atLeast(v, '1.14.150'), v); assert.ok(SRC('v4/sw.js').includes("'alkyon4-" + v + "'"));
});
