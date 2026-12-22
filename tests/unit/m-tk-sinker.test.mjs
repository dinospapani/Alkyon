/* m-tk-sinker (Dinos 22/12 05:32 «Ναι» στο brief v3): βάρος g στο Βαρίδι / Φελλό, αναζήτηση «40g / 40 γρ»,
   «σαλαγκιά» = τριπλό αγκίστρι (treble) στη Βιβλιοθήκη και στη λίστα. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';

const V = fs.readFileSync(path.join(ROOT, 'v4/tackle-view.js'), 'utf8');
const SRC = fs.readFileSync(path.join(ROOT, 'v4/tackle-browse.js'), 'utf8');
const blk = V.slice(V.indexOf('/* m-tk-sinker (Dinos 22/12)'), V.indexOf('/* ---------- λίστα ---------- */'));
const fx = (() => { const c = { W: (g) => +g, kname: (k) => ({ sinker: 'Βαρίδι', float: 'Φελλός' }[k] || '') }; vm.runInNewContext(blk + ';this.hasW=hasW;this.isTreble=isTreble;this.tkHay=tkHay;', c); return c; })();

test('weight field: lures as before, plus Sinker and Float; not other accessories or types', () => {
  assert.ok(fx.hasW('lure', '') && fx.hasW('acc', 'sinker') && fx.hasW('acc', 'float'));
  assert.ok(!fx.hasW('acc', 'swivel') && !fx.hasW('acc', '') && !fx.hasW('hook', 'sinker') && !fx.hasW('rod', ''));
  assert.match(V, /L\.wt\.hidden=!hasW\(v,ak\.value\); L\.co\.hidden=L\.kd\.hidden=v!=='lure';/, 'colour / lure kind stay lure-only');
  assert.match(V, /ak\.addEventListener\('change',function\(\)\{ vis\(\); \}\);/, 'changing the accessory kind shows / hides the field');
});

test('save: an accessory with weight keeps w (unchanged if the field was not touched), others drop it', () => {
  const s = V.slice(V.indexOf("if(v==='acc'){ if(hasW(v,ak.value))"), V.indexOf("if(v==='lure'){ var ws="));
  assert.match(s, /if\(wAcc\.length\) o\.w=\(wt\.value===i0\.wt&&e&&e\.w\)\?e\.w:wAcc; else delete o\.w; \} else delete o\.w;/);
  assert.ok(!/var wa=/.test(s), 'must not shadow the water select «wa» (var hoisting broke every save)');
  assert.match(s, /wIn\(parseFloat\(x\.replace\(',','\.'\)\)\)/, 'decimal comma accepted, unit converted like lures');
});

test('list search finds weights written any common way, and the accessory kind name', () => {
  const h = fx.tkHay({ type: 'acc', kind: 'sinker', w: [40, 7.5] }).toLowerCase();
  ['40g', '40 g', '40γρ', '40 γρ', '40gr', '7,5g', '7.5 g', 'βαρίδι'].forEach((q) => assert.ok(h.includes(q), q));
  assert.ok(!fx.tkHay({ type: 'acc', kind: 'swivel' }).includes('g'), 'no weights → nothing added');
  assert.match(V, /\(\[x\.name,x\.brand,x\.spec,x\.notes,x\.color,x\.box\]\.join\(' '\)\+' '\+tkHay\(x\)\)\.toLowerCase\(\)\.indexOf\(ql\)>=0/);
});

test('σαλαγκιά: a treble hook is found as «σαλαγκιά / σαλαγκια» and labelled in Greek only', () => {
  const t = { type: 'hook', name: 'VMC 9649BZ Treble', brand: 'VMC' };
  assert.ok(fx.isTreble(t) && !fx.isTreble({ type: 'hook', name: 'Owner SSW' }) && !fx.isTreble({ type: 'lure', name: 'Treble Minnow' }));
  assert.ok(fx.tkHay(t).includes('σαλαγκιά') && fx.tkHay(t).includes('σαλαγκια'));
  assert.match(V, /if\(isTreble\(it\)&&!EN\) m\.push\('σαλαγκιά \(τριπλό\)'\);/);
});

test('Library search: «σαλαγκιά / σαλαγκιές / τριπλό» mean treble and find real VMC trebles', () => {
  const ctx = { window: { AK: { T: (a) => a, num: (x) => String(x) } } }; ctx.window.window = ctx.window; vm.runInNewContext(SRC, ctx);
  const { parseQ, matchQ } = ctx.window.AK.tkBrowse;
  const c = { window: { LANG: 'el' } }; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'tackle-lib-hook.js'), 'utf8'), c); const H = c.window.TACKLE_LIB_K.hook;
  const m = (q) => H.filter((r) => matchQ(r, parseQ(q, 'hook')));
  const tr = m('treble').length; assert.ok(tr > 50, 'library has trebles');
  ['σαλαγκιά', 'σαλαγκια', 'σαλαγκιές', 'τριπλό'].forEach((q) => assert.equal(m(q).length, tr, q));
  const v = m('σαλαγκιά vmc'); assert.ok(v.length > 0 && v.every((r) => /vmc/i.test(r[1] + ' ' + r[2]) && /treble/i.test(r[1] + ' ' + r[2] + JSON.stringify(r[3] || ''))), 'σαλαγκιά vmc → VMC trebles only');
});
