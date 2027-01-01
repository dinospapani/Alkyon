// m-deploy-gate (1/1/2027): deploy του server μόνο με ΠΛΗΡΕΣ πράσινο CI στο ίδιο ακριβώς SHA. Η πύλη τρέχει ολόκληρη, με ψεύτικο gh.
import test from 'node:test'; import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import path from 'node:path'; import fs from 'node:fs'; import os from 'node:os';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SHA = 'a'.repeat(40), OLD = 'b'.repeat(40), REPO = 'dinospapani/Alkyon', ago = (h) => new Date(Date.now() - h * 36e5).toISOString().replace(/\.\d+Z/, 'Z');
const run = (o = {}) => ({ id: 1, run_number: 10, head_branch: 'main', head_sha: SHA, path: '.github/workflows/tests.yml', head_repository: { full_name: REPO }, status: 'completed', conclusion: 'success', run_attempt: 1, run_started_at: ago(1), ...o });
const proof = (o = {}) => ({ name: `full-ci-${SHA}-a1`, expired: false, workflow_run: { id: 1, head_sha: SHA }, ...o });
const job = (name, conclusion = 'success') => ({ name, status: 'completed', conclusion });
const JOBS = [job('fast'), job('browser (0)'), job('browser (1)'), job('complete')];
const gate = ({ runs = [run()], arts = { 1: [proof()] }, jobs = { 1: JOBS }, sha = SHA, raw = null, size = 100 } = {}) => {
  const D = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-'));
  fs.writeFileSync(path.join(D, 'd.json'), JSON.stringify({ runs, arts, jobs, raw, size }));
  fs.writeFileSync(path.join(D, 'gh'), `#!${process.execPath}
const d=JSON.parse(require('fs').readFileSync(${JSON.stringify(path.join(D, 'd.json'))})); const u=process.argv[3]; require('fs').appendFileSync(${JSON.stringify(path.join(D, 'log'))},u+'\\n');
if(d.raw){ if(d.raw.rc){ console.error('HTTP 500'); process.exit(d.raw.rc);} console.log(d.raw.out); process.exit(0); }
const p=+u.match(/[?&]page=(\\d+)/)[1]; let k,l; const m=u.match(/runs\\/(\\d+)\\/(artifacts|jobs)/);
if(m){ k=m[2]; l=(m[2]==='jobs'?d.jobs:d.arts)[m[1]]||[]; } else { k='workflow_runs'; l=d.runs; }
console.log(JSON.stringify({total_count:l.length,[k]:l.slice((p-1)*d.size,p*d.size)}));`, { mode: 0o755 });
  const r = spawnSync('python3', ['-I', path.join(ROOT, 'tools/ci_gate.py'), '--repo', REPO, '--sha', sha], { encoding: 'utf8', env: { ...process.env, PATH: D + ':' + process.env.PATH } });
  return { ok: r.status === 0, rc: r.status, out: r.stdout + r.stderr, log: fs.existsSync(path.join(D, 'log')) ? fs.readFileSync(path.join(D, 'log'), 'utf8') : '' };
};
const no = (o, rx, m) => { const r = gate(o); assert.equal(r.rc, 1, (m || '') + r.out); assert.match(r.out, /::error::Κανένα deploy/); if (rx) assert.match(r.out, rx); };

test('δέχεται: πλήρες πράσινο στο ίδιο SHA, και ρωτά το GitHub για αυτό το SHA', () => {
  const r = gate(); assert.equal(r.rc, 0, r.out); assert.match(r.out, /✅/); assert.match(r.log, new RegExp(`workflows/tests\\.yml/runs\\?head_sha=${SHA}&`));
});
test('απορρίπτει ΜΕΡΙΚΟ: πράσινο run χωρίς απόδειξη πλήρους', () => {
  no({ arts: {} }, /μερικό/); no({ arts: { 1: [{ ...proof(), name: 'shard-times' }, { ...proof(), name: 'impact-map' }] } }, /μερικό/);
});
test('απορρίπτει ΑΝΥΠΑΡΚΤΟ: κανένα run για το SHA', () => no({ runs: [] }, /δεν υπάρχει «Alkyon tests»/));
test('απορρίπτει ΑΠΟΤΥΧΗΜΕΝΟ, ακυρωμένο, με λήξη χρόνου ή ατέλειωτο, ακόμη και αν υπάρχει απόδειξη', () => {
  for (const c of ['failure', 'cancelled', 'timed_out', 'startup_failure', 'action_required', 'skipped', 'stale', null]) no({ runs: [run({ conclusion: c })] }, /δεν είναι πράσινο/, c);
  for (const s of ['in_progress', 'queued', 'waiting']) no({ runs: [run({ status: s, conclusion: null })] }, /δεν τελείωσε/, s);
});
test('απορρίπτει ΠΑΛΙΟ: άλλο SHA, πάνω από 7 μέρες, παλιότερη προσπάθεια, ληγμένη απόδειξη', () => {
  no({ runs: [run({ head_sha: OLD })], arts: { 1: [proof({ name: `full-ci-${OLD}-a1`, workflow_run: { id: 1, head_sha: OLD } })] } }, /δεν υπάρχει «Alkyon tests»/);
  no({ runs: [run({ run_started_at: ago(24 * 7 + 1) })] }, /παλιό/); assert.ok(gate({ runs: [run({ run_started_at: ago(24 * 7 - 1) })] }).ok);
  no({ runs: [run({ run_attempt: 2 })] }, /παλιότερη προσπάθεια/); assert.ok(gate({ runs: [run({ run_attempt: 2 })], arts: { 1: [proof(), proof({ name: `full-ci-${SHA}-a2` })] } }).ok);
  no({ arts: { 1: [proof({ expired: true })] } }, /έληξε/);
});
test('απορρίπτει απόδειξη άλλου run ή άλλου SHA, άλλο workflow, άλλο repo', () => {
  no({ arts: { 1: [proof({ workflow_run: { id: 2, head_sha: SHA } })] } }); no({ arts: { 1: [proof({ workflow_run: { id: 1, head_sha: OLD } })] } });
  no({ arts: { 1: [proof({ name: `full-ci-${OLD}-a1` })] } }); no({ runs: [run({ path: '.github/workflows/x.yml' })] }, /άλλο workflow/);
  no({ runs: [run({ head_repository: { full_name: 'x/Alkyon' } })] }, /άλλο repo/); no({ runs: [run({ head_repository: null })] }, /άλλο repo/);
});
test('νεότερη αποτυχία στο ίδιο SHA ακυρώνει παλιότερο πλήρες πράσινο· νεότερο μερικό, ακυρωμένο ή σε εξέλιξη όχι', () => {
  const two = (o) => ({ runs: [run({ run_started_at: ago(3) }), run({ id: 2, run_number: 11, run_started_at: ago(1), ...o })], jobs: { 1: JOBS, 2: JOBS } });
  no(two({ conclusion: 'failure' }), /δεν μετρά παλιότερο πράσινο/); no(two({ conclusion: 'timed_out' }), /δεν μετρά παλιότερο πράσινο/);
  for (const o of [{}, { conclusion: 'cancelled' }, { status: 'in_progress', conclusion: null }]) assert.ok(gate(two(o)).ok, JSON.stringify(o));
  assert.ok(gate({ runs: [run({ run_started_at: ago(1) }), run({ id: 2, run_started_at: ago(3), conclusion: 'failure' })] }).ok, 'παλιότερη αποτυχία, μετά πλήρες πράσινο');
});
test('απορρίπτει αν λείπει ή απέτυχε έστω ένα job, κι ας γράφει το run «success»', () => {
  for (const n of ['fast', 'complete']) no({ jobs: { 1: JOBS.filter((j) => j.name !== n) } }, /λείπουν jobs/, n);
  no({ jobs: { 1: [job('fast'), job('complete')] } }, /λείπουν jobs/); no({ jobs: { 1: [] } }, /λείπουν jobs/);
  no({ jobs: { 1: [job('fast'), job('browser (0)'), job('browser (1)', 'failure'), job('complete')] } }, /browser \(1\)/);
  no({ jobs: { 1: [job('fast'), { name: 'browser (0)', status: 'in_progress', conclusion: null }, job('complete')] } }, /browser \(0\)/);
});
test('σφάλμα ή χαλασμένη απάντηση του GitHub, λάθος SHA → άρνηση, ποτέ πέρασμα', () => {
  no({ raw: { rc: 1 } }, /δεν μπόρεσε να ελέγξει/); for (const out of ['', 'x', '{}', '{"total_count":5,"workflow_runs":[]}']) no({ raw: { out } }, /δεν μπόρεσε να ελέγξει/, out);
  for (const s of ['', 'main', SHA.slice(0, 7), SHA + '0', SHA.toUpperCase()]) no({ sha: s }, /40 χαρακτήρες/, s);
});
test('διαβάζει όλες τις σελίδες (η απόδειξη στην τελευταία)', () => {
  const r = gate({ arts: { 1: [...Array.from({ length: 24 }, (_, i) => ({ ...proof(), name: 'shard-' + i })), proof()] }, size: 10 }); assert.equal(r.rc, 0, r.out); assert.match(r.log, /artifacts\?per_page=100&page=3/);
});
test('workflows: η απόδειξη ανεβαίνει τελευταία, μόνο σε πλήρες και μετά από «όλα πέρασαν»· το deploy τρέχει την πύλη πριν από κάθε βήμα του server', () => {
  const y = fs.readFileSync(path.join(ROOT, '.github/workflows/tests.yml'), 'utf8'), e = fs.readFileSync(path.join(ROOT, '.github/workflows/edge-deploy.yml'), 'utf8');
  const c = y.slice(y.indexOf('\n  complete:')), up = c.indexOf('name: full-ci-${{ github.sha }}-a${{ github.run_attempt }}');
  assert.ok(up > c.indexOf('name: Όλα τα jobs πέρασαν') && c.indexOf('name: Όλα τα jobs πέρασαν') > c.indexOf('shard.py --verify')); assert.equal(c.indexOf('- name:', up), -1); assert.equal(c.indexOf('- uses:', up), -1);
  assert.equal((y.match(/name: full-ci-/g) || []).length, 1); assert.equal((c.match(/if: success\(\) && needs\.fast\.outputs\.mode == 'full'/g) || []).length, 2); assert.doesNotMatch(c.slice(c.indexOf('verify')), /continue-on-error[\s\S]*Απόδειξη πλήρους CI[\s\S]*continue-on-error/);
  const g = e.indexOf('ci_gate.py" --repo'); assert.ok(g > 0 && g < e.indexOf('- name: Deploy')); assert.match(e, /git show "\$GITHUB_SHA:tools\/ci_gate\.py"/); assert.match(e, /if: \$\{\{ !inputs\.rollback \}\}\n        run: \|\n.*\n          git show/); assert.doesNotMatch(e, /continue-on-error/); assert.match(e, /actions: read/);
});
