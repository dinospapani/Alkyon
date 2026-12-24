// m-vf-archive (Dinos 24/12/2026 03:36 «Α», 03:47 «Ναι»): καθημερινό αντίγραφο των vf_* σε ιδιωτικό κάδο R2, ΜΟΝΟ με ανάγνωση της βάσης.
// Εδώ ελέγχεται η καθαρή λογική του tools/vf_archive.py (χωρίς βάση, χωρίς δίκτυο, χωρίς boto3) και οι κανόνες του workflow και του SQL.
// Η δοκιμή πάνω σε αληθινό Postgres (bytes ίδια με του COPY, δικαιώματα του ρόλου) είναι στο tests/sql/vf-archive.test.py (tests/sql/run.sh).
import test from 'node:test'; import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import path from 'node:path'; import fs from 'node:fs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const PRE = `import sys,json,os,io,gzip,tempfile,shutil,datetime as dt; sys.path.insert(0, ${JSON.stringify(path.join(ROOT, 'tools'))}); import vf_archive as S
U=dt.timezone.utc
def J(x): print(json.dumps(x, ensure_ascii=False))
def T(s): return dt.datetime.strptime(s,'%Y-%m-%dT%H:%M:%S').replace(tzinfo=U)
def E(f):
    try: f(); return None
    except S.VfErr as e: return str(e)
NOW=T('2026-12-24T02:00:00')
class B:
    """ψεύτικος κάδος. mode: 412 / 409 = τι απαντά όταν το αντικείμενο υπάρχει (ο κλειδωμένος κάδος απαντά 409)· fail_at = σπάει στο ν-οστό put"""
    def __init__(s, fail_at=None): s.o={}; s.log=[]; s.fail_at=fail_at; s.n=0
    def put_new(s,k,b):
        s.n+=1
        if s.fail_at and s.n==s.fail_at: raise RuntimeError('secret-in-foreign-error')
        s.log.append(('put',k))
        if k in s.o: return False
        s.o[k]=bytes(b); return True
    def get(s,k): s.log.append(('get',k)); return s.o[k]
    def latest_manifest(s):
        k=[x for x in s.o if x.startswith('v1/manifest/')]; return max(k) if k else None
def item(pid, raw, prov=False, model=None, **kw):
    g=S.gz(raw); d={'pid':pid,'kind':pid.split('/')[0],'sha256':S.sha(raw),'gz_sha256':S.sha(g),'rows':S.count_csv(raw),'bytes':len(raw),'gz_bytes':len(g),'hdr':'h','provisional':prov}
    if model: d['model']=model
    d.update(kw); d['key']=S.part_key(pid,d['sha256'],model); return d,g
def mk(parts, sec=0, scope='full'):
    """parts: [(pid, raw, provisional, model)] → (plan, read_file)"""
    files={'schema.json':S.canon(S.SCHEMA_DOC)}; items=[]
    for i,p in enumerate(parts):
        it,g=item(p[0],p[1],p[2] if len(p)>2 else False,p[3] if len(p)>3 else None); it['file']='p%06d.csv.gz'%(i+1); files[it['file']]=g; items.append(it)
    doc=files['schema.json']; t=NOW+dt.timedelta(seconds=sec)
    plan={'schema':S.SCHEMA,'run':{'id':S.run_id(t,'55','1'),'utc':S.iso(t)},'tool_sha':'ab'*20,'scope':scope,'scan_from':None if scope=='full' else '2026-11-24','snapshot_utc':S.iso(t),
          'server_version':'17.11','other_read':0,'cols':{},'schema_doc':{'pid':'ref/schema','sha256':S.sha(doc),'bytes':len(doc),'key':S.part_key('ref/schema',S.sha(doc),ext='json')},'items':items}
    return plan, (lambda n: files[n]), t
FC=b'run_id,point_id,var,ver,vals,n_valid\\n7,1,1,1,"{10,NULL,12}",2\\n'
OB=b'station,t,ws,raw\\nAA,2026-12-20 01:00:00+00,50,"x\\ny"\\n'
P0=[('fc/2026-12-20/m012',FC,False,'gfs@grid'),('obs/2026-12-20/DoM',OB),('runs/2026-12-20',b'id,n_points\\n7,3\\n'),('ref/vf_points',b'id,code\\n1,A\\n')]
`;
const py = (code, env = {}) => JSON.parse(execFileSync('python3', ['-c', PRE + code], { encoding: 'utf8', env: { PATH: process.env.PATH, ...env } }).trim().split('\n').pop());
const WF = fs.readFileSync(path.join(ROOT, '.github/workflows/vf-archive.yml'), 'utf8');
const WFC = WF.replace(/^\s*#.*$/gm, '');
const SRC = fs.readFileSync(path.join(ROOT, 'tools/vf_archive.py'), 'utf8');
const SQL = fs.readFileSync(path.join(ROOT, 'sql/2026-12-24-vf-reader.sql'), 'utf8');
const SQLC = SQL.replace(/^\s*--.*$/gm, '');
const RB = fs.readFileSync(path.join(ROOT, 'sql/2026-12-24-vf-reader-rollback.sql'), 'utf8');

test('το script φορτώνει χωρίς boto3 / psycopg· κάδος, σχήμα και οι 6 πίνακες είναι αυτοί του brief', () => {
  assert.deepEqual(py(`J([S.BUCKET,S.SCHEMA,list(S.TABLES),S.RECENT_DAYS,S.FC_SETTLE_H,S.OBS_SETTLE_H])`),
    ['alkyon-vf-archive', 'alkyon-vf-archive/1', ['vf_fc', 'vf_models', 'vf_obs', 'vf_points', 'vf_runs', 'vf_stations'], 7, 24, 48]);
  assert.doesNotMatch(SRC, /^import (boto3|botocore|psycopg)/m);
  assert.doesNotMatch(SRC, /psycopg/);
});

test('ο κώδικας δεν έχει σβήσιμο ούτε εγγραφή πάνω σε υπάρχον, ούτε εντολή που γράφει στη βάση, ούτε traceback', () => {
  assert.doesNotMatch(SRC, /delete_object|delete_objects|copy_object|put_bucket|upload_file|upload_fileobj|abort_multipart|create_multipart/);
  assert.equal((SRC.match(/\.put_object\(/g) || []).length, 1);
  assert.match(SRC, /put_object\(Bucket=BUCKET, Key=key, Body=body, IfNoneMatch='\*'/);
  const sqlInPy = py(`s,_=S.build_script('a'*32,'2026-11-24',300); J(s)`);
  // χωρίς τα κείμενα μέσα σε '…' (π.χ. has_table_privilege(…, 'INSERT')), δεν μένει καμία λέξη που γράφει
  assert.doesNotMatch(sqlInPy.replace(/'[^']*'/g, "''"), /\b(insert|update|delete|truncate|drop|alter|create|grant|revoke|vacuum|call|lock|nextval|setval|pg_terminate|pg_cancel|dblink|lo_)\b/i);
  assert.doesNotMatch(SRC, /import traceback|traceback\.(print|format)|print_exc|import logging|set_stream_logger/);
});

test('το σενάριο της βάσης: ΜΙΑ συναλλαγή μόνο για ανάγνωση, UTC / ISO, ο έλεγχος δικαιωμάτων ΠΡΙΝ από το πρώτο δεδομένο', () => {
  const r = py(`s,names=S.build_script('a'*32,'2026-11-24',300); L=s.split('\\n')
J({'begin':[i for i,x in enumerate(L) if x.startswith('begin')],'commit':[i for i,x in enumerate(L) if x=='commit;'],'ro':'begin isolation level repeatable read read only;' in L,
 'set':[k for k in ("timezone = 'UTC'","datestyle = 'ISO, YMD'",'extra_float_digits = 1',"statement_timeout = '300s'") if k in s],
 'guard':[i for i,x in enumerate(L) if x.startswith('do $$')],'first_data':min(i for i,x in enumerate(L) if x.startswith('\\\\echo') and x.split()[-1] in ('fc','runs','obs','ref/vf_points','st-fc','st-obs','runs-state')),
 'priv':[i for i,x in enumerate(L) if x.endswith(' priv')],'names':names,'copies':len([x for x in L if x.startswith('\\\\copy (')]),'allnull':all("null '\\\\N'" in x and 'format csv, header' in x for x in L if x.startswith('\\\\copy')),
 'from':s.count("'2026-11-24 00:00:00+00'::timestamptz"),'full':S.build_script('a'*32,None,900)[0].count("'-infinity'::timestamptz"),'vf001':"errcode = 'VF001'" in s,'sqlstate':'\\\\set VERBOSITY sqlstate' in L,'stop':'\\\\set ON_ERROR_STOP on' in L})`);
  assert.equal(r.begin.length, 1); assert.equal(r.commit.length, 1); assert.ok(r.ro);
  assert.equal(r.set.length, 4);
  assert.equal(r.guard.length, 1); assert.ok(r.priv[0] < r.guard[0] && r.guard[0] < r.first_data, 'ο έλεγχος δικαιωμάτων είναι πριν από κάθε δεδομένο');
  assert.deepEqual(r.names.slice(0, 2), ['meta', 'priv']);
  assert.equal(r.copies, r.names.length); assert.ok(r.allnull);
  assert.equal(r.from, 10); assert.equal(r.full, 10); assert.ok(r.names.includes('st-total')); assert.ok(r.vf001 && r.sqlstate && r.stop);
  assert.deepEqual(py(`J([bool(E(lambda: S.build_script('zz',None,300))), bool(E(lambda: S.build_script('a'*32,"2026-11-24'; drop table x; --",300)))])`), [true, true]);
});

test('έλεγχος δικαιωμάτων: ό,τι περισσεύει σταματά την ανάγνωση (εγγραφή, άλλος πίνακας, security definer, ιδιότητες, λιγότεροι από 6)', () => {
  const r = py(`ok={'flags':'0','memberships':'0','writable':'0','extra_read':'0','vf_read':'6','other_read':'2','other_secdef':'1','secdef_exec':'0','can_create':'0'}
J([S.check_priv(ok)]+[bool(E(lambda k=k,v=v: S.check_priv(dict(ok,**{k:v})))) for k,v in [('flags','1'),('memberships','1'),('writable','1'),('extra_read','1'),('secdef_exec','1'),('can_create','1'),('vf_read','5'),('vf_read','x')]]+[bool(E(lambda: S.check_priv({})))])`);
  assert.deepEqual(r, [3, true, true, true, true, true, true, true, true, true]);
});

test('ονόματα στον κάδο: βγαίνουν μόνο από το κομμάτι και το αποτύπωμα (όχι από το όνομα του μοντέλου)· το Τμήμα Μετεωρολογίας σε δικό του φάκελο· το μητρώο από τη θέση του', () => {
  const r = py(`h='ab'*32
J([S.part_key('fc/2026-12-21/m012',h,'gfs@grid'),S.part_key('runs/2026-12-21',h),S.part_key('obs/2026-12-21/DoM',h),S.part_key('obs/2026-12-21/METAR',h),S.part_key('obs/2026-12-21/New_Src',h),
   S.part_key('ref/vf_points',h),S.part_key('ref/schema',h,ext='json'),S.manifest_key(7),S.part_key('fc/2026-12-21/m1000',h),S.part_id('fc','2026-12-21',12),S.part_id('obs','2026-12-21',src='DoM'),
   bool(E(lambda: S.part_key('fc/2026-12-21/m012','xyz'))),bool(E(lambda: S.part_key('../etc',h))),bool(E(lambda: S.part_key('obs/2026-12-21/a b',h))),bool(E(lambda: S.manifest_key('x'))),bool(E(lambda: S.manifest_key(0)))])`);
  const h = 'ab'.repeat(32);
  assert.deepEqual(r, [`v1/fc/2026/12/21/m012.${h}.csv.gz`, `v1/runs/2026/12/21/runs.${h}.csv.gz`, `v1/obs-tm/2026/12/21/obs.${h}.csv.gz`, `v1/obs-metar/2026/12/21/obs.${h}.csv.gz`,
    `v1/obs-new-src/2026/12/21/obs.${h}.csv.gz`, `v1/ref/vf_points.${h}.csv.gz`, `v1/ref/schema.${h}.json`, 'v1/manifest/h00000007.json.gz', `v1/fc/2026/12/21/m1000.${h}.csv.gz`, 'fc/2026-12-21/m012', 'obs/2026-12-21/DoM', true, true, true, true, true]);
});

test('«προσωρινό»: runs ως 24 ώρες μετά το τέλος της μέρας ή όσο κάποιο δεν έχει κλείσει· μετρήσεις ως 48 ώρες· αναφοράς ποτέ', () => {
  const r = py(`d='2026-12-20'
J([S.is_provisional('fc',d,T('2026-12-21T23:59:59')),S.is_provisional('fc',d,T('2026-12-22T00:00:00')),S.is_provisional('fc',d,T('2026-12-25T00:00:00'),False),S.is_provisional('runs',d,T('2026-12-22T00:00:00')),
   S.is_provisional('obs',d,T('2026-12-22T23:59:59')),S.is_provisional('obs',d,T('2026-12-23T00:00:00')),S.is_provisional('ref',None,NOW),S.is_provisional('fc','2026-12-24',NOW)])`);
  assert.deepEqual(r, [true, false, true, false, true, false, false, true]);
});

test('το ρεύμα της βάσης κόβεται σε κομμάτια ΧΩΡΙΣ να αλλάξει ούτε ένα byte: αλλαγή γραμμής μέσα σε πεδίο, \\N, εισαγωγικά, ελληνικά', () => {
  const r = py(`N='c'*32; d=tempfile.mkdtemp()
rec1='AA,2026-12-20 01:00:00+00,\\\\N,"γραμμή 1\\nγραμμή ""2"", με κόμμα"\\n'; rec2='AA,2026-12-20 02:00:00+00,50,"\\\\N"\\n'; rec3='BB,2026-12-21 00:00:00+00,0,\\n'
dump=(N+' meta\\nsnapshot_utc,tz\\n2026-12-24 02:00:00+00,UTC\\n'+N+' obs\\n_d,_s,station,t,ws,raw\\n2026-12-20,DoM,'+rec1+'2026-12-20,DoM,'+rec2+'2026-12-21,DoM,'+rec3+N+' ref/vf_points\\nid,code\\n1,A\\n'+N+' end\\n').encode()
small,parts=S.read_dump(io.BytesIO(dump),N,['meta','obs','ref/vf_points'],d)
raw={p['pid']:gzip.decompress(open(os.path.join(d,p['file']),'rb').read()).decode() for p in parts}
J({'small':small['meta']['rows'],'pids':[p['pid'] for p in parts],'a':raw['obs/2026-12-20/DoM']==('station,t,ws,raw\\n'+rec1+rec2),'b':raw['obs/2026-12-21/DoM']==('station,t,ws,raw\\n'+rec3),
 'rows':[p['rows'] for p in parts],'chk':[p.get('checks') for p in parts],'sha':parts[0]['sha256']==S.sha(('station,t,ws,raw\\n'+rec1+rec2).encode()),
 'gzsame':S.sha(open(os.path.join(d,parts[0]['file']),'rb').read())==parts[0]['gz_sha256'],'files':sorted(os.listdir(d))}); shutil.rmtree(d)`);
  assert.deepEqual(r.small, [{ snapshot_utc: '2026-12-24 02:00:00+00', tz: 'UTC' }]);
  assert.deepEqual(r.pids, ['obs/2026-12-20/DoM', 'obs/2026-12-21/DoM', 'ref/vf_points']);
  assert.ok(r.a && r.b && r.sha && r.gzsame);
  assert.deepEqual(r.rows, [2, 1, 1]);
  assert.deepEqual(r.chk.slice(0, 2), [{ sum: 50, n: 1, lo: null, hi: null }, { sum: 0, n: 1, lo: null, hi: null }]);
  assert.deepEqual(r.files, ['p000001.csv.gz', 'p000002.csv.gz', 'p000003.csv.gz']);
});

test('ρεύμα που κόπηκε, άγνωστη ή διπλή ενότητα, λάθος σειρά, πηγή με περίεργο όνομα → σφάλμα (ποτέ μισό αρχείο)', () => {
  const r = py(`N='c'*32
def run(body, names=['obs']):
    d=tempfile.mkdtemp()
    try: return bool(E(lambda: S.read_dump(io.BytesIO(body.encode()),N,names,d)))
    finally: shutil.rmtree(d)
H=N+' obs\\n_d,_s,station,ws\\n'
J([run(H+'2026-12-20,DoM,AA,5\\n'+N+' end\\n'), run(H+'2026-12-20,DoM,AA,5\\n'), run(H+'2026-12-20,DoM,AA,"5\\n'+N+' end\\n'), run(N+' other\\nx\\n1\\n'+N+' end\\n'), run(H+N+' obs\\n_d,_s,station,ws\\n'+N+' end\\n'),
   run(H+'2026-12-20,DoM,AA,5\\n2026-12-21,DoM,AA,5\\n2026-12-20,DoM,BB,5\\n'+N+' end\\n'), run(H+'2026-12-20,a b,AA,5\\n'+N+' end\\n'), run(H+'20261220,DoM,AA,5\\n'+N+' end\\n'), run(H+'2026-12-20,DoM,AA\\n'+N+' end\\n'),
   run('2026-12-20,DoM,AA,5\\n'+N+' end\\n'), run(H+'2026-12-20,DoM,AA,5\\n'+N+' end\\n', ['obs','runs'])])`);
  assert.deepEqual(r, [false, true, true, true, true, true, true, true, true, true, true]);
});

test('δεύτερος έλεγχος: πλήθος, άθροισμα και άκρα κλειδιού από τις εγγραφές απέναντι στο χωριστό ερώτημα της βάσης', () => {
  const r = py(`g={'rows':3,'checks':{'sum':9,'n':3,'lo':5,'hi':7}}
J([S.check_stat('fc',g,{'rows':3,'sum':9,'lo':5,'hi':7}),S.check_stat('fc',g,{'rows':4,'sum':9,'lo':5,'hi':7}),S.check_stat('fc',g,{'rows':3,'sum':8,'lo':5,'hi':7}),S.check_stat('runs',g,{'rows':3,'sum':9,'lo':5,'hi':8}),
   S.check_stat('obs',g,{'rows':3,'sum':9,'n':3}),S.check_stat('obs',g,{'rows':3,'sum':9,'n':2}),S.check_stat('ref',{'rows':2},{'rows':2}),S.check_stat('ref',{'rows':2},None),S.check_stat('fc',{'rows':3},{'rows':3,'sum':9,'lo':5,'hi':7})])`);
  assert.deepEqual(r, [true, false, false, false, true, false, true, false, false]);
});

test('βήμα της βάσης: μόνο ό,τι χρειάζεται το psql περνά στη διεργασία του· verify-full με δική μας αρχή· ποτέ μαζί με το κλειδί του κάδου', () => {
  const base = `e={'PATH':'/usr/bin','VF_PGHOST':'aws-0-eu-west-1.pooler.supabase.com','VF_PGUSER':'vf_reader.sgfohmqwdwtkhtrebnix','VF_READER_PASSWORD':'p'*40,'GITHUB_TOKEN':'tok','OM_KEY':'k','HOME':'/h'}\n`;
  const r = py(base + `ca=os.path.join(os.path.dirname(S.__file__),'supabase-ca.crt'); has=os.path.exists(ca)
out=[]
out.append(bool(E(lambda: S.pg_env(dict(e,R2_VF_ACCESS_KEY_ID='x')))))
out.append(bool(E(lambda: S.pg_env(dict(e,VF_PGHOST='evil.example.com')))))
out.append(bool(E(lambda: S.pg_env(dict(e,VF_PGHOST='x.supabase.com.evil.io')))))
out.append(bool(E(lambda: S.pg_env(dict(e,VF_PGUSER='postgres')))))
out.append(bool(E(lambda: S.pg_env(dict(e,VF_PGUSER='service_role.sgfohmqwdwtkhtrebnix')))))
out.append(bool(E(lambda: S.pg_env(dict(e,VF_READER_PASSWORD='short')))))
if has:
    p=S.pg_env(e); out.append([sorted(p), p['PGSSLMODE'], p['PGPORT'], p['PGUSER']])
else:
    out.append(E(lambda: S.pg_env(e)))
out.append(bool(E(lambda: S.pg_env({'VF_LOCAL':'1','VF_PGHOST':'db.example.com','VF_PGUSER':'vf_reader'}))))
out.append(bool(E(lambda: S.pg_env({'VF_LOCAL':'1','VF_PGHOST':'/tmp/x','VF_PGUSER':'vf_reader','VF_READER_PASSWORD':'p'*40}))))
out.append(bool(E(lambda: S.pg_env({'VF_LOCAL':'1','VF_PGHOST':'/tmp/x','VF_PGUSER':'vf_reader','CLOUDFLARE_ACCOUNT_ID':'a'}))))
out.append(sorted(S.pg_env({'VF_LOCAL':'1','VF_PGHOST':'/tmp/x','VF_PGUSER':'vf_reader','GITHUB_TOKEN':'tok'})))
J([has,out])`);
  const [has, out] = r;
  assert.deepEqual(out.slice(0, 6), [true, true, true, true, true, true]);
  if (has) assert.deepEqual(out[6], [['LC_ALL', 'PATH', 'PGAPPNAME', 'PGCLIENTENCODING', 'PGCONNECT_TIMEOUT', 'PGDATABASE', 'PGGSSENCMODE', 'PGHOST', 'PGPASSWORD', 'PGPORT', 'PGSSLMODE', 'PGSSLROOTCERT', 'PGUSER'], 'verify-full', '5432', 'vf_reader.sgfohmqwdwtkhtrebnix']);
  else assert.match(out[6], /αρχή πιστοποίησης/, 'χωρίς το αρχείο της αρχής πιστοποίησης δεν γίνεται σύνδεση (κλείνει, δεν πέφτει σε απλό TLS)');
  assert.deepEqual(out.slice(7, 10), [true, true, true]);
  assert.deepEqual(out[10], ['LC_ALL', 'PATH', 'PGAPPNAME', 'PGCLIENTENCODING', 'PGCONNECT_TIMEOUT', 'PGDATABASE', 'PGHOST', 'PGPORT', 'PGUSER']);
  assert.match(SRC, /'PGSSLMODE': 'verify-full'/); assert.doesNotMatch(SRC, /sslmode=require|PGSSLMODE': '(require|prefer|allow|disable)/);
});

test('βήμα του κάδου: δεν ξεκινά αν βλέπει τον κωδικό της βάσης· ο προσωρινός φάκελος δεν είναι ποτέ μέσα στο checkout', () => {
  const r = py(`env={'R2_VF_ACCESS_KEY_ID':'a','R2_VF_SECRET_ACCESS_KEY':'b','CLOUDFLARE_ACCOUNT_ID':'0'*32}
J([E(lambda: S.R2(dict(env,VF_READER_PASSWORD='p'))), E(lambda: S.R2(dict(env,PGPASSWORD='p'))), E(lambda: S.R2({})), E(lambda: S.R2(dict(env,CLOUDFLARE_ACCOUNT_ID='nope'))),
   bool(E(lambda: S.stage_dir(os.path.join(os.path.dirname(S.__file__),'..','tmp-stage'),{}))), bool(E(lambda: S.stage_dir('/tmp/ws/sub/st',{'GITHUB_WORKSPACE':'/tmp/ws'})))])`);
  assert.match(r[0], /κωδικό της βάσης/); assert.match(r[1], /κωδικό της βάσης/); assert.match(r[2], /στοιχεία του κάδου/); assert.match(r[3], /αριθμός λογαριασμού/);
  assert.deepEqual(r.slice(4), [true, true]);
});

test('πρώτη εγγραφή: όλα τα αντικείμενα, το καθένα ξαναδιαβάζεται, το μητρώο ΤΕΛΕΥΤΑΙΟ· χωρίς init δεν γράφεται τίποτα', () => {
  const r = py(`plan,rd,t=mk(P0); b=B()
e0=E(lambda: S.publish(plan,rd,b,t,init=False,gh_run='55')); n0=len(b.o)
man,md=S.publish(plan,rd,b,t,init=True,gh_run='55'); puts=[k for a,k in b.log if a=='put']
e1=E(lambda: S.publish(plan,rd,b,t,init=True,gh_run='55'))
J({'e0':e0,'n0':n0,'n':len(b.o),'last':puts[-1],'gets':sorted(set(k for a,k in b.log if a=='get'))==sorted(b.o),'entries':sorted(man['entries']),'prev':man['prev'],'stats':man['stats'],
 'fc':man['entries']['fc/2026-12-20/m012']['key'],'md':md,'e1':e1,'stored':json.loads(gzip.decompress(b.o[puts[-1]]))==man})`);
  assert.match(r.e0, /init/); assert.equal(r.n0, 0);
  assert.equal(r.n, 6); assert.equal(r.last, 'v1/manifest/h00000001.json.gz'); assert.ok(r.gets && r.stored);
  assert.deepEqual(r.entries, ['fc/2026-12-20/m012', 'obs/2026-12-20/DoM', 'ref/schema', 'ref/vf_points', 'runs/2026-12-20']);
  assert.equal(r.prev, null); assert.deepEqual(r.stats, { new: 5, unchanged: 0, changed: 0, changed_closed: 0, carried: 0, gone: 0 });
  assert.match(r.fc, /^v1\/fc\/2026\/12\/20\/m012\.[0-9a-f]{64}\.csv\.gz$/);
  assert.doesNotMatch(r.md, /AA|DoM|gfs/); assert.match(r.md, /νέα 5/);
  assert.match(r.e1, /έχει ήδη μητρώο/);
});

test('δεύτερη εκτέλεση με ίδια δεδομένα: μόνο νέο μητρώο, δεμένο με το προηγούμενο· αλλαγή σε κλειστό κομμάτι → νέο αντικείμενο, το παλιό μένει', () => {
  const r = py(`plan,rd,t=mk(P0); b=B(); m1,_=S.publish(plan,rd,b,t,init=True,gh_run='55'); n1=len(b.o); k1=m1['entries']['obs/2026-12-20/DoM']['key']
p2,rd2,t2=mk(P0,60); m2,_=S.publish(p2,rd2,b,t2,gh_run='55'); n2=len(b.o)
P3=[P0[0],('obs/2026-12-20/DoM',OB.replace(b',50,',b',55,')),P0[2],P0[3]]
p3,rd3,t3=mk(P3,120); m3,md3=S.publish(p3,rd3,b,t3,gh_run='55'); e=m3['entries']['obs/2026-12-20/DoM']
pg,rdg,tg=mk(P3[:3],180); n_before=len(b.o); eg=E(lambda: S.publish(pg,rdg,b,tg,gh_run='55'))
J({'n':[n1,n2,len(b.o)],'s2':m2['stats'],'prev2':m2['prev']['key'],'prevsha':m2['prev']['sha256']==S.sha(b.o[m2['prev']['key']]),'run_kept':m2['entries']['runs/2026-12-20']['run']==m1['run']['id'],
 's3':m3['stats'],'newkey':e['key']!=k1,'older':[o['key'] for o in e['older']]==[k1],'oldthere':k1 in b.o,'eg':eg,'nog':len(b.o)==n_before,'md3':md3})`);
  assert.deepEqual(r.n, [6, 7, 9]);
  assert.deepEqual(r.s2, { new: 0, unchanged: 5, changed: 0, changed_closed: 0, carried: 0, gone: 0 });
  assert.equal(r.prev2, 'v1/manifest/h00000001.json.gz'); assert.ok(r.prevsha && r.run_kept);
  assert.deepEqual(r.s3, { new: 0, unchanged: 4, changed: 1, changed_closed: 1, carried: 0, gone: 0 });
  assert.ok(r.newkey && r.older && r.oldthere, 'το παλιό αντικείμενο μένει στον κάδο και στο older');
  assert.match(r.eg, /ΔΕΝ ήρθαν από τη βάση/); assert.ok(r.nog, 'κομμάτι που λείπει από τη βάση: δεν γράφεται νέο μητρώο ούτε αντικείμενο');
});

test('ό,τι είναι έξω από το εύρος της ανάγνωσης μεταφέρεται αυτούσιο στο νέο μητρώο (πλήρης κατάλογος)', () => {
  const r = py(`OLD=('obs/2026-10-01/DoM',OB.replace(b'2026-12-20',b'2026-10-01'))
plan,rd,t=mk(P0+[OLD],0,'full'); b=B(); m1,_=S.publish(plan,rd,b,t,init=True,gh_run='55')
p2,rd2,t2=mk(P0,60,'recent'); m2,_=S.publish(p2,rd2,b,t2,gh_run='55')
J([m2['stats'], m2['entries']['obs/2026-10-01/DoM']==m1['entries']['obs/2026-10-01/DoM'], S.in_scan('obs/2026-10-01/DoM','2026-11-24'), S.in_scan('obs/2026-11-24/DoM','2026-11-24'), S.in_scan('ref/x','2026-11-24'), S.in_scan('fc/2020-01-01/m001',None)])`);
  assert.deepEqual(r, [{ new: 0, unchanged: 5, changed: 0, changed_closed: 0, carried: 1, gone: 0 }, true, false, true, true, true]);
});

test('κλειδωμένος κάδος: «υπάρχει ήδη» μετρά ως επιτυχία ΜΟΝΟ αν το αντικείμενο του κάδου έχει τα ίδια δεδομένα', () => {
  const r = py(`plan,rd,t=mk(P0); it=plan['items'][1]
b=B(); b.o[it['key']]=gzip.compress(OB,3)           # ίδια δεδομένα, άλλο gzip (άλλη έκδοση zlib): γίνεται δεκτό, και στο μητρώο γράφεται το gzip ΤΟΥ ΚΑΔΟΥ
m,_=S.publish(plan,rd,b,t,init=True,gh_run='55'); e=m['entries'][it['pid']]
b2=B(); b2.o[it['key']]=S.gz(b'station,t,ws,raw\\nZZ,2026-12-20 01:00:00+00,1,\\n')    # άλλο περιεχόμενο κάτω από το ίδιο όνομα
e2=E(lambda: S.publish(plan,rd,b2,t,init=True,gh_run='55'))
b3=B(); b3.o[it['key']]=b'not gzip'
e3=E(lambda: S.publish(plan,rd,b3,t,init=True,gh_run='55'))
J({'ok':e['gz_sha256']==S.sha(b.o[it['key']]) and e['gz_sha256']!=it['gz_sha256'] and e['sha256']==it['sha256'],'e2':e2,'m2':b2.latest_manifest(),'e3':e3,'m3':b3.latest_manifest(),
 'src':"st in (412, 409)" in open(S.__file__,encoding='utf-8').read()})`);
  assert.ok(r.ok && r.src);
  assert.match(r.e2, /ΑΛΛΟ περιεχόμενο/); assert.equal(r.m2, null);
  assert.match(r.e3, /gzip/); assert.equal(r.m3, null);
});

test('αποτυχία στη μέση: δεν γράφεται μητρώο (το προηγούμενο μένει έγκυρο) και η επόμενη εκτέλεση συνεχίζει κανονικά', () => {
  const r = py(`plan,rd,t=mk(P0); b=B(fail_at=3)
try:
    S.publish(plan,rd,b,t,init=True,gh_run='55'); err='none'
except RuntimeError: err='foreign'
half=len(b.o); man0=b.latest_manifest(); b.fail_at=None
m,_=S.publish(plan,rd,b,t,init=True,gh_run='55')
J([err,half,man0,len(b.o),m['stats']['new']])`);
  assert.deepEqual(r, ['foreign', 2, null, 6, 5]);
});

test('το publish δεν εμπιστεύεται το plan: κλειδί, αρχείο, πλήθος, ταυτότητα, παλιό μητρώο → σφάλμα ΠΡΙΝ από την πρώτη εγγραφή', () => {
  const r = py(`def bad(f, init=True, pre=None):
    plan,rd,t=mk(P0); files={}; b=B()
    if pre: pre(b)
    rd2=f(plan,rd) or rd
    e=E(lambda: S.publish(plan,rd2,b,t,init=init,gh_run='55'))
    return [bool(e), len([1 for a,k in b.log if a=='put'])]
def k(p,rd): p['items'][0]['key']='v1/fc/2026/12/20/m012.'+'0'*64+'.csv.gz'
def k2(p,rd): p['items'][1]['key']=p['items'][1]['key'].replace('obs-tm','obs-metar')
def rows(p,rd): p['items'][0]['rows']=9
def run(p,rd): p['run']['id']='20261224T020000Z-99-1'
def late(p,rd): p['snapshot_utc']='2026-12-23T02:00:00Z'
def dup(p,rd): p['items'].append(dict(p['items'][0]))
def fil(p,rd): return lambda n: (b'junk' if n=='p000002.csv.gz' else rd(n))
def sch(p,rd): return lambda n: (b'{}' if n=='schema.json' else rd(n))
def pid(p,rd): p['items'][0]['pid']='fc/2026-12-20/../x'
def scope(p,rd): p['scan_from']='2026-11-24'
def initrecent(p,rd): p['scope']='recent'; p['scan_from']='2026-11-24'
def noprov(p,rd): del p['items'][2]['provisional']
def junkman(b): b.o['v1/manifest/h00000001.json.gz']=S.gz(b'{"schema":"x"}')
def future(b): b.o['v1/manifest/h00000004.json.gz']=S.gz(S.canon({'schema':S.SCHEMA,'height':3,'run':{'id':'20261223T000000Z-1-1'},'entries':{}}))
J([bad(x) for x in (k,k2,rows,run,late,dup,fil,sch,pid,scope,noprov,initrecent)]+[bad(lambda p,rd: None, False, junkman), bad(lambda p,rd: None, False, future)])`);
  assert.deepEqual(r, Array(14).fill([true, 0]));
});

test('verify: ξαναδιαβάζει τρέχοντα ΚΑΙ παλαιότερα αντικείμενα· χαλασμένο ή χαμένο → κόκκινο, χωρίς ονόματα στη σύνοψη', () => {
  const r = py(`plan,rd,t=mk(P0); b=B(); m1,_=S.publish(plan,rd,b,t,init=True,gh_run='55')
P3=[P0[0],('obs/2026-12-20/DoM',OB.replace(b',50,',b',55,')),P0[2],P0[3]]; p3,rd3,t3=mk(P3,60); m3,_=S.publish(p3,rd3,b,t3,gh_run='55')
md,rc=S.verify(b,0,'s'); old=m3['entries']['obs/2026-12-20/DoM']['older'][0]['key']
keep=b.o[old]; b.o[old]=S.gz(b'station\\nXX\\n'); md2,rc2=S.verify(b,0,'s'); b.o[old]=keep
k=m3['entries']['ref/vf_points']['key']; keep=b.o.pop(k); md3,rc3=S.verify(b,0,'s'); b.o[k]=keep
md4,rc4=S.verify(b,2,'s')
h2=b.o['v1/manifest/h00000001.json.gz']; b.o['v1/manifest/h00000001.json.gz']=S.gz(b'x'); md5,rc5=S.verify(b,1,'s'); b.o['v1/manifest/h00000001.json.gz']=h2
J([rc,rc2,rc3,rc4,rc5,'ελέγχθηκαν: 6' in md,'ελέγχθηκαν: 2' in md4,'vf_points' in md3 or 'DoM' in md2, bool(E(lambda: S.verify(B(),0,'s')))])`);
  assert.deepEqual(r, [0, 1, 1, 0, 1, true, true, false, true]);
});

test('ένα ξένο σφάλμα δεν φτάνει ποτέ στο log: μόνο ο τύπος του και το στάδιο', () => {
  const out = execFileSync('python3', ['-c', PRE + `
def boom(*a, **k): raise RuntimeError('postgresql://vf_reader:hunter2@host/db station=LCLK ws=125')
S.do_export=boom
d=tempfile.mkdtemp(); rc=S.main(['export','--stage',os.path.join(d,'s')]); print('RC', rc)
def boom2(*a, **k): raise S.VfErr('δικό μας μήνυμα')
S.do_export=boom2; rc=S.main(['export','--stage',os.path.join(d,'s')]); print('RC', rc)`], { encoding: 'utf8', env: { PATH: process.env.PATH } });
  assert.doesNotMatch(out, /hunter2|LCLK|postgresql:|Traceback/);
  assert.match(out, /::error::vf-archive \(ανάγνωση της βάσης\): απρόσμενο σφάλμα τύπου RuntimeError\nRC 1/);
  assert.match(out, /::error::vf-archive \(ανάγνωση της βάσης\): δικό μας μήνυμα\nRC 1/);
  assert.match(SRC, /codes = sorted\(set\(SQLSTATE_RX\.findall/); assert.doesNotMatch(SRC, /print\([^)]*stderr/);
});

test('η περιγραφή του αρχείου λέει τι είναι άγνωστο αντί να το υποθέτει, και ότι οι μετρήσεις του ΤΜ δεν έχουν άδεια', () => {
  const d = py(`J(S.SCHEMA_DOC)`);
  assert.equal(Object.keys(d['vf_fc.var']).length, 13);
  assert.ok(Object.values(d.unknown).every(v => /^άγνωστο/.test(v)));
  assert.match(d.sources.DoM.licence, /ΧΩΡΙΣ ΑΔΕΙΑ/); assert.match(d.format.null, /\\N/); assert.match(d.reading.valid_time, /t0 \+ i × step_min/);
  assert.match(d.see_also, /10\.48670\/moi-00179/);
});

test('workflow: μόνο με το χέρι, ένα job, χωρίς artifact / cache, τα μυστικά το καθένα μόνο στο βήμα του, καμία τιμή ανθρώπου μέσα σε εντολή', () => {
  assert.match(WFC, /^on:\n {2}workflow_dispatch:/m);
  assert.doesNotMatch(WFC, /schedule:|cron:|pull_request|push:|workflow_run|workflow_call|repository_dispatch/);
  assert.match(WFC, /^permissions: \{\}$/m);
  assert.equal((WFC.match(/^ {2}[a-z_-]+:\n {4}if:/gm) || []).length, 1, 'ένα job');
  assert.match(WFC, /archive:\n {4}if: github\.ref == 'refs\/heads\/main'\n {4}environment: r2-vf-write/);
  assert.doesNotMatch(WFC, /upload-artifact|download-artifact|actions\/cache|set -x|continue-on-error|contents: write|id-token/);
  for (const m of WFC.matchAll(/uses: (\S+)/g)) assert.match(m[1], /^actions\/(checkout|setup-python)@[0-9a-f]{40}$/, m[1]);
  assert.match(WFC, /persist-credentials: false/);
  // κάθε βήμα: τα μυστικά που βλέπει
  const steps = WFC.split(/\n {6}- /).slice(1);
  const sec = s => [...s.matchAll(/secrets\.([A-Z0-9_]+)/g)].map(m => m[1]).sort();
  const withSec = steps.filter(s => sec(s).length);
  assert.equal(withSec.length, 3);
  assert.deepEqual(sec(withSec[0]), ['VF_PGHOST', 'VF_PGUSER', 'VF_READER_PASSWORD']); assert.doesNotMatch(WFC, /vars\./); assert.match(withSec[0], /vf_archive\.py export /); assert.match(withSec[0], /if: env\.RUN_MODE != 'verify'/);
  for (const s of withSec.slice(1)) assert.deepEqual(sec(s), ['CLOUDFLARE_ACCOUNT_ID', 'R2_VF_ACCESS_KEY_ID', 'R2_VF_SECRET_ACCESS_KEY']);
  assert.match(withSec[1], /if: env\.RUN_MODE == 'write'/); assert.match(withSec[1], /vf_archive\.py publish /);
  assert.match(withSec[2], /if: env\.RUN_MODE == 'verify'/); assert.match(withSec[2], /vf_archive\.py verify /);
  // το pip τρέχει ΜΕΤΑ την ανάγνωση της βάσης, με αποτυπώματα, και ποτέ στο dry
  assert.ok(WFC.indexOf('vf_archive.py export') < WFC.indexOf('pip install'));
  assert.match(WFC, /if: env\.RUN_MODE != 'dry'\n\s+run: \|\n\s+pip install --quiet --require-hashes --only-binary=:all: -r tools\/vf-archive-requirements\.txt/);
  // καμία έκφραση ${{ }} μέσα σε run:
  for (const s of steps) { const i = s.search(/\n\s+run:/); if (i >= 0) assert.doesNotMatch(s.slice(i), /\$\{\{/, 'έκφραση μέσα σε run'); }
  // ένα «: » μέσα σε τιμή μίας γραμμής χωρίς εισαγωγικά (π.χ. run: pip … =:all: -r …) κάνει ΟΛΟ το αρχείο άκυρο για το GitHub (έγινε στο πρώτο push)
  for (const m of WFC.matchAll(/^\s+(?:- )?(?:name|run|description|if): (.*)$/gm)) assert.ok(/^["'|>]/.test(m[1]) || !/: |:$/.test(m[1]), m[1]);
  assert.match(WFC, /default: dry/); assert.match(WFC, /if: always\(\)\n\s+run: rm -rf "\$RUNNER_TEMP\/vf-stage" "\$RUNNER_TEMP\/vf-out"/);
  assert.match(WFC, /python3 -I tools\/vf_archive\.py/); assert.doesNotMatch(WFC, /python3 tools\//);
});

test('τα πακέτα του βήματος του κάδου είναι όλα καρφωμένα με αποτύπωμα', () => {
  const req = fs.readFileSync(path.join(ROOT, 'tools/vf-archive-requirements.txt'), 'utf8').split('\n').filter(l => l.trim() && !l.startsWith('#'));
  assert.ok(req.length >= 5); for (const l of req) assert.match(l, /^[a-z0-9-]+==[0-9.]+ --hash=sha256:[0-9a-f]{64}/, l);
  assert.ok(req.some(l => l.startsWith('boto3==')));
});

test('SQL του ρόλου: μόνο SELECT σε 6 πίνακες και πολιτικές ανάγνωσης· κανένας κωδικός· δεν αλλάζει πίνακα· η αναίρεση σβήνει μόνο τον ρόλο και τις πολιτικές του', () => {
  assert.match(SQL, /ΔΕΝ ΕΧΕΙ ΕΦΑΡΜΟΣΤΕΙ ΣΤΗΝ ΠΑΡΑΓΩΓΗ/);
  assert.match(SQLC, /create role vf_reader login noinherit connection limit 2;/); assert.match(SQLC, /^begin;$/m); assert.match(SQLC, /^commit;$/m);
  assert.doesNotMatch(SQLC, /password/i); assert.doesNotMatch(SQLC, /bypassrls|superuser|createrole|createdb|replication/);
  assert.doesNotMatch(SQLC, /grant\s+(insert|update|delete|truncate|all|execute|create)/i);
  assert.equal((SQLC.match(/grant select on public\.%I to vf_reader/g) || []).length, 1);
  assert.match(SQLC, /array\['vf_points', 'vf_models', 'vf_runs', 'vf_fc', 'vf_stations', 'vf_obs'\]/);
  assert.match(SQLC, /create policy vf_reader_read on public\.%I for select to vf_reader using \(true\)/);
  assert.doesNotMatch(SQLC, /alter table|drop table|create table|create or replace function|for (all|insert|update|delete)\b/i);
  assert.match(SQLC, /default_transaction_read_only = on/);
  assert.match(RB, /drop policy vf_reader_read on public\.%I/); assert.match(RB, /drop role vf_reader;/);
  assert.doesNotMatch(RB.replace(/^\s*--.*$/gm, ''), /drop table|delete from|truncate|alter table/i);
});

test('δύο εκτελέσεις που διάβασαν το ίδιο μητρώο: περνά μόνο η μία· η άλλη σταματά χωρίς να χαλάσει τον κατάλογο· μετονομασία μοντέλου δεν αλλάζει κλειδί', () => {
  const r = py(`plan,rd,t=mk(P0); b=B(); m1,_=S.publish(plan,rd,b,t,init=True,gh_run='55')
class Race(B):
    # ο αντίπαλος γράφει το επόμενο μητρώο αμέσως αφού εμείς διαβάσαμε το νεότερο
    def latest_manifest(s):
        k=B.latest_manifest(s)
        if not getattr(s,'done',False):
            s.done=True; s.o[S.manifest_key(2)]=S.gz(S.canon({'schema':S.SCHEMA,'height':2,'run':{'id':'20261224T020030Z-77-1'},'prev':None,'entries':m1['entries']}))
        return k
r2=Race(); r2.o=dict(b.o)
P3=[P0[0],('obs/2026-12-20/DoM',OB.replace(b',50,',b',55,')),P0[2],P0[3]]; p3,rd3,t3=mk(P3,60)
e=E(lambda: S.publish(p3,rd3,r2,t3,gh_run='55')); other=r2.o[S.manifest_key(2)]
# ξαναστέλνεται το ΙΔΙΟ μητρώο (π.χ. επανάληψη μετά από διακοπή δικτύου): δεν είναι σφάλμα
class Twice(B):
    def put_new(s,k,body):
        w=B.put_new(s,k,body)
        return False if k.startswith('v1/manifest/') else w
tw=Twice(); m,_=S.publish(plan,rd,tw,t,init=True,gh_run='55')
# μετονομασία μοντέλου: ίδιο κομμάτι, ίδιο κλειδί
PR=[('fc/2026-12-20/m012',FC,False,'gfs_seamless@grid')]+P0[1:]; p4,rd4,t4=mk(PR,120); m4,_=S.publish(p4,rd4,b,t4,gh_run='55')
J([e, S.sha(r2.o[S.manifest_key(2)])==S.sha(other), sorted(k for k in r2.o if k.startswith('v1/manifest/')), m['height'], m4['stats'], m4['entries']['fc/2026-12-20/m012']['model'], m4['height']])`);
  assert.match(r[0], /άλλη εκτέλεση έγραψε πρώτη/); assert.ok(r[1]);
  assert.deepEqual(r[2], ['v1/manifest/h00000001.json.gz', 'v1/manifest/h00000002.json.gz']);
  assert.equal(r[3], 1);
  assert.deepEqual(r[4], { new: 0, unchanged: 5, changed: 0, changed_closed: 0, carried: 0, gone: 0 }); assert.equal(r[5], 'gfs_seamless@grid'); assert.equal(r[6], 2);
});

test('η αρχή πιστοποίησης της βάσης είναι το αρχείο που έδωσε ο Dinos από τον πίνακα του Supabase (24/12/2026): ένα πιστοποιητικό, ίδιο αποτύπωμα', async () => {
  const { createHash, X509Certificate } = await import('node:crypto');
  const b = fs.readFileSync(path.join(ROOT, 'tools/supabase-ca.crt'));
  assert.equal(createHash('sha256').update(b).digest('hex'), '700723581420dd1ac98fd7e9ac529f0ef210eadcaf87fc868a3ad7d114c2f3b7');
  assert.equal((b.toString('ascii').match(/-----BEGIN CERTIFICATE-----/g) || []).length, 1); assert.doesNotMatch(b.toString('ascii'), /PRIVATE KEY/);
  const c = new X509Certificate(b);
  assert.equal(c.fingerprint256, '80:70:25:AD:50:D4:ED:21:9D:2C:9C:7D:29:9C:00:4F:82:4E:B0:0C:F7:F6:5A:FE:F6:07:D0:7B:72:E6:CA:FA');
  assert.match(c.subject, /CN=Supabase Root 2021 CA/); assert.equal(c.subject, c.issuer); assert.ok(c.ca);
  assert.match(SRC, /CA_SHA256 = '700723581420dd1ac98fd7e9ac529f0ef210eadcaf87fc868a3ad7d114c2f3b7'/); assert.match(SRC, /sha\(f\.read\(200000\)\) == CA_SHA256/);
  assert.ok(new Date(c.validTo) > new Date('2027-06-01'), 'το πιστοποιητικό λήγει 26/4/2031· αν πλησιάζει η λήξη, θέλει νέο από τον πίνακα του Supabase');
});

test('m-vf-archive-2 · SQL του ρόλου και αναίρεση: μία συναλλαγή με όρια χρόνου ως ΠΡΩΤΕΣ εντολές· το κείμενο λέει τα σωστά παράθυρα ώρας', () => {
  const LIM = /\nbegin;\nset local lock_timeout = '3s';\nset local statement_timeout = '15s';\nset local idle_in_transaction_session_timeout = '10s';\nlock table public\.vf_points, public\.vf_models, public\.vf_runs, public\.vf_fc, public\.vf_stations, public\.vf_obs in access exclusive mode nowait;\n/;
  for (const f of [SQL, RB]) {
    const code = f.split('\n').filter(l => !l.trim().startsWith('--')).join('\n');
    assert.match('\n' + code, LIM); assert.equal((code.match(/^begin;$/gm) || []).length, 1); assert.equal((code.match(/^commit;$/gm) || []).length, 1);
    assert.match(code.trim(), /commit;$/); assert.doesNotMatch(code, /^\s*set (?!local)/im);            // κανένα όριο που θα έμενε στη σύνδεση μετά τη συναλλαγή
  }
  assert.match(SQL, /πλέγμα 9\/24\/39\/54/); assert.match(SQL, /:14–:17, :27–:30, :44–:47, :57–:00/); assert.doesNotMatch(SQL, /:08/);
  // τα λεπτά του κειμένου είναι αυτά των αρχείων cron του repo
  const cron = ['sql/2026-12-20-wave-verif-cron.sql', 'sql/2026-12-21-wave-grid-cron.sql'].map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n');
  for (const s of ["'alkyon-vf-fc', '4-59/15 * * * *'", "'alkyon-vf-obs', '2-59/10 * * * *'", "'alkyon-vf-grid', '9-59/15 * * * *'"]) assert.ok(cron.includes(s), s);
});

test('m-vf-archive-2 · η περιγραφή: κάθε στήλη με κλειδί «πίνακας.στήλη», σωστά ονόματα κλειδιών, οι διορθώσεις του «Κύματος», χωρίς ονόματα σταθμών', () => {
  const d = py(`J(S.SCHEMA_DOC)`), cols = Object.keys(d.columns);
  assert.ok(cols.length >= 70); for (const k of cols) assert.match(k, /^vf_(points|models|runs|fc|stations|obs)\.[a-z_0-9]+$/);
  for (const t of ['vf_points', 'vf_models', 'vf_runs', 'vf_fc', 'vf_stations', 'vf_obs']) assert.ok(cols.some(k => k.startsWith(t + '.')), t);
  for (const k of ['vf_fc.vals', 'vf_runs.data_end_utc', 'vf_runs.available_utc', 'vf_obs.rep', 'vf_obs.cor_n', 'vf_stations.colocated_with', 'vf_points.holdout']) assert.ok(d.columns[k], k);
  // τα ονόματα κλειδιών του κειμένου είναι αυτά που φτιάχνει ο κώδικας
  const k = py(`J([S.part_key('fc/2026-12-21/m007','a'*64), S.part_key('runs/2026-12-21','a'*64), S.manifest_key(3), S.part_key('ref/schema','a'*64, ext='json')])`);
  assert.deepEqual(k, ['v1/fc/2026/12/21/m007.' + 'a'.repeat(64) + '.csv.gz', 'v1/runs/2026/12/21/runs.' + 'a'.repeat(64) + '.csv.gz', 'v1/manifest/h00000003.json.gz', 'v1/ref/schema.' + 'a'.repeat(64) + '.json']);
  const lay = Object.keys(d.layout).join(' | ');
  for (const s of ['v1/fc/ΕΕΕΕ/ΜΜ/ΗΗ/m<id>.<sha>.csv.gz', 'v1/runs/ΕΕΕΕ/ΜΜ/ΗΗ/runs.<sha>.csv.gz', 'v1/manifest/h<8 ψηφία>.json.gz', 'v1/ref/schema.<sha>.json']) assert.ok(lay.includes(s), s);
  assert.doesNotMatch(lay, /<code>|<εκτέλεση>/);
  assert.match(d['vf_fc.var']['4'], /pressure_msl/); assert.match(d.requested['άνεμος προγνώσεων'], /wind_speed_10m.*wind_speed_unit=kn/);
  assert.match(d.rules.product_runs, /ΔΕΝ είναι run μοντέλου/); assert.match(d.rules.available_utc, /run και mode = est.*NULL μόνο για product/);
  assert.match(d.rules.grid, /ΜΟΝΟ var 10/); assert.match(d.rules.obs_series, /\(station, src, sensor\)/); assert.match(d.columns['vf_obs.raw'], /400 χαρακτήρες.*NULL για το Τμήμα/);
  assert.ok(!('ύψος ανέμου των προγνώσεων' in d.unknown)); assert.match(d.example['πρόγνωση'], /5,2 kn/);
  assert.doesNotMatch(JSON.stringify(d), /RUNWAY|LCLK|LCPH|LCRA|FANEROMENI|MAMMARI|ZYGI/);
});
