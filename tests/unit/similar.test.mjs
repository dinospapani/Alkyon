/* στάδιο 4 · ένα κοινό simScore (similar.js). Ελέγχει ότι οι δύο οθόνες βγάζουν ΑΚΡΙΒΩΣ ό,τι έβγαζαν με τους παλιούς τύπους (αντιγραμμένους εδώ αυτούσιους από 1.14.104). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';

const ctx = vm.createContext({ self: {} }); vm.runInContext(fs.readFileSync(path.join(ROOT, 'similar.js'), 'utf8'), ctx); const S = ctx.self.AlkyonSim;
/* παλιοί τύποι (1.14.104) */
function circO(a, b, p) { const d = Math.abs(a - b) % p; return Math.min(d, p - d); }
function smartOld(b, x, f, bf) { const parts = [], add = (w, v) => { if (v != null && !isNaN(v)) parts.push([w, Math.max(0, Math.min(1, v))]); };
  if (bf != null && f != null) add(0.25, 1 - circO(bf, f, 1) / 0.125); if (b.wind != null && x.wind != null) add(0.2, 1 - Math.abs(b.wind - x.wind) / 6);
  if (b.wdeg != null && x.dir != null && (b.wind || 0) >= 4 && (x.wind || 0) >= 4) add(0.15, 1 - circO(b.wdeg, x.dir, 360) / 90); if (b.wave != null && x.wave != null) add(0.15, 1 - Math.abs(b.wave - x.wave) / 0.5);
  if (b.ptrend && x.ptrend) add(0.15, b.ptrend === x.ptrend ? 1 : ((b.ptrend === 'slow' || b.ptrend === 'stable') && (x.ptrend === 'slow' || x.ptrend === 'stable')) ? 0.6 : 0); if (b.sst != null && x.sst != null) add(0.1, 1 - Math.abs(b.sst - x.sst) / 2);
  const W = parts.reduce((a, q) => a + q[0], 0); if (W < 0.55) return null; return parts.reduce((a, q) => a + q[0] * q[1], 0) / W; }
function smartNew(b, x, f, bf) { const pt = (b.ptrend && x.ptrend) ? (b.ptrend === x.ptrend ? 1 : ((b.ptrend === 'slow' || b.ptrend === 'stable') && (x.ptrend === 'slow' || x.ptrend === 'stable')) ? 0.6 : 0) : null;
  const r = S.combine([[0.25, f != null ? S.circ(bf, f, 1, 0.125) : null], [0.2, S.lin(b.wind, x.wind, 6)], [0.15, (b.wind || 0) >= 4 && (x.wind || 0) >= 4 ? S.circ(b.wdeg, x.dir, 360, 90) : null], [0.15, S.lin(b.wave, x.wave, 0.5)], [0.15, pt], [0.1, S.lin(b.sst, x.sst, 2)]], { minW: 0.55 });
  return r ? r.p : null; }
const VARS = [['press', 6], ['wind', 8], ['wave', 0.8], ['sst', 3], ['temp', 5]];
function insOld(now, m) { let s = 0, n = 0; VARS.forEach(x => { const k = x[0]; if (now[k] == null || m[k] == null) return; const d = Math.min(1, Math.abs(now[k] - m[k]) / x[1]); s += 1 - d; n++; }); return n >= 2 ? s / n : null; }
function insNew(now, m) { const parts = []; VARS.forEach(x => { const k = x[0]; if (now[k] == null || m[k] == null) return; parts.push([1, S.lin(now[k], m[k], x[1])]); }); const r = S.combine(parts, { minN: 2 }); return r ? r.p : null; }
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const maybe = (v, p = 0.25) => rnd() < p ? null : v;
const PT = ['slow', 'stable', 'rise', 'fast', null];

test('similar: smart.js simScore gives exactly the old values (2000 random cases, missing values included)', () => {
  for (let i = 0; i < 2000; i++) {
    const b = { wind: maybe(rnd() * 25), wdeg: maybe(rnd() * 360), wave: maybe(rnd() * 2), ptrend: PT[Math.floor(rnd() * 5)], sst: maybe(14 + rnd() * 14) };
    const x = { wind: maybe(rnd() * 25), dir: maybe(rnd() * 360), wave: maybe(rnd() * 2), ptrend: PT[Math.floor(rnd() * 5)], sst: maybe(14 + rnd() * 14) };
    const f = maybe(rnd()), bf = maybe(rnd()); const o = smartOld(b, x, f, bf), n = smartNew(b, x, f, bf);
    if (o == null) assert.equal(n, null, JSON.stringify({ b, x, f, bf })); else assert.ok(Math.abs(o - n) < 1e-12, JSON.stringify({ o, n }));
  }
});
test('similar: insights.js simScore gives exactly the old values, and needs at least 2 variables', () => {
  for (let i = 0; i < 2000; i++) {
    const now = {}, m = {}; VARS.forEach(([k]) => { now[k] = maybe(rnd() * 30, 0.4); m[k] = maybe(rnd() * 30, 0.4); });
    const o = insOld(now, m), n = insNew(now, m); if (o == null) assert.equal(n, null); else assert.ok(Math.abs(o - n) < 1e-12);
  }
  assert.equal(insNew({ wind: 5 }, { wind: 5 }), null);
});
test('similar: unknown never counts as similar; circular distance wraps (350° vs 10° = 20°)', () => {
  assert.equal(S.lin(null, 5, 6), null); assert.equal(S.lin(NaN, 5, 6), null); assert.equal(S.combine([[1, null], [1, null]]), null);
  assert.ok(Math.abs(S.circ(350, 10, 360, 90) - (1 - 20 / 90)) < 1e-12); assert.equal(S.circ(0, 180, 360, 90), 0);
});
