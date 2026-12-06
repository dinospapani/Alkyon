/* s2-model (6/12/2026, 1.14.168, Dinos 19:41–19:43): καθημερινό κύμα από τα δεδομένα καιρού (Worker, 60 μέρες) + αυτόματη δημοσίευση. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const W = await import(path.join(ROOT, 'cloudflare/wx/worker.js'));
const H = 3600000;
/* 60 μέρες ωριαίας πίεσης: καιρός (αργά κύματα 3–5 ημερών, ±6 hPa) + κύμα 0,9 hPa με κορυφή 9:30 τοπικής ηλιακής ώρας */
function series(lon, A = 0.9, pk = 9.5) { const t0 = Date.UTC(2026, 9, 7), out = []; for (let h = 0; h < 61 * 24; h++) { const t = t0 + h * H, L = ((t / H + lon / 15) % 24 + 24) % 24;
  out.push([t, 1013 + 6 * Math.sin(2 * Math.PI * h / (24 * 4.3)) + 3 * Math.sin(2 * Math.PI * h / (24 * 2.7) + 1) + A * Math.cos(2 * Math.PI * (L - pk) / 12)]); } return out; }
test('modelS2 recovers the wave from 60 days of model pressure under strong weather swings', () => {
  const x = W.modelS2(series(33.5), 34.5, 33.5); assert.equal(x.src, 'model'); assert.ok(x.n >= 100, x.n);
  assert.ok(Math.abs(x.amp - 0.9) < 0.1, x.amp); assert.ok(Math.abs(x.pk - 9.5) < 0.3, x.pk);
  assert.equal(W.modelS2(series(33.5).slice(0, 30), 34.5, 33.5), null, 'too little data');
});
test('s2Daily: seed + busy cells, one call per cell (60 past days), result in KV; /wx/s2 serves it', async () => {
  const kv = new Map(), env = { WXHOT: { get: async k => kv.get(k) ?? null, put: async (k, v) => { kv.set(k, v); } } }, calls = [];
  kv.set('hot', JSON.stringify({ 'api/forecast?hourly=x&latitude=40.60&longitude=22.95': 3 }));
  const F = async u => { calls.push(u); const m = /latitude=([\d.]+)&longitude=([\d.]+)/.exec(u), lon = +m[2], s = series(lon);
    return new Response(JSON.stringify({ hourly: { time: s.map(q => new Date(q[0]).toISOString().slice(0, 16)), pressure_msl: s.map(q => q[1]) } })); };
  const n = await W.s2Daily(env, F); const j = JSON.parse(kv.get('s2model'));
  assert.ok(n >= 14 && j.cells['34|33'] && j.cells['40|22'], Object.keys(j.cells)); assert.ok(calls.every(u => /past_days=60/.test(u) && /hourly=pressure_msl/.test(u)));
  globalThis.caches = { default: { match: async () => undefined, put: async () => {} } };
  const r = await W.default.fetch(new Request('https://a/wx/s2'), env, { waitUntil() {} }); assert.ok((await r.json()).cells['34|33'].amp > 0.8);
  const S = SRC('cloudflare/wx/worker.js'); assert.match(S, /getUTCHours\(\) === 3\) ctx\.waitUntil\(s2Daily\(env\)\)/); assert.ok(!/console\.(log|warn|error)\(/.test(S));
});
test('app priority per cell: measurements (own/community) → model → average; texts say the source', () => {
  const g = {}; g.window = g; vm.createContext(g); vm.runInContext(SRC('v4/pdyn.js'), g); const P = g.AlkyonPdyn;
  const fn = (s, name) => { const i = s.indexOf('function ' + name + '('); let d = 0; for (let k = s.indexOf('{', i); k < s.length; k++) { if (s[k] === '{') d++; else if (s[k] === '}' && --d === 0) return s.slice(i, k + 1); } };
  const merge = new Function('TMIN', 'num', fn(SRC('v4/pdyn.js'), 'mergeTune') + '; return mergeTune;')(6, v => (typeof v === 'number' && isFinite(v)) ? v : null);
  const model = { '34|33': { amp: 0.7, pk: 9.6, n: 120 }, '40|22': { amp: 0.6, pk: 9.8, n: 120 } };
  const r = merge({ '34|33': { n: 8, amp: 0.8, pk: 9.4, ok: 1 }, '36|27': { n: 3, ok: 0, amp: null } }, { '40|22': { n: 12, amp: 0.65, pk: 9.9, ok: 1, comm: 1 } }, model);
  assert.equal(r['34|33'].n, 8); assert.equal(r['40|22'].comm, 1); assert.equal(merge({}, {}, model)['34|33'].model, 1);
  P.setTune(merge({}, {}, model)); const d = P.diAt(Date.UTC(2026, 11, 6, 6), 34.7, 33.0); assert.equal(d.src, 'model');
  assert.match(P.diTxt(d), /από τα δεδομένα καιρού της περιοχής/); P.setTune(null); assert.match(P.diTxt(P.diAt(Date.UTC(2026, 11, 6, 6), 34.7, 33.0)), /πάτοι ~04:00\/16:00\)$/);
});
test('app: /wx/s2 once a day (not in automated tests unless asked); admin phone publishes testers’ wave daily; What’s new 1.14.168', () => {
  const S = SRC('v4/pdyn.js'); assert.match(S, /var KM='alkyon-v4-s2model', WXS='https:\/\/alkyonfishing\.com\/wx\/s2';/);
  assert.match(S, /navigator\.webdriver&&localStorage\.getItem\('alkyon-wx-test'\)!=='1'\) return Promise\.resolve/); assert.match(S, /B\.adminCond\.s2Publish\(\)/);
  assert.match(SRC('v4/admin-cond.js'), /s2Publish:s2Publish\}/);
  assert.match(SRC('v4/help.js'), /\['1\.14\.168',\[T\('Πίεση: το καθημερινό κύμα \(κορυφές ~10:00\/22:00\) υπολογίζεται πλέον από σήμερα/);
  const v = SRC('version.js').match(/ALKYON_VERSION='([\d.]+)'/)[1]; assert.ok(SRC('v4/sw.js').includes("'alkyon4-" + v + "'"));
});
