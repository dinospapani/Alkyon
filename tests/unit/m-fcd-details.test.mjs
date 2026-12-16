// m-fcd-details (C2a, 1.14.303, Dinos 16/12 21:10 «Ναι»): 5 καρτέλες, κεφαλίδα, κάρτα εξόδου, Θάλασσα, διόρθωση κρυφής Πρόγνωσης σε «μετακινημένη» μέρα.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const R = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const fn = (src, name) => { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name); let d = 0, j = src.indexOf('{', i); for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}') { d--; if (!d) break; } } return src.slice(i, j + 1); };
const F = R('v4/forecast-view.js');

test('5 καρτέλες με τη σειρά Σύνοψη · Καιρός · Θάλασσα · Σελήνη · Σημείο· τα παλιά κλειδιά αντιστοιχίζονται', () => {
  const m = F.match(/var DTABS=\[(.*?)\];\n/); assert.ok(m);
  assert.deepEqual([...m[1].matchAll(/\['(\w+)'/g)].map(x => x[1]), ['sum', 'wx', 'sea', 'moon', 'spot']);
  const ctx = {}; vm.runInNewContext(F.match(/var OLDK=\{[^}]*\};/)[0] + fn(F, 'anKey'), ctx);
  assert.equal(ctx.anKey('why'), 'sum'); assert.equal(ctx.anKey('charts'), 'wx'); assert.equal(ctx.anKey('hours'), 'wx');
  assert.equal(ctx.anKey('sun'), 'moon'); assert.equal(ctx.anKey('coast'), 'spot'); assert.equal(ctx.anKey('sea'), 'sea');
  assert.match(fn(F, 'anOpen'), /if\(t0==='hours'\) AN\.wxv='hours'/);
});

test('μετακινημένη μέρα: η κρυφή Πρόγνωση ξαναζωγραφίζεται για τη μέρα της Ανάλυσης, και στο «πίσω» επιστρέφει η μέρα που κοίταζες', () => {
  const o = fn(F, 'anOpen');
  assert.match(o, /if\(ctx\.D\.date!==home&&!AN\.on\)\{ AN\.fix=\{home:st\.day,d:ctx\.D\.date\}; st\.view='today'; st\.day=ctx\.D\.date;[^]*draw\(\);/);
  assert.ok(o.indexOf('draw();') < o.indexOf('AN.on=true'), 'το draw πριν το AN.on (αλλιώς ζωγραφίζει την Ανάλυση πριν το pushState)');
  assert.match(fn(F, 'anClose'), /if\(AN\.fix&&AN\.date===AN\.fix\.d\)\{ st\.day=AN\.fix\.home;/);
});

function exitCtx() {
  const ctx = { B: { pad: n => String(n).padStart(2, '0') }, T: a => a, LIM: () => ({ wind: 14, wave: 0.9, gust: 24 }), overWhy: q => q.why || '' };
  ctx.hh = vm.runInNewContext('(' + fn(F, 'hh') + ')', ctx);
  return { ctx, exitPlan: vm.runInNewContext('(' + fn(F, 'exitPlan') + ')', ctx) };
}
test('κάρτα εξόδου: «Το αργότερο» = η πρώτη ώρα εκτός ορίων μετά το παράθυρο (και την επόμενη μέρα), ποτέ πριν το «Γύρνα»', () => {
  const { exitPlan } = exitCtx();
  const D = { date: '2026-12-16', hours: Array.from({ length: 24 }, (_, hr) => ({ hr, safe: true })) };
  const N = { date: '2026-12-17', hours: Array.from({ length: 24 }, (_, hr) => ({ hr, safe: hr < 10, why: 'κύμα' })) };
  const fc = { days: [D, N] };
  let x = exitPlan(D, { s: 21, e: 23 }, fc, true, 9);
  assert.equal(x.go, 21); assert.equal(x.back.d, N); assert.equal(x.back.hr, 0);
  assert.equal(x.late.d, N); assert.equal(x.late.hr, 10); assert.equal(x.late.why, 'κύμα');
  // παράθυρο σε εξέλιξη: «Φύγε τώρα»
  x = exitPlan(D, { s: 8, e: 11 }, fc, true, 9); assert.equal(x.go, null); assert.equal(x.late.d, N); assert.equal(x.late.hr, 10);
  N.hours.forEach(q => q.safe = true); x = exitPlan(D, { s: 8, e: 11 }, fc, true, 9); assert.equal(x.late, null); assert.equal(x.span, 24);
  // εκτός ορίων αμέσως μετά: «Το αργότερο» = «Γύρνα»
  D.hours[12].safe = false; x = exitPlan(D, { s: 8, e: 11 }, fc, false, 9); assert.equal(x.go, 8); assert.equal(x.late.hr, 12); assert.equal(x.back.hr, 12);
  assert.equal(exitPlan(D, null, fc, true, 9), null);
});

test('Θάλασσα: παλίρροια < 30 cm «αμελητέα», ρεύμα < 0,05 kn «Χωρίς αισθητό ρεύμα» (χωρίς κατεύθυνση)', () => {
  const ctx = { B: { num: (v, d) => v.toFixed(d).replace('.', ','), comp8: () => 'ΒΑ' }, T: a => a, Math };
  const tideTxt = vm.runInNewContext('(' + fn(F, 'tideTxt') + ')', ctx), curTxt = vm.runInNewContext('(' + fn(F, 'curTxt') + ')', ctx);
  assert.equal(tideTxt(18), 'αμελητέα (±9 cm)'); assert.equal(tideTxt(0.4), 'αμελητέα (< 1 cm)'); assert.equal(tideTxt(42), 'εύρος 42 cm'); assert.equal(tideTxt(null), null);
  assert.equal(curTxt(0.01, 90), 'Χωρίς αισθητό ρεύμα'); assert.equal(curTxt(0.2, 45), '0,20 kn προς ΒΑ'); assert.equal(curTxt(null, 0), null);
});

test('Σύνοψη: μπάρες ± γύρω από το 0 (κέντρο 50%) και το άθροισμα βγαίνει (apportion)', () => {
  assert.match(F, /h\('i',\{style:d>=0\?\{width:w\+'%',left:'50%'\}:\{width:w\+'%',left:\(50-w\)\+'%'\}\}\)/);
  const ap = vm.runInNewContext('(' + fn(F, 'apportion') + ')', { Math });
  for (const [v, t] of [[[3.4, -1.2, 0.7], 3], [[5.5, 4.5], 10], [[-2.6, -1.4, 0.3], -4]]) assert.equal(ap(v, t).reduce((a, b) => a + b, 0), t);
});

test('καρτέλες: ARIA tabs με βέλη πληκτρολογίου, εικονίδιο + λέξη· Σημείο χωρίς ακτή στη λίμνη', () => {
  const p = fn(F, 'anPaint');
  assert.match(p, /role:'tab',class:'fbtb fbti',id:'fcant-'\+t\[0\],'aria-controls':'fcanp-'\+t\[0\]/);
  assert.match(p, /e\.key==='ArrowRight'\?i\+1:e\.key==='ArrowLeft'\?i-1/);
  assert.match(p, /if\(t\[0\]==='spot'&&B\.prof\(\)==='lake'\) return;/);
  assert.match(p, /el\.append\(anHead\(D,W,ctx,isT\)\);/);
});

test('m-fcd-chart: το γράφημα παίρνει λωρίδα παραθύρου, «όριό σου» και «προς την ακτή» μόνο από την Πρόγνωση (το γράφημα του ψαριού όπως πριν)', () => {
  const PW = R('v4/pwchart.js');
  assert.match(PW, /var LIMC=cfg\.lim\|\|null;/);
  assert.match(PW, /if\(LIMC&&LIMC\.wind\)\{ var yl=YW\(LIMC\.wind\);/);
  assert.match(PW, /if\(cfg\.onshore\)\{/); assert.match(PW, /class:'arr'\+\(cfg\.onshore&&cfg\.onshore\(i\)\?' on':''\)/);
  const pf = fn(F, 'pwFill');
  assert.match(pf, /shade:wins,lim:limC,onshore:lake0\?null:function\(i\)\{ var q=qOf\(i\); return !!\(q&&coastF\(q,fc\)\.on\); \}/);
  assert.match(pf, /keep\.unshift\(fcOpts\(C,redraw\)\)/);
  assert.match(fn(F, 'fcOptSheet'), /role:'switch'/); assert.match(fn(F, 'fcOptSheet'), /ls\.set\(FCLKEY,null\)/);
});
