/* wx-grid (6/12/2026, 1.14.163): Worker «wx» — πλέγματα (λίστες σημείων), μικρή μορφή fmt=c, προθέρμανση «ζεστών» περιοχών. ΧΩΡΙΣ deploy. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const W = await import(path.join(ROOT, 'cloudflare/wx/worker.js'));
const kv = () => { const m = new Map(); return { get: async k => m.get(k) ?? null, put: async (k, v) => { m.set(k, v); }, m }; };
function cacheMock() { const store = new Map(); return { store, match: async r => { const x = store.get(r.url); return x ? new Response(x.body, { headers: x.h }) : undefined; }, put: async (r, res) => { store.set(r.url, { body: await res.text(), h: Object.fromEntries(res.headers) }); } }; }
test('grid lists: same list → same key (not rounded); > 300 points, bad numbers or unequal lists → 400; single points still snapped', () => {
  const g = 'latitude=34.250,34.500&longitude=32.750,33.000&hourly=precipitation&past_hours=1&forecast_hours=74&timezone=UTC';
  const k = W.key(new URL('https://x/wx/om/api/v1/forecast?' + g + '&fmt=c'));
  assert.equal(k.qs, 'forecast_hours=74&hourly=precipitation&latitude=34.250%2C34.500&longitude=32.750%2C33.000&past_hours=1&timezone=UTC');
  assert.equal(W.key(new URL('https://x/wx/om/api/v1/forecast?latitude=1,2&longitude=1')), null);
  assert.equal(W.key(new URL('https://x/wx/om/api/v1/forecast?latitude=1,abc&longitude=1,2')), null);
  const big = Array.from({ length: 301 }, () => '1.0').join(','); assert.equal(W.key(new URL('https://x/wx/om/api/v1/forecast?latitude=' + big + '&longitude=' + big)), null);
  assert.match(W.key(new URL('https://x/wx/om/api/v1/forecast?latitude=34.712&longitude=33.04')).qs, /latitude=34\.70&longitude=33\.05/);
});
test('compact (fmt=c) round-trips exactly through the app (wxsrc expand), smaller than the original', () => {
  const orig = [0, 1, 2].map(i => ({ latitude: 34 + i, longitude: 33, elevation: 0, generationtime_ms: 0.1, utc_offset_seconds: 0, timezone: 'GMT', hourly_units: { time: 'iso8601', wave_height: 'm' }, hourly: { time: ['2026-12-06T00:00', '2026-12-06T01:00'], wave_height: [0.4 + i, 0.5 + i] } }));
  const c = W.compact(JSON.stringify(orig)); assert.ok(c.length < JSON.stringify(orig).length);
  const g = { window: {}, document: undefined, Response, DOMException, Map, JSON, Promise }; g.window = g; vm.createContext(g); vm.runInContext(SRC('v4/wxsrc.js'), g);
  assert.deepEqual(JSON.parse(JSON.stringify(g.AlkyonWx.expand(JSON.parse(c)))), orig);
  const one = orig[0]; assert.deepEqual(JSON.parse(JSON.stringify(g.AlkyonWx.expand(JSON.parse(W.compact(JSON.stringify(one)))))), one);
  assert.equal(W.compact('not json'), 'not json');
});
test('hot areas: counted only with KV; prewarm refreshes forecast/marine (not archive) into the cache', async () => {
  globalThis.caches = { default: cacheMock() }; const K = kv(), ctx = { waitUntil() {} }, up = [];
  globalThis.fetch = async u => { up.push(String(u)); return new Response('{"hourly":{"time":[]}}'); };
  await W.default.fetch(new Request('https://a/wx/om/api/v1/forecast?latitude=1,2&longitude=1,2&hourly=x'), { WXHOT: K }, { waitUntil: p => p });
  await new Promise(r => setTimeout(r, 10)); const hotl = JSON.parse(K.m.get('hot')); assert.equal(Object.keys(hotl).length, 1);
  K.m.set('hot', JSON.stringify(Object.assign(hotl, { 'archive-api/archive?latitude=1.00&longitude=1.00': 5 })));
  const C = cacheMock(); up.length = 0; const n = await W.prewarm({ WXHOT: K }, globalThis.fetch, C);
  assert.equal(n, 1); assert.equal(up.length, 1); assert.ok(up[0].startsWith('https://api.open-meteo.com/v1/forecast?')); assert.equal(C.store.size, 1);
  assert.equal(await W.prewarm({}, globalThis.fetch, C), 0, 'no KV → no prewarm');
});
test('wrangler: hourly cron; KV optional and documented; site deploy untouched', () => {
  const T = SRC('cloudflare/wx/wrangler.toml'); assert.match(T, /crons = \["7 \* \* \* \*"\]/); assert.match(T, /npx wrangler kv namespace create WXHOT/);
  assert.ok(!SRC('wrangler.jsonc').includes('wx/'));
});
test('What’s new 1.14.163 + version', () => {
  assert.match(SRC('v4/help.js'), /\['1\.14\.163',\[T\('Προετοιμασία: η κοινή μνήμη καιρού/);
  const v = SRC('version.js').match(/ALKYON_VERSION='([\d.]+)'/)[1]; assert.ok(SRC('v4/sw.js').includes("'alkyon4-" + v + "'"));
});
