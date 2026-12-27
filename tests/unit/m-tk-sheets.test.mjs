// m-tk-sheets (Dinos 24/12 23:01 «Ναι» στο πακέτο 1 του audit): κανένα φύλλο του Εξοπλισμού δεν χάνει τη φόρμα.
// Διόρθωση ανά κλήση, χωρίς αλλαγή στο v4/ui.js. Τα ίδια τα κλεισίματα τα ελέγχει η ενότητα browser «m-tk-sheets».
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const tv = readFileSync(new URL('../../v4/tackle-view.js', import.meta.url), 'utf8');
const tl = readFileSync(new URL('../../v4/tklabel.js', import.meta.url), 'utf8');

test('T1: το φύλλο «Ανάγνωση ετικέτας» ανοίγει με stack (η φόρμα μένει από κάτω)', () => {
  assert.match(tl, /B\.sheet\(\{title:T\('Ανάγνωση ετικέτας','Read the label'\),stack:true,/);
});
test('T1: και η αποτυχία ανάγνωσης έχει «Κλείσιμο»', () => {
  assert.match(tl, /Reading failed \(needs a connection the first time\)\.'\)\}\),h\('button',\{[^}]*text:T\('Κλείσιμο','Close'\)/);
});
test('T6: ακύρωση κάμερας τελειώνει τη ροή και δεν μένει <input>', () => {
  assert.match(tl, /inp\.addEventListener\('cancel',function\(\)\{ fin\(null\); \}\)/);
  assert.match(tl, /querySelectorAll\('input\.tklblin'\)/);
  assert.match(tl, /var ended=false, fin=function\(v\)\{ try\{ inp\.remove\(\); \}catch\(e\)\{\} if\(curFin===fin\) curFin=null; if\(ended\) return; ended=true; done\(v\); \}; curFin=fin;/);
  assert.match(tl, /if\(curFin\) curFin\(null\);/);
});
test('T2/T3: κάθε B.ask του Εξοπλισμού έχει 4ο όρισμα true (ανοίγει πάνω από τον γονιό)', () => {
  const calls = [...tv.matchAll(/B\.ask\(/g)].map(m => {
    // βρίσκει το κλείσιμο της κλήσης μετρώντας παρενθέσεις, με αγνόηση συμβολοσειρών '...'
    let i = m.index + 6, d = 1, q = false;
    for (; i < tv.length && d; i++) { const c = tv[i]; if (c === "'" && tv[i - 1] !== '\\') q = !q; else if (!q) { if (c === '(') d++; else if (c === ')') d--; } }
    return tv.slice(m.index, i);
  });
  assert.ok(calls.length >= 9, 'βρέθηκαν ' + calls.length);
  for (const c of calls) assert.match(c, /,true\)$/, c.slice(0, 80));
});
test('T4/T6: closeNext — με γονιό «back», αλλιώς «hard»', () => { // m-tk-formsafe (δηλωμένη): πρώτα sh._go, ώστε το κλείσιμο από κώδικα να μη ρωτά για αλλαγές
  assert.match(tv, /function closeNext\(sh\)\{ if\(!sh\) return; sh\._go=true;[^\n]*? if\(sh\._back&&sh\._back\(\)\) sh\.close\(true,'back'\); else sh\.close\(true,'hard'\); \}/);
});
test('T4: «Αποθήκευση & επόμενο» κλείνει με closeNext, η απλή Αποθήκευση όπως πριν', () => {
  assert.match(tv, /if\(nx\) closeNext\(sh\); else sh\.close\(\); draw\(\);/);
});
test('T6: «Συνέχεια» (μετά την ερώτηση) → closeNext· χωρίς ερώτηση όπως πριν (το ‹ γυρίζει στη φόρμα)', () => {
  assert.equal((tv.match(/go=function\(a\)\{ if\(a\) closeNext\(sh\); else sh\.close\(\); form\(d\); \}/g) || []).length, 3);
  assert.match(tv, /var go=function\(a\)\{ if\(a\) closeNext\(sh\); else sh\.close\(\); form\(null,\{type:'hook',hookFrom:e\}/);
  assert.equal((tv.match(/T\('Συνέχεια','Continue'\),false,true\)\.then\(function\(y\)\{ if\(y\) go\(true\)/g) || []).length, 4);
});
test('T6: για 450 ms μετά το άνοιγμα της φόρμας το φόντο δεν πιάνει πατήματα (διπλό ＋)', () => {
  assert.match(tv, /scr\.style\.pointerEvents='none'; setTimeout\(function\(\)\{ scr\.style\.pointerEvents=''; \},450\)/);
});
test('T5: το «Ξεφόρτωμα» ανοίγει με stack (δεν κλείνει την Ετοιμασία)', () => {
  assert.match(tv, /B\.sheet\(\{title:T\('Ξεφόρτωμα','Unloading'\),stack:true,/);
});
test('T6: ＋ με προστασία διπλού πατήματος', () => {
  assert.match(tv, /function newForm\(o\)\{ var t=Date\.now\(\); if\(t-plusAt<800\) return; plusAt=t; form\(null,o\); \}/);
  assert.equal((tv.match(/onclick:function\(\)\{ newForm\(\);/g) || []).length, 2);
  assert.doesNotMatch(tv, /onclick:function\(\)\{ form\(null\)/);
});
test('T6: μήνυμα όταν δεν φορτώνει η Βιβλιοθήκη ή η Ετικέτα', () => {
  assert.match(tv, /if\(!B\.tkBrowse\|\|\(LIBK\.indexOf\(k\)>=0&&!libRows\(k\)\.length\)\)\{ B\.toast\(T\('Δεν φόρτωσε/);
  assert.match(tv, /if\(!B\.tkLabel\)\{ B\.toast\(T\('Δεν φόρτωσε/);
  assert.match(tv, /\.catch\(function\(\)\{ lbl\.disabled=false; B\.toast\(T\('Κάτι πήγε στραβά/);
});
test('το v4/ui.js δεν άλλαξε για αυτό (κανένα closeNext ή tklblin εκεί)', () => {
  const ui = readFileSync(new URL('../../v4/ui.js', import.meta.url), 'utf8');
  assert.doesNotMatch(ui, /closeNext|tklblin/);
});
