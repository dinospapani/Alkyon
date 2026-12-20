/* m-tk-lib (Dinos 20/12 08:59 «Ό,τι νομίζεις» → brief alkyon-m-tk-lib-brief-2026-12-20.md): μία αναζήτηση Βιβλιοθήκης,
   σκούρες γραμμές με ＋ 44 px, «✓ Έχεις», ενότητα Σειρές, «Εννοείς…» για σκέτο αριθμό, «Αποθήκευση & επόμενο». */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';

const SRC = fs.readFileSync(path.join(ROOT, 'v4/tackle-browse.js'), 'utf8');
const V = fs.readFileSync(path.join(ROOT, 'v4/tackle-view.js'), 'utf8');
const CSS = fs.readFileSync(path.join(ROOT, 'v4/log.css'), 'utf8');
const ctx = { window: { AK: { T: (a) => a, num: (x) => String(x) } } }; ctx.window.window = ctx.window;
vm.runInNewContext(SRC, ctx);
const { parseQ, matchQ } = ctx.window.AK.tkBrowse;
const lib = () => { const c = { window: { LANG: 'el' } }; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'tackle-lib-lure.js'), 'utf8'), c); return c.window.TACKLE_LIB_K.lure; };

test('parseQ: units become filters, bare numbers never do', () => {
  const p = (q) => JSON.parse(JSON.stringify(parseQ(q)));
  assert.equal(p('40g').w, 40); assert.equal(p('40 gr').w, 40); assert.equal(p('40γρ').w, 40); assert.equal(p('40 γραμμάρια').w, 40);
  assert.equal(p('#3').se, 3); assert.equal(p('#3,0').se, 3); assert.equal(p('#2.5').se, 2.5);
  assert.equal(p('110mm').l, 110); assert.equal(p('11 cm').l, 110);
  const b = p('yozuri 3,0'); assert.deepEqual(b.bare, ['3.0']); assert.equal(b.w, null); assert.equal(b.se, null); assert.deepEqual(b.txt, ['yozuri']);
  assert.deepEqual(p('Γιαμασίτα').txt, ['yamashita']); assert.deepEqual(p('Yo-Zuri').txt, ['yozuri']);
});

test('matchQ on the real library: brand + size, kind words in Greek, whole numbers only', () => {
  const L = lure(); const n = (q) => L.filter((r) => matchQ(r, parseQ(q))).length; const has = (q, b, m) => L.some((r) => r[1] === b && r[2] === m && matchQ(r, parseQ(q)));
  function lure() { return lib(); }
  assert.ok(has('dtd #2.5', 'DTD', 'Real Fish 2.5'));
  assert.ok(!has('dtd #3.0', 'DTD', 'Real Fish 2.5'));
  assert.ok(has('dtd real fish 2,5', 'DTD', 'Real Fish 2.5'), 'decimal comma');
  assert.ok(has('καλαμαριέρα dtd', 'DTD', 'Real Fish 2.5'), 'Greek kind word');
  assert.ok(has('σουπιοκαλαμαριέρα', 'DTD', 'Real Fish 2.5'));
  assert.ok(n('yozuri') > 50 && n('yo-zuri') === n('yozuri'));
  assert.ok(!has('dtd 2', 'DTD', 'Real Fish 2.5'), 'a bare 2 does not match 2.5');
  assert.ok(n('rapala 110mm') > 0 && n('rapala 110mm') < n('rapala'));
});

test('rows: dark list, ＋ 44 px that fills the form, «✓ Έχεις», series section, «Εννοείς…»', () => {
  assert.match(SRC, /class:'tkbradd','aria-label':T\('Πρόσθεσε ','Add '\)/);
  assert.match(CSS, /\.tkbradd\{flex:0 0 44px;min-width:44px;min-height:44px/);
  assert.match(SRC, /function haveEl\(r\)\{ var hv=o\.have\?o\.have\(r\):null;/);
  assert.match(V, /have:libHave\(\),resume:brw\.__resume,/);
  assert.match(SRC, /sers=sers\.filter\(function\(r\)\{ var k=r\[1\]\+'\|'\+r\[2\]; return !\(serN\[k\]&&shown\[k\]>=serN\[k\]\); \}\)/, 'a series hides only when all its members are shown');
  assert.match(SRC, /function askEl\(P\)\{ if\(!P\.bare\.length\|\|P\.se!=null\|\|P\.w!=null\|\|P\.l!=null\) return null;/);
  assert.match(SRC, /'‹ '\+T\('Όλα τα αποτελέσματα','All results'\)/);
  assert.match(CSS, /\.tkbrserbar \.btn\{min-height:44px\}/);
});

test('Save & next: only for a new item picked from the Library; reopens it with the same search, filters and scroll; Undo', () => {
  assert.match(V, /if\(!e\)\{ fromLib=true; nxtB\.hidden=false; \}/);
  assert.match(V, /var nx=goNext&&fromLib&&!e;/);
  assert.match(V, /B\.toast\(T\('Προστέθηκε: ','Added: '\)[^\n]*label:T\('Αναίρεση','Undo'\),fn:function\(\)\{ S\(\)\.remove\('tackle',o\.id\); draw\(\); \}/);
  assert.match(V, /form\(null,\{type:v,lib:true\}\)/);
  assert.match(SRC, /if\(o\.resume&&LAST\[type\]\)\{ st=Object\.assign\(\{\},LAST\[type\]\.st\); \}/);
});
