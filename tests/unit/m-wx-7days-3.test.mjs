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
  vm.runInNewContext(X.slice(a, e) + '\nvar pfc=null;\nfunction dayName(ms){ return hourLab(ms,false); }\nfunction sdMap(s){ return stormDays(s.ms.map(function(m,i){ return [m,s.code[i]]; })); }\nfunction gSt(){ return false; }\n' + ok + lw + '\nB.okUntil=okUntil; B.level=level; B.limWhy=limWhy;', ctx);
  return ctx.B;
}
const L = { wind: 14, wave: 0.9, gust: 24 };
test('Β3: τι λείπει: ριπές παντού, κύμα μόνο σε θάλασσα· χωρίς άνεμο δεν υπάρχει κρίση να διορθωθεί', () => {
  const U = load(false).wxUnc;
  assert.equal(U.miss(5, 8, 0.3, true), ''); assert.equal(U.miss(5, null, 0.3, true), 'g'); assert.equal(U.miss(5, 8, null, true), 'h');
  assert.equal(U.miss(5, undefined, undefined, true), 'gh'); assert.equal(U.miss(5, 8, null, false), '', 'λίμνη / στεριά: το κύμα δεν λείπει');
  assert.equal(U.miss(null, null, 0.3, true), 'wg', 'κύμα χωρίς άνεμο: ο άνεμος ΛΕΙΠΕΙ (agents: έβγαινε ✓)'); assert.equal(U.miss(5, 8, 0.3, true, null), 't'); assert.equal(U.miss(5, 8, 0.3, true, 1), '');
});
test('Β3: λείπει κάτι → ποτέ «✓»· τα «!» και «✕» μένουν· μετά τις 96 ώρες χωρίς ριπές ή χωρίς κωδικό καιρού → κανένα συμπέρασμα', () => {
  const B = load(false), U = B.wxUnc, at = h => U.at(NOW + h * HR);
  assert.equal(U.lvFix(B.level(L, 5, 8, 0.3, 6, null), '', 1, at(10)), 0, 'πλήρη δεδομένα: ✓ όπως πριν');
  assert.equal(U.lvFix(B.level(L, 5, null, 0.3, 6, null), 'g', 1, at(10)), 1);
  assert.equal(U.lvFix(B.level(L, 5, 8, null, null, null), 'h', 1, at(10)), 1);
  assert.equal(U.lvFix(B.level(L, 16, null, 0.3, 6, null), 'g', 1, at(10)), 2, 'ο άνεμος πάνω από το όριο μένει ✕');
  assert.equal(U.lvFix(B.level(L, 12, null, 0.3, 6, null), 'g', 1, at(10)), 1);
  assert.equal(U.lvFix(0, 'g', 1, at(95)), 1); assert.equal(U.lvFix(0, 'g', 1, at(96)), -1, 'μέρες 5–7 χωρίς ριπές: κανένα συμπέρασμα');
  assert.equal(U.lvFix(2, 'g', 1, at(120)), 2, 'ένα ✕ από άνεμο / κύμα δεν κρύβεται ποτέ'); assert.equal(U.lvFix(2, 'gt', null, at(120)), 2); assert.equal(U.lvFix(1, 'g', 1, at(120)), -1); assert.equal(U.lvFix(B.level(L, null, null, 0.3, 6, null), 'wg', 1, at(10)), 1, 'χωρίς άνεμο ποτέ ✓'); assert.equal(U.lvFix(0, '', null, at(120)), -1, 'μέρες 5–7 χωρίς κωδικό καιρού: κανένα συμπέρασμα');
  assert.equal(U.lvFix(0, '', undefined, at(120)), -1); assert.equal(U.lvFix(0, 't', null, at(50)), 1, 'ως τη μέρα 4 χωρίς κωδικό καιρού: «!», όχι ✓');
  assert.equal(U.lvFix(0, 'h', 3, at(120)), 1, 'μέρες 5–7 χωρίς κύμα: «!»'); assert.equal(U.lvFix(0, '', 3, at(120)), 0);
  assert.equal(U.lvFix(-1, 'g', 1, at(10)), -1);
});
test('αιτία σε λόγια: πρώτα οι πραγματικές υπερβάσεις, μετά η πιθανή καταιγίδα της μέρας, μετά ό,τι λείπει, μετά η νύχτα (ΕΛ / EN)', () => {
  const mk = () => ({ ms: [NOW + 20 * HR, NOW + 100 * HR, NOW + 101 * HR, NOW + 102 * HR, NOW + 21 * HR, NOW + 22 * HR],
    w: [5, 5, 12, 16, 5, 5], g: [null, 8, 8, 8, 8, null], h: [0.3, 0.3, 0.3, 0.3, null, null], tp: [6, 6, 6, 6, null, null], code: [1, 1, 95, 1, 1, 1],
    night: [false, false, false, false, false, true], miss: ['g', '', '', '', 'h', 'gh'], cap: [0, 1, 1, 1, 0, 0] });
  const el = load(false), en = load(true), s = mk();
  assert.equal(el.limWhy(s, 0), '! χωρίς δεδομένα ριπών'); assert.equal(en.limWhy(s, 0), '! no gust data');
  assert.equal(el.limWhy(s, 1), '! ⚡ πιθανή καταιγίδα'); assert.equal(en.limWhy(s, 1), '! ⚡ thunderstorm possible');
  const s2 = mk(); s2.miss = ['wgh', 't', '', '', '', '']; s2.cap = [0, 0, 0, 0, 0, 0]; s2.code = [1, 1, 1, 1, 1, 1];
  assert.equal(el.limWhy(s2, 0), '! χωρίς δεδομένα ανέμου, ριπών και κύματος'); assert.equal(en.limWhy(s2, 0), '! no wind, gust or wave data'); assert.equal(el.limWhy(s2, 1), '! χωρίς δεδομένα καταιγίδας'); assert.equal(en.limWhy(s2, 1), '! no thunderstorm data');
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
  const lv4 = {}; for (let h = 0; h < 168; h++) lv4[NOW + h * HR] = h < 96 ? 0 : -1; assert.equal(B.okUntil(lv4, NOW), '✓ Άνεμος, ριπές και κύμα μέσα στα όριά σου ως D96h · ενδεικτικό', 'το ✓ δεν περνά μέσα από ώρες χωρίς συμπέρασμα');
  const lv5 = {}; for (let h = 0; h < 60; h++) if (h < 20 || h > 30) lv5[NOW + h * HR] = 0; assert.equal(B.okUntil(lv5, NOW), '✓ Μέσα στα όριά σου ως D20h', 'ούτε μέσα από ώρες που λείπουν');
});
test('η κάρτα εφαρμόζει τους κανόνες: σειρά ωρών, εφεδρική σειρά, όριο «!» σε μέρα με ⚡, κείμενα χωρίς «⚡?»', () => {
  assert.match(X, /var mi=lvv<0\?'':miss\(o\.w\[j\],o\.g\[j\],o\.h\[j\],sea,o\.code\[j\]\);[^\n]*lvv=lvFix\(lvv,mi,o\.code\[j\],uj\);[^\n]*o\.miss\.push\(lvv<0\?'':mi\); o\.lv\.push\(lvv\);/);
  assert.match(X, /var SDp=stormDays\(o\.ms\.map\(function\(m,i2\)\{ return \[m,o\.code\[i2\]\]; \}\),NW\); for\(j=0;j<hs\.length;j\+\+\)\{ var cp=\(o\.lv\[j\]>=0\|\|o\.od\[j\]\)&&SDp\[dayKey\(o\.ms\[j\]\)\]\?1:0; o\.cap\.push\(cp\); if\(cp&&\(o\.lv\[j\]===0\|\|o\.od\[j\]\)\)\{ o\.lv\[j\]=1; o\.od\[j\]=0; \} \}/);
  assert.match(X, /function lvMap\(s\)\{ var o=lvMap0\(s\), SD=sdMap\(s\); if\(s&&s\.od&&!s\.land\) [^\n]*? Object\.keys\(o\)\.forEach\(function\(m\)\{ if\(o\[m\]===0&&SD\[dayKey\(\+m\)\]\) o\[m\]=1; else if\(o\[m\]===0&&gSt\(s,\+m\)\) o\[m\]=1; else if\(o\[m\]===0&&sdUnk\(s,\+m\)\) o\[m\]=-1; \}\); (?:if\(s&&s\.old\)[^\n]*)?return o; \}/); /* m-map-storm-edge (δηλωμένη αλλαγή): άγνωστη καταιγίδα στο πλέγμα → κανένα «✓» */
  assert.match(X, /l0=lvFix\(level\(Lq,q\.wind,q\.gust,wo,q\.period,codeAt\(q\.code,qm\)\),miss\(q\.wind,q\.gust,wo,sea0,q\.code\),q\.code,uq\); if\(l0===0&&noOk\) l0=-1; if\(l0>=0\) o\[qm\]=l0;/);
  assert.match(X, /function seaPt\(c\)\{ if\(B\.landIs\) return !\(pfc&&pfc\.lake\)&&!B\.landIs\(c\.lat,c\.lng\); var ld=-1; try\{ ld=B\.landAt\?B\.landAt\(c\.lat,c\.lng\):-1; \}catch\(e\)\{\} return !\(pfc&&pfc\.lake\)&&ld!==true&&ld!==1; \}/);
  assert.ok(!/⚡\?['<]/.test(X) && !X.includes("' · ⚡?'") && !X.includes("' ⚡?'"), 'κανένα «⚡?» στην οθόνη της κάρτας');
  assert.ok(!V.includes('⚡?'));
  for (const t of ["⚡ '+T('πιθανή','possible')", "T('λιγότερο βέβαιη','less certain'),X(first-HR/2)", "okUntil(lv,cur.ms,SD,!!(s&&wi>=0&&s.h[wi]==null))", "c.font='700 11px '+F; zlab("]) assert.ok(X.includes(t), t);
  assert.ok(!X.includes('λιγότερο σίγουρη'), 'μία λέξη παντού: «βέβαιη»'); assert.ok(!/'600 9px '/.test(X), 'καμία ετικέτα 9 px στην ταινία');
});
test('Β4: πρόγνωση σημείου μόνο κοντά στο κελί της (~5 km)· μακριά χωρίς νέα δεδομένα σβήνει· ο σταυρός που αλλάζει κελί χωρίς κίνηση χάρτη ζητά το σωστό', () => {
  assert.match(X, /function pfNear\(c\)\{ return !!\(pfLL&&Math\.abs\(c\.lat-pfLL\.lat\)<=0\.05&&Math\.abs\(c\.lng-pfLL\.lng\)<=0\.06\); \}/);
  assert.match(X, /function pfOk\(c\)\{ if\(!pfc\|\|!pfc\.days\|\|pfDead\(\)\) return false; return !\(B\.crossFc&&pfLL\)\|\|pfNear\(c\); \}/);
  assert.match(X, /else if\(!efc&&pfc&&s&&s\.k!==pfKey&&!pfNear\(c\)\)\{ pfc=null; pfKey=''; pfAt=0; pfLL=null; ser=(?:serP=)?null; paint\(\); \}/);
  assert.match(X, /var efc=e&&\(e\.fc\|\|hfc\(e\)\);/, 'κελί της μνήμης χωρίς ολόκληρη πρόγνωση: οι ώρες του δίνουν ριπές / κωδικό');
  assert.match(X, /if\(\(!pfOk\(c\)\|\|pfCellOff\(c\)\)&&!series\.pl\)\{ series\.pl=1; try\{ pfLoad\(\); \}catch\(e\)\{\} series\.pl=0; \}/);
  assert.match(X, /var pm=\{\}; if\(pfOk\(c\)\)\{/);
  assert.match(X, /if\(k!==pfKey&&pfc\)\{ pfc=null; ser=(?:serP=)?null; \} pfBusy=true;/);
});
test('Χάρτης και CSS: ο «πιθανός» κεραυνός μένει στη θέση του (χωρίς position:relative), γραμμή καταιγίδας με δική της όψη', () => {
  assert.ok(!/\.rfcth\.q\{[^}]*position/.test(C), 'ο κανόνας έβγαζε τους δείκτες Leaflet από τη θέση τους'); assert.ok(!C.includes('.rfcth.q b{'));
  assert.ok(!V.includes('<b aria-hidden="true">?</b>'));
  assert.match(C, /\.rfcth\.q svg\{fill:none;stroke:#fff;stroke-width:2\.2;stroke-dasharray:none;/);
  assert.match(C, /\.wxtop \.wtstorm\{[^}]*border:1px solid #8a5a00;border-left-width:5px;[^}]*color:#1b1300;background:#FFD666\}/);
  assert.ok(C.includes('.wxtop .wtbub{max-width:calc(100vw - 16px);overflow:hidden;text-overflow:ellipsis}'));
});
