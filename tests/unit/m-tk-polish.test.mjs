/* m-tk-polish Α (Dinos 20/12 21:09 «Ό,τι είναι πιο σωστό», brief v2 alkyon-m-tk-polish-brief-2026-12-21.md): mockup v11 #4, #8, #13, #15, Greek specs. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';

const V = fs.readFileSync(path.join(ROOT, 'v4/tackle-view.js'), 'utf8');
const BR = fs.readFileSync(path.join(ROOT, 'v4/tackle-browse.js'), 'utf8');
const CSS = fs.readFileSync(path.join(ROOT, 'v4/log.css'), 'utf8');
const line = n => { const i = V.indexOf(n); assert.ok(i >= 0, n); return V.slice(i, V.indexOf('\n', i)); };

test('Greek spec words on screen only; English untouched; stored text never changes', () => {
  const f = new Function('EN', line('var SPEL=') + '\n' + line('function elSpec(') + '\nreturn elSpec;');
  const el = f(false), en = f(true);
  assert.equal(el('110 mm · 13 g · floating'), '110 mm · 13 g · επιπλέει');
  assert.equal(el('Slow sinking · rattle'), 'αργή βύθιση · κουδουνάκι');
  assert.equal(el('suspending · shallow'), 'αιωρείται · ρηχό');
  assert.equal(en('floating'), 'floating');
  assert.match(V, /m\.push\(B\.tkDec\(elSpec\(B\.tkUnits\.specText\(it\.spec,it\.type\)\)\)\)/, 'list rows');
  assert.match(V, /spec:function\(v,t\)\{ return elSpec\(B\.tkUnits\.specText\(v,t\)\); \}/, 'Library rows');
  assert.ok(!/o\.spec=elSpec|sp\.value=elSpec/.test(V), 'never saved translated');
});

test('kind recents: device setting, up to 3, newest first, not synced; search filters accent-free', () => {
  const ls = { m: {}, get(k, d) { return k in this.m ? this.m[k] : d; }, set(k, v) { this.m[k] = v; } };
  const f = new Function('ls', line("var KRECK=") + '\n' + line('function kindRec(') + '\n' + line('function kindRecAdd(') + '\n' + line('function nAcc(') + '\nreturn {kindRec,kindRecAdd,nAcc};');
  const K = f(ls);
  ['jig', 'egi', 'minnow', 'egi', 'popper'].forEach(K.kindRecAdd);
  assert.deepEqual(K.kindRec(), ['popper', 'egi', 'minnow']);
  assert.equal(K.nAcc('Καλαμαριέρα'), 'καλαμαριερα');
  assert.equal(K.nAcc('Κουτάλι (spoon)').indexOf('κουταλι'), 0);
  assert.match(V, /if\(o\.type==='lure'&&o\.kind\) kindRecAdd\(o\.kind\);/, 'saved only after a successful save');
  assert.ok(!/alkyon-tk-kindrec/.test(fs.readFileSync(path.join(ROOT, 'v4/store.js'), 'utf8')), 'not in sync');
  assert.match(V, /KGROUPS,null,e\?null:T\('Τι τεχνητό είναι;','What kind of lure\?'\),\{rec:kindRec\}\);/);
  assert.match(V, /placeholder:T\('Αναζήτηση είδους','Search kind'\)/);
});

test('rod: casting weight and PE as min–max, Power L·ML·M·MH·H in new optional field act; old rod saves unchanged', () => {
  assert.match(V, /ACTS=\['L','ML','M','MH','H'\]/);
  assert.match(V, /function join\(\)\{ var x=a\.value\.trim\(\), y=b\.value\.trim\(\); src\.value=x&&y\?x\+'-'\+y:\(x\|\|y\); src\._s=src\.value; \}/, 'writes the same rw/rp text the save already parses');
  assert.match(V, /a\.addEventListener\('input',join\); b\.addEventListener\('input',join\);/, 'rw/rp change only when you type → i0 check keeps old lw');
  assert.match(V, /if\(actV\) o\.act=actV;/);
  assert.match(V, /'techs','lowAt','len','act',/, 'an emptied power is removed (m-tk-gear: list continues, declared)');
  assert.match(V, /L\.len,L\.rw,L\.rp,L\.act,L\.rt,/ /* m-tk-gear: πεδία εργαλείων πριν, declared */);
  assert.match(CSS, /\.tkact \.chip\{min-width:48px;min-height:44px/);
});

test('New item: Library search on top (all kinds, best kind wins), Net · Longline · Pot tiles open gear sets', () => {
  assert.match(V, /var topRow=e\?null:h\('div',\{class:'fld tktop'\}/, 'only for a new item');
  assert.match(V, /LIBK\.forEach\(function\(k\)\{ var P=B\.tkBrowse\.parseQ\(qq,k\), n=0;/);
  assert.match(V, /brw\.__q=qq; brw\.click\(\);/);
  assert.match(BR, /if\(o\.q\)\{ st=Object\.assign\(\{\},st,\{q:String\(o\.q\)\.slice\(0,60\),ser:null,n:PAGE\}\); \}/);
  assert.match(V, /var f=h\('form',\{class:'bform',novalidate:true\},quick,topRow,tyF,/);
  assert.match(V, /if\(topRow\)\{ topRow\.hidden=lc\|\|fromLib\|\|isPG\(ty\.value\);[^\n]*var b2=brwRow\.querySelector\('\.tkbrw2'\); if\(topRow\.hidden&&lbl\.parentNode!==b2\) b2\.append\(lbl\); \}/, 'Label stays reachable (agent P3)');
  /* m-tk-gear (δηλωμένη αλλαγή test, Dinos 21/12 03:59): τα πλακίδια είναι πλέον είδη εξοπλισμού (TY) και ανοίγουν τη φόρμα εργαλείου, όχι τις ρίψεις */
  assert.match(V, /return \(B\.tkKindArt&&B\.tkKindArt\(k\)\)\|\|PGI\[k\]\|\|artOf\(/); // m-tk-art-gear (δηλωμένη): πρώτα η εικόνα 3D, το σχέδιο PGI όπου λείπει
});

test('Gear tab from the start for boat anglers', () => {
  assert.match(V, /var hasGear=gearAll\(\)\.length>0\|\|items\(\)\.some\(function\(x\)\{ return isPG\(x\.type\); \}\)\|\|\(B\.prof&&B\.prof\(\)==='boat'&&!!B\.gearPanel\);/ /* m-tk-gear: + δικά σου εργαλεία, declared */);
});

test('agent P2 fixes: unknown saved power kept; min–max follow a cleared name; kind search shows only matches', () => {
  assert.match(V, /else if\(e&&e\.type==='rod'&&e\.act&&ACTS\.indexOf\(e\.act\)<0\) o\.act=e\.act;/);
  assert.match(V, /function unAuto\(\)\{ setTimeout\(function\(\)\{ rwM\.sync\(\); rpM\.sync\(\); \},0\);/);
  assert.match(V, /if\(has&&!g\._q&&\(flt==='all'\|\|flt===i\)\) open\(G,true\);/);
  assert.match(V, /var on=!!v; g\._q=on;/);
});

/* ===== m-tk-polish Β (mockup v11 #12, #14) ===== */
test('Β: «Many colours» sheet — one record per colour, same model/box/techniques; «Save & other colour» retired', () => {
  assert.match(V, /T\('Άλλο χρώμα ή βάρος','Another colour or weight'\)/);
  assert.match(V, /samB\.hidden=true;/);
  assert.match(V, /var c2=Object\.assign\(\{\},o,\{id:'tk'\+Date\.now\(\)\.toString\(36\)\+i\+Math\.random\(\)\.toString\(36\)\.slice\(2,5\),color:r\.c,qty:r\.n\}\); if\(r\.n===''\) delete c2\.qty;[^\n]*?delete c2\.photo; delete c2\.img;/, 'copies the saved record, own colour and quantity, no photo of another colour');
  assert.match(V, /if\(suf&&oB\.slice\(-suf\.length\)===suf\) c2\.name=/, 'name «Model · Colour» follows the colour'); /* m-tk-lurewt (declared): χωρίς την κατάληξη βάρους (oB = lwStrip) */
  assert.match(V, /if\(o\.type==='lure'&&!e&&mcX\.length\)/, 'new items only');
  assert.match(V, /var nx0=goNext, sm0=goSame, mcX=mcExtra; goNext=goSame=false; mcExtra=\[\];/, 'extras belong to this save only (agent P2)');
  assert.match(V, /r\.w=wi\.value\.replace\(',','\.'\)/, 'decimal comma (agent P1)');
  assert.match(V, /if\(ok\[0\]\.n===''\) qSet\(null\); else qSet\(ok\[0\]\.n\);[^\n]*n:r\.n\}; \}\);/, /* m-tk-p2fix (δηλωμένη): το φύλλο έχει πια «?»· το «δεν μετράω» περνά ως «?» στις γραμμές, ένα «1» που φαίνεται γράφεται 1 */ '«I don\'t track quantity» carries to the other colours (ChatGPT P1)');
  assert.match(V, /if\(r\.n===''\) delete c2\.qty;/);
  assert.match(V, /if\(!lwOn\(\)&&wv>0&&wv<5000\) c2\.w=\[wIn\(wv\)\]/); /* m-tk-lurewt (declared): με κουμπιά βάρους μόνο τα γραμμάρια της Βιβλιοθήκης */
  assert.match(V, /T\('Διάλεξε πρώτα μοντέλο\.','Pick a model first\.'\)/);
  assert.match(V, /T\('Αποθήκευση · ','Save · '\)\+tot\(\)/);
  assert.match(V, /B\.toast\(T\('Αφαιρέθηκε ','Removed '\)\+\(gone\.c\|\|T\('γραμμή','row'\)\),6000,\{label:T\('Αναίρεση','Undo'\)/, '✕ with Undo');
  assert.match(V, /colBox,L\.co,lwF,qtyRow,mcB,moreB/ /* m-tk-lurewt: + lwF, declared */);
});

test('Β: «No colour» chip and ✓ on the picked colour', () => {
  assert.match(V, /T\('Χωρίς χρώμα','No colour'\)/);
  assert.match(CSS, /\.tkcol\[aria-pressed=true\]::after\{content:"[^"]+";content:"[^"]+"\/"";/);
  assert.match(V, /var c=ev\.target\.closest&&ev\.target\.closest\('\.tkcol'\); if\(c&&c!==nb\) nb\.setAttribute\('aria-pressed','false'\);/, 'only one chip pressed (agent P2) — m-tk-polish-c (declared): the «None» tile is itself a .tkcol, so it is excluded');
});
