// 29/11/2026: χάρτης βυθού ρολογιού (grid=1) έξω από την κάλυψη του EMODnet → 404 «nodata», όχι 502 (v34: 7 × 502 από Mountain View).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './harness.mjs';

let seq = 0;
async function load(file) {
  const tmp = path.join(ROOT, 'tests', 'unit', '.tmp-grid-' + process.pid + '-' + (seq++) + '.mjs');
  fs.writeFileSync(tmp, fs.readFileSync(path.join(ROOT, file), 'utf8'));
  try { return await import(pathToFileURL(tmp).href); } finally { fs.unlinkSync(tmp); }
}
process.env.SUPABASE_URL = 'https://x.supabase.co'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'k';
const req = (lat, lon) => new Request('https://x/functions/v1/watch?grid=1&lat=' + lat + '&lon=' + lon);

for (const file of ['watch-index.ts', 'watch-edge-index.ts']) {
  test(file + ': outside EMODnet coverage → 404 nodata, no WCS call', async () => {
    const W = await load(file); const calls = [];
    const F = async (u) => { calls.push(String(u)); throw new Error('must not be called'); };
    const r = await W.handle(req(37.422, -122.084), F, Date.now());
    assert.equal(r.status, 404); assert.deepEqual(await r.json(), { ok: 0, err: 'nodata' });
    assert.equal(calls.filter(u => u.includes('emodnet')).length, 0);
    assert.equal(W.emodCovers(34.6, 33.05), true); assert.equal(W.emodCovers(-33.9, 151.2), false); assert.equal(W.emodCovers(37.4, -122.1), false);
  });
  test(file + ': inside coverage but WCS answers with XML (no tiff) → 404 nodata, cached; network error stays 502', async () => {
    const W = await load(file); let n = 0;
    const xml = async (u) => { if (String(u).includes('emodnet')) { n++; return { ok: true, status: 200, arrayBuffer: async () => new TextEncoder().encode('<ServiceExceptionReport/>').buffer }; } return { ok: true, status: 200, json: async () => [] }; };
    const r = await W.handle(req(60.123, 40.456), xml, Date.now());
    assert.equal(r.status, 404); assert.equal((await r.json()).err, 'nodata');
    const k = n; const r2 = await W.handle(req(60.123, 40.456), xml, Date.now());
    assert.equal(r2.status, 404); assert.equal(n, k, 'second request served from cache');
    const W2 = await load(file);
    const down = async (u) => { if (String(u).includes('emodnet')) throw new Error('timeout'); return { ok: true, status: 200, json: async () => [] }; };
    const r3 = await W2.handle(req(34.601, 33.051), down, Date.now());
    assert.equal(r3.status, 502);
  });
}
