// m-fc-fix2 (Dinos 16/12 15:11 «Ναι»): πίεση μία τάση · κύμα/όρια ίδια τιμή · «Γιατί» περίοδος · πυξίδα · πάνω κάρτα Χάρτη
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import vm from 'node:vm';
const R = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const fn = (src, name) => { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name); let d = 0, j = src.indexOf('{', i); for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && --d === 0) break; } return src.slice(i, j + 1); };

test('#0 το tests/_sel_run.py δεν είναι στο repo και είναι στο .gitignore', () => {
  let tracked = ''; try { tracked = execSync('git ls-files tests/_sel_run.py', { cwd: new URL('../../', import.meta.url) }).toString().trim(); } catch (e) { tracked = ''; }
  assert.equal(tracked, '');
  assert.match(R('.gitignore'), /^tests\/_sel_run\.py$/m);
});

test('#1 μία συνάρτηση τάσης πίεσης (pKey) για γραμμές, κεφαλίδα γραφήματος και κάρτα', () => {
  const F = R('v4/forecast-view.js');
  const pKey = vm.runInNewContext('(' + fn(F, 'pKey') + ')');
  assert.equal(pKey(-3.6, 24), 'fall');   // 1008,8 → 1005,2: πριν «σταθερή» στη γραμμή, «πέφτει» στην κεφαλίδα
  assert.equal(pKey(-1.5, 24), 'steady'); assert.equal(pKey(3, 24), 'rise'); assert.equal(pKey(-7, 24), 'fast');
  assert.equal(pKey(-1.2, 3), 'fall'); assert.equal(pKey(-3.1, 3), 'fast'); assert.equal(pKey(0.5, 3), 'steady');
  assert.match(F, /wd=function\(d,hrs\)\{ return pWord\(d,hrs\|\|3\); \}/);
  assert.match(F, /var ptx=function\(dp,a,b,hrs\)\{ return T\('πίεση ','pressure '\)\+pWord\(dp,hrs\|\|24\)/);
  assert.match(F, /pk=pKey\(dp,24\), tt=pk==='steady'\?/);
  assert.doesNotMatch(F, /Math\.abs\(dp\)<2\.5\?T\('πίεση σταθερή'/);
});

test('#2 όρια κύματος με το κύμα που φαίνεται — μόνο αυστηρότερα, ο Δείκτης ίδιος', () => {
  const F = R('v4/forecast-view.js');
  const ctx = { B: { prof: () => 'boat' }, FP: () => 'boat', LIM: () => ({ wave: 0.9, wind: 14, gust: 24 }), wvV: q => q.shown, safeV: q => q.shown, locPend: () => false, wvQ: () => null }; /* m-wave-1a (δηλωμένη αλλαγή test): το wvGate κρίνει με το safeV (κύμα που φαίνεται + ωμό ανοιχτά/συντηρητική)· εδώ = το κύμα που φαίνεται */
  const wvGate = vm.runInNewContext('(' + fn(F, 'wvGate') + ')', ctx);
  const q1 = { safe: true, shown: 1.2, score: 61 }, q2 = { safe: true, shown: 0.5, score: 40 }, q3 = { safe: false, shown: 0.3, score: 30 }, q4 = { safe: true, shown: null, score: 50 };
  const fc = { days: [{ hours: [q1, q2, q3, q4] }] };
  wvGate(fc); wvGate(fc); // δύο φορές = ίδιο αποτέλεσμα
  assert.equal(q1.safe, false); assert.equal(q1._wvOver, 1.2);
  assert.equal(q2.safe, true); assert.equal(q3.safe, false); assert.equal(q4.safe, true);
  assert.deepEqual([q1.score, q2.score, q3.score, q4.score], [61, 40, 30, 50]);
  q1.shown = 0.6; wvGate(fc); assert.equal(q1.safe, true); // όταν το κύμα που φαίνεται πέσει, επιστρέφει η αρχική τιμή
  assert.match(F, /wvGate\(fc\);\n/);
  assert.match(F, /if\(qv!=null&&qv>L\.wave\) one\(T\('κύμα ','waves '\),qv,L\.wave,U\.wave\);/);
});

test('#3 «Γιατί»: «Κύμα 1,2 m · περίοδος 6 s (μέτρια)»', () => {
  const F = R('v4/forecast-view.js');
  assert.match(F, /' · '\+T\('περίοδος ','period '\)\+Math\.round\(pk\.period\)\+'\\u00a0s \('\+wavePer\(pk\.period\)\+'\)'/);
  assert.match(F, /T\('Κύμα ','Wave '\)\+wv/);
});

test('#4 γράμματα πυξίδας από ένα σημείο (core.js)· κανένα όνομα ανέμου', () => {
  const C = R('v4/core.js'), F = R('v4/forecast-view.js'), X = R('v4/wxtop.js');
  const ctx = { EN: false }; vm.runInNewContext("var COMP8=EN?['N','NE','E','SE','S','SW','W','NW']:['Β','ΒΑ','Α','ΝΑ','Ν','ΝΔ','Δ','ΒΔ'];" + fn(C, 'comp8') + ';this.comp8=comp8;', ctx);
  assert.deepEqual([0, 45, 180, 200, 337.6, -10].map(ctx.comp8), ['Β', 'ΒΑ', 'Ν', 'Ν', 'Β', 'Β']); assert.equal(ctx.comp8(null), '');
  assert.match(F, /function windWord\(dir\)\{ return dir==null\?'':B\.comp8\(dir\); \}/); assert.match(X, /var COMP=B\.COMP8;/);
  for (const n of ['βοριάς', 'γραίγος', 'λεβάντες', 'σορόκος', 'νοτιάς', 'γαρμπής', 'πουνέντες', 'μαΐστρος', 'north-easterly']) assert.ok(!F.includes(n), n);
});

test('#5γ/δ «στο όριό σου» όταν φτάνεις το όριο· «κοντά» μόνο κάτω· μικρά μέσα στη γραμμή', () => {
  const X = R('v4/wxtop.js');
  const ctx = { T: (a, b) => a, lims: () => ({ wind: 14, gust: 24, wave: 1 }), windTxt: v => Math.round(v / 4) + ' Bft', waveTxt: v => v.toFixed(1) + ' m' };
  const limWhy = vm.runInNewContext('(' + fn(X, 'limWhy') + ')', ctx);
  const S = (o) => ({ w: [o.w ?? 5], g: [o.g ?? 5], h: [o.h ?? 0.2], tp: [o.tp ?? 6], code: [0] });
  assert.equal(limWhy(S({ g: 23 }), 0), '! ριπές 6 Bft, στο όριό σου');
  assert.equal(limWhy(S({ g: 20 }), 0), '! ριπές 5 Bft, κοντά στο όριο 6 Bft');
  assert.equal(limWhy(S({ g: 25 }), 0), '✕ ριπές 6 Bft, λίγο πάνω από το όριό σου');
  assert.equal(limWhy(S({ g: 33 }), 0), '✕ ριπές 8 Bft > δικό σου 6 Bft');
  assert.equal(limWhy(S({ h: 0.97 }), 0), '! κύμα 1.0 m, στο όριό σου');
  const limCap = vm.runInNewContext('(' + fn(X, 'limCap') + ')'); assert.equal(limCap('! ριπές 6 Bft'), '! Ριπές 6 Bft');
  const C = R('v4/map.css'); assert.match(C, /:root\{--wt-bg:#fff;/); assert.equal((C.match(/--wt-bg:#0a1620;/g) || []).length, 2); assert.doesNotMatch(C, /--wt-bg:rgba\(/);
});

test('#5β ετικέτες ΤΚΧ: έλεγχος επικάλυψης πλαισίων, οι σημαντικότερες πρώτα', () => {
  const D = R('v4/dlsnames.js');
  assert.match(D, /cand\.sort\(function\(a,b\)\{ return a\[0\]-b\[0\]\|\|a\[1\]-b\[1\]; \}\);/);
  assert.match(D, /if\(hit\(bx\)\) continue; boxes\.push\(bx\);/);
  assert.doesNotMatch(D, /Math\.floor\(cp\.x\/96\)/);
});
