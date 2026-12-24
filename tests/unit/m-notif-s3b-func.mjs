// m-notif-s3b: πραγματικά μηνύματα από το PF.checkPlaces για το βραδινό «Αύριο» και τη νυχτερινή ειδοποίηση. Τρέχει από το m-notif-s3b.test.mjs.
import { loadNew, fakeMeteo, plain } from './score-load.mjs';
const base = fakeMeteo(+(process.env.SEED || 41));
// calm: {lat -> [dates]} ήρεμη μέρα· storm: πάνω από κάθε όριο· blow: {lat -> [[date, fromHourLocal]]} από εκείνη την ώρα άνεμος 20 kn
function meteo({ calm = {}, storm = {}, blow = {} } = {}) {
  return async (url) => { const u = new URL(String(url)), lat = u.searchParams.get('latitude'); const r = await base(url), j = await r.json(), H = j.hourly;
    const loc = t => new Date(Date.parse(t + ':00Z') + 7200e3).toISOString();
    const each = (dates, f) => H.time.forEach((t, i) => { const l = loc(t); if (dates.includes(l.slice(0, 10))) f(i, +l.slice(11, 13)); });
    for (const k of Object.keys(calm)) if (String(lat).startsWith(k)) each(calm[k], i => { for (const n of Object.keys(H)) { if (/^wind_speed/.test(n)) H[n][i] = 6; if (n === 'wind_gusts_10m') H[n][i] = 9; if (n === 'wave_height') H[n][i] = 0.3; if (n === 'weather_code') H[n][i] = 0; if (/^precipitation/.test(n)) H[n][i] = 0; } });
    for (const k of Object.keys(storm)) if (String(lat).startsWith(k)) each(storm[k], i => { for (const n of Object.keys(H)) { if (/^wind_speed/.test(n)) H[n][i] = 42; if (n === 'wind_gusts_10m') H[n][i] = 58; if (n === 'wave_height') H[n][i] = 3.2; } });
    for (const k of Object.keys(blow)) if (String(lat).startsWith(k)) for (const [d, from] of blow[k]) each([d], (i, hr) => { if (hr >= from) for (const n of Object.keys(H)) { if (/^wind_speed/.test(n)) H[n][i] = 20; if (n === 'wind_gusts_10m') H[n][i] = 24; } });
    return { ok: true, status: 200, json: async () => j, text: async () => JSON.stringify(j) }; };
}
const PL = [{ id: 'a', name: 'Λεμεσός', lat: 34.66, lon: 33.04 }, { id: 'b', name: 'Λάρνακα', lat: 34.91, lon: 33.64 }, { id: 'c', name: 'Παραλίμνι Πρωταράς', lat: 35.03, lon: 34.05 }];
const cfg = o => Object.assign({ places: PL, threshold: 50, pressure: false, turn: false, wind: null, notified: {}, lang: 'el' }, o);
const run = async (now, c, F) => plain(await loadNew({ now, storage: null }).PF.checkPlaces(c, F));
const EVE = /^(🎣|⚠️) (Αύριο|Tomorrow) /, SEAEVE = /^🌊 (Αύριο|Tomorrow) /, vis = s => s.replace(/\uFE0F/g, '').length;
const show = (tag, r, re) => { const m = (r.msgs || []).filter(x => !re || re.test(x.title)); console.log(`\n## ${tag}: ${m.length}`); m.forEach(x => console.log('  TITLE(' + vis(x.title) + '): ' + x.title + '\n  BODY (' + x.body.length + '): ' + x.body + '\n  FULL : ' + x.full.replace(/\n/g, '\n         '))); return m; };
const assert = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const never = m => !/ασφαλ|\bsafe\b/i.test(m.title + m.body + m.full);

let done = 0;
for (const day of ['2026-11-09', '2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13']) {
  const tm = new Date(Date.parse(day + 'T12:00:00Z') + 864e5).toISOString().slice(0, 10), C = { calm: { '34.': [tm], '35.': [tm] } };
  const noon = await run(day + 'T10:00:00Z', cfg({}), meteo(C)); if (!(noon.notified['a:' + tm] && noon.notified['b:' + tm])) continue;
  console.log('\n=========== ' + day + ' → αύριο ' + tm + ' ===========');
  // (1) ήρεμη μέρα, 3 τοποθεσίες, ΕΛ/EN και μονάδες
  for (const [lang, units] of [['el', undefined], ['en', undefined], ['el', { wind: 'kn', wave: 'ft', temp: 'f' }], ['en', { wind: 'kmh' }]]) {
    const e = await run(day + 'T17:30:00Z', cfg({ lang, units, notified: noon.notified }), meteo(C)), m = show(`(1) 19:30 ${lang} ${units ? JSON.stringify(units) : 'default'}`, e, EVE);
    assert(m.length === 1, 'ΕΝΑ βραδινό μήνυμα για όλες τις τοποθεσίες'); if (!m.length) continue;
    assert(/^🎣 /.test(m[0].title) && vis(m[0].title) <= 40 && m[0].body.length <= 110, 'τίτλος ως 40, σώμα ως 110');
    assert(/μέσα στα όριά σου|within your limits/.test(m[0].body) && never(m[0]), '«μέσα στα όριά σου», ποτέ «ασφαλές»');
    assert(/:eve:/.test(m[0].key) && e.notified['dg:' + tm] === 1, 'κλειδί με :eve: (ο server δεν στέλνει και «🌙») και σημάδι βραδιού');
    assert(!(e.msgs || []).some(x => /Αύριο καλή μέρα|Good day tomorrow/.test(x.title)), 'το παλιό «Αύριο καλή μέρα» δεν φεύγει πια');
    const e2 = await run(day + 'T19:30:00Z', cfg({ lang, units, notified: e.notified }), meteo(C));
    assert((e2.msgs || []).filter(x => EVE.test(x.title)).length === 0, 'όχι δεύτερο στις 21:30');
  }
  // (2) όριο που περνιέται νωρίς: άνεμος 20 kn από τις 11:00 τοπική, μόνο στη Λεμεσό και μόνη τοποθεσία
  for (const lang of ['el', 'en']) {
    const B = { calm: C.calm, blow: { '34.66': [[tm, 11]] } }, n2 = await run(day + 'T10:00:00Z', cfg({ lang, places: PL.slice(0, 1) }), meteo(B));
    if (!n2.notified['a:' + tm]) { console.log('(2) δεν στήνεται με αυτή τη μέρα'); continue; }
    const e = await run(day + 'T17:30:00Z', cfg({ lang, places: PL.slice(0, 1), notified: n2.notified }), meteo(B)), m = show(`(2) 19:30 ${lang}, άνεμος από 11:00`, e, EVE), w = (e.items || []).find(i => i.type === 'goodeve');
    if (!m.length) { console.log('(2) κανένα βραδινό'); continue; }
    if (w && w.win.e < 11 && (11 - w.win.s) >= 3) { assert(/^⚠️ /.test(m[0].title) && /πάνω από το όριό σου \(\d+ kn\)|above your limit \(\d+ kn\)/.test(m[0].body), 'προειδοποίηση με το όριο ακριβώς σε kn'); assert(!/μέσα στα όριά σου|within your limits/.test(m[0].body), 'όχι «μέσα στα όριά σου» όταν περνιέται όριο'); assert(vis(m[0].title) <= 40 && m[0].body.length <= 110 && never(m[0]), 'μήκη και λέξεις'); done |= 2; }
    else console.log('(2) το καλό διάστημα ' + (w ? w.win.s + '–' + w.win.e : '-') + ' δεν δίνει την περίπτωση');
  }
  // (3) «Καλή θάλασσα»: ίδιο σχήμα
  for (const lang of ['el', 'en']) {
    const n3 = await run(day + 'T10:00:00Z', cfg({ lang, gd: { m: 'sea' }, places: PL.slice(0, 2) }), meteo(C)); if (!n3.notified['a:sea:' + tm]) continue;
    const e = await run(day + 'T17:30:00Z', cfg({ lang, gd: { m: 'sea' }, places: PL.slice(0, 2), notified: n3.notified }), meteo(C)), m = show(`(3) θάλασσα 19:30 ${lang}`, e, SEAEVE);
    assert(m.length === 1 && vis(m[0].title) <= 40 && m[0].body.length <= 110 && never(m[0]), 'ένα «🌊 Αύριο», μήκη και λέξεις'); if (m.length) assert(/^(Θάλασσα μέσα στα όριά σου|Sea within your limits) \d\d:00–\d\d:00: /.test(m[0].body) && /ριπές έως|gusts up to/.test(m[0].body), 'σώμα: ώρες, άνεμος, ριπές, κύμα'); done |= 4;
  }
  // (4) νέα καλή μέρα για αύριο που βρίσκεται πρώτη φορά μετά τις 19:00: μόνο το βραδινό
  { const e = await run(day + 'T17:30:00Z', cfg({}), meteo(C)), m = show('(4) 19:30 με άδεια κατάσταση', e, EVE);
    assert(m.length === 1, 'φεύγει ως βραδινό'); assert(!(e.msgs || []).some(x => /για ψάρεμα/.test(x.title) && x.full.indexOf(' ' + tm.slice(8) + '/' + tm.slice(5, 7)) >= 0), 'και όχι και ως «Καλή μέρα για ψάρεμα»');
    assert(e.notified['a:' + tm] === 1, 'η μέρα σημειώνεται ως ανακοινωμένη (ώστε να ισχύει το «Άλλαξε η πρόγνωση»)');
    // (5) το βραδινό δεν εμποδίζει το «Άλλαξε η πρόγνωση»· νύχτα 01:00
    const S = { storm: { '34.': [tm], '35.': [tm] } }, at = tm + 'T23:00:00Z'.replace(tm, ''), nowN = day + 'T23:00:00Z';
    const n0 = await run(nowN, cfg({ notified: e.notified, onlyPlans: true }), meteo(S)); assert((n0.msgs || []).length === 0, '(5) ησυχία χωρίς την επιλογή: τίποτα τη νύχτα');
    const n1 = await run(nowN, cfg({ notified: e.notified, onlyNight: true }), meteo(S)), mm = show('(5) 01:00 με την επιλογή, η αυριανή βγαίνει πάνω από τα όρια', n1);
    assert(mm.length === 1 && /^⚠️ (Άλλαξε η πρόγνωση)/.test(mm[0].title) && /πάνω από τα όριά σου/.test(mm[0].body) && never(mm[0]), 'ΜΟΝΟ ένα «Άλλαξε η πρόγνωση: πάνω από τα όριά σου»');
    const n2 = await run(day + 'T23:30:00Z', cfg({ notified: n1.notified, onlyNight: true }), meteo(S)); assert((n2.msgs || []).length === 0, 'δεν ξαναστέλνεται');
    // νύχτα με ίδια πρόγνωση: τίποτα, και η κατάσταση μένει ακριβώς ίδια (καμία μέρα δεν «καίγεται» χωρίς μήνυμα)
    const q = await run(nowN, cfg({ notified: noon.notified, onlyNight: true }), meteo(C)); assert((q.msgs || []).length === 0 && JSON.stringify(q.notified) === JSON.stringify(noon.notified), 'ήρεμη νύχτα: κανένα μήνυμα και η κατάσταση ανέγγιχτη');
    // νέα καλή μέρα που φαίνεται τη νύχτα δεν ανακοινώνεται τη νύχτα ούτε χάνεται: βγαίνει το πρωί
    const q2 = await run(nowN, cfg({ notified: {}, onlyNight: true }), meteo(C)); assert((q2.msgs || []).length === 0 && Object.keys(q2.notified).length === 0, 'νέα καλή μέρα τη νύχτα: σιωπή, χωρίς σημάδι');
    // έλεγχος agent (P1): 23:30 τοπική, ήρεμα, με ανακοινωμένη ΣΗΜΕΡΙΝΗ μέρα: η μέρα απλώς τελείωσε, όχι «πάνω από τα όρια»
    { const st = Object.assign({}, noon.notified, { ['a:' + day]: 1, ['b:' + day]: 1 }), z = await run(day + 'T21:30:00Z', cfg({ notified: st, onlyNight: true }), meteo(C)); assert((z.msgs || []).length === 0 && JSON.stringify(z.notified) === JSON.stringify(st), '23:30 ήρεμα με ανακοινωμένη σημερινή: κανένα ψεύτικο «Άλλαξε η πρόγνωση»'); }
    // έλεγχος agent (P2): το βραδινό έφυγε 19:30 μόνο για μία τοποθεσία· στις 21:30 οι άλλες δεν σημειώνονται χωρίς μήνυμα
    { const e1 = await run(day + 'T17:30:00Z', cfg({ places: PL.slice(0, 1), notified: noon.notified }), meteo(C)), e2 = await run(day + 'T19:30:00Z', cfg({ notified: e1.notified }), meteo(C));
      assert(e1.notified['dg:' + tm] === 1 && (e2.msgs || []).filter(x => EVE.test(x.title)).length === 0 && !e2.notified['b:eve:' + tm] && !(e2.items || []).some(i => i.type === 'goodeve'), 'δεύτερος έλεγχος το ίδιο βράδυ: ούτε μήνυμα ούτε σήμανση'); }
    done |= 1; }
  if ((done & 5) === 5) break;
}
assert((done & 1) === 1, 'στήθηκε το βασικό σενάριο'); assert((done & 4) === 4, 'στήθηκε το σενάριο θάλασσας'); console.log('σενάριο ⚠️: ' + ((done & 2) ? 'στήθηκε' : 'ΔΕΝ στήθηκε με αυτά τα δεδομένα'));
