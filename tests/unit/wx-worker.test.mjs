/* wx-worker (6/12/2026, 1.14.161, Κ1.27β): Worker καιρού (cloudflare/wx/worker.js) + διεύθυνση στο pdyn.js. ΔΕΝ έχει γίνει deploy. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const W = await import(path.join(ROOT, 'cloudflare/wx/worker.js'));
function env() { const store = new Map(), calls = [];
  globalThis.caches = { default: { match: async r => { const x = store.get(r.url); return x ? new Response(x.body, { headers: x.h }) : undefined; }, put: async (r, res) => { store.set(r.url, { body: await res.text(), h: Object.fromEntries(res.headers) }); } } };
  const ps = [], ctx = { waitUntil: p => { ps.push(p); } }; return { store, calls, ctx, done: () => Promise.all(ps.splice(0)) }; }
const req = (q, ip = '1.2.3.4') => new Request('https://alkyonfishing.com/wx/om/' + q, { headers: { 'cf-connecting-ip': ip } });
test('key: allow-list, 0.05° grid, sorted params; anything else → 400', () => {
  const k = W.key(new URL('https://x/wx/om/api/v1/forecast?longitude=33.012&latitude=34.718&hourly=pressure_msl&timezone=GMT'));
  assert.deepEqual(k, { host: 'api', kind: 'forecast', qs: 'hourly=pressure_msl&latitude=34.70&longitude=33.00&timezone=GMT' });
  assert.equal(W.key(new URL('https://x/wx/om/api/v1/marine?latitude=1&longitude=1')), null, 'host/endpoint mismatch');
  assert.equal(W.key(new URL('https://x/wx/om/evil/v1/forecast?latitude=1&longitude=1')), null);
  assert.equal(W.key(new URL('https://x/wx/om/api/v1/forecast?latitude=1&longitude=1&apikey=x')), null);
  assert.equal(W.key(new URL('https://x/wx/om/api/v1/forecast?latitude=1')), null);
  assert.equal(W.upstream({ host: 'marine-api', kind: 'marine', qs: 'a=1' }, 'K'), 'https://customer-marine-api.open-meteo.com/v1/marine?a=1&apikey=K');
  assert.equal(W.upstream({ host: 'archive-api', kind: 'archive', qs: 'a=1' }), 'https://archive-api.open-meteo.com/v1/archive?a=1');
});
test('cache: second nearby request served from memory; upstream down → stale copy (x-wx-stale), none → 502', async () => {
  const E = env(); let up = 0, fail = false;
  globalThis.fetch = async u => { up++; E.calls.push(String(u)); if (fail) return new Response('x', { status: 500 }); return new Response('{"hourly":{"time":[]}}', { status: 200 }); };
  let r = await W.default.fetch(req('api/v1/forecast?latitude=34.71&longitude=33.01&hourly=pressure_msl'), {}, E.ctx); assert.equal(r.status, 200); assert.equal(r.headers.get('x-wx'), 'up'); await E.done();
  r = await W.default.fetch(req('api/v1/forecast?latitude=34.69&longitude=32.99&hourly=pressure_msl'), {}, E.ctx); assert.equal(r.headers.get('x-wx'), 'mem'); assert.equal(up, 1);
  assert.ok(!E.calls[0].includes('34.71'), 'upstream gets the rounded position'); assert.ok(E.calls[0].includes('latitude=34.70'));
  const k = [...E.store.keys()][0], x = E.store.get(k); x.h['x-wx-at'] = String(Date.now() - 3600 * 1000); fail = true;
  r = await W.default.fetch(req('api/v1/forecast?latitude=34.7&longitude=33&hourly=pressure_msl'), {}, E.ctx); assert.equal(r.headers.get('x-wx-stale'), '1'); assert.equal(r.status, 200);
  r = await W.default.fetch(req('api/v1/forecast?latitude=40&longitude=20&hourly=pressure_msl'), {}, E.ctx); assert.equal(r.status, 502);
});
test('no positions in logs; per-IP limit 120/min; health counters', async () => {
  const S = SRC('cloudflare/wx/worker.js'); assert.ok(!/console\.(log|error|warn)\(/.test(S));
  const E = env(); globalThis.fetch = async () => new Response('{}', { status: 200 }); let last;
  for (let i = 0; i < 122; i++) last = await W.default.fetch(req('api/v1/forecast?latitude=1&longitude=1&hourly=x', '9.9.9.9'), {}, E.ctx);
  assert.equal(last.status, 429); const h = await (await W.default.fetch(new Request('https://a/wx/health'), {}, E.ctx)).json(); assert.equal(h.ok, true);
});
test('app: WX_BASE empty → direct Open-Meteo as before; with a base → /om/<host>/v1/… and fallback to direct', () => {
  const g = {}; g.window = g; vm.createContext(g); vm.runInContext(SRC('v4/pdyn.js'), g); const P = g.AlkyonPdyn;
  const u = 'https://archive-api.open-meteo.com/v1/archive?latitude=34.700&longitude=33.000&hourly=pressure_msl';
  assert.equal(P.wxUrl(u, ''), null); assert.equal(P.wxUrl(u, 'https://alkyonfishing.com/wx/'), 'https://alkyonfishing.com/wx/om/archive-api/v1/archive?latitude=34.700&longitude=33.000&hourly=pressure_msl');
  assert.equal(P.wxUrl('https://example.com/v1/x?a=1', 'https://b'), null);
  const S = SRC('v4/pdyn.js'); assert.match(S, /var WX_BASE='';/); assert.match(S, /return getJson0\(w\)\.catch\(function\(\)\{ return getJson0\(u\); \}\);/);
  assert.ok(!SRC('wrangler.jsonc').includes('wx/worker.js'), 'site deploy does not include the wx Worker');
});
test('What’s new 1.14.161 + version', () => {
  assert.match(SRC('v4/help.js'), /\['1\.14\.161',\[T\('Προετοιμασία \(δεν αλλάζει τίποτα ακόμα\)/);
  const v = SRC('version.js').match(/ALKYON_VERSION='([\d.]+)'/)[1]; assert.ok(SRC('v4/sw.js').includes("'alkyon4-" + v + "'"));
});
