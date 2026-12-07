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
