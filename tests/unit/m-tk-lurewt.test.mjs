/* m-tk-lurewt (Εξοπλισμός, Dinos 23/12/2026 23:07 «Ναι»): τεχνητό με πολλά βάρη στη Βιβλιοθήκη → «Ποια βάρη έχεις;»,
   ποσότητα ανά βάρος, μία εγγραφή ανά βάρος («Μοντέλο · Χρώμα · 80 g»)· τα παλιά με πολλά βάρη μένουν ίδια. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const V = readFileSync(new URL('../../v4/tackle-view.js', import.meta.url), 'utf8');
const CSS = readFileSync(new URL('../../v4/log.css', import.meta.url), 'utf8');

/* οι βοηθητικές του module, χωρίς DOM */
const helpers = V.slice(V.indexOf('var LW_SUF='), V.indexOf("if(typeof B!=='undefined') B.tkLw="));
const L = new Function(helpers + '; return {LW_SUF, lwStrip, lwName, lwNum};')();

test('weight suffix: stripped, never doubled, never cut', () => {
  assert.equal(L.lwStrip('Saltiga SL Jig · Ροζ · 100 g'), 'Saltiga SL Jig · Ροζ');
  assert.equal(L.lwStrip('Saltiga SL Jig · 3.5 oz'), 'Saltiga SL Jig');
  assert.equal(L.lwStrip('Saltiga SL Jig · 7,5 g'), 'Saltiga SL Jig');
  assert.equal(L.lwStrip('Espetit Jerk SP 120'), 'Espetit Jerk SP 120', 'a size in the model name is not a weight suffix');
  assert.equal(L.lwName('Saltiga SL Jig · Ροζ · 100 g', '130 g'), 'Saltiga SL Jig · Ροζ · 130 g');
  assert.equal(L.lwName('Saltiga SL Jig', '80 g'), 'Saltiga SL Jig · 80 g');
  const long = L.lwName('x'.repeat(200), '200 g');
  assert.ok(long.length <= 120 && long.endsWith(' · 200 g'), 'a long name keeps the weight');
  assert.equal(L.lwNum('3,5'), 3.5); assert.equal(L.lwNum('3.5'), 3.5); assert.ok(Number.isNaN(L.lwNum('')));
});

test('Library fill: many weights → none in the field; one weight → as before', () => {
  assert.match(V, /if\(d\.w\) set\(wt,d\.w\.length>1\?'':d\.w\.map\(W\)\.join\(', '\)\);/);
});

test('one place to pick the weight: not in «Size», the text field hidden', () => {
  assert.doesNotMatch(V, /szPanel\.append\(h\('small',\{class:'sub',text:T\('Βάρος','Weight'\)\}\)\)/);
  assert.match(V, /if\(S0\.length<2\)\{ szRow\.classList\.add\('lrnone'\); \}/);
  assert.match(V, /L\.wt\.hidden=!!\(r&&modelW\(\)\.length\)\|\|lwOn\(\);/);
  assert.match(V, /colBox,L\.co,lwF,qtyRow,mcB,/, 'after the colour, before the quantity');
});

test('form: «Which weights do you have?», none pressed, own quantity per weight, no transfer between weights', () => {
  assert.match(V, /T\('Ποια βάρη έχεις;','Which weights do you have\?'\)/);
  assert.match(V, /if\(on&&k!==lwKey\)\{ if\(lwKey!==null\|\|!e\)\{ lwSel=e\?/, 'another model starts with none pressed');
  assert.match(V, /if\(lwQ\[g\]!=null\) lwMem\[g\]=lwQ\[g\]; delete lwQ\[g\];/, 'unpress keeps the number for this form');
  assert.match(V, /var rows=!e&&lwSel\.length>1; lwRowsEl\.hidden=!rows; qtyRow\.hidden=rows;/);
  assert.match(V, /lwSel\.length\+' lures will be saved'/); assert.match(V, /'Θα αποθηκευτούν '\+lwSel\.length\+' τεχνητά'/);
  assert.match(V, /if\(!e&&lwSel\.length===1&&i>=0\)\{ var q1=lwQ\[lwSel\[0\]\]; qSet\(q1===''\|\|q1==null\?null:\+q1\); \}/, 'back to one weight: its own number (ChatGPT P1)');
});

test('save: one record per weight, all or nothing, Undo only the unchanged', () => {
  assert.match(V, /if\(!e&&!lwK0\.length&&!lwNoOk\)\{ mcExtra=mcX; lwNx=nx0; lwAskShow\('none'\); return; \}/, 'the extra colours survive the question');
  assert.match(V, /o\.name=lwName\(o\.name,\(\+o\.w\[0\]\)\+' g'\)/, 'the stored suffix is always in grams (ChatGPT P2)');
  assert.match(V, /lwKs\.slice\(1\)\.forEach\(function\(g,i\)\{ if\(!mcOk\) return; var c2=Object\.assign\(\{\},o,\{id:'tk'\+Date\.now\(\)\.toString\(36\)\+'w'\+i/);
  assert.match(V, /if\(put\(c2,\{quiet:true\}\)\)\{ mcN\+\+; mcIds\.push\(c2\.id\); \} else mcOk=false;/, 'extra colours: no «Try again» sheet that saves only one');
  assert.match(V, /if\(!mcOk\)\{ \[o\.id\]\.concat\(mcIds,hzIds\)\.forEach\(function\(id\)\{ S\(\)\.remove\('tackle',id\);/);
  assert.match(V, /mcExtra=\[\]; if\(busy\) return; lwKs=\[\];/, 'no weights from an earlier tap');
  assert.match(V, /\(o\.type==='lure'\?T\(' τεχνητά\.',' lures\.'\):o\.type==='acc'\?T\(' βάρη\.',' weights\.'\):T\(' μεγέθη\.',' sizes\.'\)\)/); /* m-tk-leadwt (declared): + βάρη αξεσουάρ */
});

test('duplicates, old records, colour change keeps the weight', () => {
  assert.match(V, /P\.indexOf\(String\(x\.color\|\|''\)\.trim\(\)\.toLowerCase\(\)\+'\|'\+\(\+x\.w\[0\]\)\)>=0/, 'colour + weight, also the sheet rows (agent P1)');
  assert.match(V, /T\('Θέλω χωριστό','I want a separate one'\)/);
  assert.match(V, /T\(' βάρη μαζί, κοινή ποσότητα',' weights share one quantity'\)/);
  assert.match(V, /var wsf=\(t\.match\(LW_SUF\)\|\|\[''\]\)\[0\]; if\(wsf\) wsf=' · '\+wsf\.replace\(.*?\); return base\+\(curCo\(\)\?' · '\+curCo\(\):''\)\+wsf;/, 'agent P0'); /* m-tk-p2fix (δηλωμένη): η κατάληξη γίνεται πάντα « · 80 g» */
  assert.match(V, /u\.length\+T\(' παραλλαγές',' variants'\)/, 'group label: variants, not colours (ChatGPT P2)');
});

test('sheet «＋ Another colour»: rows from the pressed weights, weight from a list, duplicates merged', () => {
  assert.match(V, /rows=lwS&&lwSel\.length>1\?lwSel\.map\(function\(g\)/);
  assert.match(V, /wi=lwS\?h\('select',/);
  assert.match(V, /if\(d\) d\.n=d\.n===''\|\|r\.n===''\?'':Math\.min\(999,d\.n\+r\.n\); else ok\.push/); /* m-tk-p2fix (δηλωμένη): «?» + μετρημένο = «?» */
  assert.match(V, /mcB\.textContent='＋ '\+T\('Άλλο χρώμα','Another colour'\)/);
});

test('CSS: weight chips fit 4 a row at 360 (also «1.75 oz»), 44 px', () => {
  assert.match(CSS, /\.tklwg\{grid-template-columns:repeat\(auto-fill,minmax\(68px,1fr\)\)\}/);
  assert.match(CSS, /\.tkhzg \.tkhzc\{min-height:44px;/);
  assert.match(CSS, /\.tkmcw select\{min-height:44px;/);
});
