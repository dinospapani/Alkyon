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

test('απάντηση Open-Meteo: κελί που ήρθε, μονάδα, m/s· άλλο πλήθος σημείων ή σειρά με άλλο μήκος σταματά', () => {
  const r = py(`r=C.om_parse(BODY,C.POINTS[:1],T('2026-12-22T00:00:00'))[0]; J([r['code'],r['cell'],r['unit'],r['speed'],r['dir'],r['hz']['valid']])`);
  assert.deepEqual(r, ['ZENOBIA', [34.9, 33.7], 'km/h', [1, null, 0.5, null], [90, null, 180, null], 2]);
  assert.equal(py(`b=json.loads(json.dumps(BODY)); b[0]['hourly_units']['ocean_current_direction']='rad'
try: C.om_parse(b,C.POINTS[:1]); J('δέχτηκε')
except C.CurErr: J('σταμάτησε')`), 'σταμάτησε');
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

test('διανυσματική διαφορά: αντίθετα ρεύματα 0,2 m/s απέχουν 0,4 (η διαφορά ταχύτητας θα έδινε 0)· ώρες με κενό αγνοούνται', () => {
  const r = py(`J(list(C.vec_rms([(0.2,0),(0,0.1),None],[(-0.2,0),(0,0.1),(1,1)])))`);
  assert.ok(near(r[0], Math.sqrt(0.16 / 2)) && r[1] === 2);
  assert.deepEqual(py(`J(list(C.vec_rms([None],[(1,1)])))`), [null, 0]);
});

test('workflow: με το χέρι + ΕΝΑ χρονοδιάγραμμα (m-cur-cron, δηλωμένη αλλαγή), χωρίς δικαίωμα εγγραφής, μόνο από το main', () => {
  assert.doesNotMatch(WFC, /push:|pull_request/); assert.equal((WFC.match(/cron:/g) || []).length, 1);   // βλ. tests/unit/m-cur-cron.test.mjs
  assert.match(WFC, /workflow_dispatch:/);
  assert.match(WFC, /^permissions: \{\}$/m);
  assert.doesNotMatch(WFC, /contents: write|id-token|packages: write|GITHUB_TOKEN/);
  assert.equal((WFC.match(/contents: read/g) || []).length, 4);                    // m-cur-store 2: τρία jobs, όλα μόνο με ανάγνωση
  assert.equal((WFC.match(/^    if: github\.ref == 'refs\/heads\/main' && /gm) || []).length, 4);
  assert.match(WFC, /persist-credentials: false/);
});

test('workflow: τα secrets φτάνουν μόνο στο βήμα της μέτρησης· τα inputs περνούν ως env και ελέγχονται· ενέργειες καρφωμένες σε SHA', () => {
  assert.equal((WFC.match(/secrets\./g) || []).length, 10);                          // m-cur-store 2: 3 μέτρηση + 3 λήψη + 3 κάδος (βλ. m-cur-store.test.mjs) · m-cur-cron: + 1 email ειδοποίησης
  const step = WFC.slice(WFC.indexOf('- name: Μέτρηση'), WFC.indexOf('- name: Σύνοψη'));
  assert.equal((step.match(/secrets\./g) || []).length, 3);
  for (const run of WFC.split(/\n\s+run: /).slice(1)) assert.doesNotMatch(run.split(/\n      - /)[0], /\$\{\{\s*inputs\./);   // κανένα input μέσα σε εντολή κελύφους
  assert.match(step, /case "\$WATCH" in ''\|\*\[!0-9\]\*\)/); assert.match(step, /case "\$EVERY" in/); assert.match(step, /case "\$w" in om\|med\|smoc\|insitu\) ;; \*\) echo "::error::skip/);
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

// ---------------------------------------------------------------- v2: διορθώσεις από τον 1ο έλεγχο του ChatGPT («όχι ακόμη»)
test('ορίζοντας: ώρες με ταχύτητα ΚΑΙ ώρες με πλήρες διάνυσμα, πρώτη / τελευταία, κενά, ώρες μπροστά· άδεια σειρά δεν σκάει', () => {
  assert.deepEqual(py(`J(C.horizon(['2026-12-22T00:00','2026-12-22T01:00','2026-12-22T02:00','2026-12-22T03:00'],[1.0,None,0.5,None],T('2026-12-22T00:00:00'),[90,None,None,None]))`),
    { n: 4, valid: 2, vec: 1, first: '2026-12-22T00:00', last: '2026-12-22T02:00', gaps: 1, ahead_h: 2 });
  assert.deepEqual(py(`J(C.horizon(['a','b'],[None,None]))`), { n: 2, valid: 0, vec: null, first: null, last: null, gaps: 0, ahead_h: null });
});

test('P0.2: έγκυρο JSON χωρίς καμία τιμή ΔΕΝ είναι επιτυχία (usable = 0 → FAILED)· μερικά σημεία → PARTIAL', () => {
  const r = py(`E=[{} for _ in C.POINTS]; e=C.om_parse(E,C.POINTS); g=C.om_parse(BODY,C.POINTS[:1])
N=[{'latitude':1,'longitude':2,'hourly_units':{'ocean_current_velocity':'km/h','ocean_current_direction':'°'},'hourly':{'time':['2026-12-22T00:00'],'ocean_current_velocity':[None],'ocean_current_direction':[None]}}]
strip=lambda ps:[{k:v for k,v in p.items() if k not in('time','speed','dir')} for p in ps]
J([C.usable(e),C.usable(g),C.usable(C.om_parse(N,C.POINTS[:1])),
   C.status({'om':{'usable':0,'points':strip(e),'tried':[]}})['om'],
   C.status({'om':{'usable':1,'points':strip(g),'tried':[]}})['om'],
   C.status({'om':{'usable':1,'points':strip(g),'tried':['16 μέρες → …']}})['om'],
   C.status({'om':{'usable':1,'points':strip(g+e[:1]),'tried':[]}})['om'],
   C.status({'skip':['om','med','smoc','insitu']})])`);
  assert.deepEqual(r, [0, 1, 0, 'FAILED', 'OK', 'PARTIAL', 'PARTIAL', { om: 'SKIPPED', med: 'SKIPPED', smoc: 'SKIPPED', insitu: 'SKIPPED' }]);
});

test('P0.2: Copernicus χωρίς αρχείο ή χωρίς κελιά θάλασσας = FAILED· SMOC χωρίς κοινά ζεύγη = FAILED· ευρετήρια χωρίς γραμμές = FAILED', () => {
  const r = py(`s=C.status
J([s({'med':{'file_mb':3.1,'sea_cells':0}})['med'],s({'med':{'error':'x'}})['med'],s({'med':{'file_mb':3.1,'sea_cells':10}})['med'],s({'med':{'file_mb':3.1,'sea_cells':10,'plan_error':'x'}})['med'],
   s({'smoc':{'rows':[{'n_total':0},{'n_total':0}]}})['smoc'],s({'smoc':{'rows':[{'n_total':5},{'n_total':0}]}})['smoc'],s({'smoc':{'rows':[{'n_total':5}]}})['smoc'],s({})['smoc'],
   s({'insitu':{'P':{'index':{'d':{'rows':0}}}}})['insitu'],s({'insitu':{'P':{'index':{'d':{'rows':4},'e':{'error':'x'}}}}})['insitu']])`);
  assert.deepEqual(r, ['FAILED', 'FAILED', 'OK', 'PARTIAL', 'FAILED', 'PARTIAL', 'OK', 'FAILED', 'FAILED', 'PARTIAL']);
});

test('P0.3: αποτύπωμα από ώρα + ΔΥΟ συνιστώσες μίας μέρας· αλλάζει αν αλλάξει μόνο η δεύτερη ή το κελί· άδεια / ελλιπής μέρα → None, ποτέ αποτύπωμα του κενού', () => {
  const r = py(`D=dt.date(2026,12,24); t=['2026-12-24T%02d:00'%h for h in range(24)]; a=[0.1]*24; b=[90.0]*24; f=C.fp_vec
b2=list(b); b2[5]=91.0; short=[0.1]*23+[None]
x=f(t,a,b,D); y=f(t,a,b,D,tag=[1,2])
J([len(x), x==f(t,list(a),list(b),D), x==f(t,a,b2,D), [x==y, x.split('@')[0]==y.split('@')[0]], f(t,short,b,D), f([],[],[],D), f(t,a,b,dt.date(2026,12,25)),
   f(t,a,[None]*24,D), f(['2026-12-23T23:00']+t,[9.9]+a,[1.0]+b,D)==x, f(t+t[:3],a+a[:3],b+b[:3],D)==x, f(t[:20],a[:20],b[:20],D)])`);
  assert.deepEqual(r, [19, true, false, [false, true], null, null, null, null, true, true, null]);
});

test('P0.3: «άλλαξε» = ανάμεσα σε ποια δύο ΕΠΙΤΥΧΕΙΣ αναγνώσεις· λιγότερες από δύο → INSUFFICIENT_DATA, ποτέ «δεν άλλαξε»', () => {
  const T5 = `[('t1',{'om':'a','med':'x'}),('t2',{'om':'a','med':None}),('t3',{'om':'b','med':'x'}),('t4',{'om':None}),('t5',{'om':'b','med':'y'})]`;
  assert.deepEqual(py(`J(C.changes(${T5},'om'))`), [{ last_old: 't2', first_new: 't3', kind: 'values' }]);
  assert.deepEqual(py(`J(C.changes(${T5},'med'))`), [{ last_old: 't3', first_new: 't5', kind: 'values' }]);
  assert.deepEqual(py(`w=C.watch_state; J([w(${T5},'om'),w([('t1',{'om':'a'}),('t2',{'om':'a'})],'om'),w([('t1',{'om':'a'})],'om'),w([('t1',{'om':None}),('t2',{'om':None})],'om'),w([],'om'),w([('t1',{'om':'a'}),('t2',{'om':None}),('t3',{})],'om')])`),
    ['CHANGED', 'NO_CHANGE', 'INSUFFICIENT_DATA', 'INSUFFICIENT_DATA', 'INSUFFICIENT_DATA', 'INSUFFICIENT_DATA']);
  assert.deepEqual(py(`s=C.status; J([s({'watch':{'om_state':'INSUFFICIENT_DATA','med_state':'INSUFFICIENT_DATA'}})['watch'],s({'watch':{'om_state':'NO_CHANGE','med_state':'INSUFFICIENT_DATA'}})['watch'],s({'watch':{'om_state':'CHANGED','med_state':'NO_CHANGE'}})['watch'],s({'watch':{'om_state':'SKIPPED','med_state':'INSUFFICIENT_DATA'}})['watch']])`),
    ['FAILED', 'PARTIAL', 'OK', 'FAILED']);
});

test('P0.1: κοινό κελί = το ΚΟΝΤΙΝΟΤΕΡΟ έγκυρο, όχι το πρώτο του πλέγματος· κανένα έγκυρο → None', () => {
  const r = py(`la=[34.0,34.1,34.2]; lo=[33.0,33.1,33.2]; n=C.nearest_cell
allv=[[True]*3 for _ in range(3)]; hole=[[True,True,True],[True,False,True],[True,True,True]]
a=n(la,lo,allv,34.1,33.1); b=n(la,lo,hole,34.1,33.1); c=n(la,lo,[[False]*3]*3,34.1,33.1); d=n(la,lo,allv,34.21,33.19)
J([list(a[:2]),a[2],list(b[:2]),b[2]>5,c,list(d[:2])])`);
  assert.deepEqual(r, [[1, 1], 0, [1, 0], true, null, [2, 2]]);
  assert.match(SRC, /def _cell_series[\s\S]*?valid = ok if valid is None else \(valid & ok\)[\s\S]*?nearest_cell\(lats, lons, valid\.tolist\(\), lat0, lon0\)/);
  assert.match(SRC, /c = p\['cell'\] if None not in p\['cell'\] else p\['ask'\]/);
  assert.doesNotMatch(SRC, /def _series\(/);
});

test('σχεδιαζόμενο αρχείο: το πρώτο επίπεδο και τα δύο εκατέρωθεν των 15 m', () => {
  assert.deepEqual(py(`D=[1.02,3.17,5.46,7.92,10.54,13.32,16.27,19.4]; J([C.levels_for(D),C.levels_for([1.0,5.0]),C.levels_for([20.0,30.0]),C.levels_for([1.0]),C.levels_for([]),C.levels_for([1.0,15.0,18.0])])`),
    [[0, 5, 6], [0, 1], [0], [0], [], [0, 1, 2]]);
});

test('P1.1: ΟΛΗ η σύνοψη και όλο το JSON περνούν από scrub (κλειδί μέσα σε metadata / attributes τρίτων δεν φτάνει στο τέλος)', () => {
  const env = { COPERNICUSMARINE_SERVICE_PASSWORD: 'p@ss w/1', COPERNICUSMARINE_SERVICE_USERNAME: 'user@x.io', OM_KEY: 'KEY12345' };
  const r = py(`R={'now':'N','om':{'meta':{'source':'https://x?apikey=KEY12345'},'tried':['16 μέρες → KEY12345']},'med':{'attrs':{'source':'u=user@x.io p=p%40ss%20w%2F1'},'file_mb':1,'sea_cells':2},'notes':['σημείωση KEY12345'],'KEY12345':'k'}
md=C.summarize(R); o=C.scrub_obj(R)
J([('KEY12345' in md) or ('user@x.io' in md) or ('p%40ss' in md), md.count('***')>=4, json.dumps(o,ensure_ascii=False).count('KEY12345'), list(o.keys())[-1], C.scrub_obj([1,None,('KEY12345',2.5)])])`, env);
  assert.deepEqual(r, [false, true, 0, '***', [1, null, ['***', 2.5]]]);
  const e = py(`import urllib.error
J([C.scrub('a p@ss w/1 b p%40ss%20w%2F1 c user@x.io d ?apikey=KEY12345'),C.public_err(ValueError('https://x?apikey=KEY12345'),'βήμα'),C.public_err(C.CurErr('δικό μας KEY12345'),'βήμα'),
   C.public_err(urllib.error.HTTPError('https://x?apikey=KEY12345',400,'Bad KEY12345',{},None),'Open-Meteo')])`, env);
  assert.deepEqual(e, ['a *** b *** c *** d ?apikey=***', 'βήμα: ValueError', 'βήμα: δικό μας ***', 'Open-Meteo: HTTPError 400']);
  assert.match(SRC, /def save\(R, out\):[\s\S]*?clean = scrub_obj\(R\)[\s\S]*?md = summarize\(clean\)/);
});

test('P1.3: ευρετήριο In Situ: άγνωστη μορφή ξεχωρίζει από «0 γραμμές»· χωρίς στήλη παραμέτρων το ρεύμα ΔΕΝ θεωρείται επιβεβαιωμένο', () => {
  const r = py(`H='# product_id,file_name,geospatial_lat_min,geospatial_lat_max,geospatial_lon_min,geospatial_lon_max,time_coverage_start,time_coverage_end,institution,date_update,data_mode,parameters'
L=['# Title',H,
 'P,ftp://x/GL_TS_DB_6203651.nc,34,35,33,34,2026-01-01T00:00:00Z,2026-12-20T00:00:00Z,I,x,R,TEMP EWCT NSCT',
 'P,ftp://x/GL_TV_HF_HFR-TirLig-Total.nc,43,44.5,9,10.5,2026-01-01T00:00:00Z,2026-12-22T08:00:00Z,I,x,R,EWCT NSCT',
 'P,ftp://x/MO_TS_MO_61277.nc,34,35,33,34,2026-01-01T00:00:00Z,2026-12-20T00:00:00Z,I,x,R,TEMP PSAL',
 'P,ftp://x/GL_TS_DB_OLD.nc,34,35,33,34,2019-10-23T00:00:00Z,2019-11-30T00:00:00Z,I,x,R,EWCT',
 'P,ftp://x/e.nc,κακό,35,33,34,2026-01-01T00:00:00Z,2026-12-20T00:00:00Z,I,x,R,EWCT']
nop='# file_name,geospatial_lat_min,geospatial_lat_max,geospatial_lon_min,geospatial_lon_max,time_coverage_start,time_coverage_end\\nftp://x/GL_TS_DB_1.nc,34,35,33,34,2026-01-01T00:00:00Z,2026-12-20T00:00:00Z\\n'
h,rows=C.index_rows('\\n'.join(L)); lev=C.index_pick(rows,C.LEVANT,None); rec=C.index_pick(rows,C.LEVANT,T('2026-11-22T00:00:00')); med=C.index_pick(rows,C.MEDSEA,None)
h2,r2=C.index_rows(nop); u=C.index_pick(r2,C.LEVANT,None)
J([len(rows),[[x['platform'],x['cur']] for x in lev],[x['platform'] for x in rec if x['cur']],[x['platform'] for x in med if '_HF_' in x['file']],list(C.index_rows('κάτι άλλο\\n1,2,3')),[x['cur'] for x in u],
   [C.platform_of(x) for x in ['a/b/GL_TV_HF_HFR-TirLig-Total.nc','GL_TS_DB_6203651_202612.nc','x.nc']]])`);
  assert.deepEqual(r, [5, [['6203651', true], ['61277', false], ['OLD', true]], ['6203651'], ['HFR-TirLig-Total'], [null, []], [null], ['HFR-TirLig-Total', '6203651', 'x']]);
});

test('P1.2 / P1.4 / P1.5: το probe ανοίγει πραγματικό αρχείο radar και drifter, διαβάζει τα χρονικά όρια, και μετρά τη ΣΧΕΔΙΑΖΟΜΕΝΗ μορφή', () => {
  assert.match(SRC, /def _describe_nc[\s\S]*?last_nonempty[\s\S]*?last_vec/); assert.doesNotMatch(SRC, /last_valid/);
  assert.match(SRC, /tot = \[r for r in x\['radar'\] if 'total' in r\['file'\]\.lower\(\)\]   #/);
  assert.match(SRC, /best\['radar'\][\s\S]*?best\['drifter'\]/);
  assert.match(SRC, /index_pick\(rows, MEDSEA, None\)/);
  assert.match(SRC, /def _nc_bounds[\s\S]*?getattr\(tv, 'bounds', None\)[\s\S]*?ΑΝΕΠΙΒΕΒΑΙΩΤΟ/);
  assert.match(SRC, /def med_plan[\s\S]*?levels_for\(depths\)[\s\S]*?'i2', \('time', 'lev', 'cell'\)/);
  assert.match(SRC, /'cell_methods'/);
});

test('P1.6 / P2: παρακολούθηση ως 300′ (job 350′) με αποθήκευση μετά από κάθε ανάγνωση· άγνωστο skip σταματά· η συμπίεση ελέγχεται από την υπογραφή', () => {
  assert.equal(py(`J(C.WATCH_MAX)`), 300);
  assert.match(WFC, /timeout-minutes: 350/);
  assert.match(SRC, /ticks\.append\(\(iso\(tn\), fp\)\)[\s\S]{0,700}save\(R, a\.out\)/);
  assert.deepEqual(py(`J([sorted(C.parse_skip('med, smoc')),sorted(C.parse_skip('')),sorted(C.parse_skip('om,insitu,med,smoc'))])`), [['med', 'smoc'], [], ['insitu', 'med', 'om', 'smoc']]);
  assert.equal(py(`
try: C.parse_skip('mes'); J('πέρασε')
except C.CurErr: J('σταμάτησε')`), 'σταμάτησε');
  assert.match(SRC, /inspect\.signature\(cm\.subset\)\.parameters/);
  assert.doesNotMatch(SRC, /except TypeError:\n\s+cm\.subset/);
});

test('σύνοψη: γράφει ότι δεν αποθηκεύτηκε τίποτα, δείχνει κατάσταση ανά ενότητα, και δεν σκάει όταν λείπουν όλα', () => {
  const md = py(`J(C.summarize({'now':'N','om':{'tried':['16 μέρες → Open-Meteo: HTTPError 400']},'notes':['σημείωση']}))`);
  assert.match(md, /Δεν γράφτηκε τίποτα μόνιμο/); assert.match(md, /\| om \| \*\*FAILED\*\* \|/); assert.match(md, /ΔΕΝ κρατήθηκε: 16 μέρες → Open-Meteo: HTTPError 400/); assert.match(md, /- σημείωση/);
  assert.match(py(`J(C.summarize({}))`), /Ρεύμα · probe/);
  const w = py(`J(C.summarize({'watch':{'ticks':[1],'every':15,'day':'2026-12-24','om_state':'INSUFFICIENT_DATA','med_state':'SKIPPED'}}))`);
  assert.match(w, /Open-Meteo: \*\*INSUFFICIENT_DATA\*\*/); assert.match(w, /ΔΕΝ αποδεικνύει μόνη της ότι βγήκε νέο δελτίο/);
});

// ---------------------------------------------------------------- v3: τα τρία P1 του 2ου ελέγχου του ChatGPT («εγκρίνω merge», με παρατηρήσεις)
test('v3 P1.1: In Situ = OK μόνο αν υπάρχουν δείγματα που ΑΝΟΙΞΑΝ και κανένα σφάλμα προϊόντος· αποτυχία δειγμάτων → PARTIAL', () => {
  const r = py(`s=lambda ins: C.status({'insitu':ins})['insitu']; I={'d':{'rows':4}}; G={'vars':{'EWCT':{}}}
J([s({'P':{'index':I,'samples':{'radar':G,'drifter':G}}}),
   s({'P':{'index':I,'samples':{'radar':{'error':'x'},'drifter':{'error':'y'}}},'Q':{'error':'κατάλογος','index':{},'samples':{}}}),
   s({'P':{'index':I,'samples':{'radar':G,'drifter':{'error':'y'}}}}),
   s({'P':{'index':I,'samples':{}}}),
   s({'P':{'index':I,'samples':{'radar':G}},'Q':{'error':'κατάλογος','index':{},'samples':{}}}),
   s({'P':{'index':{'d':{'rows':0}},'samples':{'radar':G}}})])`);
  assert.deepEqual(r, ['OK', 'PARTIAL', 'PARTIAL', 'PARTIAL', 'PARTIAL', 'FAILED']);
  assert.doesNotMatch(SRC, /v\.get\('sample'\)/);
});

test('v3 P1.2: ίδιες τιμές με λιγότερες ώρες ή από άλλο κελί ΔΕΝ είναι «CHANGED»', () => {
  const r = py(`D=dt.date(2026,12,24); t=['2026-12-24T%02d:00'%h for h in range(24)]; a=[0.1]*24; b=[90.0]*24; f=C.fp_vec; w=C.watch_state
full=f(t,a,b,D,tag=[3,4]); part=f(t[:20],a[:20],b[:20],D,tag=[3,4]); other=f(t,a,b,D,tag=[3,5]); a2=list(a); a2[0]=0.2; newv=f(t,a2,b,D,tag=[3,4])
k=lambda *x:[('t%d'%i,{'om':v}) for i,v in enumerate(x)]
J([w(k(full,part),'om'), w(k(full,part,full),'om'), w(k(full,other),'om'), C.changes(k(full,other),'om')[0]['kind'], w(k(full,newv),'om'), w(k(full,other,newv),'om'),
   C.status({'watch':{'om_state':'CELL_CHANGED','med_state':'NO_CHANGE'}})['watch'], C.FP_NEED])`);
  assert.deepEqual(r, ['INSUFFICIENT_DATA', 'NO_CHANGE', 'CELL_CHANGED', 'cell', 'CHANGED', 'CELL_CHANGED', 'PARTIAL', 24]);
  assert.match(py(`J(C.summarize({'watch':{'ticks':[1,2],'every':15,'day':'d','om_state':'CELL_CHANGED','om_changes':[{'last_old':'a','first_new':'b','kind':'cell'}],'med_state':'NO_CHANGE'}}))`), /ΑΛΛΟ ΚΕΛΙ \(δεν συγκρίνεται\) ανάμεσα a και b/);
});

test('v3 P1.3: το δείγμα γράφει «τελευταία ΜΗ ΚΕΝΗ τιμή», χωριστά την ώρα με τις δύο συνιστώσες, και ότι το QC δεν εφαρμόστηκε', () => {
  const md = py(`J(C.summarize({'insitu':{'P':{'index':{},'samples':{'radar':{'file':'f.nc','mb':1,'time_first':'a','time_last':'b','last_nonempty':'c','last_nonempty_var':'EWCT','last_vec':'d','qc_vars':['EWCT_QC'],'vars':{}}}}}}))`);
  assert.match(md, /τελευταία ΜΗ ΚΕΝΗ τιμή c \(EWCT\) · τελευταία ώρα με ΚΑΙ τις δύο συνιστώσες d · σημαίες ποιότητας \(QC\): EWCT_QC — ΔΕΝ εφαρμόστηκαν/);
});

// ---------------------------------------------------------------- m-cur-store βήμα 1: μέτρηση του επιφανειακού ωριαίου (2D) — μόνο probe
test('m-cur-store 1: 2D απέναντι στο 1ο επίπεδο του 3D μόνο στις ΚΟΙΝΕΣ ώρες και στο ΙΔΙΟ κελί· μετρά ώρες ΜΕ ΤΙΜΕΣ και όσες έχει μόνο το 2D', () => {
  const r = py(`t=[T('2026-12-22T%02d:00:00'%h) for h in range(4)]
g3={'cell':[34.9,33.7],'times':t[:3],'series':{'uo':[0.1,0.2,None],'vo':[0.0,0.0,0.0]}}
g2={'cell':[34.9,33.7],'times':t,'series':{'uo':[0.1,0.2,0.3,None],'vo':[0.0,0.1,0.0,0.0]}}
a=C.surface_vs3d(g2,g3); b=C.surface_vs3d(dict(g2,cell=[34.9,33.75]),g3); c=C.surface_vs3d(dict(g2,cell=[34.9000004,33.7]),g3)
J([a['common_hours'],a['rms'],a['max'],a['verdict'],a['only_2d_hours'],a['hours_2d'],a['hours_3d'],b.get('note'),'rms' in b,c['common_hours']])`);
  assert.deepEqual(r, [2, 0.0707, 0.1, 'ΔΙΑΦΟΡΕΤΙΚΕΣ: άλλη ποσότητα ή άλλο δελτίο', 1, 3, 2, 'ΑΛΛΟ κελί (2D [34.9, 33.75], 3D [34.9, 33.7]): δεν συγκρίνεται', false, 2]);
  assert.deepEqual(py(`t=[T('2026-12-22T%02d:00:00'%h) for h in range(3)]; g={'cell':[1,2],'times':t,'series':{'uo':[0.1,0.2,0.3],'vo':[0.0,0.0,0.0]}}
h=dict(g,series={'uo':[0.1004,0.2,0.3],'vo':[0.0,0.0,0.0]}); k=dict(g,series={'uo':[0.105,0.2,0.3],'vo':[0.0,0.0,0.0]})
J([C.surface_vs3d(g,g)['verdict'],C.surface_vs3d(g,h)['verdict'],C.surface_vs3d(g,k)['verdict']])`), ['ίδιες τιμές (στρογγύλευση)', 'ίδιες τιμές (στρογγύλευση)', 'σχεδόν ίδιες, θέλει έλεγχο']);
});

test('m-cur-store 1: άλλη σήμανση ώρας (:30 απέναντι σε :00) ή άδειο 3D → «δεν συγκρίθηκε τίποτα», ποτέ «το 2D έχει 240 παραπάνω ώρες»', () => {
  const r = py(`t0=[T('2026-12-22T%02d:00:00'%h) for h in range(3)]; t30=[T('2026-12-22T%02d:30:00'%h) for h in range(3)]
g2={'cell':[1,2],'times':t30,'series':{'uo':[0.1]*3,'vo':[0.0]*3}}; g3={'cell':[1,2],'times':t0,'series':{'uo':[0.1]*3,'vo':[0.0]*3}}
a=C.surface_vs3d(g2,g3); b=C.surface_vs3d(g2,dict(g3,times=[],series={'uo':[],'vo':[]}))
J([a.get('note'),'only_2d_hours' in a,'rms' in a,b.get('note'),'only_2d_hours' in b])`);
  assert.deepEqual(r, ['ΚΑΜΙΑ κοινή ώρα, δεν συγκρίθηκε τίποτα: το 2D αρχίζει 2026-12-22T00:30:00Z, το 3D 2026-12-22T00:00:00Z (άλλη σήμανση ώρας;)', false, false,
    'ΚΑΜΙΑ κοινή ώρα, δεν συγκρίθηκε τίποτα: το 2D αρχίζει 2026-12-22T00:30:00Z, το 3D — (άλλη σήμανση ώρας;)', false]);
});

test('m-cur-store 1: η μέτρηση 2D μπαίνει στη σύνοψη με τα όριά της γραμμένα, δεν γράφει πουθενά, και δεν αλλάζει την κατάσταση των άλλων ενοτήτων', () => {
  const md = py(`J(C.summarize({'med2d':{'dataset':'x-2D_PT1H-m','hours':264,'hours_with_values':240,'last_with_values':'2026-12-31T23:00:00Z','days_ahead':9.4,'min_fill':1.0,'last_full':'2026-12-31T23:00:00Z','cut_by_request':'όχι',
'vs3d':[{'point':'ZENOBIA','cell_2d':[1,2],'cell_3d':[1,2],'common_hours':120,'rms':0.0,'max':0.0,'verdict':'ίδιες τιμές (στρογγύλευση)','only_2d_hours':120,'extra_tail_hours':120,'hours_2d':240,'hours_3d':120},{'point':'PAPHOS','note':'ΚΑΜΙΑ κοινή ώρα'}],
'daily':{'dataset':'x_P1D-m','days':10,'first':'a','last':'b'}}}))`);
  assert.match(md, /### 2β\. Copernicus Μεσογείου · ΕΠΙΦΑΝΕΙΑ ωριαία \(2D\)/);
  assert.match(md, /σε ΤΟΥΛΑΧΙΣΤΟΝ ένα κελί: 240/); assert.match(md, /από τις 00:00 UTC σήμερα, όχι από τώρα\): 264/); assert.match(md, /μέρες μπροστά από τώρα: 9\.4/);
  assert.match(md, /σε 2 σημεία \(ΟΧΙ σε όλο το κουτί\)/); assert.match(md, /ZENOBIA: ίδιο κελί \[1, 2\] · κοινές ώρες 120 · RMS 0\.0 · μέγιστη διαφορά 0\.0 m\/s → ίδιες τιμές \(στρογγύλευση\) · ώρες του 2D ΜΕΤΑ το τέλος του 3D: 120 · ώρες που έχει μόνο το 2D συνολικά: 120/);
  assert.match(md, /PAPHOS: ΚΑΜΙΑ κοινή ώρα/); assert.match(md, /ημερήσιος μέσος όρος `x_P1D-m` στο ZENOBIA: 10 μέρες με τιμές στην ΕΠΙΦΑΝΕΙΑ[^\n]*δεν ελέγχθηκαν/);
  assert.match(py(`J(C.summarize({'med2d':{'error':'επιφάνεια 2D: ValueError'}}))`), /ΣΦΑΛΜΑ: επιφάνεια 2D: ValueError/);
  assert.deepEqual(py(`J(C.status({'med2d':{'error':'x'},'med':{'file_mb':1,'sea_cells':2}})['med'])`), 'OK');
  assert.match(SRC, /def med_surface[\s\S]*?'2D_PT1H' in d[\s\S]*?end_datetime=iso\(now \+ dt\.timedelta\(days=11\)\)/);
  assert.match(SRC, /try:\n\s+R\['med2d'\] = med_surface\([\s\S]{0,200}except Exception as e:[^\n]*\n\s+R\['med2d'\] = \{'error': public_err\(e, 'επιφάνεια 2D'\)\}/);
  assert.match(SRC, /for name, la, lo in POINTS\[:3\]:/);
  assert.doesNotMatch(SRC, /boto3|put_object|upload_file/);
});

test('m-cur-store 1 (ChatGPT P1): πληρότητα με παρονομαστή τη ΜΕΓΙΣΤΗ κάλυψη και με τις κενές ώρες μέσα· «παραπάνω ορίζοντας» = μόνο ώρες ΜΕΤΑ το τέλος του 3D', () => {
  const r = py(`f=C.fill_stats; t=['a','b','c','d']
J([f([100,0,100],t), f([50,100,50],t), f([100,100,0,0],t), f([0,0],t), f([],[])])`);
  assert.deepEqual(r, [{ sea_cells: 100, min_fill: 0, gaps_inside: 1, last_full: 'c' }, { sea_cells: 100, min_fill: 0.5, gaps_inside: 0, last_full: 'b' },
    { sea_cells: 100, min_fill: 1, gaps_inside: 0, last_full: 'b' }, { sea_cells: 0 }, { sea_cells: 0 }]);
  const v = py(`t=[T('2026-12-22T%02d:00:00'%h) for h in range(5)]
g2={'cell':[1,2],'times':t,'series':{'uo':[0.1]*5,'vo':[0.0]*5}}
hole={'cell':[1,2],'times':t[:3],'series':{'uo':[0.1,None,0.1],'vo':[0.0,0.0,0.0]}}
a=C.surface_vs3d(dict(g2,times=t[:3],series={'uo':[0.1]*3,'vo':[0.0]*3}),hole); b=C.surface_vs3d(g2,hole)
J([a['only_2d_hours'],a['extra_tail_hours'],b['only_2d_hours'],b['extra_tail_hours']])`);
  assert.deepEqual(v, [1, 0, 3, 2]);
});

