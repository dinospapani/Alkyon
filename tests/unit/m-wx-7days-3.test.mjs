/* m-wx-7days-3 (22/12/2026, Dinos 18:20 «Ναι» στα Β1–Β4· ευρήματα 4 agents στο 1.14.361):
   Β1 μέρα με πιθανή καταιγίδα (μέρες 5–7) → καμία ώρα «✓»· Β2 «⚡ πιθανή» αντί «⚡?»· Β3 λείπουν ριπές / κύμα → το πολύ «!»,
   μετά τις 96 ώρες χωρίς ριπές ή κωδικό καιρού → κανένα συμπέρασμα· Β4 αλλαγή κελιού → τα δεδομένα του προηγούμενου σημείου σβήνουν.
   Τρέχει τον ΠΡΑΓΜΑΤΙΚΟ κώδικα των βοηθητικών, της limWhy και της okUntil του v4/wxtop.js. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const R = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const X = R('v4/wxtop.js'), V = R('v4/map-view.js'), C = R('v4/map.css'), HR = 3600000, NOW = Date.UTC(2026, 11, 22, 10);
function load(EN) {
  const a = X.indexOf('function level(L,w,g,h,tp,code)'), b = X.indexOf('B.wxUnc={'), e = X.indexOf('\n', b);
  const ok = X.slice(X.indexOf('function okUntil(lv,ms,SD,nw)'), X.indexOf('/* ---------- σύρσιμο'));
  const lw = X.slice(X.indexOf('function limWhy(s,i)'), X.indexOf('function limCap(t)'));
  const ctx = { B: {}, Date: class extends Date { static now() { return NOW + 17 * 60000; } }, Math, Object, Number, String,
    T: (el, en) => EN ? en : el, hourLab: (ms, long) => 'D' + Math.round((ms - NOW) / HR) + (long ? 'h' : ''), lims: () => ({ wind: 14, wave: 0.9, gust: 24 }), windTxt: k => k + ' kn', waveTxt: m => m + ' m' };
  vm.runInNewContext(X.slice(a, e) + '\nvar pfc=null;\nfunction dayName(ms){ return hourLab(ms,false); }\nfunction sdMap(s){ return stormDays(s.ms.map(function(m,i){ return [m,s.code[i]]; })); }\n' + ok + lw + '\nB.okUntil=okUntil; B.level=level; B.limWhy=limWhy;', ctx);
  return ctx.B;
}
const L = { wind: 14, wave: 0.9, gust: 24 };
test('Β3: τι λείπει: ριπές παντού, κύμα μόνο σε θάλασσα· χωρίς άνεμο δεν υπάρχει κρίση να διορθωθεί', () => {
  const U = load(false).wxUnc;
  assert.equal(U.miss(5, 8, 0.3, true), ''); assert.equal(U.miss(5, null, 0.3, true), 'g'); assert.equal(U.miss(5, 8, null, true), 'h');
  assert.equal(U.miss(5, undefined, undefined, true), 'gh'); assert.equal(U.miss(5, 8, null, false), '', 'λίμνη / στεριά: το κύμα δεν λείπει');
  assert.equal(U.miss(null, null, 0.3, true), '');
});
test('Β3: λείπει κάτι → ποτέ «✓»· τα «!» και «✕» μένουν· μετά τις 96 ώρες χωρίς ριπές ή χωρίς κωδικό καιρού → κανένα συμπέρασμα', () => {
  const B = load(false), U = B.wxUnc, at = h => U.at(NOW + h * HR);
  assert.equal(U.lvFix(B.level(L, 5, 8, 0.3, 6, null), '', 1, at(10)), 0, 'πλήρη δεδομένα: ✓ όπως πριν');
  assert.equal(U.lvFix(B.level(L, 5, null, 0.3, 6, null), 'g', 1, at(10)), 1);
  assert.equal(U.lvFix(B.level(L, 5, 8, null, null, null), 'h', 1, at(10)), 1);
  assert.equal(U.lvFix(B.level(L, 16, null, 0.3, 6, null), 'g', 1, at(10)), 2, 'ο άνεμος πάνω από το όριο μένει ✕');
  assert.equal(U.lvFix(B.level(L, 12, null, 0.3, 6, null), 'g', 1, at(10)), 1);
  assert.equal(U.lvFix(0, 'g', 1, at(95)), 1); assert.equal(U.lvFix(0, 'g', 1, at(96)), -1, 'μέρες 5–7 χωρίς ριπές: κανένα συμπέρασμα');
  assert.equal(U.lvFix(2, 'g', 1, at(120)), -1); assert.equal(U.lvFix(0, '', null, at(120)), -1, 'μέρες 5–7 χωρίς κωδικό καιρού: κανένα συμπέρασμα');
  assert.equal(U.lvFix(0, '', undefined, at(120)), -1); assert.equal(U.lvFix(0, '', null, at(50)), 0, 'ως τη μέρα 4 ο κωδικός που λείπει δεν αλλάζει την κρίση (όπως πριν)');
  assert.equal(U.lvFix(0, 'h', 3, at(120)), 1, 'μέρες 5–7 χωρίς κύμα: «!»'); assert.equal(U.lvFix(0, '', 3, at(120)), 0);
  assert.equal(U.lvFix(-1, 'g', 1, at(10)), -1);
});
test('αιτία σε λόγια: πρώτα οι πραγματικές υπερβάσεις, μετά η πιθανή καταιγίδα της μέρας, μετά ό,τι λείπει, μετά η νύχτα (ΕΛ / EN)', () => {
  const mk = () => ({ ms: [NOW + 20 * HR, NOW + 100 * HR, NOW + 101 * HR, NOW + 102 * HR, NOW + 21 * HR, NOW + 22 * HR],
    w: [5, 5, 12, 16, 5, 5], g: [null, 8, 8, 8, 8, null], h: [0.3, 0.3, 0.3, 0.3, null, null], tp: [6, 6, 6, 6, null, null], code: [1, 1, 95, 1, 1, 1],
    night: [false, false, false, false, false, true], miss: ['g', '', '', '', 'h', 'gh'], cap: [0, 1, 1, 1, 0, 0] });
  const el = load(false), en = load(true), s = mk();
  assert.equal(el.limWhy(s, 0), '! χωρίς δεδομένα ριπών'); assert.equal(en.limWhy(s, 0), '! no gust data');
  assert.equal(el.limWhy(s, 1), '! ⚡ πιθανές καταιγίδες μέσα στη μέρα'); assert.equal(en.limWhy(s, 1), '! ⚡ possible thunderstorms during the day');
  assert.match(el.limWhy(s, 2), /^! άνεμος /, 'η πραγματική αιτία προηγείται'); assert.match(el.limWhy(s, 3), /^✕ άνεμος /);
  assert.equal(el.limWhy(s, 4), '! χωρίς δεδομένα κύματος'); assert.equal(en.limWhy(s, 4), '! no wave data');
  assert.equal(el.limWhy(s, 5), '! χωρίς δεδομένα ριπών και κύματος', 'ό,τι λείπει προηγείται της νύχτας'); assert.equal(en.limWhy(s, 5), '! no gust or wave data');
  assert.ok(!/✓/.test([0, 1, 2, 3, 4, 5].map(i => el.limWhy(s, i)).join('')));
});
test('σύνοψη «✓ … ως …»: λέει μόνο ό,τι κρίθηκε (χωρίς κύμα σε λίμνη / στεριά)· όλες οι μέρες με πιθανή καταιγίδα, όχι μόνο η πρώτη', () => {
  const B = load(false), E = load(true), lv = {}; for (let h = 0; h < 168; h++) lv[NOW + h * HR] = 0;
  assert.equal(B.okUntil(lv, NOW, null, true), '✓ Άνεμος και ριπές μέσα στα όριά σου ως το τέλος · ενδεικτικό');
  assert.equal(E.okUntil(lv, NOW, null, true), '✓ Wind and gusts within your limits until the end · indicative');
  assert.equal(B.okUntil(lv, NOW, null, false), '✓ Άνεμος, ριπές και κύμα μέσα στα όριά σου ως το τέλος · ενδεικτικό');
  const SD = {}; SD[B.wxUnc.dayKey(NOW + 100 * HR)] = 1; SD[B.wxUnc.dayKey(NOW + 130 * HR)] = 1;
  assert.match(B.okUntil(lv, NOW, SD), / · ⚡ πιθανές καταιγίδες D\d+, D\d+$/);
});
test('η κάρτα εφαρμόζει τους κανόνες: σειρά ωρών, εφεδρική σειρά, όριο «!» σε μέρα με ⚡, κείμενα χωρίς «⚡?»', () => {
  assert.match(X, /var mi=lvv<0\?'':miss\(o\.w\[j\],o\.g\[j\],o\.h\[j\],sea\); lvv=lvFix\(lvv,mi,o\.code\[j\],uj\); o\.miss\.push\(lvv<0\?'':mi\); o\.lv\.push\(lvv\);/);
  assert.match(X, /var SDp=stormDays\(o\.ms\.map\(function\(m,i2\)\{ return \[m,o\.code\[i2\]\]; \}\),NW\); for\(j=0;j<hs\.length;j\+\+\)\{ var cp=o\.lv\[j\]>=0&&SDp\[dayKey\(o\.ms\[j\]\)\]\?1:0; o\.cap\.push\(cp\); if\(cp&&o\.lv\[j\]===0\) o\.lv\[j\]=1; \}/);
  assert.match(X, /function lvMap\(s\)\{ var o=lvMap0\(s\), SD=sdMap\(s\); Object\.keys\(o\)\.forEach\(function\(m\)\{ if\(o\[m\]===0&&SD\[dayKey\(\+m\)\]\) o\[m\]=1; \}\); return o; \}/);
  assert.match(X, /var l0=lvFix\(level\(L,q\.wind,q\.gust,q\.wave,q\.period,codeAt\(q\.code,qm\)\),miss\(q\.wind,q\.gust,q\.wave,!pfc\.lake\),q\.code,uq\); if\(l0>=0\) o\[qm\]=l0;/);
  assert.match(X, /function seaPt\(c\)\{ var ld=-1; try\{ ld=B\.landAt\?B\.landAt\(c\.lat,c\.lng\):-1; \}catch\(e\)\{\} return !\(pfc&&pfc\.lake\)&&ld!==true&&ld!==1; \}/);
  assert.ok(!/⚡\?['<]/.test(X) && !X.includes("' · ⚡?'") && !X.includes("' ⚡?'"), 'κανένα «⚡?» στην οθόνη της κάρτας');
  assert.ok(!V.includes('⚡?'));
  for (const t of ["⚡ '+T('πιθανή','possible')", "T('λιγότερο βέβαιη','less certain'),X(first-HR/2)", "okUntil(lv,cur.ms,SD,!!(s&&wi>=0&&s.h[wi]==null))", "c.font='700 11px '+F; zlab("]) assert.ok(X.includes(t), t);
  assert.ok(!X.includes('λιγότερο σίγουρη'), 'μία λέξη παντού: «βέβαιη»'); assert.ok(!/'600 9px '/.test(X), 'καμία ετικέτα 9 px στην ταινία');
});
test('Β4: άλλο κελί χωρίς δεδομένα ακόμη → η πρόγνωση σημείου του προηγούμενου κελιού σβήνει (και στις δύο διαδρομές)', () => {
  assert.match(X, /else if\(\(!e\|\|!e\.fc\)&&pfc&&s&&s\.k!==pfKey\)\{ pfc=null; pfKey=''; pfAt=0; ser=null; paint\(\); \}/);
  assert.match(X, /if\(k!==pfKey&&pfc\)\{ pfc=null; ser=null; \} pfBusy=true;/);
});
test('Χάρτης και CSS: ο «πιθανός» κεραυνός μένει στη θέση του (χωρίς position:relative), γραμμή καταιγίδας με δική της όψη', () => {
  assert.ok(!/\.rfcth\.q\{[^}]*position/.test(C), 'ο κανόνας έβγαζε τους δείκτες Leaflet από τη θέση τους'); assert.ok(!C.includes('.rfcth.q b{'));
  assert.ok(!V.includes('<b aria-hidden="true">?</b>'));
  assert.match(C, /\.rfcth\.q svg\{fill:none;stroke:#fff;stroke-width:2\.2;stroke-dasharray:none\}/);
  assert.match(C, /\.wxtop \.wtstorm\{[^}]*border-left:5px solid var\(--wt-warn,#F5C542\)[^}]*color:var\(--wt-bgs,#fff\);background:var\(--wt-ink,#0B1B24\)\}/);
  assert.ok(C.includes('.wxtop .wtbub{max-width:calc(100vw - 16px);overflow:hidden;text-overflow:ellipsis}'));
});
