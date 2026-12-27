// m-notif-d2a (Dinos 22/12/2026 05:03 «Ναι», Δ2 μέρος α, πάνω στο Δ1 «Καλή θάλασσα»):
// Α όρια ανά τοποθεσία στο p.pl (στο Δ1 τα πατούσαν τα γενικά όρια στον δρόμο προς τον server),
// Β «Καλή θάλασσα σήμερα» το πρωί και «Άλλαξε η πρόγνωση» για τη σημερινή μέρα που ανακοινώθηκε,
// Γ προεπισκόπηση 7 ημερών (PF.seaDays), Η συνένωση μηνυμάτων της ίδιας μέρας και κοντινών τοποθεσιών.
// Ο Δείκτης δεν αλλάζει (το golden του score-parity περνά αμετάβλητο).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
import { loadNew, plain, fakeMeteo } from './score-load.mjs';

const NOW = '2026-11-09T04:00:00Z', LOOSE = { wind: 30, wave: 2.5, gust: 45 }, TIGHT = { wind: 6, wave: 0.3, gust: 10 }, NONE = { wind: 1, wave: 0.05, gust: 2 };
const P1 = { id: 'p1', name: 'Λάτσι', lat: 34.66, lon: 33.04 }, PN = { id: 'pn', name: 'Πόμος', lat: 34.70, lon: 33.04 }, P2 = { id: 'p2', name: 'Πάφος', lat: 34.75, lon: 32.4 };
const at = now => loadNew({ now, storage: null });
const base = o => Object.assign({ places: [P1], threshold: 99, pressure: false, turn: false, notified: {}, lang: 'el', limits: LOOSE, gd: { m: 'sea' } }, o || {});
const T = (r, re) => (r.msgs || []).filter(m => re.test(m.title));
const NEWSEA = /^🌊 (Καλή θάλασσα|Good sea)( ·|$)/, EVE = /^🌊 (Αύριο|Tomorrow) /, AM = /^🌅 (Καλή θάλασσα σήμερα|Good sea today)/, CHG = /^⚠️/;
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const local = (date, hhmm) => new Date(Date.parse(date + 'T' + hhmm + ':00Z') - 2 * 3600e3).toISOString().slice(0, 19) + 'Z';   // ώρα Κύπρου (UTC+2 στα ψεύτικα δεδομένα) → UTC
/* πρώτος έλεγχος: ανακοινώνει μέρες· επιστρέφει μια ΜΕΛΛΟΝΤΙΚΗ μέρα που το διάστημά της φτάνει τουλάχιστον ως τις 10:00 */
async function announced(F, places) {
  const r1 = await at(NOW).PF.checkPlaces(base({ places: places || [P1] }), F), today = '2026-11-09';
  const days = Object.keys(r1.notified).filter(k => /^p1:sea:/.test(k)).map(k => ({ date: k.slice(7), m: /^(\d+)-(\d+)$/.exec(String(r1.notified[k])) })).filter(x => x.m && x.date > today).map(x => ({ date: x.date, s: +x.m[1], e: +x.m[2] })).sort((a, b) => a.date < b.date ? -1 : 1);
  return { r1, days, D: days.find(d => d.e >= 10 && d.s <= 9) };
}

test('Α: limits per place travel in p.pl; p.lim (the general limits the app sends for trip weather) no longer overrides them', async () => {
  const { PF } = at(NOW);
  assert.deepEqual(plain(PF.placeLim({ pl: TIGHT })), TIGHT); assert.equal(PF.placeLim({ lim: TIGHT }), null, 'p.lim is not a per-place limit');
  let fewer = 0;
  for (const seed of [41, 42, 43, 44, 45]) { const F = fakeMeteo(seed), n = r => Object.keys(r.notified).filter(k => /^p2:sea:/.test(k)).length;
    const plainR = await at(NOW).PF.checkPlaces(base({ places: [P1, P2] }), F);
    /* όπως φτάνει στον server: p.lim = τα γενικά όρια σε κάθε τοποθεσία, p.pl = τα δικά της */
    const srv = await at(NOW).PF.checkPlaces(base({ places: [Object.assign({}, P1, { lim: LOOSE }), Object.assign({}, P2, { lim: LOOSE, pl: TIGHT })] }), F);
    const onlyLim = await at(NOW).PF.checkPlaces(base({ places: [P1, Object.assign({}, P2, { lim: TIGHT })] }), F);
    assert.deepEqual(plain(onlyLim.msgs), plain(plainR.msgs), 'p.lim alone changes nothing, seed ' + seed);
    assert.ok(n(srv) <= n(plainR)); if (n(srv) < n(plainR)) fewer++;
    assert.equal(Object.keys(srv.notified).filter(k => /^p1:sea:/.test(k)).length, Object.keys(plainR.notified).filter(k => /^p1:sea:/.test(k)).length, 'the other place keeps the general limits'); }
  assert.ok(fewer >= 3, 'stricter p.pl removed days in ' + fewer + ' of 5');
  const av = rd('v4/alerts-view.js');
  assert.match(av, /if\(L\) o\.pl=L;/); assert.doesNotMatch(av, /o\.lim=L/); assert.match(av, /if\(lm\) p\.lim=lm;/, 'general limits still go to the server as p.lim (trip weather, safety-job step 8)');
  assert.match(av, /p\.watch!==false,p\.pl\|\|0,p\.fw\|\|0\]/, 'a change of place limits re-sends the subscription'); /* ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ m-notif-miss: + το σημάδι γλυκού νερού του σημείου */
});

test('Β: seaToday looks only at what is left of the announced spell', () => {
  const { PF } = at(NOW), gd = PF.goodCfg({ gd: { m: 'sea', hs: 0, he: 24, n: 3 } });
  const day = bad => ({ date: '2026-11-09', rise: 6.3, set: 16.8, hours: Array.from({ length: 24 }, (_, hr) => ({ hr, t: '2026-11-09T' + String(hr).padStart(2, '0') + ':00', safe: bad.indexOf(hr) < 0, wind: 5 + hr / 10, gust: 9, code: 1, wave: 0.2 })) });
  const old = { s: 6, e: 10 };
  assert.deepEqual(plain(PF.seaToday(day([]), gd, '2026-11-09T07:20', false, old)).win, { s: 7, e: 10, wind: 6, wave: 0.2, gust: 9 }); assert.equal(PF.seaToday(day([]), gd, '2026-11-09T07:20', false, old).cut, 0);
  { const long = { s: 7, e: 13 }, r = PF.seaToday(day([10, 11, 12, 13]), gd, '2026-11-09T07:00', false, long); assert.equal(r.ok, true); assert.equal(r.cut, 4, 'fine until 10:00, then above the limits: the spell was cut by 4 hours'); assert.deepEqual([r.win.s, r.win.e], [7, 9]); }
  assert.equal(PF.seaToday(day([8]), gd, '2026-11-09T07:20', false, old).ok, false, 'an hour above the limits right after the start');
  assert.equal(PF.seaToday(day([]), gd, '2026-11-09T09:40', false, old).ok, true, 'two hours left of the spell and both are fine: time passing is not a change');
  assert.equal(PF.seaToday(day([10]), gd, '2026-11-09T09:40', false, old).ok, false);
  assert.equal(PF.seaToday(day([]), gd, '2026-11-09T11:00', false, old), null, 'the spell is over');
  assert.equal(PF.seaToday(day([5, 11, 12]), gd, '2026-11-09T07:00', false, old).ok, true, 'hours outside the announced spell do not count');
  const noWave = day([]); noWave.hours[8].wave = null; assert.equal(PF.seaToday(noWave, gd, '2026-11-09T07:00', false, old).ok, false, 'an hour without wave data does not count as fine');
  assert.equal(PF.seaToday(noWave, gd, '2026-11-09T07:00', true, old).ok, true, 'lake: no waves needed');
});

test('Β: «Καλή θάλασσα σήμερα» goes once, 07:00–09:59, only with the Morning setting, only for a day that was announced', async () => {
  const F = fakeMeteo(41), { r1, D } = await announced(F); assert.ok(D, 'an announced future day with a morning spell');
  const run = (hhmm, extra) => at(local(D.date, hhmm)).PF.checkPlaces(base(Object.assign({ notified: r1.notified }, extra || {})), F);
  assert.equal(T(await run('07:30'), AM).length, 0, 'default (Evening): no morning message');
  const m1 = await run('07:30', { morning: 'morn' }), a = T(m1, AM); assert.equal(a.length, 1);
  assert.equal(a[0].title, '🌅 Καλή θάλασσα σήμερα · Λάτσι'); assert.match(a[0].body, /^Σήμερα \d\d:00–\d\d:00/); assert.match(a[0].body, /Πρόγνωση εντός των ορίων σου\./); assert.match(a[0].full, /Η απόφαση να βγεις είναι δική σου/);
  assert.equal(T(m1, CHG).filter(m => m.t === D.date).length, 0);
  assert.equal(T(await run('08:30', { morning: 'morn', notified: m1.notified }), AM).length, 0, 'once');
  assert.equal(T(await run('07:30', { places: [Object.assign({}, P1, { morning: 'both' })] }), AM).length, 1, 'the server reads places[].morning');
  assert.equal(T(await run('10:30', { morning: 'morn' }), AM).length, 0, 'not after 10:00');
  const en = T(await run('07:30', { morning: 'morn', lang: 'en' }), AM)[0]; assert.match(en.title, /^🌅 Good sea today · /); assert.ok(!/[α-ωΑ-Ω]/.test((en.body + en.full).replace(/Λάτσι/g, '')), en.full);
  /* μέρα που ανακοινώθηκε ΣΗΜΕΡΑ δεν παίρνει και πρωινό */
  const t0 = await at(NOW).PF.checkPlaces(base({ morning: 'morn' }), F); if (t0.notified['p1:sea:2026-11-09']) { assert.equal(t0.notified['p1:seaam:2026-11-09'], 1); assert.equal(T(await at('2026-11-09T05:30:00Z').PF.checkPlaces(base({ morning: 'morn', notified: t0.notified }), F), AM).length, 0); }
});

test('Β: a change during the night for TODAY is announced in the morning (it never was in Δ1), once, and time passing is not a change', async () => {
  const F = fakeMeteo(41), { r1, D } = await announced(F); assert.ok(D);
  const run = (hhmm, extra) => at(local(D.date, hhmm)).PF.checkPlaces(base(Object.assign({ notified: r1.notified }, extra || {})), F);
  const bad = await run('07:10', { limits: NONE, morning: 'both' }), x = T(bad, CHG).filter(m => m.t === D.date);
  assert.equal(x.length, 1); assert.match(x[0].body, /^Λάτσι: Σήμερα δεν μένει πια αρκετό διάστημα μέσα στα όριά σου/); assert.match(x[0].full, /Είχε προταθεί ως καλή θάλασσα\./); assert.equal(T(bad, AM).length, 0, 'no «good sea today» together with «changed»');
  assert.equal(T(await run('08:10', { limits: NONE, notified: bad.notified }), CHG).filter(m => m.t === D.date).length, 0, 'once');
  for (let hr = Math.max(D.s, 5); hr <= D.e; hr++) assert.equal(T(await run(String(hr).padStart(2, '0') + ':40'), CHG).filter(m => m.t === D.date).length, 0, 'same forecast at ' + hr + ':40 is not a change');
  assert.equal(T(await run(String(Math.min(23, D.e + 1)).padStart(2, '0') + ':10', { limits: NONE }), CHG).filter(m => m.t === D.date).length, 0, 'after the spell nothing is sent');
});

test('a day you take out of your free days after it was announced is not «the forecast changed»', async () => {
  const F = fakeMeteo(41), { r1, days } = await announced(F), D = days[0]; assert.ok(D);
  const r2 = await at(NOW).PF.checkPlaces(base({ notified: r1.notified, gd: { m: 'sea', x: [D.date] } }), F);
  assert.equal(T(r2, CHG).filter(m => m.t === D.date).length, 0);
});

test('Η: the same day at a place up to 15 km from one already announced is not sent again and takes no slot of the weekly cap', async () => {
  const F = fakeMeteo(41), { r1, days } = await announced(F); assert.ok(days.length);
  const cap = r => (r.notified['_seacap:z'] || []).length;
  const near = await at(NOW).PF.checkPlaces(base({ places: [P1, PN], notified: r1.notified }), F);
  assert.equal(T(near, NEWSEA).length, 0, 'no new message for the place 4 km away'); assert.equal(cap(near), cap(r1));
  for (const d of days) assert.match(String(near.notified['pn:sea:' + d.date]), /^\d+-\d+$/, 'its spell is kept, so reminders and changes cover it too');
  const far = await at(NOW).PF.checkPlaces(base({ places: [P1, P2], notified: r1.notified }), F);
  assert.equal(T(far, NEWSEA).length, 1, 'a place 60 km away still gets its message'); assert.equal(cap(far), cap(r1) + 1);
  /* και οι δύο νέες στον ίδιο έλεγχο: ένα μήνυμα (όπως στο Δ1) */
  assert.equal(T(await at(NOW).PF.checkPlaces(base({ places: [P1, PN] }), F), NEWSEA).length, 1);
});

test('Η: reminders and changes of the same day for several places come as ONE message; one place gives the same message as in Δ1', async () => {
  const F = fakeMeteo(41), both = [P1, PN], { r1, days } = await announced(F, both), D = days.find(d => d.date > '2026-11-10'); assert.ok(D);
  const prev = new Date(Date.parse(D.date + 'T12:00:00Z') - 864e5).toISOString().slice(0, 10);
  const eve = await at(local(prev, '19:30')).PF.checkPlaces(base({ places: both, notified: r1.notified }), F), e = T(eve, EVE);
  assert.equal(e.length, 1); assert.match(e[0].title, /^🌊 Αύριο [Α-Ωά-ώ]+ · Λάτσι και 1 ακόμη$/); assert.match(e[0].body, /^Θάλασσα μέσα στα όριά σου /); assert.ok(e[0].title.length <= 41 && e[0].body.length <= 110); /* ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ m-notif-s3b */ assert.match(e[0].full, /Λάτσι: Αύριο [^\n]+\nΠόμος: Αύριο /); assert.equal(e[0].place, null);
  assert.equal(eve.notified['p1:seaeve:' + D.date], 1); assert.equal(eve.notified['pn:seaeve:' + D.date], 1);
  const one = T(await at(local(prev, '19:30')).PF.checkPlaces(base({ places: [P1], notified: r1.notified }), F), EVE);
  assert.equal(one.length, 1); assert.match(one[0].title, /^🌊 Αύριο [Α-Ωά-ώ]+ · Λάτσι$/); assert.match(one[0].body, /^Θάλασσα μέσα στα όριά σου /); assert.equal(one[0].key, 'p1:seaeve:' + D.date);
  const chg = await at(NOW).PF.checkPlaces(base({ places: both, notified: r1.notified, limits: NONE }), F), c = T(chg, CHG), dates = c.map(m => m.t);
  assert.ok(c.length >= 1); assert.equal(new Set(dates).size, dates.length, 'one «changed» message per day, not per place'); assert.ok(c.every(m => / · \+1$/.test(m.body) && /Λάτσι, [^\n]+\nΠόμος, /.test(m.full)), c[0].full);
});

test('Γ: the preview uses the same rule as the alerts (PF.seaDays), and the screen asks for the forecast the way the server does', async () => {
  for (const seed of [41, 44]) { const F = fakeMeteo(seed), S = at(NOW), gd = S.PF.goodCfg({ gd: { m: 'sea', n: 3 } }), fc = await S.PF.getForecast(P1.lat, P1.lon, F, { days: 7, limits: LOOSE, local: false });
    const pv = plain(S.PF.seaDays(fc, gd, false)), want = fc.days.map(d => ({ date: d.date, win: S.PF.seaWindow(d, gd, fc.nowLocal, false) })).filter(x => x.win);
    assert.deepEqual(pv, plain(want)); assert.ok(pv.length >= 1 && pv.every(x => x.win.e - x.win.s + 1 >= 3));
    assert.deepEqual(plain(S.PF.seaDays(fc, S.PF.goodCfg({ gd: { m: 'sea', n: 3, x: [pv[0].date] } }), false)).map(x => x.date), pv.slice(1).map(x => x.date), 'a day you are not free leaves the preview'); }
  const av = rd('v4/alerts-view.js');
  assert.match(av, /PF\.getForecast\(p\.lat,p\.lon,undefined,\{days:7,sp:sp,prof:B\.prof\(\),limits:lim,local:false\}\)/); assert.match(av, /PF\.seaDays\(fc,GD,\{lake:lake\|\|!!x\.p\.fw,/); /* ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ m-notif-miss: γλυκό νερό και ανά σημείο */ /* m-notif-d2b: + προφίλ, όρια τοποθεσίας, θολό νερό */ assert.match(av, /d\.date>=far&&\(!E\|\|\(E\[d\.date\]&&E\[d\.date\]\.bad\)\)/, 'same model-agreement filter; unknown agreement keeps far days out');
  assert.match(av, /morning:mornV\(n\)/); assert.match(av, /p\.morning=mornV\(n\);/);
  assert.match(rd('v4/app.css'), /\.gdm \.gdmpv\{/);
});

test('texts: never «ασφαλές» / “safe” in a good-sea message, Greek or English', async () => {
  const F = fakeMeteo(41), { r1, D } = await announced(F, [P1, PN]), all = [];
  for (const lang of ['el', 'en']) for (const [hhmm, extra] of [['07:30', { morning: 'morn' }], ['07:30', { limits: NONE }], ['12:00', {}]]) { const r = await at(local(D.date, hhmm)).PF.checkPlaces(base(Object.assign({ places: [P1, PN], notified: r1.notified, lang }, extra)), F); (r.msgs || []).forEach(m => all.push(m.title + ' ' + m.body + ' ' + m.full)); }
  assert.ok(all.length >= 4); for (const s of all) assert.ok(!/ασφαλ/i.test(s) && !/\bsafe/i.test(s), s);
});

// ---- έλεγχος ChatGPT 22/12/2026 (8,4 · push GO · merge NO-GO ώσπου να κλείσουν 2 P1) ----
const holes = (F, kill) => async (url) => { const r = await F(url), j = await r.json(), u = new URL(String(url)); kill(j, u); return { ok: true, status: 200, json: async () => j, text: async () => JSON.stringify(j) }; };

test('P1: today the announced spell still starts fine but ends earlier → «Άλλαξε η ώρα», always (also with the morning message off), once', async () => {
  const F = fakeMeteo(41), { r1, D } = await announced(F); assert.ok(D && D.e - Math.max(D.s, 7) >= 4, 'a long enough spell: ' + JSON.stringify(D));
  const cutAt = Math.max(D.s, 7) + 3;   // από αυτή την ώρα και μετά καταιγίδα (κωδικός 95 → εκτός ορίων)
  const F2 = holes(F, (j, u) => { if (!u.hostname.startsWith('marine') && !u.searchParams.get('models')) j.hourly.time.forEach((t, i) => { if (t.slice(0, 10) === D.date && +t.slice(11, 13) >= cutAt) j.hourly.weather_code[i] = 95; }); });
  const run = (hhmm, extra) => at(local(D.date, hhmm)).PF.checkPlaces(base(Object.assign({ notified: r1.notified }, extra || {})), F2);
  const a = await run('07:10'), x = T(a, CHG).filter(m => m.t === D.date);
  assert.equal(x.length, 1, 'default settings (no morning message): the cut is still announced');
  assert.match(x[0].body, new RegExp('^Λάτσι: Άλλαξε η ώρα: τώρα 07:00–' + String(cutAt).padStart(2, '0') + ':00 \\(ήταν ')); assert.equal(T(a, AM).length, 0);
  assert.equal(a.notified['p1:sea:' + D.date], '7-' + (cutAt - 1), 'the new spell is kept');
  const b = await run('08:10', { notified: a.notified, morning: 'morn' }); assert.equal(T(b, CHG).filter(m => m.t === D.date).length, 0, 'once'); assert.equal(T(b, AM).length, 1, 'and the morning message then shows the shorter spell');
  assert.match(T(b, AM)[0].body, new RegExp('^Σήμερα 08:00–' + String(cutAt).padStart(2, '0') + ':00'));
});

test('P1: «Όλη μέρα με φως» with real local time never starts before first light (the 04:00 in the review pictures is the browser test data, which is in UTC)', async () => {
  let n = 0;
  for (const seed of [41, 42, 43, 44]) { const S = at(NOW), F = fakeMeteo(seed), gd = S.PF.goodCfg({ gd: { m: 'sea', n: 2 } }), fc = await S.PF.getForecast(P1.lat, P1.lon, F, { days: 7, limits: LOOSE });
    for (const d of fc.days) { const w = S.PF.seaWindow(d, gd, fc.nowLocal, false); if (!w) continue; n++;
      assert.ok(S.AS.daylight({ rise: d.rise, set: d.set }, w.s) && S.AS.daylight({ rise: d.rise, set: d.set }, w.e), JSON.stringify([d.date, w, d.rise, d.set]));
      assert.ok(w.s >= 5 && w.e <= 18, 'November in Cyprus: light roughly 06:15–16:45, got ' + w.s + '–' + w.e); } }
  assert.ok(n >= 8);
});

test('P2: no chain A→B→C over 15 km; unknown model agreement holds far days back; different limits per place are not shown as one set', async () => {
  const F = fakeMeteo(41), { r1, days } = await announced(F), PM = { id: 'pm', name: 'Μέση', lat: 34.78, lon: 33.04 }, PF2 = { id: 'pf', name: 'Μακριά', lat: 34.90, lon: 33.04 };   // P1→Μέση 13 km, Μέση→Μακριά 13 km, P1→Μακριά 27 km
  const mid = await at(NOW).PF.checkPlaces(base({ places: [P1, PM], notified: r1.notified }), F); assert.equal(T(mid, NEWSEA).length, 0); assert.equal(mid.notified['pm:seanr:' + days[0].date], 1);
  const far = await at(NOW).PF.checkPlaces(base({ places: [P1, PM, PF2], notified: mid.notified }), F); assert.equal(T(far, NEWSEA).length, 1, 'the place 27 km from the announced one gets its own message'); assert.match(T(far, NEWSEA)[0].title, /Μακριά/);
  const noEns = holes(F, (j, u) => { if (u.searchParams.get('models')) throw new Error('ens down'); }), d2 = '2026-11-11';
  const r = await at(NOW).PF.checkPlaces(base(), noEns), keys = Object.keys(r.notified).filter(k => /^p1:sea:/.test(k)).map(k => k.slice(7));
  assert.ok(keys.every(k => k < d2), 'without model agreement nothing from the 3rd day on: ' + keys); assert.ok(Object.keys(r1.notified).some(k => /^p1:sea:/.test(k) && k.slice(7) >= d2), 'with it, far days are there');
  const two = await at(NOW).PF.checkPlaces(base({ places: [P1, Object.assign({}, P2, { pl: { wind: 25, wave: 2, gust: 40 } })] }), F), m = T(two, NEWSEA)[0];
  if (/Πάφος: /.test(m.full) && /Λάτσι: /.test(m.full)) { assert.match(m.full, /Μέσα στα όρια κάθε τοποθεσίας\. /); assert.doesNotMatch(m.full, /άνεμος ≤/); }
  assert.match(T(r1, NEWSEA)[0].full, /Μέσα στα όριά σου \(άνεμος ≤ 30 kn/);
});
