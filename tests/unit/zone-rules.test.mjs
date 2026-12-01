/* 1.14.115 · κανόνες περιοχών ανά εποχή και τρόπο ψαρέματος (v4/zone-rules.js) και η χρήση τους στην ειδοποίηση εξόδου (v4/extras.js).
   Λάρα–Τοξεύτρα: καλάμι από την ακτή πάντα· σκάφη όχι 1/5–31/10· ψάρεμα από σκάφος/ψαροντούφεκο όχι 1/6–30/9· χειμώνας χωρίς περιορισμό. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';

function load(prof = 'boat', side = 'boat') {
  const B = { T: (el) => el, prof: () => prof, fishSide: () => side };
  const ctx = { window: { AK: B } };
  vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(ROOT, 'v4/zone-rules.js'), 'utf8'), ctx);
  return B;
}
const D = (s) => new Date(s + 'T12:00:00');
const LARA = { n: 'ΘΠΠ Λάρας', d: 'Απαγορεύεται από 1/6 μέχρι 30/9 …' };

test('Lara: rod fishing from the shore is never a "restricted area"', () => {
  const B = load('shore', 'shore');
  assert.equal(B.zoneMode(), 'shore');
  assert.equal(B.zoneRule(LARA, null, D('2026-12-01')).k, 'ok');
  assert.equal(B.zoneRule(LARA, null, D('2026-05-15')).k, 'ok');
  const s = B.zoneRule(LARA, null, D('2026-07-10'));
  assert.equal(s.k, 'info'); assert.match(s.t, /1 ώρα πριν τη δύση/);
});

test('Lara: boats — passage/anchoring banned 1/5–31/10, fishing from a boat 1/6–30/9, nothing in winter', () => {
  const B = load('boat', 'boat');
  assert.equal(B.zoneRule(LARA, null, D('2026-12-01')).k, 'ok');
  assert.equal(B.zoneRule(LARA, null, D('2026-04-30')).k, 'ok');
  assert.equal(B.zoneRule(LARA, null, D('2026-05-01')).k, 'ban');
  assert.match(B.zoneRule(LARA, null, D('2026-10-31')).t, /διέλευση/);
  assert.match(B.zoneRule(LARA, null, D('2026-08-01')).t, /ψάρεμα από σκάφος/);
  assert.equal(B.zoneRule(LARA, null, D('2026-11-01')).k, 'ok');
});

test('Lara: spearfishing banned 1/6–30/9 (from shore and boat); from a boat also the vessel rule', () => {
  const S = load('spear', 'shore');
  assert.equal(S.zoneMode(), 'spear');
  assert.equal(S.zoneRule(LARA, null, D('2026-06-01')).k, 'ban');
  assert.equal(S.zoneRule(LARA, null, D('2026-10-05')).k, 'ok');
  const SB = load('spear', 'boat');
  assert.equal(SB.zoneMode(), 'spearboat');
  assert.equal(SB.zoneRule(LARA, null, D('2026-10-05')).k, 'ban');
  assert.equal(SB.zoneRule(LARA, null, D('2026-01-05')).k, 'ok');
});

test('ProtectedSeas Lara ids get the same rule; other zones have no special rule; seasonal flag', () => {
  const B = load('shore', 'shore');
  assert.equal(B.zoneRule({ i: 'AICYP18', n: 'Θαλάσσια Περιοχή Λάρα - Τοξεύτρα (Lara Toxeftra Marine Area)' }, null, D('2026-07-01')).k, 'info');
  assert.equal(B.zoneRule({ n: 'ΘΠΠ Λάρνακας' }), null);
  assert.equal(B.zoneRule({ n: 'ΘΠΠ Θαλασσινών Σπηλιών Αγίας Νάπας' }), null);
  assert.equal(B.zoneSeasonal({ se: 1 }), true); assert.equal(B.zoneSeasonal({ n: 'x' }), false);
  const td = B.zoneToday(LARA, D('2026-12-01'));
  assert.equal(td.off, true); assert.deepEqual([...td.rows.map((r) => r.k)], ['ok', 'ok', 'ok']);
  assert.equal(B.zoneToday(LARA, D('2026-07-01')).off, false);
});

test('trip alert (extras.js zoneCheck): inside Lara in winter → no zone; shore in summer → "info"; boat in summer → ban', () => {
  const src = fs.readFileSync(path.join(ROOT, 'v4/extras.js'), 'utf8');
  const zones = fs.readFileSync(path.join(ROOT, 'zones.js'), 'utf8');
  function run(prof, side, date) {
    const RealDate = Date;
    class FakeDate extends RealDate { constructor(...a) { super(...(a.length ? a : [date])); } static now() { return new RealDate(date).getTime(); } }
    const B = { T: (el) => el, EN: false, h: () => ({}), ls: { get: (k, d) => d, set: () => {} }, on: () => {}, prof: () => prof, fishSide: () => side, store: { raw: () => [] } };
    const ctx = { window: { AK: B }, Date: FakeDate, setInterval: () => 0, setTimeout: () => 0, navigator: {}, console, fetch: () => Promise.reject(new Error('no')), document: { hidden: false } };
    ctx.window.window = ctx.window; vm.createContext(ctx);
    vm.runInContext(zones, ctx); ctx.ZONES = ctx.window.ZONES;
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'v4/zone-rules.js'), 'utf8'), ctx);
    vm.runInContext(src, ctx);
    return B.zoneCheck(34.920, 32.316);   /* μέσα στη Λάρα (θάλασσα) */
  }
  const w = run('boat', 'boat', '2026-12-01T12:00:00');
  assert.ok(!w || !/Λάρα/.test(w.z.n) || !w.inside, JSON.stringify(w && { n: w.z.n, inside: w.inside }));
  const s = run('shore', 'shore', '2026-07-01T12:00:00');
  assert.ok(s && /Λάρα/.test(s.z.n) && s.inside && s.rule && s.rule.k === 'info');
  const b = run('boat', 'boat', '2026-07-01T12:00:00');
  assert.ok(b && /Λάρα/.test(b.z.n) && b.inside && b.rule.k === 'ban');
});
