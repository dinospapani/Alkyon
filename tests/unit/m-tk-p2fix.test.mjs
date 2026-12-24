/* m-tk-p2fix (Εξοπλισμός, Dinos 24/12/2026 07:03 «Ναι»): «?» στο φύλλο «Άλλο χρώμα», όνομα «Οβίδα 80 g» χωρίς «·»,
   βάρος κομματιού στην επεξεργασία όταν αλλάζει το είδος. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const V = readFileSync(new URL('../../v4/tackle-view.js', import.meta.url), 'utf8');
const H = V.slice(V.indexOf('var LW_SUF='), V.indexOf("if(typeof B!=='undefined') B.tkLw="));
const { lwStrip, lwName, lwStripA, lwNameA } = new Function(H + ';return {lwStrip,lwName,lwStripA,lwNameA};')();

test('αξεσουάρ: κατάληξη βάρους με ή χωρίς «·»', () => {
  assert.equal(lwStripA('Οβίδα 80 g'), 'Οβίδα');
  assert.equal(lwStripA('Οβίδα 80g'), 'Οβίδα');
  assert.equal(lwStripA('Οβίδα · 3,5 g'), 'Οβίδα');
  assert.equal(lwNameA('Οβίδα 80 g', '100 g'), 'Οβίδα · 100 g');
  assert.equal(lwNameA('Οβίδα · 80 g', '100 g'), 'Οβίδα · 100 g');
  for (const n of ['Στριφτάρι 2/0', 'Ελιά 80 gr', 'Χάντρες 6 mm']) assert.equal(lwStripA(n), n);
});
test('τεχνητά (agent P0): το «27 g» του μοντέλου δεν κόβεται, μόνο το « · 27 g» που προσθέτει η εφαρμογή', () => {
  assert.equal(lwStrip('Silicone Gavun 27 g'), 'Silicone Gavun 27 g');
  assert.equal(lwStrip('3D Slim Jig Minnow 14 cm 80 g · Ροζ · 80 g'), '3D Slim Jig Minnow 14 cm 80 g · Ροζ');
  assert.equal(lwName('Tenya 140 g', '140 g'), 'Tenya 140 g · 140 g'.replace('Tenya 140 g · 140 g', 'Tenya 140 g · 140 g'));
  for (const n of ['Αγκίστρι 2/0', 'PE 1,5', 'Rapala X-Rap 10']) assert.equal(lwStrip(n), n);
  assert.match(V, /var wsf=\(t\.match\(LW_SUF\)\|\|\[''\]\)\[0\]; return base/);
});
test('φύλλο: «1» που φαίνεται γράφεται 1· ετικέτα όχι «0 τεμάχια» όταν όλα είναι «?»', () => {
  assert.match(V, /if\(ok\[0\]\.n===''\) qSet\(null\); else qSet\(ok\[0\]\.n\);/);
  assert.match(V, /sv\.textContent=!tot\(\)&&nu\?/);
});
test('φύλλο: «?» μένει «?» (όχι 1), − από 1 πάει στο «?», + από «?» στο 1', () => {
  assert.match(V, /n:q===''\|\|q==null\?'':Math\.max\(1,\+q\|\|1\)/);
  assert.match(V, /r\.n=r\.n===''\|\|r\.n<=1\?'':r\.n-1;/);
  assert.match(V, /r\.n=r\.n===''\?1:Math\.min\(999,r\.n\+1\);/);
  assert.match(V, /text:r\.n===''\?'\?':String\(r\.n\)/);
});
test('επεξεργασία: το βάρος του κομματιού μένει και όταν αλλάζει το είδος', () => {
  assert.match(V, /if\(e&&kOld!==null\) awE\.forEach\(function\(g\)\{ if\(awSel\.indexOf\(g\)>=0&&awExtra\.indexOf\(g\)<0/);
});
