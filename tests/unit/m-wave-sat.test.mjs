// m-wave-sat (Dinos 21/12 22:14 «Ναι»): λήψη δορυφορικών μετρήσεων ύψους κύματος (Copernicus) για το κουτί του πλέγματος.
// Εδώ ελέγχεται η καθαρή λογική του tools/sat_wave.py (χωρίς δίκτυο, χωρίς λογαριασμό, χωρίς netCDF4) και οι κανόνες του workflow.
import test from 'node:test'; import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import path from 'node:path'; import fs from 'node:fs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const py = (code, env = {}) => JSON.parse(execFileSync('python3', ['-c', `import sys,json,datetime as dt; sys.path.insert(0, ${JSON.stringify(path.join(ROOT, 'tools'))}); import sat_wave as S
U=dt.timezone.utc
def T(s): return dt.datetime.strptime(s,'%Y-%m-%dT%H:%M:%S').replace(tzinfo=U)
${code}`], { encoding: 'utf8', env: { ...process.env, ...env } }).trim().split('\n').pop());
const WF = fs.readFileSync(path.join(ROOT, '.github/workflows/sat-wave-sync.yml'), 'utf8');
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

test('όνομα αρχείου → παράθυρο και ώρα παραγωγής· λάθος ονόματα → None', () => {
  assert.deepEqual(py(`p=S.parse_name('a/b/global_vavh_l3_rt_s3a_20261220T090000_20261220T120000_20261220T140156.nc'); print(json.dumps([S.iso(x) for x in p]))`),
    ['2026-12-20T09:00:00.000Z', '2026-12-20T12:00:00.000Z', '2026-12-20T14:01:56.000Z']);
  assert.deepEqual(py(`print(json.dumps([S.parse_name(x) for x in ['x.nc','x_20261220T090000_20261220T120000.nc','x_20261340T090000_20261220T120000_20261220T140156.nc','x_20261220T120000_20261220T090000_20261220T140156.nc']]))`), [null, null, null, null]);
});

test('για το ίδιο παράθυρο κρατιέται μόνο το αρχείο με τη νεότερη ώρα παραγωγής', () => {
  assert.deepEqual(py(`print(json.dumps(S.pick_latest(['x_20261220T090000_20261220T120000_20261220T140000.nc','x_20261220T090000_20261220T120000_20261221T010000.nc','x_20261220T060000_20261220T090000_20261220T100000.nc','σκουπίδι.nc'])))`),
    ['x_20261220T060000_20261220T090000_20261220T100000.nc', 'x_20261220T090000_20261220T120000_20261221T010000.nc']);
});

test('μέρες: n τελευταίες σε UTC, όριο 1–31· η έκφραση πιάνει μόνο παράθυρα που αρχίζουν σε αυτές', () => {
  assert.deepEqual(py(`print(json.dumps([d.isoformat() for d in S.days_back(T('2026-12-21T00:30:00'),3)]))`), ['2026-12-19', '2026-12-20', '2026-12-21']);
  assert.deepEqual(py(`print(json.dumps([len(S.days_back(T('2026-12-21T00:30:00'),n)) for n in (0,-5,10,999)]))`), [1, 1, 10, 31]);
  assert.deepEqual(py(`import re; rx=re.compile(S.day_regex(S.days_back(T('2026-12-21T12:00:00'),2)))
print(json.dumps([bool(rx.match(x)) for x in ['p/x_20261220T210000_20261221T000000_20261221T020000.nc','p/x_20261219T210000_20261220T000000_20261220T020000.nc','p/x_20261221T000000_20261221T030000_20261221T050000.nc','p/x_20261221T000000_20261221T030000_20261221T050000.nc.tmp']]))`), [true, false, true, false]);
});

test('κόψιμο: μόνο μέσα στο κουτί (όρια μαζί), μήκος 0–360 → −180…180, κενή τιμή μένει ως κενή, bool δεν είναι αριθμός', () => {
  const r = py(`w=(T('2026-12-20T09:00:00'),T('2026-12-20T12:00:00')); t=T('2026-12-20T09:30:00')
pts=[(t,33.5,31.0,1.0,1.1,5.0),(t,36.5,35.5,1.0,1.1,5.0),(t,33.49,33.0,1,1,1),(t,35.0,35.51,1,1,1),(t,35.0,393.0,2.0,None,float('nan')),(t,35.0,33.0,True,'x',float('inf')),(None,35.0,33.0,1,1,1),(t,float('nan'),33.0,1,1,1),(T('2026-12-20T12:00:00'),35.0,33.0,1,1,1)]
rows,out=S.crop(pts,'s3a',T('2026-12-20T14:00:00'),w); print(json.dumps([[(r['lat'],r['lon'],r['vavh'],r['vavh_unf'],r['x']) for r in rows],out]))`);
  assert.deepEqual(r[0], [[33.5, 31.0, 1.0, 1.1, 5.0], [36.5, 35.5, 1.0, 1.1, 5.0], [35.0, 33.0, 2.0, null, null], [35.0, 33.0, null, null, null]]);
  assert.equal(r[1], 1, 'το σημείο στο τέλος του παραθύρου μετριέται ως «εκτός παραθύρου», δεν χάνεται σιωπηλά');
});

test('περάσματα: κενό > 60″ στον ίδιο δορυφόρο = νέο πέρασμα· άλλος δορυφόρος = άλλο πέρασμα', () => {
  assert.equal(py(`mk=lambda s,t: {'sat':s,'time_utc':S.iso(T(t))}
print(json.dumps(S.count_passes([mk('a','2026-12-20T09:00:00'),mk('a','2026-12-20T09:00:59'),mk('a','2026-12-20T09:02:00'),mk('b','2026-12-20T09:00:30'),mk('a','2026-12-20T21:00:00')])))`), 4);
  assert.equal(py(`print(json.dumps(S.count_passes([])))`), 0);
});

test('CSV: γράψιμο και διάβασμα δίνουν τα ίδια· άγνωστη κεφαλίδα απορρίπτεται', () => {
  const r = py(`w=(T('2026-12-20T09:00:00'),T('2026-12-20T12:00:00'))
rows,_=S.crop([(T('2026-12-20T09:30:00').replace(microsecond=204000),34.123456,33.5,1.2345,None,0.2)],'j3',T('2026-12-20T14:00:00'),w)
a=S.to_csv(rows,'5hz'); b=S.to_csv(S.from_csv(a,'5hz'),'5hz'); print(json.dumps([a,a==b]))`);
  assert.equal(r[0], 'time_utc,lat,lon,sat,vavh,vavh_unf,vavh_unc,src_prod\n2026-12-20T09:30:00.204Z,34.12346,33.50000,j3,1.234,,0.200,20261220T140000\n');
  assert.equal(r[1], true);
  assert.equal(py(`
try: S.from_csv('a,b\\n1,2\\n','1hz'); print(json.dumps('δέχτηκε'))
except ValueError: print(json.dumps('απέρριψε'))`), 'απέρριψε');
});

const MERGE = `row=lambda sat,t,prod,v=1.0: {'time_utc':S.iso(T(t)),'lat':35.0,'lon':33.0,'sat':sat,'vavh':v,'vavh_unf':None,'x':None,'src_prod':prod}
W=lambda t: S.iso(T(t))
`;
test('ένωση μέρας: νεότερο αρχείο αντικαθιστά το παράθυρό του, και όταν δίνει 0 σημεία· άλλα παράθυρα και δορυφόροι μένουν', () => {
  const r = py(MERGE + `old=[row('a','2026-12-20T09:10:00','20261220T140000'),row('a','2026-12-20T12:10:00','20261220T170000'),row('b','2026-12-20T09:10:00','20261220T140000')]
new=[row('a','2026-12-20T09:11:00','20261221T010000',2.0)]
m=S.merge_day(old,new,{('a',W('2026-12-20T09:00:00')):'20261221T010000',('b',W('2026-12-20T09:00:00')):'20261221T020000'})
print(json.dumps([(x['sat'],x['time_utc'][11:16],x['vavh']) for x in m]))`);
  assert.deepEqual(r, [['a', '09:11', 2.0], ['a', '12:10', 1.0]]);
});
test('ένωση μέρας: παλαιότερο αρχείο ΔΕΝ πατά νεότερα δεδομένα· ίδια ώρα παραγωγής → ίδιο αποτέλεσμα (καμία διπλή γραμμή)', () => {
  const r = py(MERGE + `old=[row('a','2026-12-20T09:10:00','20261221T010000',2.0)]
m1=S.merge_day(old,[row('a','2026-12-20T09:10:00','20261220T140000',1.0)],{('a',W('2026-12-20T09:00:00')):'20261220T140000'})
m2=S.merge_day(old,[row('a','2026-12-20T09:10:00','20261221T010000',2.0)],{('a',W('2026-12-20T09:00:00')):'20261221T010000'})
m3=S.merge_day(old,[],{})
print(json.dumps([[x['vavh'] for x in m] for m in (m1,m2,m3)]))`);
  assert.deepEqual(r, [[2.0], [2.0], [2.0]]);
});

test('ο λογαριασμός σβήνεται από κάθε μήνυμα· το script δεν τον διαβάζει ούτε τον τυπώνει', () => {
  assert.equal(py(`print(json.dumps(S.scrub('Login failed for user@x.com with pw S3cret!pw (S3cret!pw)')))`,
    { COPERNICUSMARINE_SERVICE_USERNAME: 'user@x.com', COPERNICUSMARINE_SERVICE_PASSWORD: 'S3cret!pw' }), 'Login failed for *** with pw *** (***)');
  assert.equal(py(`print(json.dumps(S.scrub('ok', {})))`), 'ok');
  const uses = [...SRC.matchAll(/COPERNICUSMARINE_SERVICE_(USERNAME|PASSWORD)/g)].length;
  assert.equal(uses, 3, 'τα ονόματα υπάρχουν μόνο στο docstring (1) και στη scrub (2)');
  assert.doesNotMatch(SRC, /username\s*=|password\s*=/);
});

test('σύνοψη: μετρά σημεία, περάσματα, καθυστέρηση και γράφει την πηγή', () => {
  const md = py(`w=(T('2026-12-20T09:00:00'),T('2026-12-20T12:00:00'))
rows,_=S.crop([(T('2026-12-20T09:30:00'),35.0,33.0,1.0,1.0,5.0),(T('2026-12-20T09:30:01'),35.1,33.0,None,1.0,5.0)],'s3a',T('2026-12-20T14:00:00'),w)
print(json.dumps(S.summarize({'1hz':rows,'5hz':[]},[{'dataset':'d','sat':'s3a','rate':'1hz','name':'n','bytes':200000,'points':2,'outside':0}],S.days_back(T('2026-12-21T00:00:00'),2),{'mode':'probe','notes':['σημείωση']})))`);
  assert.match(md, /1hz · 2 σημεία στο κουτί · 1 περάσματα · 0\.5 περάσματα\/μέρα/);
  assert.match(md, /\| s3a \| 1 \| 2 \| 1 \| 1 \| 4\.5 \/ 4\.5 \/ 4\.5 \|/);
  assert.match(md, /εκτός του παραθύρου του αρχείου τους \(πρέπει 0\): \*\*0\*\*/);
  assert.match(md, /E\.U\. Copernicus Marine Service Information; https:\/\/doi\.org\/10\.48670\/moi-00179/);
  assert.match(md, /> σημείωση/);
});

test('write: γράφει μόνο τις μέρες που ζητήθηκαν, README με την πηγή, state· δεύτερη ίδια εκτέλεση δεν αλλάζει κανένα αρχείο μέρας', () => {
  const r = py(`import tempfile,os
d=tempfile.mkdtemp(); now=T('2026-12-21T06:00:00'); days=S.days_back(now,2)
w=(T('2026-12-20T09:00:00'),T('2026-12-20T12:00:00'))
rows,_=S.crop([(T('2026-12-20T09:30:00'),35.0,33.0,1.0,1.0,5.0)],'s3a',T('2026-12-20T14:00:00'),w)
proc={('s3a',S.iso(w[0])):'20261220T140000'}
os.makedirs(os.path.join(d,'1hz','2026')); open(os.path.join(d,'1hz','2026','2026-12-01.csv'),'w').write('παλιό, δεν αγγίζεται')
n1=S.write_data(d,{'1hz':rows,'5hz':[]},{'1hz':proc,'5hz':{}},days,now)
n2=S.write_data(d,{'1hz':rows,'5hz':[]},{'1hz':proc,'5hz':{}},days,now)
tree=sorted(os.path.relpath(os.path.join(a,f),d) for a,_,fs in os.walk(d) for f in fs)
print(json.dumps([n1,n2,tree,open(os.path.join(d,'1hz','2026','2026-12-01.csv')).read(),'moi-00179' in open(os.path.join(d,'README.md')).read(),json.load(open(os.path.join(d,'state.json')))['points']]))`);
  assert.deepEqual(r, [1, 0, ['1hz/2026/2026-12-01.csv', '1hz/2026/2026-12-20.csv', 'README.md', 'state.json'], 'παλιό, δεν αγγίζεται', true, { '1hz': 1, '5hz': 0 }]);
});

test('workflow: μόνο με το χέρι, χωρίς χρονοδιάγραμμα, χωρίς force push, μόνο από το main', () => {
  const on = WF.slice(WF.indexOf('\non:'), WF.indexOf('\npermissions:'));
  assert.match(on, /workflow_dispatch:/);
  assert.doesNotMatch(WF.replace(/^\s*#.*$/gm, ''), /schedule:|cron:|pull_request|push:\s*$|workflow_run/m);
  assert.doesNotMatch(WF.replace(/^\s*#.*$/gm, ''), /push\s+(-[a-z]*f|--force)|--force|\+refs|\+HEAD/);
  assert.match(WF, /^permissions: \{\}$/m);
  assert.equal([...WF.matchAll(/github\.ref == 'refs\/heads\/main'/g)].length, 2);
  assert.match(WF, /default: probe/);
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
  assert.match(publish, /if: inputs\.mode == 'write' && github\.ref == 'refs\/heads\/main'/);
  assert.match(WF, /copernicusmarine==\d+\.\d+\.\d+ netCDF4==\d+\.\d+\.\d+ numpy==\d+\.\d+\.\d+/);
  assert.doesNotMatch(WF, /python3 [^\n]*\$\{\{/, 'οι επιλογές περνούν ως μεταβλητές περιβάλλοντος, όχι μέσα στην εντολή');
});

test('δεν αγγίζει τα ξένα: κανένα υπάρχον workflow δεν αναφέρει το νέο, και το script δεν μιλά με βάση ή vf_*', () => {
  for (const f of fs.readdirSync(path.join(ROOT, '.github/workflows'))) if (f !== 'sat-wave-sync.yml')
    assert.doesNotMatch(fs.readFileSync(path.join(ROOT, '.github/workflows', f), 'utf8'), /sat-wave|sat_wave/, f);
  assert.doesNotMatch(SRC, /supabase|vf_fc|vf_obs|SERVICE_ROLE|OM_KEY/i);
});
