// m-gear-pick (21/12/2026): «Ποιο ρίχνεις;» στη Νέα ρίψη — tkg/tkgs από τα καταχωρισμένα εργαλεία (tackle net|ll|trap), B.gearStart για τον Εξοπλισμό.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const s = fs.readFileSync(path.join(ROOT, 'v4/gear-view.js'), 'utf8');

test('Η ρίψη κρατά tkg + στιγμιότυπο tkgs με τα πεδία του m-tk-gear· χωρίς κομμάτι δεν γράφεται τίποτα νέο', () => {
  assert.match(s, /function tkSnap\(t\)\{ var o=\{name:String\(t\.name\|\|''\)\}; \['len','mesh','ht','nk','hooks','hsz','n','tgt'\]/);
  assert.match(s, /function tkStamp\(it,t\)\{ if\(t&&t\.id\)\{ it\.tkg=t\.id; it\.tkgs=tkSnap\(t\);/);
  assert.match(s, /function pickTk\(type,title,go\)\{ var L=tkOf\(type\), nn=type==='net'&&B\.nets&&B\.nets\.cy\(hereCy\(\)\);[^\n]*if\(!L\.length&&!nn\)\{ go\(null\); return; \}/, 'χωρίς καταχωρισμένα: όπως πριν, εκτός από δίχτυ στην Κύπρο (m-nets-zone, δηλωμένη αλλαγή)');
});
test('Ένα εργαλείο δεν έχει δύο ενεργές ρίψεις: το φύλλο δεν το ξεκινά και το startSet/haulNew το αγνοούν', () => {
  assert.match(s, /function tkBusy\(id\)\{ return !!id&&G\(\)\.items\.some\(function\(i\)\{ return i\.tkg===id&&\(i\.state==='setting'\|\|i\.state==='hauling'\|\|i\.state==='out'\); \}\); \}/);
  assert.equal((s.match(/if\(tk&&tkBusy\(tk\.id\)\)\{ delete tkPend\[tk\.id\]; return; \}/g) || []).length, 2);
  assert.match(s, /function startSet\(type,tk\)\{ if\(!tkFree\(tk\)\) return;/); assert.match(s, /function haulNew\(type,tk\)\{ if\(!tkFree\(tk\)\) return;/);
  assert.match(s, /if\(tkBusy\(tk\.id\)\|\|tkPend\[tk\.id\]\)\{ B\.toast\(/, 'διπλό πάτημα / απευθείας κλήση με id');
});
test('B.gearStart(τύπος[, id]) και B.gearTkBusy υπάρχουν· άγνωστος τύπος → false', () => {
  assert.match(s, /B\.gearStart=function\(type,tkId\)\{ if\(!TYPES\[type\]\) return false;/); assert.match(s, /B\.gearTkBusy=tkBusy;/);
});
