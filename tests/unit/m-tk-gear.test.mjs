/* m-tk-gear (Dinos 21/12 03:59 «να διαλέγω net, longline, pot, να βάζω τα specs και να καταχωρούνται στα tackles», 04:04 «Προχώρα»): «Τα εργαλεία μου». */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';

const V = fs.readFileSync(path.join(ROOT, 'v4/tackle-view.js'), 'utf8');
const GV = fs.readFileSync(path.join(ROOT, 'v4/gear-view.js'), 'utf8');

test('net / longline / pot are tackle kinds with the same keys as gear-view TYPES', () => {
  assert.match(V, /var PGT=\['net','ll','trap'\]/);
  assert.match(GV, /var TYPES=\{ll:\{[^}]*\},net:\{[^}]*\},trap:\{/, 'same keys as the sets');
  for (const k of ['net', 'll', 'trap']) assert.match(V, new RegExp("\\['" + k + "',T\\('"), k + ' in TY');
  assert.match(V, /all=items\(\)\.filter\(function\(x\)\{ return !isPG\(x\.type\); \}\)/, 'not in «All»');
});

test('form: 2–4 fields per kind; empty = nothing saved; one ★ per kind; emptied fields removed', () => {
  assert.match(V, /L\.pm\.hidden=L\.ph\.hidden=L\.pk\.hidden=v!=='net'; L\.pho\.hidden=L\.phs\.hidden=v!=='ll'; L\.pn\.hidden=L\.pt\.hidden=v!=='trap';/);
  assert.match(V, /if\(\(v==='net'\|\|v==='ll'\)&&nl>0\)\{ if\(nl>20000\)\{ err\.textContent=/);
  assert.match(V, /var lenI=inp\(e&&e\.type==='rod'&&e\.len>0/, 'agent P1: a net length never becomes a rod length');
  assert.match(V, /else if\(!isSet&&!isPG\(v\)&&qt\.value!==''/, 'agent P2: no hidden qty');
  assert.match(V, /if\(nmh>0\) o\.mesh=\(pMesh\.value===i0g\.mesh&&e&&e\.mesh\)\?e\.mesh:nmh;/, 'unchanged value keeps stored number');
  assert.match(V, /'len','act','mesh','ht','nk','hooks','hsz','n','tgt','star'\]/);
  assert.match(V, /if\(isPG\(o\.type\)&&o\.star\) items\(\)\.forEach\(function\(x\)\{ if\(x\.id!==o\.id&&x\.type===o\.type&&x\.star\)/);
  assert.match(V, /var MORE=\{net:\[L\.sp,L\.nt,phRow\],ll:\[L\.sp,L\.nt,phRow\],trap:\[L\.sp,L\.nt,phRow\],/);
  assert.match(V, /topRow\.hidden=lc\|\|fromLib\|\|isPG\(ty\.value\);/, 'no Library for gear');
});

test('meta line per kind', () => {
  const pick = n => { const i = V.indexOf(n); const e = "return m.join(' · '); }"; return V.slice(i, V.indexOf(e, i) + e.length); };
  const f = new Function('T', 'B', pick('function pgMeta(') + '\nreturn pgMeta;');
  const pg = f((a) => a, { tkDec: x => String(x).replace('.', ',') });
  assert.equal(pg({ type: 'net', len: 300, mesh: 24, ht: 1.8, nk: 'tram' }), 'μανωμένο · 300 m · μάτι 24 mm · ύψος 1,8 m');
  assert.equal(pg({ type: 'net', len: 300, mesh: 24, nk: 'mono' }, true), 'μονό · μάτι 24 mm', 'list row: length is in the title (ChatGPT P2)');
  assert.equal(pg({ type: 'll', hooks: 150, hsz: '7' }), '150 αγκίστρια · Νο 7');
  assert.equal(pg({ type: 'trap', n: 6, tgt: 'χταπόδι' }), '6 κομμάτια · χταπόδι');
  assert.equal(pg({ type: 'trap', n: 1 }), '1 κομμάτι');
});

test('Gear tab: «In the water now» + «My gear» with ★ first and «In the water» from the set\'s tkg', () => {
  assert.match(V, /T\('Στο νερό τώρα','In the water now'\)/);
  assert.match(V, /if\(g\.tkg&&\(g\.state==='out'\|\|g\.state==='hauling'\)\) wet\[g\.tkg\]=1;/, 'same states as gearOut() (agent P3)');
  assert.match(V, /T\('Τα εργαλεία μου','My gear'\)/);
  assert.match(V, /onclick:function\(\)\{ form\(null,\{type:'net'\}\); \}/);
  assert.match(V, /var hasGear=gearAll\(\)\.length>0\|\|items\(\)\.some\(function\(x\)\{ return isPG\(x\.type\); \}\)\|\|/);
  assert.ok(!/B\.gearStart\(gt\[0\]\)/.test(V), 'tiles open the gear form, not the sets');
});
