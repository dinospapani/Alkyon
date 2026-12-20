// m-ci-speed-c (Dinos 19/12, σημείο 5): απόφαση πλήρους/μερικού CI (tools/impact.py). Το μερικό είναι μόνο για γρήγορη ματιά στα branches.
import test from 'node:test'; import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import path from 'node:path';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const decide = (files, map, opt = {}) => JSON.parse(execFileSync('python3', ['-c', `import sys,json; sys.path.insert(0, ${JSON.stringify(path.join(ROOT, 'tools'))}); import impact as I
r=I.decide(json.loads(${JSON.stringify(JSON.stringify(files))}), json.loads(${JSON.stringify(JSON.stringify(map))}), ${JSON.stringify(opt.msg || '')}, ${JSON.stringify(opt.event || 'push')}, ${JSON.stringify(opt.ref || 'refs/heads/x')})
print(json.dumps([r[0], r[2]]))`], { encoding: 'utf8' }).trim().split('\n').pop());
const MAP = { v: 1, core: ['v4/core.js', 'v4/map-view.js'], files: { 'v4/tackle-view.js': ['tackle A', 'tackle B'], 'v4/plan.js': ['m-plan-a'] } };
test('main, Run workflow και [full-ci] → πάντα πλήρες', () => {
  assert.equal(decide(['v4/tackle-view.js'], MAP, { ref: 'refs/heads/main' })[0], 'full');
  assert.equal(decide(['v4/tackle-view.js'], MAP, { event: 'workflow_dispatch' })[0], 'full');
  assert.equal(decide(['v4/tackle-view.js'], MAP, { msg: 'x [full-ci]' })[0], 'full');
});
test('κοινό αρχείο, core, άγνωστο αρχείο, χωρίς χάρτη, χωρίς αλλαγές → πλήρες (ποτέ λιγότερο από ό,τι χρειάζεται)', () => {
  for (const f of ['tests/run.py', '.github/workflows/tests.yml', 'v4/app.css', 'v4/help.js', 'i18n-en.js', 'v4/store.js', 'v4/map-view.js', 'v4/new-file.js', 'forecast.js'])
    assert.equal(decide([f], MAP)[0], 'full', f);
  assert.equal(decide(['v4/tackle-view.js'], null)[0], 'full');
  assert.equal(decide([], MAP)[0], 'full');
  assert.equal(decide(['v4/tackle-view.js', 'v4/new-file.js'], MAP)[0], 'full');
});
test('αρχεία του χάρτη → μόνο οι ενότητές τους (+ syntax)· αρχεία εκτός browser → μόνο syntax', () => {
  assert.deepEqual(decide(['v4/tackle-view.js', 'v4/plan.js'], MAP), ['partial', ['m-plan-a', 'syntax', 'tackle A', 'tackle B']]);
  assert.deepEqual(decide(['tests/unit/x.test.mjs', 'docs/a.md', 'sql/x.sql'], MAP), ['partial', ['syntax']]);
});
