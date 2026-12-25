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
