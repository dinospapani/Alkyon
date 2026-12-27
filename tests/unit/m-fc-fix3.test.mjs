// m-fc-fix3 (1.14.305, Dinos 17/12 05:34 «Οκ»): 25 λάθη της Πρόγνωσης (claude/alkyon-m-fc-fix3-brief-2026-12-17.md)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const R = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const fn = (src, name) => { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name); let d = 0, j = src.indexOf('{', i); for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}') { d--; if (!d) break; } } return src.slice(i, j + 1); };
const F = R('v4/forecast-view.js'), M = R('v4/forecast-more.js'), A = R('v4/advise.js');

test('A1: το «Πότε και πού» έχει δικό του κλειδί (δεν γράφει στο alkyon-advsp)· όχι αποθηκευμένη πρόγνωση άλλου είδους', () => {
  assert.match(M, /B\.ls\.set\('alkyon-ww-sp',ss\.value\); rerender\(\);/);
  /* ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ m-fc-spchip (22/12, ChatGPT P1): η ΕΠΙΛΟΓΗ είδους εξακολουθεί να μη γράφει στο alkyon-advsp· το γράφει μόνο το πάτημα σε μέρα (η μέρα ανοίγει με το ίδιο είδος) */
  assert.equal(M.split("B.ls.set('alkyon-advsp'").length, 2); assert.match(M, /var go=function\(r\)\{ return function\(\)\{ var ch=want!==curSp; if\(ch\) B\.ls\.set\('alkyon-advsp',want\);/);
  assert.match(fn(F, 'load'), /if\(cache&&cache\.id===p\.id&&cache\.fc&&\(cache\.sp\|\|''\)===spk&&damOk\(cache,p\)\)\{ st\.fc=cache\.fc;/);
});
test('A2: στη Σύνοψη δεν μπαίνει η εξήγηση του παλιού μοντέλου όταν υπάρχει το νέο (κλειδί καρτέλας sum)', () => {
  assert.match(F, /if\(new2&&k==='sum'&&\/hwhy2\/\.test\(s\)\) return;/);
});
test('A3: οι καλύτερες ώρες του «Πότε και πού» = Δείκτης (q.score)', () => {
  assert.match(A, /return \{hr:q\.hr,idx:q\.score!=null\?Math\.round\(q\.score\):/);
});

const ST = R('v4/sea-tools.js'), SN = R('v4/sounder.js'), BF = R('v4/bite-form.js'), PW = R('v4/pwchart.js'), CL = R('v4/clarity.js'), CSS = R('v4/refine.css');
test('E2: κανόνας διόρθωσης παλιών ψαριών (σκάφος· χέρι/βυθόμετρο/ακτή δεν αγγίζονται· >2 m και >15%)', () => {
  const ctx = { B: { prof: () => 'boat' } };
  vm.runInNewContext(fn(ST, 'depCand') + ';' + fn(ST, 'depNeed') + ';this.c=depCand;this.n=depNeed;', ctx);
  const b = { lat: 34.9, lon: 32.4, depth: 13 };
  assert.equal(ctx.c(b), true, 'αυτόματο/χωρίς πηγή → υποψήφιο (μετά ο έλεγχος EMODnet ±1 m)');
  assert.equal(ctx.c({ ...b, depthSrc: 'sounder' }), false); assert.equal(ctx.c({ ...b, depthSrc: 'mine' }), false); assert.equal(ctx.c({ ...b, depthSrc: 'leads' }), false);
  assert.equal(ctx.c({ ...b, prof: 'shore' }), false, 'ακτή'); assert.equal(ctx.c({ ...b, depthFix: '1217' }), false, 'μία φορά');
  assert.equal(ctx.n(13, 6), true); assert.equal(ctx.n(13, 11.5), false, '≤2 m'); assert.equal(ctx.n(100, 97), false); assert.equal(ctx.n(30, 33.5), false, '<15%'); assert.equal(ctx.n(30, 36), true); assert.equal(ctx.n(13, null), false);
  assert.match(ST, /Math\.abs\(old-Math\.round\(e\)\)<=1/, 'χωρίς depthSrc: μόνο όταν = round(EMODnet) ±1 m (αλλιώς το έγραψε ο χρήστης)');
  assert.match(ST, /depthSrc:'chart',depthBy:bx\.src,depthFix:'1217',depthOld:old/); assert.match(ST, /var FIXK='alkyon-depfix-1217'/); assert.match(ST, /navigator\.onLine===false/);
});
test('E2: B.depthAt — στο βήμα «χάρτης» πρώτα η καλύτερη πηγή, μετά EMODnet· η φόρμα αποθηκεύει depthSrc', () => {
  assert.match(SN, /return chartBest\(lat,lon,base\);/); assert.match(SN, /B\.lastDepthSrc=bx\.src; return bx\.v;/); assert.match(SN, /B\.lastDepthSrc='chart'; return x;/);
  assert.match(SN, /setTimeout\(function\(\)\{ r\(null\); \},4000\)/, 'χωρίς σύνδεση: πίσω στο EMODnet');
  assert.match(BF, /rec\.depthSrc=depSrc==='sounder'\|\|depSrc==='mine'\?depSrc:'chart'/); assert.match(BF, /B\.depthSrcTxt\?B\.depthSrcTxt\(src\)/);
});
test('E1: «Βάθος στο σημείο της πρόγνωσης» με τη σωστή πηγή (όχι πάντα EMODnet)', () => {
  const b = fn(F, 'bedLine'); assert.match(b, /Βάθος στο σημείο της πρόγνωσης/); assert.match(b, /B\.depthSrcTxt\(src\)/); assert.doesNotMatch(b, /' \(EMODnet\)'/);
});
test('C4/C5/D1–D6: προφίλ ως τον βυθό, ρεύμα με ώρα και εύρος, ετικέτες, λωρίδες, πλέγμα', () => {
  assert.match(CL, /lim=bd!=null&&bd>0\?Math\.min\(110,bd\+2\):110/);
  assert.match(F, /T\('στις ','at '\)\+B\.pad\(pk\.hr\)\+':00: '/); assert.match(F, /class:'fcancr',text:T\('μέρα ','day '\)/);
  assert.match(PW, /if\(e\.hi&&e\.x<Lm\+90\) return;/); assert.match(PW, /if\(limTop&&X\(i\)>W-R-78\) return;/);
  assert.match(CSS, /\.fca \.fcastrip\{padding-bottom:28px\} \.fca \.fcaax\{height:15px\}/);
  assert.match(CL, /some\(function\(x\)\{ return x\.kn>=CALM; \}\)/);
  assert.match(F, /'Κύμα \(στο σημείο\)':'wave'/); assert.match(F, /'Πίεση \(ωμή\)':'pres'/); assert.match(F, /sort\(function\(a,b\)\{ return \(a\[2\]==='wide'\?1:0\)-\(b\[2\]==='wide'\?1:0\); \}\)/);
  assert.match(CSS, /\.bar\.tq\{grid-template-columns:9\.5em minmax\(0,1fr\) 4\.6em\}/); assert.match(M, /'tq lv'\+lvlK/);
  assert.match(F, /var seaWarn=!!wzE\|\|!!warn1\|\|stRed;/); /* ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ m-fc-wx1: και η κόκκινη καταιγίδα */
});
