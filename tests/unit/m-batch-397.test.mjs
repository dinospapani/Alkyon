/* Πακέτο 397 (Dinos 30/12/2026 11:08): Μ13.36 διαγραφή, Μ13.31 κύμα ακτής χωρίς σήμα, Μ13.30β Έλεγχος χωρίς σήμα. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { FakeServer, device, ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), HOUR = 36e5;
/* κόβει εγγραφές όπως το γεμάτο κινητό: το πραγματικό ls.set γυρίζει false */
const deny = (d, f) => { const s = d.ls.set; d.ls.set = (k, v) => f(k, JSON.stringify(v)) ? false : (s.call(d.ls, k, v), true); return () => { d.ls.set = (k, v) => (s.call(d.ls, k, v), true); }; };

test('Μ13.36: δεν γράφεται ούτε σημάδι ούτε λίστα → false, το στοιχείο μένει, δεν μοιάζει σβησμένο ούτε μετά από συγχρονισμό', async () => {
  const srv = new FakeServer(), a = device(srv), id = a.store.save('stock', { n: 3, note: 'x' }); await a.sync();
  const un = deny(a, k => k === 'alkyon-tomb' || k === 'alkyon-stock'); assert.equal(a.store.remove('stock', id, { quiet: true }), false); un();
  assert.equal(a.store.get('stock', id).note, 'x'); assert.equal(a.store.tombs().length, 0); await a.sync(); assert.equal(a.store.get('stock', id).n, 3); assert.notEqual(srv.get('u1', 'stock', id).deleted, true);
  assert.equal(a.store.remove('stock', id), true); await a.sync(); assert.equal(srv.get('u1', 'stock', id).deleted, true); assert.equal(a.store.get('stock', id), null);
});
test('Μ13.36: γεμάτος χώρος, η διαγραφή ελευθερώνει → γράφονται και τα δύο· αποτυχία λίστας → τίποτα δεν αλλάζει', async () => {
  const srv = new FakeServer(), a = device(srv), id = a.store.save('stock', { n: 1, note: 'σημείωση με κανονικό μέγεθος εγγραφής, 60+ χαρακτήρες' }), b = a.store.save('stock', { n: 2 });
  let shrunk = false, un; const len = JSON.stringify(a.ls.get('alkyon-stock')).length;
  un = deny(a, (k, v) => { if (k === 'alkyon-stock' && v.length < len) shrunk = true; return k === 'alkyon-tomb' && !shrunk; }); assert.equal(a.store.remove('stock', id), true); un(); assert.equal(a.store.tombs().length, 1); assert.equal(a.store.get('stock', id), null);
  un = deny(a, k => k === 'alkyon-stock'); assert.equal(a.store.remove('stock', b, { quiet: true }), false); un(); assert.equal(a.store.get('stock', b).n, 2); assert.equal(a.store.tombs().length, 1);
});
test('Μ13.36: κλείσιμο ανάμεσα στις δύο εγγραφές → το heal τελειώνει τη διαγραφή· νεότερη εγγραφή κερδίζει το παλιό σημάδι', async () => {
  const srv = new FakeServer(), a = device(srv), id = a.store.save('stock', { n: 1 }), id2 = a.store.save('stock', { n: 2 }); await a.sync(); const r = a.store.get('stock', id), r2 = a.store.get('stock', id2);
  a.ls.set('alkyon-tomb', [{ k: 'stock', id, u: r._u + 5 }, { k: 'stock', id: id2, u: r2._u - 5 }]); await a.sync();
  assert.equal(a.store.get('stock', id), null); assert.equal(srv.get('u1', 'stock', id).deleted, true); assert.equal(a.store.get('stock', id2).n, 2); assert.notEqual(srv.get('u1', 'stock', id2).deleted, true); assert.equal(a.store.heal(), 0);
});

test('Μ13.36 (ChatGPT 30/12): γεμάτος χώρος ΚΑΙ κλείσιμο πριν γραφτεί το σημάδι → η διαγραφή δεν ξεχνιέται, δεν ανεβαίνει ως ζωντανή, δεν επανέρχεται', async () => {
  const srv = new FakeServer(), a = device(srv), id = a.store.save('stock', { n: 1, note: 'x'.repeat(300) }); await a.sync();
  const s = a.ls.set, w = (k, v) => (s.call(a.ls, k, v), true);
  a.ls.set = (k, v) => { if (k === 'alkyon-tomb') throw new Error('κλείσιμο'); return w(k, v); }; /* η λίστα γράφτηκε με το σημείωμα, η εφαρμογή κλείνει πριν από το σημάδι */
  assert.throws(() => a.store.remove('stock', id)); assert.equal(a.store.raw('stock').length, 0); assert.equal(a.store.get('stock', id), null); assert.equal(a.store.tombs().length, 1, 'το σημείωμα μετρά ως διαγραφή');
  a.ls.set = (k, v) => k === 'alkyon-tomb' ? false : w(k, v); const b = a.store.save('stock', { n: 5 }); assert.equal(a.store.tombs().length, 1, 'άλλη αποθήκευση δεν χάνει το σημείωμα'); assert.equal(a.store.raw('stock').length, 1);
  a.ls.set = s; await a.sync(); assert.equal(srv.get('u1', 'stock', id).deleted, true); assert.equal(srv.get('u1', 'stock', b).data.n, 5); assert.ok(!JSON.stringify(a.ls.get('alkyon-stock')).includes('_del')); assert.equal(a.store.get('stock', id), null);
  /* το σημάδι δεν χωρά ούτε μετά: η διαγραφή ισχύει (true), η Αναίρεση τη φέρνει πίσω */
  const c = a.store.get('stock', b); a.ls.set = (k, v) => k === 'alkyon-tomb' ? false : w(k, v); assert.equal(a.store.remove('stock', b), true); assert.equal(a.store.get('stock', b), null); a.ls.set = s; assert.equal(a.store.save('stock', c), b); assert.equal(a.store.get('stock', b).n, 5); assert.equal(a.store.tombs().filter(t => t.id === b).length, 0); await a.sync(); assert.notEqual(srv.get('u1', 'stock', b).deleted, true);
});
test('Μ13.36 (ChatGPT 30/12): δεύτερη ανοιχτή καρτέλα βλέπει αμέσως τη διαγραφή που έγραψε η πρώτη σε γεμάτο χώρο', () => {
  const srv = new FakeServer(), a = device(srv), b = device(srv), id = a.store.save('stock', { n: 1, note: 'x'.repeat(200) }); b.mem.set('alkyon-stock', a.mem.get('alkyon-stock')); assert.equal(b.store.get('stock', id).n, 1);
  const un = deny(a, k => k === 'alkyon-tomb'); assert.equal(a.store.remove('stock', id), true); un(); b.mem.set('alkyon-stock', a.mem.get('alkyon-stock')); assert.equal(b.store.raw('stock').length, 0); assert.equal(b.store.tombs().length, 1);
});
/* ---------- Μ13.36, συμβόλαιο της remove (Dot 30/12 16:00): false = τίποτα δεν άλλαξε ΚΑΙ τίποτα δεν θα σβηστεί αργότερα · true = σβήστηκε και μένει σβησμένο ---------- */
/* νέα εκκίνηση της εφαρμογής στο ίδιο κινητό: ίδια αποθήκη, νέος κώδικας στη μνήμη, heal() όπως στο άνοιγμα */
const relaunch = (srv, d, tk) => { const n = device(srv); n.mem.clear(); d.mem.forEach((v, k) => n.mem.set(k, v)); if (tk) { n.load('v4/tackle-core.js'); n.G = n.ctx.AK.lureBags; } n.store.heal(); return n; };
/* bad(i, κλειδί) → η i-οστή εγγραφή δεν γράφεται ('crash' = κλείνει εκεί η εφαρμογή). Γυρίζει την αναίρεση */
const fault = (d, bad) => { const s = d.ls.set; let i = 0; d.ls.set = (k, v) => { const r = bad(i++, k); if (r === 'crash') throw new Error('crash'); if (r) return false; s.call(d.ls, k, v); return true; }; return () => { d.ls.set = (k, v) => (s.call(d.ls, k, v), true); return i; }; };
for (const order of ['εκκίνηση → συγχρονισμός', 'συγχρονισμός → εκκίνηση']) for (const who of ['ab', 'ba']) test(`Μ13.36: το σημάδι γράφεται, η λίστα και η επιστροφή όχι → false και η εγγραφή μένει για πάντα (${order}, ${who})`, async () => {
  const srv = new FakeServer(), a = device(srv), b = device(srv), id = a.store.save('stock', { n: 3, note: 'A' }); await a.sync(); await b.sync(); let t = 0;
  const un = fault(a, (i, k) => k === 'alkyon-stock' || (k === 'alkyon-tomb' && ++t > 1)); const r = a.store.remove('stock', id, { quiet: true }); un();
  assert.equal(r, false); assert.equal(a.store.get('stock', id).note, 'A'); assert.equal(a.store.tombs().length, 0, 'κανένα κρυφό σημάδι');
  let c = a; if (order[0] === 'ε') c = relaunch(srv, a); for (let i = 0; i < 2; i++) for (const w of who) await (w === 'a' ? c : b).sync(); if (order[0] === 'σ') c = relaunch(srv, c);
  await c.sync(); await b.sync(); for (const d of [c, b]) assert.equal(d.store.get('stock', id).n, 3); assert.notEqual(srv.get('u1', 'stock', id).deleted, true);
});
test('Μ13.36: κάθε συνδυασμός αποτυχίας στις 6 πρώτες εγγραφές, και κλείσιμο σε κάθε βήμα → η απάντηση ισχύει και μετά από εκκίνηση και συγχρονισμό', async () => {
  const run = async (bad, crash) => { const srv = new FakeServer(), a = device(srv), b = device(srv), id = a.store.save('stock', { n: 1, note: 'κανονική εγγραφή' }), o = a.store.save('stock', { n: 9 }); await a.sync(); await b.sync(); const un = fault(a, bad); let r; try { r = a.store.remove('stock', id, { quiet: true }); } catch (e) { r = 'crash'; } un();
    const here = !!a.store.get('stock', id); if (r !== 'crash') assert.equal(here, !r); else assert.ok(crash); const c = relaunch(srv, a); assert.equal(!!c.store.get('stock', id), here, 'μετά την εκκίνηση'); await b.sync(); await c.sync(); await b.sync(); await c.sync();
    for (const d of [c, b]) { assert.equal(!!d.store.get('stock', id), here, 'μετά τον συγχρονισμό'); assert.equal(d.store.get('stock', o).n, 9); } assert.equal(!!srv.get('u1', 'stock', id).deleted, !here); return r; };
  const seen = new Set(); for (let m = 0; m < 64; m++) seen.add(await run(i => !!(m >> i & 1))); assert.deepEqual([...seen].sort(), [false, true]); for (let n = 0; n < 4; n++) await run(i => i === n && 'crash', true);
});
/* η συναλλαγή του Εξοπλισμού πάνω στην πραγματική αποθήκη: μικρό κουτί με όνομα, μέσα σε μεγάλο */
test('Μ13.36 + Μ13.35: διαγραφή κουτιού με αποτυχίες της αποθήκης → «δεν έγινε» = όλα όπως πριν, και μετά από εκκίνηση και συγχρονισμό· «στη μέση» = το ίδιο εισιτήριο τα φέρνει πίσω· Αναίρεση ακριβής', async () => {
  const strip = d => JSON.stringify(d.store.raw('stock').map(({ _u, _su, ...x }) => x).sort((x, y) => (x.id < y.id ? -1 : 1))), K = 'c:k1', seen = {};
  const one = async bad => { const srv = new FakeServer(), a = device(srv), b = device(srv); a.load('v4/tackle-core.js'); const G = a.ctx.AK.lureBags, A = G.create('A').id; assert.ok(G.setBoxName(K, 'Μικρό')); assert.ok(G.move(K, null, A).ok); await a.sync(); await b.sync(); const s0 = strip(a);
    const un = fault(a, bad), r = G.delBox(K), n = un(), key = r.ok ? 'ok' : r.err; seen[key] = (seen[key] || 0) + 1;
    if (key === 'part') assert.equal(G.undo(r.tk), true); if (!r.ok) { assert.equal(strip(a), s0, key); assert.equal(a.store.tombs().length, 0, key); }
    if (r.ok) { assert.ok(!strip(a).includes('Μικρό')); if (n % 2) { assert.equal(G.undo(r.tk), true); assert.equal(strip(a), s0, 'Αναίρεση'); } }
    const want = strip(a), c = relaunch(srv, a, true); assert.equal(strip(c), want, key + ' εκκίνηση'); await b.sync(); await c.sync(); await b.sync(); await c.sync(); assert.equal(strip(c), want, key + ' συγχρονισμός'); assert.equal(strip(b), want, key + ' δεύτερο κινητό'); return n; };
  const n = await one(() => false); for (let i = 0; i < n + 2; i++) for (let j = i + 1; j <= n + 6; j++) await one(x => x >= i && x < j);
  for (let from = 0; from < 3; from++) { let t = 0, l = 0; await one((i, k) => k === 'alkyon-stock' ? ++l > from : k === 'alkyon-tomb' ? ++t > from + 1 : false); }
  assert.ok(seen.ok && seen.save, JSON.stringify(seen)); console.log('# έκβαση', JSON.stringify(seen));
});
/* ---------- κύμα ακτής ---------- */
function wave(o = {}) {
  const S = Object.assign({ on: true, net: true, clock: 0, calls: 0 }, o), L = o.L || {}, now0 = Math.floor(Date.now() / HOUR) * HOUR; class D extends Date { constructor(...a) { a.length ? super(...a) : super(Date.now() + S.clock); } static now() { return Date.now() + S.clock; } }
  const SC = { ALG: 'w2a', tkey: (a, b) => a + '/' + b, hasTile: () => true, tileAt: () => ({}), tileState: () => 'ok', cellAt: () => ({ t: { lat1: 1, lon0: 1 }, k: 7 }), cellLoad: () => Promise.resolve({ t: { lat1: 1, lon0: 1 }, k: 7 }), spot: () => ({ spot: 0.3, lo: 0.2, hi: 0.5, hiRaw: 0.5, spotRaw: 0.3, breaking: false, depthQ: 'emodnet', distKm: 1, near: 1 }), conservative: () => 0.5 };
  const fetch = u => { S.calls++; if (!S.net || (S.windFail && /v1\/forecast/.test(u))) return Promise.reject(new Error('net')); const t0 = Math.floor(D.now() / HOUR) * HOUR, time = Array.from({ length: 97 }, (_, i) => new Date(t0 + (i - 24) * HOUR).toISOString().slice(0, 16)), v = x => time.map(() => x); return Promise.resolve({ ok: true, json: () => Promise.resolve(S.dup && /marine/.test(u) ? { hourly: { time: Array(97).fill(time[30]), wave_height: v(0.8), swell_wave_height: v(0.4) } } : S.apart ? { latitude: 34.7, longitude: 32.4, hourly: { time, wind_speed_10m: time.map((_, i) => i < 48 ? 8 : null), wind_direction_10m: v(270), wave_height: time.map((_, i) => i < 48 ? null : 0.8), swell_wave_height: v(0.4) } } : S.empty && /marine/.test(u) ? { hourly: { time: [] } } : { latitude: 34.7, longitude: 32.4, hourly: { time, wind_speed_10m: v(8), wind_direction_10m: v(270), wave_height: v(0.8), wave_period: v(5), wave_direction: v(270), swell_wave_height: v(0.4), swell_wave_direction: v(270), swell_wave_period: v(6), wind_wave_height: v(0.3), wind_wave_direction: v(270), wind_wave_period: v(3) } }) }); };
  const B = { T: a => a, num: String, ls: { get: (k, d) => k in L ? JSON.parse(L[k]) : d, set: (k, x) => { if (S.full) return false; L[k] = JSON.stringify(x); return true; } } }, nav = { get onLine() { return S.on; } }, win = { AK: B, AlkyonSeaCore: SC };
  vm.runInContext(SRC('v4/waveat.js'), vm.createContext({ window: win, AK: B, navigator: nav, fetch, Date: D, Math, Object, Array, JSON, Promise, String, Number, isFinite, Infinity, Error })); return { B, S, L, t: now0 }; }
test('Μ13.31: τα στοιχεία της ακτής μένουν στο κινητό· μετά από επανεκκίνηση χωρίς σήμα η Πρόγνωση τα διαβάζει ως 24 ώρες, με τη δική τους ώρα· ο Χάρτης κρατά τις 3 ώρες', async () => {
  const a = wave(); assert.equal(await a.B.waveKeep(34.7, 32.4), 'full');
  const b = wave({ on: false, L: a.L, clock: 12 * HOUR }); assert.ok(await b.B.waveDay(34.7, 32.4)); assert.equal(b.S.calls, 0); const at = b.t + 14 * HOUR;
  assert.equal(b.B.waveNow(34.7, 32.4, at, true).spot, 0.3); assert.equal(b.B.waveNow(34.7, 32.4, at), null, 'χωρίς held: το όριο των 3 ωρών'); assert.equal(b.B.waveCov(34.7, 32.4).st, 'ok'); assert.ok(Math.abs(b.B.waveOld(34.7, 32.4) - Date.now()) < 6e4);
  assert.ok(b.B.waveLim(34.7, 32.4) < b.t + 73 * HOUR, 'ο ορίζοντας μετρά από τη λήψη, όχι από τώρα');
  const c = wave({ on: false, L: a.L, clock: 25 * HOUR }); assert.equal(await c.B.waveDay(34.7, 32.4), null); assert.equal(c.B.waveNow(34.7, 32.4, c.t + 26 * HOUR, true), null); assert.equal(c.B.waveOld(34.7, 32.4), 0);
});
test('Μ13.31: με σήμα που δεν φέρνει απάντηση, ή φέρνει τη μισή, τα πλήρη που έχουμε δεν χάνονται· γεμάτος χώρος το λέει', async () => {
  const a = wave(); await a.B.waveKeep(34.7, 32.4);
  for (const o of [{ net: false }, { windFail: true }, { empty: true }, { apart: true }, { dup: true }]) { const b = wave(Object.assign({ L: a.L, clock: 5 * HOUR }, o)); assert.ok(await b.B.waveDay(34.7, 32.4)); assert.ok(b.S.calls > 0, 'προσπαθεί'); assert.equal(b.B.waveNow(34.7, 32.4, b.t + 6 * HOUR, true).spot, 0.3); }
  const e = wave({ empty: true, L: Object.assign({}, a.L), clock: 5 * HOUR }); await e.B.waveKeep(34.7, 32.4); assert.equal(JSON.parse(e.L['alkyon-v4-wraw'])[0].m.time.length, 97);
  const f = wave(); f.S.full = true; assert.equal(await f.B.waveKeep(34.7, 32.4), 'fail'); const n = wave({ net: false }); assert.equal(await n.B.waveKeep(34.7, 32.4), 'fail');
  const d = wave({ L: a.L, clock: 5 * HOUR }); await d.B.waveDay(34.7, 32.4); assert.equal(d.B.waveOld(34.7, 32.4), 0, 'με σήμα έρχεται νέα');
});
/* η πραγματική πύλη: άγνωστο κύμα + γνωστή υπέρβαση ανέμου ή ριπών → «εκτός», όχι «άγνωστο» */
test('Μ13.31 (Dot 30/12 11:01): άγνωστο κύμα δεν κρύβει γνωστή υπέρβαση ανέμου, ριπών ή καταιγίδα', () => {
  const F = SRC('v4/forecast-view.js'), g = n => { const i = F.indexOf('function ' + n + '('); let d = 0, j = F.indexOf('{', i); for (let k = j; k < F.length; k++) { if (F[k] === '{') d++; if (F[k] === '}' && !--d) return F.slice(i, k + 1); } };
  const c = vm.createContext({ isFinite, Math }); vm.runInContext("var LIM=function(){return {wind:14,gust:24,wave:0.9};},wvQ=function(){return null;},wvF=function(){return 1;},locPend=function(){return true;},shelOk=function(){return false;};" + g('gateWhy') + g('gateOf'), c); const G = q => c.gateOf(Object.assign({ safe: false, wind: 8, gust: 12, wave: 0.4, code: 0 }, q), {});
  assert.equal(G({}), 'unk'); assert.equal(G({ wind: 18 }), 'no'); assert.equal(G({ gust: 30 }), 'no'); assert.equal(G({ code: 95 }), 'no'); assert.equal(G({ wave: null, wind: 18 }), 'no'); assert.equal(G({ wave: null }), 'unk'); assert.deepEqual([...c.gateWhy({ wind: 18, gust: 30, wave: null }, {})], ['wind', 'gust', 'data_local']);
});
test('Μ13.30β: χωρίς σήμα καμία απομακρυσμένη γραμμή δεν γράφει ✓· απάντηση από αποθήκη δεν είναι έλεγχος', async () => {
  const S = SRC('v4/syscheck.js'), run = async (on, cached) => { let api; const B = { T: a => a, EN: false, ls: { get: (k, d) => d, set() {} }, num: String, lastPos: () => null, view() {}, h: () => ({ append() {}, querySelector: () => null, replaceWith() {} }), iconSvg: () => '', cloud: { session: () => ({}), state: () => ({}), rest: () => Promise.resolve({ ok: true }) } };
    const body = S.replace("B.sysCheck={", "B.sysCheck={_one:runOne,_c:CHECKS,_rem:REM,"), fetch = () => Promise.resolve({ ok: true, status: 200, headers: { get: k => cached && k === 'x-alk-cached' ? '1' : null }, json: () => Promise.resolve({ ok: true, zsd: 9, now: { kn: 1 }, chl: {}, prof: [1] }) });
    vm.runInContext(body, vm.createContext({ window: { AK: B }, navigator: { onLine: on }, fetch, AbortController, setTimeout, clearTimeout, Date, Promise, Object, String, Math, location: { href: 'http://x/v4/' }, document: {}, URL, console })); api = B.sysCheck; for (const c of api._c) if (api._rem[c[0]]) await api._one(c); return api.results(); };
  const off = await run(false); assert.ok(Object.keys(off).length >= 9); for (const k in off) { assert.equal(off[k].lv, 'off', k); assert.match(off[k].txt, /Δεν ελέγχθηκε, χωρίς σήμα/); }
  const ca = await run(true, true); assert.equal(ca.wx.lv, 'off'); assert.equal(ca.sea.lv, 'off'); const on = await run(true, false); assert.equal(on.wx.lv, 'ok'); assert.equal(on.sea.lv, 'ok');
});
test('Μ13.26 (ChatGPT 30/12): στα Είδη η επιλεγμένη ημερομηνία μένει ίδια όταν αλλάζει η μέρα', () => {
  const B = { T: a => a, ls: { get: (k, d) => d } }, c = vm.createContext({ window: { AK: B }, Date, Math, JSON, Object, Array, String, Number, isFinite, document: {}, console }); vm.runInContext(SRC('v4/forecast-more.js'), c);
  const fc = n => ({ nowLocal: n, days: ['2026-12-30', '2026-12-31', '2027-01-01'].map(date => ({ date })) }); B.fcAdvSet(fc('2026-12-30T23:59'), { d: '2026-12-31', h: 9 });
  assert.deepEqual({ ...B.fcAdvSel(fc('2026-12-31T00:01')) }, { d: '2026-12-31', h: 9 }); assert.equal(B.fcAdvSel(fc('2027-01-01T00:01')), null);
});
test('Μ13.37: κάθε αρχείο που φορτώνει ο Χάρτης είναι στο SHELL του v4/sw.js· έστω ένα να λείπει, χωρίς σήμα δεν ανοίγει', () => {
  const list = (f, re) => [...re.exec(SRC(f))[1].matchAll(/'([^']+)'/g)].map(m => m[1]), sh = list('v4/sw.js', /const SHELL = \[([^\]]*)\]/), map = list('v4/lazy.js', /var MAP=\[([^\]]*)\]/);
  assert.ok(map.length > 20); assert.deepEqual(map.filter(x => !sh.includes(x)), []);
});
