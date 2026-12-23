// m-sect-land (23/12/2026, Τομή v3 κλάδος 0): η βολή από ακτή δεν περνά πάνω από στεριά ή ζώνη απαγόρευσης.
// Ελέγχει ΣΥΜΠΕΡΙΦΟΡΑ (ψεύτικος βυθός), όχι κείμενο κώδικα, εκτός από 2 σταθερά σημεία που ζητούν παλιότερα tests.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm';
const SRC = f => fs.readFileSync(f, 'utf8');
const K = 111320;
/* επίπεδος κόσμος: η θέση είναι (0,0)· x ανατολικά, y βόρεια σε μέτρα */
function world({ depth, zone, zoneD = 1e9, zReady = true, zThrow = false, dls = false }) {
  const ctx = { window: {}, Math, navigator: {}, Object };
  const calls = { zone: 0 };
  const AK = ctx.window.AK = { h: () => ({}), T: (a, b) => a, EN: false, ls: { get: () => null, set: () => {} } };
  const xy = (la, lo) => [lo * K, la * K];
  AK.section = { _h: {
    fwd: (la, lo, b, d) => [la + d * Math.cos(b * Math.PI / 180) / K, lo + d * Math.sin(b * Math.PI / 180) / K],
    depthPt: (la, lo) => { const [x, y] = xy(la, lo), z = depth(x, y); return z === undefined ? null : { z }; },
    habAt: () => null, curSet: () => null } };
  if (zone) AK.zoneCheck = (la, lo) => { calls.zone++; if (zThrow) throw new Error('x'); const [x, y] = xy(la, lo); const ins = zone(x, y); return { inside: ins, d: ins ? 0 : zoneD, rule: null }; };
  ctx.window.AlkyonCast = { windRel: () => null, sinkTime: () => null };
  vm.createContext(ctx); vm.runInContext(SRC('v4/sectaim.js'), ctx);
  const S = { lat: 0, lon: 0, L: 150, brg: 90, zReady, osm: null, grid: { dls }, hab: null };
  return { A: AK.sectAim, S, calls };
}
const castTo = x => ({ lu: { k: 'sinker', w: 40 }, cast: { f: () => ({ x, y: 0 }) }, wd: null, cur: null, bands: [], g: 'fish' });

test('m-sect-land: νησάκι / κάβος ανάμεσα → «στεριά», με ΤΚΧ (όπου το osmBlock δεν τρέχει)', () => {
  /* ανατολικά: νερό 3 m, στεριά 30–45 m, μετά νερό 8 m· η πτώση στα 60 m είναι σε νερό */
  const w = world({ depth: (x) => (x >= 30 && x <= 45 ? 0 : x < 30 ? 3 : 8) });
  assert.equal(w.A._pathBad(w.S, 90, 60, {}), 'land');
  const e = w.A._evalB(w.S, 90, castTo(60)); assert.equal(e.bad, 'land'); assert.equal(e.via, 1);
  /* προς τα δυτικά (καθαρό νερό) η ίδια βολή περνά */
  const w2 = world({ depth: (x) => (x >= 30 && x <= 45 ? 0 : 5) });
  const ok = w2.A._evalB(w2.S, 270, castTo(60)); assert.ok(ok && !ok.bad); assert.equal(ok.z, 5);
});
test('m-sect-land: η ακτή κάτω από τα πόδια σου δεν μετρά· ένα μόνο ρηχό δείγμα δεν μετρά· χωρίς δεδομένα = άγνωστο', () => {
  const shore = world({ depth: (x) => (x < 20 ? 0 : 4) }); assert.equal(shore.A._pathBad(shore.S, 90, 60, {}), null);
  const one = world({ depth: (x) => (x > 28 && x < 32 ? 0.2 : 4) }); assert.equal(one.A._pathBad(one.S, 90, 60, {}), null);
  const gap = world({ depth: (x) => (x >= 30 && x <= 45 ? undefined : 4) }); assert.equal(gap.A._pathBad(gap.S, 90, 60, {}, true), null); assert.equal(gap.A._pathBad(gap.S, 90, 60, {}), 'unk');   /* δική σου γραμμή: δεν μπλοκάρει· πρόταση: δεν προτείνεται */
  /* στεριά ΜΟΝΟ στο σημείο πτώσης: το πιάνει ο παλιός έλεγχος, όχι ο νέος (χωρίς via) */
  const end = world({ depth: (x) => (x > 55 ? 0 : 4) }); const e = end.A._evalB(end.S, 90, castTo(60)); assert.equal(e.bad, 'land'); assert.ok(!e.via);
});
test('m-sect-land: ζώνη απαγόρευσης ανάμεσα → «απαγόρευση»· μόνο όταν υπάρχει ζώνη κοντά και όχι στην αναζήτηση κοντινού σημείου', () => {
  const z = world({ depth: () => 6, zone: (x) => x >= 20 && x <= 40 });
  assert.equal(z.A._pathBad(z.S, 90, 60, { zNear: true }), 'ban'); assert.equal(z.A._pathBad(z.S, 90, 60, { zNear: true }, true), 'ban');
  const e = z.A._evalB(z.S, 90, Object.assign(castTo(60), { zNear: true })); assert.equal(e.bad, 'ban'); assert.equal(e.via, 1);
  const n0 = z.calls.zone; assert.equal(z.A._pathBad(z.S, 90, 60, { zNear: false }), null); assert.equal(z.A._pathBad(z.S, 90, 60, { zNear: true, noZ: true }), null); assert.equal(z.calls.zone, n0);
  /* οι ζώνες δεν έχουν φορτώσει ή ο έλεγχος πετά σφάλμα → δεν μπλοκάρει */
  const nr = world({ depth: () => 6, zone: () => true, zReady: false }); assert.equal(nr.A._pathBad(nr.S, 90, 60, { zNear: true }), null);
  const th = world({ depth: () => 6, zone: () => true, zThrow: true }); assert.equal(th.A._pathBad(th.S, 90, 60, { zNear: true }), null);
});
test('m-sect-land: μάσκα ΤΚΧ (κελιά 46 m) — 15 m «στεριάς» δεν κόβουν τη βολή, 30 m την κόβουν', () => {
  const a = world({ dls: true, depth: (x) => (x >= 30 && x <= 45 ? 0 : 5) }); assert.equal(a.A._pathBad(a.S, 90, 100, {}), null);
  const b = world({ dls: true, depth: (x) => (x >= 30 && x <= 60 ? 0 : 5) }); assert.equal(b.A._pathBad(b.S, 90, 100, {}), 'land');
  const e = b.A._evalB(b.S, 90, castTo(100)); assert.equal(e.bad, 'land'); assert.equal(e.via, 1);
});
test('m-sect-land: κόστος — βολή 60 m = ως 11 βάθη και ως 5 ελέγχους ζώνης· κείμενα ΕΛ', () => {
  let n = 0; const w = world({ depth: () => { n++; return 6; }, zone: () => false });
  w.A._pathBad(w.S, 90, 60, { zNear: true }); assert.ok(n <= 11, 'βάθη ' + n); assert.ok(w.calls.zone <= 3, 'ζώνες ' + w.calls.zone);
  const c0 = w.calls.zone; w.A._pathBad(w.S, 90, 60, { zNear: true }, true); assert.ok(w.calls.zone - c0 <= 5);
  assert.equal(w.A._viaTxt({ bad: 'land' }), 'Η βολή περνά από στεριά'); assert.equal(w.A._viaTxt({ bad: 'ban' }), 'Η βολή περνά από απαγορευμένη ζώνη');
});
test('m-sect-land: σταθερά σημεία που ζητούν τα παλιά tests μένουν· η αναζήτηση κοντινού σημείου περνά noZ', () => {
  const s = SRC('v4/sectaim.js'); assert.match(s, /osmBlock\(b,x\)/); assert.match(s, /\(S\.osm\?S\.osm\.length:-1\)/);
  assert.match(s, /Object\.assign\(\{\},ctx,\{noZ:true\}\)/); assert.match(s, /zb=pathBad\(bb\.b,bb\.x,\{zNear:true\},true\)/); assert.match(s, /zNear:zoneNear\(\)/);
});
test('m-sect-land: γραμμή που δεν ρίχνεται → κλάση bad (κίτρινο) στην κάρτα', () => {
  assert.match(SRC('v4/sectaim.js'), /class:'scact'\+\(e\?'':' bad'\)/); assert.match(SRC('v4/map.css'), /\.sectp \.scaimh \.scact\.bad\{color:#ffd23f\}/);
});
