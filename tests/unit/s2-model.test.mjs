/* s2-model (6/12/2026, 1.14.168, Dinos 19:41–20:17): καθημερινό κύμα για ΚΑΘΕ σημείο του κόσμου από τα δεδομένα καιρού (Worker, 60 μέρες,
   S2 12 ωρών + S1 24 ωρών με βεβαιότητα), διορθωμένο σιγά-σιγά από τις μετρήσεις· αυτόματη δημοσίευση κοινότητας. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const W = await import(path.join(ROOT, 'cloudflare/wx/worker.js'));
const H = 3600000;
/* 61 μέρες ωριαίας πίεσης: καιρός (±6 hPa, κύματα 3–5 ημερών) + S2 (A2, κορυφή pk2) + S1 (A1, κορυφή pk1) + θόρυβος */
function series(lon, A2 = 0.9, pk2 = 9.5, A1 = 0, pk1 = 5, noise = 0.3) { const t0 = Date.UTC(2026, 9, 7), o = []; let r = 7;
  for (let h = 0; h < 61 * 24; h++) { const t = t0 + h * H, L = ((t / H + lon / 15) % 24 + 24) % 24; r = (r * 9301 + 49297) % 233280;
    o.push([t, 1013 + 6 * Math.sin(2 * Math.PI * h / (24 * 4.3)) + 3 * Math.sin(2 * Math.PI * h / (24 * 2.7) + 1) + A2 * Math.cos(2 * Math.PI * (L - pk2) / 12) + A1 * Math.cos(2 * Math.PI * (L - pk1) / 24) + noise * (r / 233280 - 0.5)]); } return o; }
test('model wave from 60 days under strong weather: S2 always, S1 only when certain; too weak → null (app falls back)', () => {
  const a = W.modelS2(series(33.5, 0.9, 9.5, 0.6, 5), 34.5, 33.5); assert.ok(Math.abs(a.amp - 0.9) < 0.1 && Math.abs(a.pk - 9.5) < 0.3, JSON.stringify(a));
  assert.ok(a.s1 && Math.abs(a.s1.amp - 0.6) < 0.1 && Math.abs(a.s1.pk - 5) < 0.6, JSON.stringify(a.s1)); assert.ok(a.n >= 55);
  const b = W.modelS2(series(33.5, 0.9, 9.5, 0), 34.5, 33.5); assert.ok(!b.s1, 'no 24-hour wave invented');
  assert.equal(W.modelS2(series(33.5, 0.05, 9.5, 0), 34.5, 33.5), null); assert.equal(W.modelS2(series(33.5).slice(0, 200), 34.5, 33.5), null);
});
test('Worker /wx/s2?cell=: any 0.5° cell in the world, computed on demand from the past only, kept ≤ 1 day, one request at a time', async () => {
  assert.deepEqual(W.cellOf('34.5|33'), { k: '34.5|33', lat: 34.75, lon: 33.25 }); assert.deepEqual(W.cellOf('-12|-77.5'), { k: '-12|-77.5', lat: -11.75, lon: -77.25 });
  assert.equal(W.cellOf('34.3|33'), null); assert.equal(W.cellOf('34.712|33.04'), null);
  const kv = new Map(), env = { WXHOT: { get: async k => kv.get(k) ?? null, put: async (k, v) => { kv.set(k, v); } } }, calls = [];
  const F = async u => { calls.push(u); const lon = +/longitude=(-?[\d.]+)/.exec(u)[1], s = series(lon, 0.8, 9.6, 0.5, 4).concat([[Date.now() + 5 * H, 2000]]);
    return new Response(JSON.stringify({ hourly: { time: s.map(q => new Date(q[0]).toISOString().slice(0, 16)), pressure_msl: s.map(q => q[1]) } })); };
  const [x, y] = await Promise.all([W.s2Cell(W.cellOf('25.5|-80.5'), env, F), W.s2Cell(W.cellOf('25.5|-80.5'), env, F)]);
  assert.equal(calls.length, 1); assert.ok(/past_days=60/.test(calls[0]) && /latitude=25\.75&longitude=-80\.25/.test(calls[0])); assert.ok(Math.abs(x.w.amp - 0.8) < 0.1); assert.deepEqual(x, y);
  await W.s2Cell(W.cellOf('25.5|-80.5'), env, F); assert.equal(calls.length, 1, 'kept for a day');
  globalThis.caches = { default: { match: async () => undefined, put: async () => {} } };
  const r = await W.default.fetch(new Request('https://a/wx/s2?cell=25.5|-80.5'), env, { waitUntil() {} }); assert.equal((await r.json()).cell, '25.5|-80.5');
  assert.equal((await W.default.fetch(new Request('https://a/wx/s2?cell=bad'), env, { waitUntil() {} })).status, 400);
  assert.ok(!/console\.(log|warn|error)\(/.test(SRC('cloudflare/wx/worker.js')));
});
test('app: model is the start everywhere; measurements correct it gradually (K = 6); outliers ignored; average only without data', () => {
  const g = {}; g.window = g; vm.createContext(g); vm.runInContext(SRC('v4/pdyn.js'), g); const P = g.AlkyonPdyn;
  assert.equal(P.cell05(34.7, 33.2), '34.5|33'); assert.equal(P.cell05(-11.8, -77.3), '-12|-77.5');
  const model = { '34.5|33': { amp: 0.8, pk: 9.5, n: 61, s1: { amp: 0.5, pk: 5 } } };
  P.setSrc({ model }); let a = P.s2P(34.7, 33.2); assert.equal(a.src, 'model'); assert.equal(a.amp, 0.8); assert.ok(a.s1);
  const ms = Date.UTC(2026, 11, 6, 6), L = ((ms / H + 33.2 / 15) % 24 + 24) % 24;
  assert.ok(Math.abs(P.s2(ms, 34.7, 33.2) - (0.8 * Math.cos(2 * Math.PI / 12 * (L - 9.5)) + 0.5 * Math.cos(2 * Math.PI / 24 * (L - 5)))) < 1e-9, 'both waves removed');
  P.setSrc({ model, own: { '34|33': { n: 6, raw: { amp: 1.0, pk: 9.0 } } } }); a = P.s2P(34.7, 33.2); assert.equal(a.src, 'own+model'); assert.ok(a.amp > 0.85 && a.amp < 0.95 && a.pk > 9.1 && a.pk < 9.4, JSON.stringify(a));
  P.setSrc({ model, own: { '34|33': { n: 60, raw: { amp: 1.0, pk: 9.0 } } } }); assert.ok(P.s2P(34.7, 33.2).amp > 0.95, 'many measurements → close to the measurements');
  P.setSrc({ model, own: { '34|33': { n: 60, raw: { amp: 1.0, pk: 3.0 } } } }); assert.equal(P.s2P(34.7, 33.2).src, 'model', 'peak 6.5 h away from the model → ignored');
  P.setSrc({}); assert.equal(P.s2P(34.7, 33.2).n, 0); assert.match(P.diTxt(P.diAt(ms, 34.7, 33.2)), /πάτοι ~04:00\/16:00\)$/);
  P.setSrc({ model }); assert.match(P.diTxt(P.diAt(ms, 34.7, 33.2)), /και κύμα 24 ωρών ±0,5 hPa · από τα δεδομένα καιρού της περιοχής/);
});
test('app wiring: model per 0.5° cell (position + catches, ≤ 12, once a day, not in automated tests unless asked); 24-h wave removed from measurements; admin publishes daily; What’s new', () => {
  const S = SRC('v4/pdyn.js'); assert.match(S, /var KM='alkyon-v4-s2model', WXS='https:\/\/alkyonfishing\.com\/wx\/s2\?cell=';/);
  assert.match(S, /todo=want\.filter\(function\(k\)\{ return !o\[k\]\|\|Date\.now\(\)-\(o\[k\]\.t\|\|0\)>=DAY; \}\)\.slice\(0,12\)/);
  assert.match(S, /navigator\.webdriver&&localStorage\.getItem\('alkyon-wx-test'\)!=='1'\) return Promise\.resolve\(modelGet\(\)\)/);
  assert.match(S, /return pts\.map\(function\(q\)\{ return \[q\[0\],q\[1\]-s1\.amp\*Math\.cos\(W24\*\(lst\(q\[0\],lon\)-s1\.pk\)\)\]; \}\)/); assert.match(S, /B\.adminCond\.s2Publish\(\)/);
  assert.match(SRC('v4/admin-cond.js'), /function pubRow\(x\)\{ return \{cell:x\.cell,n:x\.n,users:x\.users,amp:x\.raw&&x\.raw\.amp>0\?x\.raw\.amp:x\.amp/);
  assert.match(SRC('v4/help.js'), /\['1\.14\.168',\[T\('Πίεση: το καθημερινό κύμα/);
  const v = SRC('version.js').match(/ALKYON_VERSION='([\d.]+)'/)[1]; assert.ok(SRC('v4/sw.js').includes("'alkyon4-" + v + "'"));
});
