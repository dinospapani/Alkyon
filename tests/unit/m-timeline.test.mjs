// m-timeline 1.14.296 (Dinos 16/12 08:52 «Ναι»): ραντάρ, πρόγνωση βροχής/νέφωσης και δορυφόρος στην ίδια πάνω ταινία
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const R = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const X = R('v4/wxtop.js'), M = R('v4/map-view.js');
test('η κάρτα ανοίγει και για βροχή/σύννεφα, όχι μόνο για άνεμο/κύμα', () => {
  assert.match(X, /function anyOn\(\)\{ return wxAny\(\)\|\|!!ext\(\); \}/);
  assert.match(M, /B\.tlExt=function\(\)\{ if\(!map\|\|!tlClean\(\)\) return null;/);
});
test('ένας άξονας χρόνου: εικόνες πίσω από το «τώρα», ώρες πρόγνωσης μπροστά, χωρίς ώρες πρόγνωσης μέσα στις εικόνες', () => {
  assert.match(X, /if\(m<o0-60000\|\|m>o1\+60000\) st\.push\(\{ms:m,obs:false\}\);/);
  assert.match(X, /obs\.forEach\(function\(m\)\{ st\.push\(\{ms:m,obs:true\}\); \}\);/);
  assert.match(X, /if\(A\.obs\.length\) return idxOf\(A\.obs\[A\.obs\.length-1\]\);/); // «Τώρα» = η πιο πρόσφατη εικόνα
});
test('η πρόγνωση δεν φαίνεται πάνω στο πραγματικό κομμάτι και το ραντάρ/δορυφόρος δεν φαίνονται στην πρόγνωση', () => {
  assert.match(M, /var tv=!\(tlClean\(\)&&tl\.ms!=null&&!tl\.obs\);/);
  /* m-map-storm-edge (δηλωμένη αλλαγή): ίδιος κανόνας στο rfcHid(), κοινός με το πέπλο «άγνωστο», και για ώρα πριν από την πρόγνωση */
  assert.match(M, /function rfcHid\(\)\{ var D=rfc\.data; return tlClean\(\)&&tl\.ms!=null&&\(tl\.obs\|\|!!\(D&&\(tl\.ms>D\.t\[D\.t\.length-1\]\+3600e3\|\|tl\.ms<D\.t\[0\]\)\)\); \}/);
  assert.match(M, /var hid=rfcHid\(\); rfc\.ov\.setOpacity\(hid\?0:\.9\); rfcVeil\(\);/);
  assert.match(M, /function csatOp\(\)\{ if\(tlClean\(\)&&tl\.ms!=null&&!tl\.obs\) return 0;/);
});
test('στον καθαρό χάρτη οι κάτω μπάρες κρύβονται και το ραντάρ δεν παίζει μόνο του· ο κλασικός μένει ως έχει', () => {
  assert.match(R('v4/map.css'), /body\.mapclean \.rainbar\{display:none!important\}/);
  assert.match(M, /if\(!rainPlay\|\|!rainL\.length\|\|tlClean\(\)\) return;/);
  assert.match(M, /cfg\.rainfc\?'rain':tlClean\(\)\?\(cfg\.rain\?'rain':cfg\.cloudsat\?'cloud':null\):null;/);
});
test('καμία νέα κλήση: η πρόγνωση νέφωσης έρχεται με την ίδια κλήση της βροχής', () => {
  assert.equal((M.match(/hourly=precipitation,weather_code,cloud_cover/g) || []).length, 1);
});
test('παλιά εικόνα ραντάρ/δορυφόρου → «καθυστέρηση» στο σήμα (ChatGPT P0)', () => {
  assert.match(X, /return age>\(A\.x\.kind==='rain'\?40:A\.x\.src==='sat3'\?330:75\);/); assert.match(R('v4/map.css'), /\.wxtop \.wtfc\.obs\.old\{/);
});
