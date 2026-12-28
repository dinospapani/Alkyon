// m-fc-storm3 (Πρόγνωση, 23/12/2026): Μ3.35 καταιγίδα «!» από τη μέρα 3 (Dinos 14:11) · Μ3.03 καμία κρίση καταιγίδας ανά ώρα στις μέρες 5–7 (όπως ο Χάρτης)
// · Μ3.34 ο Κυνηγός δεν προτείνεται πριν τις 15/8, «κλειστός για ερασιτέχνες ως 14/8» (Dinos 11:15). Ο Δείκτης και το forecast.js δεν αλλάζουν.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const R = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const FV = R('v4/forecast-view.js'), BS = R('v4/bestspot.js');
const fnOf = src => name => { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name); let d = 0, j = src.indexOf('{', i); for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && --d === 0) break; } return src.slice(i, j + 1); };
const fn = fnOf(FV), fb = fnOf(BS);
const J = x => JSON.parse(JSON.stringify(x)); // αντικείμενα από το vm: σύγκριση τιμών
const NOW = Date.parse('2026-12-24T06:00:00Z'), HR = 3600000;
const KB = [{ n: 'Κυνηγός', en: 'Mahi-mahi', l: 'Coryphaena hippurus', m: [0, 0, 0, 0, 0, 1, 1, 2, 3, 3, 2, 0] }, { n: 'Λαβράκι', en: 'Sea bass', l: 'Dicentrarchus labrax', m: [3, 3, 3, 2, 1, 0, 0, 0, 1, 2, 3, 3] }, { n: 'Μαγιάτικο', en: 'Amberjack', l: 'Seriola dumerili', m: [1, 1, 1, 2, 3, 3, 3, 3, 3, 3, 2, 1] }];

/* περιβάλλον: οι πραγματικές συναρτήσεις της σελίδας, με ψεύτικο ρολόι, όρια 14 kn / 24 kn / 0,9 m και τον πραγματικό κανόνα παραθύρου της μηχανής */
function box(o) {
  o = o || {};
  const ctx = { console, Math, Object, String, Array, JSON, isFinite, parseFloat };
  vm.createContext(ctx);
  for (const f of ['score-config.js', 'score-config2.js', 'score-core.js', 'forecast.js']) { try { vm.runInContext('var window=this,globalThis=this;' + R(f), ctx); } catch (e) { if (f !== 'forecast.js') throw e; } }
  const now = o.now == null ? NOW : o.now, tdy = new Date(now).toISOString().slice(0, 10);
  class FakeDate extends Date { constructor(...a) { if (a.length) super(...a); else super(now); } static now() { return now; } }
  Object.assign(ctx, {
    Date: FakeDate, st: { place: o.place === undefined ? { lat: 34.68, lon: 33.05 } : o.place }, ls: { get: (k, d) => (k === 'alkyon-advsp' ? (o.sp || '') : d) },
    T: (a) => a, EN: false, SPKB: KB, B: { pad: n => String(n).padStart(2, '0'), prof: () => o.prof || 'boat', country: () => o.cc || '', region: (la, lo) => (lo > 31.5 && lo < 34.7 && la > 34.4 && la < 35.8 ? 'cy' : lo > 19 && lo < 28.5 && la > 34.5 && la < 41.8 ? 'gr' : null) },
    LIM: () => ({ wind: 14, gust: 24, wave: 0.9 }), today: () => tdy, nowHr: () => new Date(now).getUTCHours(), current: () => ctx.st.place,
    FP: () => o.prof || 'boat', DM: () => null, root: null, /* δηλωμένη αλλαγή m-dam-fc (27/12): τρόπος της σελίδας = FP()· στη θάλασσα ίδιος με το B.prof */ 
    wvLoad() { }, wvV: q => q.wave, wvQ: () => null, wvF: () => 1, locPend: () => !!o.pend, safeV: q => q.wave, shelOk: () => false,
  });
  ctx.window = ctx; ctx.PFwx = ctx.PFwx || (ctx.PF && ctx.PFwx);
  const names = ['stqAt', 'hrMs', 'stqT', 'st5T', 'stNear', 'isDol', 'dolReg', 'dolYr', 'dolShut', 'dolTx', 'fcMark', 'relWin', 'stLake', 'stDayK', 'stormRedDay', 'bestRun', 'wvGate', 'gateWhy', 'gateOf', 'aggGate', 'dayGateK', 'overWhy'];
  vm.runInContext("var STQ={amb:48,day:96}, DOLY=2026, DOLL='coryphaena hippurus', U={wind:function(v){return v+' kn';},wave:function(v){return v+' m';}};" + names.map(fn).join(';') +
    ";B.fcStq={H:STQ,at:stqAt};B.fcDol={shut:dolShut,is:isDol,tx:dolTx,today:function(){return today();}};B.fcMark=fcMark;B.fcStLake=stLake;B.fcStDayK=stDayK;" + names.map(n => 'this.' + n + '=' + n).join(';'), ctx);
  return ctx;
}
/* μέρα «σήμερα + n»: 24 ώρες, ήπιος καιρός, βαθμοί με κορυφή τα χαράματα (06–08)· το forecast.js έχει ήδη βγάλει «εκτός» τις ώρες με κωδικό ≥ 95 */
function day(n, storm, over) {
  const date = new Date(NOW + n * 24 * HR).toISOString().slice(0, 10), hours = [];
  for (let hr = 0; hr < 24; hr++) {
    const st = storm && hr >= storm[0] && hr <= storm[1], q = { hr, wind: over && over.wind && st ? 20 : 6, gust: 10, wave: 0.3, code: st ? 95 : 1, cape: st ? (over && over.cape != null ? over.cape : 1500) : 50, score: hr >= 6 && hr <= 8 ? 62 : hr >= 14 && hr <= 16 ? 57 : 50 };
    q.safe = !st; hours.push(q);
  }
  /* όπως το forecast.js: παράθυρο από τις ώρες εντός, σε ώρες φωτός (05:00–17:00) */
  const d = { date, rise: 5 * 60, set: 17 * 60, hours, why: '' }; return d;
}
function mkFc(b, days) { days.forEach(d => { const AS = b.AlkyonScore, cand = d.hours.filter(q => q.safe && AS.daylight({ rise: d.rise, set: d.set }, q.hr)), W = AS.window(d.hours, cand, 'score'); d.win = W.win; d.best = cand.length ? W.best : 0; d.safe = cand.length > 0; d.why = cand.length ? '' : 'unsafe'; }); return { tz: 0, days }; }

test('Μ3.35 / Μ3.03 όρια: < 48 h όπως πριν (0), 48–96 h «!» (3), ≥ 96 h καμία κρίση ώρας (5)· ίδιο μέτρο με τον Χάρτη (ώρες από τώρα)', () => {
  const b = box();
  assert.equal(b.stqAt(95, NOW + 47 * HR, NOW), 0); assert.equal(b.stqAt(95, NOW + 48 * HR, NOW), 3); assert.equal(b.stqAt(96, NOW + 95 * HR, NOW), 3);
  assert.equal(b.stqAt(99, NOW + 96 * HR, NOW), 5); assert.equal(b.stqAt(95, NOW + 167 * HR, NOW), 5);
  assert.equal(b.stqAt(80, NOW + 120 * HR, NOW), 0, 'μπόρα χωρίς κεραυνό δεν είναι καταιγίδα'); assert.equal(b.stqAt(null, NOW + 120 * HR, NOW), 0); assert.equal(b.stqAt(95, NOW - 5 * HR, NOW), 0);
  assert.match(FV, /var STQ=\{amb:48,day:96\};/);
  assert.match(R('v4/wxtop.js'), /var UNC=\{rain:48,cur:72,ind:96,storm:96,all:120,end:168\};/, 'ο Χάρτης: «αβέβαιη» από 48 h, καμία ώρα «✕» από 96 h· αν αλλάξει, ξαναδές το STQ');
});

test('μέρες 1–2: τίποτα δεν αλλάζει (ώρα «⛔», κόκκινη μέρα με CAPE μέσα στην έξοδο)', () => {
  const b = box(), d = day(1, [9, 10]), fc = mkFc(b, [day(0), d]); b.wvGate(fc);
  assert.deepEqual(J(d.win), { s: 6, e: 8 }); assert.equal(d.hours[9].safe, false); assert.equal(d.hours[9]._stq, 0);
  assert.equal(b.gateOf(d.hours[9], fc), 'no'); assert.equal(b.stormRedDay(d), true, 'καταιγίδα 09–10 = μέσα στις 2 ώρες επιστροφής'); assert.equal(b.dayGateK(fc, d), 'ok', 'η πύλη της μέρας όπως πριν (το πλακίδιο δείχνει ⛔ από το stormRedDay)');
  assert.match(b.overWhy(d.hours[9]), /μείνε στη στεριά/);
});

test('Μ3.35 μέρες 3–4: η ώρα καταιγίδας γίνεται «!» (πύλη stq), μένει έξω από το παράθυρο· η μέρα δεν είναι ποτέ «⛔» / κόκκινη, δεν παίρνει «✓»', () => {
  const b = box(), d = day(2, [9, 10]), fc = mkFc(b, [day(0), day(1), d]); b.wvGate(fc);
  assert.equal(d.hours[9]._stq, 3); assert.equal(d.hours[9].safe, false, 'η ώρα «!» δεν μπαίνει στο παράθυρο'); assert.deepEqual(J(d.win), { s: 6, e: 8 }); assert.equal(d.best, 62);
  assert.equal(b.gateOf(d.hours[9], fc), 'stq'); assert.equal(b.stormRedDay(d), false); assert.equal(b.dayGateK(fc, d), 'stq');
  assert.match(b.overWhy(d.hours[9]), /πιθανή καταιγίδα ⚡ \(λιγότερο βέβαιη\)/); assert.doesNotMatch(b.overWhy(d.hours[9]), /μείνε στη στεριά/);
  /* καταιγίδα ΚΑΙ άνεμος πάνω από το όριο → κανονικό «⛔» (η πραγματική υπέρβαση δεν κρύβεται) */
  const b2 = box(), d2 = day(2, [9, 10], { wind: true }), fc2 = mkFc(b2, [day(0), day(1), d2]); b2.wvGate(fc2); assert.equal(b2.gateOf(d2.hours[9], fc2), 'no');
  /* καταιγίδα μακριά από την έξοδο (15–16, παράθυρο 06–08) → η μέρα μένει «✓» όπως πριν· η κάρτα γράφει κεχριμπαρί «Πιθανή καταιγίδα» */
  const b3 = box(), d3 = day(2, [15, 16]), fc3 = mkFc(b3, [day(0), day(1), d3]); b3.wvGate(fc3); assert.equal(b3.dayGateK(fc3, d3), 'stq', 'όπως ο Χάρτης: και μακριά από την έξοδο, η μέρα δεν παίρνει «✓»');
  /* όλες οι ώρες φωτός με καταιγίδα → μέρα χωρίς παράθυρο, πύλη «!» (όχι ⛔) */
  const b4 = box(), d4 = day(3, [0, 23]), fc4 = mkFc(b4, [day(0), day(1), day(2), d4]); b4.wvGate(fc4); assert.equal(d4.safe, false); assert.equal(b4.dayGateK(fc4, d4), 'stq');
});

test('Μ3.03 μέρες 5–7: η καταιγίδα δεν κρίνεται ανά ώρα· οι ώρες ξαναμπαίνουν και το παράθυρο βγαίνει με τον κανόνα της μηχανής· η μέρα «!», ποτέ «✓» ή «⛔»', () => {
  const b = box(), d = day(5, [6, 8]), fc = mkFc(b, [0, 1, 2, 3, 4].map(n => day(n)).concat([d]));
  assert.deepEqual(J(d.win), { s: 14, e: 16 }, 'πριν: το forecast.js έβγαζε έξω 06–08 και το παράθυρο πήγαινε στο απόγευμα'); assert.equal(d.best, 57);
  b.wvGate(fc); b.wvGate(fc); // δύο φορές = ίδιο αποτέλεσμα
  assert.equal(d.hours[7]._stq, 5); assert.equal(d.hours[7].safe, true); assert.deepEqual(J(d.win), { s: 6, e: 8 }); assert.equal(d.best, 62); assert.equal(d.safe, true);
  assert.equal(d.hours[7].score, 62, 'ο Δείκτης της ώρας ίδιος'); assert.equal(b.gateOf(d.hours[7], fc), 'ok'); assert.equal(b.stormRedDay(d), false); assert.equal(b.dayGateK(fc, d), 'st5');
  assert.equal(b.overWhy(d.hours[7]), '');
  /* ώρα με καταιγίδα ΚΑΙ άνεμο πάνω από το όριο μένει «⛔» για τον άνεμο */
  const b2 = box(), d2 = day(5, [6, 8], { wind: true }), fc2 = mkFc(b2, [0, 1, 2, 3, 4].map(n => day(n)).concat([d2])); b2.wvGate(fc2);
  assert.equal(d2.hours[7].safe, false); assert.equal(b2.gateOf(d2.hours[7], fc2), 'no'); assert.deepEqual(J(d2.win), { s: 14, e: 16 }); assert.match(b2.overWhy(d2.hours[7]), /άνεμος/); assert.doesNotMatch(b2.overWhy(d2.hours[7]), /καταιγίδα/);
  vm.runInContext("function whyVal(){return '';}" + fn('shortWhy') + ';this.shortWhy=shortWhy;', b2); d2.wx = { code: 95, windMax: 20 }; assert.doesNotMatch(b2.shortWhy(d2), /καταιγίδα|storm/, 'καταιγίδα μόνο ≥ 96 h δεν γράφεται ως αιτία της μέρας');
  /* όλη η μέρα με κωδικό καταιγίδας → δεν γίνεται «Μείνε μέσα»: παράθυρο από τον Δείκτη, μέρα «!» */
  const b3 = box(), d3 = day(6, [0, 23]), fc3 = mkFc(b3, [0, 1, 2, 3, 4, 5].map(n => day(n)).concat([d3])); assert.equal(d3.safe, false); b3.wvGate(fc3);
  assert.equal(d3.safe, true); assert.equal(d3.why, ''); assert.deepEqual(J(d3.win), { s: 6, e: 8 }); assert.equal(b3.dayGateK(fc3, d3), 'st5');
  /* λίμνη: ίδιος κανόνας (η πύλη κύματος δεν τρέχει εκεί) */
  const b4 = box({ prof: 'lake' }), d4 = day(5, [6, 8]), fc4 = mkFc(b4, [0, 1, 2, 3, 4].map(n => day(n)).concat([d4])); b4.wvGate(fc4); assert.deepEqual(J(d4.win), { s: 6, e: 8 }); assert.equal(d4.hours[7].safe, true);
});

test('η μέρα που «κόβεται» από το όριο των 96 h: οι ώρες πριν μένουν «!», οι ώρες μετά δεν κρίνονται', () => {
  const b = box(), d = day(4, [4, 9]), fc = mkFc(b, [0, 1, 2, 3].map(n => day(n)).concat([d])); b.wvGate(fc); // τώρα 06:00 → 96 h = μέρα +4 στις 06:00
  assert.equal(d.hours[5]._stq, 3); assert.equal(d.hours[5].safe, false); assert.equal(d.hours[6]._stq, 5); assert.equal(d.hours[6].safe, true); assert.equal(b.dayGateK(fc, d), 'st5');
});

test('πηγαίος κώδικας: λωρίδα ωρών, pill, κάρτα, κάρτα εξόδου, γράφημα διαβάζουν το ίδιο σημάδι· τα παλιά κείμενα μένουν για τις μέρες 1–2', () => {
  assert.match(FV, /ts=\(WX\?WX\.isStorm\(q\):\(q\.code!=null&&q\.code>=95\)\)&&q\._stq!==5/, 'κανένα ⚡ σε συγκεκριμένη ώρα στις μέρες 5–7');
  assert.match(FV, /\{shel:'g-shel',unk:'g-unk',stq:'g-shel'\}\[gateOf\(q,fc\)\]\|\|'g-no'/, 'μπάρα ώρας «!» = κεχριμπαρί ριγέ, όχι κόκκινη');
  assert.match(FV, /gateOf\(q,fc\)==='stq'\?h\('span',\{class:'fcapill shel',title:stqT\(\)/);
  assert.match(FV, /WX\.storm\(h24\.filter\(function\(q\)\{ return q\._stq!==5; \}\),inWin\)/);
  assert.match(FV, /stRed=!!\(WXS&&WXS\.inWin&&WXS\.red\)&&h24\.some\(function\(q\)\{ return WX\.isStorm\(q\)&&!q\._stq&&inWin\(q\)/, 'κόκκινο κουτί καταιγίδας μόνο στις μέρες 1–2');
  assert.match(FV, /if\(st5D\) wxIt\.push\(\{p:1,g:'warn',lv:'amb',ic:'⚡',t:st5T\(\)\+T\(' · το παράθυρο δεν την υπολογίζει'/);
  assert.match(FV, /Πιθανές καταιγίδες · ώρα αβέβαιη','Possible thunderstorms · timing uncertain'/);
  assert.match(FV, /if\(retSt\) retRed=false;/);
  assert.match(FV, /stq:\['!',stqT\(\)\],st5:\['!',st5T\(\)\]/);
  assert.match(FV, /\+\(d\._st5\?' ·⚡\?':d\._st3\?' ·⚡':''\)/, 'πλακίδιο: πρώτα η ώρα του παραθύρου, μετά το σημάδι (το ⚡? δεν είναι ώρα καταιγίδας)'); assert.match(FV, /D\._st5&&!CL\?T\('ΕΝΔΕΙΚΤΙΚΗ ΩΡΑ','INDICATIVE TIME'\):lab/);
  assert.match(FV, /καταιγίδα με κεραυνούς ⚡ \(μείνε στη στεριά\)/);
});

test('γράφημα Ανάλυσης: ζώνη καταιγίδας ανά ώρα μόνο ως τη μέρα 4· κόκκινη μόνο στις μέρες 1–2', () => {
  const b = box(); vm.runInContext(fn('wxBands') + ';this.wxBands=wxBands;', b);
  const P = (h, o) => Object.assign({ t: NOW + h * HR, code: 1, cape: 0, mm: 0, rain: 0, vis: 20000 }, o), ST = { code: 95, cape: 1500 };
  const pts = [P(2), P(3, ST), P(4, ST), P(5), P(60, ST), P(61), P(120, ST), P(121, ST), P(122)];
  const fc = { tz: 0, days: [{ date: '2026-12-24', win: { s: 7, e: 9 } }, { date: '2026-12-26', win: { s: 16, e: 18 } }] }; // η έξοδος κάθε μέρας πιάνει τις ώρες +3…4 και +60
  const z = b.wxBands(pts, fc);
  assert.equal(z.length, 2, 'η καταιγίδα των +120 h δεν ζωγραφίζεται σε ώρα'); assert.equal(z[0].red, true); assert.equal(z[1].red, false, 'μέρα 3: κεχριμπαρί');
});

test('Μ3.34 κανόνας: Κυνηγός κλειστός 1/1–14/8 σε Κύπρο και Ελλάδα· από 15/8 ανοιχτός· αλλού δεν λέμε τίποτα', () => {
  const b = box(), CY = { lat: 34.68, lon: 33.05 }, GR = { lat: 37.9, lon: 23.7 }, TR = { lat: 36.8, lon: 30.6 };
  assert.equal(b.dolShut('2027-08-14', CY), true); assert.equal(b.dolShut('2027-08-15', CY), false); assert.equal(b.dolShut('2027-01-01', GR), true); assert.equal(b.dolShut('2026-12-24', CY), false);
  assert.equal(b.dolShut('2027-06-01', TR), false); assert.equal(b.dolShut('', CY), false); assert.equal(b.dolShut('2027-06-01', { gps: true }), false, 'χωρίς θέση: τίποτα');
  assert.equal(b.isDol(KB[0]), true); assert.equal(b.isDol(KB[1]), false); assert.equal(b.dolTx(), 'κλειστός για ερασιτέχνες ως 14/8');
  assert.match(FV, /'κλειστός για ερασιτέχνες ως 14\/8','closed to recreational fishing until 14 Aug'/);
  /* ίδιο όριο ημερομηνίας με τη φόρμα «Νέο ψάρι» (r-eu-2027) */
  assert.match(R('v4/bite-form.js'), /dm<'08-15'/); assert.match(FV, /date\.slice\(5,10\)<'08-15'/); assert.match(BS, /date\.slice\(5,10\)<'08-15'/);
});

test('Μ3.34 chips: πριν τις 15/8 ο Κυνηγός δεν μπαίνει μόνος του (ούτε από τα δικά σου ψάρια)· μένει μόνο αν είναι ήδη το επιλεγμένο είδος· από 15/8 όπως πριν', () => {
  const run = (now, sp, place) => { const b = box({ now: Date.parse(now), sp, place }); b.B.store = { raw: () => [{ species: 'Κυνηγός', latin: 'Coryphaena hippurus' }, { species: 'Κυνηγός', latin: 'Coryphaena hippurus' }] }; b.B.advSpId = null;
    vm.runInContext("var cephSun=null;var CEPH=['loligo vulgaris','sepia officinalis','octopus vulgaris'];" + fn('cephNow') + fn('spChipList') + ';this.out=spChipList().map(function(k){return k.n;});', b); return Array.from(b.out); };
  assert.ok(!run('2027-08-10T09:00:00Z', '').includes('Κυνηγός'), 'Αύγουστος (εποχή 2) με 2 δικά σου ψάρια: πριν ήταν πρώτος');
  assert.ok(!run('2027-06-10T09:00:00Z', '').includes('Κυνηγός'), 'Ιούνιος: ούτε στο τέλος της σειράς');
  assert.equal(run('2027-08-10T09:00:00Z', 'Κυνηγός')[0], 'Κυνηγός', 'το επιλεγμένο είδος δεν χάνεται (η κάρτα γράφει ότι είναι κλειστός)');
  assert.equal(run('2027-08-15T09:00:00Z', '')[0], 'Κυνηγός'); assert.equal(run('2027-09-10T09:00:00Z', '')[0], 'Κυνηγός');
  assert.equal(run('2027-08-10T09:00:00Z', '', { lat: 36.8, lon: 30.6 })[0], 'Κυνηγός', 'εκτός Κύπρου / Ελλάδας: όπως πριν');
  assert.match(FV, /inSn=function\(k\)\{ return !!\(k\.m&&k\.m\[mo\]>=2\)&&!\(dolX&&isDol\(k\)\); \}/, 'φύλλο «Άλλο είδος»: ποτέ «Στην εποχή τους τώρα» όσο είναι κλειστός');
  assert.match(FV, /k\.l\+\(dolX&&isDol\(k\)\?' · ⛔ '\+dolTx\(\):''\)/);
});

test('Μ3.34 στόχος Κυνηγός: οι μέρες ως 14/8 γίνονται «κλειστό» (καμία καλύτερη ώρα), οι μέρες από 15/8 μένουν όπως είναι· άλλο είδος δεν αγγίζεται', () => {
  const now = Date.parse('2027-08-12T06:00:00Z'), b = box({ now, sp: 'Κυνηγός' });
  const mk = n => { const d = day(0); d.date = new Date(now + n * 24 * HR).toISOString().slice(0, 10); return d; }, fc = mkFc(b, [0, 1, 2, 3, 4].map(mk)); b.wvGate(fc); b.wvGate(fc);
  assert.deepEqual(J(fc.days.map(d => d.why)), ['closed', 'closed', 'closed', '', '']); assert.deepEqual(J(fc.days.map(d => d.safe)), [false, false, false, true, true]);
  assert.equal(fc.days[0].win, null); assert.ok(fc.days[0].hours.every(q => q.closed === true)); assert.deepEqual(J(fc.days[3].win), { s: 6, e: 8 }); assert.ok(!fc.days[3].hours[7].closed);
  assert.equal(b.dayGateK(fc, fc.days[0]), null, 'όπως κάθε κλειστό είδος: χωρίς σύμβολο θάλασσας, το πλακίδιο γράφει ⛔');
  const b2 = box({ now, sp: 'Μαγιάτικο' }), fc2 = mkFc(b2, [0, 1].map(mk)); b2.wvGate(fc2); assert.deepEqual(J(fc2.days.map(d => d.why)), ['', '']);
  const b3 = box({ now, sp: '' }), fc3 = mkFc(b3, [0, 1].map(mk)); fc3._sp = 'Κυνηγός'; b3.wvGate(fc3); assert.deepEqual(J(fc3.days.map(d => d.why)), ['closed', 'closed'], '«Πότε και πού» με άλλο είδος από της Πρόγνωσης: μετρά το είδος εκείνης της πρόγνωσης');
  assert.match(FV, /fc\._sp=name; wwC\[k\]=/);
  assert.match(FV, /D\._dol\?dolNm\(\)\+dolTx\(\)\+T\(' \(κανόνας ΕΕ, Μεσόγειος\)· δεν δίνουμε καλύτερη ώρα\./);
});

test('Μ3.34 Καλύτερα σημεία: «πιθανά ψάρια» χωρίς Κυνηγό πριν τις 15/8 (ούτε από δικά σου παλιά ψάρια στο σημείο)· από 15/8 και εκτός ΚΥ / ΕΛ όπως πριν', () => {
  const mk = (bites) => { const c = { Date, Math, Object, String, B: { pad: n => String(n).padStart(2, '0'), region: (la, lo) => (lo > 31.5 && lo < 34.7 ? 'cy' : 'other') }, EN: false, window: {}, bites: () => bites || [], km: (a, b2, c2, d) => Math.hypot(a - c2, b2 - d) * 111 };
    vm.createContext(c); vm.runInContext(BS.slice(BS.indexOf('var SPP=['), BS.indexOf('function inMonth(')).replace(/^function dolShut[\s\S]*$/m, '') + fb('dolShut') + ';' + fb('isDolB') + ';' + fb('inMonth') + ';' + fb('fishFor') + ';this.fishFor=fishFor;this.dolShut=dolShut;this.isDolB=isDolB;', c); return c; };
  const open = (la, lo) => ({ p: { la, lo, sst: 26 }, bed: { depth: 200, slope: 2 }, deep: true, gc: 0.05, gs: 0.2 }), names = l => l.map(x => x.n);
  const c = mk();
  assert.ok(!names(c.fishFor(open(34.5, 33.0), '2027-08-10')).includes('Κυνηγός')); assert.ok(names(c.fishFor(open(34.5, 33.0), '2027-08-20')).includes('Κυνηγός'));
  assert.ok(names(c.fishFor(open(36.5, 30.5), '2027-08-10')).includes('Κυνηγός'), 'εκτός Κύπρου / Ελλάδας');
  const c2 = mk([{ species: 'Κυνηγός', latin: 'Coryphaena hippurus', lat: 34.5, lon: 33.0 }, { species: 'Mahi-mahi', lat: 34.5, lon: 33.0 }]);
  assert.ok(!names(c2.fishFor(open(34.5, 33.0), '2027-08-10')).some(n => /Κυνηγ|Mahi/.test(n))); assert.ok(names(c2.fishFor(open(34.5, 33.0), '2027-09-10')).some(n => /Κυνηγ|Mahi/.test(n)));
  assert.equal(c.isDolB({ species: 'Λαμπούκα' }), true); assert.equal(c.isDolB({ species: 'Dolphinfish' }), true); assert.equal(c.isDolB({ species: 'Λαβράκι' }), false);
});

test('έλεγχος κώδικα P0: μέρα 5–7 με ώρες που ξαναμπήκαν αλλά ΚΑΜΙΑ ώρα εντός (άγνωστο τοπικό κύμα) → κανένα παράθυρο, ποτέ το παλιό της μηχανής', () => {
  const b = box({ pend: true }), d = day(5, [6, 8]), fc = mkFc(b, [0, 1, 2, 3, 4].map(n => day(n)).concat([d])); b.wvGate(fc); b.wvGate(fc);
  assert.equal(d.win, null); assert.equal(d.safe, false); assert.ok(d.hours.every(q => q.safe === false)); assert.equal(b.dayGateK(fc, d), 'unk');
});

test('το ίδιο αντικείμενο καθώς περνά η ώρα: ≥ 96 h → 48–96 h → < 48 h, κάθε φορά το σωστό παράθυρο και η σωστή πύλη (όρια 95:59 / 96:00 και 47:59 / 48:00)', () => {
  const mk = now => box({ now }), d = day(5, [6, 8]), t7 = Date.parse(d.date + 'T07:00:00Z');
  let b = mk(NOW); const fc = mkFc(b, [d]); b.wvGate(fc); assert.equal(d.hours[7]._stq, 5); assert.deepEqual(J(d.win), { s: 6, e: 8 });
  b = mk(t7 - 96 * HR); b.wvGate(fc); assert.equal(d.hours[7]._stq, 5, '96:00 ακριβώς');
  b = mk(t7 - 96 * HR + 60000); b.wvGate(fc); assert.equal(d.hours[7]._stq, 3, '95:59'); assert.equal(d.hours[7].safe, false); assert.equal(b.gateOf(d.hours[7], fc), 'stq');
  assert.equal(d.hours[8]._stq, 5, 'η επόμενη ώρα είναι ακόμη πέρα από τις 96 h'); assert.equal(b.dayGateK(fc, d), 'st5', 'μέρα που κόβεται: μένει και η ένδειξη της μέρας');
  b = mk(t7 - 60 * HR); b.wvGate(fc); assert.deepEqual(J(d.win), { s: 14, e: 16 }, 'μέρες 3–4: οι ώρες «!» έξω από το παράθυρο, όπως το έβγαλε η μηχανή'); assert.equal(d.best, 57); assert.equal(b.dayGateK(fc, d), 'stq');
  b = mk(t7 - 48 * HR); b.wvGate(fc); assert.equal(d.hours[7]._stq, 3, '48:00 ακριβώς');
  b = mk(t7 - 48 * HR + 60000); b.wvGate(fc); assert.equal(d.hours[7]._stq, 0, '47:59'); assert.equal(b.gateOf(d.hours[7], fc), 'no'); assert.match(b.overWhy(d.hours[7]), /μείνε στη στεριά/);
  b = mk(t7 - 30 * HR); b.wvGate(fc); assert.equal(b.dayGateK(fc, d), 'ok'); assert.equal(b.stormRedDay(d), false, 'παράθυρο 14–16, καταιγίδα 06–08: όπως πριν');
  assert.ok(d.hours.every(q => q.score === (q.hr >= 6 && q.hr <= 8 ? 62 : q.hr >= 14 && q.hr <= 16 ? 57 : 50)), 'ο Δείκτης καμίας ώρας δεν άλλαξε');
});

test('έλεγχος κώδικα P1: αλλαγή είδους στο ίδιο αντικείμενο → οι ώρες δεν μένουν «κλειστές»· το είδος της πρόγνωσης γράφεται πάνω της στη φόρτωση', () => {
  const now = Date.parse('2027-08-12T06:00:00Z'), b = box({ now, sp: 'Κυνηγός' }), d = day(0); d.date = '2027-08-12'; const fc = mkFc(b, [d]); fc._sp = 'Κυνηγός';
  b.wvGate(fc); assert.equal(d.why, 'closed'); assert.ok(d.hours.every(q => q.closed === true));
  fc._sp = 'Μαγιάτικο'; b.wvGate(fc); assert.equal(d.why, '');
  { const bw = box({ now, sp: 'Κυνηγός' }), dw = day(0); dw.date = '2027-08-12'; const fw = mkFc(bw, [dw]); fw._sp = 'Κυνηγός'; bw.wvGate(fw); fw._sp = ''; dw.hours[7].wave = 2; bw.wvGate(fw); assert.equal(dw.why, '', 'και όταν ώρα του παραθύρου βγαίνει εκτός από κύμα (2ος έλεγχος κώδικα)'); assert.equal(dw.safe, true); } assert.deepEqual(J(d.win), { s: 6, e: 8 }); assert.ok(d.hours.every(q => !q.closed));
  assert.match(FV, /saveHist\(p,fc\); fc\._sp=dm\?'':spk;/); assert.match(FV, /st\.fc=cache\.fc; st\.fc\._sp=dmp\?'':spk;/);
});

test('Κυνηγός: έτος χωρίς δημοσιευμένο κανονισμό γράφει «αναμένεται» (ίδιο έτος με τη φόρμα)· ίδια περιοχή με τη φόρμα', () => {
  const b = box({ cc: 'cy' });
  assert.equal(b.dolYr('2026-08-01'), ''); assert.match(b.dolYr('2027-08-01'), /Για το 2027 αναμένεται ο ίδιος κανόνας/);
  assert.equal(+/var EUMED_Y=(\d+);/.exec(R('v4/bite-form.js'))[1], +/var DOLY=(\d+);/.exec(FV)[1], 'όταν η Περιοχή αλλάξει το EUMED_Y, αλλάζει και το DOLY');
  assert.equal(b.dolShut('2027-07-01', { lat: 33.9, lon: 32.9 }), false, 'έξω από το κουτί περιοχής: όπως η φόρμα, τίποτα (η χώρα του χρήστη δεν μετρά)');
  assert.match(BS, /ακκανομο\[υύ\]ττας/); assert.doesNotMatch(BS + FV.slice(FV.indexOf('function dolReg'), FV.indexOf('function dolYr')), /B\.country\(\)/);
  assert.match(FV, /if\(cf&&cf\.lv==='high'&&\(D\._st3\|\|D\._st5\)\) cf=\{lv:'medium'/, '«Βεβαιότητα» το πολύ μέτρια σε μέρα με πιθανή καταιγίδα');
});
