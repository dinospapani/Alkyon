// m-deploy-gate (1/1/2027): deploy του server μόνο με ΠΛΗΡΕΣ πράσινο CI στο ίδιο ακριβώς SHA. Η πύλη τρέχει ολόκληρη, με ψεύτικο gh.
import test from 'node:test'; import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import path from 'node:path'; import fs from 'node:fs'; import os from 'node:os'; import crypto from 'node:crypto';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SHA = 'a'.repeat(40), OLD = 'b'.repeat(40), REPO = 'dinospapani/Alkyon', ago = (h) => new Date(Date.now() - h * 36e5).toISOString().replace(/\.\d+Z/, 'Z');
const run = (o = {}) => ({ id: 1, run_number: 10, head_branch: 'main', head_sha: SHA, path: '.github/workflows/tests.yml', head_repository: { full_name: REPO }, status: 'completed', conclusion: 'success', run_attempt: 1, run_started_at: ago(1), ...o });
const proof = (o = {}) => ({ id: 5, name: `full-ci-${SHA}-a1`, expired: false, workflow_run: { id: 1, head_sha: SHA }, ...o });
const job = (name, conclusion = 'success') => ({ name, status: 'completed', conclusion });
const JOBS8 = [job('fast'), ...Array.from({ length: 8 }, (_, i) => job(`browser (${i})`)), job('complete')], JOBS = JOBS8;
const body = (o = {}) => ({ v: 1, sha: SHA, repo: REPO, run: 1, attempt: 1, mode: 'full', shards: 8, shard_files: 8, sections: 508, ran: 508, ok: 4483, fail: 0, ...o });
// ψεύτικο gh: runs / artifacts / jobs με σελίδες, zip για κάθε artifact id, environment
const FAKE = `#!/usr/bin/env python3
import sys,json,re,io,zipfile,os
D=os.path.dirname(os.path.abspath(__file__)); d=json.load(open(D+'/d.json')); u=sys.argv[2]; open(D+'/log','a').write(u+'\\n')
if d.get('raw'):
    if d['raw'].get('rc'): sys.stderr.write('HTTP 500'); sys.exit(d['raw']['rc'])
    print(d['raw']['out']); sys.exit(0)
m=re.search(r'artifacts/(\\d+)/zip$',u)
if m:
    z=d['zips'].get(m[1])
    if z is None: sys.exit(1)
    b=io.BytesIO(); f=zipfile.ZipFile(b,'w')
    for n,t in z: f.writestr(n,t)
    f.close(); sys.stdout.buffer.write(b.getvalue()); sys.exit(0)
def out(k,l):
    p=int(re.search(r'[?&]page=(\\d+)',u)[1]); n=d['size']; print(json.dumps({'total_count':len(l),k:l[(p-1)*n:p*n]}))
m=re.search(r'runs/(\\d+)/(artifacts|jobs)',u)
if m: out(m[2],(d['jobs'] if m[2]=='jobs' else d['arts']).get(m[1],[]))
elif '/workflows/tests.yml/runs' in u: out('workflow_runs',d['runs'])
elif 'artifacts?name=' in u: out('artifacts',d.get('led',[]))
elif 'deployment-branch-policies' in u: out('branch_policies',d.get('pol',[]))
elif '/environments/' in u:
    if not d.get('env'): sys.stderr.write('HTTP 404'); sys.exit(1)
    print(json.dumps(d['env']))
elif re.search(r'actions/runs/\\d+$',u): print(json.dumps(d['druns'][u.rsplit('/',1)[1]]))
else: sys.exit(9)
`;
const fake = (o) => { const D = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-')); fs.writeFileSync(path.join(D, 'd.json'), JSON.stringify({ size: 100, ...o })); fs.writeFileSync(path.join(D, 'gh'), FAKE, { mode: 0o755 }); return D; };
const out = (D, r) => ({ ok: r.status === 0, rc: r.status, out: r.stdout + r.stderr, log: fs.existsSync(path.join(D, 'log')) ? fs.readFileSync(path.join(D, 'log'), 'utf8') : '' });
const gate = ({ runs = [run()], arts = { 1: [proof()] }, jobs = { 1: JOBS }, sha = SHA, raw = null, size = 100, zips = { 5: [['full-ci.json', JSON.stringify(body())]] } } = {}) => {
  const D = fake({ runs, arts, jobs, raw, size, zips });
  return out(D, spawnSync('python3', ['-I', path.join(ROOT, 'tools/ci_gate.py'), '--repo', REPO, '--sha', sha], { encoding: 'utf8', env: { ...process.env, PATH: D + ':' + process.env.PATH } }));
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
  no({ runs: [run({ run_attempt: 2 })] }, /παλιότερη προσπάθεια/); assert.ok(gate({ runs: [run({ run_attempt: 2 })], arts: { 1: [proof({ id: 4 }), proof({ name: `full-ci-${SHA}-a2` })] }, zips: { 5: [['full-ci.json', JSON.stringify(body({ attempt: 2 }))]] } }).ok);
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
  for (const n of JOBS.map((j) => j.name)) no({ jobs: { 1: JOBS.filter((j) => j.name !== n) } }, /δεν είναι ακριβώς/, n);
  no({ jobs: { 1: [...JOBS, job('browser (8)')] } }, /δεν είναι ακριβώς/); no({ jobs: { 1: [...JOBS, job('browser (1)')] } }, /δεν είναι ακριβώς/); no({ jobs: { 1: [...JOBS, job('άλλο')] } }, /δεν είναι ακριβώς/);
  no({ jobs: { 1: [] } }, /δεν είναι ακριβώς/);
  no({ jobs: { 1: JOBS.map((j) => (j.name === 'browser (1)' ? job(j.name, 'failure') : j)) } }, /δεν πέρασαν: browser \(1\)/);
  no({ jobs: { 1: JOBS.map((j) => (j.name === 'browser (0)' ? { ...j, status: 'in_progress', conclusion: null } : j)) } }, /δεν πέρασαν: browser \(0\)/);
});
test('σφάλμα ή χαλασμένη απάντηση του GitHub, λάθος SHA → άρνηση, ποτέ πέρασμα', () => {
  no({ raw: { rc: 1 } }, /δεν μπόρεσε να ελέγξει/); for (const out of ['', 'x', '{}', '{"total_count":5,"workflow_runs":[]}']) no({ raw: { out } }, /δεν μπόρεσε να ελέγξει/, out);
  for (const s of ['', 'main', SHA.slice(0, 7), SHA + '0', SHA.toUpperCase()]) no({ sha: s }, /40 χαρακτήρες/, s);
});
test('διαβάζει όλες τις σελίδες (η απόδειξη στην τελευταία)', () => {
  const r = gate({ arts: { 1: [...Array.from({ length: 24 }, (_, i) => ({ ...proof(), name: 'shard-' + i })), proof()] }, size: 10 }); assert.equal(r.rc, 0, r.out); assert.match(r.log, /artifacts\?per_page=100&page=3/);
});
test('ΠΕΡΙΕΧΟΜΕΝΟ της απόδειξης: κάθε λάθος πεδίο, λάθος αρχείο ή χαλασμένο zip → άρνηση', () => {
  const bad = (o) => no({ zips: { 5: [['full-ci.json', JSON.stringify(body(o))]] } }, /η απόδειξη δεν ταιριάζει/, JSON.stringify(o));
  for (const o of [{ v: 2 }, { sha: OLD }, { repo: 'x/y' }, { run: 2 }, { attempt: 2 }, { mode: 'partial' }, { mode: undefined }, { shards: 7 }, { shards: 16, shard_files: 16 }, { shard_files: 7 }, { ran: 507 }, { sections: 0, ran: 0 }, { ok: 0 }, { fail: 1 }, { ok: '4483' }, { fail: false }, { fail: undefined }]) bad(o);
  no({ zips: {} }, /δεν μπόρεσε/); no({ zips: { 5: [['x.json', JSON.stringify(body())]] } }, /απρόσμενο/); no({ zips: { 5: [['full-ci.json', JSON.stringify(body())], ['b', '']] } }, /απρόσμενο/); no({ zips: { 5: [['full-ci.json', '[]']] } }, /δεν ταιριάζει|δεν μπόρεσε/); no({ zips: { 5: [['full-ci.json', 'x']] } }, /δεν μπόρεσε/);
  no({ arts: { 1: [proof(), proof({ id: 6 })] } }, /διπλή/);
});
test('ακριβώς 8 ή 12 browser jobs, όσα γράφει η απόδειξη', () => {
  const J = (n) => [job('fast'), ...Array.from({ length: n }, (_, i) => job(`browser (${i})`)), job('complete')], z = (n) => ({ 5: [['full-ci.json', JSON.stringify(body({ shards: n, shard_files: n }))]] });
  assert.ok(gate({ jobs: { 1: J(12) }, zips: z(12) }).ok); no({ jobs: { 1: J(8) }, zips: z(12) }, /browser 0–11/); no({ jobs: { 1: J(12) }, zips: z(8) }, /browser 0–7/); no({ jobs: { 1: J(11) }, zips: z(12) }, /δεν είναι ακριβώς/);
  const I = fs.readFileSync(path.join(ROOT, 'tools/impact.py'), 'utf8'), n = +(I.match(/^FULL_SHARDS = (\d+)/m) || I.match(/n = (\d+) if mode == 'full'/))[1];
  const S = JSON.parse('[' + fs.readFileSync(path.join(ROOT, 'tools/ci_gate.py'), 'utf8').match(/^SHARDS = \(([^)]*)\)/m)[1] + ']'); assert.deepEqual(S, [8, 12]); assert.ok(S.includes(n), 'το πλήρες CI τρέχει σε ' + n);
});
test('η απόδειξη γράφεται από το complete και ελέγχει τον εαυτό της', () => {
  const D = fs.mkdtempSync(path.join(os.tmpdir(), 'wp-')), c = path.join(D, 'c.json'), o = path.join(D, 'o.json');
  const w = (x, n = '8') => { fs.writeFileSync(c, JSON.stringify({ mode: 'full', sections: 508, ran: 508, ok: 4483, fail: 0, shard_files: 8, ...x })); fs.rmSync(o, { force: true }); return spawnSync('python3', [path.join(ROOT, 'tools/ci_gate.py'), '--write-proof', o, '--counts', c, '--shards', n], { encoding: 'utf8', env: { ...process.env, GITHUB_SHA: SHA, GITHUB_REPOSITORY: REPO, GITHUB_RUN_ID: '1', GITHUB_RUN_ATTEMPT: '1' } }).status; };
  assert.equal(w({}), 0); const P = fs.readFileSync(o, 'utf8'); assert.deepEqual(JSON.parse(P), body()); assert.ok(gate({ zips: { 5: [['full-ci.json', P]] } }).ok);
  for (const [x, n] of [[{ mode: 'partial' }], [{ fail: 1 }], [{ ran: 1 }], [{ shard_files: 7 }], [{}, '12'], [{}, '']]) { assert.equal(w(x, n), 1); assert.ok(!fs.existsSync(o)); }
});

// ---- ολόκληρη η πύλη (edge_gate.sh) σε προσωρινό git repo, με τα πραγματικά εργαλεία
const git = (d, ...a) => { const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: d, encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
const ENVOK = { name: 'edge-prod', deployment_branch_policy: { protected_branches: false, custom_branch_policies: true } }, MAIN = [{ name: 'main', type: 'branch' }];
const ts = (x) => { const raw = `// @ts-nocheck\n${x}\n`, h = crypto.createHash('sha256').update(raw).digest('hex').slice(0, 12); return [`// @ts-nocheck\nglobalThis.__ALKYON_EDGE_BUILD = '${h}';\n${x}\n`, h]; };
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'edge-')), ops = path.join(W, 'seed'); fs.mkdirSync(path.join(ops, 'tools'), { recursive: true });
for (const f of ['ci_gate.py', 'edge_guard.py', 'edge_gate.sh', 'edge_release.sh', 'edge-build.py']) fs.copyFileSync(path.join(ROOT, 'tools', f), path.join(ops, 'tools', f));
fs.writeFileSync(path.join(ops, 'build_edge.py'), 'print("OK")\n'); const H = {}, C = {};
git(ops, 'init', '-q', '-b', 'main');
for (const v of ['a', 'b', 'c']) { H[v] = {}; for (const [fn, f] of [['quick-processor', 'quick-processor-index.ts'], ['watch', 'watch-edge-index.ts'], ['vf-collect', 'vf-collect-index.ts']]) { const [t, h] = ts(v + fn); fs.writeFileSync(path.join(ops, f), t); H[v][fn] = h; }
  fs.writeFileSync(path.join(ops, 'tools/edge-known-good.json'), JSON.stringify(v === 'a' ? { known: [], blocked: [] } : { known: [{ fn: 'quick-processor', sha: C.a, build: H.a['quick-processor'], run: 7, date: '2026-12-25', until: '2099-01-01' }], blocked: [] }));
  git(ops, 'add', '-A'); git(ops, 'commit', '-qm', v); C[v] = git(ops, 'rev-parse', 'HEAD'); }
git(ops, 'checkout', '-q', '-b', 'side'); fs.writeFileSync(path.join(ops, 'x'), ''); git(ops, 'add', '-A'); git(ops, 'commit', '-qm', 'side'); C.side = git(ops, 'rev-parse', 'HEAD'); git(ops, 'checkout', '-q', 'main');
let N = 0;
const full = (e = {}, g = {}, known = null) => {
  const ws = path.join(W, 'w' + N++); fs.mkdirSync(ws); git(W, 'clone', '-q', ops, path.join(ws, 'ops')); if (known) fs.writeFileSync(path.join(ws, 'ops/tools/edge-known-good.json'), JSON.stringify(known));
  const sha = e.INPUT_SHA || C.c, D = fake({ runs: [run({ head_sha: sha })], arts: { 1: [proof({ name: `full-ci-${sha}-a1`, workflow_run: { id: 1, head_sha: sha } })] }, jobs: { 1: JOBS }, zips: { 5: [['full-ci.json', JSON.stringify(body({ sha }))]], ...(g.zips || {}) }, env: ENVOK, pol: MAIN, ...g, ...(g.zips ? { zips: { 5: [['full-ci.json', JSON.stringify(body({ sha }))]], ...g.zips } } : {}) }), go = path.join(ws, 'out'); fs.writeFileSync(go, '');
  const r = spawnSync('bash', [path.join(ws, 'ops/tools/edge_gate.sh')], { cwd: ws, encoding: 'utf8', env: { ...process.env, PATH: D + ':' + process.env.PATH, GITHUB_WORKSPACE: ws, GITHUB_OUTPUT: go, GITHUB_REPOSITORY: REPO, GITHUB_REF: 'refs/heads/main', GITHUB_SHA: C.c, INPUT_SHA: '', TARGET: 'quick-processor', ROLLBACK: 'false', DRY_RUN: 'false', ...e } });
  return { ...out(D, r), sha: fs.readFileSync(go, 'utf8').trim(), ws };
};
const deny = (e, g, rx, k) => { const r = full(e, g, k); assert.notEqual(r.rc, 0, r.out); assert.equal(r.sha, '', 'δεν βγάζει SHA'); assert.match(r.out, rx); return r; };
test('πύλη ολόκληρη: main + πλήρες CI + environment μόνο main → περνά με το σωστό SHA', () => {
  const r = full(); assert.equal(r.rc, 0, r.out); assert.equal(r.sha, 'sha=' + C.c); assert.equal(full({ TARGET: 'both', INPUT_SHA: C.b }).sha, 'sha=' + C.b);
});
test('P0 πρόσβασης: από άλλο κλάδο ή tag ποτέ πραγματικό deploy· η δοκιμή επιτρέπεται', () => {
  for (const GITHUB_REF of ['refs/heads/side', 'refs/tags/main', 'refs/heads/main2', 'refs/pull/1/merge', '']) assert.equal(deny({ GITHUB_REF }, {}, /μόνο από το main/).log, '');
  assert.equal(full({ GITHUB_REF: 'refs/heads/side', GITHUB_SHA: C.side, DRY_RUN: 'true' }, { runs: [run({ head_sha: C.side })], arts: { 1: [proof({ name: `full-ci-${C.side}-a1`, workflow_run: { id: 1, head_sha: C.side } })] }, zips: { 5: [['full-ci.json', JSON.stringify(body({ sha: C.side }))]] } }).sha, 'sha=' + C.side);
  deny({ INPUT_SHA: C.side }, {}, /δεν είναι στο main/);
});
test('P0 πρόσβασης: environment λείπει, χωρίς περιορισμό, ή δέχεται και άλλους κλάδους → άρνηση', () => {
  deny({}, { env: null }, /404/); deny({}, { env: { name: 'edge-prod', deployment_branch_policy: null } }, /δεν περιορίζει/); deny({}, { env: { name: 'edge-prod', deployment_branch_policy: { protected_branches: true, custom_branch_policies: false } } }, /δεν περιορίζει/);
  for (const [p, c] of [[false, false], [true, true]]) deny({}, { env: { name: 'edge-prod', deployment_branch_policy: { protected_branches: p, custom_branch_policies: c } } }, /δεν περιορίζει/);
  for (const pol of [[], [{ name: '*', type: 'branch' }], [...MAIN, { name: 'm-*', type: 'branch' }], [{ name: 'main', type: 'tag' }]]) deny({}, { pol }, /μόνο το main/);
});
test('inputs: κώδικας μέσα στο sha ή στο target δεν εκτελείται ποτέ', () => {
  const f = path.join(W, 'pwned');
  for (const x of [`$(touch ${f})`, `"; touch ${f}; "`, '`touch ' + f + '`', C.c + '\n' + C.c, C.c + ' ', '--all', 'main', C.c.slice(0, 12)]) deny({ INPUT_SHA: x }, {}, /40 χαρακτήρες/);
  for (const TARGET of ['', 'x', `both; touch ${f}`, 'quick-processor ']) deny({ TARGET }, {}, /άγνωστη function/); deny({ ROLLBACK: 'maybe' }, {}, /ROLLBACK/); deny({ DRY_RUN: '' }, {}, /DRY_RUN/); assert.ok(!fs.existsSync(f));
});
test('P0 επιστροφή: μόνο σε έκδοση που αποδεδειγμένα ανέβηκε, για κάθε function που ζητάς', () => {
  const R = { ROLLBACK: 'true' }; let r = full({ ...R, INPUT_SHA: C.a }, { runs: [] }); assert.equal(r.rc, 0, r.out); assert.match(r.out, /run 7/);
  deny({ ...R, INPUT_SHA: C.b }, {}, /ΔΕΝ αποδεικνύεται/); deny({ ...R }, {}, /ΔΕΝ αποδεικνύεται/); deny({ ...R, INPUT_SHA: C.a, TARGET: 'watch' }, {}, /watch .*ΔΕΝ/); deny({ ...R, INPUT_SHA: C.a, TARGET: 'both' }, {}, /watch .*ΔΕΝ/);
  const k = (o, blocked = []) => ({ known: [{ fn: 'quick-processor', sha: C.a, build: H.a['quick-processor'], run: 7, date: 'x', until: '2099-01-01', ...o }], blocked });
  deny({ ...R, INPUT_SHA: C.a }, {}, /ΔΕΝ/, k({ build: '000000000000' })); deny({ ...R, INPUT_SHA: C.a }, {}, /ΔΕΝ/, k({ until: '2020-01-01' })); deny({ ...R, INPUT_SHA: C.a }, {}, /μπλοκαρισμένο.*βάση/, k({}, [{ sha: C.a, why: 'άλλη βάση' }]));
});
test('P0 επιστροφή: οι νέες αναβάσεις καταγράφονται μόνες τους· μόνο από επιτυχημένο edge-deploy του main', () => {
  const drun = (o = {}) => ({ id: 9, path: '.github/workflows/edge-deploy.yml', head_branch: 'main', event: 'workflow_dispatch', status: 'completed', conclusion: 'success', run_started_at: ago(50), head_repository: { full_name: REPO }, ...o });
  const g = (r, rec = {}, a = {}) => ({ led: [{ id: 77, name: 'edge-deployed-' + C.b, expired: false, workflow_run: { id: 9 }, ...a }], druns: { 9: drun(r) }, zips: { 77: [['edge-deployed.json', JSON.stringify({ v: 1, sha: C.b, run: 9, fns: { 'quick-processor': H.b['quick-processor'] }, ...rec })]] } }), E = { ROLLBACK: 'true', INPUT_SHA: C.b };
  const r = full(E, g()); assert.equal(r.rc, 0, r.out); assert.match(r.out, /run 9/);
  for (const o of [{ head_branch: 'm-x' }, { conclusion: 'failure' }, { status: 'in_progress' }, { path: '.github/workflows/tests.yml' }, { event: 'push' }, { head_repository: { full_name: 'x/y' } }]) deny(E, g(o), /ΔΕΝ/);
  for (const o of [{ sha: C.a }, { run: 8 }, { v: 0 }, { fns: {} }, { fns: { 'quick-processor': '000000000000' } }]) deny(E, g({}, o), /ΔΕΝ/); deny(E, g({}, {}, { expired: true }), /ΔΕΝ/); deny({ ...E, TARGET: 'both' }, g(), /watch .*ΔΕΝ/);
});
test('deploy: χωρίς κλειδί σταματά· η εγγραφή γράφει ό,τι πραγματικά τρέχει, και λάθος build → κόκκινο', () => {
  const r = full({ TARGET: 'both' }), B = path.join(r.ws, 'bin'); fs.mkdirSync(B); const sh = (n, b) => fs.writeFileSync(path.join(B, n), '#!/bin/bash\n' + b, { mode: 0o755 });
  sh('npx', `echo "$@" >> ${r.ws}/npx`); sh('curl', `case "$*" in *watch*) echo '{"build":"'$W'"}';; *) echo '{"build":"${H.c['quick-processor']}"}';; esac`);
  const rel = (a, e = {}) => spawnSync('bash', [path.join(r.ws, 'ops/tools/edge_release.sh'), ...a], { encoding: 'utf8', env: { ...process.env, PATH: B + ':' + process.env.PATH, GITHUB_WORKSPACE: r.ws, GITHUB_RUN_ID: '9', BASE_URL: 'http://x', PROJECT: 'p', EDGE_WAIT: '0', SUPABASE_ACCESS_TOKEN: '', W: H.c.watch, ...e } });
  assert.notEqual(rel(['deploy', 'both'], { SUPABASE_ACCESS_TOKEN: 't' }).status, 0, 'πριν από το prepare'); assert.equal(rel(['prepare', 'both']).status, 0); assert.match(rel(['deploy', 'both']).stdout, /EDGE_DEPLOY_TOKEN/); assert.ok(!fs.existsSync(path.join(r.ws, 'npx')));
  assert.equal(rel(['deploy', 'both'], { SUPABASE_ACCESS_TOKEN: 't' }).status, 0); assert.equal(fs.readFileSync(path.join(r.ws, 'npx'), 'utf8').trim().split('\n').length, 2); assert.doesNotMatch(fs.readFileSync(path.join(r.ws, 'npx'), 'utf8'), /vf-collect/);
  assert.equal(rel(['check', 'both', C.c]).status, 0); assert.equal(rel(['check', 'both', C.c], { W: 'zzz' }).status, 1); const o = path.join(r.ws, 'rec.json'); assert.equal(rel(['record', 'both', C.c, o]).status, 0); assert.deepEqual(JSON.parse(fs.readFileSync(o)), { v: 1, sha: C.c, run: 9, fns: { 'quick-processor': H.c['quick-processor'], watch: H.c.watch } });
});
test('tools/edge-known-good.json: έγκυρες εγγραφές, χωρίς διπλές', () => {
  const k = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/edge-known-good.json'), 'utf8')); assert.ok(Array.isArray(k.blocked));
  for (const x of k.known) { assert.match(x.sha, /^[0-9a-f]{40}$/); assert.match(x.build, /^[0-9a-f]{12}$/); assert.ok(['quick-processor', 'watch', 'vf-collect'].includes(x.fn)); assert.match(x.until, /^\d{4}-\d\d-\d\d$/); } assert.equal(new Set(k.known.map((x) => x.fn + x.sha)).size, k.known.length);
});
test('workflow edge-deploy: κλειδί μόνο στο βήμα Deploy, μόνο από το environment, κανένα ${{ inputs }} μέσα σε εντολές', () => {
  const e = fs.readFileSync(path.join(ROOT, '.github/workflows/edge-deploy.yml'), 'utf8'), y = e.slice(e.indexOf('\njobs:')), g = y.slice(0, y.indexOf('\n  deploy:')), d = y.slice(y.indexOf('\n  deploy:'));
  assert.doesNotMatch(g, /secrets\.|environment:/); assert.match(d, /needs: gate\n    if: \$\{\{ !inputs\.dry_run && github\.ref == 'refs\/heads\/main' \}\}/); assert.match(d, /\n    environment: edge-prod\n/); assert.equal((e.match(/secrets\./g) || []).length, 1); assert.match(d, /- name: Deploy\n        env:\n          SUPABASE_ACCESS_TOKEN: \$\{\{ secrets\.EDGE_DEPLOY_TOKEN \}\}/);
  for (const m of y.matchAll(/\n( *)(?:- )?run: (\|\n(?:\1  .*\n|\1    .*\n)*|.*\n)/g)) assert.doesNotMatch(m[2], /\$\{\{/, m[2]); assert.ok(d.indexOf('edge_gate.sh') < d.indexOf('secrets.')); assert.equal((y.match(/edge_gate\.sh/g) || []).length, 2);
  assert.ok(d.indexOf('edge_release.sh check') < d.indexOf('edge_release.sh record') && d.indexOf('edge_release.sh record') < d.indexOf('name: edge-deployed-')); assert.doesNotMatch(e, /continue-on-error|always\(\)|\n  push:/); assert.match(e, /\npermissions:\n  contents: read\n  actions: read\n/);
  const wf = fs.readdirSync(path.join(ROOT, '.github/workflows')).filter((f) => /SUPABASE_ACCESS_TOKEN|EDGE_DEPLOY_TOKEN/.test(fs.readFileSync(path.join(ROOT, '.github/workflows', f), 'utf8'))); assert.deepEqual(wf, ['edge-deploy.yml']);
});
test('tests.yml: η απόδειξη ανεβαίνει τελευταία, μόνο σε πλήρες και μετά από «όλα πέρασαν»', () => {
  const y = fs.readFileSync(path.join(ROOT, '.github/workflows/tests.yml'), 'utf8');
  const c = y.slice(y.indexOf('\n  complete:')), up = c.indexOf('name: full-ci-${{ github.sha }}-a${{ github.run_attempt }}');
  assert.ok(up > c.indexOf('name: Όλα τα jobs πέρασαν') && c.indexOf('name: Όλα τα jobs πέρασαν') > c.indexOf('shard.py --verify')); assert.equal(c.indexOf('- name:', up), -1); assert.equal(c.indexOf('- uses:', up), -1);
  assert.equal((y.match(/name: full-ci-/g) || []).length, 1); assert.equal((c.match(/if: success\(\) && needs\.fast\.outputs\.mode == 'full'/g) || []).length, 2); assert.doesNotMatch(c.slice(c.indexOf('verify')), /continue-on-error[\s\S]*Απόδειξη πλήρους CI[\s\S]*continue-on-error/);
});
