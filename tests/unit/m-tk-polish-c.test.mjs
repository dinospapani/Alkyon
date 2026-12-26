// m-tk-polish-c: ChatGPT P2 από το m-tk-polish (Α και Β)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const V = readFileSync(new URL('../../v4/tackle-view.js', import.meta.url), 'utf8');
const CSS = readFileSync(new URL('../../v4/log.css', import.meta.url), 'utf8');

test('Library search on «New item»: found in several kinds → you pick the kind (no silent best guess)', () => {
  assert.match(V, /if\(n\) hits\.push\(\[k,n\]\);/);
  assert.match(V, /if\(hits\.length>1\)\{ hits\.sort\(function\(x,y\)\{ return y\[1\]-x\[1\]; \}\);/);
  assert.match(V, /T\('Αποτελέσματα ανά είδος:','Results by kind:'\)/);
  assert.match(V, /onclick:function\(\)\{ topOpen\(x\[0\],qq\); \},text:tyName\(x\[0\]\)\+' · '\+x\[1\]/, 'chip = kind name · count');
  assert.match(V, /tsMsg\.hidden=true; topOpen\(best,qq\); \}/, 'one kind → opens straight away, as before');
  assert.match(V, /function topOpen\(k,qq\)\{ tsMsg\.hidden=true; if\(ty\.value!==k\)\{ ty\.value=k; ty\.dispatchEvent\(new Event\('change',\{bubbles:true\}\)\); \} brw\.__q=qq; brw\.click\(\); \}/);
  assert.match(CSS, /\.tktsc\{min-height:44px\}/);
  assert.match(V, /tsq\.addEventListener\('input',function\(\)\{ if\(!tsq\.disabled\) tsMsg\.hidden=true; \}\);/, 'no stale chips (agent P2)');
  assert.match(V, /tsMsg=h\('small',\{class:'sub',hidden:true,'aria-live':'polite'\}\)/);
});

test('«No colour» sits in the colour row (first after «Other…»), same tile', () => {
  // m-tk-onepick (δηλωμένη, Λ5): «Κανένα» φαίνεται διαλεγμένο μόνο όταν το πατήσεις, όχι πριν διαλέξεις χρώμα
  assert.match(V, /class:'tkcol tknocol','aria-pressed':String\(coNone\),title:T\('Χωρίς χρώμα','No colour'\),onclick/);
  assert.match(V, /h\('small',\{text:T\('Κανένα','None'\)\}\)/, 'visible text = accessible name (agent P3)');
  assert.match(V, /row\.append\(ox,noCol\(row\)\); cl\.forEach\(function\(b\)\{ row\.append\(b\); \}\); colBox\.hidden=false; \}/); // m-tk-polish-e (δηλωμένη): «Άλλο…»/«Κανένα» πρώτα και στο DOM
  assert.match(CSS, /\.tkcol\.tknocol\{align-self:stretch\}\.tkcolgen \.tknocol\{order:-1\}/); // m-tk-polish-d (δηλωμένη): order μόνο στη γενική σειρά χρωμάτων
});

test('«Another colour» sheet: tapping the dot opens 6 colours (44 px), keyboard/aria aware', () => {
  assert.match(V, /var pal=h\('div',\{class:'tkmcpal',hidden:true\}/);
  assert.match(V, /sw=h\('button',\{type:'button',class:'tkmcsw','aria-label':T\('Διάλεξε χρώμα · ','Pick a colour · '\)\+\(i\+1\),'aria-expanded':'false'/);
  assert.match(V, /ci\.value=p\[1\]; ci\.dispatchEvent\(new Event\('input',\{bubbles:true\}\)\); pal\.hidden=true;/, 'fills the row and the save count');
  assert.match(CSS, /button\.tkmcsw\{width:44px;height:44px;/);
  assert.match(CSS, /\.tkmcpal\{display:grid;grid-template-columns:repeat\(3,minmax\(0,1fr\)\);/, '3×2: all 6 visible without scrolling (ChatGPT P2)');
  assert.match(CSS, /\.tkmcpal \.tkcol\{min-width:0;min-height:52px;/, 'palette tiles ≥ 44 px tall (agent P2)');
  assert.match(V, /placeholder:T\('Διάλεξε χρώμα','Pick a colour'\)/);
  assert.match(V, /try\{ sw\.focus\(\); \}catch\(z\)\{\}/, 'focus back to the dot');
});
