// m-fc-spchip (Dinos 22/12/2026 11:07): «🔍 Άλλο είδος» + κεφαλόποδα πρώτα · «Πότε και πού» με τον Δείκτη του είδους που διάλεξες ·
// αυστηρή αντιστοίχιση είδους (Θράψαλο ≠ Καλαμάρι, Στήρα/Σφυρίδα ≠ Ροφός) · «Ώρες που τσιμπούσαν» = βάρος 1 μοιρασμένο
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
/* οι πίνακες έρχονται από άλλο vm context → σύγκριση μέσω JSON */
const de = (a, b, m) => assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)), m);
const R = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const fn = (src, name) => { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name); let d = 0, j = src.indexOf('{', i); for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && --d === 0) break; } return src.slice(i, j + 1); };

/* ο ΠΡΑΓΜΑΤΙΚΟΣ κώδικας (knowledge, species, personal, advise) σε ψεύτικο παράθυρο */
function world(o) { o = o || {};
  const w = { console, Math, Date, JSON, isNaN, isFinite, String, Number, Array, Object, RegExp, parseInt, parseFloat };
  w.window = w; w.globalThis = w;
  w.AK = { T: (a, b) => o.en ? b : a, EN: !!o.en, prof: () => o.prof || 'boat', pest: () => false, records: k => (o[k] || []) };
  vm.createContext(w);
  for (const f of ['knowledge.js', 'species.js'].concat(o.canon ? ['v4/spcanon.js'] : [], ['personal.js', 'v4/advise.js'])) vm.runInContext(R(f), w, { filename: f });
  return w; }
const W = world(), id = W.AK.advSpId, KB = W.SPKB, DB = W.SPECIES_DB;
const nrm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ς/g, 'σ').replace(/\s*\(.*$/, '').replace(/[^a-z0-9α-ω]+/g, ' ').trim();

test('#3 Θράψαλο ≠ Καλαμάρι: με λατινικό μετρά ΜΟΝΟ το ακριβές λατινικό, σε όποια γλώσσα κι αν γράφτηκε', () => {
  const a = id('European flying squid', 'Todarodes sagittatus'), b = id('Θράψαλο', 'Todarodes sagittatus');
  assert.equal(a.e, null); assert.equal(b.e, null); assert.equal(a.key, b.key); assert.equal(a.name, 'Θράψαλο');
  assert.equal(id('Καλαμάρι', 'Loligo vulgaris').e.n, 'Καλαμάρι'); assert.equal(id('European squid', 'Loligo vulgaris').key, 'Καλαμάρι');
  assert.equal(id('Καλαμάρι', '').e.n, 'Καλαμάρι'); assert.equal(id('European squid', '').e.n, 'Καλαμάρι');
  assert.equal(id('squid', '').e, null, 'σκέτο «squid» χωρίς λατινικό είναι αμφίβολο → καμία αντιστοίχιση');
  assert.equal(id('κάτι δικό μου (μεγάλο)', '').key, 'κατι δικο μου');
});

test('#3 Ροφός αυστηρά: Στήρα και Σφυρίδα είναι δικά τους είδη, ίδια ομάδα σε ΕΛ και EN', () => {
  assert.equal(id('Ροφός', 'Epinephelus marginatus').e.n, 'Ροφός'); assert.equal(id('Dusky grouper', '').e.n, 'Ροφός');
  const st = [id('Goldblotch grouper', 'Epinephelus costae'), id('Στήρα', 'Epinephelus costae'), id('Στήρα', '')];
  st.forEach(x => { assert.equal(x.e, null); assert.equal(x.key, 'epinephelus costae'); assert.equal(x.name, 'Στήρα'); });
  const sf = id('White grouper', 'Epinephelus aeneus'); assert.equal(sf.e, null); assert.equal(sf.name, 'Σφυρίδα');
  assert.equal(id('Λαγοκέφαλος', '').e.n, 'Λαγοκέφαλος'); assert.equal(id('Λαγοκέφαλος', 'Lagocephalus sceleratus').e.n, 'Λαγοκέφαλος');
  assert.equal(id('Ρώσσος', '').e, null); assert.equal(id('Mediterranean horse mackerel', 'Trachurus mediterraneus').e.n, 'Σαφρίδι');
});

test('#3 όλος ο κατάλογος (ChatGPT P2): κανένα είδος δεν πέφτει πια σε είδος του SPKB από υποσυμβολοσειρά', () => {
  const KBL = {}, KBN = {}; KB.forEach(e => { KBL[nrm(e.l)] = e; KBN[nrm(e.n)] = e; KBN[nrm(e.en)] = e; });
  let n = 0;
  for (const r of DB) for (const nm of [r[0], r[1]]) { if (!nm) continue; n++;
    const got = id(nm, r[2]).e, byLat = KBL[nrm(r[2])] || null;
    assert.equal(got, byLat, nm + ' [' + r[2] + '] → ' + (got && got.n)); }   // ΜΟΝΟ το ακριβές λατινικό, χωρίς καμία εξαίρεση
  assert.ok(n > 500);
  /* ίδιο κοινό όνομα, αδελφό λατινικό (ChatGPT 22/12 P1): δικό του είδος, με το λατινικό δίπλα για να ξεχωρίζει από το είδος του SPKB */
  for (const [nm, la] of [['Σκουμπρί', 'Scomber scombrus'], ['Σαφρίδι', 'Trachurus trachurus'], ['Σκορπίνα / Σκορπιός', 'Scorpaena scrofa']]) { const x = id(nm, la); assert.equal(x.e, null, nm); assert.equal(x.key, la.toLowerCase()); assert.equal(x.name, nm.split(' / ')[0] + ' · ' + la); }
  assert.equal(world({ en: true }).AK.advSpId('Lionfish', 'Pterois volitans').name, 'Lionfish · Pterois volitans');
  assert.equal(id('Σκουμπρί', 'Scomber colias').e.n, 'Σκουμπρί'); assert.equal(id('Στήρα', 'Epinephelus costae').name, 'Στήρα');
  /* agents 22/12 + Dinos 18:19 «Ναι»: ΧΩΡΙΣ λατινικό, το όνομα του είδους της Πρόγνωσης κερδίζει (η φόρμα ψαριού γράφει ήδη αυτό το λατινικό για το ίδιο όνομα) */
  for (const nm of ['Σκουμπρί', 'Σαφρίδι', 'Σκορπίνα']) { const x = id(nm, ''); assert.equal(x.e && x.e.n, nm, nm); assert.equal(x.key, nm); assert.equal(x.name, nm); }
  assert.equal(world({ en: true }).AK.advSpId('Lionfish', '').e.l, 'Pterois miles');
  de(KB.flatMap(e => [e.n, e.en]).filter(x => !id(x, '').e), []);
  /* Dinos 18:19: τα είδη-σωσίες ΜΕ λατινικό μένουν χωριστά (καμία λίστα συνωνύμων) */
  for (const la of ['Scomber scombrus', 'Trachurus trachurus', 'Sphyraena viridensis', 'Pterois volitans', 'Epinephelus costae', 'Epinephelus aeneus']) assert.equal(id('ό,τι', la).e, null, la);
  /* λατινικό με συγγραφέα / τρίτη λέξη → οι δύο πρώτες λέξεις */
  assert.equal(id('Καλαμάρι', 'Loligo vulgaris Lamarck').e.n, 'Καλαμάρι'); assert.equal(id('x', 'Todarodes sagittatus (Lamarck, 1798)').key, 'todarodes sagittatus');
  /* «δύο λατινικά» στο πεδίο → καμία περικοπή (ChatGPT / agent 22/12) */
  assert.equal(id('x', 'Sphyraena sphyraena/viridensis').e, null); assert.equal(id('x', 'Scomber colias or scombrus').e, null);
  /* ελεύθερη γραφή εκτός καταλόγου, με το λεξικό της εφαρμογής (spcanon): «Squid», «Sea bass» → είδος της Πρόγνωσης· «grouper» ΠΟΤΕ (Ροφός αυστηρά) */
  { const c = world({ canon: true }).AK.advSpId; assert.equal(c('Squid', '').e.n, 'Καλαμάρι'); assert.equal(c('sea bass', '').e.n, 'Λαβράκι'); assert.equal(c('Octopus', '').e.n, 'Χταπόδι');
    assert.equal(c('Grouper', '').e, null); assert.equal(c('Barracuda', '').e, null); assert.equal(c('Squid (big)', '').e.n, 'Καλαμάρι'); assert.equal(c('grouper', '').e, null); assert.equal(c('Θράψαλο', '').e, null); assert.equal(c('Στήρα', '').e, null); assert.equal(c('κάτι άγνωστο', '').e, null);
    assert.equal(c('Squid', 'Todarodes sagittatus').e, null, 'με λατινικό το όνομα δεν μετρά'); }
  /* και τα 29 του SPKB βρίσκουν τον εαυτό τους με όνομα ΕΛ, EN και λατινικό */
  for (const e of KB) { assert.equal(id('ό,τι να \'ναι', e.l).e, e, e.l); assert.equal(id(e.n, e.l).e, e); }
  assert.doesNotMatch(R('v4/advise.js'), /s\.indexOf\(e\._a\[j\]\)/);
});

test('#4 παράθυρο ωρών: βάρος 1 μοιρασμένο στις ώρες, μισές ώρες, μεσάνυχτα, άκυρο → όπως πριν', () => {
  const P = W.PP, hr = (ms, tz) => new Date(ms + tz * 60000).getUTCHours(), b = (a, e, x) => Object.assign({ date: '2026-11-09', time: a, tz: 120, win: { a, b: e } }, x);
  let p = P.winParts(b('19:00', '21:00'), 0); de(p.map(x => [hr(x.ms, 120), x.wt]), [[19, 0.5], [20, 0.5]]);
  p = P.winParts(b('19:30', '21:00'), 0); de(p.map(x => hr(x.ms, 120)), [19, 20]); assert.ok(Math.abs(p[0].wt - 1 / 3) < 1e-9 && Math.abs(p[1].wt - 2 / 3) < 1e-9);
  p = P.winParts(b('23:00', '01:00'), 0); de(p.map(x => hr(x.ms, 120)), [23, 0]); assert.ok(p[1].ms - p[0].ms === 3600000);
  p = P.winParts(b('20:00', '06:00'), 0); assert.equal(p.length, 10); assert.ok(Math.abs(p.reduce((s, x) => s + x.wt, 0) - 1) < 1e-9);
  for (const bad of [b('19:00', '19:00'), b('06:00', '20:00'), { date: '2026-11-09', time: '19:00', win: { a: '19', b: '21:00' } }, { date: '2026-11-09', time: '19:00' }, { time: '19:00', win: { a: '19:00', b: '21:00' } }]) assert.equal(P.winParts(bad, 120), null);
  /* χωρίς b.tz: η ζώνη της συσκευής */
  de(P.winParts({ date: '2026-11-09', win: { a: '19:00', b: '20:00' } }, 120).map(x => hr(x.ms, 120)), [19]);
});

test('#4 προσωπική πρόγνωση: καταγραφή με παράθυρο 2 ωρών μετρά συνολικά 1 (όχι 2)· χωρίς παράθυρο τίποτα δεν αλλάζει', () => {
  const P = W.PP, t0 = Date.UTC(2026, 10, 9, 15, 0), trip = { id: 't1', startMs: t0, endMs: t0 + 6 * 3600000, lat: 34.7, lon: 33.0, tz: 120 };   // 17:00–23:00 τοπική
  const plain = { date: '2026-11-09', time: '19:00', tz: 120, lat: 34.7, lon: 33.0 }, win = Object.assign({}, plain, { win: { a: '19:00', b: '21:00' } });
  const sum = m => m.factors.moon.reduce((s, x) => s + x.c, 0), A = P.build([trip], [plain], { utcMin: 120 }), Bm = P.build([trip], [win], { utcMin: 120 });
  assert.equal(sum(A), 1); assert.ok(Math.abs(sum(Bm) - 1) < 1e-9); assert.equal(A.C, 1); assert.equal(Bm.C, 1); assert.equal(A.r0, Bm.r0);
  const pr = P.prepare([trip], [win], { utcMin: 120 })[0]; assert.equal(pr.ev.length, 2); de(pr.ev.map(e => e.w), [0.5, 0.5]); assert.equal(pr.bitesAll, 1); assert.equal(pr.catches, 1);
  assert.equal(P.prepare([trip], [plain], { utcMin: 120 })[0].ev[0].w, 1);
  /* χαμένο τσίμπημα με παράθυρο: κι αυτό βάρος 1 */
  const pm = P.prepare([trip], [], { utcMin: 120, misses: [win] })[0]; assert.equal(pm.bitesAll, 1); assert.equal(pm.catches, 0); assert.ok(Math.abs(pm.ev.reduce((s, e) => s + e.w, 0) - 1) < 1e-9);
  assert.match(R('personal.js'), /T\[k\]\[i\]\.c\+=\(e\.w==null\?1:e\.w\)/);
});

test('#3 + #4 στα δεδομένα του Βήματος 0: Καλαμάρι 1 → 0, Ροφός 9 → 5, Στήρα 3 μαζί, Σφυρίδα 2, Θράψαλο «1 καταγραφή (20 τεμ.)»', () => {
  const mk = (species, latin, x) => Object.assign({ id: species + Math.random(), species, latin, date: '2026-10-10', time: '09:00', tz: 180, lat: 34.7, lon: 33 }, x), bites = [];
  for (let i = 0; i < 5; i++) bites.push(mk('Ροφός', 'Epinephelus marginatus'));
  bites.push(mk('Goldblotch grouper', 'Epinephelus costae'), mk('Goldblotch grouper', 'Epinephelus costae'), mk('Στήρα', 'Epinephelus costae'));
  bites.push(mk('White grouper', 'Epinephelus aeneus'), mk('White grouper', 'Epinephelus aeneus'));
  bites.push(mk('European flying squid', 'Todarodes sagittatus', { date: '2026-11-09', time: '19:00', tz: 120, cnt: 20, kg: 20, win: { a: '19:00', b: '21:00' } }));
  const w = world({ bites }), D = w.AK.adv.collect();
  assert.equal(D.by['Καλαμάρι'], undefined); assert.equal(D.by['Ροφός'].n, 5);
  assert.equal(D.by['epinephelus costae'].n, 3); assert.equal(D.by['epinephelus costae'].name, 'Στήρα'); assert.equal(D.by['epinephelus aeneus'].n, 2);
  const th = D.by['todarodes sagittatus']; assert.equal(th.n, 1); assert.equal(th.pcs, 20); assert.equal(th.bites.length, 1);
  de(th.bites[0].parts.map(x => x.wt), [0.5, 0.5]); assert.equal(D.by['Ροφός'].bites[0].parts, null);
  const S = w.AK.adv.species(D, 'todarodes sagittatus', null); assert.equal(S.n, 1); assert.equal(S.pcs, 20); assert.equal(S.name, 'Θράψαλο'); de(Array.from(S.days), []);
  const L = w.AK.adv.speciesList(D).filter(o => o.n); de(L.map(o => o.t + ':' + o.n).sort(), ['Θράψαλο:1', 'Ροφός:5', 'Στήρα:3', 'Σφυρίδα:2'].sort());
  /* EN: η ίδια ομάδα, αγγλικό όνομα */
  assert.equal(world({ bites, en: true }).AK.adv.collect().by['epinephelus costae'].name, 'Goldblotch grouper');
});

/* ---- σειρά ειδών της Πρόγνωσης (πραγματικές συναρτήσεις του forecast-view.js) ---- */
const F = R('v4/forecast-view.js'), M = R('v4/forecast-more.js');
function chips(o) { const now = o.now, FD = class extends Date { constructor(...a) { if (a.length) super(...a); else super(now); } static now() { return now; } };
  const c = { Date: FD, Math, Object, String, window: { SPKB: KB }, ls: { get: (k, d) => k === 'alkyon-advsp' ? (o.cur || '') : d },
    st: { fc: o.nofc ? null : { tz: 120, days: [{ rise: 6 * 60 + 50, set: 16 * 60 + 40 }] } },
    /* δηλωμένη αλλαγή m-dam-fc (27/12): τρόπος της σελίδας = FP()· στη θάλασσα ίδιος με το B.prof */ 
    FP: () => o.prof || 'boat', DM: () => null, current: () => null,
    B: { prof: () => o.prof || 'boat', advSpId: id, store: { raw: () => o.bites || [] } } };
  vm.runInNewContext("var cephSun=null;var CEPH=['loligo vulgaris','sepia officinalis','octopus vulgaris'];" + fn(F, 'cephNow') + fn(F, 'spChipList') + ';this.out=spChipList().map(function(k){return k.n;});', c); return Array.from(c.out); }
const DEC = h => Date.UTC(2026, 11, 22, h - 2, 0), FAGRI = [{ species: 'Φαγκρί', latin: 'Pagrus pagrus' }];

test('#1 Δεκέμβρης, Βάρκα, μεσημέρι: η σημερινή σειρά (το Καλαμάρι κόβεται στα 5)· Στεριά ή σούρουπο/νύχτα: Καλαμάρι + ένα ακόμη κεφαλόποδο μπροστά', () => {
  de(chips({ now: DEC(12), bites: FAGRI }), ['Φαγκρί', 'Συναγρίδα', 'Λαβράκι', 'Τσιπούρα', 'Σκουμπρί']);
  const sh = chips({ now: DEC(12), bites: FAGRI, prof: 'shore' }); de(sh.slice(0, 3), ['Καλαμάρι', 'Σουπιά', 'Φαγκρί']); assert.equal(sh.length, 5); assert.ok(!sh.includes('Χταπόδι'), 'το πολύ 2 κεφαλόποδα μπροστά');
  assert.equal(chips({ now: DEC(19), bites: FAGRI })[0], 'Καλαμάρι');                 // νύχτα
  assert.equal(chips({ now: DEC(16), bites: FAGRI })[0], 'Καλαμάρι');                 // 16:00 ≥ δύση 16:40 − 1 ώρα
  assert.equal(chips({ now: DEC(15), bites: FAGRI })[0], 'Φαγκρί');                   // 15:00: ακόμη μέρα
  assert.equal(chips({ now: DEC(7), bites: FAGRI })[0], 'Καλαμάρι');                  // 07:00 ≤ ανατολή 06:50 + 1 ώρα
  assert.equal(chips({ now: DEC(19), bites: FAGRI, nofc: true })[0], 'Φαγκρί');       // χωρίς πρόγνωση δεν ξέρουμε τη δύση → όπως πριν
  /* το επιλεγμένο είδος μένει πάντα πρώτο· Ιούλιος: σουπιά/χταπόδι εκτός εποχής δεν μπαίνουν μπροστά */
  de(chips({ now: DEC(19), cur: 'Ροφός' }).slice(0, 2), ['Ροφός', 'Καλαμάρι']);
  const jul = chips({ now: Date.UTC(2026, 6, 10, 20, 0), prof: 'shore' }), m = n => KB.find(k => k.n === n).m[6];
  for (const n of ['Καλαμάρι', 'Σουπιά', 'Χταπόδι']) if (m(n) < 2) assert.notEqual(jul[0], n);
});

test('#1 λίμνη: κανένα είδος θάλασσας και χωρίς «Άλλο είδος»· Στήρα στο ημερολόγιο δεν ανεβάζει τον Ροφό', () => {
  de(chips({ now: DEC(19), prof: 'lake' }), []);
  assert.match(F, /if\(!lake\) row\.append\(h\('button',\{type:'button',class:'fcaspc fcaspx'/);
  const st = [1, 2, 3].map(() => ({ species: 'Goldblotch grouper', latin: 'Epinephelus costae' }));
  assert.ok(!chips({ now: Date.UTC(2026, 6, 10, 9, 0), bites: st }).slice(0, 1).includes('Ροφός'));
});

test('#1 φύλλο «Άλλο είδος»: όλα τα είδη του SPKB, ίδιο κλειδί alkyon-advsp, 44 px στο CSS· τίποτα σε Δείκτη / forecast.js', () => {
  assert.match(F, /function spSheet\(\)\{ var KB=window\.SPKB\|\|\[\]/); assert.match(F, /ls\.set\('alkyon-advsp',v\); load\(false\)/);
  assert.match(F, /grp\(T\('Στην εποχή τους τώρα','In season now'\)/); assert.match(F, /grp\(T\('Υπόλοιπα','Others'\)/);
  const C = R('v4/refine.css'); assert.match(C, /\.fcasprow \.fcaspx\{position:sticky;right:0/); assert.match(C, /\.fcasprow\{position:relative\}/); assert.match(R('v4/forecast.css'), /\.fcaspc\{flex:none;min-height:44px/); assert.match(C, /\.fcspr\{[^}]*min-height:52px/);
});

test('#2 «Πότε και πού»: ώρες από τον Δείκτη του είδους που διάλεξες εκεί· όσο φορτώνει ή αν αποτύχει, ποτέ ώρες άλλου είδους', () => {
  assert.match(M, /var X=want===curSp\?\{fc:fc\}:\(B\.fcForSp\?B\.fcForSp\(want,rerender\):\{fc:fc\}\);/);
  assert.match(M, /var R=A\(\)\.species\(D,key,X\.fc\|\|null\);/);
  { const i1 = M.indexOf('if(X.loading)'), i2 = M.indexOf('else if(X.err)'), i3 = M.indexOf('else if(R.days.length)'); assert.ok(i1 > 0 && i2 > i1 && i3 > i2 && i3 - i1 < 900); assert.equal(M.split('dl.forEach').length, 2); assert.match(M, /dl=R\.days\.slice\(\)\.sort\(/); assert.match(M, /class:'mrow mrowc'/); }
  /* ίδιος υπολογισμός και ίδιες παράμετροι με το load() της Πρόγνωσης (χωρίς ens: δεν αλλάζει ώρες ούτε βαθμό) */
  assert.match(F, /PF\.getForecast\(p\.lat,p\.lon,wfFetch\(waveFactor\(p\.lat,p\.lon\)\),\{days:7,sp:sp,chl:chlNow\(p\),thd:thdNow\(p\)\}\)/);
  assert.match(F, /PF\.getForecast\(p\.lat,p\.lon,ff,dm\?\{[^}]*\{n:''\}[^}]*\}:\{days:7,sp:sp,ens:true,chl:chlNow\(p\),thd:thdNow\(p\)\}\)/);
  /* ίδια πύλη θάλασσας με την Πρόγνωση πριν δοθεί η πρόγνωση του είδους (ώρα εκτός ορίων δεν προτείνεται) */
  assert.match(F, /var c=wwC\[k\]; if\(c&&Date\.now\(\)-c\.t<3600e3\)\{ try\{ wvGate\(c\.fc\); \}catch\(e\)\{\} return \{fc:c\.fc\}; \}/);
  /* είδος εκτός SPKB → γενικός Δείκτης, και το γράφει */
  assert.match(M, /want=isKb\?key:''/); assert.match(M, /Χωρίς δικό του Δείκτη · ώρες από τον γενικό \(όλα τα ψάρια\)\./); assert.doesNotMatch(M + F, /T\('[^']*Δείκτ[^']*','[^']*[Ss]core[^']*'\)/, 'στα αγγλικά παντού «Index»');
  /* η μηχανή: με fc είδους δίνει τις ώρες ΕΚΕΙΝΟΥ του fc */
  const day = (date, sc) => ({ date, rise: 410, set: 1000, f: 0.3, hours: Array.from({ length: 24 }, (_, hr) => ({ hr, t: date + 'T' + String(hr).padStart(2, '0') + ':00', safe: true, score: sc(hr) })) });
  const gen = { nowLocal: '2026-12-22T05:00', days: [day('2026-12-22', hr => hr >= 6 && hr <= 7 ? 62 : 40)] }, sq = { nowLocal: '2026-12-22T05:00', days: [day('2026-12-22', hr => hr >= 17 && hr <= 19 ? 71 : 35)] };
  const D = W.AK.adv.collect(), a = W.AK.adv.species(D, 'Καλαμάρι', gen).days[0], b = W.AK.adv.species(D, 'Καλαμάρι', sq).days[0];
  de([a.win.s, a.win.e, a.best], [6, 7, 62]); de([b.win.s, b.win.e, b.best], [17, 19, 71]);
  assert.ok(a.bh >= 6 && a.bh <= 7); assert.ok(b.bh >= 17 && b.bh <= 19);
  { const pk = { nowLocal: '2026-12-22T05:00', days: [day('2026-12-22', hr => hr === 6 ? 80 : hr >= 15 && hr <= 19 ? 74 : 40)] }, r = W.AK.adv.species(D, 'Καλαμάρι', pk).days[0]; de([r.best, r.win.s, r.win.e, r.bh], [80, 6, 6, 6]); }   // το παράθυρο περιέχει την ώρα του καλύτερου βαθμού
  { const tie = { nowLocal: '2026-12-22T05:00', days: [Object.assign(day('2026-12-22', hr => (hr >= 8 && hr <= 9) || (hr >= 20 && hr <= 21) ? 75 : 40), { win: { s: 20, e: 23 } })] }, r = W.AK.adv.species(D, 'Καλαμάρι', tie).days[0]; de([r.best, r.win.s, r.win.e], [75, 20, 21]);
    { const low = { nowLocal: '2026-12-22T05:00', days: [Object.assign(day('2026-12-22', hr => hr === 8 ? 80 : hr >= 20 && hr <= 23 ? 75 : 40), { win: { s: 20, e: 23 }, best: 74 })] }, q = W.AK.adv.species(D, 'Καλαμάρι', low).days[0]; de([q.win.s, q.win.e, q.best, q.peak], [20, 23, 74, 80]); assert.ok(q.bh >= 20 && q.bh <= 23);
      low.days[0].win = { s: 19, e: 23 }; const q2 = W.AK.adv.species(D, 'Καλαμάρι', low).days[0]; de([q2.win.s, q2.win.e, q2.best], [20, 23, 75]); }   // ο αριθμός ανήκει στο παράθυρο: ίδιο παράθυρο με την Πρόγνωση → ο δικός της· αλλιώς ο καλύτερος ωριαίος ΜΕΣΑ του, ποτέ η κορυφή άλλης ώρας
    delete tie.days[0].win; const r2 = W.AK.adv.species(D, 'Καλαμάρι', tie).days[0]; de([r2.win.s, r2.win.e], [8, 9]); }   // ισοβαθμία: το παράθυρο της Πρόγνωσης (d.win) πρώτα· χωρίς αυτό, το πρώτο   // η ώρα του καλύτερου βαθμού μέσα στο παράθυρο (εκεί ανοίγει το πάτημα)
});

test('#2 μνήμη 1 ώρας (ChatGPT P1): αλλαγή τόπου, τρόπου, ορίων ή νέα φόρτωση της Πρόγνωσης → νέος υπολογισμός· η πύλη θάλασσας ξαναμπαίνει σε κάθε ανάγνωση', async () => {
  const i = F.indexOf('var wwC={}, wwBusy={}, wwErr={};'), j = F.indexOf('B.fcForSpRetry='); assert.ok(i > 0 && j > i);
  const calls = [], gates = [], env = { lim: { wind: 14, gust: 24, wave: 0.9 }, prof: 'boat', night: false, place: { id: 'p1', lat: 34.6, lon: 33 }, t: 1 };
  const c = { Date, Promise, window: { SPKB: KB }, B: { prof: () => env.prof, nightStrict: () => env.night }, FP: () => env.prof, DM: () => null, Object, st: { view: 'adv', get place() { return env.place; }, get t() { return env.t; } }, current: () => env.place,
    LIM: () => env.lim, waveFactor: () => 1, wfFetch: () => null, chlNow: () => null, thdNow: () => null, wvGate: fc => gates.push(fc.n),
    PF: { getForecast: (la, lo, f, o) => { calls.push([la, o.sp && o.sp.n]); return Promise.resolve({ n: calls.length, days: [] }); } } };
  vm.runInNewContext(F.slice(i, j) + ';this.f=B.fcForSp;', c);
  const get = async nm => { let r = c.f(nm); if (r.loading) { await new Promise(z => setTimeout(z, 5)); r = c.f(nm); } return r; };
  const a = await get('Καλαμάρι'); assert.equal(a.fc.n, 1); de(calls[0], [34.6, 'Καλαμάρι']);
  assert.equal((await get('Καλαμάρι')).fc.n, 1); assert.equal(calls.length, 1, 'ίδιες συνθήκες → από τη μνήμη'); assert.ok(gates.length >= 2, 'η πύλη εφαρμόζεται σε ΚΑΘΕ ανάγνωση');
  let n = 1;
  for (const ch of [() => { env.lim = { wind: 10, gust: 24, wave: 0.9 }; }, () => { env.lim = { wind: 10, gust: 24, wave: 0.5 }; }, () => { env.night = true; }, () => { env.prof = 'shore'; }, () => { env.place = { id: 'p2', lat: 35, lon: 33 }; }, () => { env.place = { id: 'p2', lat: 35.01, lon: 33 }; }, () => { env.t = 2; }]) {
    ch(); const r = await get('Καλαμάρι'); n++; assert.equal(r.fc.n, n, 'νέος υπολογισμός μετά από αλλαγή #' + (n - 1)); }
  assert.equal((await get('')).fc.n, n + 1); assert.equal(calls[calls.length - 1][1], null, '«Όλα τα ψάρια» → χωρίς είδος');
  /* ανά κλειδί (agents 22/12): Α → Β → Α χωρίς νέα κλήση */
  const k0 = calls.length; await get('Καλαμάρι'); const k1 = calls.length; await get(''); await get('Καλαμάρι'); await get(''); assert.equal(calls.length, k1); assert.ok(k1 - k0 <= 1);
});

test('#2 πάτημα σε μέρα του «Πότε και πού» → η μέρα ανοίγει στην Πρόγνωση με το ΙΔΙΟ είδος (ChatGPT P1)', () => {
  assert.match(M, /var go=function\(r\)\{ return function\(\)\{ var ch=want!==curSp; if\(ch\) B\.ls\.set\('alkyon-advsp',want\); ctx\.open\(r\.date,r\.bh!=null\?r\.bh:\(r\.win\?r\.win\.s:null\)\); if\(ch&&ctx\.reload\) ctx\.reload\(\); \}; \};/);
  assert.match(F, /B\.fcAdv\(page,fc,\{place:p,today:td,open:openDay,reload:function\(\)\{ load\(false\); \}\}\)/);
});

test('κείμενα: «1 ψάρι» (όχι «1 ψάρια»), «1 καταγραφή (20 τεμ.)», όνομα σημείου αντί για συντεταγμένες', () => {
  const i = M.indexOf('var fishTxt='), j = M.indexOf('};', i) + 2, c = {}; vm.runInNewContext('var T=function(a){return a;};' + M.slice(i, j) + 'this.f=fishTxt;', c);
  assert.equal(c.f(1, 1), '1 ψάρι'); assert.equal(c.f(3, 3), '3 ψάρια'); assert.equal(c.f(1, 20), '1 καταγραφή (20 τεμ.)'); assert.equal(c.f(2, 25), '2 καταγραφές (25 τεμ.)'); assert.equal(c.f(1, 0), '1 ψάρι');
  const e = {}; vm.runInNewContext('var T=function(a,b){return b;};' + M.slice(i, j) + 'this.f=fishTxt;', e); assert.equal(e.f(1, 1), '1 fish'); assert.equal(e.f(1, 20), '1 record (20 pcs)');
  assert.match(M, /B\.placeName\?B\.placeName\(\{name:'',lat:z\.lat,lon:z\.lon\}\):''/); assert.doesNotMatch(M, /R\.n\+T\(' δικά σου ψάρια/);
});

test('όρια του branch: Δείκτης, forecast.js, score-*, SPKB και το κλειδί alkyon-advsp δεν αλλάζουν', () => {
  assert.doesNotMatch(R('v4/advise.js'), /PF\.|scoreHour|explainHour/);
  assert.match(F, /function spCfg\(p\)\{ var n=ls\.get\('alkyon-advsp',''\)/); assert.match(M, /B\.ls\.get\('alkyon-ww-sp',null\)/);
  assert.equal(KB.length, 29);
});

test('agents 22/12: παράθυρο έξω από την έξοδο → μετρά μόνο το κομμάτι μέσα στην έξοδο (βάρος 1)· παράθυρο πριν από την έξοδο δεν χάνει την καταγραφή· κάθε καταγραφή σε ΜΙΑ έξοδο', () => {
  const P = W.PP, H = 3600000, hr = (ms, tz) => new Date(ms + tz * 60000).getUTCHours();
  const t0 = Date.UTC(2026, 10, 9, 16, 30), trip = { id: 't1', startMs: t0, endMs: t0 + 1.5 * H, lat: 34.7, lon: 33, tz: 120 };   // 18:30–20:00 τοπική
  const mk = (time, a, b) => ({ date: '2026-11-09', time, tz: 120, lat: 34.7, lon: 33, win: { a, b } });
  /* 19:00–23:00 σε έξοδο έως 20:00: όλο το βάρος στο 19:00–20:00, τίποτα στοιβαγμένο στο τέλος */
  let ev = P.prepare([trip], [mk('19:00', '19:00', '23:00')], { utcMin: 120 })[0].ev; de(ev.map(e => [hr(e.ms, 120), e.w]), [[19, 1]]);
  /* 18:05–19:30, έξοδος από 18:30 (η φόρμα βάζει ώρα = αρχή παραθύρου): πριν χανόταν, τώρα 18:30–19:00 και 19:00–19:30 */
  let pr = P.prepare([trip], [mk('18:05', '18:05', '19:30')], { utcMin: 120 })[0]; assert.equal(pr.catches, 1); assert.equal(pr.bitesAll, 1); de(pr.ev.map(e => [hr(e.ms, 120), e.w]), [[18, 0.5], [19, 0.5]]);
  assert.equal(P.build([trip], [mk('18:05', '18:05', '19:30')], { utcMin: 120 }).C, 1);
  /* παράθυρο εντελώς έξω από κάθε έξοδο → δεν μετρά (όπως πριν) */
  assert.equal(P.prepare([trip], [mk('10:00', '10:00', '12:00')], { utcMin: 120 })[0].catches, 0);
  /* δύο έξοδοι: η καταγραφή πάει σε μία, αυτήν με τη μεγαλύτερη επικάλυψη */
  const tA = { id: 'a', startMs: t0 - 3 * H, endMs: t0 - 1.5 * H, lat: 34.7, lon: 33, tz: 120 }, two = P.prepare([tA, trip], [mk('17:15', '17:15', '19:30')], { utcMin: 120 }); // Α 15:30–17:00, Β 18:30–20:00
  assert.equal(two.reduce((s, x) => s + x.catches, 0), 1); assert.equal(two.find(x => x.id === 't1').catches, 1);
  /* η στιγμή μέσα σε έξοδο κερδίζει (όπως πριν), ακόμη κι αν το παράθυρο πιάνει και άλλη */
  const near = P.prepare([tA, trip], [mk('16:55', '16:55', '19:30')], { utcMin: 120 }); assert.equal(near.find(x => x.id === 'a').catches, 1); assert.equal(near.find(x => x.id === 't1').catches, 0);
  /* στιγμή στην ανοχή της Α (17:05) αλλά παράθυρο κυρίως στη Β → Β (ChatGPT: στιγμή μέσα → επικάλυψη → ανοχή) */
  const tol = P.prepare([tA, trip], [mk('17:05', '17:05', '19:30')], { utcMin: 120 }); assert.equal(tol.find(x => x.id === 't1').catches, 1); assert.equal(tol.find(x => x.id === 'a').catches, 0);
  /* ΜΙΑ έξοδος ανά καταγραφή (ChatGPT P1 + agent P1): δύο έξοδοι με κενό 15′ και καταγραφή στο κενό, με ή χωρίς παράθυρο → σύνολο 1 */
  { const A1 = { id: 'A', startMs: t0 - 2.5 * H, endMs: t0 + 25 * 60000, lat: 34.7, lon: 33, tz: 120 }, B1 = { id: 'B', startMs: t0 + 40 * 60000, endMs: t0 + 3.5 * H, lat: 34.7, lon: 33, tz: 120 };   // Α 16:00–18:55, Β 19:10–22:00
    for (const rec of [mk('19:00', '19:00', '22:00'), { date: '2026-11-09', time: '19:00', tz: 120 }, { date: '2026-11-09', time: '19:04', tz: 120 }]) {
      const pp = P.prepare([A1, B1], [rec], { utcMin: 120 }); assert.equal(pp.reduce((s, x) => s + x.catches, 0), 1); assert.ok(Math.abs(pp.reduce((s, x) => s + x.ev.reduce((q, e) => q + e.w, 0), 0) - 1) < 1e-9);
      const pm = P.prepare([A1, B1], [], { utcMin: 120, misses: [rec] }); assert.equal(pm.reduce((s, x) => s + x.bitesAll, 0), 1); }
    /* με παράθυρο: στην έξοδο που το πιάνει (Β)· χωρίς: στην πιο κοντινή (19:00 → Α στα 5′, 19:04 → Β στα 6′) */
    assert.equal(P.prepare([A1, B1], [mk('19:00', '19:00', '22:00')], { utcMin: 120 })[1].catches, 1); assert.equal(P.prepare([A1, B1], [{ date: '2026-11-09', time: '19:00', tz: 120 }], { utcMin: 120 })[0].catches, 1); assert.equal(P.prepare([A1, B1], [{ date: '2026-11-09', time: '19:04', tz: 120 }], { utcMin: 120 })[1].catches, 1);
    /* επικαλυπτόμενες έξοδοι: πάλι μία */
    const O1 = { id: 'O', startMs: t0, endMs: t0 + 2 * H, lat: 34.7, lon: 33, tz: 120 }; assert.equal(P.prepare([trip, O1], [{ date: '2026-11-09', time: '19:00', tz: 120 }], { utcMin: 120 }).reduce((s, x) => s + x.catches, 0), 1); }
  /* ώρα εκτός 00:00–23:59 → άκυρο παράθυρο */
  assert.equal(P.winParts(mk('19:00', '29:75', '21:00'), 120), null); assert.equal(P.winParts(mk('19:00', '19:00', '24:10'), 120), null);
  /* πλεύση: μετρά η στιγμή της καταγραφής, όχι τα κομμάτια του παραθύρου */
  const long = { id: 'l', startMs: t0, endMs: t0 + 4 * H, lat: 34.7, lon: 33, tz: 120, moving: [[t0 + 0.9 * H, t0 + 1.1 * H]] };   // πλεύση 19:24–19:36, καταγραφή 18:40 με παράθυρο 18:40–20:20
  assert.ok(P.prepare([long], [mk('18:40', '18:40', '20:20')], { utcMin: 120 })[0].mvH > 0.15);
  /* καταγραφή που ήρθε από το παράθυρό της (στιγμή 18:05, έξοδος από 18:30) δεν ακυρώνει την πλεύση της αρχής */
  const out = { id: 'o', startMs: t0, endMs: t0 + 4 * H, lat: 34.7, lon: 33, tz: 120, moving: [[t0, t0 + 0.5 * H]] }, po = P.prepare([out], [mk('18:05', '18:05', '19:30')], { utcMin: 120 })[0];
  assert.equal(po.catches, 1); assert.ok(Math.abs(po.mvH - 0.5) < 1e-9);
});

test('agents 22/12: το advise.js κόβει το παράθυρο στην ίδια έξοδο με το personal.js', () => {
  const t0 = Date.UTC(2026, 10, 9, 16, 0), trip = { id: 't', startMs: t0, endMs: t0 + 2 * 3600000, lat: 34.7, lon: 33, tz: 120 };   // 18:00–20:00
  const rec = { id: 'k', species: 'Καλαμάρι', latin: 'Loligo vulgaris', date: '2026-11-09', time: '19:00', tz: 120, lat: 34.7, lon: 33, win: { a: '19:00', b: '23:00' } };
  const D = world({ bites: [rec], trips: [trip] }).AK.adv.collect(), p = D.by['Καλαμάρι'].bites[0].parts; assert.equal(p.length, 1); assert.equal(p[0].wt, 1);
  assert.equal(world({ bites: [rec] }).AK.adv.collect().by['Καλαμάρι'].bites[0].parts.length, 4);   // χωρίς έξοδο: όλο το παράθυρο, όπως πριν
});
