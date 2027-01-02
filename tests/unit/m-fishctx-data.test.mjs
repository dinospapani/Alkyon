// m-fishctx-data (1.14.330, 19/12/2026): θεμέλιο δεδομένων — πλαίσιο ψαρέματος, σκάφη ως εγγραφές, ριξιές εργαλείων ως εγγραφές.
// Τα 10 του Βήματος 0 (claude/alkyon-fishctx-step0-prep-2026-12-19.md §6) + τα 13 του brief (claude/alkyon-m-fishctx-data-brief-2026-12-19.md §Ε).
// Τρέχουν το πραγματικό v4/store.js + syncmerge.js + fishctx.js + vessels.js + gear-view.js σε «συσκευές» (Node vm) με ψεύτικο server.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';
import { FakeServer, device, ROOT } from './harness.mjs';

const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const FC = (await import('../../v4/fishctx.js')).default;
const SM = (await import('../../v4/syncmerge.js')).default;

/* συσκευή με τα νέα αρχεία· old=true = ΠΑΛΙΟ κινητό: ο κώδικας συγχρονισμού του main 1.14.329 (αντίγραφο στο tests/unit/fixtures), χωρίς vessels.js/gear-view.js */
const OLD_SM = SRC('tests/unit/fixtures/syncmerge-1.14.329.js'), OLD_ST = SRC('tests/unit/fixtures/store-1.14.329.js');
function dev(server, { uid = 'u1', old = false, gear = true } = {}) {
  const d = device(server, { uid });
  const AK = d.ctx.AK;
  Object.assign(AK, { num: (v, n) => (+v).toFixed(n || 0), pad: n => String(n).padStart(2, '0'), ask: () => Promise.resolve(true), h: () => ({}), on() {} });
  if (old) {
    vm.runInContext(OLD_SM, d.ctx, { filename: 'syncmerge-1.14.329.js' }); vm.runInContext(OLD_ST, d.ctx, { filename: 'store-1.14.329.js' });
    d.store = d.ctx.AK.store; d.cloud = d.ctx.AK.cloud; d.sync = () => d.cloud.sync(true);
    return d;
  }
  d.load('v4/fishctx.js'); d.load('v4/vessels.js'); if (gear) d.load('v4/gear-view.js');
  return d;
}

/* ---------------- Βήμα 0 · 1: legacyProf / resolve ---------------- */
test('Σ1: legacyProf για κάθε συνδυασμό· οι παλιές εγγραφές χωρίς νέα πεδία', () => {
  const L = FC.legacyProf;
  assert.equal(L('sea', 'boat', 'rod'), 'boat'); assert.equal(L('sea', 'rib', 'rod'), 'boat'); assert.equal(L('sea', 'kayak', 'rod'), 'boat'); assert.equal(L('sea', 'float', 'rod'), 'boat');
  assert.equal(L('sea', 'shore', 'rod'), 'shore'); assert.equal(L('sea', 'bank', 'rod'), 'shore'); assert.equal(L('sea', 'wade', 'rod'), 'shore');
  for (const w of ['lake', 'river', 'reservoir', 'canal', 'ice', 'fresh-unknown']) for (const p of ['boat', 'shore', 'kayak', 'bank']) assert.equal(L(w, p, 'rod'), 'lake', w + '/' + p);
  for (const p of ['boat', 'shore', 'kayak', 'unknown']) assert.equal(L('sea', p, 'spear'), 'spear');
  assert.equal(L('lake', 'shore', 'spear'), 'spear');
  assert.equal(L('sea', 'boat', 'net'), 'boat'); assert.equal(L('sea', 'shore', 'll'), 'shore'); assert.equal(L('sea', 'unknown', 'trap'), 'boat');
  assert.equal(L(null, null, null), null);
  for (const p of ['boat', 'shore', 'lake', 'spear']) assert.equal(FC.resolve({ prof: p }).prof, p);
  assert.deepEqual(FC.resolve({ prof: 'lake' }), { env: 'fresh', water: 'fresh-unknown', platform: 'unknown', how: 'rod', vesselId: null, ctxSource: 'legacy', prof: 'lake' });
  assert.equal(FC.resolve({ prof: 'spear' }).how, 'spear');
  assert.equal(FC.resolve({ prof: 'boat', gear: 'g1', gt: 'trap' }).how, 'trap');
  assert.equal(FC.resolve({ prof: 'boat', gear: 'g1', tech: 'Ζεμπίλι / παγίδα' }).how, 'trap');
  /* stamp: μόνο ό,τι λείπει, ποτέ το prof */
  const r = FC.stamp({ prof: 'shore', how: 'rod' }, { src: 'prof' });
  assert.deepEqual([r.prof, r.env, r.water, r.platform, r.how, r.ctxSource], ['shore', 'sea', 'sea', 'shore', 'rod', 'prof']);
  assert.equal(FC.stamp({ prof: 'x' }).env, undefined);
  /* «Κλουβί» παντού */
  assert.equal(FC.label('trap', false), 'Κλουβί'); assert.equal(FC.label('trap', true), 'Pot'); assert.equal(FC.TECH.trap, 'Κλουβί');
  for (const t of ['Δίχτυ', 'Net', 'Παραγάδι', 'Longline', 'Ζεμπίλι / παγίδα', 'Trap / pot', 'Trap', 'Pot', 'Κλουβί']) assert.ok(FC.techType(t), t);
  assert.equal(FC.techType('Συρτή'), null);
});

/* ---------------- Βήμα 0 · 2: μετάβαση ---------------- */
const BOAT = { boat: { name: 'CAPTAIN SOU', model: 'SH 760', len: 7.6 }, eng: { model: 'F200', hp: 200 }, log: [], bat: [], exp: [], af: { mo: 12 } };
const LIM = { wind: 16, wave: 1.1, gust: 26 };
function seed(d, { boat = BOAT, lim = LIM, cruise = 22 } = {}) { d.ls.set('alkyon-boat', boat); d.ls.set('alkyon-limits', lim); d.ls.set('alkyon-smart', { cruise, reserve: 20 }); d.mem.set('alkyon-fprof', 'boat'); }

test('Σ7: μετάβαση 2 φορές στην ίδια συσκευή → 1 σκάφος· τα παλιά κλειδιά ίδια byte-προς-byte', async () => {
  const srv = new FakeServer(); const d = device(srv); seed(d); const b0 = d.mem.get('alkyon-boat'), l0 = d.mem.get('alkyon-limits'), s0 = d.mem.get('alkyon-smart');
  d.load('v4/fishctx.js'); d.load('v4/vessels.js'); d.load('v4/vessels.js'); d.ctx.AK.vessels.migrate(); d.ctx.AK.vessels.afterSync();
  const v = d.store.raw('vessels'); assert.equal(v.length, 1); assert.equal(v[0].id, 'v_legacy'); assert.equal(v[0].main, true); assert.equal(v[0].kind, 'boat');
  assert.deepEqual([v[0].name, v[0].len, v[0].cruise, v[0].limits.wind, v[0].limits.gust, v[0].limits.wave], ['CAPTAIN SOU', 7.6, 22, 16, 26, 1.1]);
  assert.equal(d.mem.get('alkyon-boat'), b0); assert.equal(d.mem.get('alkyon-limits'), l0); assert.equal(d.mem.get('alkyon-smart'), s0);
});
test('Σ7: δύο «συσκευές» offline με το ίδιο σκάφος → μετά το sync 1 v_legacy', async () => {
  const srv = new FakeServer(); const a = dev(srv), b = dev(srv); seed(a); seed(b); a.ctx.AK.vessels.migrate(); b.ctx.AK.vessels.migrate();
  await a.sync(); await b.sync(); await a.sync();
  const rows = srv.list('u1').filter(r => r.kind === 'vessels'); assert.equal(rows.length, 1); assert.equal(rows[0].id, 'v_legacy');
  assert.equal(a.store.raw('vessels').length, 1); assert.equal(b.store.raw('vessels').length, 1);
});
test('Σ7: χωρίς σκάφος· ακτή/ψαροντούφεκο → κάρτα «Ακτή»· τίποτα → καμία εγγραφή', () => {
  const srv = new FakeServer(); const d = device(srv); d.ls.set('alkyon-limits', { wind: 18, wave: 1.3, gust: 28 }); d.mem.set('alkyon-fprof', 'shore');
  d.load('v4/fishctx.js'); d.load('v4/vessels.js'); const v = d.store.raw('vessels'); assert.equal(v.length, 1); assert.equal(v[0].kind, 'shore');
  const e = device(new FakeServer()); e.load('v4/fishctx.js'); e.load('v4/vessels.js'); assert.equal(e.store.raw('vessels').length, 0);
});

/* ---------------- Βήμα 0 · 3: διπλή εγγραφή ---------------- */
test('Σ4: αλλαγή ★ → alkyon-boat.boat και alkyon-limits ίδια με το σκάφος (και cruise)', () => {
  const d = dev(new FakeServer()); seed(d); d.ctx.AK.vessels.migrate(); const V = d.ctx.AK.vessels, m = V.main();
  V.put(Object.assign({}, m, { len: 8.2, name: 'NEW', cruise: 25, limits: { wind: 12, gust: 20, wave: 0.8 } }));
  const b = d.ls.get('alkyon-boat'), L = d.ls.get('alkyon-limits');
  assert.deepEqual([b.boat.len, b.boat.name, b.boat.model, b.eng.hp], [8.2, 'NEW', 'SH 760', 200]);   /* τα άλλα πεδία του σκάφους μένουν */
  assert.deepEqual([L.wind, L.gust, L.wave], [12, 20, 0.8]); assert.equal(d.ls.get('alkyon-smart').cruise, 25);
});
test('Σ4: αλλαγή στις σημερινές οθόνες ΑΥΤΟΥ του κινητού (και πιο χαλαρά όρια) περνά στο ★', () => {
  const d = dev(new FakeServer()); seed(d); d.ctx.AK.vessels.migrate(); d.ls.set('alkyon-limits', { wind: 20, wave: 1.6, gust: 30 }); d.ctx.AK.vessels.fromLocal();
  assert.deepEqual(d.ctx.AK.vessels.main().limits, { wind: 20, gust: 30, wave: 1.6 });
  assert.deepEqual(d.ls.get('alkyon-limits'), { wind: 20, wave: 1.6, gust: 30 });   /* δεν «ξαναγυρίζει» */
});
test('Σ4/Σ6: παλιό κινητό χαλαρώνει τα όρια → το ★ ΔΕΝ χαλαρώνει· τα κάνει αυστηρότερα → το ★ αλλάζει', async () => {
  const srv = new FakeServer(); const n = dev(srv); seed(n); n.ctx.AK.vessels.migrate(); await n.sync();
  const o = dev(srv, { old: true }); await o.sync();
  o.ls.set('alkyon-limits', { wind: 22, wave: 1.8, gust: 32 }); await o.sync();
  await n.sync(); assert.deepEqual(n.ctx.AK.vessels.main().limits, { wind: 16, gust: 26, wave: 1.1 }); assert.equal(n.ls.get('alkyon-limits').wind, 16);
  await o.sync(); assert.equal(o.ls.get('alkyon-limits').wind, 16, 'το παλιό κινητό παίρνει πίσω τα όρια του ★');
  o.ls.set('alkyon-limits', { wind: 12, wave: 0.7, gust: 26 }); await o.sync(); await n.sync();
  assert.deepEqual(n.ctx.AK.vessels.main().limits, { wind: 12, gust: 26, wave: 0.7 });
  o.ls.set('alkyon-boat', Object.assign({}, BOAT, { boat: { name: 'RENAMED', model: 'SH 760', len: 7.6 } })); await o.sync(); await n.sync();
  assert.equal(n.ctx.AK.vessels.main().name, 'RENAMED', 'τα άλλα πεδία: κερδίζει το πιο πρόσφατο');
});

/* ---------------- Βήμα 0 · 4: σύγκρουση Σ6 ---------------- */
test('Σ6: το ίδιο σκάφος άλλαξε σε δύο συσκευές → min σε wind, gust, wave', async () => {
  const srv = new FakeServer(); const a = dev(srv), b = dev(srv); seed(a); a.ctx.AK.vessels.migrate(); await a.sync(); await b.sync();
  const va = a.ctx.AK.vessels.main(), vb = b.ctx.AK.vessels.main();
  a.ctx.AK.vessels.put(Object.assign({}, va, { limits: { wind: 18, gust: 22, wave: 1.0 } }));
  b.ctx.AK.vessels.put(Object.assign({}, vb, { name: 'B', limits: { wind: 14, gust: 28, wave: 1.4 } }));
  await a.sync(); await b.sync(); await a.sync(); await b.sync();
  for (const d of [a, b]) assert.deepEqual(d.ctx.AK.vessels.main().limits, { wind: 14, gust: 22, wave: 1.0 });
  assert.deepEqual(srv.get('u1', 'vessels', 'v_legacy').data.limits, { wind: 14, gust: 22, wave: 1.0 });
  assert.deepEqual(SM.minLim({ wind: 10 }, { wind: 12, gust: 20 }), { wind: 10, gust: 20 });
});

/* ---------------- Βήμα 0 · 5: tombstone ---------------- */
test('Σ8: σβήσιμο σκάφους → η έξοδος κρατά ίδιο vesselSnap', async () => {
  const srv = new FakeServer(); const d = dev(srv); seed(d); d.ctx.AK.vessels.migrate(); const V = d.ctx.AK.vessels;
  const id2 = V.put({ kind: 'rib', name: 'RIB', len: 5, limits: { wind: 12, gust: 18, wave: 0.6 } });
  const snap = V.snapOf(id2); const tid = d.store.save('trips', { prof: 'boat', vesselId: id2, vesselSnap: snap, startMs: 1, endMs: 2 });
  V.del(id2); await d.sync();
  assert.equal(V.get(id2), null); assert.ok(d.store.tombs().some(t => t.k === 'vessels' && t.id === id2));
  assert.equal(JSON.stringify(d.store.get('trips', tid).vesselSnap), JSON.stringify(snap)); assert.equal(srv.get('u1', 'vessels', id2).deleted, true);
  assert.equal(V.main().id, 'v_legacy');
});

/* ---------------- Βήμα 0 · 6: φρουρός SETS ---------------- */
test('Σ3: τα σκάφη ΔΕΝ είναι στις ρυθμίσεις· blob ρυθμίσεων από παλιό κινητό δεν σβήνει σκάφη', async () => {
  const st = SRC('v4/store.js'), sets = st.match(/var SETS=\[([^\]]*)\]/)[1];
  assert.ok(!/vessel/.test(sets), 'vessels στο SETS'); assert.ok(/'alkyon-gear'/.test(sets), 'το blob εργαλείων μένει καθρέφτης για τα παλιά κινητά');
  const srv = new FakeServer(); const n = dev(srv); seed(n); n.ctx.AK.vessels.migrate(); await n.sync();
  const o = dev(srv, { old: true }); await o.sync(); o.ls.set('alkyon-units', { x: 1 }); await o.sync();
  await n.sync(); assert.equal(n.store.raw('vessels').length, 1); assert.equal(srv.get('u1', 'vessels', 'v_legacy').deleted, false);
  assert.equal(o.mem.has('alkyon-vessels'), false, 'το παλιό κινητό αγνοεί το kind vessels');
});

/* ---------------- Βήμα 0 · 7: payload ---------------- */
test('Σ2: payload safety_trips (pushTrip), safeLoc και args του ▶ ίδια με το main (καμία δηλωμένη αλλαγή)', () => {
  const s = SRC('v4/trip.js'), h = x => crypto.createHash('sha256').update(x || '').digest('hex').slice(0, 16);
  const fn = name => { const i = s.indexOf('\nfunction ' + name + '('); const j = s.indexOf('\nfunction ', i + 5); return s.slice(i, j); };
  assert.equal(h(fn('pushTrip')), '2ab75fd3b84ed581' /* δηλωμένη αλλαγή DOT-398-FINAL-1: μία γραμμή, έλεγχος πριν από την πρώτη «ενεργή» (gate)· πριν: δηλωμένη αλλαγή m14 (Μ1.57, DOT-M14-REVIEW-01): μόνο ο έλεγχος της απάντησης· το payload φυλάγεται στο m14-trip-ack */); assert.equal(h(fn('safeLoc')), '81f02266162b91c1');
  assert.equal(h(s.match(/var args=\{prof:tProf[^\n]*?\};/)[0]), 'c26fbc46e9465769');
});

/* ---------------- Βήμα 0 · 8: άγνωστα πεδία ---------------- */
test('Σ8: η επεξεργασία από τον κώδικα κρατά τα νέα πεδία (Object.assign με την εγγραφή)', () => {
  const bf = SRC('v4/bite-form.js'); assert.ok(/var rec=Object\.assign\(\{\},e\|\|\{\}/.test(bf) || /rec=Object\.assign\(\{\},e/.test(bf), 'bite-form: η φόρμα ξεκινά από την εγγραφή');
  for (const [f, re] of [['v4/log-view.js', /Object\.assign\(\{\},t,/], ['v4/tripsum.js', /Object\.assign\(\{\},t/], ['v4/trip-extra.js', /Object\.assign\(\{\},t/]]) assert.ok(re.test(SRC(f)), f);
  /* και ο συγχρονισμός: ό,τι ήρθε από τον server μένει αυτούσιο */
  const st = { cache: { trips: [] }, tombs: [] };
  SM.mergePage(st, [{ kind: 'trips', id: 't', data: { id: 't', prof: 'boat', water: 'sea', platform: 'kayak', vesselSnap: { name: 'K' }, _u: 5 }, updated_at: '2026-12-19T10:00:00.000000+00:00' }]);
  assert.equal(st.cache.trips[0].platform, 'kayak'); assert.equal(st.cache.trips[0].vesselSnap.name, 'K');
});

/* ---------------- Βήμα 0 · 9: ρολόι / server ---------------- */
test('Σ9: οι ρυθμίσεις που διαβάζουν ρολόι και server (prof, limits) ίδιες πριν και μετά τη μετάβαση', async () => {
  const srv = new FakeServer(); const d = device(srv); seed(d); await d.sync();
  const before = srv.get('u1', 'settings', 'main').data; d.load('v4/fishctx.js'); d.load('v4/vessels.js'); await d.sync();
  const after = srv.get('u1', 'settings', 'main').data;
  assert.equal(after['alkyon-fprof'], before['alkyon-fprof']); assert.deepEqual(after['alkyon-limits'], before['alkyon-limits']); assert.deepEqual(after['alkyon-boat'], before['alkyon-boat']);
});

/* ---------------- Βήμα 0 · 10: αντίγραφο ---------------- */
test('Σ4β: επαναφορά παλιού αντιγράφου → 1 v_legacy, όρια ★ όχι πιο χαλαρά· νέο αντίγραφο → τα σκάφη επιστρέφουν', () => {
  const d = dev(new FakeServer()); seed(d); d.ctx.AK.vessels.migrate(); const V = d.ctx.AK.vessels;
  V.put(Object.assign({}, V.main(), { limits: { wind: 12, gust: 20, wave: 0.8 } }));
  /* παλιό αντίγραφο: γράφει τα παλιά κλειδιά όπως σήμερα (πιο χαλαρά), μετά restore([]) */
  d.ls.set('alkyon-limits', { wind: 20, wave: 1.6, gust: 30 }); V.restore(undefined);
  assert.equal(d.store.raw('vessels').filter(v => !v.deleted).length, 1); assert.deepEqual(V.main().limits, { wind: 12, gust: 20, wave: 0.8 });
  /* νέο αντίγραφο με σκάφη σε άδειο κινητό */
  const list = d.store.raw('vessels').concat([{ id: 'v2', kind: 'kayak', name: 'K', limits: { wind: 10, gust: 15, wave: 0.5 }, main: false, _u: 3 }]);
  const e = dev(new FakeServer()); const n = e.ctx.AK.vessels.restore(list);
  assert.equal(n, 2); assert.deepEqual(e.store.raw('vessels').map(v => v.id).sort(), ['v2', 'v_legacy']);
  assert.ok(/vessels:S\(\)\.raw\('vessels'\)/.test(SRC('v4/tackle-core.js')), 'το αντίγραφο έχει πεδίο vessels');
});

/* ================= Β. Δίχτυ / Παραγάδι / Κλουβί ================= */
/* gearCompact του trip.js, με ψεύτικο B/ls */
function compactOf(ls, store) {
  const s = SRC('v4/trip.js'), i = s.indexOf('function gearCompact('), j = s.indexOf('\nfunction back(', i);
  const B = { store, pest: () => false, gearPut: null };
  return new Function('ls', 'B', s.slice(i, j) + '; return gearCompact;')(ls, B);
}
function gearItem(id, set, haul, x) { return Object.assign({ id, type: 'net', name: 'Δίχτυ ' + id, state: 'done', set: { a: [35, 33], ta: set, tb: set + 600e3, pts: [[35, 33]] }, haul: { a: [35, 33], ta: haul, tb: haul + 600e3, pts: [[35, 33]] } }, x || {}); }
function memLs() { const m = {}; return { get: (k, d) => (k in m ? JSON.parse(m[k]) : d), set: (k, v) => { m[k] = JSON.stringify(v); return true; }, m }; }

test('§18Β 8: μία ριξιά σε ΜΙΑ έξοδο· «Παλιά ρίψη» και ριξιά του ρολογιού δεν μπαίνουν στην επόμενη έξοδο', () => {
  const H = 3600e3, T0 = Date.parse('2026-12-19T05:00:00Z'), ls = memLs();
  ls.set('alkyon-gear', { items: [gearItem('a', T0, T0 + H), gearItem('past', T0 - 20 * H, T0 - 10 * H, { att: 'gpast' }), gearItem('w', T0 - 3 * H, T0 + 1.5 * H, { src: 'watch' }), gearItem('out', T0, T0 + 9 * H, { state: 'done' })], seq: {} });
  const trips = [{ id: 'tw', sid: 'gw', startMs: T0 - 3 * H, endMs: T0 + 2 * H }];
  const gc = compactOf(ls, { raw: k => (k === 'trips' ? trips : []) });
  const out = gc('T1', 'S1', T0 - 30 * 60e3, T0 + 2 * H).map(x => x.id);
  assert.deepEqual(out, ['a'], 'μόνο η ριξιά που ανέβηκε μέσα στην έξοδο, χωρίς δική της έξοδο g');
  assert.equal(gc('T2', 'S2', T0 - 30 * 60e3, T0 + 2 * H), null, 'δεύτερη έξοδος στο ίδιο διάστημα: τίποτα (έχει att)');
});
test('§18Β 8: ριξιά σε έξοδο Α με ανέβασμα σε έξοδο Β → μπαίνει στη Β· με att από το «Τέλος ανεβάσματος» → στη δική της', () => {
  const H = 3600e3, T0 = Date.parse('2026-12-19T05:00:00Z'), ls = memLs();
  ls.set('alkyon-gear', { items: [Object.assign(gearItem('x', T0, T0 + 20 * H), { state: 'out', haul: null }), gearItem('y', T0, T0 + 30 * H, { att: 'SB' })], seq: {} });
  const gc = compactOf(ls, { raw: () => [] });
  assert.equal(gc('A', 'SA', T0 - H, T0 + 2 * H), null, 'Α: η ριξιά είναι ακόμα στη θάλασσα');
  const g = ls.get('alkyon-gear'); g.items[0] = gearItem('x', T0, T0 + 20 * H); ls.set('alkyon-gear', g);
  assert.deepEqual(gc('B', 'SB', T0 + 19 * H, T0 + 31 * H).map(x => x.id).sort(), ['x', 'y']);
  assert.ok(ls.get('alkyon-gear').items.every(i => i.att === 'B'));
});

test('§18Β 18: καθαρισμός διπλών μία φορά (ξανατρέχει χωρίς αλλαγή)· έξοδος g κρατά τη δική της· αλλιώς εκεί που ανέβηκε', async () => {
  const H = 3600e3, T0 = Date.parse('2026-12-19T05:00:00Z'), d = dev(new FakeServer());
  const p = gearItem('p', T0 - 30 * H, T0 - 20 * H), w = gearItem('w', T0 - 3 * H, T0 + H), z = gearItem('z', T0 - 50 * H, T0 - 40 * H);
  const own = d.store.save('trips', { sid: 'gp', startMs: p.set.ta, endMs: p.haul.tb, gear: [p], count: 2, kg: 1 });
  const t1 = d.store.save('trips', { sid: 'S1', startMs: T0 - 2 * H, endMs: T0 + 2 * H, gear: [p, w], count: 3, kg: 4 });
  const t2 = d.store.save('trips', { sid: 'S2', startMs: T0 + 3 * H, endMs: T0 + 5 * H, gear: [w, z], count: 1, kg: 0.5 });
  const t3 = d.store.save('trips', { sid: 'S3', startMs: T0 + 6 * H, endMs: T0 + 7 * H, gear: [z], count: 0, kg: 0 });
  const u1 = d.store.get('trips', t1)._u;
  assert.equal(d.ctx.AK.gearFix(), 0, 'συνδεδεμένος χωρίς πρώτο συγχρονισμό: περιμένει'); d.ls.set('alkyon-last', Date.now());
  assert.ok(d.ctx.AK.gearFix() > 0);
  assert.deepEqual(d.store.get('trips', own).gear.map(x => x.id), ['p']);
  assert.deepEqual(d.store.get('trips', t1).gear.map(x => x.id), ['w'], 'p έφυγε (έχει δική της), w μένει (ανέβηκε εδώ)');
  assert.deepEqual(d.store.get('trips', t2).gear.map(x => x.id), ['z'], 'w έφυγε· z: κανένα παράθυρο δεν περιέχει το ανέβασμα → στην πρώτη');
  assert.equal(d.store.get('trips', t3).gear, undefined);
  assert.equal(d.store.get('trips', t1).count, 3); assert.equal(d.store.get('trips', t1).kg, 4); assert.ok(d.store.get('trips', t1)._u > u1);
  const bak = d.ls.get('alkyon-gearfix-1219-bak'); assert.equal(bak.length, 3);
  const snap = JSON.stringify(d.store.raw('trips'));
  assert.equal(d.ctx.AK.gearFix(), 0); d.ls.set('alkyon-gearfix-1219', 0); assert.equal(d.ctx.AK.gearFix(), 0); assert.equal(JSON.stringify(d.store.raw('trips')), snap);
});

test('§18Β 9: παλιός client (blob) μαζί με νέο client (εγγραφές) → τίποτα δεν χάνεται', async () => {
  const srv = new FakeServer(); const n = dev(srv), o = dev(srv, { old: true });
  n.ls.set('alkyon-gear', { items: [gearItem('a', 1e12, 1e12 + 1e6)], seq: { net: 1 } }); n.ctx.AK.gearSync(); await n.sync();
  assert.equal(srv.get('u1', 'gear', 'a').data.id, 'a', 'η ριξιά ανέβηκε ως εγγραφή');
  await o.sync(); assert.deepEqual(o.ls.get('alkyon-gear').items.map(x => x.id), ['a'], 'το παλιό κινητό τη βλέπει από τις ρυθμίσεις');
  const g = o.ls.get('alkyon-gear'); g.items.push(gearItem('b', 2e12, 2e12 + 1e6)); g.items[0].notes = 'από το παλιό'; o.ls.set('alkyon-gear', g); await o.sync();
  await n.sync(); const ids = n.ls.get('alkyon-gear').items.map(x => x.id).sort();
  assert.deepEqual(ids, ['a', 'b']); assert.equal(n.store.get('gear', 'b').id, 'b'); assert.equal(n.store.get('gear', 'a').notes, 'από το παλιό');
  const ng = n.ls.get('alkyon-gear'); ng.items = ng.items.map(i => (i.id === 'b' ? Object.assign({}, i, { name: 'Νέο όνομα' }) : i)); n.ctx.AK.gearPut(ng); await n.sync(); await o.sync();
  assert.equal(o.ls.get('alkyon-gear').items.filter(x => x.id === 'b')[0].name, 'Νέο όνομα');
  /* διαγραφή στο παλιό (όχι του ρολογιού: χωρίς tombstone) → φεύγει και από το νέο.
     ΓΝΩΣΤΟ ΟΡΙΟ (μόνο όσο υπάρχουν κινητά ≤ 1.14.329): το παλιό κινητό διαβάζει τις γραμμές 'gear' με το gearMerge· αν η ριξιά άλλαξε
     στον server τα τελευταία ~2′ πριν από τον συγχρονισμό του (επικάλυψη του δείκτη), την ξαναβάζει. Μετά από έναν ήσυχο συγχρονισμό η διαγραφή μένει. */
  srv.clock += 300e6; await o.sync(); srv.clock += 300e6;
  const og = o.ls.get('alkyon-gear'); og.items = og.items.filter(x => x.id !== 'a'); o.ls.set('alkyon-gear', og); await o.sync(); await n.sync();
  assert.deepEqual(n.ls.get('alkyon-gear').items.map(x => x.id), ['b']); assert.equal(srv.get('u1', 'gear', 'a').deleted, true);
  /* διαγραφή στο νέο → φεύγει και από το παλιό (μέσω του blob των ρυθμίσεων) */
  const ng2 = n.ls.get('alkyon-gear'); ng2.items = []; n.ctx.AK.gearPut(ng2); await n.sync(); await o.sync();
  assert.deepEqual(o.ls.get('alkyon-gear').items, []); assert.equal(srv.get('u1', 'gear', 'b').deleted, true);
});

test('§18Β 9: διαγραφή στη συσκευή Α δεν ξαναέρχεται από τη Β· διπλό μήνυμα Garmin αγνοείται· αλλαγή του κινητού σε ριξιά ρολογιού μένει', async () => {
  const srv = new FakeServer(); const a = dev(srv), b = dev(srv);
  srv.upsert('u1', { kind: 'gear', id: 'w1', data: { id: 'w1', type: 'net', name: 'Δίχτυ', state: 'out', src: 'watch', set: { a: [35, 33], ta: 1e12, pts: [] }, haul: null, _u: 1e12 } });
  srv.upsert('u1', { kind: 'gear', id: 'w2', data: { id: 'w2', type: 'll', name: 'Παραγάδι', state: 'out', src: 'watch', set: { a: [35, 33], ta: 1e12, pts: [] }, haul: null, _u: 1e12 } });
  await a.sync(); await b.sync(); assert.deepEqual(a.ls.get('alkyon-gear').items.map(x => x.id).sort(), ['w1', 'w2']);
  /* Α σβήνει w1 */
  const g = a.ls.get('alkyon-gear'); g.items = g.items.filter(x => x.id !== 'w1'); a.ctx.AK.gearPut(g); await a.sync();
  assert.equal(srv.get('u1', 'gear', 'w1').deleted, true);
  /* διπλό μήνυμα Garmin: ο server ξαναγράφει τη γραμμή (ίδιο id, νέο _u) */
  srv.upsert('u1', { kind: 'gear', id: 'w1', data: { id: 'w1', type: 'net', name: 'Δίχτυ', state: 'out', src: 'watch', set: { a: [35, 33], ta: 1e12, pts: [] }, haul: null, _u: 2e12 } });
  await a.sync(); await b.sync(); await a.sync(); await b.sync();
  assert.ok(!a.ls.get('alkyon-gear').items.some(x => x.id === 'w1'), 'Α: δεν ξαναζωντανεύει'); assert.equal(srv.get('u1', 'gear', 'w1').deleted, true, 'η διαγραφή ξαναστάλθηκε');
  assert.ok(!b.ls.get('alkyon-gear').items.some(x => x.id === 'w1'), 'Β: έσβησε κι εκεί');
  /* ίδιο ή παλιότερο _u: καμία αλλαγή */
  const before = JSON.stringify(b.store.get('gear', 'w2')); srv.upsert('u1', { kind: 'gear', id: 'w2', data: Object.assign({}, srv.get('u1', 'gear', 'w2').data) }); await b.sync();
  assert.equal(JSON.stringify(b.store.get('gear', 'w2')).replace(/"_su":\d+,?/, ''), before.replace(/"_su":\d+,?/, ''));
  /* το κινητό άλλαξε τη ριξιά του ρολογιού (edited) → νεότερο μήνυμα του ρολογιού δεν τη γυρίζει πίσω */
  const bg = b.ls.get('alkyon-gear'); bg.items = bg.items.map(i => (i.id === 'w2' ? Object.assign({}, i, { name: 'Το δικό μου', edited: true, _u: 3e12 }) : i)); b.ctx.AK.gearPut(bg); await b.sync();
  srv.upsert('u1', { kind: 'gear', id: 'w2', data: { id: 'w2', type: 'll', name: 'Παραγάδι', state: 'out', src: 'watch', set: { a: [35, 33], ta: 1e12, pts: [] }, haul: null, _u: 9e12 } });
  await b.sync(); assert.equal(b.ls.get('alkyon-gear').items.filter(x => x.id === 'w2')[0].name, 'Το δικό μου');
});

test('§18Β 9: όλα τα παλιά tombstones (όχι μόνο του ρολογιού)· η πρώτη μετάβαση δίνει _u σε κάθε ριξιά μία φορά', async () => {
  const srv = new FakeServer(); const d = dev(srv);
  d.ls.set('alkyon-gear', { items: [gearItem('p1', 1e12, 1e12 + 1e6), gearItem('p2', 2e12, 2e12 + 1e6)], seq: {} });
  d.ctx.AK.gearSync(); const u = d.store.raw('gear').map(r => r._u); assert.equal(u.length, 2); assert.ok(u.every(Boolean));
  d.ctx.AK.gearSync(); d.ctx.AK.gearSync(); assert.deepEqual(d.store.raw('gear').map(r => r._u), u, 'ξανά: καμία νέα αλλαγή');
  const g = d.ls.get('alkyon-gear'); g.items = g.items.filter(x => x.id !== 'p1'); d.ctx.AK.gearPut(g);
  assert.ok(d.store.tombs().some(t => t.k === 'gear' && t.id === 'p1'), 'tombstone και για ριξιά του κινητού');
  assert.ok(!/gone\(it\)/.test(SRC('v4/gear-view.js')), 'όχι πια tombstone μόνο για του ρολογιού');
});

test('§18Β 18: σημεία GPS σε τοπικό κλειδί όσο τρέχει η φάση· στην εγγραφή ≤ 120 μόνο στο τέλος', async () => {
  const gv = SRC('v4/gear-view.js');
  assert.ok(/var PK='alkyon-gear-pts'/.test(gv)); assert.ok(!/SETS=\[[^\]]*alkyon-gear-pts/.test(SRC('v4/store.js')), 'δεν συγχρονίζεται');
  assert.ok(!/ph\.pts\.push\(pt\)/.test(gv), 'το watchPosition δεν γράφει πια στο blob σε κάθε σημείο');
  const d = dev(new FakeServer()); const pts = Array.from({ length: 500 }, (_, i) => [35 + i * 0.001, 33]);
  d.ls.set('alkyon-gear-pts', { g1: { ph: 'set', pts } });
  d.ls.set('alkyon-gear', { items: [{ id: 'g1', type: 'net', name: 'Δίχτυ 1', state: 'setting', set: { a: [35, 33], ta: Date.now() - 6e5, pts: [[35, 33]] }, haul: null }], seq: {} });
  d.ctx.AK.gearSync(); const before = d.store.get('gear', 'g1').set.pts.length;
  assert.equal(before, 1, 'όσο τρέχει: στην εγγραφή μόνο το πρώτο σημείο');
  assert.equal(d.ctx.AK.gearPts(d.ctx.AK.gearOf('g1')).length, 501, 'χάρτης/λεπτομέρειες βλέπουν και τα τοπικά');
});

test('§18Β 8: δύο ριξιές μαζί — «Τέλος του Δίχτυ 1 εδώ;» αντί για μπλοκάρισμα· τα σημεία πάνε στο τελευταίο', () => {
  const gv = SRC('v4/gear-view.js');
  assert.ok(/function busy\(go\)/.test(gv) && /Τέλος του «/.test(gv) && /Όχι, συνεχίζει/.test(gv));
  assert.ok(!/Τελείωσε πρώτα την τρέχουσα ρίψη/.test(gv), 'όχι πια μπλοκάρισμα');
  const d = dev(new FakeServer()), now = Date.now();
  d.ls.set('alkyon-gear', { items: [{ id: 'n1', type: 'net', name: 'Δίχτυ 1', state: 'setting', set: { a: [35, 33], ta: now - 6e5, pts: [] }, haul: null },
    { id: 'l1', type: 'll', name: 'Παραγάδι 1', state: 'hauling', set: { a: [35, 33], ta: now - 9e6, pts: [] }, haul: { a: [35, 33], ta: now - 1e5, pts: [] } }], seq: {} });
  const rec = { prof: 'boat' }; d.ctx.AK.gearTag(rec); assert.equal(rec.gear, 'l1', 'το ψάρι στο εργαλείο που ανεβαίνει');
});

test('§18Β 8: γρήγορη καταγραφή με δίχτυ που ανεβαίνει → χωρίς tk/τεχνητό, με gt και «Ιδιωτικό»', () => {
  const d = dev(new FakeServer());
  d.ls.set('alkyon-gear', { items: [{ id: 'n1', type: 'trap', name: 'Κλουβί 1', state: 'hauling', set: { a: [35, 33], ta: 1, pts: [] }, haul: { a: [35, 33], ta: 2, pts: [] } }], seq: {} });
  const rec = { prof: 'boat', tk: ['rod1', 'lure1'], tkw: { lure1: 20 }, lure: { tk: 'lure1', r: 1 } };
  d.ctx.AK.gearTag(rec); assert.equal(rec.gear, undefined, 'με εξοπλισμό καλαμιού: δεν δένεται');
  d.ctx.AK.gearTag(rec, { force: true });
  assert.deepEqual([rec.gear, rec.gt, rec.tech, rec.priv, rec.tk, rec.tkw, rec.lure], ['n1', 'trap', 'Κλουβί', true, undefined, undefined, undefined]);
  const bf = SRC('v4/bite-form.js'), q = bf.slice(bf.indexOf('B.quickRec=function('), bf.indexOf('B.quickRec=function(') + 4000);
  const gi = q.indexOf("B.gearTag(rec,{force:true})"), ti = q.indexOf('lastTk(B.prof())'), li = q.indexOf('B.lureAssign(rec');
  assert.ok(gi > 0 && gi < ti && /rec\.gear\?\[\]:lastTk/.test(q), 'πρώτα το εργαλείο, μετά (μόνο χωρίς εργαλείο) το lastTk');
  assert.ok(/!rec\.gear&&B\.lureAssign/.test(q) && li > gi, 'χωρίς lureAssign όταν δένεται σε εργαλείο');
});

test('§18Β 8: διαδρομή opt.gear → gt· tech μία τιμή· τα παλιά tech διαβάζονται· η φόρμα δεν δίνει εξοπλισμό καλαμιού', () => {
  const bf = SRC('v4/bite-form.js');
  assert.ok(/if\(!e&&opt&&opt\.gear\)\{ rec\.gear=opt\.gear\.id; rec\.gearName=opt\.gear\.name\|\|''; if\(opt\.gear\.type\) rec\.gt=opt\.gear\.type;/.test(bf));
  assert.ok(/trap:'Κλουβί'\}\[opt\.gear\.type\]/.test(bf) && !/trap:'Ζεμπίλι \/ παγίδα'\}\[opt/.test(bf));
  assert.ok(/if\(!e&&rec\.gear&&B\.gearStrip\) B\.gearStrip\(rec\);/.test(bf) && /if\(!e&&!rec\.gear&&!rec\.lure&&!rec\.lk&&B\.lureNow\)/.test(bf));
  assert.ok(/'Κλουβί':'Pot'/.test(bf) && /'Ζεμπίλι \/ παγίδα':'Trap \/ pot'/.test(bf), 'TECHX: νέο και παλιό');
  /* server και μάθηση τεχνητών: και η νέα και οι παλιές τιμές = παθητικό εργαλείο */
  const P = /'κλουβί'/; assert.ok(P.test(SRC('safety-job.mjs')) && P.test(SRC('quick-processor-index.ts')));
  const re = new RegExp(SRC('v4/lure-sug.js').match(/var PASSIVE_RE=\/(.*)\/i;/)[1], 'i'); for (const t of ['Κλουβί', 'Ζεμπίλι / παγίδα', 'Δίχτυ', 'Παραγάδι', 'Pot', 'Trap / pot']) assert.ok(re.test(t), t);
});

test('§18Β 18: ψάρι από εργαλείο → «Ιδιωτικό» από προεπιλογή· στην κοινότητα χωρίς θέση', () => {
  const bf = SRC('v4/bite-form.js'); assert.ok(/privAuto=!!\(\(opt&&opt\.gear\)\|\|\(B\.gearHauling&&B\.gearHauling\(\)\)(?:\|\|\(B\.tripGear&&B\.tripGear\.priv&&!\(opt&&opt\.at\)&&B\.tripGear\.priv\(\)\))?\);/.test(bf) && /if\(!e&&rec\.gear&&!privTouched\) priv\.checked=true;/.test(bf)); // ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ m-trip-gear: ιδιωτικό ΚΑΙ όταν η φάση της εξόδου είναι δίχτυ, παραγάδι ή κλουβί (μόνο προσθέτει περιπτώσεις)
  assert.ok(/gearPast[\s\S]*priv:true/.test(SRC('v4/gear-view.js')), 'και η «Παλιά ρίψη»');
  const c = SRC('v4/contrib.js'), i = c.indexOf('function rowOf('), j = c.indexOf('\nfunction sig(', i);
  const rowOf = new Function('B', 'CK', 'r1', 'msOf', 'window', c.slice(i, j) + '; return rowOf;')({ gearTypeOf: x => x.gt || null, gearTn: t => ({ net: 'Δίχτυ' })[t], store: { raw: () => [] } }, ['wind'], v => (typeof v === 'number' ? Math.round(v * 10) / 10 : null), () => 1, {});
  const g = rowOf('b', { id: 'b1', date: '2026-12-19', time: '06:00', species: 'Σαργός', lat: 35.12, lon: 33.4, gear: 'g1', gt: 'net', tech: 'Δίχτυ' });
  assert.deepEqual([g.lat, g.lon, g.tech], [null, null, 'Δίχτυ']);
  assert.equal(rowOf('b', { id: 'b2', date: '2026-12-19', time: '06:00', species: 'Σαργός', lat: 35.1, lon: 33.4, gear: 'g1', priv: true }), null, 'Ιδιωτικό: καθόλου');
  assert.equal(rowOf('b', { id: 'b3', date: '2026-12-19', time: '06:00', species: 'Σαργός', lat: 35.12, lon: 33.4 }).lat, 35.1, 'καλάμι: όπως πριν');
});

test('§18Β 8: ψάρι από εργαλείο δεν μπαίνει στη μάθηση του καλαμιού (φίλτρα b.gear / PASSIVE)', () => {
  assert.ok(/!b\.gear/.test(SRC('v4/gear-view.js')));
  for (const f of ['v4/insights.js', 'v4/whycatch.js']) if (fs.existsSync(path.join(ROOT, f))) assert.ok(/\.gear/.test(SRC(f)), f + ' φιλτράρει τα ψάρια από εργαλείο');
  assert.ok(/PASSIVE/.test(SRC('v4/lure-sug.js')) && /PASSIVE/.test(SRC('v4/contrib.js')));
});

test('§18Β 8: παλιό ψάρι με rec.gear μένει ίδιο (καμία μετατροπή, ούτε στον καθαρισμό)', async () => {
  const d = dev(new FakeServer()); const id = d.store.save('bites', { date: '2026-11-01', time: '06:00', gear: 'g0', tech: 'Ζεμπίλι / παγίδα', tk: ['x'] }); const b0 = JSON.stringify(d.store.get('bites', id));
  d.ls.set('alkyon-gear', { items: [gearItem('g0', 1e12, 1e12 + 1e6, { type: 'trap' })], seq: {} }); d.ctx.AK.gearSync(); d.ctx.AK.gearFix();
  assert.equal(JSON.stringify(d.store.get('bites', id)), b0);
  assert.equal(d.ctx.AK.gearTypeOf(d.store.get('bites', id)), 'trap');
});

test('§18Β 8: B.gearRelink ξαναμετρά n/kg της ριξιάς στις εξόδους', () => {
  const d = dev(new FakeServer()); const H = 3600e3;
  d.ls.set('alkyon-gear', { items: [gearItem('g1', 1e12, 1e12 + H), gearItem('g2', 1e12, 1e12 + H)], seq: {} }); d.ctx.AK.gearSync();
  const tid = d.store.save('trips', { sid: 'S', gear: [Object.assign(gearItem('g1', 1e12, 1e12 + H), { n: 1, kg: 2 }), Object.assign(gearItem('g2', 1e12, 1e12 + H), { n: 0, kg: 0 })] });
  const bid = d.store.save('bites', { date: '2026-12-19', time: '06:00', gear: 'g1', gt: 'net', tech: 'Δίχτυ', kg: 2 });
  d.ctx.AK.gearRelink({ id: bid }, 'g2');
  const t = d.store.get('trips', tid); assert.deepEqual(t.gear.map(x => [x.id, x.n, x.kg]), [['g1', 0, 0], ['g2', 1, 2]]);
  d.ctx.AK.gearRelink({ id: bid }, null); assert.equal(d.store.get('bites', bid).gear, undefined);
});

test('Νόμος Ελλάδας: το ανέλεγκτο κείμενο βγήκε· μένει «η καταγραφή δεν νομιμοποιεί το εργαλείο»', () => {
  const gv = SRC('v4/gear-view.js'); assert.ok(!/150 αγκίστρια|150 hooks/.test(gv)); assert.ok(/Η καταγραφή δεν νομιμοποιεί το εργαλείο/.test(gv));
});

test('Native GPS εργαλείου: χωρίς έξοδο δική του υπηρεσία χωρίς server (url κενό, κλειδί ≠ κενό), 60′, ποτέ stop της εξόδου', () => {
  const gv = SRC('v4/gear-view.js');
  assert.ok(/n\.start\(\{id:'gear-'\+it\.id,key:hexKey\(\),url:'',apikey:''/.test(gv), 'url κενό = τίποτα στον server· το Android απορρίπτει κενό key');
  assert.ok(/Alkyon · εργαλείο στη θάλασσα/.test(gv) && /NMAX=60\*60000/.test(gv));
  assert.ok(/if\(!tripOn\(\)&&n\.stop\)/.test(gv), 'δεν σταματά την υπηρεσία μιας εξόδου');
  assert.ok(/if\(NTv\(\)\)\{ webStop\(\);/.test(gv), 'στην εφαρμογή: χωρίς watchPosition / wakeLock');
});

test('Ασφάλεια (μπλοκάρει το release): golden payload και ειδοποίηση εξόδου ίδια· το job του server: προεπιλογή 15′, grace_min μόνο από το m-fishctx-grace', () => {
  /* m-fishctx-grace (Dinos 20/12 04:26, δηλωμένη αλλαγή test): ως τώρα έλεγχε ότι το grace_min ΔΕΝ υπάρχει (ήταν σε δικό του branch)·
     μετά το merge του ελέγχει ότι η προεπιλογή μένει 15′ και ότι server + quick-processor διαβάζουν το ίδιο graceOf. */
  const job = SRC('safety-job.mjs'), qp = SRC('quick-processor-index.ts');
  assert.ok(/SAFE_GRACE_MIN = 15/.test(job) && /function graceOf\(t\)/.test(job) && /: SAFE_GRACE_MIN; \}/.test(job), 'προεπιλογή 15′ όταν λείπει/άκυρο το grace_min');
  assert.ok(/graceOf\(t\)/.test(qp) && /SAFE_GRACE_MIN = 15/.test(qp), 'το quick-processor έχει τον ίδιο κανόνα');
});

test('Native GPS εργαλείου (ψεύτικο πρόσθετο): χωρίς έξοδο start με url κενό· σημεία στα τοπικά· 60′ → stop χωρίς επανεκκίνηση· με έξοδο κανένα start', async () => {
  const d = dev(new FakeServer()), calls = [], tick = () => new Promise(r => setImmediate(r));
  let fx = [];
  d.ctx.AKN = { trip: { start: o => { calls.push(['start', o]); return Promise.resolve({ ok: true }); }, stop: () => { calls.push(['stop']); return Promise.resolve(); }, fixes: o => { calls.push(['fixes', o.id]); const a = fx; fx = []; return Promise.resolve({ fixes: a }); } } };
  const now = Date.now();
  d.ctx.AK.gearPut({ items: [{ id: 'n1', type: 'net', name: 'Δίχτυ 1', state: 'setting', set: { a: [35, 33], ta: now, pts: [[35, 33]] }, haul: null }], seq: {} });
  for (let i = 0; i < 4; i++) await tick();
  const st = calls.find(c => c[0] === 'start'); assert.ok(st, 'ξεκίνησε η υπηρεσία');
  assert.equal(st[1].id, 'gear-n1'); assert.equal(st[1].url, ''); assert.ok(st[1].key.length >= 16); assert.match(st[1].title, /εργαλείο στη θάλασσα/);
  fx = [[35.001, 33, now + 1000, 5], [35.002, 33, now + 2000, 5], [35.5, 33, now + 3000, 90]];   /* το τελευταίο: ακρίβεια > 60 m → έξω */
  d.ctx.AK.gearPut(d.ls.get('alkyon-gear')); for (let i = 0; i < 4; i++) await tick();
  assert.equal(calls.filter(c => c[0] === 'start').length, 1, 'μία υπηρεσία ανά φάση');
  /* 60′: σταματά και δεν ξαναρχίζει */
  const o = d.ls.get('alkyon-gear-nat'); o.t0 = now - 61 * 60000; d.ls.set('alkyon-gear-nat', o);
  d.ctx.AK.gearPut(d.ls.get('alkyon-gear')); for (let i = 0; i < 6; i++) await tick();
  assert.equal(calls.filter(c => c[0] === 'stop').length, 1); assert.equal(d.ls.get('alkyon-gear-nat').stopped, 1);
  d.ctx.AK.gearPut(d.ls.get('alkyon-gear')); for (let i = 0; i < 6; i++) await tick();
  assert.equal(calls.filter(c => c[0] === 'start').length, 1, 'όχι επανεκκίνηση μετά τα 60′');
  assert.deepEqual(JSON.parse(JSON.stringify(d.ls.get('alkyon-gear-pts').n1.pts)), [[35.001, 33], [35.002, 33]]);
  /* μέσα σε έξοδο: κανένα start (τα σημεία από τη διαδρομή της εξόδου) */
  const e = dev(new FakeServer()), c2 = [];
  e.ctx.AKN = { trip: { start: o => { c2.push('start'); return Promise.resolve({ ok: true }); }, stop: () => { c2.push('stop'); return Promise.resolve(); }, fixes: () => Promise.resolve({ fixes: [] }) } };
  e.ctx.AK.trip = { active: () => true, track: () => null };
  e.ctx.AK.gearPut({ items: [{ id: 'n2', type: 'net', name: 'Δίχτυ 2', state: 'hauling', set: { a: [35, 33], ta: now, pts: [] }, haul: { a: [35, 33], ta: now, pts: [] } }], seq: {} });
  for (let i = 0; i < 6; i++) await tick(); assert.deepEqual(c2, []);
});

test('Τέλος ανεβάσματος μέσα σε έξοδο: att = id εξόδου, τα ψάρια παίρνουν την έξοδο, σημεία από τη διαδρομή της εξόδου (≤ 120)', async () => {
  const d = dev(new FakeServer()), now = Date.now(), ta = now - 3600e3;
  const pts = Array.from({ length: 400 }, (_, i) => [35 + i * 0.0005, 33, ta + (i + 1) * 5000, 5]);
  d.ctx.AK.trip = { active: () => true, track: () => ({ pts }), mergeNow: () => Promise.resolve(1) };
  d.ls.set('alkyon-safe', { active: true, id: 'trip-X', start: ta - 60000 });
  d.ctx.AK.gearPut({ items: [{ id: 'h1', type: 'll', name: 'Παραγάδι 1', state: 'hauling', set: { a: [35, 33], ta: ta - 9e6, tb: ta - 8e6, pts: [[35, 33]] }, haul: { a: [35, 33], ta, pts: [[35, 33]] } }], seq: {} });
  const bid = d.store.save('bites', { date: '2026-12-19', time: '06:00', gear: 'h1', gt: 'll', tech: 'Παραγάδι' });
  d.ctx.AK.gearEnd.haul('h1'); for (let i = 0; i < 10 && d.ls.get('alkyon-gear').items[0].state !== 'done'; i++) await new Promise(r => setImmediate(r));
  const it = d.ls.get('alkyon-gear').items[0];
  assert.equal(it.state, 'done'); assert.equal(it.att, 'trip-X'); assert.equal(d.store.get('bites', bid).trip, 'trip-X');
  assert.ok(it.haul.pts.length > 50 && it.haul.pts.length <= 121, String(it.haul.pts.length));
  assert.equal(d.store.get('gear', 'h1').haul.pts.length, it.haul.pts.length, 'και στην εγγραφή');
  assert.equal((d.ls.get('alkyon-gear-pts') || {}).h1, undefined, 'τα τοπικά σβήνουν στο τέλος της φάσης');
});
