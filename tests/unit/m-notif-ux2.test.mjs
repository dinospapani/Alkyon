// m-notif-ux2 (Dinos 22/12/2026 22:39 «Ναι», μετά από βίντεο δοκιμής του 1.14.362):
// 1) φύλλο «Όρια»: τα ρυθμιστικά «προς / από στεριά» αμέσως κάτω από το «Άνεμος έως»· η προειδοποίηση μένει ορατή· «Ποιες κατευθύνσεις» ανοίγει με πάτημα.
// 2) λίστα: «Από στεριά: …» σε κάθε γραμμή όπου ρυθμίζεται (υπολογισμός μετά τη ζωγραφιά)· ίδια ονόματα ξεχωρίζουν με απόσταση.
// 3) «Ποιες μέρες μπορώ»: δύο κομμάτια με δική τους οδηγία. 4) προεπισκόπηση: σταθερές στήλες, σημειώσεις σε δική τους γραμμή.
// Μόνο εφαρμογή: forecast.js / server ανέγγιχτα.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const A = rd('v4/alerts-view.js'), C = rd('v4/app.css');

test('1 φύλλο: η σειρά είναι άνεμος → ακτή → ριπές → κύμα, και μέσα στην ακτή ρυθμιστικά → προειδοποίηση → «Ποιες κατευθύνσεις»', () => {
  const i = A.indexOf('function placeLimSheet'), s = A.slice(i, A.indexOf('\nfunction draw()', i));
  assert.match(s, /wrow,sh!=null\?coast:'',row\(T\('Ριπές έως'/);
  const c = s.slice(s.indexOf("coast.append(h('b',{class:'gdmcoh'"));
  const a = c.indexOf("crow(T('Προς τη στεριά ή παράλληλα, έως'"), b = c.indexOf("crow(T('Από τη στεριά, έως'"), w = c.indexOf('gdmcow'), d = c.indexOf('dirs)');
  assert.ok(a > 0 && a < b && b < w && w < d, 'σειρά μέσα στο κουτί ακτής');
  assert.match(s, /h\('details',\{class:'gdmcod'\}/);
  assert.match(s, /function outV\(\)\{ var v=\{wind:L\.wind,gust:L\.gust,wave:Math\.round\(L\.wave\*10\)\/10\}; if\(sh!=null\)\{ if\(L\.on<L\.wind\) v\.on=L\.on; if\(L\.off<L\.wind\) v\.off=L\.off; \} return v; \}/, 'τι αποθηκεύεται δεν άλλαξε');
});
test('2 λίστα: «Από στεριά: ίδιο (…)» μετά τη ζωγραφιά, όχι μέσα στο draw· ίδια ονόματα παίρνουν απόσταση, και στο aria-label', () => {
  assert.match(A, /plLazy\.push\(function\(\)\{ if\(landMask\(p\)==null\) return;/);
  assert.match(A, /\}\)\(plLazy,\+\+plTok\);/);
  assert.match(A, /plCnt\[plName\(p\)\]<2/);
  assert.match(A, /plTag\[p\.id\]\?' \('\+plTag\[p\.id\]\+'\)':''/);
  assert.match(A, /B\.num\(km,km<10\?1:0\)\+' km από τη θέση σου'/);
});
test('3 μέρες: δύο κομμάτια, καμία πρόταση που λέει «μπορείς» και «δουλεύεις» για το ίδιο πάτημα', () => {
  assert.doesNotMatch(A, /πάτησε όσες δουλεύεις/);
  assert.match(A, /class:'gdmdg'\},h\('b',\{class:'gdmdh',text:T\('Κάθε εβδομάδα'/);
  assert.match(A, /class:'gdmdg'\},h\('b',\{class:'gdmdh',text:T\('Εξαιρέσεις · οι επόμενες 14 μέρες'/);
});
test('4 προεπισκόπηση: δύο σταθερές στήλες (μέρα | ώρες, τοποθεσία, σημειώσεις η μία κάτω από την άλλη), σημειώσεις σε .gdmpvx· ποτέ «ασφαλ…»', () => {
  assert.match(C, /\.gdm \.gdmpvl li\{grid-template-columns:5\.2em minmax\(0,1fr\)/);
  assert.match(C, /\.gdm \.gdmpvl li \.gdmpvx\{grid-column:2;/);
  assert.match(C, /\.gdm \.gdmpvl li \.gdmpvp\{grid-column:2;/);
  assert.match(A, /class:'gdmpvx'/);
  const i = A.indexOf('m-notif-ux2'); assert.ok(i > 0);
  for (const m of A.matchAll(/m-notif-ux2[^\n]*\n[^\n]*/g)) assert.doesNotMatch(m[0].replace(/\/\*[\s\S]*?\*\//g, ''), /ασφαλ|[^a-z]safe[^t]/i);
});
