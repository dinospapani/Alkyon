/* m-wx-7days πακέτα 2–3 (22/12/2026, Dinos 21/12 21:07 «Ό,τι προτείνεις», 22/12 11:07 «Ναι για όλα»):
   βροχή / καταιγίδα «λιγότερο βέβαιο» από τη μέρα 3, ρεύματα από τη μέρα 4, συμπέρασμα «ενδεικτικό» στις μέρες 5–7,
   καταιγίδα μετά τη μέρα 4 μόνο ως «⚡?» στη μέρα (ποτέ «✕» σε ώρα), κανένα συμπέρασμα μετά τη μέρα 7.
   Τρέχει τον ΠΡΑΓΜΑΤΙΚΟ κώδικα του v4/wxtop.js (τα βοηθητικά και την okUntil βγαλμένα από το αρχείο). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const R = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const X = R('v4/wxtop.js'), HR = 3600000, NOW = Date.UTC(2026, 11, 22, 10);
function load(EN) {
  const a = X.indexOf('function level(L,w,g,h,tp,code)'), b = X.indexOf('B.wxUnc={'), e = X.indexOf('\n', b);
  const ok = X.slice(X.indexOf('function okUntil(lv,ms,SD,nw)'), X.indexOf('/* ---------- σύρσιμο'));
  const lw = X.slice(X.indexOf('function limWhy(s,i)'), X.indexOf('function limCap(t)'));
  const ctx = { B: {}, Date: class extends Date { static now() { return NOW + 17 * 60000; } }, Math, Object, Number, String,
    T: (el, en) => EN ? en : el, hourLab: (ms, long) => 'D' + Math.round((ms - NOW) / HR) + (long ? 'h' : ''), lims: () => ({ wind: 14, wave: 0.9, gust: 24 }), windTxt: k => k + ' kn', waveTxt: m => m + ' m' };
  vm.runInNewContext(X.slice(a, e) + '\nfunction dayName(ms){ return hourLab(ms,false); }\nfunction sdMap(s){ return stormDays(s.ms.map(function(m,i){ return [m,s.code[i]]; })); }\nfunction gSt(){ return false; }\n' + ok + lw + '\nB.okUntil=okUntil; B.level=level; B.limWhy=limWhy; B.n0=n0;', ctx);
  return ctx.B;
}
test('όρια ανά στρώμα σε 24ωρα από την τρέχουσα ώρα: βροχή μέρα 3, ρεύματα μέρα 4, ενδεικτικό μέρες 5–7, τίποτα μετά τη μέρα 7', () => {
  const B = load(false), U = B.wxUnc; assert.equal(B.n0(), NOW);
  assert.deepEqual({ ...U.H }, { rain: 48, cur: 72, ind: 96, storm: 96, all: 120, end: 168 });
  const at = h => U.at(NOW + h * HR);
  assert.equal(at(47).rain, false); assert.equal(at(48).rain, true);
  assert.equal(at(71).cur, false); assert.equal(at(72).cur, true);
  assert.equal(at(95).ind, false); assert.equal(at(96).ind, true); assert.equal(at(167).ind, true); assert.equal(at(168).ind, false);
  assert.equal(at(167).past, false); assert.equal(at(168).past, true);
  assert.equal(at(-5).rain || at(-5).cur || at(-5).ind || at(-5).stormDay || at(-5).past, false);
});
test('καταιγίδα: ως τη μέρα 4 «✕» στην ώρα· μετά τη μέρα 4 η ώρα κρίνεται μόνο από άνεμο / ριπή / κύμα', () => {
  const B = load(false), U = B.wxUnc, L = { wind: 14, wave: 0.9, gust: 24 };
  assert.equal(B.level(L, 5, 8, 0.3, 6, U.codeAt(95, NOW + 95 * HR)), 2);
  assert.equal(B.level(L, 5, 8, 0.3, 6, U.codeAt(95, NOW + 96 * HR)), 0);
  assert.equal(B.level(L, 16, 8, 0.3, 6, U.codeAt(95, NOW + 120 * HR)), 2, 'ο άνεμος πάνω από το όριο μένει ✕');
  assert.equal(U.codeAt(96, NOW + 10 * HR), 96); assert.equal(U.codeAt(99, NOW + 150 * HR), null);
  const s = { ms: [NOW + 20 * HR, NOW + 100 * HR], w: [5, 5], g: [8, 8], h: [0.3, 0.3], tp: [6, 6], code: [95, 95], night: [false, false] };
  assert.equal(B.limWhy(s, 0), '✕ καταιγίδα'); assert.equal(B.limWhy(s, 1), '! ⚡ πιθανή καταιγίδα'); /* m-wx-7days-3: δηλωμένη αλλαγή (πριν: κενό) */
});
test('«⚡?» στη μέρα: μόνο μέρες μετά τη μέρα 4 και ως τη μέρα 7, από οποιαδήποτε ώρα της μέρας', () => {
  const B = load(false), U = B.wxUnc, k = h => U.dayKey(NOW + h * HR);
  const sd = U.stormDays([[NOW + 30 * HR, 95], [NOW + 100 * HR, 96], [NOW + 101 * HR, 3], [NOW + 130 * HR, 61], [NOW + 170 * HR, 99]]);
  assert.deepEqual(Object.keys(sd), [k(100)]);
  assert.equal(Object.keys(U.stormDays([[NOW + 95 * HR, 99]])).length, 0, 'η ώρα 95 είναι ακόμη μέρα 4: «✕» στην ώρα, όχι «⚡?»');
});
test('σύνορο +95 / +96 h, δύο μέρες στη σειρά, μέρα που περνά το +168 h', () => {
  const B = load(false), U = B.wxUnc, k = h => U.dayKey(NOW + h * HR), keys = p => Object.keys(U.stormDays(p));
  assert.deepEqual(keys([[NOW + 95 * HR, 95], [NOW + 96 * HR, 1]]), []);
  assert.deepEqual(keys([[NOW + 95 * HR, 1], [NOW + 96 * HR, 95]]), [k(96)]);
  assert.deepEqual(keys([[NOW + 95 * HR, 95], [NOW + 96 * HR, 95]]), [k(96)]);
  assert.deepEqual(keys([[NOW + 100 * HR, 95], [NOW + 124 * HR, 96]]).sort(), [k(100), k(124)].sort());
  assert.deepEqual(keys([[NOW + 167 * HR, 95], [NOW + 168 * HR, 95], [NOW + 175 * HR, 99]]), [k(167)]);
  assert.deepEqual(keys([[NOW + 120 * HR, null], [NOW + 121 * HR, undefined]]), [], 'χωρίς κωδικό δεν βγαίνει προειδοποίηση (ούτε διαβεβαίωση)');
});
test('«✓ … ως …»: στις μέρες 5–7 λέει ΤΙ κρίθηκε (άνεμος, ριπές, κύμα) και «ενδεικτικό»· η μέρα με πιθανή καταιγίδα γράφεται', () => {
  const B = load(false), lv = {}; for (let h = 0; h < 168; h++) lv[NOW + h * HR] = 0;
  assert.equal(B.okUntil(lv, NOW), '✓ Άνεμος, ριπές και κύμα μέσα στα όριά σου ως το τέλος · ενδεικτικό');
  lv[NOW + 30 * HR] = 2; assert.equal(B.okUntil(lv, NOW), '✓ Μέσα στα όριά σου ως D30h');
  assert.equal(B.okUntil(lv, NOW + 30 * HR), '');
  lv[NOW + 110 * HR] = 1; assert.equal(B.okUntil(lv, NOW + 40 * HR), '✓ Άνεμος, ριπές και κύμα μέσα στα όριά σου ως D110h · ενδεικτικό');
  const SD = {}; SD[B.wxUnc.dayKey(NOW + 100 * HR)] = 1;
  assert.match(B.okUntil(lv, NOW + 40 * HR, SD), /^✓ Άνεμος, ριπές και κύμα μέσα στα όριά σου ως D110h · ενδεικτικό · ⚡ πιθανές καταιγίδες D\d+$/);
  assert.equal(load(true).okUntil(lv, NOW + 40 * HR), '✓ Wind, gusts and waves within your limits until D110h · indicative');
  /* ChatGPT γύρος 2, P2.3: επιλεγμένη ώρα στη μέρα 4, το πράσινο διάστημα τελειώνει στη μέρα 5, πιθανή καταιγίδα ανάμεσα */
  const lv3 = {}; for (let h = 80; h < 130; h++) lv3[NOW + h * HR] = h < 108 ? 0 : 2; const SD3 = {}; SD3[B.wxUnc.dayKey(NOW + 103 * HR)] = 1;
  assert.match(B.okUntil(lv3, NOW + 90 * HR, SD3), /^✓ Άνεμος, ριπές και κύμα μέσα στα όριά σου ως D108h · ενδεικτικό · ⚡ πιθανές καταιγίδες D\d+$/);
  const lv2 = {}; for (let h = 0; h < 200; h++) lv2[NOW + h * HR] = h < 168 ? 0 : undefined; delete lv2[NOW + 170 * HR];
  assert.ok(!/D1[7-9]\dh/.test(B.okUntil(lv2, NOW)), 'ποτέ ώρα μετά το +168 h');
});
test('η κάρτα χρησιμοποιεί τους κανόνες: σειρά ορίων, εφεδρική σειρά, κεραυνός ώρας, λωρίδα, ονόματα ημερών, βοήθεια ΕΛ/EN', () => {
  assert.match(X, /uj=unc\(o\.ms\[j\],NW\), lvv=uj\.past\?-1:level\(Lh,o\.w\[j\],o\.g\[j\],o\.h\[j\],o\.tp\[j\],codeAt\(o\.code\[j\],o\.ms\[j\],NW\)\)/);
  assert.match(X, /var uq=unc\(qm\); if\(uq\.past\) return; var wo=q\.waveOff!=null\?q\.waveOff:q\.wave;[\s\S]{0,400}l0=lvFix\(level\(Lq,q\.wind,q\.gust,wo,q\.period,codeAt\(q\.code,qm\)\)/);
  assert.match(X, /if\(f\.c\[i\]>=95&&pxh>=5&&!unc\(m\)\.stormDay\) bolt\(/);
  assert.match(X, /hatch\(NW\+UNC\.ind\*HR,NW\+UNC\.end\*HR,\.38,BAND,12\)/);
  assert.match(X, /\(SD\[dayKey\(m\)\]\?' ⚡':''\)/);
  assert.match(X, /function indSfx\(\)\{ return cur&&!cur\.obs&&unc\(cur\.ms\)\.ind\?/);
  for (const t of ['βροχή · λιγότερο βέβαιη', 'rain · less certain', 'ρεύματα · λιγότερο βέβαια', 'currents · less certain', "T('ΕΝΔΕΙΚΤΙΚΟ','INDICATIVE')", 'Πιθανές καταιγίδες ', 'Possible thunderstorms ', ' · ώρα αβέβαιη', ' · timing uncertain', "stormEl=mk('div','wtstorm')", 'sdc=!cur.obs&&!uc.past&&SD[dayKey(cur.ms)]', 'Μετά τις 7 μέρες δεν βγαίνει συμπέρασμα', 'No verdict after 7 days']) assert.ok(X.includes(t), t);
  assert.ok(!X.includes("T('Μέρες 6–7','Days 6–7')"));
});
test('Χάρτης: κεραυνοί μετά τη μέρα 4 με «?», ρεύματα από τη μέρα 4 διακεκομμένα με «?», B.curOn για την ταινία', () => {
  const V = R('v4/map-view.js'), C = R('v4/map.css');
  assert.match(V, /className:'rfcth'\+\(UQ\.stormDay\?' q':''\)/); assert.match(V, /B\.curOn=function\(\)\{ return !!cfg\.cur; \}/);
  assert.match(V, /function curUnc\(\)\{ var sel=curHourSel\(\); return !!\(sel!=null&&B\.wxUnc&&B\.wxUnc\.at\(sel\)\.cur\); \}/);
  assert.match(V, /className:'mk cur '\+cls\+\(cu4\?' unc':''\)/);
  assert.ok(V.includes('⚡ πιθανή καταιγίδα') && V.includes('⚡ possible thunderstorm'));
  for (const r of ['.wxtop .wtunc{', '.wxtop .wtth.q{', '.wxtop .wtstorm{', '.rfcth.q svg{', '.mk.cur.unc i svg{']) assert.ok(C.includes(r), r);
});
