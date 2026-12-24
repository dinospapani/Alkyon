/* m-tk-p2fix (Εξοπλισμός, Dinos 24/12/2026 07:03 «Ναι»): «?» στο φύλλο «Άλλο χρώμα», όνομα «Οβίδα 80 g» χωρίς «·»,
   βάρος κομματιού στην επεξεργασία όταν αλλάζει το είδος. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const V = readFileSync(new URL('../../v4/tackle-view.js', import.meta.url), 'utf8');
const H = V.slice(V.indexOf('var LW_SUF='), V.indexOf("if(typeof B!=='undefined') B.tkLw="));
const { lwStrip, lwName } = new Function(H + ';return {lwStrip,lwName};')();

test('κατάληξη βάρους με ή χωρίς «·»', () => {
  assert.equal(lwStrip('Οβίδα 80 g'), 'Οβίδα');
  assert.equal(lwStrip('Οβίδα 80g'), 'Οβίδα');
  assert.equal(lwStrip('Οβίδα · 3,5 g'), 'Οβίδα');
  assert.equal(lwStrip('Jig 2 oz'), 'Jig');
  assert.equal(lwName('Οβίδα 80 g', '100 g'), 'Οβίδα · 100 g');
  assert.equal(lwName('Οβίδα · 80 g', '100 g'), 'Οβίδα · 100 g');
});
test('χωρίς βάρος στο τέλος: τίποτα δεν κόβεται', () => {
  for (const n of ['Αγκίστρι 2/0', 'PE 1,5', 'Savage Gear 3D Sardine', 'Rapala X-Rap 10', 'Ελιά 80 gr']) assert.equal(lwStrip(n), n);
});
test('φύλλο: «?» μένει «?» (όχι 1), − από 1 πάει στο «?», + από «?» στο 1', () => {
  assert.match(V, /n:q===''\|\|q==null\?'':Math\.max\(1,\+q\|\|1\)/);
  assert.match(V, /r\.n=r\.n===''\|\|r\.n<=1\?'':r\.n-1;/);
  assert.match(V, /r\.n=r\.n===''\?1:Math\.min\(999,r\.n\+1\);/);
  assert.match(V, /text:r\.n===''\?'\?':String\(r\.n\)/);
  assert.match(V, /if\(ok\[0\]\.n===''\) qSet\(null\);/);
});
test('επεξεργασία: το βάρος του κομματιού μένει και όταν αλλάζει το είδος', () => {
  assert.match(V, /if\(e&&kOld!==null\) awE\.forEach\(function\(g\)\{ if\(awSel\.indexOf\(g\)>=0&&awExtra\.indexOf\(g\)<0/);
});
