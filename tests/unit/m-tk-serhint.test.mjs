/* m-tk-serhint (Εξοπλισμός, Dinos 24/12/2026 05:41 «Ναι»): η σημείωση «η βιβλιοθήκη έχει μόνο τη σειρά»
   δείχνει το παράδειγμα PE / lb / m μόνο σε νήμα / πετονιά· αγκίστρι, βαρίδι, φελλός: καμία γραμμή (έχουν κουμπιά). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const V = readFileSync(new URL('../../v4/tackle-view.js', import.meta.url), 'utf8');
const line = V.split('\n').find((l) => l.includes("varPick(r,rows){"));
const i0 = V.indexOf('  function varPick(r,rows){'), i1 = V.indexOf('varBox.append(h(\'small\',{class:\'sub\',text:T(\'Ποιο μέγεθος έχεις;', i0);
const head = V.slice(i0, i1);

function run(r) {
  const box = { hidden: true, kids: [], replaceChildren() { this.kids = []; }, append(x) { this.kids.push(x); } };
  const src = head.replace('  function varPick(r,rows){', '') + 'return "VARS";';
  const out = new Function('r', 'rows', 'varsOf', 'varBox', 'h', 'T', src)(r, [], () => [], box, (t, o) => o.text, (a) => a);
  return { out, box };
}

test('υπάρχει η φρουρά πριν από το κείμενο', () => {
  assert.ok(line);
  assert.match(head, /m-tk-serhint/);
});
test('αγκίστρι σειρά χωρίς μεγέθη → καμία γραμμή (κουτί κρυφό)', () => {
  const { out, box } = run(['hook', 'Gamakatsu', 'Assist Hook', { spec: 'σειρά' }]);
  assert.notEqual(out, 'VARS'); assert.equal(box.hidden, true); assert.equal(box.kids.length, 0);
});
test('βαρίδι / φελλός → καμία γραμμή· άλλο αξεσουάρ → γενικό κείμενο χωρίς PE', () => {
  for (const kind of ['sinker', 'float']) { const { box } = run(['acc', 'X', 'Y', { spec: 'σειρά', kind }]); assert.equal(box.hidden, true); assert.equal(box.kids.length, 0); }
  const { box } = run(['acc', 'X', 'Y', { spec: 'σειρά', kind: 'swivel' }]);
  assert.equal(box.kids.length, 1); assert.doesNotMatch(box.kids[0], /PE|lb/);
});
test('νήμα → PE · lb · m· πετονιά (fluorocarbon) → mm · lb · m, χωρίς PE', () => {
  const a = run(['line', 'Daiwa', 'UVF Saltiga', { spec: 'σειρά' }]).box; assert.equal(a.kids.length, 1); assert.match(a.kids[0], /PE 1,5 · 20 lb · 150 m/);
  const b = run(['leader', 'Seaguar', 'Red Label', { spec: 'σειρά' }]).box; assert.equal(b.kids.length, 1); assert.match(b.kids[0], /0,40 mm · 20 lb · 50 m/); assert.doesNotMatch(b.kids[0], /PE/);
});
test('καλάμι, μηχανή, τεχνητό → γενικό κείμενο, χωρίς PE / lb', () => {
  for (const k of ['rod', 'reel', 'lure']) { const { box } = run([k, 'Shimano', 'Technium', { spec: 'σειρά' }]); assert.equal(box.kids.length, 1); assert.match(box.kids[0], /μόνο τη σειρά/); assert.doesNotMatch(box.kids[0], /PE|lb/); }
});
