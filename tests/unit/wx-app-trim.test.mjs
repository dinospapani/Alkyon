/* wx-app-trim (6/12/2026, 1.14.162): μία πύλη για όλες τις κλήσεις Open-Meteo (v4/wxsrc.js). Τρέχει το πραγματικό αρχείο σε vm. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
function boot(base, impl) {
  const calls = [], store = {};
  const g = { document: {}, localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } }, Response, DOMException, Date, JSON, Map, Promise, setTimeout };
  g.fetch = async (u) => { calls.push(String(u)); return impl ? impl(String(u)) : new Response('{"hourly":{"time":["2026-12-06T00:00"],"x":[1]}}', { status: 200 }); };
  g.window = g; vm.createContext(g);
  /* wx-on 1.14.167 (δηλωμένη αλλαγή): η εφαρμογή έχει πλέον διεύθυνση Worker· το test ορίζει ρητά τη διεύθυνση που ελέγχει (και την κενή) */
  let code = SRC('v4/wxsrc.js').replace(/var WX_BASE='[^']*';/, "var WX_BASE='" + (base || '') + "';");
  vm.runInContext(code, g); return { g, calls, store };
}
const U = 'https://api.open-meteo.com/v1/forecast?latitude=34.7&longitude=33&hourly=wind_speed_10m';
test('same request (any parameter order) at the same time → one network call; again within 10′ → from memory', async () => {
  const { g, calls, store } = boot('');
  const [a, b] = await Promise.all([g.fetch(U), g.fetch('https://api.open-meteo.com/v1/forecast?hourly=wind_speed_10m&longitude=33&latitude=34.7')]);
  assert.equal(calls.length, 1); assert.deepEqual(await a.json(), await b.json());
  const c = await g.fetch(U); assert.equal(c.headers.get('x-alkyon-wx'), 'mem'); assert.equal(calls.length, 1);
  const s = JSON.parse(store['alkyon-v4-wxstat']); assert.equal(s.direct, 1); assert.equal(s.mem, 1);
});
test('non Open-Meteo, POST and errors pass through unchanged; errors are not cached', async () => {
  let n = 0; const { g, calls } = boot('', u => (++n === 1 && u.includes('open-meteo')) ? new Response('{"reason":"x"}', { status: 429 }) : new Response('{}', { status: 200 }));
  const r1 = await g.fetch(U); assert.equal(r1.status, 429); assert.equal((await r1.json()).reason, 'x');
  const r2 = await g.fetch(U); assert.equal(r2.status, 200); assert.equal(calls.length, 2);
  await g.fetch('https://example.com/a'); await g.fetch('https://example.com/a'); assert.equal(calls.length, 4);
  await g.fetch(U.replace('wind', 'gust'), { method: 'POST' }); assert.equal(calls.length, 5);
});
test('WX_BASE empty → only direct Open-Meteo; with a base → Worker first (grids as fmt=c, expanded back), fallback direct', async () => {
  const { calls } = boot(''); assert.ok(!calls.some(u => u.includes('/wx/')));
  const comp = { c: 1, loc: [{ latitude: 1, longitude: 2 }, { latitude: 3, longitude: 4 }], hourly: { time: ['t0', 't1'], v: { wave_height: [[0.5, 0.6], [1, 1.1]] } }, hourly_units: { wave_height: 'm' } };
  const W = boot('https://alkyonfishing.com/wx', u => u.includes('/wx/') ? new Response(JSON.stringify(comp)) : new Response('{}'));
  const r = await (await W.g.fetch('https://marine-api.open-meteo.com/v1/marine?latitude=1,3&longitude=2,4&hourly=wave_height')).json();
  assert.equal(W.calls[0], 'https://alkyonfishing.com/wx/om/marine-api/v1/marine?hourly=wave_height&latitude=1,3&longitude=2,4&fmt=c');
  assert.deepEqual(r, [{ latitude: 1, longitude: 2, hourly: { time: ['t0', 't1'], wave_height: [0.5, 0.6] }, hourly_units: { wave_height: 'm' } }, { latitude: 3, longitude: 4, hourly: { time: ['t0', 't1'], wave_height: [1, 1.1] }, hourly_units: { wave_height: 'm' } }]);
  const F = boot('https://alkyonfishing.com/wx', u => u.includes('/wx/') ? new Response('down', { status: 502 }) : new Response('{"ok":1}'));
  assert.deepEqual(await (await F.g.fetch(U)).json(), { ok: 1 }); assert.equal(F.calls.length, 2); assert.ok(F.calls[1].startsWith('https://api.open-meteo.com/'));
});
test('abort of one caller does not cancel the shared request for the others', async () => {
  let release; const { g, calls } = boot('', () => new Promise(r => { release = () => r(new Response('{"a":1}')); }));
  const ac = new AbortController(); const p1 = g.fetch(U, { signal: ac.signal }), p2 = g.fetch(U); ac.abort();
  await assert.rejects(p1, e => e.name === 'AbortError'); release(); assert.deepEqual(await (await p2).json(), { a: 1 }); assert.equal(calls.length, 1);
});
test('loaded first in the app and in the offline shell; pdyn uses it; model–station comparison ≤ every 3 h; What’s new 1.14.162', () => {
  const I = SRC('v4/index.html'); assert.ok(I.indexOf('src="wxsrc.js"') > 0 && I.indexOf('src="wxsrc.js"') < I.indexOf('src="../version.js"'));
  assert.match(SRC('v4/sw.js'), /'errlog\.js', 'wxsrc\.js', /); assert.ok(!/WX_BASE/.test(SRC('v4/pdyn.js')));
  const WL = SRC('windlocal.js'); assert.match(WL, /var LRK='alkyon-wl-last', EVERY=3\*3600000;/); assert.ok(!/setInterval\(function\(\)\{ if\(!document\.hidden\) logOnce\(\); \},30\*60000\)/.test(WL));
  assert.match(SRC('v4/help.js'), /\['1\.14\.162',\[T\('Λιγότερο δίκτυο:/);
  const v = SRC('version.js').match(/ALKYON_VERSION='([\d.]+)'/)[1]; assert.ok(SRC('v4/sw.js').includes("'alkyon4-" + v + "'"));
});
test('wx-on 1.14.167: the app uses the Worker; automated tests do not unless they ask (alkyon-wx-test)', () => {
  const S = SRC('v4/wxsrc.js'); assert.match(S, /var WX_BASE='https:\/\/alkyonfishing\.com\/wx';/);
  assert.match(S, /if\(G\.navigator&&G\.navigator\.webdriver&&G\.localStorage&&G\.localStorage\.getItem\('alkyon-wx-test'\)!=='1'\) return '';/);
  assert.match(SRC('v4/help.js'), /\['1\.14\.167',\[T\('Καιρός: η εφαρμογή παίρνει πλέον τον καιρό από την κοινή μνήμη/);
});
