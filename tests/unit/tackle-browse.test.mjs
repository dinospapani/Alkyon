/* 1.14.115 · Περιήγηση βιβλιοθήκης εξοπλισμού (v4/tackle-browse.js): κατηγορίες ανά χρήση/τεχνική και φίλτρα μεγέθους.
   Μηχανισμοί, νήματα, πετονιές και αγκίστρια δεν έχουν κατηγορία στη βιβλιοθήκη· τη βγάζουν κανόνες από όνομα/χαρακτηριστικά.
   Ό,τι δεν είναι σίγουρο πάει «Άλλα». Τρέχει το πραγματικό αρχείο και τις πραγματικές βιβλιοθήκες σε vm. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';

function load() {
  const B = { T: (el) => el, EN: false, num: (v, d) => (+v).toFixed(d || 0).replace('.', ','), tkUnits: { get: () => ({ w: 'g', d: 'kg', l: 'm', r: 'm', s: 'mm' }) } };
  const ctx = { window: { AK: B, LANG: 'el' }, console, Map };
  vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(ROOT, 'v4/tackle-browse.js'), 'utf8'), ctx);
  return { B, TB: B.tkBrowse, ctx };
}
function lib(ctx, k) { vm.runInContext(fs.readFileSync(path.join(ROOT, `tackle-lib-${k}.js`), 'utf8'), ctx); return ctx.window.TACKLE_LIB_K[k]; }
const R = (k, b, m, d) => [k, b, m, d];

test('reels: spinning / baitcasting / conventional / electric from name and specs', () => {
  const { TB } = load(), c = (b, m, d) => TB.cat('reel', R('reel', b, m, d));
  assert.equal(c('Shimano', 'Stella C3000SDH', { spec: '5,1:1 · 220 g' }), 'spin');
  assert.equal(c('Daiwa', '23 Fuego LT 6000D'), 'spin');
  assert.equal(c('Okuma', 'Makaira MK-30000LS'), 'spin');               /* Makaira με μέγεθος spinning */
  assert.equal(c('Shimano', 'Curado DC 150XG'), 'bait');
  assert.equal(c('Daiwa', '24 Tatula SV TW 100H'), 'bait');
  assert.equal(c('Abu Garcia', 'Beast 300 300LP'), 'bait');
  assert.equal(c('Shimano', 'Ocea Jigger 1501XG'), 'conv');               /* 4ψήφιο αλλά conventional */
  assert.equal(c('PENN', 'Fathom II Lever Drag 2-Speed 15'), 'conv');
  assert.equal(c('Okuma', 'Makaira SEA Silver MK-80IISEa-Silver'), 'conv');
  assert.equal(c('Shimano', 'Talica II 10II'), 'conv');
  assert.equal(c('Daiwa', 'Tanacom 1200'), 'elec');
  assert.equal(c('Shimano', 'Forcemaster 3000 3000'), 'elec');
  assert.equal(c('PENN', 'Fathom Electric 30'), 'elec');
  assert.equal(c('Banax', 'Acis 108B', { spec: 'spinning reel · 6,6:1' }), 'spin'); /* ο τύπος της πηγής μετρά πρώτος */
  assert.equal(c('Shimano', 'Beastmaster XC 14000XC', { spec: 'surf casting reel' }), 'spin');
  assert.equal(c('Daiwa', 'Rz 500 RZ500'), 'other');                     /* δεν είναι σίγουρο → Άλλα */
});

test('lines and leaders: PE / mono / fluorocarbon, the type written by the source wins', () => {
  const { TB } = load(), l = (b, m, d) => TB.cat('line', R('line', b, m, d)), ld = (b, m, d) => TB.cat('leader', R('leader', b, m, d));
  assert.equal(l('Shimano', 'Kairiki 8 0.42mm 150m', { spec: 'braided · 0,42 mm' }), 'pe');
  assert.equal(l('Varivas', 'Fune PE8 #2', { spec: 'line · #2' }), 'pe');
  assert.equal(l('Seaguar', 'Grandmax PE Braid Multicolor PE 0,8', { spec: 'braided · PE 0,8' }), 'pe'); /* όχι fluoro επειδή είναι Seaguar */
  assert.equal(l('Seaguar', 'InvizX 4lb 914m', { spec: 'fluorocarbon · 4 lb' }), 'fluoro');
  assert.equal(l('Daiwa', 'J-Flouro Samurai Hidden Concept JFS6-1000H'), 'fluoro');
  assert.equal(l('Shimano', 'Exage 0.305mm 5000m', { spec: 'monofilament · 0,3 mm' }), 'mono');
  assert.equal(l('Sufix', 'Superior 20 lb', { spec: 'Superior · 20 lb' }), 'mono');
  assert.equal(l('Sufix', 'Revolve 4 lb', { spec: 'Revolve · 4 lb' }), 'other');
  assert.equal(ld('Varivas', 'Shock Leader #3', { spec: 'nylon · #3' }), 'mono');
  assert.equal(ld('Tailwalk', 'GOJU KURO-OBI PE 1 30 m', { spec: 'shock leader · PE 1 · 6 lb' }), 'other'); /* «PE 1» = αντιστοιχία, όχι υλικό */
  assert.equal(ld('Pregio', 'Tai-rubber – Tenya Assist Braid SK114 0,6 mm', { spec: 'braided · 0,6 mm' }), 'pe');
});

test('hooks: circle before octopus, assist before double, type from the source first', () => {
  const { TB } = load(), h = (b, m, d) => TB.cat('hook', R('hook', b, m, d));
  assert.equal(h('Gamakatsu', 'Octopus Circle 4x Strong 2/0', { spec: 'circle hook' }), 'circle');
  assert.equal(h('Owner', 'Mutu Light #4'), 'circle');
  assert.equal(h('Gamakatsu', 'Double Assist 520 (2 Pack) 4/0', { spec: 'assist hook' }), 'assist');
  assert.equal(h('BKK', 'Spear Double-61 SS 2/0', { spec: 'double hook' }), 'double');
  assert.equal(h('Owner', 'ST-36 #6', { spec: 'treble hook' }), 'treble');
  assert.equal(h('VMC', 'ILS Inline Single 4X 1/0'), 'inline');
  assert.equal(h('Owner', 'Offset Shank 1/0', { spec: 'worm / bass hook' }), 'worm');
  assert.equal(h('Gamakatsu', 'G-Finesse Stinger (6 Pack) #4', { spec: 'worm / bass hook' }), 'worm');
  assert.equal(h('Owner', 'Chinu 50344 #5', { spec: 'hook' }), 'single');
  assert.equal(h('Mustad', 'Kirby Sea Hook #2', { spec: 'hook' }), 'single');
  assert.equal(h('Gamakatsu', 'R19-B, Retainer Bend (20 Pack) #14', { spec: 'fly hook' }), 'fly');
  assert.equal(h('Gamakatsu', 'Jig 90 Heavy Wire Round Bend 2/0', { spec: 'jig hook' }), 'other');
  assert.equal(h('Morigen', '809BN 2/0', { spec: 'hook' }), 'other');
});

test('rods by technique (name first for narrow ones), lures and accessories from their kind', () => {
  const { TB } = load();
  assert.equal(TB.cat('rod', R('rod', 'Daiwa', 'Emeraldas', { spec: 'σειρά', tech: 'cast' })), 'egi');
  assert.equal(TB.cat('rod', R('rod', 'Shimano', 'Ocea Jigger', { spec: 'σειρά' })), 'jig');
  assert.equal(TB.cat('rod', R('rod', 'Daiwa', 'FT Surf Rods FTS1002MFS')), 'surf');
  assert.equal(TB.cat('rod', R('rod', 'Shimano', 'Grappler', { tech: 'slow' })), 'slow');
  assert.equal(TB.cat('rod', R('rod', 'X', 'Y', { tech: 'any' })), 'any');
  assert.equal(TB.cat('lure', R('lure', 'DTD', 'Real Fish 2.5', { kind: 'egi' })), 'egi');
  assert.equal(TB.cat('lure', R('lure', 'X', 'Y', { kind: 'popper' })), 'top');
  assert.equal(TB.cat('lure', R('lure', 'X', 'Y', { kind: 'inch' })), 'tai');
  assert.equal(TB.cat('lure', R('lure', 'Rapala', 'X-Rap', { spec: 'σειρά' })), 'other');
  assert.equal(TB.cat('acc', R('acc', 'X', 'Y', { kind: 'snap' })), 'snap');
  assert.equal(TB.cat('acc', R('acc', 'X', 'Y', {})), 'other');
});

test('every library row gets a known category; "Other" stays a minority for each kind', () => {
  const { TB, ctx } = load();
  const max = { rod: 0.08, reel: 0.03, line: 0.03, leader: 0.05, hook: 0.2, lure: 0.08, acc: 0.01 };
  for (const k of Object.keys(max)) {
    const rows = lib(ctx, k), keys = TB.CATS[k].map((c) => c[0]), n = {};
    for (const r of rows) { const c = TB.cat(k, r); assert.ok(keys.includes(c), `${k}: ${c}`); n[c] = (n[c] || 0) + 1; }
    assert.ok((n.other || 0) / rows.length <= max[k], `${k}: other ${n.other}/${rows.length}`);
    assert.equal(keys[keys.length - 1], 'other');
    for (const c of keys) if (c !== 'other') assert.ok(n[c] > 0, `${k}: empty category ${c}`);
  }
});

test('size filters: lure weights, rod length, reel size, PE and hook sizes', () => {
  const { TB } = load(), K = TB.buckets, inB = TB.inBucket;
  const v = (k, r) => K[k].v(r, r[3] || {});
  assert.deepEqual([...v('lure', R('lure', 'X', 'Y', { w: [20, 30] }))], [20, 30]);
  assert.deepEqual([...v('lure', R('lure', 'X', 'Y', { spec: 'σειρά · 1,8–141,8 g · 38–178 mm' }))], [1.8, 141.8]);
  assert.ok(inB([20, 30], K.lure.b[1]) && !inB([20, 30], K.lure.b[0]));           /* 10–30 g ναι, < 10 g όχι */
  assert.deepEqual([...v('rod', R('rod', 'X', 'Y', { spec: 'σειρά · 1,85–3,43 m · 1–38 g' }))], [1.85, 3.43]);
  assert.deepEqual([...v('reel', R('reel', 'Shimano', 'Stella C3000SDH'))], [3000]);
  assert.ok(inB([3000], K.reel.b[1], K.reel.inc) && !inB([3000], K.reel.b[0], K.reel.inc));
  assert.deepEqual([...v('line', R('line', 'Shimano', 'Grappler 8 PE 3 300m', { spec: 'braided · PE 3' }))], [3, 3]);
  assert.deepEqual([...v('hook', R('hook', 'X', 'Y', { sz: ['#12', '#1', '2/0', '7/0'] }))], [-12, -1, 2, 7]);
  assert.ok(inB([-1], K.hook.b[2], K.hook.inc) && inB([2], K.hook.b[2], K.hook.inc) && inB([7], K.hook.b[4], K.hook.inc) && !inB([3], K.hook.b[2], K.hook.inc));
});

test('data stays untouched: classifying does not change library rows', () => {
  const { TB, ctx } = load(), rows = lib(ctx, 'reel'), before = JSON.stringify(rows);
  rows.forEach((r) => TB.cat('reel', r));
  assert.equal(JSON.stringify(rows), before);
});
