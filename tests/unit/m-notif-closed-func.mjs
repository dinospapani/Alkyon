// m-notif-closed (Μ4.23): πραγματικά μηνύματα από το PF.checkPlaces με στόχο κλειστό / απαγορευμένο είδος, όπως τα βγάζει ο server (χωρίς window.AK). Τρέχει από το m-notif-closed.test.mjs.
import { loadNew, fakeMeteo, plain } from './score-load.mjs';
const base = fakeMeteo(+(process.env.SEED || 41));
const ISO = /^\d{4}-\d\d-\d\d/;
const shiftS = (s, days) => { const m = /^(\d{4}-\d\d-\d\d)(.*)$/.exec(s); return new Date(Date.parse(m[1] + 'T12:00:00Z') + days * 864e5).toISOString().slice(0, 10) + m[2]; };
// τα δοκιμαστικά δεδομένα καιρού είναι του Νοεμβρίου 2026· shift = τα ίδια δεδομένα σε άλλη ημερομηνία (π.χ. Ιανουάριος / Αύγουστος 2027)
function meteo({ shift = 0, calm = [], storm = [], stormCode = [] } = {}) {
  return async (url) => { const r = await base(url), j = await r.json();
    const walk = o => { if (Array.isArray(o)) { for (let i = 0; i < o.length; i++) { if (typeof o[i] === 'string' && ISO.test(o[i])) o[i] = shiftS(o[i], shift); else if (o[i] && typeof o[i] === 'object') walk(o[i]); } } else if (o && typeof o === 'object') for (const k of Object.keys(o)) { if (typeof o[k] === 'string' && ISO.test(o[k])) o[k] = shiftS(o[k], shift); else walk(o[k]); } };
    if (shift) walk(j);
    const H = j.hourly; if (H && H.time) { const loc = t => new Date(Date.parse(t + ':00Z') + 7200e3).toISOString().slice(0, 10);
      H.time.forEach((t, i) => { const d = loc(t);
        if (calm.includes(d)) for (const n of Object.keys(H)) { if (/^wind_speed/.test(n)) H[n][i] = 6; if (n === 'wind_gusts_10m') H[n][i] = 9; if (n === 'wave_height') H[n][i] = 0.3; if (n === 'weather_code') H[n][i] = 0; if (/^precipitation/.test(n)) H[n][i] = 0; }
        if (storm.includes(d)) for (const n of Object.keys(H)) { if (/^wind_speed/.test(n)) H[n][i] = 42; if (n === 'wind_gusts_10m') H[n][i] = 58; if (n === 'wave_height') H[n][i] = 3.2; }
        if (stormCode.includes(d) && +t.slice(11, 13) === 1 && H.weather_code) H.weather_code[i] = 95; }); }
    return { ok: true, status: 200, json: async () => j, text: async () => JSON.stringify(j) }; };
}
const DOL = { n: 'Κυνηγός', l: 'Coryphaena hippurus' }, XIF = { n: 'Ξιφίας', l: 'Xiphias gladius' }, SQ = { n: 'Καλαμάρι', l: 'Loligo vulgaris' };
const LIM = { id: 'a', name: 'Λεμεσός', lat: 34.66, lon: 33.04 }, OUT = { id: 'o', name: 'Ανοιχτά', lat: 33.9, lon: 33.04 };
const cfg = o => Object.assign({ places: [LIM], threshold: 50, pressure: false, turn: false, wind: null, notified: {}, lang: 'el' }, o);
const run = async (now, c, F) => { const E = loadNew({ now, storage: null }); return { r: plain(await E.PF.checkPlaces(c, F)), E }; };
const assert = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const goods = r => (r.items || []).filter(i => i.type === 'good'), POS = /^(🎣|🌙|📅 )/, fish = r => (r.msgs || []).filter(m => /^🎣/.test(m.title));
const add = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);

// (1) Ξιφίας, Λεμεσός, όπως ο server (καμία χώρα από την εφαρμογή): καμία «καλή μέρα»
{ const NOW = '2026-11-09T10:00:00Z', F = meteo();
  const { r: r0 } = await run(NOW, cfg({}), F), { r: rx } = await run(NOW, cfg({ sp: XIF }), F), { r: ro } = await run(NOW, cfg({ sp: XIF, places: [OUT] }), F), { r: rq } = await run(NOW, cfg({ sp: SQ }), F);
  console.log('χωρίς στόχο:', goods(r0).length, '· Ξιφίας Λεμεσός:', goods(rx).length, '· Ξιφίας έξω από το πλαίσιο:', goods(ro).length, '· Καλαμάρι:', goods(rq).length);
  assert(goods(r0).length > 0, 'έλεγχος: χωρίς στόχο υπάρχουν καλές μέρες'); assert(goods(rx).length === 0 && fish(rx).length === 0, 'Ξιφίας στη Λεμεσό: καμία «καλή μέρα» (η χώρα βγαίνει από τις συντεταγμένες)');
  assert(goods(ro).length === goods((await run(NOW, cfg({ places: [OUT] }), F)).r).length, 'σημείο έξω από Κύπρο / Ελλάδα: κανένας κανόνας (Ε4.14)'); assert(goods(rq).length > 0, 'άλλο είδος δεν επηρεάζεται');
  // legacy (golden): τίποτα δεν αλλάζει
  const { r: rl } = await run(NOW, cfg({ sp: XIF, legacy: true }), F); assert(goods(rl).length > 0, 'η legacy διαδρομή του golden δεν παίρνει χώρα'); }

// (2) Κυνηγός: Νοέμβριος ανοιχτός· Ιανουάριος κλειστός· 31/12 → 1/1· 14/8 → 15/8
{ const F0 = meteo(); const { r: rn } = await run('2026-11-09T10:00:00Z', cfg({ sp: DOL }), F0); assert(goods(rn).length > 0, 'Κυνηγός τον Νοέμβριο: ανακοινώνεται κανονικά');
  const sJ = 63, { r: rj } = await run('2027-01-11T10:00:00Z', cfg({ sp: DOL }), meteo({ shift: sJ })), { r: rj0 } = await run('2027-01-11T10:00:00Z', cfg({}), meteo({ shift: sJ }));
  console.log('Ιανουάριος 2027 · χωρίς στόχο:', goods(rj0).length, '· Κυνηγός:', goods(rj).length); assert(goods(rj0).length > 0 && goods(rj).length === 0 && fish(rj).length === 0, 'Κυνηγός τον Ιανουάριο 2027: καμία «καλή μέρα»');
  // 31/12/2026 19:30: το «Αύριο» είναι 1/1 → τίποτα για την 1/1, ενώ η 31/12 θα μετρούσε
  const sD = 52 /* 9/11 → 31/12 */, C = { shift: sD, calm: ['2026-12-31', '2027-01-01'] };
  const { r: ra } = await run('2026-12-31T08:00:00Z', cfg({ sp: DOL }), meteo(C)), { r: rb } = await run('2026-12-31T17:30:00Z', cfg({ sp: DOL, notified: ra.notified }), meteo(C)), { r: rc } = await run('2026-12-31T17:30:00Z', cfg({ notified: {} }), meteo(C));
  assert(!goods(ra).some(i => i.date >= '2027-01-01') && !ra.notified['a:2027-01-01'], '31/12: η 1/1 δεν ανακοινώνεται για Κυνηγό');
  assert(!(rb.msgs || []).some(m => /^(🎣|⚠️) (Αύριο|Tomorrow) /.test(m.title)), '31/12 19:30: κανένα βραδινό «Αύριο» για την 1/1');
  console.log('έλεγχος χωρίς στόχο 31/12 19:30:', (rc.msgs || []).map(m => m.title).join(' | '));
  // 14/8 → 15/8/2027
  const sA = 277 /* 9/11/2026 → 13/8/2027 */, A = { shift: sA, calm: ['2027-08-14', '2027-08-15', '2027-08-16'] }, { r: r8 } = await run('2027-08-13T08:00:00Z', cfg({ sp: DOL }), meteo(A));
  console.log('13/8/2027 καλές μέρες Κυνηγού:', goods(r8).map(i => i.date).join(' '));
  assert(!goods(r8).some(i => i.date <= '2027-08-14'), '14/8: ακόμη κλειστός'); assert(goods(r8).some(i => i.date >= '2027-08-15'), '15/8: ανοίγει με τον κανόνα του 2026 (Ε4.13)'); }

// (3) κλειστή μέρα και προειδοποιήσεις: ψεύτικη όχι, αληθινή ναι· και τη νύχτα
{ const NOW = '2026-11-09T10:00:00Z', F = meteo(), { r: r0 } = await run(NOW, cfg({}), F), g = goods(r0).filter(i => i.date > '2026-11-09');
  if (!g.length) { console.log('δεν στήνεται το (3)'); process.exitCode = 1; } else { const D = g[0].date;
    const { r: r1 } = await run('2026-11-09T11:00:00Z', cfg({ sp: XIF, notified: r0.notified }), F), ch = r => (r.msgs || []).filter(m => /Άλλαξε η πρόγνωση/.test(m.title));
    assert(ch(r1).length === 0 && !r1.notified['a:x:' + D], 'ανακοινωμένη μέρα που έγινε «κλειστή»: κανένα ψεύτικο «πάνω από τα όριά σου»');
    const { r: r1n } = await run('2026-11-09T22:00:00Z', cfg({ sp: XIF, notified: r0.notified, onlyNight: true }), F); assert((r1n.msgs || []).length === 0, 'ούτε τη νύχτα');
    const S = meteo({ storm: [D] }), { r: r2 } = await run('2026-11-09T11:00:00Z', cfg({ sp: XIF, notified: r0.notified }), S);
    console.log(ch(r2).map(m => m.title + ' — ' + m.body).join('\n')); assert(ch(r2).length === 1 && /πάνω από τα όριά σου/.test(ch(r2)[0].body), 'κλειστή μέρα που βγαίνει ΠΡΑΓΜΑΤΙΚΑ πάνω από τα όρια: η προειδοποίηση φεύγει');
    // πλάνο «Θα βγω» σε κλειστή μέρα
    const plan = [{ date: D, name: 'Λεμεσός', lat: 34.66, lon: 33.04 }], { r: p1 } = await run('2026-11-09T11:00:00Z', cfg({ sp: XIF, plans: plan, places: [] }), F), { r: p2 } = await run('2026-11-09T11:00:00Z', cfg({ sp: XIF, plans: plan, places: [] }), S);
    assert(!(p1.msgs || []).some(m => /^⚠️/.test(m.title)), 'πλάνο σε κλειστή μέρα μέσα στα όρια: καμία ψεύτικη προειδοποίηση'); assert((p2.msgs || []).some(m => /^⚠️ Το πλάνο σου/.test(m.title) && /πάνω από τα όριά σου/.test(m.body)), 'πλάνο σε κλειστή μέρα έξω από τα όρια: η προειδοποίηση φεύγει');
    const eveNow = add(D, -1) + 'T17:30:00Z', { r: p3 } = await run(eveNow, cfg({ sp: XIF, plans: plan, places: [] }), F), pe = (p3.msgs || []).filter(m => /^📅/.test(m.title));
    console.log(pe.map(m => m.title + ' — ' + m.body).join('\n')); assert(pe.length === 1 && !/καλύτερη ώρα|δείκτης/.test(pe[0].body), 'βραδινό του πλάνου σε κλειστή μέρα: μόνο θάλασσα, χωρίς «καλύτερη ώρα» και δείκτη');
    // έλεγχος agent (P1): σήμερα, αφού τελειώσει το φως, η κλειστή μέρα ΔΕΝ είναι «πάνω από τα όρια» (ούτε στη νύχτα, ούτε στο πλάνο)
    { const st = Object.assign({}, r0.notified, { ['a:' + D]: 1 }), late = D + 'T21:30:00Z'.replace(D, ''), t1 = add(D, 0) + 'T21:30:00Z';
      const { r: n1 } = await run(t1, cfg({ sp: XIF, notified: st, onlyNight: true }), F); assert((n1.msgs || []).length === 0, 'σήμερα 23:30, ήρεμα, κλειστός στόχος, νυχτερινή επιλογή: κανένα μήνυμα');
      for (const hh of ['16:30', '19:00']) { const { r: p9 } = await run(D + 'T' + hh + ':00Z', cfg({ sp: XIF, plans: [{ date: D, name: 'Λεμεσός', lat: 34.66, lon: 33.04 }], places: [] }), F); assert(!(p9.msgs || []).some(m => /^⚠️/.test(m.title)), 'πλάνο για σήμερα μετά τη δύση (' + hh + 'Z), κλειστός στόχος: καμία ψεύτικη προειδοποίηση'); } }
    // «Καλή θάλασσα» μένει για κλειστό είδος
    const { r: s1 } = await run(NOW, cfg({ sp: XIF, gd: { m: 'both' } }), meteo({ calm: [add('2026-11-09', 1), add('2026-11-09', 2)] }));
    assert((s1.items || []).some(i => i.type === 'sea') && goods(s1).length === 0, 'κλειστό είδος με «Θάλασσα και ψάρεμα»: μόνο «Καλή θάλασσα»'); } }

// (4) καταιγίδα ≥ 96 ώρες μακριά: αναμονή, και ανακοίνωση όταν πλησιάσει
{ const NOW = '2026-11-09T10:00:00Z', FAR = ['2026-11-14', '2026-11-15'], F = meteo({ calm: FAR }), { r: r0 } = await run(NOW, cfg({}), F), far = goods(r0).filter(i => (Date.parse(i.date + 'T00:00:00Z') - Date.parse('2026-11-09T12:00:00Z')) / 36e5 >= 96);
  if (!far.length) { console.log('FAIL (4) δεν στήθηκε: καμία καλή μέρα ≥ 96 ώρες μακριά'); process.exitCode = 1; } else { const D = far[0].date, S = meteo({ calm: FAR, stormCode: [D] });
    const { r: r1 } = await run(NOW, cfg({}), S); assert(!goods(r1).some(i => i.date === D) && !r1.notified['a:' + D], 'μέρα ' + D + ' με ώρα καταιγίδας ≥ 96 ώρες μακριά: δεν ανακοινώνεται και δεν σημειώνεται');
    const { r: rl } = await run(NOW, cfg({ legacy: true }), S); console.log('legacy με καταιγίδα: καλές μέρες', goods(rl).length);
    const near = add(D, -2) + 'T10:00:00Z', { r: r2 } = await run(near, cfg({ notified: r1.notified }), S);
    console.log('στις ' + near + ':', goods(r2).map(i => i.date).join(' ')); assert(goods(r2).some(i => i.date === D), 'όταν πλησιάσει (< 96 ώρες) ανακοινώνεται κανονικά'); } }

// (5) η χώρα του κοινού κώδικα και η σημείωση
{ const E = loadNew({ now: '2026-11-09T10:00:00Z', storage: null }), K = E.ctx.self.AlkClosed;
  if (!K) { console.log('FAIL AlkClosed δεν βρέθηκε'); process.exitCode = 1; } else {
    assert(K.region(34.66, 33.04) === 'cy' && K.region(37.9, 23.7) === 'gr' && K.region(33.9, 33.04) === null && K.region(null, 1) === null, 'χώρα: Λεμεσός cy, Αθήνα gr, ανοιχτά null');
    assert(K.kind(DOL, 34.66, 33.04, '2027-03-01') === 'season' && K.kind(DOL, 34.66, 33.04, '2027-08-15') === null && K.kind(XIF, 34.66, 33.04, '2026-11-09') === 'ban' && K.kind(SQ, 34.66, 33.04, '2027-03-01') === null && K.kind(DOL, 33.9, 33.04, '2027-03-01') === null, 'σημείωση: season / ban / τίποτα'); } }
