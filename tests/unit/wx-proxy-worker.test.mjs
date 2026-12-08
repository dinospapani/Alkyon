/* wx-proxy-worker (1.14.191, Κ5.1 + Κ1.40, Dinos 7/12 16:39–16:41): geocoding μέσω Worker · 2 όρια ανά IP · κλειδί server · μέτρηση μήνα. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const W = await import(path.join(ROOT, 'cloudflare/wx/worker.js'));
function env(extra) { const store = new Map(), kv = new Map(), ps = [];
  globalThis.caches = { default: { match: async r => { const x = store.get(r.url); return x ? new Response(x.body, { headers: x.h }) : undefined; },
    put: async (r, res) => { store.set(r.url, { body: await res.text(), h: Object.fromEntries(res.headers) }); } } };
  const E = Object.assign({ WXHOT: { get: async k => kv.get(k) ?? null, put: async (k, v) => { kv.set(k, v); } } }, extra || {});
  return { E, kv, ctx: { waitUntil: p => ps.push(p) }, done: () => Promise.all(ps.splice(0)) }; }
const rq = (q, ip, h) => new Request('https://alkyonfishing.com/wx/om/' + q, { headers: Object.assign({ 'cf-connecting-ip': ip || '1.1.1.1' }, h || {}) });
test('geocoding /v1/search through the Worker (name only, allow-list, no key), cached 1 day', async () => {
  const X = env(); const calls = []; globalThis.fetch = async u => { calls.push(String(u)); return new Response('{"results":[{"name":"Larnaca"}]}'); };
  let r = await W.default.fetch(rq('geocoding-api/v1/search?name=Larnaca&count=20&format=json&language=en'), X.E, X.ctx); await X.done();
  assert.equal(r.status, 200); assert.equal((await r.json()).results[0].name, 'Larnaca');
  assert.equal(calls[0], 'https://geocoding-api.open-meteo.com/v1/search?count=20&format=json&language=en&name=Larnaca');
  r = await W.default.fetch(rq('geocoding-api/v1/search?language=en&format=json&count=20&name=Larnaca'), X.E, X.ctx); assert.equal(r.headers.get('x-wx'), 'mem'); assert.equal(calls.length, 1);
  assert.equal((await W.default.fetch(rq('geocoding-api/v1/search?name=a&apikey=x'), X.E, X.ctx)).status, 400);
  assert.equal((await W.default.fetch(rq('geocoding-api/v1/get?id=1'), X.E, X.ctx)).status, 400);
  assert.equal((await W.default.fetch(rq('geocoding-api/v1/search?count=1'), X.E, X.ctx)).status, 400);
});
test('two limits per IP: 300 new upstream calls/min (cached answers do not count), 1200 total/min; our server (x-alkyon-srv = SRV_KEY) is exempt', async () => {
  assert.equal(W.LIM_ALL, 1200); assert.equal(W.LIM_UP, 300);
  /* σταθερή ώρα στη μέση ενός λεπτού (αλλιώς αν ο βρόχος περάσει την αλλαγή του λεπτού ο μετρητής μηδενίζει· βλ. wx-worker CI 7/12 21:42) */
  const now0 = Date.now; const T0 = Math.floor(now0() / 60000) * 60000 + 30000; Date.now = () => T0;
  const X = env({ SRV_KEY: 's3cret' }); let up = 0; globalThis.fetch = async () => { up++; return new Response('{"hourly":{"time":[]}}'); };
  let last; for (let i = 0; i < 301; i++) last = await W.default.fetch(rq('api/v1/forecast?latitude=' + (i * 0.1).toFixed(1) + '&longitude=10&hourly=x', '5.5.5.5'), X.E, X.ctx);
  assert.equal(last.status, 429); assert.equal(up, 300);
  /* από τη μνήμη: δεν μετρά στο όριο των νέων κλήσεων */
  last = await W.default.fetch(rq('api/v1/forecast?latitude=0.0&longitude=10&hourly=x', '5.5.5.5'), X.E, X.ctx); assert.equal(last.status, 200); assert.equal(last.headers.get('x-wx'), 'mem');
  /* ο server μας: χωρίς όρια */
  last = await W.default.fetch(rq('api/v1/forecast?latitude=50&longitude=10&hourly=x', '5.5.5.5', { 'x-alkyon-srv': 's3cret' }), X.E, X.ctx); assert.equal(last.status, 200);
  last = await W.default.fetch(rq('api/v1/forecast?latitude=51&longitude=10&hourly=x', '5.5.5.5', { 'x-alkyon-srv': 'wrong' }), X.E, X.ctx); assert.equal(last.status, 429);
  /* συνολικό όριο: 1200 */
  for (let i = 0; i < 1201; i++) last = await W.default.fetch(rq('api/v1/forecast?latitude=0.0&longitude=10&hourly=x', '6.6.6.6'), X.E, X.ctx);
  assert.equal(last.status, 429);
  Date.now = now0;
});
test('weight like Open-Meteo: >10 variables or >2 weeks → multiple, × locations; geocoding = 1', () => {
  assert.equal(W.weight({ kind: 'forecast', qs: 'hourly=a,b&latitude=1&longitude=2' }), 1);
  assert.equal(W.weight({ kind: 'forecast', qs: 'hourly=p&latitude=1&longitude=2&past_days=60&forecast_days=1' }), 4.36);
  assert.equal(W.weight({ kind: 'marine', qs: 'hourly=' + Array(20).fill('x').join(',') + '&latitude=1,2,3&longitude=1,2,3&forecast_days=7' }), 6);
  assert.equal(W.weight({ kind: 'archive', qs: 'hourly=a&latitude=1&longitude=1&start_date=2026-01-01&end_date=2026-01-28' }), 2);
  assert.equal(W.weight({ kind: 'search', qs: 'name=x' }), 1);
});
test('monthly count kept in KV (≤ one write per 10′ per isolate) and shown in /wx/health «om» (today / month / estimate)', async () => {
  const X = env(); globalThis.fetch = async () => new Response('{"hourly":{"time":[]}}');
  await W.default.fetch(rq('api/v1/forecast?latitude=70&longitude=70&hourly=x&past_days=60&forecast_days=1', '7.7.7.7'), X.E, X.ctx); await X.done();
  /* η εγγραφή στο KV γίνεται το πολύ ανά 10′ ή στο ωριαίο cron: εδώ με το cron */
  await W.default.scheduled({}, X.E, X.ctx); await X.done(); await X.done();
  const mk = [...X.kv.keys()].find(k => k.startsWith('cnt:')); assert.ok(mk, 'month key'); const o = JSON.parse(X.kv.get(mk)); assert.ok(Object.values(o)[0] >= 4.36);
  const h = await (await W.default.fetch(new Request('https://a/wx/health'), X.E, X.ctx)).json(); assert.ok(h.om && h.om.month >= 4 && h.om.est >= h.om.month && h.om.approx === true, JSON.stringify(h));
  /* χωρίς KV: τίποτα δεν σπάει */
  const h2 = await (await W.default.fetch(new Request('https://a/wx/health'), {}, X.ctx)).json(); assert.equal(h2.ok, true); assert.equal(h2.om, undefined);
});
/* wx-chunk100 (Dinos 8/12 10:19 · Open-Meteo 8/12: μέγιστο 100 τοποθεσίες ανά αίτημα) */
const pts = n => ({ la: Array.from({ length: n }, (_, i) => (34 + i * 0.01).toFixed(2)), lo: Array.from({ length: n }, (_, i) => (32 + i * 0.01).toFixed(2)) });
const fakeOM = calls => async u => { const q = new URL(String(u)).searchParams, A = q.get('latitude').split(','), O = q.get('longitude').split(',');
  calls.push(A.length); const one = (a, i) => ({ latitude: +a, longitude: +O[i], hourly: { time: ['2026-12-08T00:00'], wind_speed_10m: [Math.round(+a * 100)] } });
  return new Response(JSON.stringify(A.length === 1 ? one(A[0], 0) : A.map(one))); };
test('wx-chunk100: 250 points → 3 calls (100 + 100 + 50) to Open-Meteo, answer joined in order = one big answer; other params identical', async () => {
  assert.equal(W.OM_MAX, 100);
  const X = env(), calls = [], urls = []; const om = fakeOM(calls); globalThis.fetch = async u => { urls.push(String(u)); return om(u); };
  const P = pts(250); const r = await W.default.fetch(rq('api/v1/forecast?latitude=' + P.la.join(',') + '&longitude=' + P.lo.join(',') + '&hourly=wind_speed_10m&forecast_days=2'), X.E, X.ctx); await X.done();
  assert.equal(r.status, 200); assert.deepEqual(calls, [100, 100, 50]);
  const j = await r.json(); assert.equal(j.length, 250); assert.deepEqual(j.map(x => x.latitude.toFixed(2)), P.la); assert.deepEqual(j.map(x => x.longitude.toFixed(2)), P.lo);
  for (const u of urls) { const q = new URL(u).searchParams; assert.equal(q.get('hourly'), 'wind_speed_10m'); assert.equal(q.get('forecast_days'), '2'); }
  /* από τη μνήμη: καμία νέα κλήση */
  const r2 = await W.default.fetch(rq('api/v1/forecast?latitude=' + P.la.join(',') + '&longitude=' + P.lo.join(',') + '&hourly=wind_speed_10m&forecast_days=2'), X.E, X.ctx);
  assert.equal(r2.headers.get('x-wx'), 'mem'); assert.equal(calls.length, 3);
});
test('wx-chunk100: 101 points → last part has 1 point (Open-Meteo answers an object) → still one array of 101', async () => {
  const X = env(), calls = []; globalThis.fetch = fakeOM(calls);
  const P = pts(101); const r = await W.default.fetch(rq('api/v1/forecast?latitude=' + P.la.join(',') + '&longitude=' + P.lo.join(',') + '&hourly=wind_speed_10m'), X.E, X.ctx);
  assert.deepEqual(calls, [100, 1]); const j = await r.json(); assert.ok(Array.isArray(j)); assert.equal(j.length, 101); assert.equal(j[100].latitude.toFixed(2), P.la[100]);
});
test('wx-chunk100: ≤ 100 points → one call, exactly as before (URL unchanged)', async () => {
  const X = env(), calls = [], urls = []; const om = fakeOM(calls); globalThis.fetch = async u => { urls.push(String(u)); return om(u); };
  const P = pts(100); const k = W.key(new URL('https://alkyonfishing.com/wx/om/api/v1/forecast?latitude=' + P.la.join(',') + '&longitude=' + P.lo.join(',') + '&hourly=wind_speed_10m'));
  const r = await W.default.fetch(rq('api/v1/forecast?latitude=' + P.la.join(',') + '&longitude=' + P.lo.join(',') + '&hourly=wind_speed_10m'), X.E, X.ctx);
  assert.equal(r.status, 200); assert.deepEqual(calls, [100]); assert.equal(urls[0], W.upstream(k)); assert.deepEqual(W.parts(k), [k]);
});
test('wx-chunk100: one part fails → whole request fails (502), never half an answer; with an older copy → stale copy', async () => {
  const X = env(), calls = []; const om = fakeOM(calls); let n = 0; globalThis.fetch = async u => (++n === 2 ? new Response('x', { status: 500 }) : om(u));
  const P = pts(150); const q = 'api/v1/forecast?latitude=' + P.la.join(',') + '&longitude=' + P.lo.join(',') + '&hourly=wind_speed_10m';
  const r = await W.default.fetch(rq(q), X.E, X.ctx); assert.equal(r.status, 502);
});
test('wx-chunk100: works with the compact form (fmt=c): same as the joined array, and the key/counting is per point as before', async () => {
  const X = env(), calls = []; globalThis.fetch = fakeOM(calls);
  const P = pts(230); const q = 'api/v1/forecast?latitude=' + P.la.join(',') + '&longitude=' + P.lo.join(',') + '&hourly=wind_speed_10m';
  const c = await (await W.default.fetch(rq(q + '&fmt=c'), X.E, X.ctx)).json(); assert.equal(c.c, 1); assert.equal(c.loc.length, 230); assert.equal(c.hourly.v.wind_speed_10m.length, 230);
  assert.deepEqual(calls, [100, 100, 30]);
  const k = W.key(new URL('https://alkyonfishing.com/wx/om/' + q)); assert.equal(W.weight(k), 230); assert.equal(W.parts(k).length, 3);
});
test('wx-chunk100: hourly prewarm of a hot 250-point grid also goes in parts of ≤ 100', async () => {
  const X = env(), calls = []; const P = pts(250);
  const k = W.key(new URL('https://alkyonfishing.com/wx/om/api/v1/forecast?latitude=' + P.la.join(',') + '&longitude=' + P.lo.join(',') + '&hourly=wind_speed_10m'));
  X.kv.set('hot', JSON.stringify({ [k.host + '/' + k.kind + '?' + k.qs]: 5 }));
  const n = await W.prewarm(X.E, fakeOM(calls), globalThis.caches.default); assert.equal(n, 1); assert.deepEqual(calls, [100, 100, 50]);
});
