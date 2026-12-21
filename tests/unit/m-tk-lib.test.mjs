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
  const p = (q, t = 'lure') => JSON.parse(JSON.stringify(parseQ(q, t)));
  assert.equal(p('40g').w, 40); assert.equal(p('40 gr').w, 40); assert.equal(p('40γρ').w, 40); assert.equal(p('40 γραμμάρια').w, 40);
  assert.equal(p('#3').se, 3); assert.equal(p('#3,0').se, 3); assert.equal(p('#2.5').se, 2.5);
  assert.equal(p('110mm').l, 110); assert.equal(p('11 cm').l, 110); assert.equal(p('40gr.').w, 40);
  assert.deepEqual(p('#6', 'hook').hk, ['6']); assert.equal(p('#6', 'hook').se, null); assert.deepEqual(p('2/0', 'hook').hk, ['2/0']); assert.deepEqual(p('#2/0', 'hook').hk, ['2/0']);
  const b = p('yozuri 3,0'); assert.deepEqual(b.bare, ['3.0']); assert.equal(b.w, null); assert.equal(b.se, null); assert.deepEqual(b.txt, ['yozuri']);
  assert.deepEqual(p('Γιαμασίτα').txt, ['yamashita']); assert.deepEqual(p('Yo-Zuri').txt, ['yozuri']);
});

test('matchQ on the real library: brand + size, kind words in Greek, whole numbers only', () => {
  const L = lure(); const n = (q) => L.filter((r) => matchQ(r, parseQ(q, 'lure'))).length; const has = (q, b, m) => L.some((r) => r[1] === b && r[2] === m && matchQ(r, parseQ(q, 'lure')));
  function lure() { return lib(); }
  assert.ok(has('dtd #2.5', 'DTD', 'Real Fish 2.5'));
  assert.ok(!has('dtd #3.0', 'DTD', 'Real Fish 2.5'));
  assert.ok(has('dtd real fish 2,5', 'DTD', 'Real Fish 2.5'), 'decimal comma');
  assert.ok(has('καλαμαριέρα dtd', 'DTD', 'Real Fish 2.5'), 'Greek kind word');
  assert.ok(has('σουπιοκαλαμαριέρα', 'DTD', 'Real Fish 2.5'));
  assert.ok(n('yozuri') > 50 && n('yo-zuri') === n('yozuri'));
  assert.ok(!has('dtd 2', 'DTD', 'Real Fish 2.5'), 'a bare 2 does not match 2.5');
  assert.ok(has('dtd 3', 'DTD', 'Real Fish 3.0'), 'a bare 3 matches 3.0 (number, not text)');
  assert.ok(has('καλαμαριέρες dtd', 'DTD', 'Real Fish 2.5'), 'Greek plural');
  assert.ok(!has('dtd #3', 'DTD', 'Real Fish 3.5') && has('dtd #3', 'DTD', 'Real Fish 3.0'), '#3 excludes #3.5 (ChatGPT check)');
  assert.ok(n('#') === n(''), 'a lone # while typing changes nothing');
  assert.ok(n('rapala 110mm') > 0 && n('rapala 110mm') < n('rapala'));
});

test('hooks: «#6» and «#2/0» are whole sizes in the name, not squid-jig sizes (agent P1)', () => {
  const c = { window: { LANG: 'el' } }; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'tackle-lib-hook.js'), 'utf8'), c); const H = c.window.TACKLE_LIB_K.hook;
  const m = (q) => H.filter((r) => matchQ(r, parseQ(q, 'hook')));
  assert.ok(m('#6').length > 0, '#6 finds hooks');
  const z = m('2/0'); assert.ok(z.length > 0 && z.every((r) => /(^|[\s#(])2\/0(?![\d\/])/.test((r[1] + ' ' + r[2]).toLowerCase())), 'every 2/0 result is a 2/0');
  assert.ok(!m('#2/0').some((r) => /\b20\b/.test(r[2]) && !/2\/0/.test(r[2])), 'not «20»');
  const L = lib(); assert.ok(!Object.keys(L[0]).includes('__ix') && (matchQ(L[0], parseQ('x', 'lure')), !Object.keys(L[0]).includes('__ix')), 'index cache is not enumerable');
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

test('Save & next: for a new item (m-tk-form: also manual, not for a set); from the Library reopens it with the same search, filters and scroll; Undo', () => {
  assert.match(V, /if\(!e\)\{ fromLib=true; nxVis\(\); \}/); /* m-tk-form (δηλωμένη): ίδια ορατότητα με τη χειροκίνητη καταχώριση */
  assert.match(V, /function nxVis\(\)\{ nxtB\.hidden=!!e\|\|ty\.value==='set';/);
  assert.match(V, /f\.addEventListener\('submit',function\(ev\)\{ ev\.preventDefault\(\); var nx0=goNext, sm0=goSame, mcX=mcExtra; goNext=goSame=false; mcExtra=\[\]; if\(busy\) return;/, 'the flag is cleared even when the save fails; no double save'); /* m-tk-polish Β (δηλωμένη): + τα επιπλέον χρώματα καθαρίζουν επίσης */
  assert.match(V, /var nx=nx0&&!e, keepK=\{kind:kd\.value,bx:bxPicked,bxn:bxNames\[bxPicked\],techs:tcSel\?tcSel\.slice\(\):null,lib:fromLib,same:sm0\?nm\.value\.trim\(\):'',wt:sm0\?wt\.value:'',sp:sm0\?sp\.value:'',low:sm0\?lowIn\.value:''\}; busy=true;/); /* m-tk-form (δηλωμένη) */
  assert.match(V, /nxtB=h\('button',\{type:'button',class:'btn full tknext',hidden:true,/, 'hidden by default, not a submit button');
  assert.match(V, /fromLib=false; if\(nxtB\) nxVis\(\);/, 'another kind re-evaluates it (m-tk-form, declared: hidden only for a set)');
  assert.match(V, /v=\(x\.type\|\|''\)\+'\|'\+String\(v\|\|''\)/, '«You have» counts only items of the same kind');
  assert.match(V, /B\.toast\(T\('Προστέθηκε: ','Added: '\)[^\n]*label:T\('Αναίρεση','Undo'\),fn:function\(\)\{ S\(\)\.remove\('tackle',o\.id\); draw\(\); \}/);
  assert.match(V, /form\(null,\{type:v,lib:keepK\.lib&&!keepK\.same,keep:keepK\}\)/); /* m-tk-form (δηλωμένη): η Βιβλιοθήκη ξανανοίγει μόνο όταν το κομμάτι ήρθε από εκεί */
  assert.match(SRC, /if\(o\.resume&&LAST\[type\]\)\{ st=Object\.assign\(\{\},LAST\[type\]\.st\); \}/);
});
