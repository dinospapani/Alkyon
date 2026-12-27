// m-tk-formsafe (Dinos 27/12/2026 07:52 «Ναι» · claude/alkyon-tk-audit-2026-12-24.md, πακέτο 3 και T15).
// Τίτλοι, Ετικέτα, αριθμοί. Η ερώτηση πριν από το κλείσιμο ελέγχεται στην ενότητα browser «m-tk-formsafe».
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), V = rd('v4/tackle-view.js');
const c = { window: { AK: { h: () => ({}), T: a => a } }, console, document: {} }; c.window.window = c.window; vm.createContext(c);
vm.runInContext(rd('v4/tklabel.js'), c);
for (const k of ['rod', 'reel', 'line', 'leader', 'hook', 'lure', 'acc']) vm.runInContext(rd('tackle-lib-' + k + '.js'), c);
const K = c.window.TACKLE_LIB_K, L = c.window.AK.tkLabel;
const cut = (a, b) => { const i = V.indexOf(a), j = V.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return V.slice(i, j); };
const fx = vm.runInContext('(function(){var B={};' + V.match(/^var BR=.*$/m)[0] + cut('var BR2=', '\nfunction setMem') + ';' + V.match(/^var num=.*$/m)[0] + V.match(/^function pairs\(s\).*$/m)[0] + V.match(/^function wList\(t\).*$/m)[0] + ';return {tkTitle:tkTitle,pairs:pairs,wList:wList,BR:BR,BR2:BR2};})()', c);
const J = x => JSON.parse(JSON.stringify(x));

test('T9: κάθε μάρκα της Βιβλιοθήκης με πάνω από μία λέξη είναι γνωστή (αλλιώς ο τίτλος κόβεται)', () => {
  const known = fx.BR.concat(fx.BR2).map(x => x.toLowerCase()), miss = new Set();
  for (const k in K) for (const r of K[k]) if (/\s/.test(r[1].trim()) && !known.includes(r[1].trim().toLowerCase())) miss.add(r[1]);
  assert.deepEqual([...miss], []);
});
test('T9: σε όλη τη Βιβλιοθήκη ο τίτλος δεν γράφει τίποτα δύο φορές και η μάρκα βγαίνει ολόκληρη', () => {
  let bad = [], brand = [];
  const twice = s => { const w = s.toLowerCase().split(/\s+/); for (let n = 1; n <= w.length / 2; n++) for (let i = 0; i + 2 * n <= w.length; i++) { const x = w.slice(i, i + n).join(' '); if (x.length > 2 && x === w.slice(i + n, i + 2 * n).join(' ')) return true; } return false; };
  for (const k in K) for (const r of K[k]) { const full = (r[1] + ' ' + r[2]).trim();
    const t = fx.tkTitle({ brand: full, name: r[2] }); if (t.mdl !== r[2] && !r[2].toLowerCase().startsWith(r[1].toLowerCase()) && (twice(t.mdl) && !twice(r[2]) || t.mdl.length > r[2].length + 1)) bad.push(full + ' → ' + t.mdl);
    if (/\s/.test(r[1].trim()) && t.br.toLowerCase() !== r[1].trim().toLowerCase()) brand.push(r[1] + ' → ' + t.br); }
  assert.deepEqual(bad.slice(0, 5), []); assert.deepEqual(brand.slice(0, 5), []);
});
test('T9: τα παραδείγματα του audit, και ό,τι δούλευε μένει', () => {
  const t = (brand, name) => { const x = fx.tkTitle({ brand, name }); return x.br + '|' + x.mdl; };
  assert.equal(t('KZ Lures BR200 Topwater 20 cm', 'BR200 Topwater 20 cm'), 'KZ Lures|BR200 Topwater 20 cm');
  assert.equal(t('KZ Lures BR200 Topwater 20 cm', 'BR200 Topwater 20 cm · ροζ · 80 g'), 'KZ Lures|BR200 Topwater 20 cm · ροζ · 80 g');
  assert.equal(t('', 'The Old Fisherman Jig'), 'The Old Fisherman|Jig');
  assert.equal(t('', 'Molix Molix Shad 140 Swimbait'), '|Molix Shad 140 Swimbait');
  assert.equal(t('Banax Ionix SW 108HBL', 'Ionix SW 108HBL'), 'Banax|Ionix SW 108HBL');
  assert.equal(t('Shimano', 'Shimano Stella'), 'Shimano|Stella'); assert.equal(t('dtd', 'Panic Fish'), 'DTD|Panic Fish');
});
test('T10: ετικέτα με μέγεθος που δεν υπάρχει στη Βιβλιοθήκη δεν δίνει ποτέ άλλο μέγεθος', () => {
  let n = 0; const bad = [];
  for (const k in K) K[k].forEach((r, i) => { if (i % 23) return; const z = /(\d{2,3})(?=\s*(mm|g)?\b)/.exec(r[2]); if (!z) return; const m = r[2].replace(z[1], String(+z[1] + 7)); if (K[k].some(q => q[1] === r[1] && q[2] === m)) return; n++;
    const o = L.parse((r[1] + ' ' + m).toUpperCase(), K[k]); if (!o.row) return;
    const d = s => (String(s).toLowerCase().replace(/,/g, '.').match(/\d+(?:\.\d+)?/g) || []).map(Number), have = d(r[1] + ' ' + m); if (d(o.row[2]).some(x => !have.includes(x))) bad.push(m + ' → ' + o.name); });
  assert.ok(n > 300, String(n)); assert.deepEqual(bad.slice(0, 5), []);
});
test('T10: σωστή ετικέτα → το ίδιο μοντέλο, τουλάχιστον 98% σε δείγμα όλης της Βιβλιοθήκης', () => {
  let n = 0, ok = 0; for (const k in K) K[k].forEach((r, i) => { if (i % 29) return; n++; const f = (r[1] + ' ' + r[2]).trim(), o = L.parse((r[1] + '\n' + r[2]).toUpperCase() + '\nMADE IN JAPAN', K[k]); if (o.name.toLowerCase() === f.toLowerCase()) ok++; });
  assert.ok(ok / n >= 0.98, ok + ' / ' + n);
});
test('T10: τα παραδείγματα του audit', () => {
  let o = L.parse('DTD FLASH GLAVOC TROLLING 80 mm', K.lure); assert.equal(o.row, null); assert.equal(o.part, true); assert.equal(o.name, 'DTD Flash Glavoc Trolling'); assert.equal(o.spec, '80 mm');
  o = L.parse('Made in Croatia DTD 80 mm', K.lure); assert.equal(o.name, ''); assert.equal(o.row, null); assert.equal(o.spec, '80 mm');
  o = L.parse('SHIMANO STRADIC SW 5000 XG', K.reel); assert.equal(o.name, 'Shimano Stradic SW 5000XG', 'το OCR βάζει κενό μέσα στον κωδικό');
});
test('T12: χαρακτηριστικά ετικέτας', () => {
  for (const [a, b] of [['0.40 mm', '0,4 mm'], ['1500 g', '1500 g'], ['10-30 g', '10-30 g'], ['10g-30g', '10-30 g'], ['Max drag 22 lb', 'drag 22 lb'], ['Drag 11kg/24lb line 30lb', '30 lb · drag 11 kg'], ['80 mm 7,5 g', '7.5 g · 80 mm'], ['PE 1.5 30lb 0.205mm 200m', '0,205 mm · PE 1.5 · 30 lb']]) assert.equal(L.specs(a), b, a);
});
test('T11: το κόμμα είναι δεκαδικό όπου πρέπει και διαχωριστικό όπου πρέπει', () => {
  const w = { '7,5': [7.5], '7,5 g': [7.5], '20,30,40': [20, 30, 40], '20, 30, 40, 60': [20, 30, 40, 60], '2, 3, 5': [2, 3, 5], '2,3,5': [2, 3, 5], '20,30': [20, 30], '20,25': [20, 25], '60,75': [60, 75], '1,25': [1.25], '0,75': [0.75], '2,5': [2.5], '7,5g': [7.5], '7,5, 10, 15': [7.5, 10, 15], '12,5': [12.5], '7,5; 10': [7.5, 10], '0,8 1,25': [0.8, 1.25], '7.5, 10': [7.5, 10], '': [], 'χ': [] };
  for (const k in w) assert.deepEqual(J(fx.wList(k)), w[k], k);
  const p = { '1,5-200': [[1.5, 200]], '3-400, 4-300, 5-220': [[3, 400], [4, 300], [5, 220]], '3-400,4-300': [[3, 400], [4, 300]], '1,5-200,2,5-120': [[1.5, 200], [2.5, 120]], '0.8/300; 1/250': [[0.8, 300], [1, 250]], '3–400': [[3, 400]], '': [] };
  for (const k in p) assert.deepEqual(J(fx.pairs(k)), p[k], k);
});
test('T10: αγκίστρι «n/0» δεν γίνεται ποτέ «n», σε όλα τα αγκίστρια της Βιβλιοθήκης', () => {
  const bad = []; let n = 0; for (const r of K.hook) { const m = /(\d+)\/0/.exec(r[2]); if (!m) continue; n++; const o = L.parse(r[1] + '\n' + r[2], K.hook); if (o.row && !new RegExp('(^|\\D)' + m[1] + '/0').test(o.row[2])) bad.push(r[2] + ' → ' + o.row[2]); }
  assert.ok(n > 20, String(n)); assert.deepEqual(bad.slice(0, 5), []);
});
test('T10: το OCR μπερδεύει 0 / O και 1 / l: δεύτερη προσπάθεια, μόνο όταν δεν βρέθηκε ακριβές', () => {
  assert.equal(L.parse('SHIMANO STRADIC SW 5OOOXG'.replace('OOO', '0O0'), K.reel).name, 'Shimano Stradic SW 5000XG');
  const h = K.hook.find(x => / 4\/0$/.test(x[2])), f = (h[1] + ' ' + h[2]).trim(); assert.equal(L.parse(f.replace('4/0', '4/O'), K.hook).name, f);
  const g = K.lure.find(x => /^[A-Za-z ]+ 15 ?g$/.test(x[2]) && K.lure.some(y => y[1] === x[1] && y[2] === x[2].replace('15', '5'))); if (g) assert.equal(L.parse((g[1] + ' ' + g[2]).replace('15', 'l5'), K.lure).name, (g[1] + ' ' + g[2]).trim());
  assert.equal(L.parse('SHIMANO STRADIC SW l4000XG', K.reel).name, 'Shimano Stradic SW 14000XG');
});
test('T12: μετά από αποτυχία εγγραφής τα επιπλέον χρώματα μένουν για την επόμενη προσπάθεια', () => { assert.match(V, /then\(function\(\)\{ busy=false; mcExtra=mcX; mcFor=nm\.value\.trim\(\);/); assert.match(V, /if\(mcFor!=null&&mcFor!==nm\.value\.trim\(\)\) mcX=\[\];/); });
