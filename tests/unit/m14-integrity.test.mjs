/* m14 (Μ13.46): άρνηση εγγραφής από το κινητό δεν περνά ποτέ για επιτυχία. Πραγματικός κώδικας, βλάβη σε κάθε εγγραφή χωριστά, μετά επανεκκίνηση και δεύτερο κινητό. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FakeServer, device } from './harness.mjs';
const J = x => JSON.parse(JSON.stringify(x));
/* το πραγματικό ls.set γυρίζει true / false· no(k, n) → true = άρνηση της n-οστής εγγραφής */
function real(d) { let no = () => false, n = 0; const raw = d.ctx.localStorage.setItem; const put = (k, v) => { if (no(k, ++n)) { const e = new Error('q'); e.name = 'QuotaExceededError'; throw e; } raw(k, v); };
  d.ctx.localStorage.setItem = put; d.ls.set = (k, v) => { try { put(k, JSON.stringify(v)); return true; } catch (e) { return false; } }; return { deny: f => { n = 0; no = f || (() => false); }, count: () => n }; }
const restart = (srv, d, files) => { const x = device(srv); x.mem.clear(); d.mem.forEach((v, k) => x.mem.set(k, v)); files.forEach(f => x.load(f)); return x; };
const TK = ['v4/tackle-core.js'], GV = ['v4/fishctx.js', 'v4/vessels.js', 'v4/gear-view.js'];

test('μετακίνηση σε δύο μέρη: βλάβη σε κάθε εγγραφή (μία φορά, ή από εκεί και μετά) → null = τίποτα δεν μετακινήθηκε, id = μετακινήθηκαν όλα· ίδιο μετά από επανεκκίνηση και στο δεύτερο κινητό', async () => {
  const LIST = [['-', 'pl:pl-home', 4], ['-', 'pl:pl-boat', 6]], mk = () => { const srv = new FakeServer(), d = device(srv); d.load(TK[0]); const r = real(d), id = d.store.save('tackle', { type: 'hook', name: 'δοκιμή', qty: 10 }); return { srv, d, r, id, SK: d.ctx.AK.tkStock }; };
  const box = x => J(x.SK.state(x.d.store.get('tackle', x.id)).box), full = mk(); full.r.deny(); const ids = full.SK.moveMany(full.d.store.get('tackle', full.id), LIST), W = full.r.count(); assert.equal(ids.length, 2); assert.ok(W >= 3); let nul = 0, done = 0;
  for (const later of [false, true]) for (let at = 1; at <= W; at++) { const x = mk(); x.r.deny((k, n) => (later ? n >= at : n === at)); const res = x.SK.moveMany(x.d.store.get('tackle', x.id), LIST); x.r.deny();
    const d2 = restart(x.srv, x.d, TK), y = { d: d2, id: x.id, SK: d2.ctx.AK.tkStock }; await d2.sync(); const d3 = device(x.srv); d3.load(TK[0]); await d3.sync(); const z = { d: d3, id: x.id, SK: d3.ctx.AK.tkStock };
    for (const [nm, v] of [['ίδιο κινητό', x], ['επανεκκίνηση', y], ['δεύτερο κινητό', z]]) { const b = box(v), m = (b['pl:pl-home'] || 0) + (b['pl:pl-boat'] || 0); assert.equal(m, res ? 10 : 0, `${nm}, εγγραφή ${at}${later ? '+' : ''}`); } res ? done++ : nul++; }
  assert.ok(nul > 0 && done > 0);
});
test('μετακίνηση: λάθος λίστα → τίποτα· το σύνολο μένει ίδιο', () => { const d = device(new FakeServer()); d.load(TK[0]); const id = d.store.save('tackle', { type: 'hook', name: 'δ', qty: 10 }), SK = d.ctx.AK.tkStock, it = () => d.store.get('tackle', id); assert.equal(SK.moveMany(it(), [['-', 'pl:a', 4], ['-', '-', 1]]), null); assert.equal(SK.moveMany(it(), []), null); assert.equal(SK.state(it()).total, 10); SK.moveMany(it(), [['-', 'pl:a', 4]]); assert.equal(SK.state(it()).total, 10); });

const gear = () => { const srv = new FakeServer(), d = device(srv); Object.assign(d.ctx.AK, { num: v => String(v), pad: n => String(n).padStart(2, '0'), h: () => ({}), on() {}, ask: async () => true }); GV.forEach(f => d.load(f)); return { srv, d, r: real(d), B: d.ctx.AK }; };
const SET = { id: 'g1', type: 'net', name: 'αρχικό', state: 'done', set: { ta: 1e4 }, haul: { ta: 2e4 } };
test('ριξιά: η αλλαγή δεν χάνεται όταν η εγγραφή της αρνηθεί και ακολουθήσει συγχρονισμός', async () => {
  const { srv, d, r, B } = gear(); d.ls.set('alkyon-gear', { items: [SET], seq: {} }); B.gearSync(); await d.sync(); const g = d.ls.get('alkyon-gear'); g.items[0].name = 'διορθωμένο'; r.deny(k => k === 'alkyon-gearrec'); d.ls.set('alkyon-gear', g); B.gearSync(); r.deny();
  B.gearSync(); await d.sync(); assert.equal(d.ls.get('alkyon-gear').items[0].name, 'διορθωμένο'); assert.equal(srv.get('u1', 'gear', 'g1').data.name, 'διορθωμένο');
});
test('ριξιά: διαγραφή που αρνήθηκε το κινητό ξαναδοκιμάζεται, δεν ξαναγυρίζει στη λίστα', async () => {
  const { srv, d, r, B } = gear(); d.ls.set('alkyon-gear', { items: [SET], seq: {} }); B.gearSync(); await d.sync(); r.deny(k => k === 'alkyon-gearrec'); d.ls.set('alkyon-gear', { items: [], seq: {} }); B.gearSync(); r.deny(); B.gearSync(); await d.sync(); assert.equal(d.ls.get('alkyon-gear').items.length, 0); assert.equal(srv.get('u1', 'gear', 'g1').deleted, true);
});
test('⚠ ριξιά από άλλο κινητό που δεν χώρεσε εδώ ΔΕΝ σβήνεται από τον λογαριασμό', async () => {
  const { srv, d, r, B } = gear(); await d.sync(); srv.upsert('u1', { kind: 'gear', id: 'g2', data: { ...SET, id: 'g2', name: 'από άλλο κινητό', _u: Date.now() } }); r.deny(k => k === 'alkyon-gear'); await d.sync(); r.deny(); B.gearSync(); await d.sync();
  assert.equal(srv.get('u1', 'gear', 'g2').deleted, false); assert.equal(d.ls.get('alkyon-gear').items[0].name, 'από άλλο κινητό');
});
test('⚠ αυστηρότερα όρια του λογαριασμού που δεν χώρεσαν: δεν σημειώνονται «πάρθηκαν», δεν ανεβαίνουν τα παλιά από πάνω, και μπαίνουν μόλις υπάρξει χώρος', async () => {
  for (const key of ['alkyon-limits', 'alkyon-v4-setsync']) { const srv = new FakeServer(), d = device(srv), r = real(d), L = { wind: 18, gust: 28, wave: 1.5 }, T = { wind: 12, gust: 20, wave: 0.5 }; d.ls.set('alkyon-limits', L); d.ls.set('alkyon-places', [1]); await d.sync();
    srv.upsert('u1', { kind: 'settings', id: 'main', data: { 'alkyon-limits': T, 'alkyon-places': [1, 2], _u: Date.now() + 1000 } }); r.deny(k => k === 'alkyon-limits' || k === key); await d.sync(); assert.deepEqual(J(srv.get('u1', 'settings', 'main').data['alkyon-limits']), T, 'ο λογαριασμός κρατά τα αυστηρότερα'); await d.sync(); assert.deepEqual(J(srv.get('u1', 'settings', 'main').data['alkyon-limits']), T);
    r.deny(); await d.sync(); assert.deepEqual(J(d.ls.get('alkyon-limits')), T, key); assert.deepEqual(J(d.ls.get('alkyon-places')), [1, 2]); d.ls.set('alkyon-places', [3]); await d.sync(); assert.deepEqual(J(srv.get('u1', 'settings', 'main').data['alkyon-places']), [3], 'μετά οι αλλαγές ανεβαίνουν κανονικά'); }
});
test('επαναφορά αντιγράφου: παλιά εγγραφή χωρίς id που δεν γράφτηκε δεν μετρά', () => {
  const d = device(new FakeServer()), r = real(d); r.deny(k => k === 'alkyon-bites'); assert.equal(d.store.restoreRec('bites', { species: 'x' }), 'fail'); r.deny(); assert.equal(d.store.restoreRec('bites', { species: 'x' }), 'new'); assert.equal(d.store.raw('bites').length, 1);
});
