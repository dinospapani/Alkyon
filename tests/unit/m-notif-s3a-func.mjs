// Scratch functional test for m-notif-s3a. Read-only on the repo: imports the unit-test loader, calls the real PF.checkPlaces.
import { loadNew, fakeMeteo, plain } from './score-load.mjs';
const SEED = +(process.env.SEED || 41);
const base = fakeMeteo(SEED);
// storm: {lat -> [dates]} : on those local dates the wind/gust/wave are made far above any limit
function meteo(storm = {}, calm = {}) {
  return async (url) => { const u = new URL(String(url)), lat = u.searchParams.get('latitude'); const r = await base(url), j = await r.json();
    const fix = (dates, f) => { const H = j.hourly; H.time.forEach((t, i) => { const loc = new Date(Date.parse(t + ':00Z') + 7200e3).toISOString().slice(0, 10); if (dates.includes(loc) || dates.includes(t.slice(0, 10))) f(H, i); }); };
    for (const k of Object.keys(storm)) if (String(lat).startsWith(k)) fix(storm[k], (H, i) => { for (const n of Object.keys(H)) { if (/^wind_speed/.test(n)) H[n][i] = 42; if (n === 'wind_gusts_10m') H[n][i] = 58; if (n === 'wave_height') H[n][i] = 3.2; } });
    for (const k of Object.keys(calm)) if (String(lat).startsWith(k)) fix(calm[k], (H, i) => { for (const n of Object.keys(H)) { if (/^wind_speed/.test(n)) H[n][i] = 6; if (n === 'wind_gusts_10m') H[n][i] = 9; if (n === 'wave_height') H[n][i] = 0.3; if (n === 'weather_code') H[n][i] = 0; if (n === 'precipitation_probability') H[n][i] = 0; if (n === 'precipitation') H[n][i] = 0; } });
    return { ok: true, status: 200, json: async () => j, text: async () => JSON.stringify(j) }; };
}
const PL = [{ id: 'a', name: 'Λεμεσός', lat: 34.66, lon: 33.04 }, { id: 'b', name: 'Λάρνακα', lat: 34.91, lon: 33.64 }, { id: 'c', name: 'Πάφος', lat: 34.75, lon: 32.41 }];
const cfg = (o) => Object.assign({ places: PL, threshold: 50, pressure: false, turn: false, wind: null, notified: {}, lang: 'el' }, o);
const run = async (now, c, F) => plain(await loadNew({ now, storage: null }).PF.checkPlaces(c, F));
const show = (tag, r, re) => { const m = (r.msgs || []).filter(x => !re || re.test(x.title)); console.log(`\n## ${tag}: ${m.length} msg` + (re ? ` matching ${re}` : '') + ` (all msgs: ${(r.msgs || []).length}; errs: ${(r.errs || []).join('|') || '-'})`); m.forEach(x => console.log('  TITLE: ' + x.title + '\n  BODY : ' + x.body.replace(/\n/g, '\n         ') + '\n  FULL : ' + x.full.replace(/\n/g, '\n         ') + '\n  key=' + x.key + ' place=' + JSON.stringify(x.place) + ' t=' + x.t)); return m; };
const assert = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };

const NOON = '2026-11-09T10:00:00Z';   // 12:00 local
// ---------- (i) units ----------
console.log('=========== (i) UNITS ===========');
for (const lang of ['el', 'en']) for (const [nm, units] of [['default', undefined], ['kn/ft/f', { wind: 'kn', wave: 'ft', temp: 'f' }]]) {
  const r = await run(NOON, cfg({ lang, units, places: PL.slice(0, 1) }), meteo());
  show(`goods ${lang} ${nm}`, r, /Καλ[ήέ]ς? μέρ|Good day/);
}
// «Καλή θάλασσα» (limits line) in both unit sets
for (const lang of ['el', 'en']) for (const [nm, units] of [['default', undefined], ['kn/ft/f', { wind: 'kn', wave: 'ft', temp: 'f' }], ['kmh', { wind: 'kmh' }]]) {
  const r = await run(NOON, cfg({ lang, units, gd: { m: 'sea' }, places: PL.slice(0, 1) }), meteo({}, { '34.66': ['2026-11-10', '2026-11-11'] }));
  show(`sea ${lang} ${nm}`, r, /θάλασσα|Good sea/);
}
// server style: units from places[].u
{ const r = await run(NOON, cfg({ lang: 'en', places: [Object.assign({ u: { wind: 'mph', wave: 'ft', temp: 'f' } }, PL[0])] }), meteo()); show('goods en via places[].u mph', r, /Good day/); }

// ---------- (ii) changes ----------
console.log('\n=========== (ii) «Άλλαξε η πρόγνωση» ===========');
const r1 = await run(NOON, cfg({}), meteo());
const g = (r1.items || []).filter(i => i.type === 'good'); console.log('announced good keys:', g.map(i => i.key).join(' '));
const future = [...new Set(g.map(i => i.date))].filter(d => d > '2026-11-09').sort(); console.log('future announced dates:', future.join(' '));
if (!future.length) { console.log('CANNOT CONSTRUCT: no future good day with this seed'); process.exit(2); }
const D = future[0];
for (const [lang, units] of [['el', undefined], ['en', { wind: 'kn', wave: 'ft', temp: 'f' }]]) {
  const r2 = await run('2026-11-09T11:00:00Z', cfg({ lang, units, notified: r1.notified }), meteo({ '34.66': [D], '34.91': [D] }));
  const m2 = show(`check 2 ${lang}: A and B turn bad on ${D}`, r2, /Άλλαξε η πρόγνωση|Forecast changed/);
  assert(m2.length === 1, 'exactly ONE changed message for 2 places');
  assert(r2.notified['a:x:' + D] && r2.notified['b:x:' + D] && !r2.notified['c:x:' + D], 'state keys per place (a,b marked; c not)');
  const r3 = await run('2026-11-09T12:00:00Z', cfg({ lang, units, notified: r2.notified }), meteo({ '34.66': [D], '34.91': [D] }));
  assert(show('check 3 (same forecast)', r3, /Άλλαξε η πρόγνωση|Forecast changed/).length === 0, 'second check does not resend');
  const r4 = await run('2026-11-09T13:00:00Z', cfg({ lang, units, notified: r3.notified }), meteo({ '34.66': [D], '34.91': [D], '34.75': [D] }));
  const m4 = show('check 4: C also turns bad', r4, /Άλλαξε η πρόγνωση|Forecast changed/);
  assert(m4.length === 1 && /Πάφος/.test(m4[0].body) && m4[0].place && m4[0].place.name === 'Πάφος', 'new deterioration at C sends one new message with its place');
}
// 3 places, 2 different dates
if (future.length > 1) { const r2 = await run('2026-11-09T11:00:00Z', cfg({ notified: r1.notified }), meteo({ '34.66': [future[0]], '34.91': [future[1]], '34.75': [future[0]] }));
  assert(show('3 places, two dates', r2, /Άλλαξε η πρόγνωση/).length === 1, 'ONE message for 3 places over 2 dates'); }

// ---------- (iii) evening reminder ----------
console.log('\n=========== (iii) «Αύριο καλή μέρα» ===========');
// find an evening whose tomorrow is a good day: announce at noon the day before, then check at 19:30 local
let done3 = false;
for (const day of ['2026-11-09', '2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13', '2026-11-14']) {
  const tm = new Date(Date.parse(day + 'T12:00:00Z') + 864e5).toISOString().slice(0, 10), F = meteo({}, { '34.': [tm] });
  const a = await run(day + 'T08:00:00Z', cfg({ places: PL.slice(0, 2) }), F);
  if (!(a.notified['a:' + tm] && a.notified['b:' + tm])) continue;
  for (const [lang, units] of [['el', undefined], ['en', { wind: 'kn', wave: 'ft', temp: 'f' }]]) {
    const e = await run(day + 'T17:30:00Z', cfg({ lang, units, places: PL.slice(0, 2), notified: a.notified }), F);
    const m = show(`evening 19:30 local ${day} ${lang} (2 places announced at 10:00)`, e, /^(🎣|⚠️) (Αύριο|Tomorrow) /);
    assert(m.length === 1, 'exactly ONE «Αύριο καλή μέρα» for 2 places'); assert(e.notified['a:eve:' + tm] && e.notified['b:eve:' + tm], 'both eve keys marked');
    const e2 = await run(day + 'T20:00:00Z', cfg({ lang, units, places: PL.slice(0, 2), notified: e.notified }), F);
    assert(show('22:00 local re-check', e2, /^(🎣|⚠️) (Αύριο|Tomorrow) /).length === 0, 'not re-sent at 22:00');
  }
  done3 = true; break;
}
if (!done3) console.log('CANNOT CONSTRUCT (iii) with this seed');

// ---------- (iv) late first announcement ----------
console.log('\n=========== (iv) new good day for tomorrow first announced >= 19:00 ===========');
let done4 = false;
for (const day of ['2026-11-09', '2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13', '2026-11-14']) {
  const tm = new Date(Date.parse(day + 'T12:00:00Z') + 864e5).toISOString().slice(0, 10), F = meteo({}, { '34.': [tm] });
  const a = await run(day + 'T17:30:00Z', cfg({ places: PL.slice(0, 2) }), F);   // 19:30 local, empty state
  if (!a.notified['a:' + tm]) continue;
  show(`19:30 local ${day}, empty state`, a, /Καλ[ήέ]ς? μέρ/);
  assert(a.notified['a:eve:' + tm] === 1 && a.notified['b:eve:' + tm] === 1, 'lateEve marks <place>:eve:<tomorrow>');
  assert(!Object.keys(a.notified).some(k => /:eve:/.test(k) && !k.endsWith(tm)), 'no eve key for other dates');
  assert((a.msgs || []).filter(x => /^(🎣|⚠️) Αύριο /.test(x.title)).length === 1, 'm-notif-s3b: the new day for tomorrow goes out as the ONE evening message'); assert(!(a.msgs || []).some(x => /Καλ(ή|ές) μέρ(α|ες) για ψάρεμα/.test(x.title) && x.full.indexOf(' ' + tm.slice(8) + '/' + tm.slice(5, 7)) >= 0), 'and not also as «Καλή μέρα για ψάρεμα»');
  const b = await run(day + 'T20:00:00Z', cfg({ places: PL.slice(0, 2), notified: a.notified }), F);
  assert(show('22:00 local', b, /^(🎣|⚠️) Αύριο /).length === 0, 'no «Αύριο καλή μέρα» at 22:00');
  // control: without the lateEve keys the old behaviour WOULD resend
  const st = Object.assign({}, a.notified); for (const k of Object.keys(st)) if (/:eve:|^dg:/.test(k)) delete st[k];
  const c = await run(day + 'T20:00:00Z', cfg({ places: PL.slice(0, 2), notified: st }), F);
  assert((c.msgs || []).filter(x => /^(🎣|⚠️) Αύριο /.test(x.title)).length === 1, 'control: with the eve keys removed the 22:00 reminder would have been sent (so the fix is what suppresses it)');
  // a changed forecast after a late announcement is still reported
  const d = await run(day + 'T20:00:00Z', cfg({ places: PL.slice(0, 2), notified: a.notified }), meteo({ '34.': [tm] }));
  assert((d.msgs || []).filter(x => /Άλλαξε η πρόγνωση/.test(x.title)).length === 1, 'deterioration after a late announcement still sends «Άλλαξε η πρόγνωση»');
  // morning announcement must not mark eve
  const mrn = await run(day + 'T08:00:00Z', cfg({ places: PL.slice(0, 2) }), F); assert(!Object.keys(mrn.notified).some(k => /:eve:/.test(k)), 'announcement at 10:00 marks no eve key');
  done4 = true; break;
}
if (!done4) console.log('CANNOT CONSTRUCT (iv) with this seed');
