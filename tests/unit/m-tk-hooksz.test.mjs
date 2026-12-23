// m-tk-hooksz (23/12/2026, Dinos 21:09 «πρέπει τα size να τα διαλέγεις», 21:12 «Β», 21:35 «Ναι»· brief claude/alkyon-m-tk-hooksz-brief-2026-12-23.md v2):
// αγκίστρια: κουμπιά μεγεθών, ποσότητα ανά μέγεθος, μία εγγραφή tackle ανά μέγεθος («Μοντέλο · 2/0», sz:['2/0']).
// Η ροή της φόρμας ελέγχεται στον browser (tests/run.py, ενότητα «m-tk-hooksz»)· εδώ οι κανόνες μεγεθών, ο κώδικας της αποθήκευσης
// και ότι το απόθεμα / η Ετοιμασία (tackle-core.js, ανέγγιχτο) μετρούν κάθε μέγεθος χωριστά.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { FakeServer, device } from './harness.mjs';

const V = fs.readFileSync(new URL('../../v4/tackle-view.js', import.meta.url), 'utf8');
const C = fs.readFileSync(new URL('../../v4/log.css', import.meta.url), 'utf8');
const a = V.indexOf('/* m-tk-hooksz (Dinos 23/12 21:09 / 21:12 «Β»): μεγέθη αγκιστριών.'), b = V.indexOf('/* ---------- λίστα ---------- */');
const HZ = (() => { const ctx = { B: {} }; vm.runInNewContext(V.slice(a, b), ctx); return ctx.B.tkHz; })();
const J = x => JSON.parse(JSON.stringify(x));

test('1 · «1», «#1», «No.1», «nº 1» = #1· «1/0», «1 / 0», «#1/0» = 1/0· άλλο κείμενο μένει (έως 12)', () => {
  assert.ok(a > 0 && b > a);
  for (const z of ['1', '#1', 'No.1', 'no 1', 'nº1', ' 1 ']) assert.equal(HZ.canon(z), '#1', z);
  for (const z of ['1/0', '1 / 0', '#1/0', 'No.1/0']) assert.equal(HZ.canon(z), '1/0', z);
  assert.equal(HZ.canon('12'), '#12'); assert.equal(HZ.canon('M'), 'M'); assert.equal(HZ.canon(''), '');
});

test('2 · σειρά ψαρά: #14 → #1 → 1/0 → 10/0 → ό,τι δεν είναι αριθμός· «10/0» ΜΕΤΑ το «2/0»', () => {
  assert.deepEqual(J(HZ.sort(['10/0', '2/0', '#1', 'M', '#14', '1/0', '#6'])), ['#14', '#6', '#1', '1/0', '2/0', '10/0', 'M']);
  assert.deepEqual(J(HZ.DEF), J(HZ.sort(HZ.DEF)), 'τα συνηθισμένα είναι ήδη ταξινομημένα');
});

test('3 · «Μοντέλο · 2/0» → βάση «Μοντέλο», κατάληξη 2/0· όνομα χωρίς μέγεθος μένει ίδιο', () => {
  assert.equal(HZ.base('Decoy Pike JS-3 Type R · 2/0'), 'Decoy Pike JS-3 Type R'); assert.equal(HZ.suf('Decoy Pike JS-3 Type R · 2/0'), '2/0');
  assert.equal(HZ.base('Owner · #6'), 'Owner'); assert.equal(HZ.suf('Owner · #6'), '#6'); assert.equal(HZ.suf('Owner · 6'), '#6');
  assert.equal(HZ.base('Owner Cutting Point'), 'Owner Cutting Point'); assert.equal(HZ.suf('Owner Cutting Point'), '');
  assert.equal(HZ.base('Jig · ροζ'), 'Jig · ροζ', 'μόνο μεγέθη αγκιστριών κόβονται');
  assert.equal(HZ.base('BKK Spear Double-61 SS 2/0'), 'BKK Spear Double-61 SS', 'Βιβλιοθήκη: μέγεθος χωρίς «·»'); assert.equal(HZ.suf('BKK Spear Double-61 SS 2/0'), '2/0');
  assert.equal(HZ.base('Mustad Hoodlum 92'), 'Mustad Hoodlum 92', 'σκέτος αριθμός χωρίς «·» μένει (μπορεί να είναι μοντέλο)'); assert.equal(HZ.base('Owner #6'), 'Owner');
});

test('4 · η Βιβλιοθήκη δεν γράφει πια όλα τα μεγέθη στο κείμενο· γίνονται κουμπιά χωρίς πατημένο', () => {
  assert.doesNotMatch(V, /set\(hs,d\.sz\.join/);
  assert.match(V, /if\(r\[0\]==='hook'\) hzLib\(d\.sz\);/);
  assert.match(V, /L\.hs\.hidden=true;/);
  assert.match(V, /class:'chip tkhzc','aria-pressed':String\(on\)/);
});

test('5 · αποθήκευση νέου: μία εγγραφή ανά μέγεθος, όλα ή τίποτα, Αναίρεση μόνο όσων δεν άλλαξαν, «επόμενο» μετά από όλα', () => {
  assert.match(V, /o\.sz=\[hzK\[0\]\]; o\.name=hzName\(hzB,hzK\[0\]\);/);
  assert.match(V, /hzKs\.slice\(1\)\.forEach\(function\(z,i\)\{ if\(!hzOk\) return; var c2=Object\.assign\(\{\},o,\{id:/);
  assert.match(V, /if\(put\(c2,\{quiet:true\}\)\)/, 'χωρίς «Δοκίμασε ξανά» που γράφει μόνο ένα μέγεθος');
  assert.match(V, /if\(!hzOk\)\{ \[o\.id\]\.concat\(hzIds\)\.forEach\(function\(id\)\{ S\(\)\.remove\('tackle',id\);/);
  assert.match(V, /if\(w&&\(c\._u!=null&&w\._u!=null\?c\._u===w\._u:tkJ\(c\)===tkJ\(w\)\)&&!hzRef\(id\)\)\{/, 'ChatGPT P1: όλη η εγγραφή (_u) και καμία αναφορά');
  assert.match(V, /if\(nx\) form\(null,\{type:v,lib:keepK\.lib&&!keepK\.same,keep:keepK\}\); return; \}/);
  assert.match(V, /if\(!e&&!hzK\.length&&!hzNoOk\)\{ hzNx=nx0; hzAskShow\('none'\); return; \}/, 'χωρίς μέγεθος → ερώτηση');
  assert.match(V, /var hzD=hzDups\(hzB,hzK\); if\(hzD\.length\)\{ hzNx=nx0; hzAskShow\('dup',hzD\); return; \}/, 'ίδιο μοντέλο + μέγεθος → ερώτηση');
});

test('6 · επεξεργασία: ένα μέγεθος → αλλάζει και η κατάληξη· παλιό με πολλά μεγέθη μένει πολλά', () => {
  assert.match(V, /else if\(hzK\.length\)\{ o\.sz=hzMulti\?hzK:\[hzK\[0\]\]; if\(!hzMulti&&hzE\.length===1&&hzK\[0\]!==hzE\[0\]&&hzSuf\(o\.name\)===hzE\[0\]\) o\.name=hzName\(hzBase\(o\.name\),hzK\[0\]\);/);
  assert.match(V, /var hzE=e&&e\.type==='hook'\?\(e\.sz\|\|\[\]\)\.map\(hzCanon\)\.filter\(Boolean\):\[\], hzMulti=!e\|\|hzE\.length>1, hzRows=!e;/);
});

test('7 · CSS: 5 κουμπιά ανά σειρά, ≥ 44 px, αριθμός που γράφεται', () => {
  assert.match(C, /\.tkhzg\{display:grid;grid-template-columns:repeat\(5,minmax\(0,1fr\)\)/);
  assert.match(C, /\.tkhzg \.tkhzc\{min-height:44px/);
  assert.match(C, /\.tkhzrows \.tkhzn\{width:64px;max-width:64px;min-height:44px/);
});

function phone(srv) { const d = device(srv); d.load('v4/tackle-core.js'); d.B = d.ctx.AK; d.K = d.B.tkPack; d.S = d.B.tkStock; return d; }
const it = (d, id) => d.store.get('tackle', id);

test('8 · δύο μεγέθη = δύο αποθέματα: −1 στο 2/0 δεν αγγίζει το 4/0· η Ετοιμασία δείχνει χωριστή γραμμή ανά μέγεθος', () => {
  const p = phone(new FakeServer());
  const h2 = p.store.save('tackle', { type: 'hook', name: 'Decoy Pike JS-3 Type R · 2/0', sz: ['2/0'], qty: 10 });
  const h4 = p.store.save('tackle', { type: 'hook', name: 'Decoy Pike JS-3 Type R · 4/0', sz: ['4/0'], qty: 3 });
  p.S.moveMany(it(p, h2), [['-', 'pl:pl-boat', 10]]); p.S.moveMany(it(p, h4), [['-', 'pl:pl-boat', 3]]);
  p.S.adj(it(p, h2), -1); assert.equal(p.S.state(it(p, h2)).box['pl:pl-boat'], 9); assert.equal(p.S.state(it(p, h4)).box['pl:pl-boat'], 3);
  p.K.want('pl-boat', 'tk', h2, true, 5); p.K.want('pl-boat', 'tk', h4, true, 5);
  const R = p.K.missing('pl-boat'); const all = [...R.bring, ...R.check, ...R.buy, ...R.ok];
  assert.equal(all.filter(x => x.ref === h2 || x.ref === h4).length, 2, 'μία γραμμή ανά μέγεθος');
  assert.equal(R.buy.filter(x => x.ref === h4).length, 1, 'λείπουν 2 από το 4/0 → αγορά');
  assert.equal(R.ok.filter(x => x.ref === h2).length, 1, 'το 2/0 φτάνει');
});
