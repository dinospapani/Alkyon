/* m-tk-main (Κύμα 1 εξοπλισμού, Dinos 19/12 23:06 «Ναι» Α–Δ · brief claude/alkyon-m-tk-briefs-2026-12-19.md §2 + §3Β · Βήμα 0 claude/alkyon-m-tk-main-step0-2026-12-19.md).
   Έλεγχοι κώδικα και λογικής· ο έλεγχος στον browser: tests/run.py «m-tk-main». */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const V = SRC('v4/tackle-view.js'), CSS = SRC('v4/log.css'), ST = SRC('v4/store.js');
const fnSrc = (s, name) => { const i = s.indexOf('function ' + name + '('); assert.ok(i >= 0, name); let d = 0, j = s.indexOf('{', i); for (; j < s.length; j++) { if (s[j] === '{') d++; else if (s[j] === '}' && --d === 0) break; } return s.slice(i, j + 1); };

test('m-tk-main 1: one-row header ‹ Tackle · ⋯ · ＋ — 💡 and 🔔 moved into ⋯', () => {
  assert.match(V, /class:'iconbtn tkplus'/);
  assert.match(V, /class:'iconbtn tkhb tkmore'/);
  assert.doesNotMatch(V, /hbtn\('adv',T\('Τι να βάλω;','What to use\?'\),advisor\),hbtn\('rem'/, 'no 💡/🔔 in the header');
  const mm = fnSrc(V, 'moreMenu');
  for (const k of ["it('adv'", "it('rem'", "it('shop'", "it('set'", "it('view'"]) assert.ok(mm.includes(k), k);
  assert.match(CSS, /\.tkhbs \.tkhb\.tkmore\{display:inline-flex!important\}/, '⋯ never hidden on narrow phones');
});

test('m-tk-main 4: Shopping tab = the list with ids; «Out of stock» is computed, not stored (Dinos 23:06 Β) — δηλωμένη αλλαγή m-tk-stock-c1: η λίστα είναι εγγραφές stock (tests/unit/m-tk-stock-c.test.mjs)', () => {
  assert.match(fnSrc(V, 'shop'), /B\.tkShop/, 'η λίστα διαβάζεται από τις εγγραφές stock (ids πάντα)');
  assert.match(fnSrc(V, 'shopIds'), /return shop\(\)/);
  assert.match(fnSrc(V, 'addShop'), /B\.tkShop\.add\(t\)/, 'χωρίς διπλή ανοιχτή γραμμή (B.tkShop.add → null)');
  assert.match(fnSrc(V, 'outOf'), /countable\(x\)&&x\.qty===0&&!x\.archived/);
  assert.doesNotMatch(ST, /alkyon-tk-shop/, 'not in SETS');
});

test('m-tk-main Γ: one selection rule — petrol --sel + ✓ for active selection, orange only for main actions', () => {
  assert.match(CSS, /:root\{--sel:var\(--sea\);--sel-bg:/);
  assert.match(CSS, /\.seg\.tktabs button\[aria-selected=true\]\{background:var\(--sel-bg\)/);
  assert.match(CSS, /\.tkchiprow \.tkcat\.on\{border-color:var\(--sel\)/);
  assert.match(CSS, /\.tkchiprow \.tkcat\.on small::before\{content:"✓ "/);
  assert.match(CSS, /\.tkpk\.on\{border-color:var\(--sel\)!important/);
  assert.match(CSS, /\.top\.tktop2 \.tkplus\{border:1\.5px solid var\(--accent\)/);
});
