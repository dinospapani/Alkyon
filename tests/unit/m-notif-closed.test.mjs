// m-notif-closed (Μ4.23 · Dinos 24/12/2026 20:02 «Ναι», Ε4.9–Ε4.14): κλειστά και απαγορευμένα είδη στις ειδοποιήσεις.
// Ο κανόνας μπαίνει μέσα στην πρόγνωση (getForecast, όχι στη legacy διαδρομή), ώστε να ισχύει σε server, service worker, «Καλή ευκαιρία», «Καλύτερη ώρα», ρολόι. Ο βαθμός κάθε ώρας δεν αλλάζει.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const rd = f => fs.readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
const fj = rd('forecast.js'), core = rd('v4/core.js'), fv = rd('v4/forecast-view.js'), av = rd('v4/alerts-view.js'), sb = rd('v4/spotbest.js'), bf = rd('v4/bite-form.js');
const cut = (s, a, b) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a)));

test('closed χώρα: το αντίγραφο στο forecast.js δίνει ΑΚΡΙΒΩΣ ό,τι το AK.region της εφαρμογής, σε πλέγμα και στα σύνορα', () => {
  const a = {}, b = { window: { AK: {} } };
  vm.runInNewContext(cut(fj, 'function regionOf(lat,lon){', 'function isDolSp(') .replace(/\/\*[\s\S]*?\*\/\s*$/, '') + '\nthis.f=regionOf;', a);
  vm.runInNewContext(cut(core, 'window.AK.region=function(lat,lon){', '/* η χώρα του χρήστη'), b);
  let n = 0, cy = 0, gr = 0; for (let la = 33; la <= 42.5; la += 0.05) for (let lo = 18; lo <= 35.5; lo += 0.05) { const x = a.f(+la.toFixed(2), +lo.toFixed(2)), y = b.window.AK.region(+la.toFixed(2), +lo.toFixed(2)); assert.equal(x, y, la + ',' + lo); n++; if (x === 'cy') cy++; if (x === 'gr') gr++; }
  assert.ok(n > 60000 && cy > 500 && gr > 5000);
  for (const [la, lo] of [[null, 1], [1, null], ['', ''], [NaN, 3], ['34.66', '33.04'], [34.4, 33], [35.8, 33], [34.75, 25], [36.1, 29.55], [40.7, 26.7]]) assert.equal(a.f(la, lo), b.window.AK.region(la, lo));
  assert.equal(a.f(34.66, 33.04), 'cy'); assert.equal(a.f(37.9, 23.7), 'gr'); assert.equal(a.f(33.9, 33.04), null);
});

test('closed Κυνηγός: ίδιος κανόνας ημερομηνίας και περιοχής με τη σελίδα Πρόγνωση και τη φόρμα «Νέο ψάρι»', () => {
  assert.match(fj, /function dolShutDay\(sp,cc,date\)\{ date=String\(date\|\|''\); return isDolSp\(sp\)&&\(cc==='cy'\|\|cc==='gr'\)&&date\.length>=10&&date\.slice\(0,4\)>='2026'&&date\.slice\(5,10\)<'08-15'; \}/);
  assert.match(fv, /function dolShut\(date,p\)\{ date=String\(date\|\|''\); return date\.length>=10&&date\.slice\(0,4\)>='2026'&&date\.slice\(5,10\)<'08-15'&&dolReg\(p\); \}/, 'αν αλλάξει ο κανόνας της σελίδας, αλλάζει και εδώ');
  assert.match(fv, /var DOLL='coryphaena hippurus';/); assert.match(fv, /return r==='cy'\|\|r==='gr';/); assert.match(bf, /15\/8–31\/12/);
});

test('closed μηχανή: χώρα και «κλειστή μέρα» μέσα στο getForecast, ποτέ στη legacy διαδρομή· το PF δεν αλλάζει', () => {
  assert.match(fj, /\|\|\(\(opt&&opt\.legacy\)\?null:regionOf\(lat,lon\)\)/); assert.match(fj, /closed:\(closed2\|\|dolShutDay\(sp2,cc2,date\)\)\|\|undefined/);
  assert.match(fj, /g\.AlkClosed=\{kind:closedKind,region:regionOf\};\ng\.PF=\{goodCfg,/); assert.doesNotMatch(cut(fj, 'g.PF={', '};'), /closedKind|regionOf/);
  assert.match(sb, /q\.safe!==false&&!q\.closed/, '«Καλύτερη ώρα»: ποτέ σε κλειστό στόχο');
});

test('closed ειδοποιήσεις: «έξω από τα όρια» χωριστά από το «κλειστό», πλάνο χωρίς «καλύτερη ώρα», καταιγίδα ≥ 96 ώρες', () => {
  const body = cut(fj, 'async function checkPlaces(cfg,fetchFn){', 'g.AlkClosed=');
  assert.match(body, /const limOut=\(d,fc\)=>\{[^\n]*return rem\.length>0&&!rem\.some\(h=>h\.safe\); \};/, 'χωρίς ώρες μέρας που απομένουν δεν είναι «πάνω από τα όρια»');
  assert.equal((body.match(/d\.why==='closed'\?\(limOut\(d,fc\)\?'unsafe':null\)/g) || []).length, 2, 'αλλαγές και πλάνα');
  assert.match(body, /\+\(d\.win\?' · '\+t\('καλύτερη ώρα ','best time '\)\+sp2\(d\.win\)\+' · '\+t\('δείκτης ','score '\)\+d\.best:''/);
  assert.match(body, /const STQ_DAY=96, stormFar=\(d,fc\)=>\{ if\(cfg\.legacy\|\|!d\|\|!d\.hours\) return false;/); assert.match(fv, /var STQ=\{amb:48,day:96\};/, 'ίδιο όριο με τη σελίδα');
  assert.match(body, /goodFree\(GD,g\.date\)&&!stormFar\(g\.d,fc\)/); assert.match(body, /for\(const d of fc\.days\)\{ if\(stormFar\(d,fc\)\) continue;/);
});

test('closed σελίδα Ειδοποιήσεις: σημείωση με «Αλλαγή στόχου» και «Γιατί;», ποτέ «αναμένεται ίδιος» / «ασφαλές»', () => {
  const blk = cut(av, 'function closedNote(){', 'function nightOn(n){'); assert.ok(blk.length > 900);
  assert.match(blk, /κλειστός για ερασιτέχνες έως και 14\/8'\+\(y>2026\?' \(με τον κανόνα του 2026\)':''\)/); assert.match(blk, /for\(var j=0;j<8&&k!=='season';j\+\+\)/, '7 μέρες μπροστά, όπως οι ειδοποιήσεις'); assert.match(blk, /απαγορεύεται για ερασιτέχνες εδώ/); assert.match(blk, /T\('Αλλαγή στόχου','Change target'\)/); assert.match(blk, /T\('Γιατί;','Why\?'\)/);
  assert.match(blk, /Για το '\+y\+' δεν έχει δημοσιευτεί ακόμη κανόνας/); assert.doesNotMatch(blk, /αναμένεται|ασφαλ|[^a-z]safe[^a-z]|ξαναρχίζουν/i);
  assert.match(av, /\[closedNote\(\),missNote\(\),moL,lbl\(thr\)\]/); /* ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ m-notif-miss: + η σημείωση «λείπει το κύμα» */
});

test('closed λειτουργικά: πραγματικά μηνύματα όπως ο server (Ξιφίας, Κυνηγός 31/12 → 1/1 και 14 → 15/8, προειδοποιήσεις, πλάνο, καταιγίδα)', async () => {
  const { spawnSync } = await import('node:child_process'); const { fileURLToPath } = await import('node:url');
  const r = spawnSync(process.execPath, [fileURLToPath(new URL('./m-notif-closed-func.mjs', import.meta.url))], { encoding: 'utf8' });
  const out = String(r.stdout || '') + String(r.stderr || ''), pass = (out.match(/^PASS /gm) || []).length, fail = out.split('\n').filter(l => /^FAIL /.test(l));
  assert.equal(r.status, 0, fail.join(' | ') || out.slice(-400)); assert.deepEqual(fail, []); assert.ok(pass >= 22, 'έλεγχοι που πέρασαν: ' + pass);
});
