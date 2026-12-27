/* m-log-stats (25/12/2026): σωστοί αριθμοί στα Στατιστικά. Τρέχουν τα πραγματικά store.js, sea-tools.js (biteMs), common.js, effort.js, rate.js, insights.js. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const D = '2026-12-20', T0 = Date.UTC(2026, 11, 20, 5, 0), M = 60000, H = 60 * M;   /* 07:00 ώρα Κύπρου */
const P = n => String(n).padStart(2, '0');
const at = min => { const d = new Date(T0 + min * M + 2 * H); return { date: d.toISOString().slice(0, 10), time: P(d.getUTCHours()) + ':' + P(d.getUTCMinutes()), tz: 120 }; };
const bite = (id, min, x) => Object.assign({ id }, at(min), { species: 'Σαργός', prof: 'boat', _u: 1 }, x || {});
const trip = (id, a, b, x) => Object.assign({ id, sid: 'S' + id, date: at(a).date, startMs: T0 + a * M, endMs: T0 + b * M, prof: 'boat', tz: 120, _u: 1 }, x || {});
function app(trips, bites) {
  const mem = new Map([['alkyon-trips', JSON.stringify(trips)], ['alkyon-bites', JSON.stringify(bites)]]), subs = {};
  const ls = { get: (k, d) => mem.has(k) ? JSON.parse(mem.get(k)) : d, set: (k, v) => { mem.set(k, JSON.stringify(v)); return true; }, raw: k => mem.get(k) ?? null };
  const h = (tag, a, ...k) => { const e = { tag, a: a || {}, k: k.flat().filter(Boolean), append(...x) { e.k.push(...x.filter(Boolean)); } }; e.all = () => [e].concat(...e.k.filter(x => x.all).map(x => x.all())); e.tx = () => e.all().map(x => x.a.text || '').filter(Boolean); return e; };
  const AK = { T: el => el, EN: false, ls, h, num: (v, d) => Number(v).toFixed(d).replace('.', ','), pad: P, prof: () => 'boat', pest: b => !!b.pest, views: {}, on: (n, f) => (subs[n] = subs[n] || []).push(f), emit: (n, d) => (subs[n] || []).forEach(f => f(d)), toast() {} };
  const w = { AK, dataName: n => ({ 'European squid': 'Καλαμάρι' }[n] || n), addEventListener() {}, document: { addEventListener() {}, hidden: true }, navigator: { webdriver: true }, localStorage: { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), length: 0 }, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, console, fetch: () => Promise.reject(new Error('off')), Promise, Date, URL };
  w.window = w; vm.createContext(w);
  vm.runInContext(SRC('v4/store.js'), w);
  const st = SRC('v4/sea-tools.js'); vm.runInContext('(function(){var B=window.AK;function today(){return "2026-12-25";}' + st.match(/^function biteMs\(b\)\{.*$/m)[0] + ' B.biteMs=biteMs;})()', w);
  for (const f of ['common', 'spgroup', 'effort', 'rate', 'insights']) vm.runInContext(SRC('v4/' + f + '.js'), w);
  const S = AK.store, E = AK.effort, B = () => S.raw('bites').filter(b => !b.deleted), T = () => S.raw('trips').filter(t => !t.deleted);
  return { AK, S, E, B, T, R: AK.rate, trip: id => S.get('trips', id), info: id => E.info(S.get('trips', id), B()), sum: () => E.summary(T(), B(), B()), hours: () => E.by(T(), B(), m => new Date(m + 2 * H).getUTCHours()) };
}
const plain = x => JSON.parse(JSON.stringify(x)), near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' ≠ ' + b), whySum = o => Object.values(o.why).reduce((a, b) => a + b, 0);

test('τα νούμερα του βίντεο: 72 = 41 με καλάμι + 31 με εργαλεία, 20 ψάρια σε 48,2 ώρες = 0,41 (όχι 6,16)· 11 από 15· λίστα που αθροίζει 41', () => {
  const day = 1440, tr = [], bi = [];
  for (let i = 0; i < 15; i++) tr.push(trip('r' + i, -i * day, -i * day + (i < 14 ? 192 : 204), i % 2 ? {} : { sid: undefined }));   /* 14 × 3,2 + 3,4 = 48,2 */
  tr.push(trip('g1', -20 * day, -20 * day + 480, { gear: [{}], manual: true }), trip('g2', -21 * day, -21 * day + 480, { gear: [{}], manual: true }));
  for (let i = 0; i < 10; i++) bi.push(bite('f' + i, -i * day + 30, { cnt: 2, kg: i < 9 ? 5.8 : 5.6, trip: i % 2 ? 'Sr' + i : 'r' + i }));
  bi.push(bite('sq', -10 * day + 20, { species: 'European squid', latin: 'Loligo vulgaris', cnt: 20, kg: 20, trip: 'r10' }), bite('lone', -40 * day, { species: 'Σφυρίδα', kg: 4 }));
  bi.push(bite('n1', -20 * day + 60, { gear: 'x', cnt: 16, trip: 'Sg1' }), bite('n2', -21 * day + 60, { gear: 'x', cnt: 15, trip: 'Sg2' }));
  const o = app(tr, bi).sum();
  assert.deepEqual([o.all, o.rod, o.gear, o.trips, o.rTrips, o.rHit, o.rFish], [72, 41, 31, 17, 15, 11, 20]); near(o.h, 48.2);
  assert.equal(o.fph.toFixed(2), '0.41'); assert.equal(o.kph.toFixed(1), '1.2'); assert.equal(o.kphs, 'full');
  assert.deepEqual([o.why.rate, o.why.ceph, o.why.none, o.noTrip, o.ceph, o.cephKg], [20, 20, 1, 1, 20, 20]); assert.equal(whySum(o), 41);
});
test('undefined===undefined: δύο έξοδοι χωρίς sid και ψάρι χωρίς έξοδο = σε καμία· χωρίς AK (Node, Admin) το ίδιο', () => {
  const tr = [trip('1', 0, 60, { sid: undefined }), trip('2', 200, 260, { sid: undefined })], bi = [bite('x', 900), bite('a', 10, { trip: '1' })];
  const a = app(tr, bi), o = a.sum(); assert.equal(o.rFish, 1); assert.equal(o.why.none, 1); assert.equal(a.info('2').fish, 0);
  const w = {}; w.window = w; vm.createContext(w); vm.runInContext(SRC('v4/spgroup.js') + '\n' + SRC('v4/effort.js'), w);
  assert.deepEqual(tr.map(t => w.AlkyonEffort.info(t, bi).fish), [1, 0]);
});
test('παλιό ψάρι κοντά σε δύο εξόδους: μία φορά, στην πλησιέστερη· οι ώρες και των δύο μετρούν· με καλάμι κερδίζει την έξοδο εργαλείου', () => {
  const a = app([trip('1', 0, 60, { count: 1 }), trip('2', 65, 120, { count: 1 })], [bite('o', 64)]), o = a.sum();
  assert.equal(o.rFish, 1); assert.equal(a.info('1').fish + a.info('2').fish, 1); assert.equal(a.info('2').fish, 1); assert.equal(o.rTrips, 2); near(o.h, 115 / 60); assert.equal(a.hours().fish, 1);
  const g = app([trip('g', -60, 300, { gear: [{}], manual: true }), trip('r', 0, 60)], [bite('o', 30)]); assert.equal(g.info('r').fish, 1); assert.equal(g.sum().why.rate, 1);
});
test('πλήθος χωρίς εγγραφές (πληκτρολογημένα 12, ρολόι με 5): έξω από τον ρυθμό, και στα σύνολα χωριστά', () => {
  const a = app([trip('1', 0, 360, { sid: undefined, manual: true, count: 12 }), trip('2', 500, 560, { src: 'watch', count: 5 }), trip('3', 700, 760)], [bite('a', 10, { trip: '1' }), bite('b', 710, { trip: 'S3' })]), o = a.sum();
  assert.deepEqual([o.tx.typed, o.bare, o.rTrips, o.rFish, o.rod, o.why.typed], [2, 16, 1, 1, 2, 1]); near(o.h, 1); assert.equal(whySum(o), o.rod);
});
test('αιτίες χωριστά: εργαλείο, «δεν τα έγραψα», χωρίς ώρες· καλάμι μέσα σε έξοδο εργαλείου δεν λέγεται «δεν τα έγραψα»', () => {
  const a = app([trip('g', 0, 60, { gear: [{}], manual: true }), trip('u', 200, 260, { fish0: 'unlogged' }), trip('n', 400, 460, { endMs: null })], [bite('a', 10, { trip: 'Sg' }), bite('b', 210, { trip: 'Su' }), bite('c', 410, { trip: 'Sn' })]), o = a.sum();
  assert.deepEqual(plain(o.tx), { gear: 1, unlogged: 1, typed: 0, noh: 1 }); assert.deepEqual([o.why.gear, o.why.unlogged, o.why.noh], [1, 1, 1]); assert.equal(o.fph, null); assert.equal(whySum(o), 3);
});
test('παύση 3 από 6 ώρες: οι ώρες ανά συνθήκη αθροίζουν στη Σύνοψη', () => {
  const a = app([trip('1', 0, 360, { pauseMs: 3 * H })], [bite('a', 10, { trip: 'S1' })]), b = a.hours();
  near(a.sum().h, 3); near(b.h, 3); near(Object.values(b.m).reduce((s, x) => s + x.h, 0), 3);
});
test('ψάρι 7′ μετά το τέλος: στην τελευταία ώρα· 40′ μετά: στη Σύνοψη, όχι σε συνθήκη («εκτός ωρών»)', () => {
  const b = app([trip('1', 0, 60)], [bite('a', 67, { trip: 'S1' }), bite('b', 100, { trip: 'S1', cnt: 2 })]); const r = b.hours();
  assert.equal(b.sum().rFish, 3); assert.equal(r.fish, 1); assert.equal(r.out, 2); assert.equal(r.m[7].fish, 1);
});
test('έξοδος 31/12 → 1/1: το ψάρι στις 00:30 ακολουθεί την ημερομηνία της εξόδου του', () => {
  const s = (Date.UTC(2026, 11, 31, 20, 0) - T0) / M, a = app([trip('1', s, s + 240)], [bite('a', s + 150, { trip: 'S1' }), bite('b', s + 160)]);
  assert.equal(a.S.get('bites', 'a').date, '2027-01-01'); assert.deepEqual(a.B().map(b => a.E.dateOf(b)), ['2026-12-31', '2026-12-31']);
});
test('κιλά ανά ώρα: όλα με κιλά σκέτο, 80–99% «τουλάχιστον», κάτω από 80% τίποτα· όσα άφησες δεν μετρούν', () => {
  const k = (w, all, x) => app([trip('1', 0, 120)], Array.from({ length: all }, (_, i) => bite('b' + i, 5 + i, { trip: 'S1', kg: i < w ? 1 : undefined })).concat(x || [])).sum();
  assert.deepEqual([k(10, 10).kphs, k(8, 10).kphs, k(7, 10).kphs, k(0, 3).kphs], ['full', 'min', null, null]); near(k(8, 10).kph, 4);
  near(k(10, 10, [bite('r', 50, { trip: 'S1', rel: true, kg: 9 })]).kph, 5);
});
test('ψάρια άλλου χρήστη (Admin): μετρούν μόνο όσα δόθηκαν, όχι του κινητού', () => {
  const a = app([trip('1', 0, 60)], [bite('a', 10, { trip: 'S1' }), bite('b', 20, { trip: 'S1' })]);
  assert.equal(a.E.info(a.trip('1'), [a.S.get('bites', 'a')]).fish, 1);
  const o = trip('Z', 0, 60); assert.equal(a.E.info(o, [bite('q', 10, { trip: 'SZ' }), bite('w', 10)]).fish, 1);
});
test('t.hc: μετά από «Διόρθωση ωρών» δεν χρησιμοποιείται και ξαναζητιέται· χωρίς στοιχεία καιρού (na) δεν ξαναζητιέται ώσπου να αλλάξουν οι ώρες', () => {
  const sl0 = T0, hc = n => ({ v: 1, h: Array.from({ length: n }, (_, i) => ({ t: sl0 + i * H, dh: 1, w: 5, mq: 1 })) });
  const c = { cond0: { lat: 35, lon: 33 } }, a = app([trip('1', 0, 180, { ...c, hc: hc(3) })], [bite('a', 10, { trip: 'S1' })]), tb = () => a.R.table(a.T(), a.B()).all;
  assert.deepEqual([tb().h, tb().fish], [3, 1]); assert.equal(a.AK.rateJob.todo().length, 0);
  a.S.save('trips', { ...a.trip('1'), endMs: T0 + 300 * M }); assert.equal(tb().h, 0); assert.equal(a.AK.rateJob.todo().length, 1);
  a.S.save('trips', { ...a.trip('1'), hc: { v: 1, na: 1, own: 1, n: 5, t0: T0 } }); assert.equal(a.AK.rateJob.todo().length, 0);
  a.S.save('trips', { ...a.trip('1'), endMs: T0 + 400 * M }); assert.equal(a.AK.rateJob.todo().length, 1);
  a.S.save('trips', { ...a.trip('1'), hc: { v: 1, na: 1 } }); assert.equal(a.AK.rateJob.todo().length, 0, 'παλιό na μένει τελειωμένο');
});
test('έξοδος χωρίς sid, cond0, διαδρομή: θέση μόνο από δικό της ψάρι· το παλιό hc της ξαναϋπολογίζεται μία φορά', () => {
  const hc = { v: 1, h: [{ t: T0, dh: 1 }] }, L = { lat: 35, lon: 33 };
  const a = app([trip('1', 0, 60, { sid: undefined, hc })], [bite('far', 900, L)]); assert.equal(a.AK.rateJob.todo().length, 0, 'καμία θέση → δεν υπολογίζεται'); assert.equal(a.R.table(a.T(), a.B()).all.h, 0);
  a.S.save('bites', bite('own', 10, { ...L, trip: '1' })); assert.equal(a.AK.rateJob.todo().length, 1);
  a.S.save('trips', { ...a.trip('1'), hc: { ...hc, own: 1 } }); assert.equal(a.AK.rateJob.todo().length, 0); assert.equal(a.R.table(a.T(), a.B()).all.h, 1);
});
test('κεφαλόποδα: έξω από κάρτες και Σύνοψη, μέσα στο table χωρίς φίλτρο (B.rateTip, όπως πριν)· NEED / SPMIN ίδια', () => {
  const hc = { v: 1, h: [{ t: T0, dh: 1, mq: 1 }] }, a = app([trip('1', 0, 60, { hc, cond0: { lat: 35, lon: 33 } })], [bite('a', 10, { trip: 'S1' }), bite('q', 20, { trip: 'S1', species: 'European squid', cnt: 5 })]);
  assert.equal(a.R.table(a.T(), a.B()).all.fish, 6); assert.equal(a.R.table(a.T(), a.B(), null, null, b => !a.E.isCeph(b)).all.fish, 1); assert.equal(a.sum().rFish, 1);
  assert.deepEqual(plain([a.R.NEED, a.R.SPMIN, a.R.K]), [{ hours: 15, sessions: 6, catches: 10 }, 12, 4]);
  for (const s of ['Χταπόδι', 'Σουπιά', 'Θράψαλο', 'Καλαμάρι']) assert.ok(a.E.isCeph({ species: s })); assert.ok(!a.E.isCeph({ species: 'Σαργός' }));
});
const rows = (a, L, o) => { const h = a.AK.h('div'); a.AK.rateRows(h, L, o); return { bars: h.all().filter(x => x.a.class === 'bt').length, tx: h.tx() }; };
const A = { lab: 'σταθερή', h: 40, fish: 12, trips: 5 }, C = { lab: 'ανεβαίνει', h: 60, fish: 10, trips: 4 }, F = { lab: 'πέφτει', h: 5.9, fish: 9, trips: 3 };
test('όριο δείγματος: μπάρα και «Ένδειξη» μόνο με 2+ συνθήκες πάνω από 3 εξόδους, 6 ώρες, 10 ψάρια· ποτέ «καλύτερο»', () => {
  const a = app([], []); let r = rows(a, [A, C, F]);
  assert.equal(r.bars, 2); assert.ok(r.tx.includes('Ένδειξη: 0,30 την ώρα με «σταθερή», 0,17 με «ανεβαίνει».')); assert.ok(!/καλύτερ/i.test(r.tx.join()));
  r = rows(a, [A, F]); assert.equal(r.bars, 0); assert.ok(r.tx.includes('1,53 την ώρα'), 'σκέτη διαίρεση'); assert.ok(r.tx.includes('9 ψάρια σε 5,9 ώρες · 3 έξοδοι'));
  assert.ok(r.tx.includes('Λίγα στοιχεία ακόμη για σύγκριση. Πιο κοντά είναι «πέφτει»: λείπουν 1 ψάρι και 0,1 ώρες.'), r.tx.join('\n'));
  r = rows(a, [A, { ...F, h: 7 }]); assert.ok(r.tx.includes('Λίγα στοιχεία ακόμη για σύγκριση. Πιο κοντά είναι «πέφτει»: λείπει 1 ψάρι.'));
  r = rows(a, [A]); assert.equal(r.bars, 0); assert.ok(r.tx.some(t => /δεύτερη συνθήκη/.test(t)));
  assert.ok(a.E.enough({ trips: 3, h: 6, fish: 10 }) && !a.E.enough({ trips: 3, h: 5.96, fish: 10 }), 'πριν από τη στρογγυλοποίηση');
});
test('Σελήνη: ίδιοι αριθμοί με το «Φεγγάρι» της κάρτας ρυθμού, 4 φάσεις· χωρίς ψάρι δεν βγαίνει', () => {
  const a = app([trip('1', 0, 120)], [bite('a', 10, { trip: 'S1', cnt: 3 })]), c = a.AK.moonCard(a.T());
  assert.ok(c.tx().some(t => /^3 ψάρια σε 2,0 ώρες · 1 έξοδος$/.test(t)), c.tx().join('\n')); assert.equal(app([trip('1', 0, 60)], []).AK.moonCard(), null);
  const w = app([trip('1', 0, 60)], [bite('x', 900, { cnt: 12 })]).AK.moonCard(); assert.ok(w && w.tx().some(t => /γραμμένες ώρες/.test(t)), 'ψάρια χωρίς ώρες: η κάρτα μένει');
  const z = app([trip('1', 0, 60)], [bite('x', 200, { trip: 'S1', cnt: 12 })]); assert.ok(z.AK.moonCard(z.T(), 'σαργός') && z.AK.moonCard(z.T(), 'Σαργός'), 'είδος μόνο εκτός ωρών: όχι null');
});
test('έξοδος που τρέχει: το ψάρι της δεν λέγεται «χωρίς έξοδο»· εργαλείο χωρίς έξοδο μετρά χωριστά· παλιό ψάρι ανάμεσα σε δύο: αλίευμα σε 1 από 2· χωρίς ώρα: σε κανένα δίωρο', () => {
  const a = app([trip('1', 0, 60)], [bite('l', 500, { trip: 'live1' }), bite('n', 600, { gear: 'x', cnt: 31 }), bite('q', 0, { trip: 'S1', time: '' })]); a.AK.ls.set('alkyon-safe', { active: true, id: 'live1' });
  const o = a.sum(); assert.deepEqual([o.live, o.noTrip, o.why.live, o.why.none, o.noTripG], [1, 0, 1, 0, 31]); assert.equal(whySum(o), o.rod); assert.equal(a.hours().out, 1); assert.equal(o.rFish, 1);
  assert.equal(app([trip('1', 0, 60), trip('2', 65, 120)], [bite('o', 64)]).sum().rHit, 1);
});
