// bs-guard 1.14.201 (Dinos 8/12 11:27 «Ναι»): λίστα μόνο στον Χάρτη · 🎯 κρυφό στην επιλογή σημείου / μπάρα ώρας · παγίδα πατημάτων
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const R = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
test('η λίστα ανοίγει μόνη της μόνο με canPop() (Χάρτης, όχι επιλογή σημείου/φύλλο/Αρχική)', () => {
  const S = R('v4/bestspot.js');
  assert.match(S, /function canPop\(\)\{ try\{ return \/\^#map\/\.test\(location\.hash\|\|''\)&&!document\.body\.classList\.contains\('mappick'\)&&!document\.querySelector\('\.sheet\.on,\.sppage'\)/);
  assert.equal((S.match(/if\(!quiet&&canPop\(\)\) summary\(/g) || []).length, 2);
});
test('🎯 κρυφό στην επιλογή σημείου και με τη μπάρα ώρας', () => {
  assert.match(R('v4/map.css'), /body\.mappick \.bsPill,body:has\(#ndMapDock:not\(\[hidden\]\) #ndWindPanel\) \.bsPill\{display:none\}/);
});
test('παγίδα: 3 πατήματα / 3″ / ±24 px, χωρίς αλλαγή, όχι στον χάρτη/πεδία, ≤ 1 φορά στα 10′, μόνο ανάγνωση', () => {
  const E = R('v4/errlog.js'), blk = E.slice(E.indexOf('bs-guard 1.14.201'));
  assert.match(blk, /now-p\.t<3000&&Math\.abs\(p\.x-ev\.clientX\)<24/);
  assert.match(blk, /now-sent<600000/);
  assert.match(blk, /passive:true/);
  assert.doesNotMatch(blk, /preventDefault|stopPropagation/);
});
