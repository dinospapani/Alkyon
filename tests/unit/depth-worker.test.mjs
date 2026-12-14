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
