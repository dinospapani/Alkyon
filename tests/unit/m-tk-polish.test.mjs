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
  assert.match(V, /'techs','lowAt','len','act'\]/, 'an emptied power is removed');
  assert.match(V, /L\.fr,L\.len,L\.rw,L\.rp,L\.act,L\.rt,/);
  assert.match(CSS, /\.tkact \.chip\{min-width:48px;min-height:44px/);
});

test('New item: Library search on top (all kinds, best kind wins), Net · Longline · Pot tiles open gear sets', () => {
  assert.match(V, /var topRow=e\?null:h\('div',\{class:'fld tktop'\}/, 'only for a new item');
  assert.match(V, /LIBK\.forEach\(function\(k\)\{ var P=B\.tkBrowse\.parseQ\(qq,k\), n=0;/);
  assert.match(V, /brw\.__q=qq; brw\.click\(\);/);
  assert.match(BR, /if\(o\.q\)\{ st=Object\.assign\(\{\},st,\{q:String\(o\.q\)\.slice\(0,60\),ser:null,n:PAGE\}\); \}/);
  assert.match(V, /var f=h\('form',\{class:'bform',novalidate:true\},quick,topRow,tyF,/);
  assert.match(V, /if\(topRow\)\{ topRow\.hidden=lc\|\|fromLib; var b2=brwRow\.querySelector\('\.tkbrw2'\); if\(topRow\.hidden&&lbl\.parentNode!==b2\) b2\.append\(lbl\); \}/, 'Label stays reachable (agent P3)');
  assert.match(V, /var GT=\[\['net',T\('Δίχτυ','Net'\)/);
  assert.match(V, /if\(B\.gearStart\) B\.gearStart\(gt\[0\]\); else B\.gearPanel\(\);/, 'direct «New set» once Main adds gearStart');
  assert.match(V, /if\(!e&&!spearNow&&B\.gearPanel\)/);
});

test('Gear tab from the start for boat anglers', () => {
  assert.match(V, /var hasGear=gearAll\(\)\.length>0\|\|\(B\.prof&&B\.prof\(\)==='boat'&&!!B\.gearPanel\);/);
});

test('agent P2 fixes: unknown saved power kept; min–max follow a cleared name; kind search shows only matches', () => {
  assert.match(V, /else if\(e&&e\.type==='rod'&&e\.act&&ACTS\.indexOf\(e\.act\)<0\) o\.act=e\.act;/);
  assert.match(V, /function unAuto\(\)\{ setTimeout\(function\(\)\{ rwM\.sync\(\); rpM\.sync\(\); \},0\);/);
  assert.match(V, /if\(has&&!g\._q&&\(flt==='all'\|\|flt===i\)\) open\(G,true\);/);
  assert.match(V, /var on=!!v; g\._q=on;/);
});
