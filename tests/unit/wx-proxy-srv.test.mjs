/* wx-proxy-srv (1.14.192, Κ5.1 + Κ1.40, Dinos 7/12 16:41 «ναι», τρόπος Β): οι κλήσεις του server στο Open-Meteo μέσω Worker «wx», με ΜΟΝΙΜΗ
   εφεδρεία απευθείας (με κλειδί αν υπάρχει). Χωρίς secrets → ακριβώς όπως πριν. Τρέχει το πραγματικό om-route.js σε vm. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
function boot(envv, impl) {
  const calls = []; const g = { process: { env: envv }, Promise, Object, String, encodeURIComponent };
  g.fetch = async (u, o) => { calls.push([String(u), (o && o.headers) || {}]); return impl(String(u)); };
  g.globalThis = g; vm.createContext(g); vm.runInContext(SRC('om-route.js'), g); return { g, calls };
}
const U = 'https://api.open-meteo.com/v1/forecast?latitude=34.9&longitude=33.6&hourly=wind_speed_10m';
/* wx-srv-on (7/12 20:41, ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ): χωρίς secrets → μέσω Worker χωρίς κεφαλίδα (πριν: απευθείας)· WX_OFF=1 → όπως πριν */
test('no secrets → through the Worker without the server header; WX_OFF=1 → direct as before; non Open-Meteo untouched', async () => {
  const { g, calls } = boot({}, () => new Response('{}'));
  await g.fetch(U); await g.fetch('https://sgfohmqwdwtkhtrebnix.supabase.co/rest/v1/x');
  assert.deepEqual(calls.map(c => c[0]), ['https://alkyonfishing.com/wx/om/api/v1/forecast?latitude=34.9&longitude=33.6&hourly=wind_speed_10m', 'https://sgfohmqwdwtkhtrebnix.supabase.co/rest/v1/x']);
  assert.equal(calls[0][1]['x-alkyon-srv'], undefined);
  const O = boot({ WX_OFF: '1' }, () => new Response('{}')); await O.g.fetch(U); assert.equal(O.calls[0][0], U);
});
test('WX_SRV_KEY → Worker first with x-alkyon-srv; Worker down/error → direct (permanent fallback), with OM_KEY → customer- URL', async () => {
  let wx = 200; const { g, calls } = boot({ WX_SRV_KEY: 'k1', OM_KEY: 'pay' }, u => u.includes('/wx/') ? new Response('{"w":1}', { status: wx }) : new Response('{"d":1}'));
  assert.deepEqual(await (await g.fetch(U)).json(), { w: 1 });
  assert.equal(calls[0][0], 'https://alkyonfishing.com/wx/om/api/v1/forecast?latitude=34.9&longitude=33.6&hourly=wind_speed_10m'); assert.equal(calls[0][1]['x-alkyon-srv'], 'k1');
  wx = 502; assert.deepEqual(await (await g.fetch(U)).json(), { d: 1 });
  assert.equal(calls[2][0], 'https://customer-api.open-meteo.com/v1/forecast?latitude=34.9&longitude=33.6&hourly=wind_speed_10m&apikey=pay');
  /* αναζήτηση τόπου: χωρίς κλειδί στην εφεδρεία */
  await g.fetch('https://geocoding-api.open-meteo.com/v1/search?name=x'); assert.equal(calls[4][0], 'https://geocoding-api.open-meteo.com/v1/search?name=x');
  assert.equal(g.__alkyonOmStat.worker, 1); assert.equal(g.__alkyonOmStat.direct, 2);
});
test('network error to the Worker → direct; caller abort is respected', async () => {
  const { g, calls } = boot({ WX_SRV_KEY: 'k' }, u => { if (u.includes('/wx/')) throw new Error('net'); return new Response('{"d":1}'); });
  assert.deepEqual(await (await g.fetch(U)).json(), { d: 1 }); assert.equal(calls[1][0], U);
  const ac = new AbortController(); ac.abort(); await assert.rejects(g.fetch(U, { signal: ac.signal }));
});
test('every server file that calls Open-Meteo loads om-route first; GitHub Actions get the secrets; wind_build.py the same rule', () => {
  for (const f of ['quick-processor-index.ts', 'watch-edge-index.ts', 'water-clarity-index.ts', 'wind-grid-index.ts']) {
    const s = SRC(f); const i = s.indexOf('// ---- om-route.js ----'), j = s.search(/open-meteo\.com\/v1\//);
    assert.ok(i > 0 && i < j, f); assert.ok(s.includes(SRC('om-route.js').trim()), f + ': same code as om-route.js'); }
  assert.match(SRC('safety-job.mjs'), /^import '\.\/om-route\.js';/m);
  assert.ok(!/^import '\.\/om-route\.js'/m.test(SRC('quick-processor-index.ts')), 'import stripped in the bundle');
  assert.match(SRC('.github/workflows/safety.yml'), /WX_SRV_KEY: \$\{\{ secrets\.WX_SRV_KEY \}\}/);
  assert.match(SRC('.github/workflows/wind-sync.yml'), /WX_SRV_KEY: \$\{\{ secrets\.WX_SRV_KEY \}\}/);
  const W = SRC('wind_build.py'); assert.match(W, /base \+ '\/om\/api\/v1\/forecast\?' \+ q, \{'x-alkyon-srv': sk\} if sk else \{\}/); assert.match(W, /customer-api\.open-meteo\.com/);
  execFileSync('python3', ['build_edge.py', '--check'], { cwd: ROOT });
});
