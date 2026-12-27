// m-fc-fish (Dinos 16/12 14:07/15:01/16:43): σειρά ειδών με τη φάση φωτός · ESM Arndt & Evans 2022 · μελέτες · νύχτα «!» · ο Δείκτης ίδιος
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const R = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const fn = (src, name) => { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name); let d = 0, j = src.indexOf('{', i); for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && --d === 0) break; } return src.slice(i, j + 1); };

// SPKB από το knowledge.js (μόνο τα πεδία που χρειάζονται)
const KBsrc = R('knowledge.js');
const KB = KBsrc.split('\n').filter(x => /^\{n:'/.test(x)).map(x => ({ n: x.match(/n:'([^']+)'/)[1], l: x.match(/,l:'([^']+)'/)[1], tod: x.match(/tod:\[([^\]]*)\]/)[1].split(',').map(Number) }));
const A = R('v4/advise.js');
const ctx = { KB, Math };
vm.runInNewContext(['lnTod', 'lightPh', 'todPh', 'phW', 'studyL', 'lnLight'].map(n => fn(A, n)).join('\n') + "\nvar LAT={}; KB.forEach(function(k){ LAT[(k.l||'').toLowerCase()]=k; }); this.lightPh=lightPh; this.phW=phW; this.lnLight=lnLight;", ctx);
const sp = l => KB.find(k => k.l.toLowerCase() === l);
const DEC = { rise: 400, set: 1025, month: 11 }, JUL = { rise: 340, set: 1210, month: 6 };

test('φάση φωτός από ανατολή/δύση, όχι 3ωρα ρολογιού (Δεκέμβριος 19:00 = νύχτα)', () => {
  assert.equal(ctx.lightPh({ ...DEC, hr: 19 }), 'night');   // παλιά: 3ωρο 18–21 = «σούρουπο»
  assert.equal(ctx.lightPh({ ...DEC, hr: 16 }), 'dusk'); assert.equal(ctx.lightPh({ ...DEC, hr: 12 }), 'day'); assert.equal(ctx.lightPh({ ...DEC, hr: 6 }), 'dawn');
  assert.equal(ctx.lightPh({ ...JUL, hr: 16 }), 'day'); assert.equal(ctx.lightPh({ ...JUL, hr: 19 }), 'dusk'); assert.equal(ctx.lightPh({ ...JUL, hr: 22 }), 'night');
  assert.equal(ctx.lightPh({ hr: 19 }), null); // χωρίς ήλιο → όπως πριν (ρολόι)
});

test('Λεμεσός 16/12 στις 19:00: καλαμάρι, σουπιά, χταπόδι πάνω από συναγρίδα/τσιπούρα· στις 12:00 το αντίθετο', () => {
  const L = (l, hr) => ctx.lnLight(sp(l), { ...DEC, hr });
  for (const nightSp of ['loligo vulgaris', 'sepia officinalis', 'octopus vulgaris']) for (const daySp of ['dentex dentex', 'sparus aurata'])
    assert.ok(L(nightSp, 19) > L(daySp, 19), nightSp + ' > ' + daySp + ' (19:00)');
  assert.ok(L('dentex dentex', 12) > L('loligo vulgaris', 12)); assert.ok(L('sparus aurata', 12) > L('loligo vulgaris', 12));
  assert.ok(L('loligo vulgaris', 17) > L('loligo vulgaris', 19)); // 30′ μετά τη δύση ×2,6 (Cabanellas-Reboredo 2012)
});

test('ESM Arndt & Evans 2022: λαγοκέφαλος (DD), μελανούρι (CRE), κυνηγός (CAT), λαβράκι (νυχτόβιο μόνο τον χειμώνα) — τιμές από είδος ίδιας κατηγορίας', () => {
  const P = (l, x) => ctx.phW(sp(l), x || DEC);
  assert.equal(P('lagocephalus sceleratus').night, P('siganus rivulatus').night);
  assert.deepEqual(P('oblada melanura'), P('dentex dentex'));
  assert.equal(P('coryphaena hippurus').night, P('trachurus mediterraneus').night); assert.ok(P('coryphaena hippurus').night > 0);
  assert.equal(P('dicentrarchus labrax', JUL).night, P('dicentrarchus labrax', JUL).day);
  assert.ok(P('dicentrarchus labrax', DEC).night > P('dicentrarchus labrax', DEC).day);
  const ln = l => ctx.phW(sp(l), DEC), t = sp('sparus aurata').tod; assert.equal(ln('sparus aurata').dawn, t[2]); // χωρίς μελέτη → το tod όπως είναι
});

test('ο ερυθρός τόνος δεν προτείνεται ποτέ', () => {
  const m = A.match(/var BFT_RX=(\/[^\n]+\/);/); assert.ok(m); const rx = vm.runInNewContext(m[1]);
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  assert.ok(rx.test(norm('Ερυθρός τόνος'))); assert.ok(rx.test(norm('Bluefin tuna'))); assert.ok(!rx.test(norm('Παλαμίδα')));
  assert.ok(!KB.some(k => /thynnus/i.test(k.l)));
  assert.match(A, /if\(!seen\[k\]&&!BFT_RX\.test\(/);
});

test('νύχτα: προαιρετικά αυστηρότερα όρια (κλειστά από προεπιλογή): −1 Bft, −5 kn ριπές, −25% κύμα', () => {
  const E = R('v4/extras.js'); const c = {}; vm.runInNewContext("var BFT=[1,4,7,11,17,22,28,34,41,48,56,64];" + fn(E, 'bftDown') + ';this.bftDown=bftDown;', c);
  assert.equal(c.bftDown(14), 10.5); assert.equal(c.bftDown(20), 16.5);
  assert.match(E, /B\.nightStrict=function\(\)\{ return ls\.get\('alkyon-limits-night',false\)===true; \};/);
  assert.match(E, /gust:Math\.max\(0,L\.gust-5\),wave:Math\.round\(L\.wave\*0\.75\*100\)\/100/);
  const X = R('v4/wxtop.js'); assert.match(X, /if\(lvv===0&&o\.night\[j\]\) lvv=1;/); assert.match(X, /νύχτα: δύσκολα σε βλέπουν ή σε βρίσκουν/);
  const F = R('v4/forecast-view.js'); assert.match(F, /h\('i',\{'aria-hidden':'true',text:bad\|\|stay\|\|retRed\?'⛔':seaWarn\?\(wxTop&&wxTop\.ic==='⚡'\?'⚡':'!'\):nearW\?'!':missW\?'\?':'✓'\}\)/); /* ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ m-fc-wx1: «⚡» όταν η πρώτη προειδοποίηση είναι πιθανή καταιγίδα */ /* ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ m-fcd-species: κόκκινο μόνο με μικρό περιθώριο (retRed), αλλιώς «!» */
});

test('χωρίς σήμα, «Καλύτερη μέρα» μόνο με διαφορά ≥ 5, εποχή πρώτα στα chips, παρόμοιες μέρες με εποχή/ώρα', () => {
  const F = R('v4/forecast-view.js');
  assert.match(F, /noSig=!stay&&!CL&&sigH\.length>0&&sigH\.every\(function\(q\)\{ return Math\.round\(q\.score\)===50; \}\)/);
  assert.match(F, /if\(!stay&&!noSig&&W&&D\.date>=td&&B\.plans&&!wStarted\)/);
  assert.match(F, /if\(so\[1\]&&b\.best-so\[1\]\.best<5\) return null;/);
  assert.match(F, /own\.filter\(inS\)\.forEach\(add\);\n  if\(!lake\) KB\.filter/);
  const I = R('v4/insights.js'); assert.match(I, /cd\(doy\(o\.date\),dn\)<=45/); assert.match(I, /Math\.min\(d,24-d\)<=3/);
});

test('ο Δείκτης δεν αλλάζει: κανένα αρχείο του σκορ στο branch', () => {
  assert.doesNotMatch(R('v4/advise.js'), /PF\.|scoreHour|explainHour/);
});

test('εκτός ορίων από το κύμα ανοιχτά, ενώ στο σημείο φαίνεται μικρότερο: η αιτία γράφεται («κύμα ανοιχτά …»)', () => {
  const F = R('v4/forecast-view.js');
  const c = { LIM: () => ({ wind: 14, wave: 0.9, gust: 24 }), T: (a) => a, U: { wind: v => v + ' kn', wave: v => v.toFixed(1) + ' m' }, B: { prof: () => 'boat' }, FP: () => 'boat', st: { fc: {} }, wvV: () => 0.2 }; /* δηλωμένη αλλαγή m-dam-fc (27/12): τρόπος της σελίδας = FP()· στη θάλασσα ίδιος με το B.prof */ 
  const overWhy = vm.runInNewContext('(' + fn(F, 'overWhy') + ')', c);
  assert.match(overWhy({ wave: 0.95, safe: false }), /κύμα ανοιχτά λίγο πάνω από το όριο \(0\.9 m\)/); assert.match(overWhy({ wave: 1.4 }), /κύμα ανοιχτά 1\.4 m/);
  c.wvV = () => 1.2; assert.match(vm.runInNewContext('(' + fn(F, 'overWhy') + ')', c)({ wave: 0.95 }), /^κύμα 1\.2 m/);
});
