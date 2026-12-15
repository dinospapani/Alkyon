// a11y-pass 1.14.196 (Φάση I βήμα 1, Dinos 7/12 21:17): διορθώσεις §35 χωρίς αλλαγή εμφάνισης + εργαλείο ελέγχου
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const R = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
test('CSS: 12 px, contrast (light + dark), 44 px / invisible hit areas', () => {
  const C = R('v4/refine.css'), A = R('v4/app.css');
  assert.match(C, /\.bf2 \.bfsec\{font-size:12px\}/); assert.match(C, /\.guide \.spbd \.bd\.ss\{color:var\(--good-ink\)\}/); assert.match(C, /\.bd\.no\{color:#963C30;color:color-mix/);
  assert.match(A, /\.iconbtn\{display:inline-grid;place-items:center;width:44px;height:44px;/);
  assert.match(C, /\.infob::after\{content:'';position:absolute;top:-10px/); assert.match(C, /\.hgo::after\{content:''/);
  assert.match(C, /:root\[data-theme=dark\] \.chl button\[aria-pressed=true\]/); assert.match(C, /prefers-color-scheme:dark\)\{\n  :root:not\(\[data-theme=light\]\)(:not\(\[data-theme=sun\]\))? \.chl/); /* fc-style 1.14.285 (δηλωμένη): το θέμα «Ήλιος» εξαιρείται από το σκούρο του συστήματος */
});
test('audit tool: thresholds, exceptions, ::after hit area; NEWS ΕΛ/EN + version', () => {
  const T = R('tools/a11y_audit.py');
  assert.match(T, /if\(fs<11\.95\)/); assert.match(T, /cr<\(big\?3:4\.5\)/); assert.match(T, /r\.width<43\.5\|\|r\.height<43\.5/); assert.match(T, /getComputedStyle\(e,'::after'\)/);
  assert.match(T, /\.toast,\.card\.dim,\.vh,\[disabled\]/);
  assert.match(R('v4/help.js'), /\['1\.14\.196',\[T\('Ευκολότερο διάβασμα και πάτημα/); assert.match(R('version.js'), /'1\.14\.(19[6-9]|[2-9]\d\d)'/);
});
