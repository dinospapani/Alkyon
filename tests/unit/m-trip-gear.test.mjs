/* m-trip-gear: ενέργειες εργαλείων μέσα στην έξοδο (ώρα πατήματος, χωρίς GPS, αναίρεση ανά id) και φάσεις ψαρέματος. Πραγματικό gear-view.js. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { FakeServer, device } from './harness.mjs';
const J = x => JSON.parse(JSON.stringify(x)), W = () => new Promise(r => setTimeout(r, 5));
const mk = (gps = { latitude: 34.7, longitude: 33 }) => { const d = device(new FakeServer()), A = d.ctx.AK; let cb = null; d.gps = v => { cb && cb(v); };
  Object.assign(A, { h: () => ({ append() {}, classList: { add() {} } }), on() {}, num: String, pad: n => String(n).padStart(2, '0'), dateShort: String, icon: () => ({}) }); d.ctx.crypto = globalThis.crypto; d.ctx.window.dataName = null; d.ctx.document.querySelector = () => null;
  d.ctx.navigator.geolocation = { getCurrentPosition: (ok, no) => { if (gps === 'wait') cb = v => v ? ok({ coords: v }) : no({}); else setImmediate(() => gps ? ok({ coords: gps }) : no({})); }, watchPosition: () => 1, clearWatch() {} };
  d.load('v4/gear-view.js'); d.D = A.gearDo; d.it = id => A.gearOf(id); d.ls.set('alkyon-safe', { active: true, id: 'T1' }); return d; };
const tick = (d, ms) => { const D = d.ctx.Date, t0 = D.now() + ms; d.ctx.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(t0); } static now() { return t0; } }; };

test('ρίψη: η ώρα είναι του πατήματος, γράφεται πριν από το GPS· δεύτερο πάτημα δεν γράφει δεύτερη', async () => {
  const d = mk('wait'), t = Date.now(), r = d.D.set('net', null); assert.ok(Math.abs(d.it(r.id).set.ta - t) < 500); assert.equal(d.it(r.id).set.a, null); assert.equal(d.D.set('net', null), null); assert.equal(d.D.list().length, 1);
  d.gps({ latitude: 34.7, longitude: 33 }); await W(); assert.deepEqual(J(d.it(r.id).set.a), [34.7, 33]); });
test('χωρίς GPS: η ρίψη μένει «χωρίς θέση» και παίρνει σημείο μετά', async () => { const d = mk(null), r = d.D.set('trap', null); await W(); const it = d.it(r.id); assert.equal(it.state, 'out'); assert.equal(d.D.noPos(it), true); assert.equal(d.D.place(r.id, 34.5, 33.1), true); assert.equal(d.D.noPos(d.it(r.id)), false); assert.deepEqual(J(d.it(r.id).set.a), [34.5, 33.1]); });
test('αναίρεση ανά id: ρίψη → φεύγει μόνο αυτή, με διαγραφή που συγχρονίζεται', async () => { const d = mk(), a = d.D.set('net', null); await W(); const b = d.D.set('ll', null); await W(); assert.equal(a.undo(), true); assert.deepEqual(d.D.list().map(x => x.id), [b.id]); assert.ok(d.tombs().some(t => t.k === 'gear' && t.id === a.id)); assert.equal(a.undo(), false); });
test('αναίρεση που πρόλαβε νεότερη ενέργεια δεν κάνει τίποτα', async () => { const d = mk(), a = d.D.set('net', null); await W(); const e = d.D.setEnd(a.id); await W(); assert.equal(a.undo(), false); tick(d, 5000); d.D.haul(a.id); await W(); assert.equal(e.undo(), false); assert.equal(d.it(a.id).state, 'hauling'); });
test('τέλος ανεβάσματος και αναίρεση: ανοίγει η ίδια ριξιά, τα ψάρια μένουν δεμένα και ιδιωτικά, λύνεται μόνο ό,τι έδεσε το τέλος', async () => {
  const d = mk(), a = d.D.set('trap', null); await W(); tick(d, 5000); d.D.haul(a.id); await W(); d.store.save('bites', { id: 'f1', gear: a.id, priv: true, species: 'x' }); d.store.save('bites', { id: 'f2', gear: a.id, priv: true, trip: 'ΑΛΛΗ', species: 'x' }); tick(d, 9000);
  const r = d.D.haulEnd(a.id); await W(); assert.equal(d.it(a.id).att, 'T1'); assert.equal(d.store.get('bites', 'f1').trip, 'T1'); assert.equal(d.D.last('T1', 0).id, a.id);
  assert.equal(r.undo(), true); const x = d.it(a.id); assert.deepEqual([x.state, x.att, x.haul.tb], ['hauling', undefined, null]); const f = d.store.get('bites', 'f1'), g = d.store.get('bites', 'f2'); assert.deepEqual([f.trip, f.gear, f.priv, g.trip], [undefined, a.id, true, 'ΑΛΛΗ']); });
test('«μόλις ανέβηκε»: ως 30′, στην ίδια έξοδο, όχι μετά από νέα ρίψη ή αλλαγή ψαρέματος', async () => { const d = mk(), a = d.D.set('trap', null); await W(); tick(d, 5000); d.D.haul(a.id); await W(); tick(d, 5000); d.D.haulEnd(a.id); await W(); const t = d.it(a.id).done; assert.ok(d.D.last('T1', 0)); assert.equal(d.D.last('T2', 0), null); assert.equal(d.D.last('T1', t + 1), null); const D0 = d.ctx.Date; tick(d, 31 * 6e4); assert.equal(d.D.last('T1', 0), null); d.ctx.Date = D0; tick(d, 5000); d.D.set('ll', null); await W(); assert.equal(d.D.last('T1', 0), null); });
/* φάσεις: τα δύο κομμάτια του trip.js, όπως είναι γραμμένα */
const src = fs.readFileSync(new URL('../../v4/trip.js', import.meta.url), 'utf8'), cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b));
const T = s0 => { const B = { emit() {} }; let s = s0; new Function('B', 'load', 'save', cut('B.tripHow=function', '/* μπάρα εξόδου πάνω'))(B, () => J(s), x => { s = J(x); }); return { B, s: () => s }; };
test('φάσεις: πρώτη = η Έναρξη, πίσω στο καλάμι γυρίζει η μέθοδός του, σκάφος / όρια / επιστροφή / επαφή ίδια, αναίρεση', () => {
  const s0 = { active: true, id: 'T', start: 1000, due: 9e12, vesselId: 'v', vesselSnap: { limits: { wind: 14 } }, contact: { a: 1 }, ctx: { w: 'sea', h: 'rod', m: 'Συρτή αφρού', p: 'v' } }, x = T(s0); assert.equal(x.B.tripHow('rod'), null); x.B.tripHow('net'); let s = x.s(); assert.deepEqual([s.ctx.h, s.ctx.m, s.phs.map(p => p.h)], ['net', '', ['rod', 'net']]); assert.equal(s.phs[0].t, 1000);
  const r = x.B.tripHow('rod'); s = x.s(); assert.equal(s.ctx.m, 'Συρτή αφρού'); assert.equal(s.phs.length, 3); assert.equal(r.undo(), true); assert.equal(x.s().ctx.h, 'net'); assert.equal(r.undo(), false); const strip = o => { o = J(o); delete o.ctx; delete o.phs; return o; }; assert.deepEqual(strip(x.s()), strip(s0));
  assert.equal(x.B.tripPhase({ phs: [{ h: 'rod', t: 10 }, { h: 'net', t: 20 }] }, 15).h, 'rod'); assert.equal(x.B.tripPhase({ phs: [{ h: 'rod', t: 10 }, { h: 'net', t: 20 }] }, 25).h, 'net'); assert.equal(x.B.tripPhase({}, 5), null); });
test('οι φάσεις σβήνονται στην Έναρξη και δεν φεύγουν στο payload ασφαλείας', () => { assert.ok(src.includes('delete s.phs; delete s.ctx;')); const i = src.indexOf('function pushTrip'), p = src.slice(i, i + 6000); assert.ok(i > 0 && !/phs|\.ctx\b/.test(p)); });
