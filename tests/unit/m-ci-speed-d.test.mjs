// m-ci-speed-d (1/1/2027, Dot 9,5 GO): 12 κομμάτια, εκτίμηση νέων ενοτήτων, πακέτα Chromium από cache. Κανένα test δεν αλλάζει.
import test from 'node:test'; import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import path from 'node:path'; import fs from 'node:fs'; import os from 'node:os';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const py = (code) => JSON.parse(execFileSync('python3', ['-W', 'ignore', '-c', `import sys,json; sys.path[:0]=[${JSON.stringify(path.join(ROOT, 'tests'))},${JSON.stringify(path.join(ROOT, 'tools'))}]\n${code}`], { encoding: 'utf8', maxBuffer: 1 << 26 }).trim().split('\n').pop());

test('8, 12 και 16 κομμάτια: ακριβώς οι ίδιες ενότητες, μία φορά η καθεμία, ομάδες ολόκληρες', () => {
  const r = py(`import shard as S
out={}
for n in (8,12,16):
    L,c,secs,su,bins,gs,pre=S.plan(n)
    ids=[secs[k]['id'] for b in bins for k in b[1]]
    where={k:i for i,b in enumerate(bins) for k in b[1]}
    out[n]={'all':sorted(ids)==sorted(s['id'] for s in secs),'dup':len(ids)-len(set(ids)),'n':len(ids),'bins':len(bins),'empty':sum(not b[1] for b in bins),'split':sum(len({where[k] for k in g})>1 for g in gs),'ids':sorted(ids)}
print(json.dumps({'same':out[8]['ids']==out[12]['ids']==out[16]['ids'],'o':{n:{k:v for k,v in o.items() if k!='ids'} for n,o in out.items()}}))`);
  assert.equal(r.same, true);
  for (const n of ['8', '12', '16']) { const o = r.o[n]; assert.equal(o.all, true); assert.equal(o.dup, 0); assert.equal(o.split, 0); assert.equal(o.empty, 0); assert.equal(o.bins, +n); assert.ok(o.n >= 400, String(o.n)); }
});
test('το πλήρες CI βγάζει 12 κομμάτια στο GITHUB_OUTPUT, το μερικό ως 8 όπως πριν', () => {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'cid-')), 'o');
  execFileSync('python3', ['tools/impact.py', '--files', 'tests/run.py', '--github-out'], { cwd: ROOT, env: { ...process.env, GITHUB_OUTPUT: f, CI_MSG: '' } });
  const o = fs.readFileSync(f, 'utf8'); assert.match(o, /^mode=full$/m); assert.match(o, /^n=12$/m);
  assert.deepEqual(JSON.parse(o.match(/^shards=(.*)$/m)[1]), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  assert.equal(py(`import impact as I\nprint(json.dumps(I.shards_for(['άγνωστη %d'%i for i in range(5000)])))`), 8);
});
test('νέα ενότητα: εκτίμηση από αναμονές × βρόχους × βοηθητικές, ποτέ κάτω από 15″, ποτέ πάνω από 900″', () => {
  const r = py(`import shard as S
L='''def h(pg):
    pg.wait_for_timeout(1000); pg.click('x')
small=1
for l in ('el','en'):
    for i in range(50):
        h(pg); pg.goto('u')
pg.evaluate("async()=>{ await W(2000) }")
for i in range(10**9): h(pg)
for i in range(100000): h(pg)
if (:'''.split('\\n')
secs=[{'lines':[2]},{'lines':[3,4,5]},{'lines':[6]},{'lines':[8]},{'lines':[9]}]
S0=S.estimate(L[:-1],secs[:4],range(4)); S1=S.estimate(L,secs,[4])
print(json.dumps([S0[0],S0[1],S0[2],S0[3],S1[4],S.estimate(L,secs,[])]))`);
  assert.equal(r[0], 15); assert.equal(r[1], Math.trunc(12 + 0.37 * 100 + 1.1 * 100 + 0.35 * 100)); assert.equal(r[2], 15); assert.equal(r[3], 900); assert.equal(r[4], 15); assert.deepEqual(r[5], {});
});
test('η m-map-offwx χωρίς μέτρηση δεν μετρά πια ως 15″ (στο #2084 κράτησε 317″)· μετρημένη ενότητα κρατά τον χρόνο της', () => {
  const r = py(`import shard as S
L=S.load(); c,secs,_=S.sections(L)
k=next((i for i,s in enumerate(secs) if s['title'].startswith('m-map-offwx')),None)
tm=json.load(open(S.TIMES,encoding='utf-8')); P=S.plan(12)[2]
bad=[s['title'] for s in P if s['title'][:40] in tm and (s['new'] or s['sec']!=tm[s['title'][:40]])]
print(json.dumps([S.estimate(L,secs,[k])[k] if k is not None else 200,bad]))`);
  assert.ok(r[0] > 150 && r[0] < 700, String(r[0])); assert.deepEqual(r[1], []);
});
// ψεύτικα playwright / dpkg: «λείπει» = δεν υπάρχει το αρχείο inst
const deps = ({ have, debs, dpkg = 'touch "$D/inst"', apt = 'touch "$D/inst"; touch "$PW_APT/new.deb"' }) => {
  const D = fs.mkdtempSync(path.join(os.tmpdir(), 'pwd-')); const bin = path.join(D, 'bin'), A = path.join(D, 'apt'), C = path.join(D, 'debs'); fs.mkdirSync(bin); fs.mkdirSync(A); fs.writeFileSync(path.join(A, 'old.deb'), '');
  fs.utimesSync(path.join(A, 'old.deb'), 1, 1); execFileSync('sleep', ['0.02']);
  if (have) fs.writeFileSync(path.join(D, 'inst'), ''); if (debs) { fs.mkdirSync(C); fs.writeFileSync(path.join(C, 'a.deb'), ''); }
  const sh = (n, b) => fs.writeFileSync(path.join(bin, n), '#!/bin/bash\n' + b + '\n', { mode: 0o755 });
  sh('pw', `if [ "$2" = --dry-run ]; then [ -e "$D/inst" ] && echo "All system dependencies are installed." || { echo "Missing system dependencies (1):"; exit 1; }; else echo APT >> "$D/log"; ${apt}; fi`);
  sh('dpkg', `echo DPKG >> "$D/log"; ${dpkg}`);
  const r = spawnSync('bash', [path.join(ROOT, 'tools/pw-deps.sh')], { encoding: 'utf8', env: { ...process.env, D, PATH: bin + ':' + process.env.PATH, PW_CMD: 'pw', PW_SUDO: '', PW_DEBS: C, PW_APT: A } });
  return { rc: r.status, log: fs.existsSync(path.join(D, 'log')) ? fs.readFileSync(path.join(D, 'log'), 'utf8').trim().split('\n') : [], debs: fs.existsSync(C) ? fs.readdirSync(C) : null, out: r.stdout + r.stderr };
};
test('πακέτα Chromium: υπάρχουν όλα → τίποτα· cache → μόνο dpkg· χωρίς cache ή με χαλασμένη → apt', () => {
  let r = deps({ have: true }); assert.equal(r.rc, 0, r.out); assert.deepEqual(r.log, []);
  r = deps({ debs: true }); assert.equal(r.rc, 0, r.out); assert.deepEqual(r.log, ['DPKG']);
  r = deps({}); assert.equal(r.rc, 0, r.out); assert.deepEqual(r.log, ['APT']); assert.deepEqual(r.debs, ['new.deb']);
  r = deps({ debs: true, dpkg: 'exit 1' }); assert.equal(r.rc, 0, r.out); assert.deepEqual(r.log, ['DPKG', 'APT']);
});
test('πακέτα Chromium: αν λείπει κάτι και μετά το apt → κόκκινο· αποτυχία apt → κόκκινο· ποτέ άδεια cache', () => {
  let r = deps({ apt: 'true' }); assert.equal(r.rc, 1, r.out); assert.match(r.out, /::error::/); assert.equal(r.debs, null);
  r = deps({ apt: 'exit 7' }); assert.notEqual(r.rc, 0);
  r = deps({ apt: 'touch "$D/inst"' }); assert.equal(r.rc, 0); assert.equal(r.debs, null);
});
test('σύνοψη χρόνων: ουρά, προετοιμασία, εκτέλεση, runner', () => {
  const t = py(`import ci_report as C, datetime
j=lambda n,c,s,e,st=[]:{'name':n,'created_at':c,'started_at':s,'completed_at':e,'conclusion':'success','steps':st}
J=[j('fast','2027-01-01T10:00:00Z','2027-01-01T10:00:05Z','2027-01-01T10:04:05Z'),
   j('browser (0)','2027-01-01T10:04:05Z','2027-01-01T10:04:15Z','2027-01-01T10:25:15Z',[{'name':'Έλεγχοι στον browser, κομμάτι 0 από 12 (full)','started_at':'2027-01-01T10:04:45Z','completed_at':'2027-01-01T10:25:00Z'}]),
   j('complete','2027-01-01T10:25:15Z','2027-01-01T10:25:20Z',None)]
print(json.dumps(C.report(J,[{'shard':0,'est':1200,'times':{'x':30},'new':{'x':40}}],datetime.datetime(2027,1,1,10,25,30,tzinfo=datetime.timezone.utc))))`);
  assert.match(t, /\| browser \(0\) \| 0:10 \| 0:30 \| 20:15 \| 20:00 \| 21:00 \|/); assert.match(t, /\*\*25:25\*\* · runner: \*\*25\.2′\*\*/); assert.match(t, /x 40″ → 30″/);
});
test('tests.yml: το complete περιμένει όλα τα κομμάτια και ελέγχει «ακριβώς μία φορά»· οι χρόνοι δεν κρίνουν το CI', () => {
  const y = fs.readFileSync(path.join(ROOT, '.github/workflows/tests.yml'), 'utf8');
  assert.match(y, /needs: \[fast, browser\]\n    if: always\(\)/); assert.match(y, /shard\.py --verify shard-\[0-9\]\*\.json/);
  assert.match(y, /needs\.browser\.result != 'success'/); assert.match(y, /run: bash tools\/pw-deps\.sh/);
  assert.match(y, /name: Χρόνοι του CI\n.*\n        continue-on-error: true/); assert.equal((y.match(/continue-on-error/g) || []).length, 1);
});
