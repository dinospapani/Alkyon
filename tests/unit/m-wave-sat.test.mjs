// m-wave-sat (Dinos 21/12 22:14 «Ναι»): λήψη δορυφορικών μετρήσεων ύψους κύματος (Copernicus) για το κουτί του πλέγματος.
// Εδώ ελέγχεται η καθαρή λογική του tools/sat_wave.py (χωρίς δίκτυο, χωρίς λογαριασμό, χωρίς netCDF4) και οι κανόνες του workflow.
import test from 'node:test'; import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import path from 'node:path'; import fs from 'node:fs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const PRE = `import sys,json,os,tempfile,datetime as dt; sys.path.insert(0, ${JSON.stringify(path.join(ROOT, 'tools'))}); import sat_wave as S
U=dt.timezone.utc
def T(s): return dt.datetime.strptime(s,'%Y-%m-%dT%H:%M:%S').replace(tzinfo=U)
def W(a,b,p): return (T(a),T(b),T(p))
def P(t,la=35.0,lo=33.0,v=1.0,vu=1.0,w=5.0,un=None): return (T(t),la,lo,v,vu,w,un)
def F(sat,rate,win,pts,ds=None):
    rows,out=S.crop(pts,sat,win)
    return {'dataset':ds or ('ds_'+sat+'_'+rate),'sat':sat,'rate':rate,'file':'f.nc','path':'/p/f.nc','src_start':win[0].strftime(S.FMT),'src_end':win[1].strftime(S.FMT),
            'src_prod':win[2].strftime(S.FMT),'aligned':S.aligned(win),'bytes':100,'retrieved_utc':'2026-12-21T06:00:00.000Z','outside':out,'points':len(rows),'rows':rows}
W9=W('2026-12-20T09:00:00','2026-12-20T12:00:00','2026-12-20T13:00:00')
W9b=W('2026-12-20T09:00:00','2026-12-20T12:00:00','2026-12-20T14:00:00')
PTS=[P('2026-12-20T09:30:00'),P('2026-12-20T09:30:01',35.1),P('2026-12-20T09:30:02',35.2)]
`;
const py = (code, env = {}) => JSON.parse(execFileSync('python3', ['-c', PRE + code], { encoding: 'utf8', env: { ...process.env, ...env } }).trim().split('\n').pop());
const WF = fs.readFileSync(path.join(ROOT, '.github/workflows/sat-wave-sync.yml'), 'utf8');
const WFC = WF.replace(/^\s*#.*$/gm, '');
const SRC = fs.readFileSync(path.join(ROOT, 'tools/sat_wave.py'), 'utf8');

test('το script φορτώνει χωρίς copernicusmarine / netCDF4 (μόνο η λήψη τα χρειάζεται) και το κουτί είναι του πλέγματος', () => {
  assert.deepEqual(py(`print(json.dumps(list(S.BOX)))`), [31.0, 33.5, 35.5, 36.5]);
  assert.equal(py(`print(json.dumps(S.PRODUCT))`), 'WAVE_GLO_PHY_SWH_L3_NRT_014_001');
  assert.doesNotMatch(SRC, /^import (copernicusmarine|netCDF4|numpy)/m);
});

test('dataset id → δορυφόρος και ρυθμός· ό,τι δεν είναι ύψος κύματος του προϊόντος αγνοείται', () => {
  assert.deepEqual(py(`print(json.dumps([S.ds_info(x) for x in ['cmems_obs-wave_glo_phy-swh_nrt_s3a-l3_PT1S','cmems_obs-wave_glo_phy-swh_nrt_s6b-l3_PT1S_202611','cmems_obs-wave_glo_phy-swh_nrt_swon-l3-1km_PT0.2S-i_202603','cmems_obs-wave_glo_phy-spc_nrt_s1a-l3_PT10S','', None]]))`),
    [['s3a', '1hz'], ['s6b', '1hz'], ['swon', '5hz'], null, null, null]);
  assert.equal(py(`print(json.dumps(all(S.ds_info(x) for x in S.FALLBACK) and len(S.FALLBACK)))`), 22);
});

test('όνομα αρχείου → παράθυρο και ώρα παραγωγής· λάθος ονόματα → None· ακριβές 3ωρο ή όχι', () => {
  assert.deepEqual(py(`p=S.parse_name('a/b/global_vavh_l3_rt_s3a_20261220T090000_20261220T120000_20261220T140156.nc'); print(json.dumps([S.iso(x) for x in p]))`),
    ['2026-12-20T09:00:00.000Z', '2026-12-20T12:00:00.000Z', '2026-12-20T14:01:56.000Z']);
  assert.deepEqual(py(`print(json.dumps([S.parse_name(x) for x in ['x.nc','x_20261220T090000_20261220T120000.nc','x_20261340T090000_20261220T120000_20261220T140156.nc','x_20261220T120000_20261220T090000_20261220T140156.nc']]))`), [null, null, null, null]);
  assert.deepEqual(py(`print(json.dumps([S.aligned(W(a,b,'2026-12-21T00:00:00')) for a,b in [('2026-12-20T09:00:00','2026-12-20T12:00:00'),('2026-12-20T21:00:00','2026-12-21T00:00:00'),('2026-12-20T09:00:01','2026-12-20T12:00:01'),('2026-12-20T10:00:00','2026-12-20T13:00:00'),('2026-12-20T09:00:00','2026-12-20T11:59:59'),('2026-12-20T09:00:00','2026-12-20T15:00:00')]]))`),
    [true, true, false, false, false, false]);
});

test('για το ίδιο παράθυρο κρατιέται μόνο το αρχείο με τη νεότερη παραγωγή· τα άγνωστα ονόματα ΔΕΝ χάνονται σιωπηλά', () => {
  assert.deepEqual(py(`print(json.dumps(S.pick_latest(['x_20261220T090000_20261220T120000_20261220T140000.nc','x_20261220T090000_20261220T120000_20261221T010000.nc','x_20261220T060000_20261220T090000_20261220T100000.nc','σκουπίδι.nc'])))`),
    [['x_20261220T060000_20261220T090000_20261220T100000.nc', 'x_20261220T090000_20261220T120000_20261221T010000.nc'], ['σκουπίδι.nc']]);
});

test('μέρες: n τελευταίες σε UTC, όριο 1–31· η έκφραση πιάνει μόνο παράθυρα που αρχίζουν σε αυτές', () => {
  assert.deepEqual(py(`print(json.dumps([d.isoformat() for d in S.days_back(T('2026-12-21T00:30:00'),3)]))`), ['2026-12-19', '2026-12-20', '2026-12-21']);
  assert.deepEqual(py(`print(json.dumps([len(S.days_back(T('2026-12-21T00:30:00'),n)) for n in (0,-5,10,999)]))`), [1, 1, 10, 31]);
  assert.deepEqual(py(`import re; rx=re.compile(S.day_regex(S.days_back(T('2026-12-21T12:00:00'),2)))
print(json.dumps([bool(rx.match(x)) for x in ['p/2026/12/x_20261220T210000_20261221T000000_20261221T020000.nc','p/2026/12/x_20261218T210000_20261219T000000_20261219T020000.nc','p/x_20261221T000000_20261221T030000_20261221T050000_R.nc','p/x-20261221-άλλη-μορφή.nc']]))`), [true, false, true, true]);
});

test('P1 ChatGPT (2ος γύρος): όνομα με άλλη μορφή φτάνει ως «άγνωστο» (δεν κόβεται από το πρώτο φίλτρο)· παράθυρο που αρχίζει άλλη μέρα απλώς δεν ζητείται', () => {
  const r = py(`import re; days=S.days_back(T('2026-12-21T12:00:00'),2); rx=re.compile(S.day_regex(days))
names=['x_20261220T090000_20261220T120000_20261220T140000.nc','x_20261220T090000_20261220T120000_20261220T140000_R.nc','x_20261220T090000_20261220T120000_20261220T140000.nc.tmp','x_20261219T210000_20261220T000000_20261220T020000.nc','x_20261218T090000_20261218T120000_20261218T140000.nc']
print(json.dumps(S.pick_latest([n for n in names if rx.match('p/'+n)], days)))`);
  assert.deepEqual(r, [['x_20261220T090000_20261220T120000_20261220T140000.nc'], ['x_20261220T090000_20261220T120000_20261220T140000.nc.tmp', 'x_20261220T090000_20261220T120000_20261220T140000_R.nc']]);
});

test('P1 ChatGPT (2ος γύρος): δύο datasets για τον ίδιο δορυφόρο και ρυθμό απορρίπτονται ρητά (στο write και στην ένωση)', () => {
  const r = py(`a=F('a','1hz',W9,PTS,'cmems_obs-wave_glo_phy-swh_nrt_a-l3_PT1S'); b=F('a','1hz',W9b,PTS,'cmems_obs-wave_glo_phy-swh_nrt_a-l3_PT1S_v2')
p=S.problems({a['dataset']:{'requested':1,'read':1},b['dataset']:{'requested':1,'read':1}},[a,b])
r1,m1,_=S.merge_day([],{},[a])
try: S.merge_day(r1,m1,[b]); e='δέχτηκε'
except S.SatErr: e='απέρριψε'
print(json.dumps([len(p),e]))`);
  assert.deepEqual(r, [1, 'απέρριψε']);
});

test('P1 ChatGPT (2ος γύρος): το φίλτρο των logs σβήνει και traceback / stack', () => {
  const r = py(`import logging
rec=logging.LogRecord('copernicusmarine',logging.ERROR,'f',1,'fail %s',('S3cretpw',),(ValueError,ValueError('S3cretpw'),None)); rec.stack_info='S3cretpw'; rec.exc_text='S3cretpw'
S._Scrub().filter(rec); out=logging.Formatter().format(rec); print(json.dumps([out,'S3cretpw' in out]))`, { COPERNICUSMARINE_SERVICE_PASSWORD: 'S3cretpw' });
  assert.deepEqual(r, ['fail ***', false]);
});

test('κόψιμο: μόνο μέσα στο κουτί (όρια μαζί), μήκος 0–360 → −180…180, κενή τιμή μένει κενή, bool δεν είναι αριθμός', () => {
  const r = py(`t='2026-12-20T09:30:00'
pts=[P(t,33.5,31.0,1.0,1.1,5.0,0.2),P(t,36.5,35.5),P(t,33.49,33.0),P(t,35.0,35.51),P(t,35.0,393.0,2.0,None,float('nan'),None),P(t,35.0,33.0,True,'x',float('inf'),None),(None,35.0,33.0,1,1,1,1),P(t,float('nan'),33.0)]
rows,out=S.crop(pts,'s3a',W9); print(json.dumps([[(r['lat'],r['lon'],r['vavh'],r['vavh_unf'],r['wind'],r['vavh_unc']) for r in rows],out,rows[0]['src_start'],rows[0]['src_prod']]))`);
  assert.deepEqual(r[0], [[33.5, 31.0, 1.0, 1.1, 5.0, 0.2], [36.5, 35.5, 1.0, 1.0, 5.0, null], [35.0, 33.0, 2.0, null, null, null], [35.0, 33.0, null, null, null, null]]);
  assert.deepEqual(r.slice(1), [0, '20261220T090000', '20261220T130000']);
});

test('σημείο εκτός του παραθύρου του αρχείου ΔΕΝ χάνεται: κρατιέται με το αρχείο του και μετριέται', () => {
  assert.deepEqual(py(`rows,out=S.crop([P('2026-12-20T12:00:00'),P('2026-12-20T08:59:59'),P('2026-12-20T11:59:59')],'s3a',W9); print(json.dumps([len(rows),out,sorted({r['src_start'] for r in rows})]))`),
    [3, 2, ['20261220T090000']]);
});

test('ο άνεμος δεν μπαίνει ποτέ στη θέση της αβεβαιότητας (και ανάποδα), όποιος κι αν είναι ο ρυθμός', () => {
  assert.match(SRC, /arr\(_var\(nc, 'WIND_SPEED'\)\),\s*arr\(_var\(nc, 'VAVH_UNCERTAINTY'\)\)/);
  assert.equal(py(`rows,_=S.crop([P('2026-12-20T09:30:00',35,33,1.0,1.0,7.5,0.123)],'j3',W9); print(json.dumps(S.to_csv(rows)))`),
    'time_utc,lat,lon,sat,vavh,vavh_unf,wind,vavh_unc,src_start,src_prod\n2026-12-20T09:30:00.000Z,35.00000,33.00000,j3,1.000,1.000,7.500,0.123,20261220T090000,20261220T130000\n');
});

test('περάσματα: κενό > 60″ στον ίδιο δορυφόρο = νέο πέρασμα· άλλος δορυφόρος = άλλο πέρασμα', () => {
  assert.equal(py(`mk=lambda s,t: {'sat':s,'time_utc':S.iso(T(t))}
print(json.dumps(S.count_passes([mk('a','2026-12-20T09:00:00'),mk('a','2026-12-20T09:00:59'),mk('a','2026-12-20T09:02:00'),mk('b','2026-12-20T09:00:30'),mk('a','2026-12-20T21:00:00')])))`), 4);
  assert.equal(py(`print(json.dumps(S.count_passes([])))`), 0);
});

test('CSV: γράψιμο και διάβασμα δίνουν τα ίδια· άγνωστη κεφαλίδα απορρίπτεται', () => {
  const r = py(`rows,_=S.crop([(T('2026-12-20T09:30:00').replace(microsecond=204000),34.123456,33.5,1.2345,None,None,0.2)],'j3',W9)
a=S.to_csv(rows); b=S.to_csv(S.from_csv(a)); print(json.dumps([a,a==b]))`);
  assert.equal(r[0], 'time_utc,lat,lon,sat,vavh,vavh_unf,wind,vavh_unc,src_start,src_prod\n2026-12-20T09:30:00.204Z,34.12346,33.50000,j3,1.234,,,0.200,20261220T090000,20261220T130000\n');
  assert.equal(r[1], true);
  assert.equal(py(`
try: S.from_csv('a,b\\n1,2\\n'); print(json.dumps('δέχτηκε'))
except S.SatErr: print(json.dumps('απέρριψε'))`), 'απέρριψε');
});

test('P0.1 ChatGPT: παραγωγή 13:00 (3 σημεία) → 14:00 (0 σημεία) → ξανά 13:00 (3 σημεία) = 0 σημεία· το μητρώο θυμάται το κενό παράθυρο', () => {
  const r = py(`r1,m1,_=S.merge_day([],{},[F('a','1hz',W9,PTS)])
r2,m2,_=S.merge_day(r1,m1,[F('a','1hz',W9b,[])])
r3,m3,s3=S.merge_day(r2,m2,[F('a','1hz',W9,PTS)])
print(json.dumps([len(r1),len(r2),len(r3),s3['stale'],list(m3.values())[0]['src_prod'],list(m3.values())[0]['points']]))`);
  assert.deepEqual(r, [3, 0, 0, 1, '20261220T140000', 0]);
});

test('ένωση μέρας: νεότερο αρχείο αντικαθιστά μόνο το δικό του (δορυφόρος + παράθυρο)· ίδια παραγωγή ξανά → ίδιο αποτέλεσμα', () => {
  const r = py(`W12=W('2026-12-20T12:00:00','2026-12-20T15:00:00','2026-12-20T16:00:00')
r1,m1,_=S.merge_day([],{},[F('a','1hz',W9,PTS),F('a','1hz',W12,[P('2026-12-20T12:10:00')]),F('b','1hz',W9,[P('2026-12-20T09:40:00')])])
r2,m2,s2=S.merge_day(r1,m1,[F('a','1hz',W9b,[P('2026-12-20T09:31:00',35,33,2.0)])])
r3,m3,s3=S.merge_day(r2,m2,[F('a','1hz',W9b,[P('2026-12-20T09:31:00',35,33,2.0)])])
print(json.dumps([[(x['sat'],x['time_utc'][11:16],x['vavh']) for x in r2], r2==r3, m2==m3, len(m2), s3]))`);
  assert.deepEqual(r, [[['a', '09:31', 2.0], ['b', '09:40', 1.0], ['a', '12:10', 1.0]], true, true, 3, { replaced: 1, stale: 0, dups: 0, conflicts: 0 }]);
});

test('ίδια παραγωγή που ξαναδιαβάζεται άλλη μέρα δεν αλλάζει το μητρώο (κρατά το πρώτο «πότε το πήραμε»)· νεότερη παραγωγή το αλλάζει', () => {
  const r = py(`a=F('a','1hz',W9,PTS); b=dict(F('a','1hz',W9,PTS),retrieved_utc='2026-12-22T06:00:00.000Z'); c=dict(F('a','1hz',W9b,PTS),retrieved_utc='2026-12-23T06:00:00.000Z')
r1,m1,_=S.merge_day([],{},[a]); r2,m2,_=S.merge_day(r1,m1,[b]); r3,m3,_=S.merge_day(r2,m2,[c])
print(json.dumps([m1==m2, list(m2.values())[0]['retrieved_utc'][:10], list(m3.values())[0]['retrieved_utc'][:10]]))`);
  assert.deepEqual(r, [true, '2026-12-21', '2026-12-23']);
});

test('P0.3 ChatGPT: παράθυρο με 1″ απόκλιση δεν διπλασιάζει γραμμές (ταυτότητα = το αρχείο, όχι στρογγυλοποίηση της ώρας)', () => {
  const r = py(`Wx=W('2026-12-20T09:00:01','2026-12-20T12:00:01','2026-12-20T13:00:00'); Wy=W('2026-12-20T09:00:01','2026-12-20T12:00:01','2026-12-20T14:00:00')
r1,m1,_=S.merge_day([],{},[F('a','1hz',Wx,PTS)]); r2,m2,_=S.merge_day(r1,m1,[F('a','1hz',Wy,PTS)])
print(json.dumps([len(r1),len(r2),sorted({x['src_prod'] for x in r2}),F('a','1hz',Wx,PTS)['aligned']]))`);
  assert.deepEqual(r, [3, 3, ['20261220T140000'], false]);
});

test('P1.2 ChatGPT: η ίδια γραμμή δύο φορές μένει μία· διαφορετικές τιμές στην ίδια στιγμή και θέση = σύγκρουση που μετριέται', () => {
  assert.deepEqual(py(`r,m,s=S.merge_day([],{},[F('a','1hz',W9,PTS+PTS)]); print(json.dumps([len(r),s['dups'],s['conflicts']]))`), [3, 3, 0]);
  assert.deepEqual(py(`r,m,s=S.merge_day([],{},[F('a','1hz',W9,[P('2026-12-20T09:30:00',35,33,1.0),P('2026-12-20T09:30:00',35,33,1.5)])]); print(json.dumps([len(r),s['dups'],s['conflicts']]))`), [1, 1, 1]);
});

test('P0.2 ChatGPT: το write σταματά (όλα ή τίποτα) όταν λείπει αρχείο, υπάρχει σφάλμα, άγνωστο όνομα, μη ακριβές παράθυρο ή σημείο εκτός παραθύρου', () => {
  const r = py(`ok={'d1':{'requested':8,'read':8,'bad_names':0,'error':None},'d2':{'requested':0,'read':0,'bad_names':0,'error':None}}
f=F('a','1hz',W9,PTS)
bad1=dict(ok,d3={'requested':8,'read':7,'bad_names':0,'error':None})
bad2=dict(ok,d3={'requested':2,'read':2,'bad_names':0,'error':'ανάγνωση: OSError'})
bad3=dict(ok,d3={'requested':2,'read':2,'bad_names':1,'error':None})
fo=F('a','1hz',W9,[P('2026-12-20T12:00:00')]); fa=F('a','1hz',W('2026-12-20T09:00:01','2026-12-20T12:00:01','2026-12-20T13:00:00'),PTS)
print(json.dumps([len(S.problems(ok,[f])),len(S.problems(bad1,[f])),len(S.problems(bad2,[f])),len(S.problems(bad3,[f])),len(S.problems(ok,[fo])),len(S.problems(ok,[fa]))]))`);
  assert.deepEqual(r, [0, 1, 1, 1, 1, 1]);
  assert.match(SRC, /elif probs:\n\s+rc = 3/); assert.match(SRC, /else:\n\s+try:\n\s+n, tot = write_data\(/); assert.match(SRC, /except SatErr as e:[^\n]*\n\s+rc = 3/);
});

test('P1.3 ChatGPT: δημόσια φαίνεται μόνο ο τύπος ενός ξένου σφάλματος· ο λογαριασμός σβήνεται και σε μορφή URL', () => {
  const env = { COPERNICUSMARINE_SERVICE_USERNAME: 'user+x@ex.com', COPERNICUSMARINE_SERVICE_PASSWORD: 'S3cret pw/&' };
  assert.equal(py(`print(json.dumps(S.public_err(RuntimeError('Login failed for user+x@ex.com with S3cret pw/&'),'λήψη')))`, env), 'λήψη: RuntimeError');
  assert.equal(py(`print(json.dumps(S.public_err(S.SatErr('λείπει VAVH user+x@ex.com'),'ανάγνωση')))`, env), 'ανάγνωση: λείπει VAVH ***');
  assert.equal(py(`print(json.dumps(S.scrub('a user+x@ex.com b user%2Bx%40ex.com c S3cret pw/& d S3cret%20pw%2F%26 e S3cret+pw%2F%26 f')))`, env), 'a *** b *** c *** d *** e *** f');
  assert.equal(py(`print(json.dumps(S.scrub('ok', {})))`), 'ok');
  assert.equal([...SRC.matchAll(/COPERNICUSMARINE_SERVICE_(USERNAME|PASSWORD)/g)].length, 2, 'τα ονόματα υπάρχουν μόνο μέσα στη scrub');
  assert.doesNotMatch(SRC, /username\s*=|password\s*=/);
  assert.doesNotMatch(SRC, /str\(e\)/, 'κανένα αυτούσιο κείμενο σφάλματος τρίτου');
  assert.match(SRC, /quiet_toolbox\(\)/);
});

test('σύνοψη: μετρά σημεία, περάσματα, καθυστέρηση, αναφορά ανά dataset και γράφει την πηγή', () => {
  const md = py(`f=F('s3a','1hz',W9,[P('2026-12-20T09:30:00'),P('2026-12-20T09:30:01',35.1,33.0,None)])
print(json.dumps(S.summarize({'1hz':f['rows'],'5hz':[]},[f],S.days_back(T('2026-12-21T00:00:00'),2),{'ds_s3a_1hz':{'requested':8,'read':7,'bad_names':0,'seconds':41,'error':'ανάγνωση: OSError'}},{'mode':'probe','notes':['σημείωση']})))`);
  assert.match(md, /1hz · 2 σημεία στο κουτί · 1 περάσματα · 0\.5 περάσματα\/μέρα/);
  assert.match(md, /\| s3a \| 1 \| 2 \| 1 \| 1 \| 3\.5 \/ 3\.5 \/ 3\.5 \|/);
  assert.match(md, /εκτός του παραθύρου του αρχείου τους \(πρέπει 0\): \*\*0\*\*/);
  assert.match(md, /\| ds_s3a_1hz \| 8 \| 7 \| 0 \| 41 \| ανάγνωση: OSError \|/);
  assert.match(md, /E\.U\. Copernicus Marine Service Information; https:\/\/doi\.org\/10\.48670\/moi-00179/);
  assert.match(md, /> σημείωση/);
});

test('write: μόνο οι μέρες που ζητήθηκαν, CSV + μητρώο + README με την πηγή· δεύτερη ίδια εκτέλεση δεν αλλάζει κανένα αρχείο μέρας· το κενό παράθυρο γράφεται στο μητρώο', () => {
  const r = py(`d=tempfile.mkdtemp(); now=T('2026-12-21T06:00:00'); days=S.days_back(now,2)
os.makedirs(os.path.join(d,'1hz','2026')); open(os.path.join(d,'1hz','2026','2026-12-01.csv'),'w').write('παλιό, δεν αγγίζεται')
fs=[F('s3a','1hz',W9,PTS),F('j3','5hz',W9,[])]
n1,_=S.write_data(d,fs,days,now); n2,_=S.write_data(d,fs,days,now)
tree=sorted(os.path.relpath(os.path.join(a,f),d) for a,_,ff in os.walk(d) for f in ff)
man=json.load(open(os.path.join(d,'manifest','5hz','2026','2026-12-20.json')))
print(json.dumps([n1,n2,tree,open(os.path.join(d,'1hz','2026','2026-12-01.csv')).read(),'moi-00179' in open(os.path.join(d,'README.md')).read(),list(man.values())[0]['points'],sorted(list(man.values())[0])]))`);
  assert.deepEqual(r, [1, 0, ['1hz/2026/2026-12-01.csv', '1hz/2026/2026-12-20.csv', 'README.md', 'manifest/1hz/2026/2026-12-20.json', 'manifest/5hz/2026/2026-12-20.json', 'state.json'],
    'παλιό, δεν αγγίζεται', true, 0, ['bytes', 'dataset', 'file', 'outside', 'path', 'points', 'retrieved_utc', 'sat', 'src_end', 'src_prod', 'src_start']]);
});

test('workflow: με το χέρι (προεπιλογή probe) ή από το ένα χρονοδιάγραμμα, χωρίς force push, μόνο από το main', () => {
  assert.match(WF.slice(WF.indexOf('\non:'), WF.indexOf('\npermissions:')), /workflow_dispatch:/);
  assert.doesNotMatch(WFC, /pull_request|workflow_run|^\s+push:/m);
  assert.doesNotMatch(WFC, /push\s+(-[a-z]*f|--force)|--force|\+refs|\+HEAD/);
  assert.match(WF, /^permissions: \{\}$/m);
  assert.equal([...WF.matchAll(/github\.ref == 'refs\/heads\/main'/g)].length, 2);
  assert.match(WF, /default: probe/);
  for (const u of WFC.matchAll(/uses:\s*(\S+)/g)) assert.match(u[1], /^actions\/[a-z-]+@[0-9a-f]{40}$/, 'action καρφωμένο σε commit: ' + u[1]);
});

test('workflow: ο λογαριασμός φτάνει μόνο σε ΕΝΑ βήμα του job χωρίς δικαίωμα εγγραφής· το job που γράφει δεν τον βλέπει', () => {
  const [fetch, publish] = [WF.slice(WF.indexOf('\n  fetch:'), WF.indexOf('\n  publish:')), WF.slice(WF.indexOf('\n  publish:'))];
  assert.match(fetch, /permissions:\n\s+contents: read/); assert.doesNotMatch(fetch, /contents: write|GITHUB_TOKEN/);
  assert.match(fetch, /persist-credentials: false/);
  assert.equal([...fetch.matchAll(/secrets\.COPERNICUSMARINE_SERVICE_/g)].length, 2);
  const step = fetch.slice(fetch.indexOf('- name: Λήψη και κόψιμο'), fetch.indexOf('- name: Σύνοψη'));
  assert.equal([...step.matchAll(/secrets\./g)].length, 2, 'και τα δύο secrets στο ίδιο βήμα, πουθενά αλλού');
  assert.doesNotMatch(step, /echo .*\$COPERNICUSMARINE|set -x/);
  assert.match(publish, /permissions:\n\s+contents: write/); assert.doesNotMatch(publish, /COPERNICUSMARINE/);
  assert.match(publish, /if: \(github\.event_name == 'schedule' \|\| inputs\.mode == 'write'\) && github\.ref == 'refs\/heads\/main'/);
  assert.match(WF, /copernicusmarine==\d+\.\d+\.\d+ netCDF4==\d+\.\d+\.\d+ numpy==\d+\.\d+\.\d+/);
  assert.doesNotMatch(WF, /python3 [^\n]*\$\{\{/, 'οι επιλογές περνούν ως μεταβλητές περιβάλλοντος, όχι μέσα στην εντολή');
});

test('P1.3 / P1.4 ChatGPT: τα artifacts έχουν ρητή λίστα αρχείων· το publish σταματά αν το κλαδί άλλαξε από τη στιγμή της ένωσης', () => {
  assert.doesNotMatch(WFC, /path:\s*(out|data)\s*$/m);
  assert.match(WF, /out\/summary\.md\n\s+out\/files\.json\n\s+out\/variables\.json\n\s+out\/sample\/\*\*\/\*\.csv/);
  assert.match(WF, /data\/README\.md\n\s+data\/state\.json\n\s+data\/1hz\/\*\*\/\*\.csv\n\s+data\/5hz\/\*\*\/\*\.csv\n\s+data\/manifest\/\*\*\/\*\.json/);
  assert.match(WF, /outputs:\n\s+base: \$\{\{ steps\.base\.outputs\.sha \}\}/);
  assert.match(WF, /BASE: \$\{\{ needs\.fetch\.outputs\.base \}\}/);
  assert.match(WF, /if \[ -z "\$BASE" \] \|\| \[ "\$NOW" != "\$BASE" \]; then\n[^\n]*exit 1/);
});

test('δεν αγγίζει τα ξένα: κανένα υπάρχον workflow δεν αναφέρει το νέο, και το script δεν μιλά με βάση ή vf_*', () => {
  for (const f of fs.readdirSync(path.join(ROOT, '.github/workflows'))) if (f !== 'sat-wave-sync.yml')
    assert.doesNotMatch(fs.readFileSync(path.join(ROOT, '.github/workflows', f), 'utf8'), /sat-wave|sat_wave/, f);
  assert.doesNotMatch(SRC, /supabase|vf_fc|vf_obs|SERVICE_ROLE|OM_KEY/i);
});

test('m-wave-sat-2: το job λήψης έχει όριο 45′ (το probe μέτρησε ~25′ για 10 μέρες) και ο χρόνος ανά dataset μετριέται πάντα, και σε σφάλμα', () => {
  const fetch = WF.slice(WF.indexOf('\n  fetch:'), WF.indexOf('\n  publish:'));
  assert.match(fetch, /timeout-minutes: 45\b/); assert.doesNotMatch(fetch, /timeout-minutes: 20\b/);
  const r = py(`import types
class CM:
    def get(self, dataset_id=None, **k):
        if 's3a' in dataset_id: raise RuntimeError('x')
        return types.SimpleNamespace(files=[])
files,report,desc=S.fetch(CM(),['cmems_obs-wave_glo_phy-swh_nrt_s3a-l3_PT1S','cmems_obs-wave_glo_phy-swh_nrt_j3-l3_PT1S'],S.days_back(T('2026-12-21T00:00:00'),1),tempfile.mkdtemp(),T('2026-12-21T00:00:00'))
print(json.dumps([[type(v['seconds']).__name__, v['error'], v['requested']] for v in report.values()]))`);
  assert.deepEqual(r, [['int', 'λίστα: RuntimeError', 0], ['int', null, 0]]);
});

test('m-wave-sat-cron: ένα χρονοδιάγραμμα τη μέρα (06:23 UTC) = write 10 ημερών· με το χέρι μένει ό,τι διάλεξες· κάθε επιτυχία αφήνει ίχνος', () => {
  const ON = WFC.slice(WFC.indexOf('\non:'), WFC.indexOf('\npermissions:'));
  assert.deepEqual([...ON.matchAll(/cron:\s*'([^']+)'/g)].map(m => m[1]), ['23 6 * * *']);
  // στο schedule τα inputs είναι κενά: η λειτουργία και οι μέρες έρχονται από το είδος του γεγονότος
  assert.match(WFC, /RUN_MODE: \$\{\{ github\.event_name == 'schedule' && 'write' \|\| inputs\.mode \}\}/);
  assert.match(WFC, /RUN_DAYS: \$\{\{ github\.event_name == 'schedule' && '10' \|\| inputs\.days \}\}/);
  assert.match(WFC, /MODE: \$\{\{ env\.RUN_MODE \}\}\s+DAYS: \$\{\{ env\.RUN_DAYS \}\}/);
  // κανένα βήμα δεν κοιτά πια μόνο το inputs.mode (στο schedule θα ήταν κενό και το write θα πηδιόταν σιωπηλά)
  const bare = [...WFC.matchAll(/^\s*if:.*$/gm)].map(m => m[0]).filter(l => /inputs\.mode/.test(l) && !/github\.event_name == 'schedule' \|\|/.test(l));
  assert.deepEqual(bare, []);
  assert.equal([...WFC.matchAll(/github\.event_name == 'schedule' \|\| inputs\.mode == 'write'/g)].length, 3);
  assert.equal([...WF.matchAll(/github\.ref == 'refs\/heads\/main'/g)].length, 2);
  // το state.json αλλάζει σε κάθε εκτέλεση (ώρα), άρα και μέρα χωρίς πέρασμα κάνει commit: από εκεί φαίνεται ότι η λήψη ζει
  const r = py(`
d=tempfile.mkdtemp(); days=[dt.date(2026,12,20)]
S.write_data(d,[],days,T('2026-12-21T06:23:00')); a=json.load(open(os.path.join(d,'state.json')))
S.write_data(d,[],days,T('2026-12-22T06:23:00')); b=json.load(open(os.path.join(d,'state.json')))
print(json.dumps([a['last_run_utc'],b['last_run_utc'],b['day_files_changed'],S.CREDIT]))`);
  assert.equal(r[0], '2026-12-21T06:23:00.000Z'); assert.equal(r[1], '2026-12-22T06:23:00.000Z'); assert.equal(r[2], 0);
  // αναφορά πηγής όπως τη ζητά η άδεια για παράγωγο προϊόν
  assert.equal(r[3], 'Generated using E.U. Copernicus Marine Service Information; https://doi.org/10.48670/moi-00179');
});
