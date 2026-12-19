// depth 1.14.266: Worker πακέτων βάθους — μόνο γνωστά κλειδιά, σωστή μνήμη, CORS.
import test from 'node:test'; import assert from 'node:assert/strict';
import W, { keyOf, cacheCtl } from '../../cloudflare/depth/worker.js';
test('keyOf: μόνο πακέτα/κελιά/ευρετήρια', () => {
  assert.equal(keyOf('/depth/depthpacks/index.json'), 'depthpacks/index.json');
  assert.equal(keyOf('/depth/depthpacks/gr/tp036d0_p028d0.png'), 'depthpacks/gr/tp036d0_p028d0.png');
  assert.equal(keyOf('/depth/sdb/cy/c34p50_32p80.png'), 'sdb/cy/c34p50_32p80.png');
  assert.equal(keyOf('/depth/sdb/gr/gr_36p80_21p70.png'), 'sdb/gr/gr_36p80_21p70.png');
  assert.equal(keyOf('/depth/../secret'), null); assert.equal(keyOf('/depth/depthpacks/x/../../a.png'), null); assert.equal(keyOf('/depth/other.txt'), null);
});
test('cacheCtl: ευρετήριο 6 ώρες, PNG 1 ημέρα', () => {
  assert.match(cacheCtl('depthpacks/index.json'), /max-age=21600/); assert.match(cacheCtl('sdb/cy/a.png'), /max-age=86400/);
});
test('fetch: PNG από R2 με CORS και content-type· άγνωστο → 404', async () => {
  globalThis.caches = { default: { match: async () => null, put: async () => {} } };
  const env = { DEPTH: { get: async k => k === 'sdb/cy/a1.png' ? { body: 'PNG', httpEtag: '"e"' } : null, head: async () => ({}) } };
  const ctx = { waitUntil: () => {} };
  const r = await W.fetch(new Request('https://alkyonfishing.com/depth/sdb/cy/a1.png'), env, ctx);
  assert.equal(r.status, 200); assert.equal(r.headers.get('access-control-allow-origin'), '*'); assert.equal(r.headers.get('content-type'), 'image/png');
  const n = await W.fetch(new Request('https://alkyonfishing.com/depth/sdb/cy/zz.png'), env, ctx); assert.equal(n.status, 404);
  const h = await W.fetch(new Request('https://alkyonfishing.com/depth/health'), env, ctx); assert.equal(h.status, 200);
});
/* m-protect-data (19/12): ραντάρ/άνεμος από το R2 κάτω από /live/ */
test('m-protect-data: keyOf δέχεται μόνο τα 3 είδη live/', () => {
  assert.equal(keyOf('/live/radar/radar.json'), 'live/radar/radar.json');
  assert.equal(keyOf('/live/radar/radar_202612191210.png'), 'live/radar/radar_202612191210.png');
  assert.equal(keyOf('/live/wind/cy-wind.json'), 'live/wind/cy-wind.json');
  for (const bad of ['/live/radar/radar-debug.json', '/live/radar/x.png', '/live/radar/../../depthpacks/index.json', '/live/wind/other.json', '/live/', '/depth/live/radar/radar.json', '/live/radar/radar_2026121912.png'])
    assert.equal(keyOf(bad), null, bad);
  assert.equal(keyOf('/depth/depthpacks/index.json'), 'depthpacks/index.json');   /* τα παλιά ίδια */
});
test('m-protect-data: cache ραντάρ 60″, εικόνες 1 ημέρα, άνεμος 10′', () => {
  assert.match(cacheCtl('live/radar/radar.json'), /max-age=60$/);
  assert.match(cacheCtl('live/radar/radar_202612191210.png'), /max-age=86400, immutable/);
  assert.match(cacheCtl('live/wind/cy-wind.json'), /max-age=600$/);
});
test('m-protect-data: fetch live — 200 με CORS/τύπο, 404 χωρίς cache, health', async () => {
  const store = { 'live/radar/radar.json': '{"frames":[]}', 'live/wind/cy-wind.json': '{"v":1}' };
  const now = Date.now();
  const env = { DEPTH: {
    get: async k => (k in store ? { body: store[k], httpEtag: '"e"' } : null),
    head: async k => (k in store ? { uploaded: new Date(now - 5 * 60000) } : null) } };
  globalThis.caches = { default: { match: async () => null, put: async () => {} } };
  const ctx = { waitUntil() {} };
  let r = await W.fetch(new Request('https://alkyonfishing.com/live/radar/radar.json?t=1'), env, ctx);
  assert.equal(r.status, 200); assert.equal(r.headers.get('access-control-allow-origin'), '*');
  assert.match(r.headers.get('content-type'), /application\/json/); assert.equal(await r.text(), '{"frames":[]}');
  r = await W.fetch(new Request('https://alkyonfishing.com/live/radar/radar_202612191210.png'), env, ctx);
  assert.equal(r.status, 404); assert.equal(r.headers.get('cache-control'), 'no-store');
  r = await W.fetch(new Request('https://alkyonfishing.com/live/radar/radar-debug.json'), env, ctx);
  assert.equal(r.status, 404);
  r = await W.fetch(new Request('https://alkyonfishing.com/live/health'), env, ctx);
  const j = await r.json(); assert.equal(r.status, 200); assert.equal(j.ok, true); assert.equal(j.radarMin, 5);
});
