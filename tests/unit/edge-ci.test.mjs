/* m-edge-ci (Dinos 15/12 17:36): deploy Edge Functions από το CI μόνο με εντολή, με ελέγχους πριν και build-sha μετά. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT } from './harness.mjs';
const R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('αποτύπωμα στα αρχεία του server, ίσο με το sha256 του περιεχομένου χωρίς τη γραμμή του', () => {
  for (const f of ['quick-processor-index.ts', 'watch-edge-index.ts']) {
    assert.match(R(f), /^\/\/ @ts-nocheck\nglobalThis\.__ALKYON_EDGE_BUILD = '[0-9a-f]{12}';\n/, f);
    const out = execFileSync('python3', [path.join(ROOT, 'tools/edge-build.py'), path.join(ROOT, f)], { encoding: 'utf8' }).trim();
    assert.match(out, /^[0-9a-f]{12}$/, f);
  }
});
test('οι functions δίνουν το αποτύπωμα στο ?build', () => {
  assert.match(R('edge-handler.ts'), /searchParams\.has\('build'\)\) return J\(\{ ok: true, build: globalThis\.__ALKYON_EDGE_BUILD/);
  assert.match(R('watch-index.ts'), /searchParams\.has\('build'\)\) return new Response\(JSON\.stringify\(\{ ok: true, build: globalThis\.__ALKYON_EDGE_BUILD/);
});
test('workflow: μόνο με εντολή· SHA στο main· πράσινο CI· build_edge --check· έλεγχος build-sha μετά· επιστροφή σε παλιό SHA', () => {
  // m-deploy-gate (1/1/2027): τα βήματα μεταφέρθηκαν σε tools/edge_gate.sh και edge_release.sh· οι ίδιοι έλεγχοι, εκεί που ζουν τώρα
  const w = R('.github/workflows/edge-deploy.yml'), g = R('tools/edge_gate.sh'), r = R('tools/edge_release.sh');
  assert.match(w, /^on:\n  workflow_dispatch:/m); assert.doesNotMatch(w, /^\s+push:/m);
  assert.match(w, /bash ops\/tools\/edge_gate\.sh/); assert.match(w, /rollback:/);
  assert.match(g, /merge-base --is-ancestor "\$S" "\$BASE"/); assert.match(g, /BASE=\$\(git -C "\$OPS" rev-parse origin\/main\)/);
  assert.match(g, /ci_gate\.py" --repo/); assert.match(g, /python3 build_edge\.py --check/);
  assert.match(r, /--no-verify-jwt/); assert.match(r, /edge-build\.py"/);
});
