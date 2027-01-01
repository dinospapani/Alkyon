/* m-tz-repair (Dinos 30/12/2026): 43 παλιά ψάρια με tz 120 αντί 180 και 27 έξοδοι ±60′ γύρω τους. Τρέχουν τα πραγματικά flags.js, tzh.js, syncmerge.js, store.js,
   sea-tools.js (biteMs), tzfix.js· ο καιρός είναι ψεύτικος. Ολόκληρη η ροή με τον πραγματικό υπολογισμό καιρού: tests/run.py «m-tz-repair». */
process.env.TZ = 'Asia/Nicosia';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), H = 3600000, J = x => JSON.parse(JSON.stringify(x));
const ID = n => Date.UTC(2026, 10, 20, 10, n).toString(36) + 'ab' + n;   /* γράφτηκε 20/11, χειμερινή ώρα */
const fish = (n, x) => Object.assign({ id: ID(n), date: '2025-08-10', time: '09:00', tz: 120, lat: 34.7, lon: 32.5, species: 'Σαργός', kg: 1.2, notes: 'σημ', prof: 'shore', src: 'v4', wind: 9, wdeg: 200, gust: 12, press: 1010, ptrend: 'rise', wave: 0.4, sst: 26, tide: 'up', cloud: 'part', temp: 28,
  cond: { v: 2, src: 'era5', gv: 1 }, cond1: { at: 1 }, pdyn: { v: 1, model: {} }, cdyn: { v: 1 }, wx: { v: 1, t0: 5 }, wxNA: false, sunAlt: 20, satCloud: 1, seaObs: { cat: 'oil' }, win: { a: '08:30', b: '09:30' }, winx: { v: 2, k: ['x'] }, pb: { hpa: 1011 }, hist: true, _u: 1000 }, x || {});
const OLD = Date.UTC(2025, 7, 10, 7), NEW = OLD - H;
const trip = (id, x) => Object.assign({ id, date: '2025-08-10', fromCatches: true, startMs: OLD - H, endMs: OLD + H, count: 1, lat: 34.7, lon: 32.5, cond0: { ptrend: 'rise', wind: 9, lat: 34.7, lon: 32.5 }, hc: { v: 1, h: [{ t: 1 }] }, condH: [[1, 'rise', 9]], notes: 'n', _u: 900 }, x || {});
function app({ bites = [], trips = [], listB, listT, on = { who: ['*'] }, wx, uid = 'u1', quota } = {}) {
  const mem = new Map([['alkyon-bites', JSON.stringify(bites)], ['alkyon-trips', JSON.stringify(trips)]]), subs = {}, toasts = [], sheets = [], calls = [], flags = {};
  const ls = { get: (k, d) => mem.has(k) ? JSON.parse(mem.get(k)) : d, set: (k, v) => { if (quota && quota(k, v)) return false; mem.set(k, JSON.stringify(v)); return true; } };
  const h = (tag, a, ...k) => ({ tag, a: a || {}, k: k.flat().filter(Boolean) });
  const AK = { T: el => el, EN: false, ls, h, pad: n => String(n).padStart(2, '0'), prof: () => 'boat', pest: () => false, views: {}, on: (n, f) => (subs[n] = subs[n] || []).push(f), emit: (n, d) => (subs[n] || []).forEach(f => f(d)), toast: m => toasts.push(m), sheet: o => { sheets.push(o); return { close() {} }; }, ask: () => Promise.resolve(true) };
  const doc = { addEventListener() {}, hidden: false, open: false, querySelector() { return doc.open ? {} : null; } }, nav = { onLine: true, webdriver: true };
  const w = { AK, addEventListener() {}, document: doc, navigator: nav, localStorage: { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: k => mem.delete(k), key: () => null, length: 0 }, setTimeout: (f, ms) => ms < 50 ? setTimeout(f, ms) : 0, clearTimeout() {}, setInterval: () => 0, location: { href: 'https://x/', hash: '' }, fetch: () => Promise.reject(new Error('net')), console, URL, Promise, JSON, Math };
  w.window = w; vm.createContext(w); mem.set('alkyon-sess', JSON.stringify({ access_token: 'a', uid }));
  for (const f of ['flags', 'tzh', 'syncmerge', 'store']) vm.runInContext(SRC('v4/' + f + '.js'), w);
  vm.runInContext('(function(){var B=window.AK;' + SRC('v4/sea-tools.js').match(/^function biteMs\(b\)\{.*$/m)[0] + ' B.biteMs=biteMs;})()', w);
  const val = ms => ({ flat: { wind: 7, wdeg: 190, gust: 10, press: 1009.5, ptrend: 'stable', cloud: 'clear', temp: 27 }, cond: { v: 2, src: 'era5', gv: 1, at: 1, ms } });
  AK.oldCond = { fp: () => 'fp', calc: (la, lo, ms) => { calls.push(ms); return Promise.resolve(wx ? wx(ms, calls.length) : val(ms)); } };
  AK.pdynJob = { calc: (b, ms) => Promise.resolve({ pdyn: { v: 1, ms }, cdyn: { v: 1, ms } }) }; AK.rateJob = { step() {} };
  w.AlkyonBiteWx = { fetch: (la, lo, ms) => Promise.resolve({ v: 1, t0: ms }), wxPatch: (b, x) => ({ wx: x, wxNA: false, sunAlt: 10 }), moonLight: () => ({ alt: 1 }), satCloud: () => Promise.resolve(null) };
  AK.cloud.sync = () => { ls.set('alkyon-sync-full', { uid, t: Date.now() }); flags.synced = (flags.synced || 0) + 1; return Promise.resolve(); }; AK.cloud.state = () => ({ err: !!flags.syncErr });
  AK.flags._on(on ? { tzrepair: on } : {});
  vm.runInContext(SRC('v4/tzfix.js'), w); const Z = AK.tzFix; Z._.set({ b: listB || bites.map(b => b.id), t: listT || trips.map(t => t.id), gap: 1 });
  return { AK, win: w, Z, X: Z._, S: AK.store, doc, nav, toasts, sheets, calls, flags, mem, val, b: i => AK.store.get('bites', bites[i].id), t: i => AK.store.get('trips', trips[i].id) };
}
const FX = app().AK.tzh.FX, drop = (o, ...k) => { o = J(o); k.flat().forEach(x => delete o[x]); return o; };

test('κλειστή λίστα: 43 ψάρια, 27 έξοδοι, και κανένα ωμό id στο δημόσιο αρχείο', () => { const s = SRC('v4/tzfix.js'); const m = vm.runInNewContext('[' + s.match(/var LB='([^']*)'/)[0].slice(7) + ',' + s.match(/LT='([^']*)'/)[0].slice(3) + ']'); assert.deepEqual([...m].map(x => new Set(x.trim().split(' ')).size), [43, 27]); assert.ok(!/m[a-z0-9]{7}[a-z0-9]{4}\b(?=['"])/.test(m.join('')) ); });
test('διακόπτης: κλειστός χωρίς αρχείο, χωρίς who, σε άλλον λογαριασμό, σε παλιότερη έκδοση, ή με off· ανοιχτός μόνο στον λογαριασμό που γράφει', () => {
  const a = app({ on: null }), F = a.AK; assert.equal(F.flagOn('tzrepair'), false); F.flags._on({ tzrepair: {} }); assert.equal(F.flagOn('tzrepair'), false);
  F.flags._on({ tzrepair: { who: [F.flagId('άλλος')] } }); assert.equal(F.flagOn('tzrepair'), false); F.flags._on({ tzrepair: { who: [F.flagId('u1')] } }); assert.equal(F.flagOn('tzrepair'), true);
  F.flags._on({ tzrepair: { who: ['*'], from: '9.0.0' } }); assert.equal(F.flagOn('tzrepair'), false, 'χωρίς γνωστή έκδοση → κλειστό');
  F.flags._on({ tzrepair: { who: ['*'] } }); F.flags._set({ tzrepair: {} }); assert.equal(F.flagOn('tzrepair'), false); const on = JSON.parse(SRC('flags.json')).on; a.win.ALKYON_VERSION = '1.14.397'; F.flags._set({}); F.flags._on({ tzrepair: { who: ['*'], from: '1.14.397' } }); assert.equal(F.flagOn('tzrepair'), true); F.flags._on(on); assert.equal(F.flagOn('tzrepair'), false, 'το αληθινό αρχείο δεν ανοίγει σε άλλον λογαριασμό');
});
test('κανόνας: τι ΔΕΝ πιάνει', () => {
  const { X } = app(), no = (n, x) => assert.equal(X.rule(fish(1, x)), false, n); assert.equal(X.rule(fish(1)), true);
  no('χειμερινό', { date: '2025-12-10' }); no('ζώνη γνωστή', { tzn: 'Asia/Nicosia' }); no('σωστό tz', { tz: 180 }); no('ρολόι', { src: 'watch' }); no('εργαλείο', { gear: 'g' }); no('χωρίς ώρα', { time: '' }); no('χωρίς θέση', { lat: null }); no('Ιταλία', { lat: 40, lon: 14 });
  no('άλλη ζώνη', { tz: -480 }); no('ήδη διορθώθηκε', { tz0: { st: 'done' } }); no('αναιρέθηκε', { tz0: { st: 'undone' } }); no('γράφτηκε μετά τη διόρθωση της φόρμας', { id: Date.UTC(2026, 11, 14).toString(36) + 'abcd' }); no('γράφτηκε καλοκαίρι', { id: Date.UTC(2026, 6, 14).toString(36) + 'abcd' });
  /* αλλαγή ώρας: 26/10/2025 04:00 → 03:00 */ no('μέρα αλλαγής, μετά', { date: '2025-10-26', time: '09:00' }); assert.equal(X.rule(fish(1, { date: '2025-10-25' })), true);
});
test('χωρίς τη λίστα ο κανόνας δεν αρκεί, και αντίστροφα', async () => { const a = app({ bites: [fish(1), fish(2, { tzn: 'x' })], listB: [ID(2)] }); assert.equal(a.X.todoB().length, 0); const r = await a.Z.run(); assert.deepEqual([r.b, r.t], [0, 0]); });
test('ψάρι: 09:00 μένει 09:00, στιγμή −1 ώρα, όλα τα πεδία καιρού νέα ή κενά, ό,τι έγραψε ο ψαράς ίδιο· αντίγραφο πλήρες', async () => {
  const o = fish(1), a = app({ bites: [o] }), r = await a.Z.run(), n = J(a.b(0)); assert.deepEqual([r.b, r.left], [1, 0]); assert.equal(a.calls[0], NEW); assert.equal(a.AK.biteMs(n), NEW);
  assert.equal(n.hist, true); assert.deepEqual(drop(n, FX, 'tz0', '_u'), drop(o, FX, '_u'), 'κανένα άλλο πεδίο'); assert.deepEqual([n.date, n.time, n.tz, n.tzn], ['2025-08-10', '09:00', 180, 'Asia/Nicosia']);
  assert.deepEqual([n.wind, n.press, n.wave, n.sst, n.tide], [7, 1009.5, null, null, 'up'], 'θάλασσα χωρίς στοιχεία = κενή, όχι η παλιά· μόνο η παλίρροια μένει (Dinos 1/1/2027 11:01)'); assert.deepEqual([n.wx.t0, n.pdyn.ms, n.cond.ms], [NEW, NEW, NEW]);
  for (const k of ['winx', 'satCloud']) assert.equal(k in n, false, k); assert.deepEqual(n.tz0.f, J(Object.fromEntries(FX.filter(k => o[k] !== undefined).map(k => [k, o[k]])))); assert.ok(n._u > o._u);
});
test('δεύτερη εκτέλεση: καμία αλλαγή, καμία κλήση', async () => { const a = app({ bites: [fish(1)], trips: [trip('t1')] }); await a.Z.run(); const s = a.mem.get('alkyon-bites') + a.mem.get('alkyon-trips'), c = a.calls.length; const r = await a.Z.run(); assert.deepEqual([r.b, r.t], [0, 0]); assert.equal(a.mem.get('alkyon-bites') + a.mem.get('alkyon-trips'), s); assert.equal(a.calls.length, c); });
test('χωρίς άνεμο, χωρίς πίεση, ή με πρόσκαιρη αποτυχία θάλασσας: καμία αλλαγή, ξαναδοκιμάζει αργότερα', async () => {
  for (const bad of [v => { delete v.flat.wind; }, v => { delete v.flat.press; }, v => { v.seaErr = true; }]) { let a; a = app({ bites: [fish(1)], trips: [trip('t1')], wx: ms => { const v = a.val(ms); bad(v); return v; } }); const s = a.mem.get('alkyon-bites'); const r = await a.Z.run(); assert.deepEqual([r.b, r.t, r.left], [0, 0, 1]); assert.equal(a.mem.get('alkyon-bites'), s); assert.equal(a.X.mine().st, 'go'); }
});
test('ο συγχρονισμός απέτυχε → δεν ξεκινά', async () => { const a = app({ bites: [fish(1)] }); a.flags.syncErr = true; const r = await a.Z.run(); assert.equal(r.b, 0); assert.match(r.why, /sync/); assert.equal(a.calls.length, 0); });
test('ο ψαράς γράφει σημείωση όσο έρχεται ο καιρός: δεν χάνεται, το ψάρι ξαναρχίζει· αλλαγή ώρας στη μέση κερδίζει', async () => {
  let a; a = app({ bites: [fish(1)], wx: (ms, n) => { if (n === 1) a.S.save('bites', Object.assign({}, a.b(0), { notes: 'νέα', kg: 3 })); return a.val(ms); } }); await a.Z.run(); assert.deepEqual([a.b(0).notes, a.b(0).kg, a.b(0).tz, a.calls.length], ['νέα', 3, 180, 2]);
  let c; c = app({ bites: [fish(1)], wx: ms => { c.S.save('bites', Object.assign({}, c.b(0), { time: '11:00', tz: 180, tzn: 'Asia/Nicosia' })); return c.val(ms); } }); await c.Z.run(); assert.deepEqual([c.b(0).time, c.b(0).tz, c.b(0).wind, c.b(0).tz0], ['11:00', 180, 9, undefined]);
});
test('ανοιχτό φύλλο: περιμένει, γράφει μόλις κλείσει', async () => { const a = app({ bites: [fish(1)] }); a.doc.open = true; const p = a.Z.run(); await new Promise(r => setTimeout(r, 30)); assert.equal(a.b(0).tz, 120); a.doc.open = false; await p; assert.equal(a.b(0).tz, 180); });
test('ο διακόπτης κλείνει ή αλλάζει λογαριασμός στη μέση → σταματά', async () => { let a; a = app({ bites: [fish(1), fish(2)], wx: (ms, n) => { if (n === 2) a.AK.flags._on({}); return a.val(ms); } }); const r = await a.Z.run(); assert.deepEqual([r.b, a.b(1).tz], [1, 120]);
  let c; c = app({ bites: [fish(1)], wx: ms => { c.AK.ls.set('alkyon-sess', { access_token: 'b', uid: 'u2' }); return c.val(ms); } }); await c.Z.run(); assert.equal(c.b(0).tz, 120); });
test('έξοδος: −1 ώρα από το αντίγραφο, η θέση μένει, condH και hc διαγράφονται (όχι κενή λίστα)', async () => { const a = app({ bites: [fish(1)], trips: [trip('t1')] }); const r = await a.Z.run(), t = J(a.t(0)); assert.equal(r.t, 1); assert.deepEqual([t.startMs, t.endMs], [OLD - 2 * H, OLD]); assert.deepEqual(t.cond0, { ptrend: 'stable', wind: 7, lat: 34.7, lon: 32.5 }); assert.ok(!('condH' in t) && !('hc' in t)); assert.deepEqual([t.date, t.notes, t.count], ['2025-08-10', 'n', 1]); });
test('έξοδοι που ΔΕΝ αγγίζονται: ώρες αλλαγμένες με το χέρι, sid, όχι από ψάρια, εκτός λίστας, ξένο ψάρι μέσα', async () => {
  for (const [x, o] of [[{ startMs: OLD - H - 60000 }], [{ sid: 's' }], [{ fromCatches: false }], [{}, { listT: ['z'] }], [{}, { more: fish(3, { time: '08:30', tzn: 'Asia/Nicosia' }) }]]) { const bs = [fish(1)].concat(o && o.more || []), a = app(Object.assign({ bites: bs, trips: [trip('t1', x)] }, o)); const s = a.mem.get('alkyon-trips'); await a.Z.run(); assert.equal(a.mem.get('alkyon-trips'), s, JSON.stringify(x)); }
});
test('2 από 3 ψάρια της εξόδου: δεν κινείται· στην επόμενη εκτέλεση, αφού γίνει και το τρίτο, ακριβώς −1 ώρα μία φορά', async () => {
  let a, bad = true; const F = [fish(1), fish(2, { time: '10:00' }), fish(3, { time: '11:00' })]; a = app({ bites: F, trips: [trip('t1', { endMs: OLD + 3 * H })], wx: ms => { const v = a.val(ms); if (bad && ms === NEW + H) delete v.flat.wind; return v; } });
  let r = await a.Z.run(); assert.deepEqual([r.b, r.t, r.left, r.leftT], [2, 0, 1, 1]); assert.equal(a.t(0).startMs, OLD - H); bad = false; r = await a.Z.run(); assert.deepEqual([r.b, r.t], [1, 1]); assert.deepEqual([a.t(0).startMs, a.t(0).endMs], [OLD - 2 * H, OLD + 2 * H]); });
test('κλείσιμο μετά το ψάρι και πριν την έξοδο: συνεχίζει μόνο με την έξοδο', async () => { const a = app({ bites: [fish(1)] }); await a.Z.run(); const b = app({ bites: [J(a.b(0))], trips: [trip('t1')] }); const r = await b.Z.run(); assert.deepEqual([r.b, r.t, b.t(0).startMs], [0, 1, OLD - 2 * H]); });
test('γεμάτος χώρος: τίποτα μισό, σταματά με μήνυμα', async () => { let full = false; const a = app({ bites: [fish(1)], quota: (k) => full && k === 'alkyon-bites' }); full = true; const s = a.mem.get('alkyon-bites'), r = await a.Z.run(); assert.ok(r.full); assert.equal(a.mem.get('alkyon-bites'), s); a.X.say(r); assert.match(a.toasts.pop(), /Γέμισε ο χώρος/); });
test('αναίρεση = ακριβώς οι παλιές τιμές, και δεν ξαναπροτείνεται ούτε σε άλλο κινητό', async () => {
  const o = fish(1), t = trip('t1'), a = app({ bites: [o], trips: [t] }); await a.Z.run(); a.S.save('trips', Object.assign({}, a.t(0), { hc: { v: 1, h: [] }, rate: 2 })); /* η εργασία στο παρασκήνιο και μια βαθμολογία του χρήστη */ const r = a.Z.undo(); assert.deepEqual([r.b, r.t, r.skip], [1, 1, 0]);
  assert.deepEqual(drop(a.b(0), 'tz0', '_u'), drop(o, '_u')); assert.deepEqual(drop(a.t(0), 'ms0', '_u', 'rate'), drop(t, '_u')); assert.equal(a.t(0).rate, 2);
  const b = app({ bites: [J(a.b(0))], trips: [J(a.t(0))] }); assert.deepEqual([b.X.todoB().length, b.X.todoT(true).length], [0, 0]); });
test('αναίρεση: ψάρι που ο ψαράς του άλλαξε ώρα, και έξοδος που διόρθωσε, μένουν όπως τα έκανε', async () => { const a = app({ bites: [fish(1)], trips: [trip('t1')] }); await a.Z.run(); a.S.save('bites', Object.assign({}, a.b(0), { time: '08:00' })); a.S.save('trips', Object.assign({}, a.t(0), { startMs: 5 })); const r = a.Z.undo(); assert.deepEqual([r.b, r.t, r.skip], [0, 0, 2]); assert.deepEqual([a.b(0).time, a.b(0).tz, a.t(0).startMs], ['08:00', 180, 5]); });
test('δύο κινητά μαζί: όποια έκδοση κι αν κερδίσει στον συγχρονισμό, −1 ώρα μία φορά', async () => { const mk = () => app({ bites: [fish(1)], trips: [trip('t1')] }), a = mk(), b = mk(); await a.Z.run(); await b.Z.run(); for (const x of [a, b]) { const c = app({ bites: [J(x.b(0))], trips: [J((x === a ? b : a).t(0))] }); const r = await c.Z.run(); assert.deepEqual([r.b, r.t, c.t(0).startMs, c.AK.biteMs(c.b(0))], [0, 0, OLD - 2 * H, NEW]); } });
test('φόρμα που άνοιξε πριν: δεν ξαναγράφει την παλιά ζώνη και τον παλιό καιρό, κρατά ό,τι άλλαξε ο χρήστης', async () => { const o = fish(1), a = app({ bites: [o] }); await a.Z.run(); const e = a.AK.tzh.carry(Object.assign({}, o, { notes: 'στη φόρμα' }), a.b(0)); assert.deepEqual([e.tz, e.wind, e.notes, e.tz0.st], [180, 7, 'στη φόρμα', 'done']); assert.ok(!('winx' in e)); const s = {}; assert.equal(a.AK.tzh.carry(s, { tz: 1 }), s); assert.match(SRC('v4/bite-form.js'), /if\(e&&e\.id&&B\.tzh&&B\.tzh\.carry\) e=B\.tzh\.carry\(e,S\.get\('bites',e\.id\)\)/); });
test('λεπτό πλέγμα που δεν δίνεται πια: άνεμος και πίεση από τη σειρά του ψαριού μία ώρα πριν, τάση και «πριν / μετά» κενά', async () => {
  const w = [...Array(13).keys()], o = fish(1, { cond: { v: 2, src: 'fcpast', gv: 1, ll: [34.7, 32.5], pre: { dP3: 1 } }, wx: { v: 1, t0: OLD, la: 34.7, lo: 32.5, w, p: w.map(i => 1000 + i), g: w.map(i => i + 5), d: w } }), a = app({ bites: [o] }); await a.Z.run(); const n = J(a.b(0));
  assert.deepEqual([n.wind, n.press, n.gust, n.wdeg, n.ptrend, n.temp, n.cloud], [4, 1004, 9, 4, null, null, null]); assert.deepEqual([n.cond.src, n.cond.pre, n.cond.aft], ['fcpast', null, null]); assert.deepEqual([n.wx.t0, n.wx.w[6], n.wx.w[0], n.wx.w.length], [NEW, 4, null, 13]); });
test('οθόνη: ρωτά μία φορά, «Όχι» → ποτέ ξανά· χωρίς υποψήφια, κλειστός διακόπτης ή έξοδος σε εξέλιξη → τίποτα', () => {
  const a = app({ bites: [fish(1)], trips: [trip('t1')] }); a.Z.boot(); a.Z.boot(); assert.equal(a.sheets.length, 1); const k = a.sheets[0].body.k, tx = k.map(x => x.a.text).join(' '); assert.match(tx, /1 ψάρι και 1 έξοδο\./); assert.equal(a.calls.length, 0, 'πριν το «ναι» δεν ζητά τίποτα'); k[4].a.onclick(); assert.equal(a.X.mine().st, 'no');
  for (const o of [{ bites: [fish(1, { tz: 180 })] }, { bites: [fish(1)], on: null }]) { const b = app(o); b.Z.boot(); assert.equal(b.sheets.length, 0); }
  const c = app({ bites: [fish(1)] }); c.AK.trip = { active: () => true }; c.Z.boot(); assert.equal(c.sheets.length, 0); const d = app({ bites: [fish(1)] }); d.AK.mobLive = () => true; d.Z.boot(); assert.equal(d.sheets.length, 0);
});
test('συνδέσεις: φορτώνει μόνο κατ’ απαίτηση, στο SHELL, και οι παλιές εργασίες δεν γράφουν καιρό άλλης στιγμής', () => { assert.ok(!/tzfix/.test(SRC('v4/index.html'))); assert.match(SRC('v4/lazy.js'), /B\.flagOn&&B\.flagOn\('tzrepair'\)/); assert.match(SRC('v4/sw.js'), /'tzfix\.js'/); assert.match(SRC('bitewx.js'), /C\.biteMs\(cur\)!==ms0/); assert.equal((SRC('v4/condat.js').match(/B\.biteMs\(cur\)!==ms/g) || []).length, 2); assert.ok(!/cur\.lat!==b\.lat/.test(SRC('v4/condat.js') + SRC('bitewx.js')), 'μικρή μετακίνηση (posRefine) δεν πετά τον καιρό'); });
test('αναίρεση και σε ψάρι χωρίς hist και με condNeed: ακριβώς όπως πριν', async () => { const o = drop(fish(1, { condNeed: 1 }), 'hist'), a = app({ bites: [o] }); await a.Z.run(); assert.deepEqual([a.b(0).hist, a.b(0).condNeed], [true, undefined]); a.Z.undo(); assert.deepEqual(drop(a.b(0), 'tz0', '_u'), drop(o, '_u')); });
test('το αποτέλεσμα δεν βγαίνει ποτέ πάνω σε έξοδο ή MOB', async () => { const a = app({ bites: [fish(1)] }), r = await a.Z.run(); a.AK.mobLive = () => true; a.X.say(r); assert.equal(a.toasts.length, 0); a.AK.mobLive = () => false; a.X.say(r); assert.match(a.toasts[0], /Διορθώσαμε 1 ψάρι\. Αναίρεση/); });
test('6 φορές χωρίς πρόοδο → σταματά μόνο του· άλλος λογαριασμός στο ίδιο κινητό έχει δική του απάντηση', async () => { let a; a = app({ bites: [fish(1)], wx: ms => { const v = a.val(ms); delete v.flat.wind; return v; } }); for (let i = 0; i < 6; i++) await a.Z.run(); assert.equal(a.X.mine().st, 'stuck'); a.AK.ls.set('alkyon-sess', { access_token: 'b', uid: 'u2' }); assert.equal(a.X.mine().st, ''); });
test('λεπτό πλέγμα και σε ψάρι χωρίς cond που γράφτηκε μέσα στις 80 μέρες· όχι σε παλιό', () => { const w = [...Array(13).keys()], X = app().X, mk = (d, m) => { const ms = Date.UTC(2025, 7, 10, 7); return X.fine({ id: (ms + d * 864e5).toString(36) + 'abcd', wx: { v: 1, t0: ms, w, p: w } }, ms - H); }; assert.equal(mk(10), true); assert.equal(mk(200), false); });
test('φως στο βάθος: η νέφωση ως λέξη δεν δίνει «πολύ σκοτάδι» μέρα', () => { const B = {}; vm.runInNewContext(SRC('v4/lure.js').match(/B\.lureLit=function[\s\S]*?return null; \} \};/)[0], { B }); for (const x of [{ cloud: 'clear' }, { cloud: 'over' }, { cloud: 'clear', cloudPct: 5 }, { cloud: 10 }, { cloud: null }]) { const r = B.lureLit(Object.assign({ sunAlt: 50, depth: 5 }, x)); assert.ok(isFinite(r.v) && r.k === 'bright', JSON.stringify([x, r])); } });
test('«Συμπλήρωση» παλιών ψαριών: διαβάζει την τωρινή εγγραφή και τη στιγμή της πριν γράψει', () => { assert.match(SRC('hist.js'), /if\(!b\|\|b\.deleted\|\|C\.biteMs\(b\)!==ms0\) return;/); assert.match(SRC('bitewx.js'), /\{wxNA:true\},ms1\)/); assert.match(SRC('v4/bitewin.js'), /B\.biteMs\(cur\)===B\.biteMs\(b\)/); });
test('άλλαξε λογαριασμός όσο έτρεχε: ο άλλος δεν παίρνει ποτέ το «ναι» του πρώτου', async () => { let c; c = app({ bites: [fish(1)], wx: ms => { c.AK.ls.set('alkyon-sess', { access_token: 'b', uid: 'u2' }); return c.val(ms); } }); assert.equal(await c.Z.run(), null); assert.equal(c.X.mine().st, ''); assert.equal(c.AK.ls.get('alkyon-v4-tzfix', null), null); });
test('μετά τις 60 μέρες κρύβεται η γραμμή· το άνοιγμα δεν ξαναγράφει καμία εγγραφή (θα σκέπαζε αλλαγή άλλου κινητού)', async () => { const a = app({ bites: [fish(1)] }); await a.Z.run(); assert.ok(a.Z.row()); const x = a.b(0); a.S.save('bites', Object.assign({}, x, { tz0: Object.assign({}, x.tz0, { at: 1 }) })); const s = a.mem.get('alkyon-bites'); a.Z.boot(); assert.equal(a.Z.row(), null); assert.equal(a.mem.get('alkyon-bites'), s); });
test('αναίρεση: πρώτα συγχρονισμός· χωρίς σήμα ή με αποτυχία δεν αλλάζει τίποτα· δουλεύει και με κλειστό διακόπτη', async () => { const a = app({ bites: [fish(1)] }); await a.Z.run(); a.AK.flags._on({}); const s = a.mem.get('alkyon-bites'); a.nav.onLine = false; assert.equal(await a.Z.undoSafe(), null); a.nav.onLine = true; a.flags.syncErr = true; assert.equal(await a.Z.undoSafe(), null); assert.equal(a.mem.get('alkyon-bites'), s);
  a.flags.syncErr = false; const n = a.flags.synced, sy = a.AK.cloud.sync; a.AK.cloud.sync = () => { a.S.save('bites', Object.assign({}, a.b(0), { notes: 'από άλλο κινητό' })); return sy(); }; assert.ok(a.Z.row()); assert.equal((await a.Z.undoSafe()).b, 1); assert.ok(a.flags.synced > n); assert.deepEqual([a.b(0).tz, a.b(0).notes], [120, 'από άλλο κινητό']); });
/* m-tz-auto (Dinos 1/1/2027 06:49): χωρίς ερώτηση και μήνυμα, μόνο με ΔΥΟ διακόπτες στον ίδιο λογαριασμό */
const till = async f => { for (let i = 0; i < 200 && !f(); i++) await new Promise(r => setTimeout(r, 5)); await new Promise(r => setTimeout(r, 20)); };
const me = a => ({ who: [a.AK.flagId('u1')] });
test('αυτόματα: γίνεται χωρίς ερώτηση και χωρίς μήνυμα, μένει η γραμμή αναίρεσης, και η αναίρεση δεν ξαναγίνεται μόνη της', async () => {
  const a = app({ bites: [fish(1)], trips: [trip('t1')] }); a.AK.flags._on({ tzrepair: me(a), tzauto: me(a) }); a.Z.boot(); await till(() => a.X.mine().st === 'done');
  assert.deepEqual([a.b(0).tz, a.t(0).startMs, a.X.mine().st], [180, OLD - 2 * H, 'done']); assert.deepEqual([a.sheets.length, a.toasts], [0, []]); assert.ok(a.Z.row());
  assert.deepEqual([(await a.Z.undoSafe()).b, a.b(0).tz], [1, 120]); assert.equal(a.X.todoB().length, 0);
  const o = app({ bites: [J(a.b(0))], trips: [J(a.t(0))] }); o.AK.flags._on({ tzrepair: me(o), tzauto: me(o) }); o.Z.boot(); await new Promise(r => setTimeout(r, 40)); assert.equal(o.b(0).tz, 120, 'ούτε σε δεύτερο κινητό');
});
test('αυτόματα: μόνο ο ένας από τους δύο διακόπτες, ή σε άλλον λογαριασμό, δεν αλλάζει τίποτα μόνος του', async () => {
  for (const [on, ask] of [[a => ({ tzauto: me(a) }), 0], [a => ({ tzrepair: me(a) }), 1], [a => ({ tzrepair: me(a), tzauto: { who: [a.AK.flagId('u2')] } }), 1], [a => ({ tzrepair: { who: [a.AK.flagId('u2')] }, tzauto: me(a) }), 0]]) {
    const a = app({ bites: [fish(1)] }), s = a.mem.get('alkyon-bites'); a.AK.flags._on(on(a)); a.Z.boot(); await new Promise(r => setTimeout(r, 40)); assert.equal(a.mem.get('alkyon-bites'), s); assert.equal(a.sheets.length, ask); }
});
test('αυτόματα: το «Όχι, άφησέ τα» ισχύει· όποιος έκλεισε το μήνυμα 3 φορές διορθώνεται· γεμάτος χώρος λέγεται', async () => {
  const mk = (st, o) => { const a = app(Object.assign({ bites: [fish(1)] }, o)); a.AK.flags._on({ tzrepair: me(a), tzauto: me(a) }); if (st) a.AK.ls.set('alkyon-v4-tzfix', { u1: st }); a.Z.boot(); return a; };
  const n = mk({ st: 'no', n: 1 }); await new Promise(r => setTimeout(r, 40)); assert.equal(n.b(0).tz, 120); const x = mk({ st: '', n: 3 }); await till(() => x.b(0).tz === 180); assert.equal(x.b(0).tz, 180); assert.equal(x.sheets.length, 0);
  const f = mk(null, { quota: (k, v) => k === 'alkyon-bites' && JSON.stringify(v).includes('tz0') }); await till(() => f.toasts.length); assert.equal(f.b(0).tz, 120); assert.match(f.toasts[0], /Γέμισε ο χώρος/);
});
test('αυτόματα: χωρίς καιρό ή συγχρονισμό δεν αλλάζει τίποτα, δεν λέει τίποτα, και συνεχίζει άλλη φορά', async () => {
  const a = app({ bites: [fish(1)] }); a.flags.syncErr = true; a.AK.flags._on({ tzrepair: me(a), tzauto: me(a) }); a.Z.boot(); await till(() => a.X.mine().z === 1); assert.deepEqual([a.b(0).tz, a.toasts, a.X.mine().st], [120, [], 'go']);
});
test('αυτόματα: κλείνει μόνο το tzauto στη μέση → σταματά χωρίς μήνυμα· στο επόμενο άνοιγμα ρωτά, δεν συνεχίζει μόνο του', async () => {
  let a; a = app({ bites: [fish(1), fish(2)], wx: (ms, n) => { if (n === 2) a.AK.flags._on({ tzrepair: me(a) }); return a.val(ms); } }); a.AK.flags._on({ tzrepair: me(a), tzauto: me(a) }); a.Z.boot(); await till(() => a.calls.length === 2); await new Promise(r => setTimeout(r, 60));
  assert.deepEqual([a.b(0).tz, a.b(1).tz, a.toasts], [180, 120, []]);
  const b = app({ bites: [J(a.b(0)), J(a.b(1))] }); b.AK.flags._on({ tzrepair: me(b) }); b.mem.set('alkyon-v4-tzfix', a.mem.get('alkyon-v4-tzfix')); assert.deepEqual([b.X.mine().st, b.X.mine().a], ['go', 1]); b.Z.boot(); await new Promise(r => setTimeout(r, 40)); assert.deepEqual([b.sheets.length, b.b(1).tz], [1, 120]);
});
test('αυτόματα: κακό σήμα 7 φορές δεν το σταματά για πάντα· χωρίς καιρό 6 φορές ναι, και δεν ξαναρχίζει', async () => {
  const on = a => ({ tzrepair: me(a), tzauto: me(a) }), auto = { st: 'go', n: 0, a: 1 };
  const a = app({ bites: [fish(1)] }); a.AK.flags._on(on(a)); a.AK.ls.set('alkyon-v4-tzfix', { u1: auto }); a.flags.syncErr = true; for (let i = 0; i < 7; i++) await a.Z.run(); assert.equal(a.X.mine().st, 'go'); a.flags.syncErr = false; await a.Z.run(); assert.equal(a.b(0).tz, 180);
  let c; c = app({ bites: [fish(1)], wx: ms => { const v = c.val(ms); delete v.flat.wind; return v; } }); c.AK.flags._on(on(c)); c.AK.ls.set('alkyon-v4-tzfix', { u1: auto }); for (let i = 0; i < 6; i++) await c.Z.run(); assert.equal(c.X.mine().st, 'stuck'); const n = c.calls.length; c.Z.boot(); await new Promise(r => setTimeout(r, 40)); assert.deepEqual([c.calls.length, c.toasts], [n, []]);
});
test('γραμμή στο Ημερολόγιο και ερώτηση: κακό σήμα μετρά όπως πριν όταν ρωτήσαμε', async () => {
  const txt = async (b, t) => { const a = app({ bites: b, trips: t }); await a.Z.run(); return a.Z.row().k[0].a.text; };
  assert.match(await txt([fish(1)], [trip('t1')]), /δικό μας λάθος σε 1 ψάρι και 1 έξοδο\. Έδειχναν .* Οι ώρες που βλέπεις δεν άλλαξαν\./); assert.match(await txt([fish(1)], []), /σε 1 ψάρι\. Έδειχνε τον/);
  const a = app({ bites: [fish(1)] }); a.flags.syncErr = true; for (let i = 0; i < 6; i++) await a.Z.run(); assert.equal(a.X.mine().st, 'stuck');
});
test('ώρα εξόδου στη λεπτομέρεια: ίδια πριν και μετά (στη ζώνη των ψαριών της)', async () => {
  const a = app({ bites: [fish(1)], trips: [trip('t1')] }), hm = () => { const t = a.t(0), z = a.AK.tzh.tripTz(t, [a.b(0)]); return [a.AK.tzh.hm(t.startMs, z), a.AK.tzh.hm(t.endMs, z)]; }, o = J(hm()); await a.Z.run(); assert.deepEqual(J(hm()), o); assert.deepEqual(o, ['08:00', '10:00']);
});

/* Dinos 1/1/2027 11:01: ο πάροχος δεν έχει πια στάθμη και ρεύμα πριν από τις 8/11/2025 → μένει η παλιά τιμή, όχι κενό */
const sea = { tide: 'up', cond: { v: 2, gv: 1, tide: 'up', aft: { dP1: 1, tideTurn: 285 } }, cdyn: { v: 1, at: 5, wind: { w: 9 }, sst: { c: 25 }, cur: { kn: 0.5, d3: 0.1, turn: { k: 'low', t: 1, ago: 130 }, shift: { from: 1, to: 90, deg: 89, t: 2, ago: 40 } } } };
const bare = a => ms => { const v = a().val(ms); v.cond.aft = { dP1: 2, tideTurn: null }; v.cond.tide = null; return v; };
test('παλίρροια και ρεύμα που λείπουν: μένουν όπως ήταν, οι καμπές κρατούν την αληθινή τους ώρα, όλα τα άλλα νέα· αναίρεση ακριβώς όπως πριν', async () => {
  let a; const o = fish(1, sea); a = app({ bites: [o], wx: ms => bare(() => a)(ms) }); await a.Z.run(); const n = J(a.b(0));
  assert.deepEqual([n.tide, n.cond.tide, n.cond.aft], ['up', 'up', { dP1: 2, tideTurn: 345 }]); assert.deepEqual(n.cdyn.cur, { kn: 0.5, d3: 0.1, turn: { k: 'low', t: 1, ago: 70 }, shift: null }); assert.equal(n.cdyn.ms, NEW, 'ο νέος άνεμος και το νερό μένουν'); assert.deepEqual(n.tz0.kt, ['tide', 'cur']); assert.deepEqual([n.wind, n.wave, n.sst], [7, null, null]);
  await a.Z.undoSafe(); assert.deepEqual(drop(a.b(0), 'tz0', '_u'), drop(o, '_u'));
});
test('όταν ο πάροχος έχει παλίρροια και ρεύμα, ισχύουν τα νέα· ψάρι που δεν είχε ποτέ δεν αποκτά', async () => {
  let a; a = app({ bites: [fish(1, sea)], wx: ms => { const v = a.val(ms); v.flat.tide = 'down'; return v; } }); a.AK.pdynJob.calc = (b, ms) => Promise.resolve({ pdyn: { v: 1 }, cdyn: { v: 1, cur: { kn: 0.2 } } }); await a.Z.run(); assert.deepEqual([a.b(0).tide, a.b(0).cdyn.cur.kn, a.b(0).tz0.kt], ['down', 0.2, undefined]);
  const c = app({ bites: [drop(fish(1), 'tide', 'cdyn')] }); await c.Z.run(); assert.deepEqual([c.b(0).tide, c.b(0).cdyn.cur, c.b(0).tz0.kt], [null, undefined, undefined]);
});
test('ψάρι που διορθώθηκε με την 1.14.397 και έχασε παλίρροια και ρεύμα: γυρίζουν μόνα τους μία φορά, τίποτα άλλο δεν αλλάζει', async () => {
  const mk = async (x, o) => { let a; a = app({ bites: [fish(1, sea)], wx: ms => bare(() => a)(ms) }); await a.Z.run(); const q = J(a.b(0)); q.tide = null; q.cond.tide = null; q.cond.aft.tideTurn = null; q.cdyn.cur = null; delete q.tz0.kt; const c = app(Object.assign({ bites: [Object.assign(q, x)] }, o)); c.AK.ls.set('alkyon-v4-tzfix', { u1: { st: 'done', n: 1 } }); return c; };
  const c = await mk({ notes: 'νέα σημείωση' }), s = J(c.b(0)); c.Z.boot(); await till(() => c.b(0).tz0.kt); const n = J(c.b(0)); assert.deepEqual([n.tide, n.cond.tide, n.cond.aft.tideTurn, n.cdyn.cur.kn, n.notes, n.tz], ['up', 'up', 345, 0.5, 'νέα σημείωση', 180]); assert.deepEqual(drop(n, 'tide', 'cond', 'cdyn', 'tz0', '_u'), drop(s, 'tide', 'cond', 'cdyn', 'tz0', '_u')); assert.deepEqual([c.sheets.length, c.toasts.length, c.calls.length], [0, 0, 0]); assert.equal(c.X.lost().length, 0);
  assert.equal((await c.Z.undoSafe()).b, 1); assert.deepEqual([c.b(0).tz, c.b(0).tide, c.b(0).cdyn.cur.turn.ago], [120, 'up', 130]);
  for (const [x, o, f] of [[{ time: '10:00' }], [{}, { on: null }], [{}, {}, c => { c.flags.syncErr = true; }], [{}, {}, c => { c.nav.onLine = false; }], [{}, {}, c => { c.doc.open = true; }]]) { const c = await mk(x, o); if (f) f(c); const s = c.mem.get('alkyon-bites'); c.Z.boot(); await new Promise(r => setTimeout(r, 40)); assert.equal(c.mem.get('alkyon-bites'), s); }
});
test('φόρμα ανοιχτή πριν γυρίσει η παλίρροια: δεν ξαναγράφει το κενό', () => { const { AK } = app(), z = { st: 'done', at: 5 }; const o = AK.tzh.carry({ tide: null, notes: 'x', tz0: z }, { tide: 'up', tz0: Object.assign({ kt: ['tide'] }, z) }); assert.deepEqual([o.tide, o.notes], ['up', 'x']); });

/* ευρήματα κριτών 1/1/2027: η εργασία πίεσης και οι ώρες εξόδων ξανάγραφαν κενό ρεύμα, σε ΚΑΘΕ παλιό ψάρι */
test('εργασία πίεσης: ψάρι που ξαναϋπολογίζεται κρατά το ρεύμα του όταν ο πάροχος δεν έχει· νέο ρεύμα κερδίζει', () => {
  const s = SRC('v4/pdyn.js'), f = vm.runInNewContext('(' + s.match(/function keepCur\(p,b\)\{[^\n]*/)[0] + ')', { Object }), old = { cdyn: { cur: { kn: 0.5 } } };
  assert.match(s, /p=keepCur\(patchOf\(cur,Sr,m\),cur\);\n\s+S\(\)\.save\('bites'/); const c = (p, b) => J(f(p, b));
  assert.deepEqual(c({ pdyn: 1, cdyn: { v: 1, wind: { w: 3 }, cur: null } }, old), { pdyn: 1, cdyn: { v: 1, wind: { w: 3 }, cur: { kn: 0.5 } } }); assert.deepEqual(c({ cdyn: { v: 1, na: 1 } }, old), { cdyn: { v: 1, cur: { kn: 0.5 } } });
  assert.deepEqual(c({ cdyn: { cur: { kn: 0.1 } } }, old), { cdyn: { cur: { kn: 0.1 } } }); assert.deepEqual(c({ cdyn: { v: 1, cur: null } }, {}), { cdyn: { v: 1, cur: null } }); assert.deepEqual(c({ pdyn: 1 }, old), { pdyn: 1 });
});
test('ώρες εξόδου: το ρεύμα της ίδιας ώρας μένει, από το παλιό hc ή το αντίγραφο της διόρθωσης· άλλη ώρα μένει κενή', () => {
  const g = {}; g.window = g; vm.createContext(g); vm.runInContext(SRC('v4/rate.js'), g); const R = g.AlkyonRate, h = a => ({ v: R.V, h: a }), k = (n, L) => J(R.keepC(n, L)).h.map(x => x.c ?? null);
  assert.deepEqual(k(h([{ t: 0 }, { t: 1 }, { t: 2, c: 0.9 }]), [null, h([{ t: 1, c: 0.4 }, { t: 2, c: 0.1 }, { t: 3, c: 0.7 }])]), [null, 0.4, 0.9]); assert.deepEqual(k(h([{ t: 1 }]), [h([{ t: 1, c: 0 }])]), [0], 'μηδέν είναι τιμή'); assert.deepEqual(k(h([{ t: 1 }]), [{ v: 99, h: [{ t: 1, c: 1 }] }, undefined]), [null]); assert.deepEqual(J(R.keepC({ v: R.V, na: 1 }, [])), { v: R.V, na: 1 });
  assert.match(SRC('v4/rate.js'), /stamp\(keepC\(hcOf\([^\n]*\[cur\.hc,cur\.ms0&&cur\.ms0\.f&&cur\.ms0\.f\.hc\]\.filter\(function\(o\)\{ return o&&\(o\.own\|\|!lost0\(cur\)\); \}\)/);
});
test('γραμμή στο Ημερολόγιο: χωρίς «Περισσότερα» και με 31 ψάρια και 27 εξόδους (όριο polish.js 190)', () => { const t = s => s.replace(/\s+/g, ' ').length, f = SRC('v4/tzfix.js').match(/function rowText[\s\S]*?\n(?=function row)/)[0];
  for (const en of [0, 1]) { const T = (a, b) => en ? b : a, rt = vm.runInNewContext('(' + f.trim() + ')', { T, both: (b, c) => en ? b + ' catches and ' + c + ' trips' : b + ' ψάρια και ' + c + ' εξόδους' }); assert.ok(t(rt({ b: 31, t: 27 })) < 190); } });
test('παλίρροια και ρεύμα, όρια: καμπή ως 12 ώρες μπροστά, ό,τι έγινε μέσα στην τελευταία ώρα δεν υπάρχει ακόμη, cdyn που λείπει ή έχει na', () => {
  const { X } = app(), tt = v => { const n = { cond: { aft: {} } }; X.keepSea(n, { tide: 'up', cond: { aft: { tideTurn: v } } }); return n.cond.aft.tideTurn; }; assert.deepEqual([15, 660, 675, null, 0].map(tt), [75, 720, null, null, null]);
  const ag = v => { const n = { cdyn: { v: 1, na: 1 } }; X.keepSea(n, { cdyn: { v: 1, cur: { kn: 0.3, turn: { ago: v } } } }); assert.ok(!('na' in n.cdyn)); return n.cdyn.cur.turn && n.cdyn.cur.turn.ago; }; assert.deepEqual([61, 60, 10].map(ag), [1, null, null]);
  const n = {}; assert.deepEqual(J(X.keepSea(n, { cdyn: { v: 1, cur: { kn: 0.3 } } })), ['cur']); assert.deepEqual([n.cdyn.v, n.cdyn.cur.kn, n.cdyn.wind], [1, 0.3, null]);
});
test('επιστροφή παλίρροιας: γράφει σημάδι, συνεχίζει με ό,τι εκκρεμεί, και αλλαγή λογαριασμού στη μέση δεν γράφει τίποτα', async () => {
  let a; a = app({ bites: [fish(1, sea)], wx: ms => bare(() => a)(ms) }); await a.Z.run(); const q = J(a.b(0)); q.tide = null; q.cdyn.cur = null; delete q.tz0.kt;
  const c = app({ bites: [q, fish(2)] }); c.Z.boot(); await till(() => c.sheets.length); assert.deepEqual([J(c.b(0).tz0.kt), c.b(0).tide, c.sheets.length, c.b(1).tz], [['tide', 'cur'], 'up', 1, 120]);
  const d = app({ bites: [q] }), sy = d.AK.cloud.sync; d.AK.cloud.sync = () => sy().then(() => { d.AK.ls.set('alkyon-sess', { access_token: 'b', uid: 'u2' }); }); const s = d.mem.get('alkyon-bites'); d.Z.boot(); await new Promise(r => setTimeout(r, 60)); assert.equal(d.mem.get('alkyon-bites'), s);
});
test('φόρμα: αλλαγή ώρας ή θέσης σβήνει και την πίεση / ρεύμα της παλιάς στιγμής, για να ξαναϋπολογιστούν', () => { assert.match(SRC('v4/bite-form.js'), /if\(moved\)\{ HK\.forEach[^\n]*delete rec\.cond; delete rec\.condNeed; delete rec\.cdyn; delete rec\.pdyn;/); });
