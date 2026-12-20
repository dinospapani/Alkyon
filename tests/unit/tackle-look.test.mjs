/* 4/12/2026 (Dinos) · tackle-look: εικόνες «Είδος» και τεχνητών, διορθώσεις είδους στη βιβλιοθήκη, αγγλικά ονόματα, κουμπιά Βιβλιοθήκη/Ετικέτα. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
import { fixKind, enName } from '../../tools/tackle-data/rules.mjs';

const R = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const KINDS = ['rod', 'reel', 'line', 'leader', 'hook', 'lure', 'acc'];
const load = (lang) => { const ctx = { window: { LANG: lang } }; for (const k of KINDS) vm.runInNewContext(R(`tackle-lib-${k}.js`), ctx); return ctx.window.TACKLE_LIB_K; };
const GR = /[Ͱ-Ͽἀ-῿]/;

test('fixKind: σίγουρες διορθώσεις, χωρίς λάθος «φούστες»', () => {
  const k = (b, m, d) => { const r = fixKind(['lure', b, m, d]); return r ? r[3].kind : null; };
  assert.equal(k('JLC', 'Trolling Pegasus 230 mm', { spec: 'trolling lure · 230 mm · skirted / soft head', kind: 'troll' }), 'skirt');
  assert.equal(k('DTD', 'Trolling Turbo Skusa DD 9 cm', { spec: 'squid jig (egi) · 9 cm · trolling', kind: 'troll' }), 'egi');
  assert.equal(k('VMC', 'NKS Neko Skirt 1/8 oz.', { spec: 'neko skirt', kind: 'other' }), null, 'όχι φούστα συρτής');
  assert.equal(k('Illex', 'Chubby', { spec: 'σειρά' }), 'crank');
  assert.equal(k('Halco', 'Laser Pro 210', { spec: 'trolling lure · 210 mm', kind: 'troll' }), null, 'πλάνο μένει πλάνο');
  assert.equal(fixKind(['rod', 'X', 'Y', {}]), null);
});

test('enName: όροι καταστημάτων στα αγγλικά, τα λατινικά μένουν', () => {
  assert.equal(enName('Ανταλλακτικά Σώματα Xipi Evo'), 'Xipi Evo replacement bodies');
  assert.equal(enName('Κεφαλές Tai Rubber Ika Dama 60 g'), 'Tai Rubber Ika Dama heads 60 g', 'το είδος μετά το μοντέλο, πριν από το βάρος');
  assert.equal(enName('Θραψαλιέρες Φωσφόρου Χειροποίητες 105g'), 'Handmade glow flying squid jigs 105g', 'επίθετα πριν από το ουσιαστικό');
  assert.equal(enName('Παραμάνες W Snap SN-6 #5'), 'W Snap SN-6 #5', 'όχι διπλό είδος');
  assert.equal(enName('Βαρύδι Καλαμαριέρας EGI Trans 25 g'), 'EGI Trans squid jig weight 25 g', 'γενική πρώτα');
  assert.equal(enName('Στριφτάρι 12-0047 #8'), 'Swivel 12-0047 #8');
  assert.equal(enName('Στριφτάρι Σταυρός με Χάντρες 2/0*1/0'), 'Cross swivel with beads 2/0*1/0');
  assert.equal(enName('Stealth Smooth 8-κλωνο PE 0,23'), 'Stealth Smooth 8-strand PE 0,23');
  assert.equal(enName('Aρματωσιά Sakana'), 'Sakana rig');
  assert.equal(enName('Shimano Vanquish 4000'), null);
});

test('βιβλιοθήκη: στα αγγλικά κανένα ελληνικό όνομα· στα ελληνικά μένουν τα ελληνικά', () => {
  const en = load('en'), el = load('el'); let gr = 0, same = 0;
  for (const k of KINDS) en[k].forEach((r, i) => { if (GR.test(r[1] + r[2])) gr++; if (el[k][i][2] === 'Ανταλλακτικά Σώματα Xipi Evo') same++; });
  assert.equal(gr, 0, 'ελληνικά ονόματα στα αγγλικά');
  assert.equal(same, 1, 'το ελληνικό όνομα μένει στα ελληνικά');
  const pg = en.lure.find((r) => r[1] === 'JLC' && r[2] === 'Trolling Pegasus 230 mm'); assert.equal(pg[3].kind, 'skirt');
});

test('εικόνες: 9 κάρτες «Είδος» και ένα ζευγάρι (εικόνα + μάσκα) για κάθε τεχνητό που βάφεται', () => {
  const art = R('v4/tackle-art.js'), has = JSON.parse(/B\.tkArt\.HAS3D=(\{[^}]*\})/.exec(art.slice(art.indexOf('@@T3LIST')))[1]);
  for (const k of ['rod', 'reel', 'line', 'leader', 'hook', 'lure', 'acc', 'set', 'other']) { assert.ok(has['k-' + k], 'k-' + k); assert.ok(fs.existsSync(path.join(ROOT, 'img/tk3/k-' + k + '.webp'))); }
  assert.ok(fs.existsSync(path.join(ROOT, 'img/tk3/k-line-m.webp')), 'το κύριο νήμα βάφεται');
  const T3L = /var T3L=(\{[^}]*\})/.exec(art)[1].replace(/(\w+):/g, '"$1":').replace(/'/g, '"');
  for (const [k, n] of Object.entries(JSON.parse(T3L))) { assert.ok(fs.existsSync(path.join(ROOT, 'img/tk3/' + n + '.webp')), n); if (k !== 'other') assert.ok(fs.existsSync(path.join(ROOT, 'img/tk3/' + n + '-m.webp')), n + '-m'); }
  assert.match(art, /kind==='head'\)\{ if\(!c0\) a='#8d969e'; if\(!c1\) b='#1f262c'/, 'σκούρο μάτι ζόκας');
});

test('φόρμα: Βιβλιοθήκη + Ετικέτα αμέσως κάτω από το «Είδος», πριν από το «Όνομα»· μαζεμένες ομάδες', () => {
  const v = R('v4/tackle-view.js');
  /* m-tk-form (δηλωμένη αλλαγή): το «Είδος» είναι πλέον μεταβλητή tyF (κρύβεται όταν φαίνεται η κάρτα Βιβλιοθήκης)· ίδια σειρά */
  assert.match(v, /var tyF=fld\(T\('Είδος','Kind'\),tyPick\);/);
  assert.match(v, /tyF,lcard,brwRow,L\.nm,/); /* m-lure-form (δηλωμένη αλλαγή test): η κάρτα του τεχνητού της Βιβλιοθήκης (κρυφή για τα άλλα είδη) μπαίνει πριν από τη Βιβλιοθήκη */
  assert.match(v, /class:'tkbrw2'\},brw,lbl\)/);
  assert.match(v, /'aria-expanded':'false'/);
  assert.match(v, /B\.tkKindArt&&B\.tkKindArt\(k\)/);
  assert.match(R('v4/help.js'), /\['1\.14\.121',\[T\('Εξοπλισμός: νέες εικόνες/);
});
