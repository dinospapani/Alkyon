// Alkyon · tackle-match (30/11/2026): έλεγχος σετ ανά τεχνική. Τρέχει το πραγματικό v4/tackle-match.js σε vm.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';

function load(en) {
  const AK = { EN: !!en, T: (g, e) => (en ? e : g) };
  const ctx = { window: { AK } }; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'v4/tackle-match.js'), 'utf8'), ctx);
  return AK.tackleMatch;
}
const M = load(false);
const J = x => JSON.parse(JSON.stringify(x));
const st = (r, k) => (r.rows.find(x => x.k === k) || {}).st;

test('τεχνική από το καλάμι', () => {
  assert.equal(M.techOf({ tech: 'egi' }), 'egi');
  assert.equal(M.techOf({ tech: 'cast', lw: [1, 7] }), 'lrf');
  assert.equal(M.techOf({ tech: 'cast', lw: [8, 32] }), 'shoreL');
  assert.equal(M.techOf({ tech: 'any', lw: [50, 150] }), 'shoreH');
  assert.equal(M.techOf({ tech: 'jig', lw: [20, 60] }), 'slj');
  assert.equal(M.techOf({ tech: 'jig', lw: [150, 250] }), null);
  assert.equal(M.techOf({ tech: 'bottom', name: 'Tai Rubber 100' }), 'tai');
  assert.equal(M.techOf({ tech: 'bottom', name: 'Surf 4.2' }), null);
  assert.equal(M.techOf({ tech: 'cast' }), null, 'χωρίς βάρος δολώματος: καμία τεχνική');
  assert.equal(M.techOf({ tech: 'cast', lw: [8, 32] }, 'slow'), 'slow', 'η επιλογή του χρήστη έχει προτεραιότητα');
});

test('ανάγνωση PE και αντοχής από τα χαρακτηριστικά', () => {
  assert.equal(M.pe({ spec: 'πλεκτό PE 1.5 · 30 lb · 8 κλωστές' }), 1.5);
  assert.equal(M.pe({ spec: 'braided PE 0,8' }), 0.8);
  assert.equal(M.lb({ spec: 'braided PE 1 · 22 lb · 0.165 mm' }), 22);
  assert.equal(M.lb({ spec: 'monofilament · #2,5 · 10 lb (4,5 kg)' }), 10);
  assert.equal(M.lb({ spec: 'fluorocarbon 0,40 mm' }), null);
});

test('drag: ποσοστά του The Fisherman', () => {
  assert.equal(M.dragPct(20, true), 0.15); assert.equal(M.dragPct(30, true), 0.20); assert.equal(M.dragPct(80, true), 0.25);
  assert.equal(M.dragPct(12, false), 0.20); assert.equal(M.dragPct(40, false), 0.25); assert.equal(M.dragPct(100, false), 0.30);
});

test('σωστό σετ eging: όλα ✔ ή ℹ', () => {
  const r = M.check({ rod: { tech: 'egi', pe: [0.4, 1.0] }, reel: { drag: 9, cap: [[0.6, 200], [0.8, 150], [1, 120]] }, line: { spec: 'braided PE 0.8 · 16 lb', qty: 150 }, leader: { spec: 'fluorocarbon 10 lb' } });
  assert.equal(r.tech, 'egi'); assert.equal(r.w.length, 0);
  assert.equal(st(r, 'rodpe'), 'ok'); assert.equal(st(r, 'winpe'), 'ok'); assert.equal(st(r, 'cap'), 'ok'); assert.equal(st(r, 'drag'), 'info'); assert.equal(st(r, 'lead'), 'ok');
  assert.match(r.rows.find(x => x.k === 'drag').txt, /1,1 kg.*15%/);
});

test('λάθος σετ: PE εκτός καλαμιού και τεχνικής, λίγο νήμα, αδύναμο drag', () => {
  const r = M.check({ rod: { tech: 'cast', lw: [1, 7], pe: [0.2, 0.6] }, reel: { drag: 2, cap: [[2, 100]] }, line: { spec: 'braided PE 2 · 35 lb', qty: 100 } });
  assert.equal(r.tech, 'lrf');
  assert.equal(st(r, 'rodpe'), 'warn'); assert.equal(st(r, 'winpe'), 'warn'); assert.equal(st(r, 'cap'), 'warn'); assert.equal(st(r, 'drag'), 'warn');
  assert.ok(r.w.length >= 4);
});

test('μέτρα: εκτίμηση όταν ο κατασκευαστής δεν δίνει το PE', () => {
  assert.deepEqual(J(M.capFor({ cap: [[1, 300]] }, 1)), { m: 300, est: false });
  assert.deepEqual(J(M.capFor({ cap: [[1, 300], [2, 150]] }, 1.5)), { m: 200, est: true });
  assert.equal(M.capFor({}, 1), null);
});

test('slow jig: βάθος από τα μέτρα, παράμαλλο +10 lb, jig ανά βάθος', () => {
  const r = M.check({ rod: { tech: 'slow', lw: [150, 250], pe: [1.5, 3] }, reel: { drag: 10, cap: [[2, 500]] }, line: { spec: 'PE 2 · 35 lb', qty: 400 }, leader: { spec: 'fluorocarbon 40 lb' } });
  const cap = r.rows.find(x => x.k === 'cap');
  assert.equal(cap.st, 'ok'); assert.match(cap.txt, /βάθος έως ~310 m/); assert.match(cap.txt, /600 m/);
  assert.equal(st(r, 'lead'), 'warn', '40 lb < 35+10');
  assert.match(r.rows.find(x => x.k === 'depth').txt, /45–76 m/);
});

test('χωρίς στοιχεία: «δεν υπάρχουν στοιχεία», όχι εικασία', () => {
  const r = M.check({ rod: { tech: 'egi' }, reel: {}, line: { spec: 'Shimano Kairiki' } });
  assert.equal(st(r, 'rodpe'), 'na'); assert.equal(st(r, 'cap'), 'na'); assert.equal(st(r, 'drag'), 'na'); assert.equal(r.w.length, 0);
});

test('αγγλικά με τελεία', () => {
  const E = load(true), r = E.check({ rod: { tech: 'egi', pe: [0.4, 1] }, line: { spec: 'PE 0.8 · 16 lb' } });
  assert.match(r.rows.find(x => x.k === 'drag').txt, /Set the drag to ~1\.1 kg/);
});
