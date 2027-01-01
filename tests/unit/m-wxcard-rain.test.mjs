/* m-wxcard-rain (Μ5.39): κάτω κάρτα καιρού με μόνο Βροχή / Σύννεφα */
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const R = p => fs.readFileSync(new URL('../../' + p, import.meta.url), 'utf8'), C = R('v4/wxcard.js'), X = R('v4/wxtop.js'), S = R('seastate.js');
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return s.slice(i, j); };
const mk = EN => new Function('EN', `var T=(a,b)=>EN?b:a,HR=3600000,BOLT='⚡',esc=String,num=(x,d)=>EN?x.toFixed(d):x.toFixed(d).replace('.',',');` + cut(C, 'function wxLine(', '/* δεν χωρά: φεύγει') + cut(C, 'function stepTo(', 'var noRadT') + cut(C, 'function dayStart(', 'function n0(') + cut(C, 'function blank(', '/* μαζεμένη κάρτα') + 'return {wxLine,stepTo,blank};')(EN);
const el = mk(false), en = mk(true), tx = h => h.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const rain = (p, o) => Object.assign({ kind: 'rain', obs: false, v: p === null ? null : { p }, th: '', unc: false }, o);
test('βροχή, καταιγίδα πρώτη, μηδέν με δεδομένα', () => {
  assert.equal(tx(el.wxLine(rain(3), false, null)), 'Βροχή εδώ (πρόγνωση) 3,0 mm/3ώρο');
  assert.match(tx(el.wxLine(rain(3, { th: 's' }), false, null)), /^⚡ Καταιγίδα · βροχή εδώ/);
  assert.match(tx(en.wxLine(rain(3, { th: 'q', unc: true }), false, null)), /^⚡ Possible thunderstorm · rain here \(less certain\) 3\.0 mm\/3 h$/);
  assert.match(tx(el.wxLine(rain(0), false, null)), /^Χωρίς βροχή εδώ/);
});
test('άγνωστη τιμή → ποτέ 0 ούτε «Χωρίς βροχή»· η καταιγίδα μένει', () => {
  assert.equal(el.wxLine(rain(null), false, null), ''); assert.equal(el.wxLine({ kind: 'rain', v: { p: null }, th: '' }, false, null), '');
  assert.equal(tx(el.wxLine(rain(null, { th: 's' }), false, null)), '⚡ Καταιγίδα');
  assert.match(tx(el.wxLine(rain(0, { th: 'nq', unc: true }), false, null)), /^⚡ Πιθανή καταιγίδα κοντά · χωρίς βροχή εδώ/);
});
test('εικόνα → ώρα και ηλικία, όχι τιμή· παλιά = καθυστέρηση', () => {
  const o = { kind: 'rain', obs: true, at: '13:50', min: 10, old: false, v: null, th: '' };
  assert.equal(tx(el.wxLine(o, false, null)), 'Ραντάρ 13:50 · πριν 10′'); assert.match(tx(en.wxLine({ ...o, old: true, min: 130 }, false, null)), /^Radar 13:50 · 2 h ago · delayed$/);
});
test('ανοιχτή κάρτα πατήματος → «Κέντρο χάρτη», όχι «εδώ»', () => { const t = tx(el.wxLine(rain(3), true, null)); assert.match(t, /^Κέντρο χάρτη · Βροχή/); assert.ok(!/εδώ/.test(t)); });
test('σύρσιμο: 8 px ανά εικόνα των 10′, μετά ανά ώρα, σταματά στις άκρες', () => {
  const H = 3600000, st = [0, 1, 2, 3].map(i => ({ ms: i * 600000 })).concat([1, 2, 3].map(i => ({ ms: 1800000 + i * H })));
  assert.equal(el.stepTo(st, 3, -8, 14), 2); assert.equal(el.stepTo(st, 3, -24, 14), 0); assert.equal(el.stepTo(st, 3, -999, 14), 0); assert.equal(el.stepTo(st, 3, 14, 14), 4); assert.equal(el.stepTo(st, 3, 28, 14), 5); assert.equal(el.stepTo(st, 3, 999, 14), 6); assert.equal(el.stepTo(st, 3, 2, 14), 3);
});
test('θέσεις «…»: 7 συνεχόμενες μέρες (και στην αλλαγή ώρας), καμία κρίση', () => {
  for (const t of [new Date(2026, 11, 27, 6), new Date(2027, 2, 26, 12), new Date(2026, 9, 23, 20)]) { const b = el.blank(+t); assert.equal(b.length, 7); b.forEach((d, i) => { assert.equal(d.lv, -1); const w = new Date(t.getFullYear(), t.getMonth(), t.getDate() + i); assert.equal(d.ms, +w); }); }
});
test('ο κρυφός άνεμος: όχι με εξοικονόμηση δεδομένων, όχι σε έξοδο ή nocross· κύμα σε νέα περιοχή μία φορά', () => {
  const Q = cut(X, 'function quiet(){', 'function quietSt('); assert.match(Q, /\(!trip\(\)\|\|tcW\(\)\)&&!bc\('nocross'\)&&pillOn\(\)&&!saveD\(\)/); assert.match(Q, /start\(\{hidden:true\}\)/);
  const O = cut(S, "window.addEventListener('online',function(){ if(REG", '});'); assert.match(O, /REG\.at=0/); assert.ok(!/REG=null/.test(O)); assert.match(O, /if\(on\) later\(\); else seaMoved\(\)/);
  const M = cut(S, 'function seaMoved(', '/* 1.14.62: προφόρτωση'); assert.match(M, /saveData/); assert.match(M, /<=24/); assert.match(M, /<=32/); assert.match(M, /covers\(REG,b\)&&REG\.at>0\)\) return/);
});
