/* law-tabs (5/12/2026, 1.14.136, απόφαση Dinos 21:30): Οδηγός › Νόμοι ίδιοι για όλους. Χώρα της θέσης → Προφίλ → επιλογή·
   χωρίς σταθερά κουμπιά Κύπρου/Ελλάδας· η τελευταία που διάλεξες ως κουμπί. (Η συμπεριφορά στον browser: tests/run.py «law-tabs».) */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const G = SRC('v4/guide-core.js');

test('law-tabs: no fixed Cyprus/Greece buttons; Cyprus and Greece are in the list like any country', () => {
  assert.doesNotMatch(G, /const btns=\[\['cy',EN\?'Cyprus':'Κύπρος'\],\['gr',EN\?'Greece':'Ελλάδα'\]\]/);
  assert.doesNotMatch(G, /filter\(c=>c!=='cy'&&c!=='gr'\)/);
  assert.match(G, /\(x\[0\]==='cy'\|\|x\[0\]==='gr'\|\|\(W\[x\[0\]\]&&!W\[x\[0\]\]\.part\)\?g1:g2\)/);
});
test('law-tabs: order = choice in this session → country of the location → Profile country → ask', () => {
  assert.match(G, /function lawPick\(\)\{ return lawManual\|\|lawPos\(\)\|\|lawSetting\(\)\|\|''; \}/);
  assert.match(G, /let lawC=lawPick\(\);/);
  assert.match(G, /if\(!lawC\) return;   \/\* law-tabs: άγνωστη χώρα → μόνο η επιλογή \*\//);
  assert.match(G, /Your location is not known yet\. Choose the country where you fish/);
  assert.match(G, /Η θέση σου δεν είναι ακόμα γνωστή\./);
});
test('law-tabs: recomputed every time «Laws» opens (location may have changed); last choice kept', () => {
  assert.match(G, /if\(b\.dataset\.g==='law'\)\{ const c=lawPick\(\); if\(c!==lawC\|\|lawPos\(\)!==lawSeg\.pos\)\{ lawC=c; renderLaw\(\); \} \}/);
  assert.match(G, /function lawChoose\(c\)\{ lawManual=c; lawC=c; if\(c\) lsSet\(LAWLAST,c\); renderLaw\(\); \}/);
  assert.match(G, /const LAWLAST='alkyon-law-last';/);
});
test('law-tabs: «What\'s new» 1.14.136 ΕΛ/EN', () => {
  const H = SRC('v4/help.js');
  assert.match(H, /\['1\.14\.136',\[T\('Οδηγός › Νόμοι: ανοίγουν στη χώρα όπου βρίσκεσαι/); assert.match(H, /Guide › Laws: open on the country where you are/);
});
