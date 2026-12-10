// fix-toast-bs 1.14.237 (Dinos 10/12 06:44, brief claude/alkyon-dead-rainbar-stale-bs-brief-2026-12-10.md)
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const SRC = f => fs.readFileSync(f, 'utf8');
test('fix-toast-bs: σβησμένο toast χωρίς pointer-events (καλύπτει .long/.act/.full)', () => {
  assert.match(SRC('v4/app.css'), /\.toast:not\(\.on\)\{pointer-events:none!important\}/);
});
test('fix-toast-bs: Καλύτερα σημεία — gen/active έλεγχος σε run, show, refineWin· set() αυξάνει gen και μηδενίζει busy', () => {
  const s = SRC('v4/bestspot.js');
  assert.match(s, /function set\(v\)\{ active=!!v; gen\+\+;/); assert.match(s, /\.then\(function\(rr\)\{ if\(g!==gen\|\|!active\) return;/);
  assert.match(s, /function show\(quiet\)\{ if\(!active\|\|!last\) return;/); assert.match(s, /refineWin\(res\)\.then\(function\(r2\)\{ if\(g!==gen\|\|!active/);
});
test('fix-toast-bs: «Τι νέο» 1.14.237 ΕΛ/EN', () => {
  const h = SRC('v4/help.js'), i = h.indexOf("['1.14.237'"); assert.ok(i > 0); const blk = h.slice(i, h.indexOf("['1.14.235'"));
  assert.match(blk, /Καλύτερα σημεία/); assert.match(blk, /Best spots/); assert.match(blk, /Βροχή/); assert.match(blk, /Rain/);
});
