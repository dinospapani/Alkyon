// m-notif-miss: πραγματικά μηνύματα από το PF.checkPlaces όταν λείπει κύμα, ριπές, κωδικός καιρού ή ώρες. Τρέχει από το m-notif-miss.test.mjs.
import { loadNew, fakeMeteo, plain } from './score-load.mjs';
const base = fakeMeteo(+(process.env.SEED || 41));
// calm: [dates] ήρεμες· miss: {wave|gust|code|wind: true} σε όλες τις ώρες, ή {dates:[..]} μόνο σε αυτές· blow: [[date, fromHour]] άνεμος 30 kn από εκείνη την ώρα
function meteo({ calm = [], miss = {}, only = null, blow = [] } = {}) {
  return async (url) => { const r = await base(url), j = await r.json(), H = j.hourly; const loc = t => new Date(Date.parse(t + ':00Z') + 7200e3).toISOString();
    H.time.forEach((t, i) => { const l = loc(t), dt = l.slice(0, 10), hr = +l.slice(11, 13);
      if (calm.includes(dt)) for (const n of Object.keys(H)) { if (/^wind_speed/.test(n)) H[n][i] = 6; if (n === 'wind_gusts_10m') H[n][i] = 9; if (n === 'wave_height') H[n][i] = 0.3; if (n === 'weather_code') H[n][i] = 0; if (/^precipitation/.test(n)) H[n][i] = 0; }
      for (const [d, from] of blow) if (dt === d && hr >= from) for (const n of Object.keys(H)) { if (/^wind_speed/.test(n)) H[n][i] = 30; if (n === 'wind_gusts_10m') H[n][i] = 36; }
      if (!only || only.includes(dt)) for (const n of Object.keys(H)) { if (miss.wave && /wave|swell/.test(n)) H[n][i] = null; if (miss.gust && n === 'wind_gusts_10m') H[n][i] = null; if (miss.code && n === 'weather_code') H[n][i] = null; if (miss.wind && /^wind_speed/.test(n)) H[n][i] = null; } });
    return { ok: true, status: 200, json: async () => j, text: async () => JSON.stringify(j) }; };
}
const PL = [{ id: 'a', name: 'Λεμεσός', lat: 34.66, lon: 33.04 }, { id: 'b', name: 'Λάρνακα', lat: 34.91, lon: 33.64 }];
const cfg = o => Object.assign({ places: PL.slice(0, 1), threshold: 50, pressure: false, turn: false, wind: null, notified: {}, lang: 'el' }, o);
const run = async (now, c, F) => plain(await loadNew({ now, storage: null }).PF.checkPlaces(c, F));
const vis = s => s.replace(/\uFE0F/g, '').length, UNK = /^⚠️ (Αύριο|Σήμερα|Tomorrow|Today) /, FISH = /^🎣 /;
const show = (tag, r) => { console.log(`\n## ${tag}: ${(r.msgs || []).length}`); (r.msgs || []).forEach(x => console.log('  TITLE(' + vis(x.title) + '): ' + x.title + '\n  BODY (' + x.body.length + '): ' + x.body + '\n  FULL : ' + x.full.replace(/\n/g, '\n         '))); return r.msgs || []; };
const assert = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const never = m => !/ασφαλ|\bsafe\b/i.test(m.title + m.body + m.full), lim = m => /μέσα στα όριά σου:|within your limits:/i.test(m.body);
const day = '2026-11-10', tm = '2026-11-11', at = h => day + 'T' + String(h - 2).padStart(2, '0') + ':30:00Z', at2 = h => tm + 'T' + String(h - 2).padStart(2, '0') + ':30:00Z';
const C = { calm: [tm] };

// (0) όλα γνωστά: τίποτα δεν αλλάζει
{ const n = await run(at(12), cfg({}), meteo(C)), e = await run(at(19), cfg({ notified: n.notified }), meteo(C)), m = show('(0) όλα γνωστά 19:30', e);
  assert(n.notified['a:' + tm] === 1 && n.tmrGood && n.tmrGood.date === tm, 'η αυριανή ανακοινώνεται το μεσημέρι και μπαίνει στο tmrGood');
  assert(m.length === 1 && FISH.test(m[0].title) && lim(m[0]), 'βραδινό 🎣 «μέσα στα όριά σου»'); assert(!n.unk && !e.unk, 'κανένα res.unk'); }

// (1) λείπει από την αρχή: καμία ανακοίνωση, από κανένα κανάλι
for (const k of ['wave', 'gust', 'code']) { const F = meteo({ calm: [tm], miss: { [k]: true }, only: [tm] });
  const n = await run(at(12), cfg({}), F), e = await run(at(19), cfg({ notified: n.notified }), F), e2 = await run(at(20), cfg({ notified: e.notified }), F);
  show('(1) λείπει ' + k + ' στην αυριανή, 12:30', n); show('(1) 19:30', e);
  assert(!n.notified['a:' + tm] && !e.notified['a:' + tm], k + ': η αυριανή ΔΕΝ ανακοινώνεται');
  assert(!(n.tmrGood && n.tmrGood.date === tm) && !(e.tmrGood && e.tmrGood.date === tm) && !(n.nextGood && n.nextGood.date === tm) && !(n.wkGood && n.wkGood.date === tm), k + ': ούτε στα tmrGood / nextGood / wkGood (🌙, πρωινό, Πέμπτης του server)');
  assert(![n, e, e2].some(r => (r.msgs || []).some(x => (x.t === tm && FISH.test(x.title)) || UNK.test(x.title))), k + ': κανένα 🎣 για αύριο και κανένα ⚠️ (δεν είχε ανακοινωθεί)');
  assert(n.unk && n.unk.some(x => x.date === tm && x.miss.includes(k)), k + ': γράφεται στο res.unk'); }

// flaky: μόνο το ΠΡΩΤΟ αίτημα κύματος γυρίζει χωρίς κύμα (timeout του παρόχου)· το δεύτερο, μέσα στον ίδιο έλεγχο, το φέρνει
function flaky(o) { const bad = meteo(Object.assign({}, o, { miss: { wave: true } })), ok = meteo(o); let n = 0; return async (url) => (/marine-api/.test(String(url)) && n++ === 0) ? bad(url) : ok(url); }
// (2) ανακοινωμένη που χάνει τα στοιχεία της το βράδυ: δεύτερη λήψη μέσα στον ίδιο έλεγχο, ΕΝΑ ⚠️, όχι δεύτερο
for (const [k, lang] of [['wave', 'el'], ['wave', 'en'], ['gust', 'el'], ['gust', 'en'], ['code', 'el'], ['code', 'en'], ['wave gust', 'el'], ['wave gust', 'en'], ['wave gust code', 'el']]) {
  const ms = {}; k.split(' ').forEach(x => { ms[x] = true; }); const F = meteo({ calm: [tm], miss: ms, only: [tm] });
  const n = await run(at(12), cfg({ lang }), meteo(C)); const e19 = await run(at(19), cfg({ lang, notified: n.notified }), F), e22 = await run(at(22), cfg({ lang, notified: e19.notified }), F);
  const m = show('(2) ' + k + ' ' + lang + ' 19:30', e19).filter(x => UNK.test(x.title));
  assert(m.length === 1 && (e19.msgs || []).length === 1, k + ' ' + lang + ': 19:30 ΕΝΑ ⚠️, κανένα 🎣'); if (!m.length) continue;
  assert(vis(m[0].title) <= 40 && m[0].body.length <= 110, 'τίτλος ως 40, σώμα ως 110 (' + vis(m[0].title) + ', ' + m[0].body.length + ')');
  assert(never(m[0]) && !/Bft|\d m\b|kn\b/.test(m[0].body), 'ποτέ «ασφαλές», καμία τιμή δίπλα στο «δεν ξέρουμε»');
  if (lang === 'en' && k === 'wave') assert(/wave data is now missing/.test(m[0].body), '«wave data is now missing», όχι «waves are missing»');
  assert((e22.msgs || []).length === 0, '22:30 (επόμενος έλεγχος του server, 3 ώρες μετά) όχι δεύτερο'); assert(!e19.notified['dg:' + tm] && e19.notified['a:du:' + tm] === 1, 'δικό του κλειδί, δεν πιάνει το dg:');
}
// (3) timeout μόνο στην πρώτη λήψη: κανένα ⚠️, το κανονικό «Αύριο» φεύγει στον ίδιο έλεγχο με τα φρέσκα στοιχεία
{ const n = await run(at(12), cfg({}), meteo(C)), e19 = await run(at(19), cfg({ notified: n.notified }), flaky(C)), m = show('(3) timeout στην πρώτη λήψη', e19);
  assert(m.length === 1 && FISH.test(m[0].title) && lim(m[0]) && /κύμα 0,3 m/.test(m[0].body), 'κανένα ⚠️· 🎣 με το κύμα γραμμένο'); assert(!e19.notified['a:du:' + tm], 'δεν σημειώθηκε ⚠️'); }
// (3γ) timeout στην πρώτη λήψη και τα φρέσκα στοιχεία βγαίνουν πάνω από τα όρια: «Άλλαξε η πρόγνωση» στον ίδιο έλεγχο
{ const n = await run(at(12), cfg({}), meteo(C)), e19 = await run(at(19), cfg({ notified: n.notified }), flaky({ calm: [tm], blow: [[tm, 0]] })), m = show('(3γ) φρέσκα πάνω από τα όρια', e19);
  assert(m.length === 1 && /Άλλαξε η πρόγνωση/.test(m[0].title) && /πάνω από τα όριά σου/.test(m[0].body), 'φεύγει «πάνω από τα όριά σου», όχι σιωπή'); }
// (3β) νέα μέρα με timeout στην πρώτη λήψη: απλώς δεν ανακοινώνεται τώρα (καμία δεύτερη λήψη για μέρες που δεν έχουν ειπωθεί)
{ const n = await run(at(12), cfg({}), flaky(C)); assert(!n.notified['a:' + tm] && (n.unk || []).some(x => x.date === tm), 'δεν ανακοινώνεται, γράφεται στο res.unk'); }
// (4) το 🎣 έφυγε στις 19:30 και μετά χάθηκαν τα στοιχεία: ⚠️ στον επόμενο έλεγχο
{ const F = meteo({ calm: [tm], miss: { wave: true } }), n = await run(at(12), cfg({}), meteo(C)), e19 = await run(at(19), cfg({ notified: n.notified }), meteo(C)), e22 = await run(at(22), cfg({ notified: e19.notified }), F);
  show('(4) 22:30', e22); assert((e19.msgs || []).length === 1 && FISH.test(e19.msgs[0].title) && (e22.msgs || []).filter(x => UNK.test(x.title)).length === 1, '🎣 19:30, ⚠️ 22:30'); }
// (5) γνωστή υπέρβαση πρώτα: λείπει το κύμα ΚΑΙ άνεμος 30 kn όλη μέρα → «πάνω από τα όριά σου», όχι «δεν ξέρουμε»
{ const F = meteo({ calm: [tm], miss: { wave: true }, blow: [[tm, 0]] }), n = await run(at(12), cfg({}), meteo(C)), e = await run(at(19), cfg({ notified: n.notified }), F), e2 = await run(at(22), cfg({ notified: e.notified }), F), m = show('(5) υπέρβαση + άγνωστο', e);
  assert(m.length === 1 && /Άλλαξε η πρόγνωση/.test(m[0].title) && /πάνω από τα όριά σου/.test(m[0].body), 'φεύγει «Άλλαξε η πρόγνωση … πάνω από τα όριά σου»'); assert(!(e2.msgs || []).some(x => UNK.test(x.title)), 'και μετά κανένα ⚠️ «δεν ξέρουμε»'); }
// (6) δύο τοποθεσίες: ΕΝΑ ⚠️ με «και 1 ακόμη»
{ const F = meteo({ calm: [tm], miss: { gust: true }, only: [tm] }), c = o => cfg(Object.assign({ places: PL }, o)), n = await run(at(12), c({}), meteo(C)), e19 = await run(at(19), c({ notified: n.notified }), F), m = show('(6) δύο τοποθεσίες', e19).filter(x => UNK.test(x.title));
  assert(m.length === 1 && /και 1 ακόμη/.test(m[0].title) && /Λάρνακα/.test(m[0].full) && /Λεμεσός/.test(m[0].full), 'ένα μήνυμα, και τα δύο ονόματα στο πλήρες κείμενο'); }
// (7) ίδια μέρα: χάθηκαν μέσα στη νύχτα. Με το διάστημα που ΑΝΑΚΟΙΝΩΘΗΚΕ, από 2 ώρες πριν ως το τέλος του
{ const F = meteo({ calm: [tm], miss: { wave: true } }), n = await run(at(12), cfg({}), meteo(C)), e = await run(at(19), cfg({ notified: n.notified }), meteo(C)); const w = n.tmrGood.win;
  console.log('\n   διάστημα αυριανής: ' + w.s + '–' + w.e); assert(e.notified['a:w:' + tm] === w.s + '-' + w.e, 'το διάστημα που ανακοινώθηκε κρατιέται στην κατάσταση');
  const h1 = Math.max(2, w.s - 1), early = await run(at2(Math.max(2, w.s - 3)), cfg({ notified: e.notified }), F), m1 = await run(at2(h1), cfg({ notified: e.notified }), F), mm = show('(7) ίδια μέρα ' + h1 + ':30', m1).filter(x => UNK.test(x.title));
  assert(!(early.msgs || []).some(x => UNK.test(x.title)), 'πάνω από 2 ώρες πριν: τίποτα'); assert(mm.length === 1 && /^⚠️ Σήμερα /.test(mm[0].title), '1 ώρα πριν από την αρχή: ⚠️ «Σήμερα»');
  const m2 = await run(at2(h1 + 1), cfg({ notified: m1.notified }), F); assert(!(m2.msgs || []).some(x => UNK.test(x.title)), 'όχι δεύτερο');
  const fl = await run(at2(h1), cfg({ notified: e.notified }), flaky(C)); assert(!(fl.msgs || []).some(x => UNK.test(x.title)), 'timeout μόνο στην πρώτη λήψη: κανένα ⚠️');
  const nn = await run(at2(h1), cfg({ notified: e.notified, onlyNight: true }), F); assert((nn.msgs || []).filter(x => UNK.test(x.title)).length === 1 && nn.notified['a:du:' + tm] === 1 && (nn.msgs || []).length === 1, 'onlyNight (νυχτερινή επιλογή): το ⚠️ περνά και σημειώνεται, τίποτα άλλο');
  // έλεγχος agent (P1): μετά το τέλος του ανακοινωμένου διαστήματος κανένα ⚠️ (η σημερινή d.win μετρά μόνο τις ώρες που απομένουν)
  const l1 = await run(at2(15), cfg({ notified: e.notified }), F), l2 = await run(at2(18), cfg({ notified: l1.notified }), F);
  assert(![l1, l2].some(r => (r.msgs || []).some(x => UNK.test(x.title))), 'απόγευμα, το διάστημα πέρασε: κανένα ⚠️ «Σήμερα»');
  const old = Object.assign({}, e.notified); delete old['a:w:' + tm]; const o2 = await run(at2(h1), cfg({ notified: old }), F); assert(!(o2.msgs || []).some(x => UNK.test(x.title)), 'χωρίς αποθηκευμένο διάστημα (ανακοίνωση πριν από αυτή την έκδοση): τίποτα'); }
// (7γ) γνωστή υπέρβαση μετά το διάστημα + κύμα που λείπει ΜΟΝΟ εκεί → το ⚠️ της υπέρβασης, όχι «δεν ξέρουμε»
{ const n = await run(at(12), cfg({}), meteo(C)), w = n.tmrGood.win, base3 = meteo({ calm: [tm], blow: [[tm, w.e + 1]] });
  const F = async (url) => { const r = await base3(url), j = await r.json(), H = j.hourly; H.time.forEach((t, i) => { const l = new Date(Date.parse(t + ':00Z') + 7200e3).toISOString(); if (l.slice(0, 10) === tm && +l.slice(11, 13) > w.e) for (const k of Object.keys(H)) if (/wave|swell/.test(k)) H[k][i] = null; }); return { ok: true, status: 200, json: async () => j, text: async () => JSON.stringify(j) }; };
  const e1 = await run(at(19), cfg({ notified: n.notified }), F), m = show('(7γ) υπέρβαση αμέσως μετά το διάστημα', e1);
  assert(m.length === 1 && /^⚠️ /.test(m[0].title) && /πάνω από (το όριό|τα όριά) σου/.test(m[0].body) && !/Δεν ξέρουμε/.test(m[0].body), 'φεύγει το ⚠️ της γνωστής υπέρβασης, όχι «δεν ξέρουμε»'); }
// (8) γλυκό νερό: προφίλ λίμνης και σημείο fw δεν ζητούν κύμα· σημείο θάλασσας ζητά
{ const F = meteo({ calm: [tm], miss: { wave: true } });
  const a = await run(at(12), cfg({ prof: 'lake' }), F), b = await run(at(12), cfg({ places: [Object.assign({ fw: 1 }, PL[0])] }), F), c = await run(at(12), cfg({}), F);
  assert(a.notified['a:' + tm] === 1, 'προφίλ λίμνης: ανακοινώνεται χωρίς κύμα'); assert(b.notified['a:' + tm] === 1, 'σημείο fw: ανακοινώνεται χωρίς κύμα'); assert(!c.notified['a:' + tm], 'σημείο θάλασσας: όχι'); }
// (9) πλάνο
{ const P1 = [{ name: 'Λεμεσός', lat: 34.66, lon: 33.04, date: tm }], c = o => cfg(Object.assign({ places: [], plans: P1, onlyPlans: true }, o)), F = meteo({ calm: [tm], miss: { wave: true } });
  const ok = await run(at(19), c({}), meteo(C)); show('(9) πλάνο γνωστό 19:30', ok); assert((ok.msgs || []).some(x => /^📅/.test(x.title)), 'γνωστό: «📅 Αύριο βγαίνεις»');
  const e19 = await run(at(19), c({}), F), e22 = await run(at(22), c({ notified: e19.notified }), F), m = show('(9) πλάνο άγνωστο 19:30', e19);
  assert(m.length === 1 && /^⚠️ Το πλάνο σου/.test(m[0].title) && /Δεν ξέρουμε/.test(m[0].body) && m[0].body.length <= 110 && (e22.msgs || []).length === 0, 'άγνωστο: ΕΝΑ ⚠️ αντί για 📅');
  const fl = await run(at(19), c({}), flaky(C)); assert((fl.msgs || []).length === 1 && /^📅/.test(fl.msgs[0].title), 'timeout μόνο στην πρώτη λήψη: φεύγει το 📅');
  const w = ok.items.find(i => i.type === 'planeve').d.win, am = await run(at2(w.s - 1).replace(':30:', ':10:'), c({}), F), ma = show('(9) πλάνο πρωί', am); assert(ma.length === 1 && /^⚠️/.test(ma[0].title) && !ma.some(x => /^⏰/.test(x.title)), 'πρωί: ⚠️ αντί για «⏰ Ώρα να ξεκινήσεις»');
  const dam = await run(at(19), c({ places: [{ id: 'd', name: 'Φράγμα', lat: 34.66, lon: 33.04, fw: 1, watch: false }] }), F); assert((dam.msgs || []).some(x => /^📅/.test(x.title)), 'πλάνο πάνω σε σημείο γλυκού νερού: 📅 χωρίς κύμα'); }
// (10) ώρες που λείπουν ολόκληρες αμέσως μετά το διάστημα (χωρίς άνεμο η ώρα πετιέται): το διάστημα + 2 ώρες τις ακουμπά → δεν ανακοινώνεται
{ const base2 = meteo(C), F = async (url) => { const r = await base2(url), j = await r.json(), H = j.hourly; H.time.forEach((t, i) => { const l = new Date(Date.parse(t + ':00Z') + 7200e3).toISOString(); if (l.slice(0, 10) === tm && +l.slice(11, 13) >= 8) for (const n of Object.keys(H)) if (/^wind_speed/.test(n)) H[n][i] = null; }); return { ok: true, status: 200, json: async () => j, text: async () => JSON.stringify(j) }; };
  const n = await run(at(12), cfg({}), F), it = (n.items || []).find(i => i.key === 'a:' + tm); console.log('\n   (10) ' + JSON.stringify(n.unk || null) + ' ' + JSON.stringify(it && it.win));
  assert(!it || it.win.e + 2 < 8, 'διάστημα που ακουμπά ώρες που λείπουν δεν ανακοινώνεται'); }
// (11) legacy: τίποτα δεν αλλάζει
{ const F = meteo({ calm: [tm], miss: { wave: true } }), a = await run(at(12), cfg({ legacy: true }), F); assert(!a.unk, 'legacy: κανένα res.unk'); }
console.log('\nDONE');
