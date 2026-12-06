/* wx-deploy (6/12/2026, εντολή Dinos 17:26 «Ανέβασμα Worker»): workflow ΜΟΝΟ με το χέρι, KV για την προθέρμανση, έλεγχος /wx/health. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
test('deploy workflow: manual only, Worker tests first, health check; website untouched', () => {
  const Y = SRC('.github/workflows/wx-deploy.yml'); const on = Y.slice(Y.indexOf('\non:'), Y.indexOf('\nconcurrency:'));
  assert.match(on, /workflow_dispatch/); assert.ok(!/push|pull_request|schedule|workflow_run/.test(on));
  assert.match(Y, /node --test tests\/unit\/wx-worker\.test\.mjs tests\/unit\/wx-grid\.test\.mjs tests\/unit\/s2-model\.test\.mjs/); assert.match(Y, /working-directory: cloudflare\/wx/); assert.match(Y, /alkyonfishing\.com\/wx\/health/);
  assert.ok(!SRC('wrangler.jsonc').includes('wx/'));
});
test('wrangler: KV WXHOT bound, route only /wx/*', () => {
  const T = SRC('cloudflare/wx/wrangler.toml'); assert.match(T, /\[\[kv_namespaces\]\]\nbinding = "WXHOT"\nid = "[0-9a-f]{32}"/); assert.match(T, /pattern = "alkyonfishing\.com\/wx\/\*"/);
});
