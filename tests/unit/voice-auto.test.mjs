/* voice-auto (1.14.186, Κ1.19, Dinos 7/12 11:42): Worker /wx/stt (φωνητική σημείωση → κείμενο) με ψεύτικο Workers AI. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const W = await import(path.join(ROOT, 'cloudflare/wx/worker.js'));
const ctx = { waitUntil() {} };
const post = (body, ip = '5.5.5.5', q = '?lang=el') => new Request('https://alkyonfishing.com/wx/stt' + q, { method: 'POST', body, headers: { 'cf-connecting-ip': ip, 'Content-Type': 'audio/webm' } });
test('stt: audio → Whisper (base64, language) → {text}; nothing stored, no-store', async () => {
  let got = null; const env = { AI: { run: async (m, inp) => { got = { m, inp }; return { text: '  συναγρίδα τρία κιλά  ' }; } } };
  const r = await W.default.fetch(post(new Uint8Array([1, 2, 3])), env, ctx);
  assert.equal(r.status, 200); assert.deepEqual(await r.json(), { text: 'συναγρίδα τρία κιλά' });
  assert.equal(r.headers.get('Cache-Control'), 'no-store'); assert.equal(r.headers.get('Access-Control-Allow-Origin'), '*');
  assert.equal(got.m, W.STT_MODEL); assert.equal(got.inp.audio, Buffer.from([1, 2, 3]).toString('base64')); assert.equal(got.inp.language, 'el');
  const r2 = await W.default.fetch(post(new Uint8Array([9]), '5.5.5.6', '?lang=xx'), env, ctx); assert.equal(r2.status, 200); assert.equal(got.inp.language, undefined);
});
test('stt: GET → 405 · no AI binding → 503 · empty / > 1 MB → 413 · AI error → 502 · 20/min per IP', async () => {
  const env = { AI: { run: async () => ({ text: 'x' }) } };
  assert.equal((await W.default.fetch(new Request('https://a/wx/stt'), env, ctx)).status, 405);
  assert.equal((await W.default.fetch(post(new Uint8Array([1]), '6.6.6.1'), {}, ctx)).status, 503);
  assert.equal((await W.default.fetch(post(new Uint8Array(0), '6.6.6.2'), env, ctx)).status, 413);
  assert.equal((await W.default.fetch(post(new Uint8Array(W.STT_MAX + 1), '6.6.6.3'), env, ctx)).status, 413);
  assert.equal((await W.default.fetch(post(new Uint8Array([1]), '6.6.6.4'), { AI: { run: async () => { throw new Error('x'); } } }, ctx)).status, 502);
  let last; for (let i = 0; i < 21; i++) last = await W.default.fetch(post(new Uint8Array([1]), '7.7.7.7'), env, ctx); assert.equal(last.status, 429);
  const pre = await W.default.fetch(new Request('https://a/wx/stt', { method: 'OPTIONS' }), env, ctx);
  assert.equal(pre.status, 204); assert.match(pre.headers.get('Access-Control-Allow-Methods'), /POST/); assert.match(pre.headers.get('Access-Control-Allow-Headers'), /Content-Type/);
});
test('b64: large buffers in chunks = Buffer base64', () => {
  const a = new Uint8Array(200000).map((_, i) => i * 7 % 256); assert.equal(W.b64(a.buffer), Buffer.from(a).toString('base64'));
});
test('wrangler.toml: AI binding; worker never logs', () => {
  const t = fs.readFileSync(path.join(ROOT, 'cloudflare/wx/wrangler.toml'), 'utf8'); assert.match(t, /\[ai\]\s*\nbinding = "AI"/);
  assert.ok(!/console\.(log|error|warn)\(/.test(fs.readFileSync(path.join(ROOT, 'cloudflare/wx/worker.js'), 'utf8')));
});
