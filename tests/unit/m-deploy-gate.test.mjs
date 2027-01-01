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
// ψεύτικη βάση (curl): db = { πίνακας: [στήλες] }· 42501 = υπάρχει αλλά δεν επιτρέπεται
const CURL = `#!/usr/bin/env python3
import sys,json,re,os
D=os.path.dirname(os.path.abspath(__file__)); d=json.load(open(D+'/d.json')); u=sys.argv[-1]; open(D+'/dblog','a').write(' '.join(sys.argv[1:])+'\\n')
def out(s,b): print(json.dumps(b)+'\\n'+str(s),end=''); sys.exit(0)
if d.get('dbraw'): out(*d['dbraw'])
m=re.search(r'/rest/v1/(\\w+)\\?select=([^&]*)&limit=0$',u); db=d.get('db') or {'job_state':['name','info','x']}
if m[1] not in db: out(404,{'code':'PGRST205','message':'no table '+m[1]})
for c in m[2].split(','):
    if c not in db[m[1]]: out(400,{'code':'42703','message':'column '+c+' does not exist'})
if d.get('dbafter'): out(*d['dbafter'])
if d.get('dbopen'): out(200,[])
out(401,{'code':'42501','message':'permission denied'})
`;
const fake = (o) => { const D = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-')); fs.writeFileSync(path.join(D, 'd.json'), JSON.stringify({ size: 100, ...o })); fs.writeFileSync(path.join(D, 'gh'), FAKE, { mode: 0o755 }); fs.writeFileSync(path.join(D, 'curl'), CURL, { mode: 0o755 }); return D; };
const out = (D, r) => ({ ok: r.status === 0, rc: r.status, out: r.stdout + r.stderr, dblog: fs.existsSync(path.join(D, 'dblog')) ? fs.readFileSync(path.join(D, 'dblog'), 'utf8') : '', log: fs.existsSync(path.join(D, 'log')) ? fs.readFileSync(path.join(D, 'log'), 'utf8') : '' });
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
const DBSRC = "const u = 'job_state?select=name,info&name=eq.1';";
const ts = (x0) => { const x = x0 + '\n' + DBSRC; const raw = `// @ts-nocheck\n${x}\n`, h = crypto.createHash('sha256').update(raw).digest('hex').slice(0, 12); return [`// @ts-nocheck\nglobalThis.__ALKYON_EDGE_BUILD = '${h}';\n${x}\n`, h]; };
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'edge-')), ops = path.join(W, 'seed'); fs.mkdirSync(path.join(ops, 'tools'), { recursive: true });
for (const f of ['ci_gate.py', 'edge_guard.py', 'edge_db.py', 'edge_gate.sh', 'edge_release.sh', 'edge-build.py']) fs.copyFileSync(path.join(ROOT, 'tools', f), path.join(ops, 'tools', f));
fs.writeFileSync(path.join(ops, 'build_edge.py'), 'print("OK")\n'); const H = {}, C = {};
git(ops, 'init', '-q', '-b', 'main');
for (const v of ['a', 'b', 'c']) { H[v] = {}; for (const [fn, f] of [['quick-processor', 'quick-processor-index.ts'], ['watch', 'watch-edge-index.ts'], ['vf-collect', 'vf-collect-index.ts']]) { const [t, h] = ts(v + fn); fs.writeFileSync(path.join(ops, f), t); H[v][fn] = h; }
  fs.writeFileSync(path.join(ops, 'tools/edge-known-good.json'), JSON.stringify(v === 'a' ? { known: [], blocked: [] } : { known: [{ fn: 'quick-processor', sha: C.a, build: H.a['quick-processor'], run: 7, date: '2026-12-25', until: '2099-01-01' }], blocked: [] }));
  fs.mkdirSync(path.join(ops, 'sql'), { recursive: true }); fs.mkdirSync(path.join(ops, 'tests'), { recursive: true }); fs.writeFileSync(path.join(ops, 'sql/a.sql'), 'create table job_state();'); fs.writeFileSync(path.join(ops, 'tests/t.sql'), v);
  git(ops, 'add', '-A'); git(ops, 'commit', '-qm', v); C[v] = git(ops, 'rev-parse', 'HEAD'); }
git(ops, 'checkout', '-q', '-b', 'side'); fs.writeFileSync(path.join(ops, 'x'), ''); git(ops, 'add', '-A'); git(ops, 'commit', '-qm', 'side'); C.side = git(ops, 'rev-parse', 'HEAD'); git(ops, 'checkout', '-q', 'main');
const RB = { ROLLBACK: 'true' }, ST = 'b'.repeat(24), code = (min = 0) => 'db-' + new Date(Date.now() - min * 6e4).toISOString().replace(/\D/g, '').slice(0, 12) + '-' + ST;
const SQLID = (() => { const r = spawnSync('python3', ['-c', `import sys; sys.path.insert(0,'${path.join(ROOT, 'tools')}'); import edge_db as E; print(E.sql_id(E.sql(sys.argv[1],'main')))`, ops], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); })();
const okRow = (build, fn = 'quick-processor') => ({ fn, build, state: ST, sql: SQLID, date: 'd', by: 'x', checked: ['writes', 'rpc', 'grants', 'constraints', 'migrations'], why: 'ελέγχθηκε με τον κατάλογο της βάσης' }), ALLOK = ['a', 'b', 'c'].flatMap((v) => Object.entries(H[v]).map(([fn, b]) => okRow(b, fn)));
let N = 0;
const full = (e = {}, g = {}, known = null, from = ops) => {
  const ws = path.join(W, 'w' + N++); fs.mkdirSync(ws); git(W, 'clone', '-q', from, path.join(ws, 'ops')); if (g.before) g.before(path.join(ws, 'ops')); { const kf = path.join(ws, 'ops/tools/edge-known-good.json'); let k = known; if (!k) try { k = JSON.parse(fs.readFileSync(kf, 'utf8')); } catch (x) {} if (k) fs.writeFileSync(kf, JSON.stringify('db_ok' in k || (known && known.strict) ? k : { ...k, db_ok: ALLOK })); }
  const sha = e.INPUT_SHA || C.c, D = fake({ runs: [run({ head_sha: sha })], arts: { 1: [proof({ name: `full-ci-${sha}-a1`, workflow_run: { id: 1, head_sha: sha } })] }, jobs: { 1: JOBS }, zips: { 5: [['full-ci.json', JSON.stringify(body({ sha }))]], ...(g.zips || {}) }, env: ENVOK, pol: MAIN, ...g, ...(g.zips ? { zips: { 5: [['full-ci.json', JSON.stringify(body({ sha }))]], ...g.zips } } : {}) }), go = path.join(ws, 'out'); fs.writeFileSync(go, '');
  const r = spawnSync('bash', [path.join(ws, 'ops/tools/edge_gate.sh')], { cwd: ws, encoding: 'utf8', env: { ...process.env, PATH: D + ':' + process.env.PATH, GITHUB_WORKSPACE: ws, GITHUB_OUTPUT: go, GITHUB_REPOSITORY: REPO, GITHUB_REF: 'refs/heads/main', GITHUB_SHA: C.c, GITHUB_RUN_ATTEMPT: '1', DB_URL: 'https://db/rest/v1', DB_PUBLIC_KEY: 'sb_publishable_t', DB_STATE: code(), EDGE_WAIT: '0', INPUT_SHA: '', TARGET: 'quick-processor', ROLLBACK: 'false', DRY_RUN: 'false', ...e } });
  return { ...out(D, r), sha: fs.readFileSync(go, 'utf8').trim(), ws };
};
const deny = (e, g, rx, k, from) => { const r = full(e, g, k, from); assert.notEqual(r.rc, 0, r.out); assert.equal(r.sha, '', 'δεν βγάζει SHA'); assert.match(r.out, rx); return r; };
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
// ---- P1α: παλιά πολιτική σε επανεκτέλεση
const clone = () => { const d = path.join(W, 'o' + N++); git(W, 'clone', '-q', ops, d); return d; };
const put = (d, f, x) => { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), x); git(d, 'add', '-A'); git(d, 'commit', '-qm', f); return git(d, 'rev-parse', 'HEAD'); };
test('P1 επανεκτέλεση: «Re-run» ποτέ πραγματικό deploy, ούτε επιστροφή· πριν από κάθε ερώτηση στο GitHub', () => {
  for (const GITHUB_RUN_ATTEMPT of ['2', '17', '', '01', '1 ']) { assert.equal(deny({ GITHUB_RUN_ATTEMPT }, {}, /Re-run/).log, ''); deny({ GITHUB_RUN_ATTEMPT, ROLLBACK: 'true', INPUT_SHA: C.a }, {}, /Re-run/); }
  assert.equal(full({ GITHUB_RUN_ATTEMPT: '2', DRY_RUN: 'true' }).rc, 0, 'η δοκιμή δεν έχει κλειδί');
});
test('P1 πολιτική: αν η πύλη ή η λίστα άλλαξε στο main μετά την έναρξη, σταματά· άλλη αλλαγή του main δεν ενοχλεί', () => {
  for (const f of ['tools/edge-known-good.json', 'tools/edge_guard.py', 'tools/edge_db.py', 'tools/edge_gate.sh', 'tools/edge_release.sh', 'tools/edge-build.py', 'tools/ci_gate.py', '.github/workflows/edge-deploy.yml', 'tools/edge-new.json']) { const o = clone(); assert.equal(deny({}, { before: () => put(o, f, 'νέο') }, /πολιτική του deploy άλλαξε/, null, o).log, '', f); }
  const o = clone(), r = full({ INPUT_SHA: C.c }, { before: () => put(o, 'v4/x.js', '1') }, null, o); assert.equal(r.rc, 0, r.out);
  const gone = clone(); deny({}, { before: () => fs.renameSync(gone, gone + 'x') }, /δεν διαβάστηκε το τωρινό main/, null, gone);
});
// ---- P1β: ρητή επιβεβαίωση συμβατότητας πριν από ΚΑΘΕ επιστροφή
const KG = (sha, h, o = {}) => ({ known: [{ fn: 'quick-processor', sha, build: h, run: 7, date: 'x', until: '2099-01-01' }], blocked: [], ...o });
test('P1 βάση: φρέσκος κωδικός + πλήρης γραπτός έλεγχος → περνά, χωρίς να διαβάσει γραμμή· κανονικό deploy δεν ζητά κωδικό', () => {
  const r = full({ ...RB, INPUT_SHA: C.a }); assert.equal(r.rc, 0, r.out); assert.match(r.out, /υπάρχει ρητή επιβεβαίωση/); assert.match(r.out, /1 πίνακες και 2 στήλες/); assert.match(r.out, /όχι απόδειξη συμβατότητας/); assert.doesNotMatch(r.out, /✅ ταιριάζει/);
  assert.equal((r.dblog.match(/&limit=0\n/g) || []).length, 2); assert.equal((r.dblog.match(/https:/g) || []).length, 2); assert.doesNotMatch(r.dblog, /-X|--data|-d |rpc/); assert.ok(full({ ...RB, INPUT_SHA: C.a }, { dbopen: true }).ok); const n = full({ DB_STATE: '' }); assert.ok(n.ok); assert.equal(n.dblog, '');
});
test('P1 βάση: χωρίς κωδικό, παλιός, μελλοντικός ή χαλασμένος κωδικός → άρνηση, και στη δοκιμή', () => {
  const E = { ...RB, INPUT_SHA: C.a }; for (const DB_STATE of ['', 'ναι', ST, code().slice(0, -1), code() + 'a', code() + '\n', ' ' + code(), code().toUpperCase(), 'db-202713450000-' + ST]) deny({ ...E, DB_STATE }, {}, /Κανένα deploy: ο έλεγχος της βάσης δεν ολοκληρώθηκε/);
  for (const m of [62, 60 * 24, -4]) deny({ ...E, DB_STATE: code(m) }, {}, /δεν είναι της τελευταίας ώρας/); assert.ok(full({ ...E, DB_STATE: code(57) }).ok); deny({ ...E, DB_STATE: '', DRY_RUN: 'true' }, {}, /db_state/);
});
test('P1 βάση: άγνωστο = άρνηση· ο έλεγχος μετρά μόνο για ίδια function, build, κατάσταση βάσης, SQL, και με τα πέντε σημεία', () => {
  const h = H.a['quick-processor'], E = { ...RB, INPUT_SHA: C.a }, ok = okRow(h), no = (db_ok) => deny(E, {}, /ΑΓΝΩΣΤΗ συμβατότητα/, KG(C.a, h, { db_ok }));
  assert.ok(full(E, {}, KG(C.a, h, { db_ok: [ok] })).ok); no([]); deny(E, {}, /ΑΓΝΩΣΤΗ/, KG(C.a, h, { strict: true })); for (const x of [{ fn: 'watch' }, { build: '000000000000' }, { state: 'c'.repeat(24) }, { sql: '0'.repeat(16) }, { checked: undefined }, { checked: [] }, { why: 'ok' }, { why: undefined }]) no([{ ...ok, ...x }]);
  for (const c of ok.checked) no([{ ...ok, checked: ok.checked.filter((y) => y !== c) }]); no([{ ...ok, checked: [...ok.checked, 'x'] }]);
  deny({ ...E, DB_STATE: code().slice(0, 16) + 'c'.repeat(24) }, {}, /ΑΓΝΩΣΤΗ συμβατότητα.*state c{24}/);
});
test('P1 βάση: νέο, αλλαγμένο ή σβησμένο SQL στο main ακυρώνει τον έλεγχο· tests και το ίδιο το εργαλείο όχι', () => {
  const h = H.a['quick-processor'], K = KG(C.a, h, { db_ok: [okRow(h)] }), on = (f) => { const o = clone(); const head = f(o) || git(o, 'rev-parse', 'HEAD'); return [{ ...RB, INPUT_SHA: C.a, GITHUB_SHA: head }, {}, o]; };
  for (const f of [(o) => put(o, 'sql/b.sql', 'x'), (o) => put(o, 'sql/a.sql', 'x'), (o) => { fs.rmSync(path.join(o, 'sql/a.sql')); return put(o, 'sql/c.sql', 'x'); }]) { const [e, g, o] = on(f); deny(e, g, /ΑΓΝΩΣΤΗ/, K, o); }
  for (const f of [(o) => put(o, 'tests/q.sql', 'x'), (o) => put(o, 'tools/edge-db-state.sql', 'x')]) { const [e, g, o] = on(f), r = full(e, g, K, o); assert.equal(r.rc, 0, r.out); }
});
test('P1 βάση: λείπει στήλη ή πίνακας, χαλασμένη ή αμφίβολη απάντηση → άρνηση, ακόμη και με γραπτό έλεγχο', () => {
  const E = { ...RB, INPUT_SHA: C.a }; deny(E, { db: { job_state: ['name'] } }, /column info does not exist[\s\S]*δεν υπάρχει ρητή επιβεβαίωση/); deny(E, { db: { x: [] } }, /δεν υπάρχει ή δεν ελέγχεται/);
  for (const dbraw of [[200, []], [401, { message: 'Invalid API key' }], [401, { code: '42501' }], [404, {}], [500, {}], [200, 'x'], [200, [{ name: 1 }]]]) deny(E, { dbraw }, /::error::Κανένα deploy/);
  for (const dbafter of [[200, [{ name: 1 }]], [200, {}], [500, {}], [401, {}], [403, { code: 'x' }]]) deny(E, { dbafter }, /::error::Κανένα deploy/);   // ο έλεγχος της ανύπαρκτης στήλης πέρασε, η κανονική ερώτηση όχι
  const em = fs.mkdtempSync(path.join(W, 'em-')); fs.writeFileSync(path.join(em, 'quick-processor-index.ts'), 'const x = 1;'); const nt = spawnSync('python3', [path.join(ROOT, 'tools/edge_db.py'), '--ops', ops, '--src', em, '--base', 'main', '--build', 'quick-processor=' + H.a['quick-processor']], { encoding: 'utf8', env: { ...process.env, DB_STATE: code(), DB_URL: 'https://db', DB_PUBLIC_KEY: 'sb_publishable_t' } }); assert.equal(nt.status, 1); assert.match(nt.stdout, /δεν βρέθηκε κανένας πίνακας/);
  deny({ ...E, DB_PUBLIC_KEY: 'sb_secret_x' }, {}, /μόνο το δημόσιο κλειδί/); deny({ ...E, DB_PUBLIC_KEY: '' }, {}, /μόνο το δημόσιο κλειδί/); deny({ ...E, DB_URL: 'http://db' }, {}, /μόνο https/);
});
test('tools/edge-db-state.sql: μόνο ανάγνωση καταλόγου, καμία εγγραφή, κανένας πίνακας της εφαρμογής', () => {
  const q = fs.readFileSync(path.join(ROOT, 'tools/edge-db-state.sql'), 'utf8').replace(/^--.*$/gm, '').replace(/'(?:[^']|'')*'/g, "''"); assert.match(q.trim(), /^begin read only;\nset local search_path = '';\nwith [\s\S]*;\ncommit;$/); assert.equal((q.match(/;/g) || []).length, 4);
  assert.doesNotMatch(q, /\b(insert|update|delete|create|alter|drop|grant|truncate|call|do|copy)\b/i); assert.doesNotMatch(q, /\b(from|join)\s+public\./i);
});
test('P1 βάση: τι διαβάζει ο κώδικας (πίνακες, στήλες, φίλτρα, json, or) και οι πραγματικές functions', () => {
  const py = (src) => JSON.parse(spawnSync('python3', ['-c', `import sys,json; sys.path.insert(0,'${path.join(ROOT, 'tools')}'); import edge_db as E; T,r=E.contract(sys.stdin.read()); print(json.dumps([{k:sorted(v) for k,v in T.items()},sorted(r)]))`], { input: src, encoding: 'utf8' }).stdout);
  assert.deepEqual(py("sb(`t1?id=eq.${f(x)}&select=a,p:data->>prof,b&order=c.desc&limit=1`)")[0], { t1: ['a', 'b', 'c', 'data', 'id'] }); assert.deepEqual(py("sb(F, 't2?u=eq.' + encodeURIComponent(us.id) + '&s=is.null&select=*')")[0], { t2: ['s', 'u'] });
  assert.deepEqual(py("sb(`t3?or=(a.is.null,and(b.eq.true,c.lt.${x}))&and=(or(cond->>k.is.null,d.not.is.null))`)")[0], { t3: ['a', 'b', 'c', 'cond', 'd'] }); assert.deepEqual(py("sb(`t4?meta->>enr=eq.2&select=a`)")[0], { t4: ['a', 'meta'] }); assert.deepEqual(py("fetch('https://x/y?q=1'); sb('rpc/fn_a', {})"), [{}, ['fn_a']]);
  const q = py(fs.readFileSync(path.join(ROOT, 'quick-processor-index.ts'), 'utf8'))[0], w = py(fs.readFileSync(path.join(ROOT, 'watch-edge-index.ts'), 'utf8'))[0], v = py(fs.readFileSync(path.join(ROOT, 'vf-collect-index.ts'), 'utf8'));
  for (const c of ['alerted_at', 'due_at', 'fail_due', 'hb_key', 'silence_sent', 'user_id']) assert.ok(q.safety_trips.includes(c), c); assert.ok(Object.keys(q).length >= 17); assert.ok(w.watch_links.includes('code') && w.records.includes('data')); assert.ok(v[0].vf_runs.includes('run_utc') && v[1].includes('vf_store_run'));
  const e = fs.readFileSync(path.join(ROOT, '.github/workflows/edge-deploy.yml'), 'utf8'), k = e.match(/DB_PUBLIC_KEY: (\S+)/)[1]; assert.ok(fs.readFileSync(path.join(ROOT, 'v4/store.js'), 'utf8').includes(k)); assert.match(e, /DB_URL: https:\/\/sgfohmqwdwtkhtrebnix\.supabase\.co\/rest\/v1\n/);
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
  for (const x of k.db_ok) { assert.ok(k.known.some((y) => y.fn === x.fn && y.build === x.build)); assert.match(x.sql, /^[0-9a-f]{16}$/); assert.match(x.state, /^[0-9a-f]{24}$/); assert.ok(x.by); assert.deepEqual([...x.checked].sort(), ['constraints', 'grants', 'migrations', 'rpc', 'writes']); assert.ok(x.why.length > 20 && /^\d{4}-\d\d-\d\d$/.test(x.date)); }
});
test('workflow edge-deploy: κλειδί μόνο στο βήμα Deploy, μόνο από το environment, κανένα ${{ inputs }} μέσα σε εντολές', () => {
  const e = fs.readFileSync(path.join(ROOT, '.github/workflows/edge-deploy.yml'), 'utf8'), y = e.slice(e.indexOf('\njobs:')), g = y.slice(0, y.indexOf('\n  deploy:')), d = y.slice(y.indexOf('\n  deploy:'));
  assert.doesNotMatch(g, /secrets\.|environment:/); assert.match(d, /needs: gate\n    if: \$\{\{ !inputs\.dry_run && github\.ref == 'refs\/heads\/main' \}\}/); assert.match(d, /\n    environment: edge-prod\n/); assert.equal((e.match(/secrets\./g) || []).length, 1); assert.match(d, /- name: Deploy\n        env:\n          SUPABASE_ACCESS_TOKEN: \$\{\{ secrets\.EDGE_DEPLOY_TOKEN \}\}/);
  assert.match(e, /\n      db_state:\n/); assert.match(e, /\n  DB_STATE: \$\{\{ inputs\.db_state \}\}\n/);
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
