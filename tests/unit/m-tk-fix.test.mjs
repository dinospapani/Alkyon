/* m-tk-fix (Κύμα 0 εξοπλισμού, 19/12/2026, brief claude/alkyon-m-tk-briefs-2026-12-19.md §1 + §3Β, Βήμα 0 claude/alkyon-m-tk-fix-step0-2026-12-19.md, Dinos 21:18 «Ναι»).
   Έλεγχοι κώδικα και λογικής· ο έλεγχος στον browser: tests/run.py «m-tk-fix». */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, FakeServer, device } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const V = SRC('v4/tackle-view.js'), C = SRC('v4/tackle-core.js'), CSS = SRC('v4/log.css'), ST = SRC('v4/store.js');
const fnSrc = (s, name) => { const i = s.indexOf('function ' + name + '('); assert.ok(i >= 0, name); let d = 0, j = s.indexOf('{', i); for (; j < s.length; j++) { if (s[j] === '{') d++; else if (s[j] === '}' && --d === 0) break; } return s.slice(i, j + 1); };

test('m-tk-fix 1: one «Model» field; «Enter…» only when both model and brand are empty; old items with a different brand keep both', () => {
  assert.match(V, /var L=\{nm:fld\(T\('Μοντέλο','Model'\)/);
  assert.match(V, /brOld=!!br\.value/);
  assert.match(V, /L\.br\.hidden=s\|\|!brOld;/);
  assert.match(V, /if\(on\) L\.br\.hidden=lc\|\|!brOld;/);
  assert.match(V, /else if\(!name\)\{ name=br\.value\.trim\(\); if\(!name\)\{ err\.textContent=T\('Γράψε μοντέλο\.','Enter a model\.'\);/);
  assert.doesNotMatch(V.slice(V.indexOf('function form(')), /err\.textContent=T\('Γράψε όνομα\.','Enter a name\.'\); nm\.focus\(\)/, 'the old required-name check is gone');
});

test('m-tk-fix 2: examples per kind — the rod no longer shows a reel', () => {
  const m = /var NMPH=(\{[^;]*\});/.exec(V); assert.ok(m);
  const NMPH = Function('return ' + m[1])();
  assert.ok(!/Vanquish/.test(NMPH.rod.join(' ')), 'rod example is not a reel');
  assert.match(NMPH.reel[0], /Vanquish 4000/);
  for (const k of ['rod', 'reel', 'line', 'leader', 'hook', 'lure', 'acc', 'gun', 'other']) assert.ok(NMPH[k] && NMPH[k][0] && NMPH[k][1], k);
  assert.match(V, /nm\.placeholder=s\?T\('Όνομα σετ \(προαιρετικό\)','Set name \(optional\)'\):nmPh\(v\);/);
  assert.doesNotMatch(V, /T\('π\.χ\. Shimano Vanquish 4000','e\.g\. Shimano Vanquish 4000'\)/);
});

test('m-tk-fix 3: Save sits in an opaque full-width bar (like .bfsavebar), hidden with the keyboard; scroll padding keeps Camera/Gallery visible', () => {
  /* m-tk-lib (δηλωμένη αλλαγή): στη μπάρα μπαίνει πρώτα το κρυφό «Αποθήκευση & επόμενο» (nxtB)· το Αποθήκευση μένει το submit της ίδιας μπάρας */
  /* m-tk-form (δηλωμένη αλλαγή): «＋ Άλλο χρώμα» και «Αποθήκευση & επόμενο» σε μία σειρά (tksec) πάνω από το Αποθήκευση */
  /* m-tk-accsave (δηλωμένη αλλαγή, brief §2.3): το μήνυμα που σταματά την αποθήκευση (err) είναι πρώτο μέσα στη μπάρα */
  assert.match(V, /h\('div',\{class:'tksavebar'\},err,h\('div',\{class:'tksec'\},samB,nxtB\),h\('button',\{class:'btn pri full',type:'submit'/);
  assert.match(CSS, /\.bform \.tksavebar\{position:sticky;bottom:calc\(-18px - var\(--safe-b,0px\)\);[^}]*background:var\(--bg\)/);
  assert.match(CSS, /\.sheet\.tkform \.body\{scroll-padding-bottom:96px\}/);
  assert.match(CSS, /body\.kbon \.sheet \.bform \.tksavebar\{display:none!important\}/);
  assert.doesNotMatch(CSS, /\.bform:has\(\.tkpickw\)>\.btn\.pri\.full\{/, 'the old see-through sticky button rules are gone');
});

test('m-tk-fix 4: no empty «match» frame', () => {
  assert.match(V, /mb=matchBox\(cpx\); chkOut\.replaceChildren\(\); if\(mb\.childNodes\.length\) chkOut\.append\(mb\);/);
  assert.match(CSS, /\.tkmatch:empty,\.tkmatchw:empty\{display:none\}/);
});

test('m-tk-fix 5–6: «Water» empty when not chosen (no «sea & fresh»), lower in the form; «Quantity not tracked ›»; rod and reel without Quantity', () => {
  assert.doesNotMatch(V, /T\('θάλασσα & γλυκό','sea & fresh'\)/);
  assert.match(V, /wtx=wa\.value==='sea'\?T\('θάλασσα','sea'\):wa\.value==='fresh'\?T\('γλυκό νερό','fresh water'\):'';/);
  assert.match(V, /var WA=\[\['sea',T\('Θάλασσα','Sea'\)\],\['fresh',T\('Γλυκό νερό','Fresh water'\)\]\]/);
  assert.match(V, /L\.sn,L\.nt,L\.wa,wchF,phRow,/);
  /* m-tk-form (δηλωμένη αλλαγή): το κείμενο που ζήτησε το ChatGPT 19/12 */
  assert.match(V, /T\('Δεν μετράω ποσότητα','I don’t track quantity'\)/);
  assert.doesNotMatch(V, /qv\.textContent=qt\.value===''\?'–'/, 'no «–» that looks like the minus button');
  assert.match(V, /L\.qt\.hidden=s\|\|v==='rod'\|\|v==='reel';/);
  assert.match(V, /if\(v==='rod'\|\|v==='reel'\)\{ if\(e&&e\.qty!=null&&e\.type===v\) o\.qty=e\.qty; \}/, 'rod/reel keep only the stored qty, never a hidden new one');
});

test('m-tk-fix 7: set «☑ Automatically at trip start» (techniques only when ticked) · full «Spearfishing» · «Search the Library» with a search icon', () => {
  /* m-tk-form (δηλωμένη αλλαγή): «Αυτόματη επιλογή στην έναρξη εξόδου» (ChatGPT 19/12) */
  assert.match(V, /T\('Αυτόματη επιλογή στην έναρξη εξόδου','Pick automatically at trip start'\)/);
  assert.match(V, /delete o\.techs0; if\(tsAuto\.checked\) o\.techs=tsOn\.slice\(\); else if\(tsOn\.length\) o\.techs0=tsOn\.slice\(\);/, 'unticking keeps the techniques (techs0), only auto-pick stops');
  assert.match(V, /if\(tsAuto\.checked&&!tsOn\.length\)\{ err\.textContent=T\('Διάλεξε τουλάχιστον μία τεχνική για την Έναρξη εξόδου\.'/);
  assert.doesNotMatch(V, /when you pick a pair with this technique/);
  assert.match(CSS, /\.tkkind \.tkpk\.tkpkmore small\{white-space:normal;/);
  assert.match(V, /B\.icon\('search'\),h\('span',\{class:'tkbrl',text:T\('Βιβλιοθήκη','Library'\)\}\)/, 'short visible text (ChatGPT 21:42: no 2-line wrap)');
  assert.match(V, /brw\.setAttribute\('aria-label',T\('Βιβλιοθήκη · αναζήτηση','Library · search'\)/, 'accessible name starts with the visible text');
  assert.doesNotMatch(V, /'📚 '\+T\('Βιβλιοθήκη','Library'\)/);
});

test('m-tk-fix 7: decimal formatter — comma in Greek (PE 0,8 · 5,2:1), never in «#3.0», versions or words; English keeps the point', () => {
  const src = fnSrc(C, 'decTxt');
  const mk = en => Function('B', src + '; return decTxt;')({ EN: en });
  const el = mk(false), en = mk(true);
  assert.equal(el('PE 0.8'), 'PE 0,8');
  assert.equal(el('FC 0.35 · 1.93 m'), 'FC 0,35 · 1,93 m');
  assert.equal(el('4000 · 5.2:1'), '4000 · 5,2:1');
  assert.equal(el('PE1.5'), 'PE1,5');
  assert.equal(el('#3.0 · 15 g'), '#3.0 · 15 g');
  assert.equal(el('Egi #2.5/#3.0'), 'Egi #2.5/#3.0');
  assert.equal(el('#2.5/3.0'), '#2.5/3.0');
  assert.equal(el('PE 0.6/0.8'), 'PE 0,6/0,8', 'slash lists all converted (agent P1)');
  assert.equal(el('FC 0.35,0.4'), 'FC 0.35,0.4', 'comma lists left as they are (never «0,35,0,4»)');
  assert.equal(el('V2.0'), 'V2.0');
  assert.equal(el('1.14.332'), '1.14.332');
  assert.equal(el('2,7 m'), '2,7 m');
  assert.equal(en('PE 0.8'), 'PE 0.8');
  assert.match(V, /m\.push\(B\.tkDec\('PE '\+frd\(it\.pe\)\)\)/);
  assert.match(V, /spRow\._v\.textContent=B\.tkDec\(/);
});

test('m-tk-fix 8 (T3): every Undo reverts only what changed, on the current record (no old record written over)', () => {
  assert.doesNotMatch(V, /prev\.forEach\(put\)/);
  assert.doesNotMatch(V, /fn:function\(\)\{ put\(prev\);/);
  assert.doesNotMatch(V, /fn:function\(\)\{ put\(e\); draw\(\); \}/);
  /* m-tk-main (δηλωμένη αλλαγή test): + 1 ακόμα χρήση (Έκανα σέρβις / Άλλαξα νήμα στην κάρτα Προσοχής) */
  /* m-tk-stock-b (δηλωμένη αλλαγή test, ChatGPT γύρος 5): + 1 χρήση στο boxMovesOr (αποτυχία μετακίνησης ποσότητας → όλα πίσω) */
  assert.equal((V.match(/undoDiff\(pairs\)\(\)/g) || []).length, 3, 'organise, select, service/line; delete box, boxMovesOr and add lures use the checked steps (M13.35 30/12, declared; run for real in m-tk-boxes)');
  for (const f of ['organise(list)', 'function apply(fn,msg)', 'function svcDone(']) { const i = V.indexOf(f); assert.ok(i >= 0 && V.indexOf('undoDiff(pairs)()', i) > i, f); }
  assert.match(V, /undoDiff\(\[\[e,o2\]\]\)\(\)/, 'archive');
  assert.match(V, /fn:function\(\)\{ qtyAdj\(x\.id,\+1,bx\); draw\(\); \}/, '−1 long-press'); // δηλωμένη (m-tk-stock-b): η Αναίρεση επιστρέφει στο ίδιο κουτί
});

test('m-tk-fix 8 (T3): undoDiff / qtyAdj logic — a change made in between stays', () => {
  const db = {};
  const env = { byId: () => Object.assign({}, db), put: o => { db[o.id] = JSON.parse(JSON.stringify(o)); return true; } };
  const make = Function('byId', 'put', fnSrc(V, 'tkJ') + fnSrc(V, 'undoDiff') + fnSrc(V, 'qtyAdj') + '; return {undoDiff, qtyAdj};');
  const { undoDiff, qtyAdj } = make(env.byId, env.put);
  db.L1 = { id: 'L1', type: 'lure', name: 'A', qty: 3 };
  qtyAdj('L1', -1); assert.deepEqual([db.L1.qty, db.L1.lost], [2, 1]);
  db.L1 = Object.assign({}, db.L1, { qty: 7, name: 'B' });              // άλλο κινητό / άλλη ενέργεια στο μεταξύ
  qtyAdj('L1', +1); assert.deepEqual([db.L1.qty, db.L1.lost, db.L1.name], [8, undefined, 'B'], '+1 on the current value, not the old 3');
  // μαζική αλλαγή κουτιού → αλλαγή ονόματος στο μεταξύ → Αναίρεση: το κουτί γυρίζει, το όνομα μένει
  const before = { id: 'L2', type: 'lure', name: 'X', techs: ['cast'] }, after = Object.assign({}, before, { boxId: 'jig', box: 'Jigging' });
  db.L2 = Object.assign({}, after, { name: 'Y' });
  assert.equal(undoDiff([[before, after]])(), 1);
  assert.deepEqual([db.L2.boxId, db.L2.box, db.L2.name, db.L2.techs], [undefined, undefined, 'Y', ['cast']]);
  // πεδίο που ξανάλλαξε στο μεταξύ (άλλο κουτί) δεν πατιέται
  db.L3 = { id: 'L3', type: 'lure', boxId: 'cast', box: 'Ρίψεις' };
  assert.equal(undoDiff([[{ id: 'L3', type: 'lure' }, { id: 'L3', type: 'lure', boxId: 'jig', box: 'Jigging' }]])(), 0);
  assert.equal(db.L3.boxId, 'cast');
  // −1 στο 0: τίποτα (όχι φάντασμα +1 στην Αναίρεση)
  db.L4 = { id: 'L4', type: 'lure', qty: 0 };
  assert.equal(qtyAdj('L4', -1), false); assert.deepEqual([db.L4.qty, db.L4.lost], [0, undefined]);
  // σβησμένο κομμάτι: τίποτα
  assert.equal(undoDiff([[{ id: 'ZZ' }, { id: 'ZZ', archived: true }]])(), 0);
});

test('m-tk-fix 9 (T5): accessories count the same way in reminders, list warning and −1', () => {
  assert.match(V, /function countable\(x\)\{ return !!x&&\(x\.type==='hook'\|\|x\.type==='lure'\|\|x\.type==='acc'\); \}/);
  /* m-tk-form (δηλωμένη αλλαγή): ίδιος κανόνας μέσω isLow (countable + ποσότητα ≤ όριο, χωρίς όριο = 2) */
  assert.match(V, /function lowAt\(x\)\{ var n=parseInt\(x&&x\.lowAt,10\); return isNaN\(n\)\?2:n; \}/);
  assert.match(V, /function isLow\(x\)\{ var t=lowAt\(x\); return !!x&&t>=0&&countable\(x\)&&x\.qty!=null&&\+x\.qty<=t; \}/);
  assert.match(V, /if\(isLow\(it\)\) out\.low\.push\(it\);/);
  assert.match(V, /if\(isLow\(x\)\) warn=/);
  assert.match(V, /function lostOne\(x,box\)\{ if\(!\(countable\(x\)&&x\.qty>0\)\) return false;/); // δηλωμένη (m-tk-stock-b): + κουτί
  assert.match(V, /if\(countable\(e\)&&e\.qty>0\) qa\.push\(/);
  assert.match(V, /if\(countable\(x\)\) B\.longPress\(card,function\(\)\{ lostOne\(x\); \}\);/, 'long-press −1 on accessory cards too');
});

test('m-tk-fix 10: shopping list and tackle units in the backup (SETK) — never in store.js SETS', () => {
  const m = /var SETK=(\[[^\]]*\]);/.exec(C); assert.ok(m);
  const SETK = Function('return ' + m[1])();
  for (const k of ['alkyon-tk-shop', 'alkyon-tk-units', 'alkyon-tk-units-set', 'alkyon-lure-bags']) assert.ok(SETK.includes(k), k);
  assert.doesNotMatch(ST.match(/var SETS=\[[^\]]*\]/)[0] /* δηλωμένη αλλαγή m14 (Μ13.43): το store.js το φυλάει τοπικά στην αλλαγή λογαριασμού· στο SETS δεν μπαίνει */, /alkyon-tk-shop|alkyon-tk-units/, 'not synced as one blob');
});

test('m-tk-fix 11 (T4): bags keep box names; deleting a box removes it from bags (with Undo); no raw «c:…» label', () => {
  /* δηλωμένη αλλαγή (m-tk-stock-a, 22/12): οι τσάντες ζουν πλέον σε εγγραφές stock· ίδιοι έλεγχοι, με τα πραγματικά store.js + tackle-core.js */
  const d = device(new FakeServer()); d.load('v4/tackle-core.js'); const B = d.ctx.AK, J = x => JSON.parse(JSON.stringify(x));
  B.lureBags.save({ n: 'Βάρκα', boxes: ['jig', 'c:mj1abc23', 'c:παλιό'], nm: { 'c:mj1abc23': 'Βαθιά Λάτσι', jig: 'Jigging' } });
  let g = B.lureBags.list()[0];
  assert.deepEqual(J(g.nm), { 'c:mj1abc23': 'Βαθιά Λάτσι' }, 'only own boxes are named');
  assert.equal(B.lureBox.label('c:mj1abc23'), 'Βαθιά Λάτσι', 'an emptied box keeps its name');
  assert.equal(B.lureBox.label('c:zz9yy8xx'), 'Κουτί', 'unknown generated key → «Box», not «zz9yy8xx»');
  assert.equal(B.lureBox.label('c:παλιό'), 'παλιό');
  assert.equal(B.lureBox.label('c:jigs2024'), 'jigs2024', 'a legacy name-derived key is not mistaken for a generated one');
  const undo = B.lureBags.dropBox('c:mj1abc23');
  g = B.lureBags.list()[0];
  assert.deepEqual([J(g.boxes), g.nm], [['jig', 'c:παλιό'], undefined]);
  undo();
  g = B.lureBags.list()[0];
  assert.deepEqual(J([g.boxes, g.nm]), [['jig', 'c:mj1abc23', 'c:παλιό'], { 'c:mj1abc23': 'Βαθιά Λάτσι' }]);
  assert.equal(B.lureBags.dropBox('nope'), null);
  assert.match(V, /r=B\.lureBags\.dropAll\(b\.k,/, 'M13.35 (declared): the form deletes with checked steps'); assert.doesNotMatch(V, /lureBags\.dropBox\(/);
  /* m-tk-listb A+B (Dinos 29/12, δηλωμένη): το φύλλο με τα chips της τσάντας έγινε σελίδα μεγάλου κουτιού· «σβήστηκε αλλού», ταυτόχρονες αλλαγές και Αναίρεση τρέχουν στο tests/unit/m-tk-boxes */
  assert.match(V, /r=B\.lureBags\.move\(k,from,to,inside\)/); assert.match(V, /gone:T\('Το μεγάλο κουτί σβήστηκε από άλλη συσκευή\.'/);
  assert.match(V, /bxName\(k\)===T\('Κουτί','Box'\)&&!B\.lureBags\.boxName\(k\)\)\{ nameSheet\(/, 'the generic «Box» label is never stored as a name');
});
