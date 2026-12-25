// m-wind-retro-dl (Dinos 25/12/2026 09:27 «Ναι», Ε8.12): κατέβασμα και φύλαξη παλιών προγνώσεων ανέμου (Στάδιο 1, καμία σύγκριση).
// Εδώ ελέγχεται η λογική του tools/wind_retro.py ΧΩΡΙΣ δίκτυο και χωρίς κλειδί, και οι κανόνες του workflow.
import test from 'node:test'; import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import path from 'node:path'; import fs from 'node:fs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const KEY = 'S3cr3t/K+y=abc';
const PRE = `import sys,json,os,io,tempfile,gzip,urllib.parse,urllib.error,datetime as dt
sys.path.insert(0, ${JSON.stringify(path.join(ROOT, 'tools'))}); import wind_retro as W
U=dt.timezone.utc; KEY=${JSON.stringify(KEY)}; END=dt.date(2026,12,21)
def R(s): return dt.datetime.strptime(s,'%Y-%m-%dT%H:%M').replace(tzinfo=U)
def body(model, run, n=5, suffix=False, unit='kn', t0=None, npts=None, bad=None):
    out=[]; P=list(W.POINTS[:npts])
    if bad=='swap': P[3],P[8]=P[8],P[3]
    for i,(c,la,lo) in enumerate(P):
        t=[W.run_iso((t0 or run)+dt.timedelta(hours=k)) for k in range(n)]
        sx=('_'+model) if suffix else ''
        h={'time':t,'wind_speed_10m'+sx:[round(5+i+k*0.1,1) for k in range(n)],'wind_direction_10m'+sx:[(10*k)%360 for k in range(n)],'wind_gusts_10m'+sx:[None]+[9.5]*(n-1)}
        if bad=='str': h['wind_speed_10m'+sx][1]='7.0'
        if bad=='gap': h['time'][2]=h['time'][3]
        if bad=='short': h['wind_gusts_10m'+sx]=h['wind_gusts_10m'+sx][:-1]
        out.append({'latitude':la+0.01,'longitude':lo-0.01,'elevation':12.0,'hourly_units':{'time':'iso8601','wind_speed_10m'+sx:unit,'wind_direction_10m'+sx:'°','wind_gusts_10m'+sx:unit},'hourly':h})
    return json.dumps(out)
class Resp:
    def __init__(s,t): s.t=t
    def __enter__(s): return s
    def __exit__(s,*a): return False
    def read(s, n=-1): return s.t.encode('utf-8')
def http(code, text='{}'): return urllib.error.HTTPError('https://x/?apikey='+KEY, code, 'm', {}, io.BytesIO(text.encode('utf-8')))
def q(url): return dict(urllib.parse.parse_qsl(urllib.parse.urlsplit(url).query))
def fake(gone=(), drift=(), boom=(), metar_empty=()):
    seen=[]
    def op(url):
        seen.append(url); d=q(url)
        if 'mesonet' in url:
            if d['station'] in metar_empty: return Resp('station,valid,lon,lat,elevation,sknt,drct,gust,metar\\n')
            return Resp('station,valid,lon,lat,elevation,sknt,drct,gust,metar\\n'+''.join('%s,2026-04-%02d 00:20,33.6249,34.8751,2.0,7.0,230.0,M,%s 0200Z 23007KT\\n'%(d['station'],k,d['station']) for k in (2,15,30)))
        assert d['apikey']==KEY
        if d['run'] in boom: raise RuntimeError('fail '+url)
        if d['run'] in gone: raise http(400, json.dumps({'error':True,'reason':'The requested model run is not available. Model: x, run: '+d['run']+'Z apikey='+KEY}))
        b=json.loads(body(d['models'], R(d['run'])))
        if d['run'] in drift: b[0]['hourly']['wind_speed_10m'][0]=99.9
        return Resp(json.dumps(b))
    return op, seen
def net(**k):
    op,seen=fake(**k); n=W.Net(KEY, sleep=lambda s: None, opener=op); n.seen=seen; return n
`;
const py = (code, env = {}) => JSON.parse(execFileSync('python3', ['-c', PRE + code], { encoding: 'utf8', env: { ...process.env, OM_KEY: '', ...env }, maxBuffer: 64 * 1024 * 1024 }).trim().split('\n').pop());
const WF = fs.readFileSync(path.join(ROOT, '.github/workflows/wind-retro-sync.yml'), 'utf8');
const WFC = WF.replace(/^\s*#.*$/gm, '');
const SRC = fs.readFileSync(path.join(ROOT, 'tools/wind_retro.py'), 'utf8');

test('μοντέλα, κύκλοι και περίοδος: 20 εκδόσεις τη μέρα, 264 μέρες, 5.280 αιτήματα', () => {
  const r = py(`ms=['2026-%02d'%m for m in range(4,13)]
print(json.dumps([sum(len(v['cycles']) for v in W.MODELS.values()), sum(len(W.month_days(m,END)) for m in ms), sum(len(W.runs_of(k,m,END)) for k in W.MODELS for m in ms), len(W.POINTS), [p[0] for p in W.POINTS[:3]]]))`);
  assert.deepEqual(r, [20, 264, 5280, 10, ['LCPH', 'LCLK', 'LCRA']]);
  assert.doesNotMatch(SRC, /^import (requests|numpy|pandas)/m);
});

test('μήνες: ο Απρίλιος αρχίζει 2/4· μισός μήνας παίρνει άλλο όνομα αρχείου, ώστε να μην ξαναγραφτεί ποτέ', () => {
  assert.deepEqual(py(`print(json.dumps([W.month_days('2026-04',END)[0].isoformat(), len(W.month_days('2026-04',END)), len(W.month_days('2026-12',END)), len(W.month_days('2026-03',END)),
 W.stem('2026-04',END), W.stem('2026-12',END), W.stem('2026-12',dt.date(2026,12,31)), W.stem('2026-12',dt.date(2027,4,1))]))`),
    ['2026-04-02', 29, 21, 0, '2026-04', '2026-12.to21', '2026-12', '2026-12']);
  assert.deepEqual(py(`
def t(x):
    try: return W.parse_months(x)
    except W.RetroErr: return None
print(json.dumps([t('2026-04'), t('2026-04, 2026-05,2026-04'), t(''), t('2026-13'), t('2026-04;rm'), t(','.join(['2026-04']*1+['2027-%02d'%m for m in range(1,13)]))]))`),
    [['2026-04'], ['2026-04', '2026-05'], null, null, null, null]);
});

test('αίτημα: ένα μοντέλο, μία έκδοση, κόμβοι, κελί ξηράς· το κλειδί μόνο στη διεύθυνση, ποτέ στις παραμέτρους του καταλόγου', () => {
  const r = py(`p=dict(W.params('icon_eu',R('2026-07-10T03:00'))); u=W.fc_url('icon_eu',R('2026-07-10T03:00'),KEY)
print(json.dumps([p['models'],p['run'],p['forecast_hours'],p['wind_speed_unit'],p['cell_selection'],p['hourly'],'apikey' in p, KEY in json.dumps(p), u.split('?')[0], q(u)['apikey']==KEY, q(u)['run'], len(q(u)['latitude'].split(','))]))`);
  assert.deepEqual(r, ['icon_eu', '2026-07-10T03:00', '121', 'kn', 'land', 'wind_speed_10m,wind_direction_10m,wind_gusts_10m', false, false,
    'https://customer-single-runs-api.open-meteo.com/v1/forecast', true, '2026-07-10T03:00', 10]);
});

test('scrub: το κλειδί (και οι κωδικοποιημένες μορφές του) και κάθε apikey=… δεν φαίνονται ποτέ', () => {
  const r = py(`import urllib.parse as up
t=W.scrub('a '+KEY+' b '+up.quote(KEY,safe='')+' c '+up.quote_plus(KEY)+' https://x/?run=1&apikey=ZZZ9&y=2', KEY)
print(json.dumps([KEY in t, up.quote(KEY,safe='') in t, 'ZZZ9' in t, t.count('***'), W.public_err(RuntimeError('x '+KEY),'λήψη'), W.public_err(W.RetroErr('δικό μας'),'έλεγχος')]))`);
  assert.deepEqual(r, [false, false, false, 4, 'λήψη: RuntimeError', 'έλεγχος: δικό μας']);
});

test('απάντηση → γραμμή: οι τιμές μένουν όπως ήρθαν (και τα null)· δέχεται και ονόματα με επίθεμα μοντέλου', () => {
  const r = py(`run=R('2026-04-10T12:00'); a=W.parse_fc(body('gfs_global',run),'gfs_global',run); b=W.parse_fc(body('gfs_global',run,suffix=True),'gfs_global',run)
print(json.dumps([a['run'],a['n'],sorted(a['pts'])==sorted(p[0] for p in W.POINTS),a['pts']['LCPH']['ws'],a['pts']['LCPH']['wg'][:2],a['pts']['LCLK']['cell'],a==b,W.line_stats(a)['ws_valid'],len(W.sha16(a))]))`);
  assert.deepEqual(r, ['2026-04-10T12:00', 5, true, [5, 5.1, 5.2, 5.3, 5.4], [null, 9.5], [34.8835, 33.6073, 12], true, 50, 16]);
});

test('ελαττωματική απάντηση δεν γίνεται ποτέ μισή γραμμή: ξαναδοκιμάζεται (Retry)', () => {
  const r = py(`run=R('2026-04-10T12:00')
def t(b):
    try: W.parse_fc(b,'gfs_global',run); return 'ok'
    except W.Retry as e: return 'retry'
print(json.dumps([t('<html>'), t(body('gfs_global',run,npts=9)), t(body('gfs_global',run,unit='km/h')), t(body('gfs_global',run,t0=R('2026-04-10T11:00'))), t(body('gfs_global',run,bad='str')), t(body('gfs_global',run,bad='gap')), t(body('gfs_global',run,bad='short')), t(json.dumps({'error':True})), t(body('gfs_global',run,bad='swap')), t(body('gfs_global',run))]))`);
  assert.deepEqual(r, ['retry', 'retry', 'retry', 'retry', 'retry', 'retry', 'retry', 'retry', 'retry', 'ok']);
});

test('μήνας: όλο ή τίποτα· ίδια δεδομένα → ίδιο αρχείο· «δεν υπάρχει» μετριέται και πάνω από 5 % σημαίνεται', () => {
  const r = py(`runs=W.runs_of('ecmwf_ifs','2026-04',END); now=R('2026-12-25T08:00')
res={W.run_iso(x): W.parse_fc(body('ecmwf_ifs',x),'ecmwf_ifs',x) for x in runs}
b1,m1=W.build_month('ecmwf_ifs','2026-04',END,res,'abc',now); b2,m2=W.build_month('ecmwf_ifs','2026-04',END,dict(reversed(list(res.items()))),'abc',R('2026-12-26T08:00'))
back=W.read_month(b1)
res2=dict(res); ks=list(res2)
for k in ks[:7]: res2[k]=('nodata','No data')
b3,m3=W.build_month('ecmwf_ifs','2026-04',END,res2,'abc',now)
def t(d):
    try: W.build_month('ecmwf_ifs','2026-04',END,d,'abc',now); return 'ok'
    except W.RetroErr as e: return str(e)
part=dict(res); del part[ks[3]]
print(json.dumps([len(runs), m1['expected'], m1['ok'], m1['nodata'], m1['over_limit'], b1==b2, m1['sha256']==m2['sha256'], len(back), back[0]==res[ks[0]], m1['file'], m1['days'], m1['params']['run'], 'apikey' in json.dumps(m1),
 m3['ok'], m3['nodata'], m3['missing_pct'], m3['over_limit'], m3['excluded_for_model'], m3['runs'][0], len(m3['runs']), t(part), t({k:('nodata','x') for k in ks}), m1['cells']['LCPH'][0]['runs']]))`);
  assert.deepEqual(r, [116, 116, 116, 0, false, true, true, 116, true, 'fc/ecmwf_ifs/2026-04.jsonl.gz', ['2026-04-02', '2026-04-30'], '<έκδοση>', false,
    109, 7, 6.03, true, true, { run: '2026-04-02T00:00', status: 'nodata', reason: 'No data' }, 116, '1 εκδόσεις χωρίς οριστική απάντηση', 'καμία έκδοση δεν ήρθε (όλες «δεν υπάρχει»)', 116]);
});

test('δίκτυο: μόνο το 400 «η έκδοση δεν υπάρχει» είναι οριστικό κενό· άλλο 400 και 401/403 σταματούν όλα· τα άλλα ξαναδοκιμάζονται· ποτέ κείμενο με το κλειδί', () => {
  const r = py(`run=R('2026-04-10T12:00'); out=[]
n=net(gone={'2026-04-10T12:00'})
try: n.fc('gfs_global',run)
except W.NoData as e: out.append([KEY in str(e), str(e)])
slept=[]; calls=[0]
def op(url):
    calls[0]+=1
    if calls[0]==1: raise http(503)
    if calls[0]==2: raise RuntimeError('boom '+url)
    if calls[0]==3: return Resp('<html>')
    return Resp(body('gfs_global',run))
n=W.Net(KEY, sleep=slept.append, opener=op); ln=n.fc('gfs_global',run); out.append([ln['n'], calls[0], slept])
def op2(url): raise http(403)
try: W.Net(KEY, sleep=slept.append, opener=op2).fc('gfs_global',run)
except W.Fatal as e: out.append(str(e))
def op3(url): raise RuntimeError('x '+url)
try: W.Net(KEY, sleep=lambda s: None, opener=op3).fc('gfs_global',run)
except W.Retry as e:
    import traceback; out.append([str(e), KEY in str(e), KEY in ''.join(traceback.format_exception(e)), e.__suppress_context__])
def op4(url): raise http(400, json.dumps({'error':True,'reason':'Invalid value: nonsense '+KEY}))
try: W.Net(KEY, sleep=lambda s: None, opener=op4).fc('gfs_global',run)
except W.Fatal as e: out.append([str(e), KEY in str(e)])
print(json.dumps(out))`);
  assert.deepEqual(r, [[false, 'run-not-available'], [5, 4, [2, 5, 15]], 'ο πάροχος αρνήθηκε την πρόσβαση (HTTP 403)', ['RuntimeError', false, false, true], ['ο πάροχος απέρριψε το αίτημα (HTTP 400, όχι «η έκδοση δεν υπάρχει»)', false]]);
});

test('write: γράφει μόνο ό,τι λείπει, παραλείπει ό,τι υπάρχει, και ένα μοντέλο που απέτυχε δεν γράφεται καθόλου· σύνοψη χωρίς κλειδί', () => {
  const r = py(`os.environ['OM_KEY']=KEY; os.environ['GITHUB_SHA']='deadbeefcafe0000'
d=tempfile.mkdtemp(); out=os.path.join(d,'out'); data=os.path.join(d,'data'); W.main(['--mode','write','--months','2026-04','--out',data], net=net(boom={x for x in ['2026-04-05T03:00']}))
import shutil
for m in ('ecmwf_ifs','gfs_global'): shutil.rmtree(os.path.join(data,'fc',m)); shutil.rmtree(os.path.join(data,'manifest',m))
shutil.rmtree(os.path.join(data,'manifest','metar-catalog'))
n=net(gone={'2026-04-02T00:00'}, boom={'2026-04-05T03:00'}, metar_empty={'LGKP'})
rc=W.main(['--mode','write','--months','2026-04','--out',out,'--data',data], net=n)
files=sorted(os.path.relpath(os.path.join(a,f),out) for a,_,fs in os.walk(out) for f in fs)
man=json.load(open(os.path.join(out,'manifest/ecmwf_ifs/2026-04.json'))); mm=json.load(open(os.path.join(out,'manifest/metar-catalog/LCLK/2026-04.json'))); st=json.load(open(os.path.join(out,'state.json')))
allt=''.join(open(os.path.join(out,f),'rb').read().decode('utf-8','replace') for f in files if not f.endswith('.gz'))
fcurls=[u for u in n.seen if 'open-meteo' in u]
print(json.dumps([rc, [f for f in files if f.startswith('fc/')], len([f for f in files if f.startswith('metar/')]), len([f for f in files if f.startswith('manifest/metar-catalog/')]), 'manifest/icon_eu/2026-04.json' in files, 'manifest/metar-catalog/LGKP/2026-04.json' in files,
 man['ok'], man['nodata'], man['runs'][0], man['tool_commit'], mm['rows'], mm['km_apart']<2, st['written'], st['failed'], KEY in allt, 'apikey=' in allt.replace('apikey=***',''),
 len({q(u)['models'] for u in fcurls}), all(len(q(u)['models'].split(','))==1 for u in fcurls), 'icon_global' in {q(u)['models'] for u in fcurls}]))`);
  assert.deepEqual(r, [0, ['fc/ecmwf_ifs/2026-04.jsonl.gz', 'fc/gfs_global/2026-04.jsonl.gz'], 0, 9, false, false,
    115, 1, { run: '2026-04-02T00:00', status: 'nodata', reason: 'run-not-available' }, 'deadbeefcafe', 3, true, 2, 2, false, false, 3, true, false]);
});

test('write χωρίς κλειδί ή με άρνηση πρόσβασης: σταματά, δεν γράφει δεδομένα, κωδικός εξόδου 1', () => {
  const r = py(`d=tempfile.mkdtemp(); o1=os.path.join(d,'a'); o2=os.path.join(d,'b')
os.environ['OM_KEY']=''; rc1=W.main(['--mode','write','--months','2026-04','--out',o1], net=net())
os.environ['OM_KEY']=KEY
def op(url): raise http(401)
rc2=W.main(['--mode','write','--months','2026-04','--out',o2], net=W.Net(KEY, sleep=lambda s: None, opener=op))
print(json.dumps([rc1, rc2, os.path.isdir(os.path.join(o1,'fc')), os.path.isdir(os.path.join(o2,'fc')), 'λείπει το OM_KEY' in open(os.path.join(o1,'summary.md')).read(), 'HTTP 401' in open(os.path.join(o2,'summary.md')).read()]))`);
  assert.deepEqual(r, [1, 1, false, false, true, true]);
});

test('verify: 20 εκδόσεις ανά μοντέλο· ίδιες → καθαρό· αν μία διαφέρει, κρατιέται ΧΩΡΙΣΤΑ και γράφεται ΣΤΟΠ', () => {
  const r = py(`os.environ['OM_KEY']=KEY; d=tempfile.mkdtemp(); out=os.path.join(d,'out'); W.main(['--mode','write','--months','2026-04','--out',out], net=net())
v1=os.path.join(d,'v1'); v2=os.path.join(d,'v2')
rc1=W.main(['--mode','verify','--months','2026-04','--out',v1,'--data',out], net=net())
rc2=W.main(['--mode','verify','--months','2026-04','--out',v2,'--data',out], net=net(drift={'2026-04-02T00:00'}))
rc3=W.main(['--mode','verify','--months','2026-05','--out',os.path.join(d,'v3'),'--data',out], net=net())
j1=json.load(open(os.path.join(v1,'verify',[f for f in os.listdir(os.path.join(v1,'verify')) if f.endswith('.json')][0])))
f2=sorted(os.listdir(os.path.join(v2,'verify'))); j2=json.load(open(os.path.join(v2,'verify',[f for f in f2 if f.endswith('.json')][0])))
print(json.dumps([rc1, rc2, rc3, [j1['models'][m]['checked'] for m in W.MODELS], [j1['models'][m]['same'] for m in W.MODELS], [len(j2['models'][m]['diff']) for m in W.MODELS], len(f2), 'ΣΤΟΠ' in open(os.path.join(v2,'summary.md')).read(), 'ΣΤΟΠ' in open(os.path.join(v1,'summary.md')).read(), W.pick_even(list(range(100)),20)[0], W.pick_even(list(range(100)),20)[-1], len(set(W.pick_even(list(range(100)),20)))]))`);
  assert.deepEqual(r, [0, 0, 1, [20, 20, 20, 20], [20, 20, 20, 20], [1, 1, 1, 1], 2, true, false, 0, 99, 20]);
});

test('workflow: μόνο με το χέρι, μόνο από main· το κλειδί μόνο στο βήμα λήψης, που δεν έχει εγγραφή· το publish χωρίς κλειδί, χωρίς force', () => {
  assert.doesNotMatch(WFC, /schedule:|cron:|pull_request|push:/);
  assert.match(WFC, /on:\s*\n\s*workflow_dispatch:/);
  assert.match(WFC, /\npermissions: \{\}\n/);
  const [, fetch, publish] = WFC.match(/\n  fetch:\n([\s\S]*?)\n  publish:\n([\s\S]*)$/);
  assert.equal((WFC.match(/secrets\.OM_KEY/g) || []).length, 1);
  assert.match(fetch, /secrets\.OM_KEY/); assert.doesNotMatch(publish, /OM_KEY/);
  assert.match(fetch, /permissions:\s*\n\s*contents: read/); assert.doesNotMatch(fetch, /contents: write/);
  assert.match(publish, /permissions:\s*\n\s*contents: write/);
  assert.match(fetch, /if: github\.ref == 'refs\/heads\/main'/); assert.match(publish, /github\.ref == 'refs\/heads\/main'/);
  assert.match(fetch, /persist-credentials: false/);
  assert.doesNotMatch(WFC, /--force|push -f|push .*\+HEAD|--force-with-lease/);
  assert.match(publish, /git push -q origin HEAD:refs\/heads\/vf-retro-data/);
  assert.match(publish, /Υπάρχει ήδη στο κλαδί/);
  for (const u of WFC.match(/uses: \S+/g)) assert.match(u, /@[0-9a-f]{40}$/, u);
  // οι τιμές που γράφει ο χρήστης φτάνουν στο κέλυφος ΜΟΝΟ ως μεταβλητές περιβάλλοντος, ποτέ μέσα στο κείμενο της εντολής
  for (const run of WFC.match(/run: \|\n(?:\s{10,}.*\n?)+/g)) assert.doesNotMatch(run, /\$\{\{/, run.slice(0, 80));
  assert.doesNotMatch(WFC, /set -x|printenv|env \|/);
});

test('το εργαλείο δεν τυπώνει ποτέ διεύθυνση και δεν αγγίζει βάση ή άλλα αρχεία του repo', () => {
  assert.doesNotMatch(SRC, /log\([^)]*url|print\([^)]*url/i);
  assert.doesNotMatch(SRC, /supabase|psycopg|subprocess|os\.system/);
  assert.match(SRC, /raise Retry\(type\(e\)\.__name__\) from None/);
});

test('έκδοση με όλες τις τιμές null μετριέται ως «χωρίς τιμές» (λείπει), όχι ως εντάξει· μήνας μόνο με τέτοιες δεν γράφεται', () => {
  const r = py(`runs=W.runs_of('gfs_global','2026-04',END); now=R('2026-12-25T08:00')
def nul(x):
    ln=W.parse_fc(body('gfs_global',x),'gfs_global',x)
    for p in ln['pts'].values(): p['ws']=[None]*ln['n']
    return ln
res={W.run_iso(x): (nul(x) if i<8 else W.parse_fc(body('gfs_global',x),'gfs_global',x)) for i,x in enumerate(runs)}
b,m=W.build_month('gfs_global','2026-04',END,res,'abc',now)
try: W.build_month('gfs_global','2026-04',END,{W.run_iso(x): nul(x) for x in runs},'abc',now); e='ok'
except W.RetroErr as x: e=str(x)
print(json.dumps([m['ok'], m['empty'], m['nodata'], m['missing_pct'], m['over_limit'], m['runs'][0]['status'], len(W.read_month(b)), e]))`);
  assert.deepEqual(r, [108, 8, 0, 6.9, true, 'empty', 116, 'καμία έκδοση δεν έχει τιμές ανέμου']);
});

test('κάθε «δεν υπάρχει» ξαναρωτιέται μία φορά στο τέλος του μήνα· αν τότε έρθει, γράφεται κανονικά', () => {
  const r = py(`first=[True]
def op(url):
    d=q(url)
    if d['run']=='2026-04-03T06:00' and first[0]:
        first[0]=False; raise http(400, json.dumps({'reason':'The requested model run is not available.'}))
    if d['run']=='2026-04-04T06:00': raise http(400, json.dumps({'reason':'The requested model run is not available.'}))
    return Resp(body(d['models'], R(d['run'])))
n=W.Net(KEY, sleep=lambda s: None, opener=op); res=W.fetch_month(n,'gfs_global','2026-04',END)
print(json.dumps([isinstance(res['2026-04-03T06:00'],dict), list(res['2026-04-04T06:00']), n.n]))`);
  assert.deepEqual(r, [true, ['nodata', 'run-not-available'], 118]);
});

test('ό,τι κι αν γράψει ο πάροχος σε σφάλμα (κλειδί, κομμάτι του, εντολές του runner) δεν φτάνει σε έξοδο, σύνοψη ή αρχείο', () => {
  const r = py(`import subprocess
evil='bad key '+KEY[:8]+' '+KEY.lower()+chr(10)+'::warning::x apikey='+KEY
code='\\n'.join(['import sys,io,json,urllib.error','sys.path.insert(0,%r); import wind_retro as W' % os.path.dirname(W.__file__),'EVIL=%r' % evil,'def op(url):',
 '    if "T06%3A00" in url or "T06:00" in url: raise urllib.error.HTTPError(url,400,"m",{},io.BytesIO(json.dumps({"reason":"The requested model run is not available. "+EVIL}).encode()))',
 '    if "T12%3A00" in url or "T12:00" in url: raise RuntimeError("boom "+url)',
 '    raise urllib.error.HTTPError(url,400,"m",{},io.BytesIO(json.dumps({"reason":EVIL}).encode()))',
 'sys.exit(W.main(["--mode","probe","--months","2026-04","--out",sys.argv[1]], net=W.Net(%r, sleep=lambda s: None, opener=op)))' % KEY])
d=tempfile.mkdtemp(); p=subprocess.run([sys.executable,'-c',code,d],capture_output=True,text=True,env=dict(os.environ,OM_KEY=KEY))
allt=p.stdout+p.stderr+open(os.path.join(d,'summary.md')).read()
print(json.dumps([p.returncode, KEY in allt, KEY[:8] in allt, '::warning::' in allt, 'apikey' in allt, 'HTTP 400' in allt, sorted(os.listdir(d))]))`);
  assert.deepEqual(r, [1, false, false, false, false, true, ['summary.md']]);
});

test('ΣΤΟΠ που ισχύει: όσο υπάρχει δεύτερο κατέβασμα που διέφερε, το write δεν γράφει τίποτα· το πρώτο αρχείο μένει ίδιο· έκδοση που χάθηκε μετρά ως διαφορά', () => {
  const r = py(`os.environ['OM_KEY']=KEY; d=tempfile.mkdtemp(); out=os.path.join(d,'out'); W.main(['--mode','write','--months','2026-04','--out',out], net=net())
before=open(os.path.join(out,'fc/gfs_global/2026-04.jsonl.gz'),'rb').read()
v=os.path.join(d,'v'); W.main(['--mode','verify','--months','2026-04','--out',v,'--data',out], net=net(gone={'2026-04-02T00:00'}))
j=json.load(open(os.path.join(v,'verify',[f for f in os.listdir(os.path.join(v,'verify')) if f.endswith('.json')][0])))
import shutil; shutil.copytree(os.path.join(v,'verify'), os.path.join(out,'verify'))
o2=os.path.join(d,'o2'); rc=W.main(['--mode','write','--months','2026-05','--out',o2,'--data',out], net=net())
print(json.dumps([j['models']['gfs_global']['diff'][0]['now'], len(j['models']['gfs_global']['diff'][0]['was']), rc, os.path.isdir(os.path.join(o2,'fc')), 'ΣΤΟΠ' in open(os.path.join(o2,'summary.md')).read(), before==open(os.path.join(out,'fc/gfs_global/2026-04.jsonl.gz'),'rb').read()]))`);
  assert.deepEqual(r, ['nodata', 16, 1, false, true, true]);
});

test('METAR: τα ίδια τα αρχεία γράφονται μόνο με --metar data· άρνηση πρόσβασης στη μέση κρατά όσους μήνες ολοκληρώθηκαν', () => {
  const r = py(`os.environ['OM_KEY']=KEY; d=tempfile.mkdtemp(); o=os.path.join(d,'o'); W.main(['--mode','write','--months','2026-04','--metar','data','--out',o], net=net())
n=[0]
def op(url):
    n[0]+=1
    if n[0]>150: raise http(403)
    return Resp(body(q(url)['models'], R(q(url)['run'])))
o2=os.path.join(d,'o2'); rc=W.main(['--mode','write','--months','2026-04','--out',o2], net=W.Net(KEY, sleep=lambda s: None, opener=op))
print(json.dumps([os.path.isfile(os.path.join(o,'metar/LCLK/2026-04.csv.gz')), json.load(open(os.path.join(o,'manifest/metar/LCLK/2026-04.json')))['stored'], rc, sorted(os.listdir(os.path.join(o2,'fc'))), 'σταμάτησε εδώ' in open(os.path.join(o2,'summary.md')).read()]))`);
  assert.deepEqual(r, [true, true, 0, ['ecmwf_ifs'], true]);
});

test('resume: κατάλογος χωρίς το αρχείο του ή με άλλο αποτύπωμα = ΣΤΟΠ πριν από κάθε λήψη· οι συντεταγμένες των 10 σημείων είναι οι ελεγμένες', () => {
  const r = py(`os.environ['OM_KEY']=KEY; d=tempfile.mkdtemp(); data=os.path.join(d,'data'); W.main(['--mode','write','--months','2026-04','--out',data], net=net())
f=os.path.join(data,'fc/icon_eu/2026-04.jsonl.gz'); open(f,'ab').write(b'x'); n=net()
rc=W.main(['--mode','write','--months','2026-04,2026-05','--out',os.path.join(d,'o'),'--data',data], net=n)
os.remove(f); n2=net(); rc2=W.main(['--mode','write','--months','2026-05','--out',os.path.join(d,'o2'),'--data',data], net=n2)
man=json.load(open(os.path.join(data,'manifest/gfs_global/2026-04.json')))
print(json.dumps([rc, len(n.seen), 'ΣΤΟΠ' in open(os.path.join(d,'o','summary.md')).read(), rc2, man['coverage']['LGPA']['ws'], man['coverage']['LGPA']['wg'], [list(p) for p in W.POINTS]]))`);
  assert.deepEqual(r, [1, 0, true, 0, 580, 464, [['LCPH', 34.7154, 32.4791], ['LCLK', 34.8735, 33.6173], ['LCRA', 34.5904, 32.9879], ['LGKP', 35.4214, 27.146], ['LGSR', 36.3992, 25.4793],
    ['LGPA', 37.0206, 25.1132], ['LGSO', 37.4228, 24.9509], ['LGLM', 39.9171, 25.2363], ['LGIR', 35.3397, 25.1803], ['LGRP', 36.4054, 28.0862]]]);
});

test('METAR: απάντηση που δεν φτάνει ως τα άκρα του μήνα θεωρείται κομμένη και δεν γράφεται· στον κατάλογο μπαίνουν πρώτη και τελευταία ώρα', () => {
  const r = py(`H='station,valid,lon,lat,elevation,sknt,drct,gust,metar\\n'
def t(days):
    try: return list(W.parse_metar(H+''.join('LCLK,2026-04-%02d 00:20,33.6,34.87,2.0,7.0,230.0,M,x\\n'%k for k in days),'LCLK','2026-04',END))
    except W.Retry as e: return str(e)
print(json.dumps([t([2,15,30]), t([3,28]), t([2,15,20]), t([9,30]), t([]), dict(W.metar_params('LGIR','2026-04',END))['sts'], dict(W.metar_params('LGIR','2026-04',END))['ets']]))`);
  assert.deepEqual(r, [[3, 34.87, 33.6, '2026-04-02 00:20', '2026-04-30 00:20'], [2, 34.87, 33.6, '2026-04-03 00:20', '2026-04-28 00:20'], 'METAR που δεν καλύπτει τον μήνα', 'METAR που δεν καλύπτει τον μήνα', 'κενή απάντηση METAR', '2026-04-02T00:00:00Z', '2026-05-01T00:00:00Z']);
});

test('μερική εκτέλεση: ό,τι ολοκληρώθηκε φυλάγεται, αλλά σημαίνεται «partial» και το workflow βγαίνει κόκκινο· καθαρή εκτέλεση δεν σημαίνεται', () => {
  const r = py(`os.environ['OM_KEY']=KEY; d=tempfile.mkdtemp(); o=[os.path.join(d,str(i)) for i in range(4)]
W.main(['--mode','write','--months','2026-04','--out',o[0]], net=net())
t=[0.0]
def slow(url): t[0]+=100; return Resp(body(q(url)['models'], R(q(url)['run'])))
rc=W.main(['--mode','write','--months','2026-04,2026-05','--out',o[1]], net=W.Net(KEY, sleep=lambda s: None, opener=slow, clock=lambda: t[0]))
W.main(['--mode','verify','--months','2026-04','--out',o[2],'--data',o[0]], net=net())
W.main(['--mode','verify','--months','2026-04','--out',o[3],'--data',o[0]], net=net(drift={'2026-04-02T00:00'}))
print(json.dumps([[os.path.isfile(os.path.join(x,'partial')) for x in o], rc, os.listdir(os.path.join(o[1],'fc')), 'τέλειωσε ο χρόνος' in open(os.path.join(o[1],'summary.md')).read()]))`);
  assert.deepEqual(r, [[false, true, false, true], 0, ['ecmwf_ifs'], true]);
  const v = WFC.split('\n  verdict:\n')[1];
  assert.match(v, /needs\.fetch\.outputs\.partial == '1'/); assert.match(v, /exit 1/); assert.doesNotMatch(v, /secrets\./);
  assert.doesNotMatch(WFC, /out\/partial\s*\n\s*(out\/|if-no)/);
  assert.match(SRC, /MAX_MIN = 200/); assert.match(WFC, /timeout-minutes: 240/);
});

test('METAR με πραγματικό κενό στα άκρα: φυλάγεται μόνο αν έρθει δύο φορές ίδιο, με edges_ok=false· αλλαγή μοντέλου ECMWF στον κατάλογο', () => {
  const r = py(`H='station,valid,lon,lat,elevation,sknt,drct,gust,metar\\n'
def row(k): return 'LGKP,2026-04-%02d 00:20,27.1,35.4,2.0,7.0,230.0,M,x\\n'%k
def run(seq):
    it=iter(seq); n=W.Net(KEY, sleep=lambda s: None, opener=lambda u: Resp(H+''.join(row(k) for k in next(it))))
    text,x=n.metar('LGKP','2026-04',END); return [x[0], x[-1], n.n]
d=tempfile.mkdtemp(); W.main(['--mode','probe','--months','2026-04','--out',d], net=net())
runs=W.runs_of('ecmwf_ifs','2026-05',END); res={W.run_iso(x): W.parse_fc(body('ecmwf_ifs',x),'ecmwf_ifs',x) for x in runs}
b,m=W.build_month('ecmwf_ifs','2026-05',END,res,'abc',R('2026-12-25T08:00'))
print(json.dumps([run([[9,12],[9,12]]), run([[9,12],[2,15,30]]), run([[2,30]]), m['model_changes'][0]['from_run']]))`);
  assert.deepEqual(r, [[2, false, 2], [3, true, 2], [2, true, 1], '2026-05-12T06:00']);
});

test('verify που κόβεται ή δεν παίρνει απάντηση: οι διαφορές που βρέθηκαν γράφονται (το ΣΤΟΠ ισχύει) και η εκτέλεση δεν φαίνεται καθαρή', () => {
  const r = py(`os.environ['OM_KEY']=KEY; d=tempfile.mkdtemp(); o=os.path.join(d,'o'); W.main(['--mode','write','--months','2026-04','--out',o], net=net())
def go(name, op):
    v=os.path.join(d,name); rc=W.main(['--mode','verify','--months','2026-04','--out',v,'--data',o], net=W.Net(KEY, sleep=lambda s: None, opener=op))
    j=[f for f in os.listdir(os.path.join(v,'verify')) if f.endswith('.json')][0]; rep=json.load(open(os.path.join(v,'verify',j)))
    return [rc, os.path.isfile(os.path.join(v,'partial')), rep['complete'], any('.diff.' in f for f in os.listdir(os.path.join(v,'verify')))]
base,_=fake(drift={'2026-04-02T00:00'}); n=[0]
def cut(url):
    n[0]+=1
    if n[0]>5: raise http(403)
    return base(url)
def dead(url): raise http(503)
clean,_=fake()
print(json.dumps([go('cut',cut), go('dead',dead), go('clean',clean)]))`);
  assert.deepEqual(r, [[0, true, false, true], [0, true, false, false], [0, false, true, false]]);
});

test('METAR: κενά μέσα στον μήνα και χαμένο αρχείο φαίνονται· location_id σε λάθος θέση απορρίπτεται', () => {
  const r = py(`os.environ['OM_KEY']=KEY; d=tempfile.mkdtemp(); o=os.path.join(d,'o'); W.main(['--mode','write','--months','2026-04','--metar','data','--out',o], net=net())
m=json.load(open(os.path.join(o,'manifest/metar/LCLK/2026-04.json'))); os.remove(os.path.join(o,'metar/LCLK/2026-04.csv.gz'))
o2=os.path.join(d,'o2'); rc=W.main(['--mode','write','--months','2026-04','--metar','data','--out',o2,'--data',o], net=net())
run=R('2026-04-10T12:00'); b=json.loads(body('gfs_global',run))
for i,x in enumerate(b):
    if i: x['location_id']=i
ok=W.parse_fc(json.dumps(b),'gfs_global',run)['n']; b[1]['location_id'],b[2]['location_id']=2,1
try: W.parse_fc(json.dumps(b),'gfs_global',run); bad='ok'
except W.Retry: bad='retry'
print(json.dumps([len(m['days_without_obs']), m['days_without_obs'][0], 'disclaimer' in m['source'], rc, 'ΣΤΟΠ' in open(os.path.join(o2,'summary.md')).read(), ok, bad]))`);
  assert.deepEqual(r, [26, '2026-04-03', true, 1, true, 5, 'retry']);
});

test('άδεια έκδοση με μονάδα «undefined» και όλα null = «χωρίς τιμές»· «undefined» με έστω μία τιμή απορρίπτεται· ο μήνας γράφεται', () => {
  const r = py(`run=R('2026-12-13T00:00')
def und(x, keep=False, only=99, u='undefined'):
    b=json.loads(body('icon_global',x))
    for p in b[:only]:
        for k in ('wind_speed_10m','wind_direction_10m','wind_gusts_10m'):
            p['hourly_units'][k]=u; p['hourly'][k]=[None]*5
    if keep: b[4]['hourly']['wind_gusts_10m'][2]=7.0
    return json.dumps(b)
st=W.line_stats(W.parse_fc(und(run),'icon_global',run))
def tr(x):
    try: W.parse_fc(x,'icon_global',run); return 'ok'
    except W.Retry: return 'retry'
bad=[tr(und(run,True)), tr(und(run,only=1)), tr(und(run,u='km/h')), tr(und(run))]
c=[0]
def op(url):
    r2=q(url)['run']; c[0]+=r2=='2026-12-13T00:00'
    return Resp(und(R(r2)) if (r2=='2026-12-13T00:00' and c[0]==1) else body('icon_global',R(r2)))
again=W.line_stats(W.fetch_month(W.Net(KEY,sleep=lambda s: None,opener=op),'icon_global','2026-12',END)['2026-12-13T00:00'])['status']
runs=W.runs_of('icon_global','2026-12',END); res={W.run_iso(x): W.parse_fc(und(x) if W.run_iso(x) in ('2026-12-13T00:00','2026-12-14T12:00') else body('icon_global',x),'icon_global',x) for x in runs}
b,m=W.build_month('icon_global','2026-12',END,res,'abc',R('2026-12-25T08:00'))
print(json.dumps([st['status'], st['n'], bad, again, c[0], m['ok'], m['empty'], m['missing_pct'], m['excluded_for_model'], m['stem']]))`);
  assert.deepEqual(r, ['empty', 5, ['retry', 'retry', 'retry', 'ok'], 'ok', 2, 82, 2, 2.38, false, '2026-12.to21']);
});
