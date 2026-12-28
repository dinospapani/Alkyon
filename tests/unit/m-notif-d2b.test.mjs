// m-notif-d2b (Dinos 22/12/2026 05:03 «Ναι», Δ2 μέρος β, πάνω στο m-notif-d2a):
// Δ άνεμος ως προς την ακτή στα όρια της τοποθεσίας, περίοδος κύματος (χωρίς ρυθμιστικό),
// Ε θολό νερό 48 ώρες μετά από φουρτούνα (Ακτή / Ψαροντούφεκο), Ζ «Η καλή μου μέρα» στο alkyon-gd (όλες οι συσκευές).
// Ο Δείκτης δεν αλλάζει (το golden του score-parity περνά αμετάβλητο).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
import { loadNew, plain, fakeMeteo } from './score-load.mjs';

const NOW = '2026-11-09T04:00:00Z', LOOSE = { wind: 30, wave: 2.5, gust: 45 };
const P1 = { id: 'p1', name: 'Λάτσι', lat: 34.66, lon: 33.04 };
const at = now => loadNew({ now, storage: null });
const base = o => Object.assign({ places: [P1], threshold: 99, pressure: false, turn: false, notified: {}, lang: 'el', limits: LOOSE, gd: { m: 'sea' } }, o || {});
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const NEWSEA = /^🌊 (Καλή θάλασσα|Good sea)( ·|$)/;
const hours = f => Array.from({ length: 24 }, (_, hr) => Object.assign({ hr, t: '2026-11-09T' + String(hr).padStart(2, '0') + ':00', safe: true, wind: 12, gust: 16, code: 1, wave: 0.2 }, f ? f(hr) : {}));
const day = f => ({ date: '2026-11-09', rise: 6.3, set: 16.8, hours: hours(f) });
const ALL = { m: 'sea', hs: 0, he: 24, n: 3 }, T0 = '2026-11-08T23:00';
const holes = (F, kill) => async (url) => { const r = await F(url), j = await r.json(), u = new URL(String(url)); kill(j, u); return { ok: true, status: 200, json: async () => j, text: async () => JSON.stringify(j) }; };

test('Δ: wind limit by direction relative to the shore: from the land uses «off», anything else uses «on»; without the sector map nothing applies', () => {
  const { PF } = at(NOW), gd = PF.goodCfg({ gd: ALL });
  /* τομείς Β (0) και ΒΒΑ (1) = στεριά· 00–11 άνεμος από Β (0°), 12–23 από Ν (180°), παντού 12 kn */
  const d = day(hr => ({ dir: hr < 12 ? 0 : 180 })), sh = 0b11;
  assert.deepEqual(plain(PF.seaWindow(d, gd, T0, { pl: { sh, on: 8, off: 15 } })).s, 0); assert.equal(PF.seaWindow(d, gd, T0, { pl: { sh, on: 8, off: 15 } }).e, 11, 'from the land 12 kn ≤ 15, onshore 12 kn > 8');
  const r = PF.seaWindow(d, gd, T0, { pl: { sh, on: 15, off: 8 } }); assert.deepEqual([r.s, r.e], [12, 23], 'the other way round');
  assert.deepEqual([PF.seaWindow(d, gd, T0, { pl: { sh, on: 15 } }).s, PF.seaWindow(d, gd, T0, { pl: { sh, on: 15 } }).e], [0, 23], 'only one of the two set: the other direction has no extra limit');
  assert.equal(PF.seaWindow(d, gd, T0, { pl: { sh, on: 8, off: 8 } }), null);
  assert.deepEqual([PF.seaWindow(d, gd, T0, { pl: { on: 8, off: 8 } }).s, PF.seaWindow(d, gd, T0, false).e], [0, 23], 'no sector map → no directional limit; a plain boolean still works as before');
  /* όρια τομέων: 11° → τομέας 0 (στεριά), 34° → τομέας 2 (θάλασσα), 359° → τομέας 0 */
  for (const [deg, land] of [[11, true], [22, true], [34, false], [359, true], [-10, true], [371, true]]) assert.equal(!!PF.seaWindow(day(() => ({ dir: deg })), gd, T0, { pl: { sh, on: 8, off: 15 } }), land, deg + '°');
  /* ώρα χωρίς κατεύθυνση: το αυστηρότερο από τα δύο */
  assert.equal(PF.seaWindow(day(() => ({ dir: null })), gd, T0, { pl: { sh, on: 8, off: 15 } }), null); assert.ok(PF.seaWindow(day(() => ({ dir: null })), gd, T0, { pl: { sh, on: 14, off: 15 } }));
  /* placeLim: on / off μόνο μαζί με έγκυρο sh */
  assert.deepEqual(plain(PF.placeLim({ pl: { wind: 12, on: 8, off: 10, sh: 3 } })), { wind: 12, on: 8, off: 10, sh: 3 });
  assert.deepEqual(plain(PF.placeLim({ pl: { wind: 12, on: 8 } })), { wind: 12 }); assert.equal(PF.placeLim({ pl: { on: 8, sh: 'x' } }), null); assert.equal(PF.placeLim({ pl: { on: 8, sh: 70000 } }), null); assert.equal(PF.placeLim({ pl: { sh: 3 } }), null, 'a sector map alone is not a limit');
});

test('Δ: the server applies it per place (checkPlaces), and the general limits stay the same for the other place', async () => {
  let fewer = 0;
  for (const seed of [41, 42, 43, 44]) { const F = fakeMeteo(seed), n = (r, id) => Object.keys(r.notified).filter(k => k.startsWith(id + ':sea:')).length, P2 = { id: 'p2', name: 'Πάφος', lat: 34.75, lon: 32.4 };
    const a = await at(NOW).PF.checkPlaces(base({ places: [P1, P2] }), F), b = await at(NOW).PF.checkPlaces(base({ places: [P1, Object.assign({}, P2, { pl: { sh: 0xFFFF, off: 2 } })] }), F), c = await at(NOW).PF.checkPlaces(base({ places: [P1, Object.assign({}, P2, { pl: { sh: 0, off: 2 } })] }), F);
    assert.equal(n(b, 'p1'), n(a, 'p1')); assert.ok(n(b, 'p2') <= n(a, 'p2')); if (n(b, 'p2') < n(a, 'p2')) fewer++;
    assert.equal(n(c, 'p2'), n(a, 'p2'), 'no land sector → the «from the land» limit never applies, seed ' + seed); }
  assert.ok(fewer >= 3, 'a 2 kn «from the land» limit with every sector as land removed days in ' + fewer + ' of 4');
});

test('period: on the shore and for spearfishing an hour with waves ≥ 0.5 m at ≥ 7 s does not count; from a boat it does; the message carries the period', () => {
  const { PF } = at(NOW), gd = PF.goodCfg({ gd: ALL }), sw = day(hr => (hr >= 8 && hr <= 15 ? { wave: 0.6, period: 8 } : { wave: 0.6, period: 5 }));
  for (const prof of ['shore', 'spear']) { const w = PF.seaWindow(sw, gd, T0, { prof }); assert.deepEqual([w.s, w.e], [0, 7], prof); }
  for (const x of [{ prof: 'boat' }, { prof: null }, false]) { const w = PF.seaWindow(sw, gd, T0, x); assert.deepEqual([w.s, w.e], [0, 23]); }
  assert.ok(PF.seaWindow(day(() => ({ wave: 0.4, period: 10 })), gd, T0, { prof: 'shore' }), 'small waves with a long period are fine');
  assert.ok(PF.seaWindow(day(() => ({ wave: 0.9, period: 6.9 })), gd, T0, { prof: 'shore' }), 'a short period is fine (the wave limit decides)');
  assert.equal(PF.seaWindow(day(() => ({ wave: 0.5, period: 6.4 })), gd, T0, false).per, 6); assert.equal('per' in PF.seaWindow(day(() => ({ wave: 0.2, period: 6 })), gd, T0, false), false, 'below 0.3 m the period says nothing');
  assert.equal(PF.seaToday(day(() => ({ wave: 0.5, period: 5.6 })), gd, '2026-11-09T07:00', false, { s: 6, e: 10 }).win.per, 6);
});

test('Ε: murky water = waves of 1 m or more in the 48 hours before the spell, shore and spearfishing only', () => {
  const { PF } = at(NOW), gd = PF.goodCfg({ gd: ALL });
  const mk = (date, w) => ({ date, rise: 6.3, set: 16.8, hours: Array.from({ length: 24 }, (_, hr) => ({ hr, t: date + 'T' + String(hr).padStart(2, '0') + ':00', safe: true, wind: 8, gust: 12, code: 1, wave: typeof w === 'function' ? w(hr) : w })) });
  const fc = { nowLocal: '2026-11-09T05:00', past: [mk('2026-11-07', hr => (hr === 9 ? 1.6 : 0.3)), mk('2026-11-08', 0.4)], days: [mk('2026-11-09', 0.3), mk('2026-11-10', 0.3), mk('2026-11-11', 0.3)] };
  assert.deepEqual(plain(PF.seaTurb(fc, '2026-11-09', 8, { prof: 'shore' })), { wave: 1.6 }, '07/11 09:00 is 47 hours before 09/11 08:00');
  assert.equal(PF.seaTurb(fc, '2026-11-09', 10, { prof: 'shore' }), null, '49 hours before: outside');
  assert.equal(PF.seaTurb(fc, '2026-11-09', 8, { prof: 'boat' }), null); assert.equal(PF.seaTurb(fc, '2026-11-09', 8, false), null); assert.deepEqual(plain(PF.seaTurb(fc, '2026-11-09', 8, { prof: 'spear' })), { wave: 1.6 });
  fc.past[0].hours[9].wave = 0.99; assert.equal(PF.seaTurb(fc, '2026-11-09', 8, { prof: 'shore' }), null, 'just under 1 m'); fc.past[0].hours[9].wave = 1.6;
  /* seaDays: σημερινό διάστημα 05–23 → αρχή 05:00, το 07/11 09:00 είναι 44 ώρες πριν */
  const keep = plain(PF.seaDays(fc, gd, { prof: 'spear', tb: false })), drop = plain(PF.seaDays(fc, gd, { prof: 'spear', tb: true })), boat = plain(PF.seaDays(fc, gd, { prof: 'boat', tb: true }));
  assert.deepEqual(keep.map(x => [x.date, !!x.turb]), [['2026-11-09', true], ['2026-11-10', false], ['2026-11-11', false]]);
  assert.deepEqual(drop.map(x => x.date), ['2026-11-10', '2026-11-11'], '«No alert when the water is murky» removes that day only');
  assert.deepEqual(boat.map(x => [x.date, 'turb' in x]), [['2026-11-09', false], ['2026-11-10', false], ['2026-11-11', false]]);
});

test('Ε: in the alerts: spearfishing skips murky days by default, the switch brings them back with a note, a boat is never affected', async () => {
  const F0 = fakeMeteo(41), storm = '2026-11-08';
  /* φουρτούνα χθες (κύμα 1,8 m όλη μέρα), ήρεμα από σήμερα */
  const F = holes(F0, (j, u) => { if (u.hostname.startsWith('marine')) j.hourly.time.forEach((t, i) => { if (j.hourly.wave_height[i] == null) return; j.hourly.wave_height[i] = t.slice(0, 10) === storm ? 1.8 : Math.min(j.hourly.wave_height[i], 0.4); }); });
  const days = r => Object.keys(r.notified).filter(k => /^p1:sea:/.test(k)).map(k => k.slice(7)).sort(), sea = r => (r.msgs || []).filter(m => NEWSEA.test(m.title))[0];
  const spear = await at(NOW).PF.checkPlaces(base({ prof: 'spear' }), F), told = await at(NOW).PF.checkPlaces(base({ prof: 'spear', gd: { m: 'sea', tb: false } }), F);
  const shore = await at(NOW).PF.checkPlaces(base({ prof: 'shore' }), F), shoreOff = await at(NOW).PF.checkPlaces(base({ prof: 'shore', gd: { m: 'sea', tb: true } }), F), boat = await at(NOW).PF.checkPlaces(base({ prof: 'boat' }), F);
  assert.ok(days(told).length > days(spear).length, 'spearfishing: murky days are skipped unless you ask for them: ' + days(spear) + ' / ' + days(told));
  assert.ok(days(spear).every(d => d > '2026-11-10') || !days(spear).includes('2026-11-09'), 'today (within 48 hours of the storm) is not announced');
  assert.match(sea(told).full, /ίσως θολό νερό/); assert.match(sea(told).full, /Ίσως θολό νερό: κύμα έως 1,8 m τις προηγούμενες 48 ώρες\. /); assert.doesNotMatch(sea(spear) ? sea(spear).full : '', /θολό/);
  assert.deepEqual(days(shore), days(told), 'shore: told by default, with the note'); assert.match(sea(shore).full, /ίσως θολό νερό/); assert.deepEqual(days(shoreOff), days(spear), 'shore with the switch on = skipped');
  assert.ok(sea(boat)); assert.doesNotMatch(sea(boat).full, /θολό/);
  const en = sea(await at(NOW).PF.checkPlaces(base({ prof: 'shore', lang: 'en' }), F)); assert.match(en.full, /water may be murky/); assert.match(en.full, /The water may be murky: waves up to 1\.8 m in the previous 48 hours\. /);
  for (const m of [sea(told), sea(shore), en]) assert.ok(!/ασφαλ/i.test(m.title + m.body + m.full) && !/\bsafe/i.test(m.title + m.body + m.full));
  assert.match(sea(boat).full + sea(told).full, /κύμα έως [\d,]+ m ανά \d+ s/, 'the period is written next to the wave height');
});

test('goodCfg keeps the murky-water choice only when it is a real yes / no', () => {
  const { PF } = at(NOW);
  assert.equal(PF.goodCfg({ gd: { m: 'sea', tb: true } }).tb, true); assert.equal(PF.goodCfg({ gd: { m: 'sea', tb: false } }).tb, false);
  assert.equal('tb' in PF.goodCfg({ gd: { m: 'sea', tb: 'yes' } }), false); assert.equal('tb' in PF.goodCfg({ gd: { m: 'sea' } }), false);
});

test('screen: limits relative to the shore travel only with the sector map; «My good day» lives in alkyon-gd (synced) with a copy in alkyon-notify', () => {
  const av = rd('v4/alerts-view.js');
  assert.match(av, /\['wind','gust','wave','on','off'\]/); assert.match(av, /var sh=landMask\(p\); if\(sh==null\)\{ delete L\.on; delete L\.off; \} else L\.sh=sh;/);
  assert.match(av, /\(m===65535\|\|\(m===0&&u===0\)\)\?null:\{sh:m,su:u\}/, 'no land or only land around = no distinction, the sliders are hidden'); /* ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ m-notif-d2c: ο κανόνας άλλαξε (ευθείες ακτίνες), το «κανένας ή όλοι = null» έμεινε */
  assert.match(av, /if\(L\.on<L\.wind\) v\.on=L\.on; if\(L\.off<L\.wind\) v\.off=L\.off;/, 'saved only when stricter than the wind limit');
  assert.match(av, /ls\.get\('alkyon-gd',null\)/); assert.match(av, /q\.gd=g; setNt\(q\); ls\.set\('alkyon-gd',g\); return sync\(\);/); assert.match(av, /B\.on\('store',function\(k\)\{ if\(k!=='alkyon-gd'\) return;/);
  assert.match(av, /PF\.seaDays\(fc,GD,\{lake:lake\|\|!!x\.p\.fw,prof:B\.prof\(\),pl:PF\.placeLim\(x\.p\),nl:.{0,140},tb:g\.tb!=null\?g\.tb:B\.prof\(\)==='spear'\}\)/, 'the preview uses the same rule'); /* ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ m-notif-ux1: + nl (νυχτερινά όρια) · m-notif-miss: lake και ανά σημείο (fw) */
  assert.match(rd('v4/store.js'), /'alkyon-gd'\]/); assert.match(rd('v4/app.css'), /\.gdmpls \.gdmcoast\{/);
});

// ---- έλεγχος ChatGPT 22/12/2026 (8,2 · push GO · merge NO-GO ώσπου να κλείσουν 3 P1) ----
test('P1: the sheet names all 16 sectors the server uses; waves ≥ 0.5 m without a period do not count on the shore; the period shown belongs to the hour of the biggest wave', () => {
  const av = rd('v4/alerts-view.js'); assert.match(av, /for\(var i=0;i<16;i\+\+\) if\(\(m>>i\)&1\) o\.push\(N\[i\]/); assert.doesNotMatch(av, /i\+=2/);
  assert.match(av, /παρασύρει στα ανοιχτά/); assert.match(av, /Εκτίμηση από τον χάρτη ακτής/);
  const { PF } = at(NOW), gd = PF.goodCfg({ gd: ALL });
  assert.equal(PF.seaWindow(day(() => ({ wave: 0.8, period: null })), gd, T0, { prof: 'shore' }), null, 'unknown period with 0.8 m waves: not fine on the shore');
  assert.ok(PF.seaWindow(day(() => ({ wave: 0.8, period: null })), gd, T0, { prof: 'boat' })); assert.ok(PF.seaWindow(day(() => ({ wave: 0.4, period: null })), gd, T0, { prof: 'spear' }), 'below 0.5 m the period does not matter');
  const mix = day(hr => (hr === 10 ? { wave: 0.9, period: null } : { wave: 0.4, period: 5 })); assert.equal('per' in PF.seaWindow(mix, gd, T0, false), false, 'the biggest wave has no period → none is shown (not the period of another hour)');
});

test('P1: with «No alert» for murky water, no positive reminder goes either (evening, morning); «changed» warnings still go', async () => {
  const F0 = fakeMeteo(41), calm = (j, u, stormDay) => { if (u.hostname.startsWith('marine')) j.hourly.time.forEach((t, i) => { if (j.hourly.wave_height[i] == null) return; j.hourly.wave_height[i] = t.slice(0, 10) === stormDay ? 1.8 : Math.min(j.hourly.wave_height[i], 0.4); }); };
  const Fcalm = holes(F0, (j, u) => calm(j, u, null)), r1 = await at(NOW).PF.checkPlaces(base({ prof: 'spear' }), Fcalm);
  const D = Object.keys(r1.notified).filter(k => /^p1:sea:/.test(k) && /^\d+-\d+$/.test(String(r1.notified[k]))).map(k => k.slice(7)).filter(d => d > '2026-11-10').sort()[0]; assert.ok(D, 'a day announced with calm seas');
  const prev = new Date(Date.parse(D + 'T12:00:00Z') - 864e5).toISOString().slice(0, 10), loc = (date, hhmm) => new Date(Date.parse(date + 'T' + hhmm + ':00Z') - 2 * 3600e3).toISOString().slice(0, 19) + 'Z';
  const Fstorm = holes(F0, (j, u) => calm(j, u, prev));   // φουρτούνα την προηγούμενη μέρα, που δεν υπήρχε όταν ανακοινώθηκε
  const EVE = /^🌊 (Αύριο|Tomorrow) /, AM = /^🌅/, T = (r, re) => (r.msgs || []).filter(m => re.test(m.title));
  const run = (F, date, hhmm, extra) => at(loc(date, hhmm)).PF.checkPlaces(base(Object.assign({ prof: 'spear', notified: r1.notified, morning: 'both' }, extra || {})), F);
  assert.equal(T(await run(Fcalm, prev, '19:30'), EVE).length, 1, 'calm: the evening reminder goes'); assert.equal(T(await run(Fcalm, D, '07:30'), AM).length, 1, 'calm: the morning message goes');
  assert.equal(T(await run(Fstorm, prev, '19:30'), EVE).length, 0, 'murky + «No alert»: no evening reminder'); assert.equal(T(await run(Fstorm, prev, '19:30', { gd: { m: 'sea', tb: false } }), EVE).length, 1);
  assert.equal(T(await run(Fstorm, D, '07:30'), AM).length, 0, 'murky + «No alert» (spearfishing default): no morning message');
  const told = T(await run(Fstorm, D, '07:30', { gd: { m: 'sea', tb: false } }), AM); assert.equal(told.length, 1, 'with «Tell me» it goes, with the note'); assert.match(told[0].body, /ίσως θολό νερό/);
  assert.equal(T(await run(Fstorm, D, '07:30', { prof: 'boat' }), AM).length, 1, 'a boat is not affected');
});
