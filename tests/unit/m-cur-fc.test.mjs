// m-cur-fc (Dinos 22/12/2026 11:42 «Ναι»): μέτρηση (probe) για τη μελέτη ακρίβειας ρεύματος.
// Εδώ ελέγχεται η καθαρή λογική του tools/cur_fc.py (χωρίς δίκτυο, χωρίς λογαριασμό, χωρίς netCDF4) και οι κανόνες του workflow.
import test from 'node:test'; import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import path from 'node:path'; import fs from 'node:fs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const PRE = `import sys,json,os,datetime as dt; sys.path.insert(0, ${JSON.stringify(path.join(ROOT, 'tools'))}); import cur_fc as C
U=dt.timezone.utc
def T(s): return dt.datetime.strptime(s,'%Y-%m-%dT%H:%M:%S').replace(tzinfo=U)
def J(x): print(json.dumps(x))
BODY=[{'latitude':34.9,'longitude':33.7,'hourly_units':{'ocean_current_velocity':'km/h','ocean_current_direction':'°'},
 'hourly':{'time':['2026-12-22T00:00','2026-12-22T01:00','2026-12-22T02:00','2026-12-22T03:00'],'ocean_current_velocity':[3.6,None,1.8,None],'ocean_current_direction':[90,None,180,None]}}]
`;
const py = (code, env = {}) => JSON.parse(execFileSync('python3', ['-c', PRE + code], { encoding: 'utf8', env: { ...process.env, ...env } }).trim().split('\n').pop());
const WF = fs.readFileSync(path.join(ROOT, '.github/workflows/cur-fc-sync.yml'), 'utf8');
const WFC = WF.replace(/^\s*#.*$/gm, '');
const SRC = fs.readFileSync(path.join(ROOT, 'tools/cur_fc.py'), 'utf8');
const near = (a, b, e = 1e-9) => Math.abs(a - b) < e;

test('το script φορτώνει χωρίς copernicusmarine / netCDF4 / numpy· κουτί ίδιο με το πλέγμα κύματος· πρώτο σημείο η θέση του ADCP', () => {
  assert.deepEqual(py(`J(list(C.BOX))`), [31.0, 33.5, 35.5, 36.5]);
  assert.deepEqual(py(`J(list(C.POINTS[0]))`), ['ZENOBIA', 34.8836, 33.6501]);
  assert.doesNotMatch(SRC, /^import (copernicusmarine|netCDF4|numpy)/m);
});

test('είναι ΜΟΝΟ probe: δεν έχει τρόπο λειτουργίας εγγραφής ούτε αγγίζει βάση / R2 / git', () => {
  assert.doesNotMatch(SRC, /--mode|supabase|boto3|\bs3\b.*put|git push|subprocess/i);
  assert.match(SRC, /Δεν γράφτηκε τίποτα μόνιμο/);
});

test('μονάδες: η ταχύτητα μετατρέπεται από τη μονάδα που ΔΗΛΩΝΕΙ το API· άγνωστη μονάδα σταματά', () => {
  const r = py(`J([C.to_ms(3.6,'km/h'),C.to_ms(2,'m/s'),C.to_ms(1,'kn'),C.to_ms(None,'km/h')])`);
  assert.ok(near(r[0], 1) && near(r[1], 2) && near(r[2], 0.514444) && r[3] === null);
  assert.equal(py(`
try: C.to_ms(1,'furlong'); J('δέχτηκε')
except C.CurErr: J('σταμάτησε')`), 'σταμάτησε');
  assert.equal(py(`
try: C.to_ms(1,None); J('δέχτηκε')
except C.CurErr: J('σταμάτησε')`), 'σταμάτησε');
});

test('u/v: «προς ανατολή» = (+u, 0)· «προς νότο» = (0, −v)· η ανάγνωση «από» είναι το αντίθετο διάνυσμα· κενό μένει κενό', () => {
  const r = py(`J([C.uv(1,90),C.uv(1,180),C.uv(1,90,False),C.uv(None,90),C.uv(1,None)])`);
  assert.ok(near(r[0][0], 1) && near(r[0][1], 0) && near(r[1][0], 0) && near(r[1][1], -1) && near(r[2][0], -1));
  assert.equal(r[3], null); assert.equal(r[4], null);
});

test('χρόνος πρόγνωσης για τον χρήστη = ισχύς − διαθεσιμότητα· ό,τι άρχισε πριν βγει το δελτίο ΔΕΝ μετρά ως πρόγνωση', () => {
  assert.deepEqual(py(`a=T('2026-12-22T16:00:00'); J([C.lead_h(T('2026-12-23T04:00:00'),a),C.lead_h(T('2026-12-22T10:00:00'),a),C.scorable(T('2026-12-22T17:00:00'),a),C.scorable(T('2026-12-22T16:00:00'),a),C.scorable(T('2026-12-22T03:00:00'),a)])`),
    [12, -6, true, false, false]);
});

test('κατηγορίες ταχύτητας χωρίς επικάλυψη στα όρια 0,1 / 0,3 / 0,5', () => {
  assert.deepEqual(py(`J([C.speed_bin(x) for x in (0,0.0999,0.1,0.2999,0.3,0.4999,0.5,2,-0.1,None,float('nan'))])`), [0, 0, 1, 1, 2, 2, 3, 3, null, null, null]);
});

test('int16 με βήμα 1 mm/s: το κενό ΔΕΝ γίνεται 0, το 0 δεν γίνεται κενό, εκτός εύρους σταματά', () => {
  assert.deepEqual(py(`J(C.pack([0.1234,None,-0.5,0.0,float('nan')]))`), [123, -32768, -500, 0, -32768]);
  const r = py(`J(C.unpack(C.pack([0.1234,None,-0.5,0.0])))`);
  assert.ok(near(r[0], 0.123) && r[1] === null && near(r[2], -0.5) && r[3] === 0);
  assert.equal(py(`
try: C.pack([40.0]); J('δέχτηκε')
except C.CurErr: J('σταμάτησε')`), 'σταμάτησε');
});

test('κουτί Κύπρου στο πλέγμα 1/24°: 72 × 108 = 7.776 κελιά· πλήρες ωριαίο 10 ημερών σε 3 επίπεδα = 22,4 MB ασυμπίεστο', () => {
  assert.deepEqual(py(`J(list(C.box_cells()))`), [72, 108, 7776]);
  assert.ok(near(py(`J(C.raw_mb(7776,240,3))`), 22.39488, 1e-6));
});

test('ορίζοντας: πλήθος, πρώτη / τελευταία ώρα ΜΕ τιμή, κενά ανάμεσα, ώρες μπροστά· άδεια σειρά δεν σκάει', () => {
  assert.deepEqual(py(`J(C.horizon(['2026-12-22T00:00','2026-12-22T01:00','2026-12-22T02:00','2026-12-22T03:00'],[1.0,None,0.5,None],T('2026-12-22T00:00:00')))`),
    { n: 4, valid: 2, first: '2026-12-22T00:00', last: '2026-12-22T02:00', gaps: 1, ahead_h: 2 });
  assert.deepEqual(py(`J(C.horizon(['a','b'],[None,None]))`), { n: 2, valid: 0, first: null, last: null, gaps: 0, ahead_h: null });
});

test('απάντηση Open-Meteo: κελί που ήρθε, μονάδα, m/s· άλλο πλήθος σημείων ή σειρά με άλλο μήκος σταματά', () => {
  const r = py(`r=C.om_parse(BODY,C.POINTS[:1],T('2026-12-22T00:00:00'))[0]; J([r['code'],r['cell'],r['unit'],r['speed'],r['dir'],r['hz']['valid']])`);
  assert.deepEqual(r, ['ZENOBIA', [34.9, 33.7], 'km/h', [1, null, 0.5, null], [90, null, 180, null], 2]);
  assert.equal(py(`J(C.om_parse(BODY[0],C.POINTS[:1])[0]['code'])`), 'ZENOBIA');
  for (const bad of [`C.om_parse(BODY,C.POINTS[:2])`, `b=json.loads(json.dumps(BODY)); b[0]['hourly']['ocean_current_direction']=[1]; C.om_parse(b,C.POINTS[:1])`])
    assert.equal(py(`
try:
    ${bad}; J('δέχτηκε')
except C.CurErr: J('σταμάτησε')`), 'σταμάτησε');
});

test('διεύθυνση Open-Meteo: με κλειδί πάει στον server πελατών, πάντα UTC και κελί θάλασσας', () => {
  const [a, b] = py(`J([C.om_url(C.POINTS[:2],10),C.om_url(C.POINTS[:2],10,'k e/y')])`);
  assert.match(a, /^https:\/\/marine-api\.open-meteo\.com\/v1\/marine\?latitude=34\.8836,34\.7000&longitude=33\.6501,32\.3800&hourly=ocean_current_velocity,ocean_current_direction&forecast_days=10&timezone=UTC&cell_selection=sea$/);
  assert.match(b, /^https:\/\/customer-marine-api\.open-meteo\.com\/.*&apikey=k%20e%2Fy$/);
});

test('αποτύπωμα δελτίου: ίδιες τιμές → ίδιο· μικρή αλλαγή ή κενό → άλλο· «άλλαξε» μόνο απέναντι στην προηγούμενη ΕΠΙΤΥΧΗ ανάγνωση', () => {
  assert.deepEqual(py(`f=C.fingerprint; J([f([0.1,0.2])==f([0.1000004,0.2]),f([0.1,0.2])==f([0.101,0.2]),f([0.1,None])==f([0.1,0.0]),len(f([]))])`), [true, false, false, 12]);
  assert.deepEqual(py(`J(C.changes([('t1',{'om':'a','med':'x'}),('t2',{'om':'a'}),('t3',{'om':'b','med':'x'}),('t4',{}),('t5',{'om':'b','med':'y'})],'om'))`), ['t3']);
  assert.deepEqual(py(`J(C.changes([('t1',{'om':'a','med':'x'}),('t2',{'om':'a'}),('t3',{'om':'b','med':'x'}),('t4',{}),('t5',{'om':'b','med':'y'})],'med'))`), ['t5']);
  assert.deepEqual(py(`J(C.day_values(['2026-12-23T23:00','2026-12-24T00:00','2026-12-24T23:00','2026-12-25T00:00'],[1,2,3,4],dt.date(2026,12,24)))`), [2, 3]);
});

test('διανυσματική διαφορά: αντίθετα ρεύματα 0,2 m/s απέχουν 0,4 (η διαφορά ταχύτητας θα έδινε 0)· ώρες με κενό αγνοούνται', () => {
  const r = py(`J(list(C.vec_rms([(0.2,0),(0,0.1),None],[(-0.2,0),(0,0.1),(1,1)])))`);
  assert.ok(near(r[0], Math.sqrt(0.16 / 2)) && r[1] === 2);
  assert.deepEqual(py(`J(list(C.vec_rms([None],[(1,1)])))`), [null, 0]);
});

test('ευρετήριο In Situ: μόνο ό,τι τέμνει το κουτί, έχει παράμετρο ρεύματος και πρόσφατα δεδομένα· άγνωστη μορφή → τίποτα', () => {
  const r = py(`idx='''# Title
# product_id,file_name,geospatial_lat_min,geospatial_lat_max,geospatial_lon_min,geospatial_lon_max,time_coverage_start,time_coverage_end,institution,date_update,data_mode,parameters
P,ftp://x/a.nc,34,35,33,34,2026-01-01T00:00:00Z,2026-12-20T00:00:00Z,I,x,R,TEMP EWCT NSCT
P,ftp://x/b.nc,50,51,1,2,2026-01-01T00:00:00Z,2026-12-20T00:00:00Z,I,x,R,EWCT
P,ftp://x/c.nc,34,35,33,34,2026-01-01T00:00:00Z,2026-12-20T00:00:00Z,I,x,R,TEMP PSAL
P,ftp://x/d.nc,34,35,33,34,2019-10-23T00:00:00Z,2019-11-30T00:00:00Z,I,x,R,EWCT
P,ftp://x/e.nc,κακό,35,33,34,2026-01-01T00:00:00Z,2026-12-20T00:00:00Z,I,x,R,EWCT
'''
rows=C.index_rows(idx); J([len(rows),[x['file'] for x in C.index_pick(rows,C.LEVANT,None)],[x['file'] for x in C.index_pick(rows,C.LEVANT,T('2026-11-22T00:00:00'))],C.index_rows('κάτι άλλο\\n1,2,3')])`);
  assert.deepEqual(r, [5, ['a.nc', 'd.nc'], ['a.nc'], []]);
});

test('ο λογαριασμός και το κλειδί σβήνονται από κάθε κείμενο (και κωδικοποιημένα)· ξένο σφάλμα φαίνεται μόνο ως τύπος', () => {
  const env = { COPERNICUSMARINE_SERVICE_PASSWORD: 'p@ss w/1', COPERNICUSMARINE_SERVICE_USERNAME: 'user@x.io', OM_KEY: 'KEY12345' };
  const r = py(`J([C.scrub('a p@ss w/1 b p%40ss%20w%2F1 c user@x.io d ?apikey=KEY12345'),C.public_err(ValueError('https://x?apikey=KEY12345'),'βήμα'),C.public_err(C.CurErr('δικό μας KEY12345'),'βήμα')])`, env);
  assert.equal(r[0], 'a *** b *** c *** d ?apikey=***');
  assert.equal(r[1], 'βήμα: ValueError');
  assert.equal(r[2], 'βήμα: δικό μας ***');
});

test('σύνοψη: γράφει ότι δεν αποθηκεύτηκε τίποτα, δείχνει σφάλματα ως τύπο, και δεν σκάει όταν λείπουν όλα', () => {
  const md = py(`J(C.summarize({'now':'N','om':{'error':'Open-Meteo: HTTPError'},'notes':['σημείωση']}))`);
  assert.match(md, /Δεν γράφτηκε τίποτα μόνιμο/); assert.match(md, /ΣΦΑΛΜΑ: Open-Meteo: HTTPError/); assert.match(md, /7776 κελιά/); assert.match(md, /- σημείωση/);
  assert.match(py(`J(C.summarize({}))`), /Ρεύμα · probe/);
});

test('workflow: μόνο με το χέρι, χωρίς χρονοδιάγραμμα, χωρίς δικαίωμα εγγραφής, μόνο από το main', () => {
  assert.doesNotMatch(WFC, /schedule:|cron:|push:|pull_request/);
  assert.match(WFC, /workflow_dispatch:/);
  assert.match(WFC, /^permissions: \{\}$/m);
  assert.doesNotMatch(WFC, /contents: write|id-token|packages: write|GITHUB_TOKEN/);
  assert.equal((WFC.match(/contents: read/g) || []).length, 1);
  assert.match(WFC, /if: github\.ref == 'refs\/heads\/main'/);
  assert.match(WFC, /persist-credentials: false/);
});

test('workflow: τα secrets φτάνουν μόνο στο βήμα της μέτρησης· τα inputs περνούν ως env και ελέγχονται· ενέργειες καρφωμένες σε SHA', () => {
  assert.equal((WFC.match(/secrets\./g) || []).length, 3);
  const step = WFC.slice(WFC.indexOf('- name: Μέτρηση'), WFC.indexOf('- name: Σύνοψη'));
  assert.equal((step.match(/secrets\./g) || []).length, 3);
  assert.doesNotMatch(WFC.slice(WFC.indexOf('run: |', WFC.indexOf('- name: Μέτρηση'))), /\$\{\{\s*inputs\./);
  assert.match(step, /case "\$WATCH" in ''\|\*\[!0-9\]\*\)/); assert.match(step, /case "\$EVERY" in/); assert.match(step, /case "\$SKIP" in/);
  assert.match(step, /Λείπει το OM_KEY/);
  for (const u of WFC.match(/uses: \S+/g)) assert.match(u, /@[0-9a-f]{40}$/);
  assert.match(WFC, /copernicusmarine==2\.5\.3 netCDF4==1\.7\.6 numpy==2\.5\.3/);
});

test('δεν αγγίζει τίποτα ξένο: το workflow δεν αναφέρει vf-collect, βάση ή άλλο κλαδί δεδομένων', () => {
  assert.doesNotMatch(WFC, /supabase|sat-wave-data|edge|deploy|play-aab/i);
  assert.doesNotMatch(SRC, /vf_fc|vf_obs|vf-collect|sat_wave/);
});

test('χωρίς το κλειδί της συνδρομής ΔΕΝ γίνεται καμία κλήση στο Open-Meteo (το δωρεάν API δεν είναι για εμπορική χρήση)', () => {
  assert.equal(py(`
try: C.need_key(); J('κάλεσε')
except C.CurErr as e: J(str(e))`, { OM_KEY: '' }), 'λείπει το OM_KEY');
  assert.equal(py(`J(C.need_key())`, { OM_KEY: ' abc ' }), 'abc');
  assert.doesNotMatch(SRC, /['"]https:\/\/marine-api\.open-meteo\.com\/data/);
});
