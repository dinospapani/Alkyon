// m-wx-agree-dl (Dinos 26/12/2026 10:18 «Ναι», Ε8.37): λήψη των 20 σημείων θάλασσας του κλειδωμένου πρωτοκόλλου wx-agree-v1 με το ίδιο εργαλείο.
// Χωρίς δίκτυο και χωρίς κλειδί. Το PRE είναι του m-wind-retro.test.mjs, μόνο που δίνει όσες ώρες ζητήθηκαν.
import test from 'node:test'; import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import path from 'node:path'; import fs from 'node:fs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const KEY = 'S3cr3t/K+y=abc';
const PRE = `import sys,json,os,io,tempfile,gzip,urllib.parse,urllib.error,datetime as dt
sys.path.insert(0, ${JSON.stringify(path.join(ROOT, 'tools'))}); import wind_retro as W
SHORT=0; U=dt.timezone.utc; KEY=${JSON.stringify(KEY)}; END=dt.date(2026,12,21)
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
        b=json.loads(body(d['models'], R(d['run']), n=SHORT or int(d['forecast_hours'])))
        if d['run'] in drift: b[0]['hourly']['wind_speed_10m'][0]=99.9
        return Resp(json.dumps(b))
    return op, seen
def net(**k):
    op,seen=fake(**k); n=W.Net(KEY, sleep=lambda s: None, opener=op); n.seen=seen; return n
`;
const py = (code, env = {}) => JSON.parse(execFileSync('python3', ['-c', PRE + code], { encoding: 'utf8', env: { ...process.env, OM_KEY: '', ...env }, maxBuffer: 64 * 1024 * 1024 }).trim().split('\n').pop());
const WF = fs.readFileSync(path.join(ROOT, '.github/workflows/wind-retro-sync.yml'), 'utf8').replace(/^\s*#.*$/gm, '');

test('sea20: 3 μοντέλα, μόνο 12Z, 263 εκδόσεις 2/4–20/12, 789 αιτήματα ανά σύνολο· οι 37 ώρες φτάνουν ως τις 19:00 τοπική της επόμενης', () => {
  const r = py(`W.use_set('sea20-sea'); E=dt.date(2026,12,20); ms=['2026-%02d'%m for m in range(4,13)]
rs=[x for m in ms for x in W.runs_of('icon_eu',m,E)]
from zoneinfo import ZoneInfo
need=max((dt.datetime(d.year,d.month,d.day,19,tzinfo=ZoneInfo('Asia/Nicosia'))-x).total_seconds()/3600 for x in rs for d in [x.date()+dt.timedelta(days=1)])
print(json.dumps([sorted(W.MODELS), len(rs), sum(len(W.runs_of(k,m,E)) for k in W.MODELS for m in ms), W.run_iso(rs[0]), W.run_iso(rs[-1]), {x.hour for x in rs}=={12}, need, W.MODELS['icon_eu']['hours'], W.stem('2026-12',E)]))`);
  assert.deepEqual(r, [['ecmwf_ifs', 'gfs_global', 'icon_eu'], 263, 789, '2026-04-02T12:00', '2026-12-20T12:00', true, 29, 37, '2026-12.to20']);
});

test('sea20: τα 20 σημεία του κλειδωμένου πρωτοκόλλου, και το κελί του αιτήματος ακολουθεί το σύνολο', () => {
  const r = py(`out=[]
for n in ('sea20-land','sea20-sea'):
    W.use_set(n); p=dict(W.params('icon_eu',R('2026-07-10T12:00'))); out.append([p['cell_selection'],p['forecast_hours'],p['latitude'],p['longitude'],p['wind_speed_unit'],W.man_rel('icon_eu','2026-07')])
try: W.use_set('x'); out.append('ok')
except W.RetroErr: out.append('err')
print(json.dumps(out))`);
  const la = '35.0700,34.9500,34.6700,34.6200,34.6600,34.7000,34.9300,34.9200,35.0500,34.5800,37.7200,38.2800,39.2500,40.0500,38.0500,37.0700,36.1500,35.1800,35.4800,38.1500';
  const lo = '32.4200,32.2400,32.3200,32.8000,33.0900,33.3400,33.7000,34.1200,34.0900,33.6800,23.4200,24.0500,22.9700,23.5200,24.7200,25.3100,28.1700,23.5800,25.1700,20.2700';
  assert.deepEqual(r, [['land', '37', la, lo, 'kn', 'manifest/sea20-land/icon_eu/2026-07.json'], ['sea', '37', la, lo, 'kn', 'manifest/sea20-sea/icon_eu/2026-07.json'], 'err']);
});

test('sea20 write: γράφει μόνο στους δικούς του φακέλους, χωρίς METAR, χωρίς να πειράζει ή να μπερδεύει αεροδρόμια ή το άλλο σύνολο· δεύτερη φορά παραλείπει', () => {
  const r = py(`os.environ['OM_KEY']=KEY
d=tempfile.mkdtemp(); data=os.path.join(d,'data'); a=['--mode','write','--months','2026-04','--end','2026-12-20']
os.makedirs(os.path.join(data,'fc/icon_eu')); open(os.path.join(data,'fc/icon_eu/2026-04.jsonl.gz'),'w').write('old')
n=net(gone={'2026-04-09T12:00'}); c=W.main(a+['--set','sea20-sea','--out',os.path.join(d,'o1'),'--data',data], net=n)
fs=sorted(os.path.relpath(os.path.join(p,f),os.path.join(d,'o1')) for p,_,ff in os.walk(os.path.join(d,'o1')) for f in ff)
m=json.load(open(os.path.join(d,'o1/manifest/sea20-sea/icon_eu/2026-04.json'))); L=W.read_month(open(os.path.join(d,'o1',m['file']),'rb').read())
n2=net(); c2=W.main(a+['--set','sea20-sea','--out',os.path.join(d,'o2'),'--data',os.path.join(d,'o1')], net=n2)
txt=''.join(open(os.path.join(d,'o1',f),encoding='utf-8').read() for f in fs if f.endswith(('.json','.md')))
print(json.dumps([c, fs, sum('mesonet' in u for u in n.seen), {q(u)['cell_selection'] for u in n.seen}=={'sea'}, m['set'], m['expected'], m['nodata'], m['excluded_for_model'], len(L), sorted(L[0]['pts'])[0], len(L[0]['pts']), 'wx-agree-v1' in m['rule'], c2, len(n2.seen), KEY in txt or 'apikey' in txt.replace('apikey=***','')]))`);
  const f = (k, m) => `${k}/sea20-sea/${m}/2026-04.${k === 'fc' ? 'jsonl.gz' : 'json'}`;
  assert.deepEqual(r, [0, ['README.md', ...['ecmwf_ifs', 'gfs_global', 'icon_eu'].map(m => f('fc', m)), ...['ecmwf_ifs', 'gfs_global', 'icon_eu'].map(m => f('manifest', m)), 'state.json', 'summary.md'],
    0, true, 'sea20-sea', 29, 1, false, 28, 'CY01', 20, true, 0, 0, false]);
});

test('sea20 verify: διαβάζει το δικό του σύνολο· διαφορά → αρχείο diff και μερική εκτέλεση', () => {
  const r = py(`os.environ['OM_KEY']=KEY
d=tempfile.mkdtemp(); data=os.path.join(d,'data'); a=['--months','2026-04','--end','2026-12-20','--set','sea20-land']
W.main(['--mode','write','--out',data]+a, net=net()); n=net(drift={'2026-04-02T12:00'}); c=W.main(['--mode','verify','--out',os.path.join(d,'v'),'--data',data]+a, net=n)
v=[f for f in os.listdir(os.path.join(d,'v/verify'))]; rep=json.load(open(os.path.join(d,'v/verify',[f for f in v if f.endswith('.json')][0])))
print(json.dumps([rep['set'], {k:[x['checked'],len(x['diff'])] for k,x in rep['models'].items()}, any('.diff.' in f for f in v), os.path.isfile(os.path.join(d,'v/partial')), {q(u)['cell_selection'] for u in n.seen}=={'land'}]))`);
  assert.deepEqual(r, ['sea20-land', { icon_eu: [20, 1], ecmwf_ifs: [20, 1], gfs_global: [20, 1] }, true, true, true]);
});

test('workflow: το σύνολο περνά μόνο μέσα από έλεγχο λίστας, προεπιλογή τα αεροδρόμια, και στα δύο σκέλη', () => {
  assert.match(WF, /\n      set:\n[\s\S]*?options: \[airports, sea20-land, sea20-sea\]\n        default: airports\n/);
  assert.match(WF, /case "\$SET" in airports\|sea20-land\|sea20-sea\) ;; \*\) echo [^\n]*exit 1;; esac/);
  assert.equal((WF.match(/--set "\$SET"/g) || []).length, 2); assert.equal((WF.match(/inputs\.set/g) || []).length, 1);
});

test('sea20: λάθος end ή ξεχασμένο set σταματά πριν από κάθε αίτημα· verify μήνα που δεν γράφτηκε βγαίνει κόκκινο', () => {
  const r = py(`os.environ['OM_KEY']=KEY
d=tempfile.mkdtemp(); out=[]
def go(*x):
    n=net(); c=W.main(['--out',os.path.join(d,str(len(out))),'--months','2026-04']+list(x), net=n); out.append([c,len(n.seen)])
go('--mode','write','--end','2026-12-20'); go('--mode','probe','--end','2026-12-20')
go('--mode','write','--set','sea20-sea'); go('--mode','probe','--set','sea20-sea'); go('--mode','verify','--set','sea20-sea','--end','2026-12-19')
go('--mode','verify','--set','sea20-sea','--end','2026-12-20','--data',d)
go('--mode','probe','--set','sea20-sea','--end','2026-12-20')
print(json.dumps(out))`);
  assert.deepEqual(r, [[1, 0], [1, 0], [1, 0], [1, 0], [1, 0], [1, 0], [0, 3]]);
});

test('sea20: κοντή απάντηση δεν γράφεται ποτέ· κενές τιμές μέσα σε έκδοση φαίνονται στη σύνοψη', () => {
  const r = py(`os.environ['OM_KEY']=KEY
d=tempfile.mkdtemp(); a=['--mode','write','--months','2026-04','--end','2026-12-20','--set','sea20-sea']
c0=W.main(a+['--out',os.path.join(d,'a')], net=net()); s0=open(os.path.join(d,'a/summary.md'),encoding='utf-8').read()
SHORT=12; c1=W.main(a+['--out',os.path.join(d,'b')], net=net()); wrote=os.path.isdir(os.path.join(d,'b/fc')); SHORT=0
n=net(); op0=n.open
def op(url):
    b=json.loads(op0(url).t)
    if q(url)['run']=='2026-04-05T12:00': b[2]['hourly']['wind_speed_10m'][3]=None
    return Resp(json.dumps(b))
n.open=op; c2=W.main(a+['--out',os.path.join(d,'c')], net=n); s2=open(os.path.join(d,'c/summary.md'),encoding='utf-8').read()
print(json.dumps([c0, 'κενές' in s0, c1, wrote, c2, s2.count('⚠ 1 κενές τιμές ανέμου')]))`);
  assert.deepEqual(r, [0, false, 1, false, 0, 3]);
});
