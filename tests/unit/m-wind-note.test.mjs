// m-wind-note (Dinos 26/12/2026 14:50): «κράτα περιθώριο στον άνεμο ›» δίπλα στο «μέσα στα όριά σου». Μόνο κείμενο, καμία κρίση.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), W = rd('v4/waveat.js');
const src = W.slice(W.indexOf('B.windNoteTxt='), W.indexOf('\nB.waveDay='));
const mk = (en, off) => { const B = { T: (a, b) => en ? b : a, flag: k => k !== off, h: (t, a, ...c) => ({ t, a: a || {}, c: c.filter(Boolean) }), sheet: o => o }; const L = {}; new Function('B', 'document', src)(B, { addEventListener: (k, f) => { L[k] = f; }, querySelector: () => L.open || null }); return { B, L }; };
const txt = n => (n.a.text || '') + n.c.map(txt).join('');
test('ίδια πρόταση, ΕΛ / EN, όλη πατιέται, με πληκτρολόγιο και αναγνώστη', () => {
  const n = mk().B.windNote('Θάλασσα 14–16: μέσα στα όριά σου', ' · 3 Bft'); assert.equal(txt(n), 'Θάλασσα 14–16: μέσα στα όριά σου, κράτα περιθώριο στον άνεμο › · 3 Bft');
  assert.equal(n.a.role, 'button'); assert.equal(n.a.tabindex, '0'); assert.equal(n.a.data.wn, '1');
  assert.equal(txt(mk(true).B.windNote('Sea 14–16: within your limits', '')), 'Sea 14–16: within your limits, leave a margin for wind ›');
});
test('κλειστός διακόπτης windnote → null (μένει η παλιά πρόταση)', () => { assert.equal(mk(false, 'windnote').B.windNote('x', ''), null); assert.match(rd('v4/flags.js'), /windnote:/); });
test('το πάτημα πιάνεται και σε αντίγραφο· άλλο πλήκτρο ή άλλο στοιχείο όχι', () => {
  const { B, L } = mk(); let n = 0; B.windNoteSheet = () => { n++; }; const ev = (type, on, key) => ({ type, key, target: { closest: s => on && s === '[data-wn]' ? {} : null }, preventDefault() {}, stopPropagation() {} });
  L.click(ev('click', true)); L.keydown(ev('keydown', true, 'Enter')); L.keydown(ev('keydown', true, ' ')); assert.equal(n, 3); L.click(ev('click', false)); L.keydown(ev('keydown', true, 'Tab')); L.keydown({ ...ev('keydown', true, 'Enter'), repeat: true }); assert.equal(n, 3); L.open = {}; L.click(ev('click', true)); assert.equal(n, 3, 'ήδη ανοιχτό → όχι δεύτερο φύλλο');
});
test('η εξήγηση: τι μετρήσαμε και τι όχι, ποτέ «ασφαλές» ή «ακριβές»', () => { for (const en of [false, true]) { const s = mk(en).B.windNoteSheet(), t = s.title + txt(s.body); assert.match(t, en ? /1 in 6/ : /1 στις 6/); assert.match(t, en ? /not measured this at sea/ : /Για τη θάλασσα .* δεν το έχουμε μετρήσει/); assert.doesNotMatch(t, /ασφαλ|ακριβ|\bsafe|accura/i); if (en) assert.doesNotMatch(t, /[α-ωΑ-Ω]/); } });
test('Σχέδιο, Έναρξη: μόνο με «✓» και όχι σε λίμνη· το forecast.js δεν άλλαξε', () => {
  assert.match(rd('v4/plan.js'), /wn:\(hd\.charAt\(0\)==='✓'\|\|!!nr\)&&p\.prof!=='lake'/); assert.match(rd('v4/trip.js'), /wn=tProf==='lake'\|\|!B\.windNote\?null:hd\.indexOf\('✓ '\+wnT\)===0/); assert.match(rd('v4/forecast-view.js'), /wnNo=lake\|\|missW\|\|bad\|\|stay\|\|retRed/); assert.doesNotMatch(rd('forecast.js'), /windNote/);
});
