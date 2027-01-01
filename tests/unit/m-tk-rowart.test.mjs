// m-tk-rowart (Dinos 30/12/2026): η εικόνα στη γραμμή «✓ είδος … Αλλαγή» ακολουθεί το χρώμα
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const V = readFileSync(new URL('../../v4/tackle-view.js', import.meta.url), 'utf8');

test('upd() βάφει και τη γραμμή που φαίνεται, όχι μόνο το πλακίδιο', () => {
  assert.ok(V.includes("kdPick.querySelectorAll('.tkpk.on .tkpa,.tkpsel .tkpa')"));
  assert.ok(V.includes('if(t._ah!==ah){ t._ah=ah; t.innerHTML=ah; }'), 'ξαναγράφει μόνο όταν άλλαξε η εικόνα');
});
test('ένας κανόνας για παλιά πεδία χρώματος: προεπισκόπηση όπως αποθήκευση', () => {
  const cond = "e&&e.type==='lure'&&e.color&&co.value.trim()!==String(e.color).trim()&&LCK.every(function(k){ return !o[k]||o[k]===(e[k]||lx0[k]); })";
  assert.equal(V.split(cond).length - 1, 2, 'colRead και αποθήκευση με την ίδια συνθήκη');
  assert.match(V, /function curCols\(\)\{ return artCols\(colRead\(/);
});
