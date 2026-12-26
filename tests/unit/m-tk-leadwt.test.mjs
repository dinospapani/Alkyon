/* m-tk-leadwt (Εξοπλισμός, Dinos 24/12/2026 02:24 «Ναι»): βαρίδι / φελλός → «Ποια βάρη έχεις;», ποσότητα ανά βάρος,
   μία εγγραφή ανά βάρος («Οβίδα · 80 g»)· τα παλιά με πολλά βάρη μένουν ίδια· w πάντα σε γραμμάρια. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const V = readFileSync(new URL('../../v4/tackle-view.js', import.meta.url), 'utf8');
const blk = V.slice(V.indexOf('  /* m-tk-leadwt (Dinos 24/12'), V.indexOf("  var f=h('form'", V.indexOf('  /* m-tk-leadwt (Dinos 24/12')));

/* οι καθαρές συναρτήσεις του μπλοκ, με ψεύτικη Βιβλιοθήκη και μονάδες */
function mk({ spec = '', kind = 'sinker', oz = false } = {}) {
  const helpers = V.slice(V.indexOf('var LW_SUF='), V.indexOf("if(typeof B!=='undefined') B.tkLw="));
  const src = helpers + `;var awExtra=[],awE=[],awSel=[];` +
    blk.match(/var AW_SK=[^\n]*\n/)[0] +
    ['awFl', 'awR1', 'awLib', 'awDef', 'awOpts'].map((n) => (blk.match(new RegExp('  function ' + n + '\\(\\)\\{[^\\n]*|  function ' + n + '\\(g\\)\\{[^\\n]*')) || [''])[0]).join('\n') +
    ';return {awLib,awDef,awOpts};';
  const ak = { value: kind }, findLibRow = () => (spec ? ['acc', 'X', 'Y', { spec }] : null), Wu = () => (oz ? 'oz' : 'g');
  return new Function('ak', 'findLibRow', 'Wu', src)(ak, findLibRow, Wu);
}

test('default weights: sinkers 10–500 g (140 included), floats 0,5–30 g; in oz real oz sizes stored in grams', () => {
  assert.deepEqual(mk().awDef().slice(0, 5), [10, 20, 30, 40, 50]);
  assert.ok(mk().awDef().includes(140) && mk().awDef().includes(500), '140 g (bottom trolling) and 500 g (deep vertical)');
  assert.deepEqual(mk({ kind: 'float' }).awDef().slice(0, 3), [0.5, 1, 2]);
  assert.deepEqual(mk({ oz: true }).awDef().slice(0, 3), [28.3, 56.7, 85]);
  assert.deepEqual(mk({ kind: 'float', oz: true }).awDef().slice(0, 2), [0.5, 1], 'floats stay in grams');
});

test('Library spec: «60/80/100 g», «0,5, 0,75, 1 g» (comma = decimal without a space); «4+1 g» not split', () => {
  assert.deepEqual(mk({ spec: 'sinker · 60/80/100/120/150 g' }).awLib(), [60, 80, 100, 120, 150]);
  assert.deepEqual(mk({ kind: 'float', spec: 'float · 0,5, 0,75, 1, 1,5 g' }).awLib(), [0.5, 0.75, 1, 1.5]);
  assert.deepEqual(mk({ kind: 'float', spec: 'float · 1+1, 2+1 g' }).awLib(), [], 'ChatGPT P1');
  assert.deepEqual(mk({ spec: 'sinker · 80 g' }).awLib(), [], 'one weight → defaults');
});

test('form: buttons in place of the comma field, none pressed, own quantity per weight', () => {
  assert.match(blk, /T\('Ποια βάρη έχεις;','Which weights do you have\?'\)/);
  assert.match(blk, /L\.qt\.parentNode\.insertBefore\(awF,L\.qt\); L\.wt\.hidden=true;/);
  assert.match(blk, /if\(awQ\[g\]!=null\) awMem\[g\]=awQ\[g\]; delete awQ\[g\];/);
  assert.match(blk, /var g0=awSel\[0\]===g\?awSel\[1\]:awSel\[0\]; if\(awQ\[g0\]==null\|\|awQ\[g0\]===''\) awQ\[g0\]=\+qt\.value;/, '150 ×7 + 80 → 7 stays on 150');
  assert.match(blk, /Η «Ειδοποίηση όταν μείνουν» ισχύει σε κάθε βάρος\./);
  assert.match(V, /if\(awF\) awPaint\(\); \/\* m-tk-leadwt \*\//);
});

test('save: one record per weight in grams, name «… · 80 g», all or nothing, «n weights» with Undo', () => {
  assert.match(V, /if\(!e\)\{ if\(awK0\.length\)\{ o\.w=\[awK0\[0\]\];/);
  assert.match(V, /o\.name=lwNameA\(o\.name,awT\(o\.w\[0\]\)\)/); /* m-tk-p2fix (δηλωμένη): «Οβίδα 80 g» → «Οβίδα · 100 g» */
  assert.match(V, /if\(o\.type==='acc'&&!e&&awKs\.length>1&&mcOk\)\{ awKs\.slice\(1\)\.forEach/);
  assert.match(V, /o\.type==='acc'\?T\(' βάρη\.',' weights\.'\)/);
  assert.match(V, /T\('Δεν αποθηκεύτηκαν όλα τα βάρη\. Δοκίμασε ξανά\.','Not all weights were saved\. Try again\.'\)/);
  assert.match(V, /awKs=\[\]; if\(v==='acc'&&awOn\(\)\)\{/, 'no weights from an earlier tap');
});

test('duplicates: kind + brand + name (shape) + grams; old multi-weight records keep their shared quantity', () => {
  assert.match(blk, /function awKeyOf\(x\)\{ return \[acBase\(x\)\.toLowerCase\(\),String\(x\.brand\|\|''\)\.trim\(\)\.toLowerCase\(\),String\(x\.kind\|\|''\),acSig\(x\)\]\.join\('\|'\); \}/); /* m-tk-p2fix (δηλωμένη)· m-tk-acccol (δηλωμένη): + χρώματα με τη σειρά και φωσφοριζέ· χωρίς πεδία χρώματος το acBase είναι το lwStripA */
  assert.match(V, /function acBase\(x\)\{ return acCut\(lwStripA\(x&&x\.name\),x\|\|\{\}\)\[0\]; \}/);
  assert.match(blk, /T\(' βάρη μαζί, κοινή ποσότητα',' weights share one quantity'\)\+\(e\.qty!=null\?' \('\+e\.qty\+'\)':''\)/);
  assert.match(V, /else if\(awTouched&&awK0\.length\) o\.w=awMulti\?awK0:\[awK0\[0\]\];/);
});
