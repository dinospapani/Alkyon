/* m-past-fish (1/1/2027): ψάρια σε έξοδο που τελείωσε. Άγνωστη ώρα = ποτέ 12:00, καιρός εξόδου μόνο με πλήρη κάλυψη, θέση από τη διαδρομή μόνο όταν στέκει,
   και η προσωπική πρόγνωση δεν διαβάζει αυτές τις εξόδους ως «τίποτα». Τρέχουν τα πραγματικά common.js, sea-tools.js (biteMs), personal.js. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), H = 3600000, M = 60000, D = '2026-12-31', S0 = Date.UTC(2026, 11, 31, 4, 30);   /* 06:30 ώρα Κύπρου */
const db = { trips: [], bites: [] };
const AK = { T: el => el, EN: false, ls: { get: (k, d) => d, set() {}, raw: () => null }, h: () => ({ append() {} }), pad: n => String(n).padStart(2, '0'), prof: () => 'boat', pest: () => false, on() {}, emit() {}, num: (v, d) => (+v).toFixed(d), store: { raw: k => db[k] || [], get: (k, id) => (db[k] || []).find(x => x.id === id), act: () => [] } };
const w = { AK, console, document: { addEventListener() {} }, setTimeout: () => 0, addEventListener() {} }; w.window = w; w.globalThis = w; vm.createContext(w);
vm.runInContext('(function(){var B=window.AK;function today(){return "2027-01-01";}' + SRC('v4/sea-tools.js').match(/^function biteMs\(b\)\{.*$/m)[0] + ' B.biteMs=biteMs;})()', w);
vm.runInContext(SRC('v4/common.js'), w); vm.runInContext(SRC('personal.js'), w);
const F = AK.pastFish, PP = w.PP, J = x => JSON.parse(JSON.stringify(x));
const trip = x => Object.assign({ id: 't1', date: D, startMs: S0, endMs: S0 + 5 * H, tz: 120, manual: true, count: 0, prof: 'boat' }, x || {});
const fish = x => Object.assign({ id: 'b' + Math.random(), date: D, time: '08:00', tz: 120, species: 'Σαργός', trip: 't1', lat: 34.7, lon: 32.4 }, x || {});
const hh = t => F.hours(t).map(m => F.wall(m, F.tz(t)).slice(11)).join();

test('ώρες της εξόδου: η αρχή όταν απέχει ≥ 15′, πάνω από τα μεσάνυχτα, χωρίς ώρες καμία', () => {
  assert.equal(hh(trip()), '06:30,07:00,08:00,09:00,10:00,11:00');
  assert.equal(hh(trip({ startMs: S0 + 20 * M })), '07:00,08:00,09:00,10:00,11:00');
  const n = trip({ startMs: Date.UTC(2026, 11, 31, 20, 15), endMs: Date.UTC(2027, 0, 1, 0, 30) });
  assert.equal(F.hours(n).map(m => F.wall(m, 120)).join(), '2026-12-31T22:15,2026-12-31T23:00,2027-01-01T00:00,2027-01-01T01:00,2027-01-01T02:00');
  assert.equal(hh(trip({ startMs: S0, endMs: S0 + 10 * M })), '06:30'); assert.equal(F.hours(trip({ startMs: undefined, endMs: undefined })).length, 0);
  assert.equal(F.toMs(F.wall(S0, 120), 120), S0); assert.equal(hh(trip({ tz: 60 })), '05:30,06:00,07:00,08:00,09:00,10:00', 'στην ώρα του τόπου της εξόδου');
});
test('άγνωστη ώρα: το biteMs δεν δίνει μεσημέρι· τα παλιά ψάρια χωρίς ώρα μένουν όπως ήταν', () => {
  assert.ok(Number.isNaN(AK.biteMs(fish({ time: '', tq: 'none' })))); assert.equal(AK.biteMs(fish({ time: '' })), Date.UTC(2026, 11, 31, 10)); assert.equal(AK.biteMs(fish({ tq: 'h' })), Date.UTC(2026, 11, 31, 6));
  assert.equal(F.timeTx(fish({ tq: 'h' })), '~08:00'); assert.equal(F.timeTx(fish({ time: '', tq: 'none' })), 'άγνωστη ώρα'); assert.equal(F.timeTx(fish()), '08:00');
});
test('άγνωστη ώρα: ανήκει στην έξοδό της και σε καμία άλλη', () => {
  db.trips = [trip(), trip({ id: 't2', startMs: Date.UTC(2026, 11, 31, 9), endMs: Date.UTC(2026, 11, 31, 11) })]; db.bites = [fish({ id: 'x', time: '', tq: 'none', cnt: 3 }), fish({ id: 'y', time: '', tq: 'none', trip: undefined })];
  return Promise.resolve().then(() => { assert.equal(AK.tripFish.count(db.trips[0]), 3); assert.equal(AK.tripFish.count(db.trips[1]), 0); });
});
test('θέση: ακριβής από τη διαδρομή, «περίπου» μόνο όταν στεκόταν, άγνωστη μόνο σε μικρή διαδρομή', () => {
  const g = trip({ manual: false, track: [], trackT: [] }); for (let i = 0; i <= 30; i++) { g.track.push([34.7 - (i < 12 ? 0 : (i - 12) * 0.005), 32.4]); g.trackT.push(i * 600); }
  const at = (h, m) => J(F.posAt(g, S0 + h * H, m));
  assert.deepEqual(at(0.5, 'h'), { lat: 34.7, lon: 32.4, ap: false }); assert.equal(at(3.5, 'h').ap, true); assert.equal(at(3.5, 'exact').ap, false); assert.equal(at(1, 'none'), null);
  assert.equal(at(3.5 + 1 / 12, 'exact').ap, true, 'εν κινήσει, στίγμα 5′ μακριά: κατά προσέγγιση'); assert.equal(at(0.5 + 1 / 12, 'exact').ap, false, 'στεκόταν: ακριβής');
  assert.equal(at(9, 'exact'), null, 'έξω από τη διαδρομή'); const s = trip({ track: g.track.slice(0, 10), trackT: g.trackT.slice(0, 10) }); assert.equal(F.posAt(s, S0, 'none').ap, true);
  assert.deepEqual(J(F.posAt(trip({ lat: 34.7, lon: 32.4 }), S0, 'h')), { lat: 34.7, lon: 32.4, ap: true }); assert.equal(F.posAt(trip(), S0, 'h'), null);
  assert.equal(F.posAt(trip({ track: [[34.7, 32.4], [34.7, 32.4]], trackT: [0, 4 * 3600] }), S0 + 2 * H, 'exact'), null, 'κενό GPS: καμία θέση');
});
test('εύρος εξόδου: μόνο όταν υπάρχει ΚΑΘΕ ώρα· η διαδρομή ως 10 km', () => {
  const t = trip(), w0 = F.span(t), T = []; for (let x = w0.a; x <= w0.e; x += H) T.push(x); const S = { t: T, wind: T.map((_, i) => 5 + i) };
  assert.deepEqual(J(F.range(S, t, 'wind')), [5, 5 + T.length - 1]); assert.equal(F.range({ t: T, wind: S.wind.map((v, i) => i === 2 ? null : v) }, t, 'wind'), null); assert.equal(F.range({ t: T.slice(1), wind: S.wind.slice(1) }, t, 'wind'), null); assert.equal(F.range(S, t, 'wave'), null);
  const at = { lat: 34.7, lon: 32.4 }; assert.equal(F.cover(t, at), ''); assert.equal(F.cover(t, { lat: null }), 'pos'); assert.equal(F.cover(trip({ startMs: 0 }), at), 'times'); assert.equal(F.cover(trip({ endMs: S0 + 19 * H }), at), 'long');
  assert.equal(F.cover(trip({ track: [[34.7, 32.4], [34.6, 32.4]], trackT: [0, 3600] }), at), 'route'); assert.equal(F.cover(trip({ track: [[34.7, 32.4], [34.65, 32.4]], trackT: [0, 3600] }), at), '');
});
test('μάθηση: έξοδος με ψάρι άγνωστης ώρας μένει έξω· παλιά έξοδος με ψάρια ένα ένα δεν είναι μηδέν', () => {
  const o = { utcMin: 120 }, n = (t, b) => PP.build(t, b, o).progress;
  assert.equal(n([trip()], [fish({ cnt: 4 }), fish()]).catches, 5); assert.equal(n([trip({ count: 9 })], [fish()]).catches, 9, 'το μεγαλύτερο, όχι άθροισμα'); assert.equal(n([trip()], []).catches, 0);
  const u = n([trip(), trip({ id: 't3', startMs: S0 + 24 * H, endMs: S0 + 26 * H })], [fish({ time: '', tq: 'none' })]); assert.equal(u.sessions, 1); assert.equal(u.hours, 2);
  const live = trip({ id: 'a', sid: 'SA', manual: false }); assert.equal(n([live], [fish({ trip: 'SA' })]).catches, 1); assert.equal(n([live], [fish({ trip: 'SA' }), fish({ trip: 'SA', time: '', tq: 'none' })]).sessions, 0);
});
