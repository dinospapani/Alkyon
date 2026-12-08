// screen-rule 1.14.203 (Φάση I, κανόνας οθονών, Dinos 8/12 14:14 «Ναι»)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const R = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');

test('B.sheet: o.page → κλάση aspage, ← στη θέση του ✕, χωρίς σύρσιμο', () => {
  const u = R('v4/ui.js');
  assert.match(u, /o\.page\?' aspage':''/);
  assert.match(u, /if\(o\.page&&!bk\)\{ x=h\('button',\{class:'iconbtn shback'/);
  assert.match(u, /touchstart',function\(e\)\{ if\(o\.page\) return;/);
});
test('Εισαγωγή και Βυθόμετρο ανοίγουν με page:true', () => {
  assert.match(R('v4/import-view.js'), /B\.sheet\(\{page:true,/);
  assert.match(R('v4/sounder.js'), /B\.sheet\(\{page:true,/);
});
test('CSS: .sheet.aspage όλη η οθόνη, από δεξιά, χωρίς λαβή', () => {
  const c = R('v4/app.css');
  assert.match(c, /\.sheet\.aspage\{top:0;max-height:none;height:100dvh;border-radius:0;transform:translateX\(100%\)/);
  assert.match(c, /\.sheet\.aspage\.on\{transform:none\}/);
  assert.match(c, /\.sheet\.aspage>\.grab\{display:none\}/);
});
test('έκδοση 1.14.203 και «Τι νέο» ΕΛ/EN', () => {
  assert.match(R('version.js'), /ALKYON_VERSION='1\.14\.203'/);
  assert.match(R('v4/sw.js'), /alkyon4-1\.14\.203/);
  const hp = R('v4/help.js'); const i = hp.indexOf("['1.14.203'");
  assert.ok(i > 0); const e = hp.slice(i, i + 600);
  assert.match(e, /Βυθόμετρο/); assert.match(e, /Sounder/);
});
