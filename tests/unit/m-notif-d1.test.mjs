// m-notif-d1 (Dinos 21/12/2026 14:43 «Ναι σε όλα», Δ1): «Καλή θάλασσα» ανεξάρτητη από τον Δείκτη, ώρες που μπορώ, ελεύθερες μέρες,
// όρια ανά τοποθεσία, φρένο 2 την εβδομάδα, και ΕΝΑ κυριακάτικο «Η εβδομάδα σου» αντί για δύο. Ο Δείκτης δεν αλλάζει.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
import { loadNew, plain, fakeMeteo } from './score-load.mjs';

const NOW = '2026-11-09T04:00:00Z', LOOSE = { wind: 30, wave: 2.5, gust: 45 }, TIGHT = { wind: 6, wave: 0.3, gust: 10 };
const P1 = { id: 'p1', name: 'Λάτσι', lat: 34.66, lon: 33.04 }, P2 = { id: 'p2', name: 'Πάφος', lat: 34.75, lon: 32.4 };
const srv = () => loadNew({ now: NOW, storage: null });
const base = o => Object.assign({ places: [P1], threshold: 56, pressure: false, turn: false, notified: {}, lang: 'el', limits: LOOSE }, o || {});
const sea = r => (r.msgs || []).filter(m => /^🌊/.test(m.title)), fish = r => (r.msgs || []).filter(m => /^🎣/.test(m.title));
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('without the new setting, or with «Καλό ψάρεμα», nothing changes', async () => {
  for (const seed of [41, 42, 43]) { const F = fakeMeteo(seed), a = plain(await srv().PF.checkPlaces(base(), F));
    assert.deepEqual(plain(await srv().PF.checkPlaces(base({ gd: { m: 'fish' } }), F)), a, 'gd fish seed ' + seed);
    { const b = plain(await srv().PF.checkPlaces(base({ gd: null, places: [Object.assign({}, P1, { gd: { m: 'fish', n: 3 } })] }), F)); assert.deepEqual([b.msgs, b.notified, b.title, b.body], [a.msgs, a.notified, a.title, a.body], 'gd inside places seed ' + seed); }
    assert.equal(sea({ msgs: a.msgs }).length, 0); assert.ok(!('gdm' in a) && !('nextSea' in a) && !Object.keys(a.notified).some(k => /sea/.test(k))); }
});

test('goodCfg: validates the setting; bad values fall back to the defaults (3 hours, daylight, every day)', () => {
  const { PF } = srv(), G = c => plain(PF.goodCfg(c));
  assert.deepEqual(G({}), { m: 'fish', hs: null, he: null, n: 3, wd: null, x: [] }); assert.deepEqual(G(null), G({}));
  assert.deepEqual(G({ gd: { m: 'sea', hs: 5, he: 11, n: 2, wd: [6, 0], x: ['2026-11-14', 'x', 5] } }), { m: 'sea', hs: 5, he: 11, n: 2, wd: [6, 0], x: ['2026-11-14'] });
  assert.deepEqual(G({ gd: { m: 'zzz', hs: 11, he: 5, n: 99, wd: [0, 1, 2, 3, 4, 5, 6] } }), { m: 'fish', hs: null, he: null, n: 3, wd: null, x: [] });
  assert.equal(G({ places: [{ lat: 1 }, { gd: { m: 'both' } }] }).m, 'both', 'the server reads it from inside the places');
  /* ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ m-notif-d2a (Α): τα όρια ανά τοποθεσία έρχονται στο p.pl (το p.lim προς τον server είναι τα γενικά όρια) */ assert.deepEqual(plain(PF.placeLim({ pl: { wind: 12, wave: 0.5, gust: 'a', z: 3 } })), { wind: 12, wave: 0.5 }); assert.equal(PF.placeLim({ pl: { wind: -1 } }), null); assert.equal(PF.placeLim({}), null);
});

test('«Καλή θάλασσα»: a message without the Index, only hours within the limits, at least N in a row, inside «hours I can go»', async () => {
  let n = 0;
  for (const seed of [41, 42, 43, 44]) for (const gd of [{ m: 'sea' }, { m: 'sea', hs: 5, he: 11, n: 2 }, { m: 'sea', n: 4 }]) {
    const S = srv(), F = fakeMeteo(seed), r = await S.PF.checkPlaces(base({ gd, threshold: 99 }), F), fc = await S.PF.getForecast(P1.lat, P1.lon, F, { days: 7, limits: LOOSE });
    assert.equal(fish(r).length, 0, 'no Index message in sea mode'); assert.equal(r.gdm, 'sea');
    const keys = Object.keys(r.notified).filter(k => /^p1:sea:/.test(k)); if (!keys.length) continue; n++;
    assert.equal(sea(r).length, 1, 'one message for all new days'); const m = sea(r)[0];
    assert.match(m.title, /^🌊 Καλή θάλασσα · Λάτσι$/); assert.ok(/Πρόγνωση εντός των ορίων σου\./.test(m.body) && !/δείκτης|score/i.test(m.body + m.full) && !/ασφαλ/i.test(m.body + m.full), m.full); assert.equal(m.kind, 'good');
    assert.match(m.full, /άνεμος ≤ 30 kn, ριπές ≤ 45 kn, κύμα ≤ 2,5 m/);
    const G = S.PF.goodCfg({ gd });
    for (const k of keys) { const d = fc.days.find(x => x.date === k.slice(7)), w = S.PF.seaWindow(d, G, fc.nowLocal); assert.ok(w && w.e - w.s + 1 >= G.n, k);
      for (const h of d.hours.filter(x => x.hr >= w.s && x.hr <= w.e)) { assert.equal(h.safe, true); if (G.hs != null) assert.ok(h.hr >= G.hs && h.hr < G.he, 'inside my hours'); else assert.ok(S.AS.daylight({ rise: d.rise, set: d.set }, h.hr), 'daylight'); } }
    /* δεύτερος έλεγχος με την ίδια κατάσταση: τίποτα ξανά */
    assert.equal(sea(await S.PF.checkPlaces(base({ gd, threshold: 99, notified: r.notified }), F)).length, 0); }
  assert.ok(n >= 6, 'cases with a good sea day: ' + n);
});

test('free days: weekdays I cannot go and switched-off dates never appear', async () => {
  const S = srv(), F = fakeMeteo(41), all = await S.PF.checkPlaces(base({ gd: { m: 'sea' } }), F), dates = Object.keys(all.notified).filter(k => /^p1:sea:/.test(k)).map(k => k.slice(7)).sort();
  assert.ok(dates.length >= 2, 'need at least two days: ' + dates);
  const off = dates[0], r = await S.PF.checkPlaces(base({ gd: { m: 'sea', x: [off] } }), F); assert.ok(!r.notified['p1:sea:' + off] && r.notified['p1:sea:' + dates[1]]);
  const wd = new Date(dates[1] + 'T12:00:00Z').getUTCDay(), r2 = await S.PF.checkPlaces(base({ gd: { m: 'sea', wd: [wd] } }), F), got = Object.keys(r2.notified).filter(k => /^p1:sea:/.test(k)).map(k => k.slice(7));
  assert.ok(got.length >= 1 && got.every(d => new Date(d + 'T12:00:00Z').getUTCDay() === wd), String(got));
  /* οι ελεύθερες μέρες ισχύουν και για το «Καλό ψάρεμα» */
  const f0 = await S.PF.checkPlaces(base({ threshold: 40 }), F), fd = Object.keys(f0.notified).filter(k => /^p1:\d{4}-/.test(k)).map(k => k.slice(3)).sort(); assert.ok(fd.length >= 1);
  const f1 = await S.PF.checkPlaces(base({ threshold: 40, gd: { m: 'fish', x: [fd[0]] } }), F); assert.ok(!f1.notified['p1:' + fd[0]]);
});

test('limits per place: a place with its own stricter limits gets fewer good-sea days; the other keeps the general ones', async () => {
  let fewer = 0;
  for (const seed of [41, 42, 43, 44, 45]) { const S = srv(), F = fakeMeteo(seed), cnt = (r, id) => Object.keys(r.notified).filter(k => k.indexOf(id + ':sea:') === 0).length;
    const a = await S.PF.checkPlaces(base({ gd: { m: 'sea' }, places: [P1, P2] }), F), b = await S.PF.checkPlaces(base({ gd: { m: 'sea' }, places: [P1, Object.assign({}, P2, { pl: TIGHT })] }), F);
    assert.equal(cnt(b, 'p1'), cnt(a, 'p1'), 'p1 unchanged'); assert.ok(cnt(b, 'p2') <= cnt(a, 'p2')); if (cnt(b, 'p2') < cnt(a, 'p2')) fewer++;
    const m = sea(b)[0]; if (m && cnt(b, 'p2') && !cnt(b, 'p1')) assert.match(m.full, /άνεμος ≤ 6 kn/); }
  assert.ok(fewer >= 3, 'stricter place limits removed days in ' + fewer + ' of 5');
  /* τα όρια της τοποθεσίας δεν αλλάζουν τον Δείκτη καμίας ώρας */
  const S = srv(), F = fakeMeteo(41), x = await S.PF.getForecast(P1.lat, P1.lon, F, { days: 7, limits: LOOSE }), y = await S.PF.getForecast(P1.lat, P1.lon, F, { days: 7, limits: TIGHT });
  assert.deepEqual(y.days.map(d => d.hours.map(h => h.bite)), x.days.map(d => d.hours.map(h => h.bite)));
});

test('«Και τα δύο»: the same day at the same place is announced once; brake: at most 2 good-sea messages in 7 days', async () => {
  for (const seed of [41, 42, 43]) { const S = srv(), F = fakeMeteo(seed), r = await S.PF.checkPlaces(base({ gd: { m: 'both' }, threshold: 40 }), F);
    const fd = Object.keys(r.notified).filter(k => /^p1:\d{4}-/.test(k)).map(k => k.slice(3)); assert.ok(fd.length >= 1);
    for (const m of sea(r)) for (const d of fd) assert.ok(m.full.indexOf(d.slice(8) + '/' + d.slice(5, 7)) < 0, 'day ' + d + ' is already in the fishing message'); }
  const S = srv(), F = fakeMeteo(41), CAP = '_seacap:z';
  const r1 = await S.PF.checkPlaces(base({ gd: { m: 'sea' } }), F); assert.equal(sea(r1).length, 1); assert.equal(r1.notified[CAP].length, 1);
  const two = Object.assign({}, r1.notified); Object.keys(two).filter(k => /:sea:/.test(k)).forEach(k => delete two[k]);
  const r2 = await S.PF.checkPlaces(base({ gd: { m: 'sea' }, notified: two }), F); assert.equal(sea(r2).length, 1); assert.equal(r2.notified[CAP].length, 2);
  const three = Object.assign({}, r2.notified); Object.keys(three).filter(k => /:sea:/.test(k)).forEach(k => delete three[k]);
  const r3 = await S.PF.checkPlaces(base({ gd: { m: 'sea' }, notified: three }), F); assert.equal(sea(r3).length, 0, 'third in the same week is held back');
  assert.ok(!Object.keys(r3.notified).some(k => /:sea:/.test(k)), 'held-back days are not marked, they go out later'); assert.equal(r3.notified[CAP].length, 2);
  const old = Object.assign({}, three); old[CAP] = [Date.parse(NOW) - 8 * 864e5, Date.parse(NOW) - 8 * 864e5];
  assert.equal(sea(await S.PF.checkPlaces(base({ gd: { m: 'sea' }, notified: old }), F)).length, 1, 'after 7 days it is free again');
});

test('«Άλλαξε η πρόγνωση»: a day announced as good sea that no longer has a long enough spell gets one message', async () => {
  const S = srv(), F = fakeMeteo(41), r1 = await S.PF.checkPlaces(base({ gd: { m: 'sea' } }), F), days = Object.keys(r1.notified).filter(k => /^p1:sea:/.test(k)); assert.ok(days.length);
  const r2 = await S.PF.checkPlaces(base({ gd: { m: 'sea' }, limits: { wind: 1, wave: 0.05, gust: 2 }, notified: r1.notified }), F), x = (r2.msgs || []).filter(m => /^⚠️ Άλλαξε η πρόγνωση/.test(m.title));
  assert.ok(x.length >= 1 && x.every(m => /Είχε προταθεί ως καλή θάλασσα\./.test(m.full)));
  const r3 = await S.PF.checkPlaces(base({ gd: { m: 'sea' }, limits: { wind: 1, wave: 0.05, gust: 2 }, notified: r2.notified }), F); assert.equal((r3.msgs || []).filter(m => /^⚠️/.test(m.title)).length, 0, 'once');
});

test('English texts; and the app sends the setting to the service worker and the server', async () => {
  const S = srv(), r = await S.PF.checkPlaces(base({ gd: { m: 'sea' }, lang: 'en' }), fakeMeteo(41)), m = sea(r)[0];
  assert.match(m.title, /^🌊 Good sea · /); assert.ok(/Forecast within your limits\./.test(m.body) && !/[α-ωΑ-Ω]/.test(m.body.replace('Λάτσι', '') + m.full.replace(/Λάτσι/g, '')), m.full);
  const av = rd('v4/alerts-view.js'); assert.match(av, /gd:gdSend\(\)/); assert.match(av, /p\.gd=gdSend\(\)/); /* ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ m-notif-ux1: στέλνεται μαζί και το ns (νυχτερινά όρια) */ assert.match(av, /if\(L\) o\.pl=L;/); /* ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ m-notif-d2a (Α) */
});

test('one Sunday «Η εβδομάδα σου», not two; the Index, getForecast, goodDays and findIdeal are untouched', () => {
  const job = rd('safety-job.mjs'), edge = rd('quick-processor-index.ts');
  for (const s of [job, edge]) { assert.equal(s.split("'Η εβδομάδα σου'").length - 1, 1); assert.ok(!s.includes("kind: 'week'") && !s.includes("const nid = 'week:'")); assert.ok(s.includes('res.nextSea') && s.includes('res.wkSea')); }
  const fc = rd('forecast.js'); assert.ok(fc.includes('function goodDays(fc,thr){ return fc.days.filter(d=>d.safe&&d.win&&d.best>=thr)'));
  assert.ok(edge.includes('function seaWindow(d,gd,nowLocal,lake)') && rd('watch-edge-index.ts').includes('function seaWindow(d,gd,nowLocal,lake)'));
});

// έλεγχος ChatGPT 21/12 (8,2 NO-GO → P1): μετακίνηση του διαστήματος, ελλιπή στοιχεία, υπενθύμιση
test('ChatGPT P1: an announced spell that moved (fewer than N common hours) gets «Άλλαξε η ώρα» once; the evening reminder says to check again', async () => {
  const S = srv(), F = fakeMeteo(41), g1 = { m: 'sea', hs: 5, he: 11, n: 3 }, g2 = { m: 'sea', hs: 13, he: 19, n: 3 };
  const r1 = await S.PF.checkPlaces(base({ gd: g1 }), F), k = Object.keys(r1.notified).filter(x => /^p1:sea:/.test(x)); assert.ok(k.length, 'announced');
  for (const x of k) assert.match(String(r1.notified[x]), /^\d+-\d+$/, 'the announced spell is kept');
  const r2 = await S.PF.checkPlaces(base({ gd: g2, notified: r1.notified }), F), mv = (r2.msgs || []).filter(m => /Άλλαξε η ώρα: τώρα \d\d:00–\d\d:00 \(ήταν \d\d:00–\d\d:00\)/.test(m.body));
  const gone = (r2.msgs || []).filter(m => /Δεν μένει πια αρκετό διάστημα/.test(m.body)); assert.ok(mv.length + gone.length >= 1, 'every announced future day is either moved or gone'); assert.ok(mv.length >= 1, 'moved: ' + JSON.stringify(r2.msgs.map(m => m.body)));
  assert.equal(sea(r2).filter(m => /^🌊 Καλή θάλασσα ·/.test(m.title)).length <= 1, true);
  const r3 = await S.PF.checkPlaces(base({ gd: g2, notified: r2.notified }), F); assert.equal((r3.msgs || []).filter(m => /Άλλαξε η ώρα/.test(m.body)).length, 0, 'once per new spell');
  /* υπενθύμιση το προηγούμενο βράδυ (ώρα server 21:00 τοπική) */
  const E = loadNew({ now: '2026-11-09T19:00:00Z', storage: null }), ra = await E.PF.checkPlaces(base({ gd: { m: 'sea' } }), F), tm = '2026-11-10';
  if (ra.notified['p1:sea:' + tm]) { const rb = await E.PF.checkPlaces(base({ gd: { m: 'sea' }, notified: ra.notified }), F), ev = (rb.msgs || []).filter(m => /^🌊 Αύριο [Α-Ωά-ώ]+ · /.test(m.title));
    assert.equal(ev.length, 1); assert.match(ev[0].body, /^Θάλασσα μέσα στα όριά σου \d\d:00–\d\d:00/); /* ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ m-notif-s3b: νέο σχήμα βραδινού· το «έλεγξε ξανά» μένει στο πλήρες κείμενο */ assert.match(ev[0].full, /έλεγξε ξανά την πρόγνωση πριν φύγεις/); assert.match(ev[0].full, /23:00–07:00/); }
});

test('ChatGPT P1: an hour with unknown wind, gusts or waves is never a good-sea hour (a lake needs no waves); a cancelled day gets no positive reminder', async () => {
  const { PF } = srv(), G = PF.goodCfg({ gd: { m: 'sea', hs: 6, he: 12, n: 3 } }), H = (o) => [6, 7, 8, 9, 10, 11].map(hr => Object.assign({ hr, t: '2026-11-12T' + String(hr).padStart(2, '0') + ':00', safe: true, wind: 5, gust: 8, wave: 0.2, code: 1 }, o && o(hr)));
  const D = hs => ({ date: '2026-11-12', rise: 380, set: 1000, hours: hs }), NL = '2026-11-09T06:00';
  assert.deepEqual(plain(PF.seaWindow(D(H()), G, NL)), { s: 6, e: 11, wind: 5, wave: 0.2, gust: 8 });
  assert.equal(PF.seaWindow(D(H(() => ({ wave: null }))), G, NL), null, 'unknown waves'); assert.ok(PF.seaWindow(D(H(() => ({ wave: null }))), G, NL, true), 'lake: no waves needed');
  assert.equal(PF.seaWindow(D(H(() => ({ gust: null }))), G, NL), null, 'unknown gusts'); assert.equal(PF.seaWindow(D(H(() => ({ code: null }))), G, NL, true), null, 'unknown weather code (a storm cannot be ruled out)'); assert.equal(PF.seaWindow(D(H(() => ({ code: undefined }))), G, NL), null); assert.equal(PF.seaWindow(D(H(() => ({ wind: null }))), G, NL, true), null, 'unknown wind');
  assert.deepEqual(plain(PF.seaWindow(D(H(hr => hr === 9 ? { wave: null } : null)), G, NL)), { s: 6, e: 8, wind: 5, wave: 0.2, gust: 8 }, 'a gap splits the spell');
  assert.equal(PF.seaWindow(D(H(hr => hr === 8 || hr === 9 ? { safe: false } : null)), G, NL), null, 'two spells of 2 hours are not 3 in a row');
  /* με κενά στα δεδομένα (fakeMeteo holes): κάθε ώρα του διαστήματος έχει όλα τα στοιχεία */
  for (const seed of [41, 44, 48]) { const S = srv(), F = fakeMeteo(seed, { holes: true }), fc = await S.PF.getForecast(P1.lat, P1.lon, F, { days: 7, limits: LOOSE });
    for (const d of fc.days) { const w = S.PF.seaWindow(d, S.PF.goodCfg({ gd: { m: 'sea' } }), fc.nowLocal); if (w) for (const h of d.hours.filter(x => x.hr >= w.s && x.hr <= w.e)) assert.ok([h.wind, h.gust, h.wave, h.code].every(v => typeof v === 'number'), d.date + ' ' + h.hr); } }
  /* μέρα που ακυρώθηκε: «Άλλαξε», και μετά καμία θετική υπενθύμιση */
  const E = loadNew({ now: '2026-11-09T19:00:00Z', storage: null }), F = fakeMeteo(41), ra = await E.PF.checkPlaces(base({ gd: { m: 'sea' } }), F);
  const rb = await E.PF.checkPlaces(base({ gd: { m: 'sea' }, limits: { wind: 1, wave: 0.05, gust: 2 }, notified: ra.notified }), F); assert.equal((rb.msgs || []).filter(m => /^🌊/.test(m.title)).length, 0);
  const rc = await E.PF.checkPlaces(base({ gd: { m: 'sea' }, notified: rb.notified }), F); assert.equal((rc.msgs || []).filter(m => /^🌊 Αύριο /.test(m.title)).length, 0, 'no reminder after «changed»');
});
