// m-tk-acccol (Εξοπλισμός, Μ7.38 · Dinos 25/12/2026 06:23): το πληκτρολόγιο δεν κλείνει στα «Χαρακτηριστικά».
// Η πραγματική δοκιμή (πλήκτρα, blur) είναι στην ενότητα «m-tk-acccol» του tests/run.py· εδώ καρφώνεται ο κανόνας στον κώδικα.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const V = readFileSync(new URL('../../v4/tackle-view.js', import.meta.url), 'utf8');

test('εστίαση: με ίδιο είδος το lvis δεν μετακινεί κανένα πεδίο', () => {
  assert.match(V, /function mvSame\(lk,mk\)\{ return lk===mvKey&&\(!mk\|\|mk\.every\(function\(x\)\{ return !x\|\|!x\.parentNode\|\|x\.parentNode===mvBox; \}\)\); \}/, 'ίδιο κλειδί ΚΑΙ τα πεδία ήδη στο mvBox· αλλιώς πλήρης κύκλος');
  assert.match(V, /if\(!keep\) mvBack\(\);/, 'το mvBack τρέχει μόνο όταν αλλάζει η διάταξη');
  assert.match(V, /if\(keep&&hm\[1\]\.parentNode===mvBox\) return; if\(hm\[0\]\.nextSibling!==hm\[1\]\) hm\[0\]\.parentNode\.insertBefore\(hm\[1\],hm\[0\]\.nextSibling\);/, 'ο βρόχος homes δεν ξαναβάζει ό,τι είναι ήδη στη θέση του');
  assert.equal((V.match(/mvBack\(\);/g) || []).length, 1, 'κανένα άλλο mvBack χωρίς έλεγχο');
});

test('εστίαση: το δίχτυ ασφαλείας δεν κλέβει την εστίαση και δεν τρέχει στη σύνθεση γράμματος', () => {
  assert.match(V, /if\(fa&&!lvComp&&document\.activeElement!==fa&&\(!document\.activeElement\|\|document\.activeElement===document\.body\)&&document\.body\.contains\(fa\)&&!fa\.hidden&&fa\.offsetParent!==null\)/, 'μόνο αν δεν πήρε την εστίαση άλλο στοιχείο και το πεδίο φαίνεται');
  assert.match(V, /if\(fs!=null&&fa\.type!=='number'\) fa\.setSelectionRange\(fs,fe\);/, 'όχι setSelectionRange σε πεδία αριθμών');
  assert.match(V, /\[sp,co,wt\]\.forEach\(function\(x\)\{ x\.addEventListener\('compositionstart',function\(\)\{ lvComp=true; \}\); x\.addEventListener\('compositionend',function\(\)\{ lvComp=false; \}\); \}\);/);
});

test('χρώμα αξεσουάρ: ποια είδη, ποια έχουν «φωσφοριζέ», παλέτα χωρίς «φωσφοριζέ»', () => {
  assert.match(V, /var AC_KIND=\{float:1,sinker:1,beads:1,led:1,other:1\}, AC_GLOW=\{float:1,sinker:1,beads:1\};/, 'όχι στριφτάρι, κλιπ, κρικάκι, rig· φωτάκι χωρίς φωσφοριζέ');
  const pal = V.match(/var AC_PAL=\[([^\]]*)\]/)[1];
  assert.equal(pal.split(',').length, 16); assert.doesNotMatch(pal, /glow/);
});

test('χρώμα αξεσουάρ: σταθερές θέσεις και στα δεδομένα (v3.1), «Άλλο…» ανά θέση, color παράγωγο', () => {
  assert.doesNotMatch(V, /if\(!c1&&c2\)\{ c1=c2/, 'το 2ο χρώμα ΔΕΝ ανεβαίνει 1ο');
  assert.match(V, /if\(acO\.cl\) o\.cl=acO\.cl; if\(acO\.cl2\) o\.cl2=acO\.cl2; if\(acO\.glow\) o\.glow=true; var acC=acColor\(Object\.assign\(\{kind:acO\.kind\},acO\),EN\); if\(acC\) o\.color=acC;/);
  assert.match(V, /if\(v==='acc'\|\|\(e&&e\.type==='acc'\)\)\{ delete o\.cl; delete o\.cl2; delete o\.glow; \}/, 'άλλος τύπος ή είδος χωρίς χρώμα: τίποτα κρυφό');
  assert.match(V, /function acNorm\(v\)\{ v=String\(v==null\?'':v\); if\(v\.charAt\(0\)==='='\)\{ var t=acTxt\(v\.slice\(1\)\); return t\?'='\+t:''; \} return AC_N\[v\]\?v:''; \}/);
  assert.match(V, /function acTxt\(t\)\{ return String\(t==null\?'':t\)\.replace\(\/\[·\\\/\|\]\/g,' '\)[^\n]*\.slice\(0,24\); \}/, 'χωρίς «·», «/», «|», ως 24 χαρακτήρες');
});

test('χρώμα αξεσουάρ: το κουτί είναι δικό του, τα τεχνητά δεν αγγίζονται', () => {
  const box = V.slice(V.indexOf("var acE=e&&e.type==='acc'"), V.indexOf('function awKeyOf'));
  assert.doesNotMatch(box, /colBox|genCols|tkcolgen|coOther|\bco\.value/, 'καμία αναφορά στο κουτί χρωμάτων των τεχνητών');
  assert.match(V, /var KEEP=Object\.assign\(\{\},e\|\|\{\}\); \[[^\]]*'star'\]\.forEach/, 'η λίστα KEEP δεν άλλαξε (τα cl / cl2 / glow των τεχνητών μένουν όπως ήταν)');
  assert.match(box, /function acFull\(\)\{ var n=acName\(/, '«Θα γραφτεί» από την ίδια συνάρτηση με την αποθήκευση');
});
