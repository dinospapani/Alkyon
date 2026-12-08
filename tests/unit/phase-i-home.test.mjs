// phase-i-home 1.14.198 (Φάση I, Dinos 8/12 07:23 «Ναι σε όλα»): «Γιατί» ορατό στην Αρχική · μικρή κάρτα στον Χάρτη για «Να μη ρωτάει»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const R = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
test('Home: the why row is cloned into the score line (no new score, same answer sheet on tap)', () => {
  const S = R('v4/start-pick.js');
  assert.match(S, /var wr=an&&an\.rows\.filter\(function\(r\)\{ return \/\\bwhy\\b\/\.test\(r\.className\); \}\)\[0\];/);
  assert.match(S, /x\.textContent=T\('Γιατί: ','Why: '\)/); assert.match(R('v4/refine.css'), /\.sptoday \.sttx \.stwhy\{grid-column:1 \/ -1;/);
});
test('Map card: only with «Don’t ask», once a day (✕ → alkyon-hc-off = today), not in a safety trip, same homeAct', () => {
  const S = R('v4/start-pick.js');
  assert.match(S, /function hcWanted\(\)\{ if\(raw\('alkyon-askfp'\)!=='0'\|\|!raw\('alkyon-fprof-done'\)\|\|!raw\('alkyon-onboard'\)\) return false; if\(raw\('alkyon-hc-off'\)===hcDay\(\)\) return false;/);
  assert.match(S, /if\(s&&s\.active\) return false; if\(document\.querySelector\('\.sppage,\.daycard'\)\) return false;/);
  assert.match(S, /var p=cur\(\), a=homeAct\(p\), cd;/); assert.match(S, /if\(go\) go\(\); else \{ cover\(false\); setTimeout\(hcTry,1200\); \}/);
  assert.match(R('v4/help.js'), /\['1\.14\.198',\[T\('Αρχική: το «Γιατί» του βαθμού φαίνεται χωρίς πάτημα/); assert.match(R('version.js'), /'1\.14\.(19[8-9]|[2-9]\d\d)'/);
});
