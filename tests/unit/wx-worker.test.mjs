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
  /* wx-expose (26/12/2026): οι εφαρμογές κινητού είναι άλλη προέλευση· χωρίς αυτό δεν βλέπουν την κεφαλίδα */
  assert.match(r.headers.get('access-control-expose-headers') || '', /(^|,\s*)x-wx-stale(,|$)/);
  r = await W.default.fetch(req('api/v1/forecast?latitude=40&longitude=20&hourly=pressure_msl'), {}, E.ctx); assert.equal(r.status, 502);
});
/* wx-proxy-worker 1.14.191 (ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ TEST, Dinos 7/12 16:39 «κάν' το έτσι»): όριο ανά IP 120 → 1.200/λεπτό συνολικά (+ 300 νέες κλήσεις, βλ. wx-proxy-worker.test.mjs) */
test('no positions in logs; per-IP limit 1200/min; health counters', async () => {
  const S = SRC('cloudflare/wx/worker.js'); assert.ok(!/console\.(log|error|warn)\(/.test(S));
  const E = env(); globalThis.fetch = async () => new Response('{}', { status: 200 }); let last;
  /* CI 7/12 21:42: τα 1.202 αιτήματα πέρασαν την αλλαγή του λεπτού (:42:00→:01) και ο μετρητής μηδένισε → 200 αντί 429.
     Σταθερή ώρα στη μέση ενός λεπτού όσο τρέχει ο βρόχος (ίδιος έλεγχος, χωρίς τύχη). */
  const now0 = Date.now; const T0 = Math.floor(now0() / 60000) * 60000 + 30000; Date.now = () => T0;
  try { for (let i = 0; i < 1202; i++) last = await W.default.fetch(req('api/v1/forecast?latitude=1&longitude=1&hourly=x', '9.9.9.9'), {}, E.ctx); } finally { Date.now = now0; }
  assert.equal(last.status, 429); const h = await (await W.default.fetch(new Request('https://a/wx/health'), {}, E.ctx)).json(); assert.equal(h.ok, true);
});
/* wx-app-trim 1.14.162 (δηλωμένη αλλαγή): η διεύθυνση του Worker μεταφέρθηκε από το pdyn.js στο v4/wxsrc.js (ένα σημείο για όλη την εφαρμογή)· ο έλεγχός της είναι στο wx-app-trim.test.mjs */
test('app: the site deploy does not include the wx Worker', () => {
  assert.ok(!SRC('wrangler.jsonc').includes('wx/worker.js'));
});
test('What’s new 1.14.161', () => {
  assert.match(SRC('v4/help.js'), /\['1\.14\.161',\[T\('Προετοιμασία \(δεν αλλάζει τίποτα ακόμα\)/);
});
