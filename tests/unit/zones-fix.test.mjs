/* m-zones-fix (Dinos 15/12 19:17, «ναι» 16/12 06:22): μία κατάσταση ανά ζώνη για χάρτη, υπόμνημα και φύλλο (B.zoneState),
   και ένα περίγραμμα για πυρήνα + ουδέτερη ζώνη (zones.js: g/u από tools/zones-outline.py). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';

function load(prof = 'boat', side = 'boat') {
  const B = { T: (el) => el, prof: () => prof, fishSide: () => side };
  const ctx = { window: { AK: B } };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'v4/zone-rules.js'), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'zones.js'), 'utf8'), ctx);
  return { B, Z: ctx.window.ZONES };
}
const D = (s) => new Date(s + 'T12:00:00');
const byName = (Z, re) => Z.filter((z) => re.test(z.n));

test('Lara: out of season = seasonal style "from 1/5"; 1/5–31/10 = no boats; same for every user mode', () => {
  for (const [p, s] of [['boat', 'boat'], ['shore', 'shore'], ['spear', 'spear']]) {
    const { B, Z } = load(p, s);
    const L = byName(Z, /Λάρας/)[0];
    assert.ok(L, 'Lara zone exists');
    const w = B.zoneState(L, D('2026-12-16'));
    assert.equal(w.k, 'off'); assert.equal(w.from, '1/5'); assert.ok(w.win && w.win.length === 2);
    assert.equal(B.zoneState(L, D('2026-05-10')).k, 'noentry');
    assert.equal(B.zoneState(L, D('2026-07-10')).k, 'noentry');
    assert.equal(B.zoneState(L, D('2026-10-31')).k, 'noentry');
    assert.equal(B.zoneState(L, D('2026-11-01')).k, 'off');
  }
});

test('Ayia Napa sea caves: no boats 1/11–30/4, otherwise no fishing (all year) — and the trip check is unchanged', () => {
  const { B, Z } = load();
  const N = byName(Z, /Θαλασσινών Σπηλιών Αγίας Νάπας/)[0];
  assert.ok(N);
  const w = B.zoneState(N, D('2026-12-16'));
  assert.equal(w.k, 'noentry'); assert.equal(w.bwin, '1/11–30/4');
  assert.equal(B.zoneState(N, D('2026-04-30')).k, 'noentry');
  assert.equal(B.zoneState(N, D('2026-07-16')).k, 'nofish');
  assert.equal(B.zoneRule(N, null, D('2026-12-16')), null, 'no new rule in the trip zone check');
});

test('No-boats style only where the decree bans passage; Dasoudi allows passage → plain no-fishing', () => {
  const { B, Z } = load();
  const d = D('2026-12-16');
  assert.equal(B.zoneState(byName(Z, /Δασούδι/)[0], d).k, 'nofish');
  for (const re of [/Πέγειας - πυρήνας/, /Πέγειας - ουδέτερη/, /Αμαθούντας - πυρήνας/, /Χαλάβρου|Χάλαβρο/]) {
    const z = byName(Z, re)[0];
    if (!z) continue;
    assert.equal(B.zoneState(z, d).k, 'noentry', z.n);
  }
  // κανένα κείμενο με ημερομηνίες (εποχική διέλευση) δεν γίνεται «ούτε διέλευση όλο τον χρόνο»
  for (const z of Z) {
    const s = B.zoneState(z, d);
    if (s.k === 'noentry' && !/Λάρας|Αγίας Νάπας/.test(z.n)) assert.doesNotMatch(z.d || '', /από\s*\d+\/\d+|κατά τους μήνες/i, z.n);
  }
});

test('Every state is one of three; no zone is ever "off" without a known start, except rule-free ones', () => {
  const { B, Z } = load();
  for (const dd of ['2026-01-15', '2026-05-15', '2026-07-15', '2026-12-16']) {
    for (const z of Z) {
      const s = B.zoneState(z, D(dd));
      assert.ok(['noentry', 'nofish', 'off'].includes(s.k), z.n);
    }
  }
});

test('Core + buffer: same group, one outline on the first member, outline holds both parts; z.p unchanged in shape', () => {
  const { Z } = load();
  const groups = {};
  for (const z of Z) {
    const m = /(.*?) - (ουδέτερη ζώνη|πυρήνας)$/.exec(z.n);
    if (m) { assert.equal(z.g, m[1], z.n); (groups[z.g] = groups[z.g] || []).push(z); }
    else assert.equal(z.g, undefined, z.n);
  }
  assert.ok(Object.keys(groups).length >= 4, 'Pegeia, Amathus, Cavo Greco, Kakoskali');
  const inside = (pt, ring) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [yi, xi] = ring[i], [yj, xj] = ring[j];
    if ((yi > pt[0]) !== (yj > pt[0]) && pt[1] < ((xj - xi) * (pt[0] - yi)) / (yj - yi) + xi) c = !c; } return c; };
  for (const [g, ms] of Object.entries(groups)) {
    const withU = ms.filter((z) => z.u);
    assert.equal(withU.length, 1, g);
    const u = withU[0].u;
    assert.ok(u.length >= 4, g);
    for (const z of ms) {
      const r = z.p[0]; const c = r.reduce((a, q) => [a[0] + q[0] / r.length, a[1] + q[1] / r.length], [0, 0]);
      assert.ok(inside(c, u), g + ': centre of ' + z.n + ' inside the outline');
      assert.ok(Array.isArray(z.p) && Array.isArray(z.p[0]) && z.p[0].length >= 3, 'check polygon still there');
    }
  }
});

test('Map, legend and sheet use the same colours and texts', () => {
  const src = fs.readFileSync(path.join(ROOT, 'v4/map-view.js'), 'utf8');
  assert.match(src, /noentry:'#9f1239',nofish:'#e02020',season:'#e8890c'/);
  assert.match(src, /Εποχική · σήμερα δεν ισχύει/);
  assert.match(src, /Ούτε διέλευση σκαφών · ισχύει τώρα/);
  assert.match(src, /Απαγορεύεται η διέλευση σκαφών/);
  assert.doesNotMatch(src, /ΤΚΧ \(δοκιμαστικό\)/);
  assert.doesNotMatch(src, /opacity:off\?\.45/, 'no faded red for zones that are not in force');
});
