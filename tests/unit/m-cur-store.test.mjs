// m-cur-store βήμα 2 (Dinos 22/12/2026 20:05 «Ναι», μόνο κώδικας): αποθήκευση προγνώσεων ρεύματος σε ιδιωτικό κάδο R2.
// Εδώ ελέγχεται η καθαρή λογική του tools/cur_store.py με ΨΕΥΤΙΚΟ κάδο (χωρίς δίκτυο, χωρίς boto3 / numpy) και οι κανόνες του workflow.
// Το πακετάρισμα πλέγματος (netCDF4) τρέχει μόνο όπου υπάρχει netCDF4 (τοπικά)· στο CI παραλείπεται και το γράφει.
import test from 'node:test'; import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import path from 'node:path'; import fs from 'node:fs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const PRE = `import sys,json,os,datetime as dt; sys.path.insert(0, ${JSON.stringify(path.join(ROOT, 'tools'))}); import cur_store as S; C=S.C
U=dt.timezone.utc; NOW=dt.datetime(2026,12,22,13,30,tzinfo=U)
def J(x): print(json.dumps(x))
class R2:
    dry=False
    def __init__(s, fail=()): s.o={}; s.log=[]; s.fail=set(fail)
    def put_new(s,key,body,meta):
        s.log.append(key)
        if any(f in key for f in s.fail): raise RuntimeError('δίκτυο SECRETVALUE')
        if key in s.o: return False
        s.o[key]=(bytes(body),dict(meta)); return True
    def head(s,key): return dict(s.o[key][1]) if key in s.o else None
    def get(s,key): return s.o[key][0]
FILES={}
def mk(names=('med2d-cy','om-cur'), rid='20261222T133000Z-777-1', extra=None):
    src={}
    for n in names:
        ext='json.gz' if n.startswith('om') else 'nc'
        body=('data of '+n).encode(); fp=S.sha(b'fp'+body); f=n+'.'+ext; FILES[f]=body
        src[n]={'status':'OK','file':f,'bytes':len(body),'file_sha256':S.sha(body),'data_fingerprint':fp,'key':S.data_key('2026-12-22',n,fp,ext),'meta':{'hours':240},'availability':None}
    src.update(extra or {})
    return {'schema':S.SCHEMA,'run':{'id':rid,'utc':'2026-12-22T13:30:00Z','day':'2026-12-22','sha':'abc'},'sources':src,'notes':[],'om_meta':None}
RD=lambda n: FILES[n]
def bad(f):
    try: f(); return 'δέχτηκε'
    except C.CurErr as e: return str(e)
`;
const py = (code, env = {}) => JSON.parse(execFileSync('python3', ['-c', PRE + code], { encoding: 'utf8', env: { ...process.env, ...env } }).trim().split('\n').pop());
const SRC = fs.readFileSync(path.join(ROOT, 'tools/cur_store.py'), 'utf8');
const CODE = SRC.replace(/^\s*#.*$/gm, '').replace(/"""[\s\S]*?"""/g, '');
const WF = fs.readFileSync(path.join(ROOT, '.github/workflows/cur-fc-sync.yml'), 'utf8').replace(/^\s*#.*$/gm, '');
const job = n => { const i = WF.indexOf(`\n  ${n}:\n`); const m = WF.slice(i + 1).search(/\n  [a-z]+:\n/); return WF.slice(i, m < 0 ? undefined : i + 1 + m); };

test('φορτώνει χωρίς copernicusmarine / netCDF4 / numpy / boto3· ο κάδος είναι ο νέος, ιδιωτικός· κανένας κώδικας σβησίματος ή εγγραφής χωρίς όρο', () => {
  assert.deepEqual(py(`J([S.BUCKET,S.SCHEMA])`), ['alkyon-cur-fc', 'alkyon-cur-fc/1']);
  assert.doesNotMatch(SRC, /^import (copernicusmarine|netCDF4|numpy|boto3)/m);
  assert.doesNotMatch(CODE, /delete_object|delete_objects|\.delete\(|copy_object|upload_file|upload_fileobj|put_bucket|alkyon-depth|R2_ACCESS_KEY_ID|R2_SECRET_ACCESS_KEY/);
  const puts = CODE.match(/put_object\([^)]*\)/g) || [];
  assert.equal(puts.length, 1); assert.match(puts[0], /IfNoneMatch='\*'/); assert.match(puts[0], /Bucket=BUCKET/);
  assert.doesNotMatch(CODE, /supabase|vf_fc|vf_obs|vf-collect|subprocess|os\.system|git push/);
});

test('κλειδιά: το όνομα βγαίνει από μέρα + πηγή + αποτύπωμα περιεχομένου· ταυτότητα εκτέλεσης από ώρα + αριθμό run', () => {
  const r = py(`fp='ab'*32
J([S.data_key('2026-12-22','med2d-cy',fp,'nc'),S.seen_key('2026-12-22','med2d-cy',fp,'R'),S.manifest_key('2026-12-22','R'),S.run_id(NOW,'777','2'),S.run_id(NOW,None,'x;rm')])`);
  assert.deepEqual(r, ['v1/data/2026-12-22/med2d-cy-abababababababababababab.nc', 'v1/seen/2026-12-22/med2d-cy-abababababababababababab-R.json',
    'v1/manifest/2026-12-22/R.json', '20261222T133000Z-777-2', '20261222T133000Z-0-1']);
});

test('σημεία Open-Meteo: 26 Κύπρου + 9 ανά radar, μοναδικά ονόματα, όλα τα κυπριακά μέσα στο κουτί· επίπεδα βάθους τα πιο κοντινά στους στόχους', () => {
  const r = py(`p=S.om_points(); cy=[x for x in p if not x[0].split('-')[0] in ('MALTA','TIRLIG','EBRO')]; b=C.BOX
J([len(p),len(cy),len({x[0] for x in p}),all(b[0]<=x[2]<=b[2] and b[1]<=x[1]<=b[3] for x in cy),S.nearest_levels([1.0,10.5,29.9,51.4,97.0],(10,30,50)),bad(lambda:S.nearest_levels([10.5,19.4],(10,30,50))),bad(lambda:S.nearest_levels([],(10,))),bad(lambda:S.nearest_levels([10.0],(9,11))),
 S.pick3d([1.02,3.2,13.32,16.27,19.4]),bad(lambda:S.pick3d([1.02,3.2,13.32])),bad(lambda:S.pick3d([5.0,13.32,16.27])),bad(lambda:S.pick3d([1.02,8.0,16.27])),
 all(w[0]<=S.RADAR_C[k][1]-1.0 and w[2]>=S.RADAR_C[k][1]+1.0 and w[1]<=S.RADAR_C[k][0]-0.9 and w[3]>=S.RADAR_C[k][0]+0.9 for k,w in S.WINDOWS.items() if k!='cy')])`);
  assert.deepEqual(r, [53, 26, 53, true, [1, 2, 3], 'δεν υπάρχει δικό του επίπεδο βάθους κοντά στα 30 m', 'δεν υπάρχει δικό του επίπεδο βάθους κοντά στα 10 m', 'δεν υπάρχει δικό του επίπεδο βάθους κοντά στα 11 m',
    [0, 2, 3], 'τα επίπεδα γύρω από τα 15.0 m δεν είναι αυτά που περιμένουμε', 'τα επίπεδα γύρω από τα 15.0 m δεν είναι αυτά που περιμένουμε', 'τα επίπεδα γύρω από τα 15.0 m δεν είναι αυτά που περιμένουμε', true]);
});

test('Open-Meteo: το αποτύπωμα δεν αλλάζει με τον χρόνο υπολογισμού της απάντησης, αλλάζει με μία τιμή· ίδια bytes για ίδιο περιεχόμενο· λάθος πλήθος σημείων σταματά', () => {
  const r = py(`P=[('A',1.0,2.0),('B',3.0,4.0)]
def body(g,v=1.5): return [{'latitude':1,'longitude':2,'generationtime_ms':g,'hourly_units':{'wind_speed_10m':'km/h'},'hourly':{'time':['2026-12-22T00:00','2026-12-22T01:00'],'wind_speed_10m':[v,None],'wind_direction_10m':[90,None]}} for _ in P]
a=S.om_doc('wind',P,'wind_speed_10m,wind_direction_10m',10,body(0.1)); b=S.om_doc('wind',P,'wind_speed_10m,wind_direction_10m',10,body(9.9)); c=S.om_doc('wind',P,'wind_speed_10m,wind_direction_10m',10,body(0.1,1.6)); e=S.om_doc('wind',P,'wind_speed_10m,wind_direction_10m',10,body(0.1,None))
import gzip; d=json.loads(gzip.decompress(a[0]))
J([a[1]==b[1],a[0]==b[0],a[1]!=c[1],a[2]['values'],e[2]['values'],e[2]['pairs'],'generationtime_ms' in d['response'][0],d['time_convention'],d['points'][1],bad(lambda:S.om_doc('wind',P,'wind_speed_10m,wind_direction_10m',10,body(0.1)[:1])),bad(lambda:S.canon({'x':float('nan')}))])`);
  assert.deepEqual(r, [true, true, true, 4, 2, 0, false, 'UNCONFIRMED', ['B', 3, 4], 'ζητήθηκαν 2 σημεία, ήρθαν 1', 'τιμή NaN / άπειρο σε JSON']);
});

test('ChatGPT P0: κύμα χωρίς ρεύμα ΔΕΝ είναι επιτυχία — μετρούν μόνο ώρες με ταχύτητα ΚΑΙ διεύθυνση, και μόνο από τώρα και μετά', () => {
  const r = py(`P=[('A',1.0,2.0)]; T=['2026-12-22T12:00','2026-12-22T13:00','2026-12-22T14:00']
def b(v,d,w): return [{'hourly':{'time':T,'ocean_current_velocity':v,'ocean_current_direction':d,'wave_height':w,'wave_direction':w,'wave_period':w}}]
f=lambda *a: S.om_doc('marine',P,S.OM_CUR,10,b(*a),NOW)[2]
x=f([None]*3,[None]*3,[1,1,1]); y=f([1,1,None],[9,None,None],[1,1,1]); z=f([1,1,1],[9,9,9],[None]*3)
J([[x['values'],x['pairs'],x['future_pairs']],[y['pairs'],y['future_pairs']],[z['pairs'],z['future_pairs']],z['per_var']['wave_height'],S.OM_NEED])`);
  assert.deepEqual(r, [[9, 0, 0], [1, 0], [3, 1], 0, { marine: ['ocean_current_velocity', 'ocean_current_direction'], wind: ['wind_speed_10m', 'wind_direction_10m'] }]);
  assert.match(SRC, /if not meta\['future_pairs'\]:\n\s+plan\['sources'\]\[name\] = \{'status': 'EMPTY'/);
  assert.match(SRC, /if not meta\['hours_with_values'\] or not meta\['future_min'\]:\n\s+plan\['sources'\]\[s\['name'\]\] = \{'status': 'EMPTY'/);
});

test('publish: πρώτη φορά «new» με ξαναδιάβασμα από τον κάδο· δεύτερη εκτέλεση ίδιου περιεχομένου «existing», νέα «το είδα» και νέος κατάλογος· ο κατάλογος γράφεται ΤΕΛΕΥΤΑΙΟΣ', () => {
  const r = py(`r=R2(); m1,rc1=S.publish(mk(),RD,r,NOW); n1=len(r.o); order=list(r.log)
m2,rc2=S.publish(mk(rid='20261222T193000Z-778-1'),RD,r,NOW)
J([rc1,rc2,n1,len(r.o),[m1['sources'][k]['stored'] for k in sorted(m1['sources'])],[m2['sources'][k]['stored'] for k in sorted(m2['sources'])],
 order[-1]==m1['manifest_key'],sum(1 for k in r.o if k.startswith('v1/data/')),sum(1 for k in r.o if k.startswith('v1/seen/')),sum(1 for k in r.o if k.startswith('v1/manifest/')),
 m1['complete'],m1['manifest_state'],json.loads(r.o[m1['manifest_key']][0])['sources']['om-cur']['stored'],'file' in json.loads(r.o[m1['manifest_key']][0])['sources']['om-cur'],
 r.o[m1['sources']['med2d-cy']['key']][1]['fp']==m1['sources']['med2d-cy']['data_fingerprint']])`);
  assert.deepEqual(r, [0, 0, 5, 8, ['new', 'new'], ['existing', 'existing'], true, 2, 4, 2, true, 'new', 'new', false, true]);
});

test('publish: τίποτα δεν πατιέται — ίδιο κλειδί με ΑΛΛΟ περιεχόμενο, bytes που άλλαξαν, ίδια ταυτότητα εκτέλεσης: σφάλμα, το παλιό μένει', () => {
  const r = py(`r=R2(); p=mk(('med2d-cy',)); k=p['sources']['med2d-cy']['key']; r.o[k]=(b'old',{'fp':'άλλο'})
m,rc=S.publish(p,RD,r,NOW); a=[rc,m['sources']['med2d-cy']['status'],m['sources']['med2d-cy']['error'],r.o[k][0].decode(),m['complete']]
r=R2(); p=mk(('med2d-cy','om-cur')); FILES['med2d-cy.nc']=b'tampered'; seen=[]
def RD2(n): seen.append((n,len(r.log))); return FILES[n]
m,rc=S.publish(p,RD2,r,NOW); b=[rc,m['sources']['med2d-cy']['error'],len([k for k in r.o if '/data/' in k]),seen]
r=R2(); p=mk(('om-cur',)); S.publish(p,RD,r,NOW); old=r.o[S.manifest_key('2026-12-22',p['run']['id'])][0]; m,rc=S.publish(p,RD,r,NOW)
c=[rc,m['manifest_state'],r.o[m['manifest_key']][0]==old]
r=R2(); p=mk(('om-cur',)); k=p['sources']['om-cur']['key']; fp=p['sources']['om-cur']['data_fingerprint']
r.o[k]=(b'same values other bytes',{'fp':fp,'sha256':S.sha(b'same values other bytes')}); m,rc=S.publish(p,RD,r,NOW); e1=[rc,m['sources']['om-cur']['stored'],'ακέραιο' in m['sources']['om-cur']['note']]
r=R2(); r.o[k]=(b'rotten',{'fp':fp,'sha256':S.sha(b'x')}); m,rc=S.publish(p,RD,r,NOW); e2=[rc,m['sources']['om-cur']['error']]
r=R2(); r.o[k]=(b'rotten',{'fp':fp}); m,rc=S.publish(p,RD,r,NOW); e3=[rc,m['sources']['om-cur']['stored']]
class Liar(R2):
    def get(s,key): return b'other bytes'
m,rc=S.publish(mk(('om-wind',)),RD,Liar(),NOW); d=[rc,m['sources']['om-wind']['error']]
J([a,b,c,d,e1,e2,e3])`);
  assert.deepEqual(r, [[1, 'FAILED', 'ανέβασμα: στο ίδιο κλειδί υπάρχει ήδη ΑΛΛΟ περιεχόμενο· δεν το πατάμε', 'old', false],
    [1, 'ανέβασμα: το αρχείο δεν είναι αυτό που περιγράφει το plan', 1, [['med2d-cy.nc', 0], ['om-cur.json.gz', 0]]],
    [1, 'ΥΠΑΡΧΕΙ ΗΔΗ κατάλογος με αυτή την ταυτότητα· δεν αλλάχτηκε', true],
    [1, 'ανέβασμα: ο κάδος επέστρεψε άλλα bytes από αυτά που ανέβηκαν'],
    [0, 'existing', true], [1, 'ανέβασμα: το αντικείμενο που υπάρχει ήδη δεν συμφωνεί με το δικό του αποτύπωμα'], [1, 'no']]);
});

test('publish: κατάσταση ανά πηγή — μία αποτυχία δεν σταματά τις άλλες, η εκτέλεση βγαίνει κόκκινη, δημόσια μόνο ο ΤΥΠΟΣ του ξένου σφάλματος· άδεια / αποτυχημένη λήψη δεν ανεβαίνει', () => {
  const r = py(`r=R2(fail=('med2d-cy',)); p=mk(('med2d-cy','om-cur'),extra={'smoc-cy':{'status':'EMPTY','error':'το αρχείο δεν έχει καμία τιμή'},'med3d-cy':{'status':'FAILED','error':'med3d-cy: HTTPError 503'}})
m,rc=S.publish(p,RD,r,NOW); s=m['sources']; md=S.summarize(m,'τ')
J([rc,m['complete'],{k:[s[k]['status'],s[k]['stored']] for k in sorted(s)},s['med2d-cy']['error'],sorted(k.split('/')[1] for k in r.o),'SECRETVALUE' in json.dumps(m,ensure_ascii=False)+md,'**FAILED**' in md and '**EMPTY**' in md and 'πλήρης: ΟΧΙ' in md])`);
  assert.deepEqual(r, [1, false, { 'med2d-cy': ['FAILED', 'no'], 'med3d-cy': ['FAILED', 'no'], 'om-cur': ['OK', 'new'], 'smoc-cy': ['EMPTY', 'no'] },
    'ανέβασμα: RuntimeError', ['data', 'manifest', 'seen'], false, true]);
  // το «το είδα» απέτυχε ΑΦΟΥ ανέβηκαν τα δεδομένα: η πηγή λέει «new» (είναι στον κάδο), με seen_error, και η εκτέλεση βγαίνει κόκκινη
  const q = py(`r=R2(fail=('/seen/',)); m,rc=S.publish(mk(('om-cur',)),RD,r,NOW); s=m['sources']['om-cur']
J([rc,s['status'],s['stored'],s['seen_error'],m['complete'],sorted(k.split('/')[1] for k in r.o)])`);
  assert.deepEqual(q, [1, 'OK', 'new', 'το είδα: RuntimeError', false, ['data', 'manifest']]);
});

test('publish ΔΕΝ εμπιστεύεται το plan: ξένο κλειδί, διαδρομή, μέγεθος, αποτύπωμα, ταυτότητα → δεν ανεβαίνει ΤΙΠΟΤΑ', () => {
  const r = py(`def t(f):
    p=mk(); f(p); r=R2()
    try: S.publish(p,RD,r,NOW); return ['δέχτηκε',len(r.o)]
    except C.CurErr as e: return [str(e),len(r.o)]
s=lambda p: p['sources']['med2d-cy']
J([t(lambda p: s(p).update(key='v1/data/2026-12-22/../../x')), t(lambda p: s(p).update(key='alkyon-depth/x.nc')), t(lambda p: s(p).update(file='../plan.json')),
 t(lambda p: s(p).update(file='om-cur.json.gz')), t(lambda p: s(p).update(bytes=S.MAX_BYTES+1)), t(lambda p: s(p).update(data_fingerprint='zz')),
 t(lambda p: p['run'].update(id='x/../y')), t(lambda p: p['run'].update(day='2026-12-23')), t(lambda p: p.update(schema='άλλο')),
 t(lambda p: p['sources'].update({'Bad Name':{'status':'OK'}})), t(lambda p: p['run'].update(id=p['run']['id']+'\\n')), t(lambda p: s(p).update(data_fingerprint=s(p)['data_fingerprint']+'\\n')),
 t(lambda p: p['run'].update(id='٢٠٢٦١٢٢٢T133000Z-777-1')), t(lambda p: p['run'].update(extra='x')), t(lambda p: p['run'].update(utc='2026-12-22T13:30:00Z\\n::error::x')),
 t(lambda p: p['sources'].update({'smoc-cy':{'status':'EMPTY','bytes':'12'}})), t(lambda p: p['sources'].update({'smoc-cy':{'status':'EMPTY','meta':'x'}})), t(lambda p: p.update(notes=[{'a':1}])), t(lambda p: s(p).update(status='MAYBE')), t(lambda p: p['sources'].update({('s%02d'%i):{'status':'EMPTY'} for i in range(60)}))])`);
  for (const x of r) { assert.match(x[0], /^plan: /); assert.equal(x[1], 0); }
  assert.match(SRC, /check_plan\(plan, now, gh_run\)\s+# πριν ανοίξει οποιαδήποτε σύνδεση με τον κάδο/);
  // μέρα μακριά από το σήμερα, ή ταυτότητα άλλης εκτέλεσης: τίποτα
  const d = py(`r=R2(); J([bad(lambda:S.publish(mk(),RD,r,NOW+dt.timedelta(days=2))),bad(lambda:S.publish(mk(),RD,r,NOW-dt.timedelta(days=3))),bad(lambda:S.publish(mk(),RD,r,NOW,'778')),S.publish(mk(),RD,r,NOW+dt.timedelta(hours=11),'777')[1],
 S.cell('a|b\\n::error::x \`y\`',50)])`);
  assert.deepEqual(d, ['plan: η μέρα δεν είναι η σημερινή', 'plan: η μέρα δεν είναι η σημερινή', 'plan: η ταυτότητα δεν είναι αυτής της εκτέλεσης', 0, 'a b  error x  y ']);
});

test('--dry: δεν μιλά με κανέναν και δεν θέλει κλειδί· μυστικά του κάδου σβήνονται από κάθε κείμενο· χωρίς στοιχεία ο κάδος δεν ανοίγει', () => {
  const r = py(`d=S.DryClient(); m,rc=S.publish(mk(),RD,d,NOW)
e={'R2_CUR_ACCESS_KEY_ID':'AKIDSECRET1','R2_CUR_SECRET_ACCESS_KEY':'R2SECRETVALUE2','CLOUDFLARE_ACCOUNT_ID':'0123456789abcdef0123456789abcdef','OM_KEY':'OMKEY777'}
J([rc,[m['sources'][k]['stored'] for k in sorted(m['sources'])],m['manifest_state'],S.clean('a AKIDSECRET1 b R2SECRETVALUE2 c 0123456789abcdef0123456789abcdef d OMKEY777',e),
 S.clean_obj({'AKIDSECRET1':['R2SECRETVALUE2']},e),bad(lambda:S.R2({})),bad(lambda:S.R2({'CLOUDFLARE_ACCOUNT_ID':'evil.example.com/x','R2_CUR_ACCESS_KEY_ID':'a','R2_CUR_SECRET_ACCESS_KEY':'b'}))])`);
  assert.deepEqual(r, [0, ['dry', 'dry'], 'dry', 'a *** b *** c *** d ***', { '***': ['***'] }, 'λείπουν τα στοιχεία του κάδου', 'ο αριθμός λογαριασμού δεν έχει τη μορφή που περιμένουμε']);
});

test('workflow: το «fetch» δεν βλέπει τον κάδο· το «check» (dry) δεν έχει ΚΑΝΕΝΑ secret· το «publish» τρέχει μόνο με write, μέσα σε Environment με έγκριση, και δεν βλέπει Copernicus / Open-Meteo', () => {
  const f = job('fetch'), c = job('check'), p = job('publish'), pr = job('probe');
  assert.doesNotMatch(f, /R2_|CLOUDFLARE|boto3/); assert.equal((f.match(/secrets\./g) || []).length, 3);
  assert.doesNotMatch(c, /secrets\.|R2_|CLOUDFLARE|COPERNICUS|OM_KEY|boto3|environment:/); assert.match(c, /if: github\.ref == 'refs\/heads\/main' && github\.event_name == 'workflow_dispatch' && inputs\.mode == 'dry'\n/);
  assert.match(c, /run: python3 tools\/cur_store\.py publish --stage stage --out pub --dry\n/);
  assert.doesNotMatch(p, /COPERNICUS|OM_KEY|copernicusmarine|--dry/); assert.equal((p.match(/secrets\./g) || []).length, 3);
  assert.match(p, /secrets\.R2_CUR_ACCESS_KEY_ID/); assert.match(p, /secrets\.R2_CUR_SECRET_ACCESS_KEY/); assert.doesNotMatch(p, /secrets\.R2_ACCESS_KEY_ID|secrets\.R2_SECRET_ACCESS_KEY/);
  /* m-cur-cron (δηλωμένη αλλαγή): το publish τρέχει και στο χρονοδιάγραμμα, εκεί σε δικό του Environment· το χειροκίνητο write μένει στο r2-cur-write */
  assert.match(p, /if: github\.ref == 'refs\/heads\/main' && \(github\.event_name == 'schedule' \|\| \(github\.event_name == 'workflow_dispatch' && inputs\.mode == 'write'\)\)\n\s+environment: \$\{\{ github\.event_name == 'schedule' && 'r2-cur-cron' \|\| 'r2-cur-write' \}\}\n/);
  const up = p.slice(p.indexOf('- name: Ανέβασμα στον κάδο'), p.indexOf('- name: Σύνοψη αποθήκευσης'));
  assert.equal((up.match(/secrets\./g) || []).length, 3);
  for (const j of [c, p]) { assert.match(j, /needs: fetch/); assert.match(j, /persist-credentials: false/); assert.doesNotMatch(j, /cat stage\//); assert.match(j, /cat pub\/publish\.md/); }
  assert.match(p, /pip install --quiet --require-hashes --only-binary=:all: -r tools\/cur-store-requirements\.txt/); assert.doesNotMatch(p, /pip install(?!.*--require-hashes)/);
  const req = fs.readFileSync(path.join(ROOT, 'tools/cur-store-requirements.txt'), 'utf8').split('\n').filter(l => l && !l.startsWith('#'));
  assert.ok(req.length >= 5 && req.some(l => l.startsWith('boto3==1.45.6 '))); for (const l of req) assert.match(l, /^[a-z0-9-]+==[0-9.]+ --hash=sha256:[0-9a-f]{64}   # \S+-none-any\.whl$/);
  assert.match(p, /publish --stage stage --out pub\n/);
  assert.match(f, /if: github\.ref == 'refs\/heads\/main' && \(github\.event_name == 'schedule' \|\| \(github\.event_name == 'workflow_dispatch' && \(inputs\.mode == 'dry' \|\| inputs\.mode == 'write'\)\)\)\n/);
  assert.match(pr, /if: github\.ref == 'refs\/heads\/main' && github\.event_name == 'workflow_dispatch' && inputs\.mode == 'probe'\n/);
  assert.match(WF, /mode:\n[\s\S]*?type: choice\n\s+default: probe\n\s+options:\n\s+- probe\n\s+- dry\n\s+- write\n/);
  assert.equal((WF.match(/cron:/g) || []).length, 1);   // m-cur-cron: μία γραμμή, βλ. tests/unit/m-cur-cron.test.mjs
});

test('πακετάρισμα πλέγματος (μόνο όπου υπάρχει netCDF4): ό,τι αποθηκεύεται = η πηγή ± 0,0005 m/s, το κενό μένει κενό, σωστά επίπεδα, ίδιο αποτύπωμα και ίδια bytes σε δεύτερο πέρασμα· άγνωστη μονάδα σταματά', (t) => {
  if (spawnSync('python3', ['-c', 'import netCDF4, numpy']).status !== 0) { t.skip('χωρίς netCDF4 / numpy εδώ (CI): τρέχει μόνο τοπικά'); return; }
  const r = py(`import tempfile, numpy as np, netCDF4
def src(p, unit='m s-1'):
    with netCDF4.Dataset(p,'w') as nc:
        for d,n in (('time',3),('depth',4),('latitude',2),('longitude',2)): nc.createDimension(d,n)
        tv=nc.createVariable('time','f8',('time',)); tv.units='hours since 2026-12-22 00:00:00'; tv[:]=[0,1,2]
        nc.createVariable('depth','f4',('depth',))[:]=[1.02,10.54,13.32,16.27]; nc.createVariable('latitude','f4',('latitude',))[:]=[34.0,34.5]; nc.createVariable('longitude','f4',('longitude',))[:]=[33.0,33.5]
        for k,n in enumerate(('uo','vo')):
            v=nc.createVariable(n,'f4',('time','depth','latitude','longitude'),fill_value=1e20); v.units=unit; v.cell_methods='time: mean'
            a=np.arange(48,dtype='f8').reshape(3,4,2,2)*0.0123-0.2+k; a[:,:,0,0]=np.nan; a[2]=np.nan; v[:]=np.ma.masked_invalid(a)
        nc.bulletin_date='20261222'
with tempfile.TemporaryDirectory() as tmp:
    src(tmp+'/s.nc'); m=S.pack_grid(tmp+'/s.nc',tmp+'/d.nc','ds',('uo','vo'),S.pick3d); m2=S.pack_grid(tmp+'/s.nc',tmp+'/d2.nc','ds',('uo','vo'),S.pick3d)
    a=netCDF4.Dataset(tmp+'/s.nc'); b=netCDF4.Dataset(tmp+'/d.nc')
    x=np.ma.filled(a['vo'][:].astype('f8'),np.nan)[:,[0,2,3]]; y=np.ma.filled(b['vo'][:].astype('f8'),np.nan)
    b.set_auto_maskandscale(False); raw=b['uo'][:]
    src(tmp+'/u.nc','knots')
    J([x.shape==y.shape,bool((np.isnan(x)==np.isnan(y)).all()),float(np.nanmax(np.abs(x-y)))<=0.000501,m['depths'],m['hours'],m['hours_with_values'],m['last_with_values'],m['sea_cells'],
       str(raw.dtype),int(raw[2].max()),int((raw==0).sum()),m['data_fingerprint']==m2['data_fingerprint'],open(tmp+'/d.nc','rb').read()==open(tmp+'/d2.nc','rb').read(),
       m['time_first'],b.time_convention,bad(lambda:S.pack_grid(tmp+'/u.nc',tmp+'/x.nc','ds',('uo','vo'),None)),
       bad(lambda:S.pack_grid(tmp+'/s.nc',tmp+'/x.nc','ds',('uo','vo','utide'),None)),list(m['day_digest'])==['2026-12-22'],len(m['day_digest']['2026-12-22']),m['future_hours'],m['future_min'],
       S.pack_grid(tmp+'/s.nc',tmp+'/y.nc','ds',('uo','vo'),S.pick3d,dt.datetime(2026,12,22,2,tzinfo=U))['future_min'],S.pack_grid(tmp+'/s.nc',tmp+'/y.nc','ds',('uo','vo'),S.pick3d,dt.datetime(2026,12,22,1,tzinfo=U))['future_hours']])`);
  assert.deepEqual(r, [true, true, true, [1.02, 13.32, 16.27], 3, 2, '2026-12-22T01:00:00Z', 3, 'int16', -32768, 0, true, true, '2026-12-22T00:00:00Z', 'UNCONFIRMED', "άγνωστη μονάδα ταχύτητας: 'knots'", 'λείπουν μεταβλητές: utide', true, 16, { uo: [2, 2, 2], vo: [2, 2, 2] }, 2, 0, { uo: [1, 1, 1], vo: [1, 1, 1] }]);
  // επιφανειακό αρχείο ΧΩΡΙΣ διάσταση βάθους (έτσι έρχεται το 2D): ίδιος κανόνας, κανένα επίπεδο
  const q = py(`import tempfile, numpy as np, netCDF4
with tempfile.TemporaryDirectory() as tmp:
    with netCDF4.Dataset(tmp+'/s.nc','w') as nc:
        for d,n in (('time',26),('latitude',2),('longitude',3)): nc.createDimension(d,n)
        tv=nc.createVariable('time','f8',('time',)); tv.units='hours since 2026-12-22 00:00:00'; tv[:]=list(range(26))
        nc.createVariable('latitude','f4',('latitude',))[:]=[34.0,34.5]; nc.createVariable('longitude','f4',('longitude',))[:]=[33.0,33.5,34.0]
        for n in ('uo','vo'):
            v=nc.createVariable(n,'f4',('time','latitude','longitude'),fill_value=1e20); v.units='m s-1'; a=np.full((26,2,3),0.25); a[:,0,0]=np.nan; a[25]=0.5; v[:]=np.ma.masked_invalid(a)
    m=S.pack_grid(tmp+'/s.nc',tmp+'/d.nc','ds2d',('uo','vo'),None); b=netCDF4.Dataset(tmp+'/d.nc')
    J([m['depths'],m['dims'],list(b['uo'].dimensions),m['hours_with_values'],m['sea_cells'],sorted(m['day_digest']),float(b['uo'][0,1,1]),bool(np.ma.is_masked(b['uo'][0,0,0])),
       str(netCDF4.num2date(b['time'][25],b['time'].units))])`);
  assert.deepEqual(q, [[], { time: 26, depth: 0, lat: 2, lon: 3 }, ['time', 'latitude', 'longitude'], 26, 6, ['2026-12-22', '2026-12-23'], 0.25, true, '2026-12-23 01:00:00']);
});

test('ο πραγματικός πελάτης του κάδου (μόνο όπου υπάρχει boto3): στέλνει ΠΑΝΤΑ «μόνο αν δεν υπάρχει»· 412 = υπάρχει ήδη· 404 = δεν υπάρχει· άλλο σφάλμα ανεβαίνει', (t) => {
  if (spawnSync('python3', ['-c', 'import boto3']).status !== 0) { t.skip('χωρίς boto3 εδώ (CI): τρέχει μόνο τοπικά'); return; }
  const r = py(`from botocore.stub import Stubber
import base64, hashlib
e={'CLOUDFLARE_ACCOUNT_ID':'0123456789abcdef0123456789abcdef','R2_CUR_ACCESS_KEY_ID':'AKIDSECRET1','R2_CUR_SECRET_ACCESS_KEY':'R2SECRETVALUE2'}
c=S.R2(e); st=Stubber(c.c); body=b'abc'; md5=base64.b64encode(hashlib.md5(body).digest()).decode()
exp={'Bucket':'alkyon-cur-fc','Key':'v1/data/2026-12-22/x.nc','Body':body,'Metadata':{'fp':'f'},'IfNoneMatch':'*','ContentMD5':md5,'ContentType':'application/octet-stream'}
st.add_response('put_object',{},exp); st.add_client_error('put_object',service_error_code='PreconditionFailed',http_status_code=412,expected_params=exp)
st.add_client_error('put_object',service_error_code='AccessDenied',http_status_code=403,expected_params=exp)
st.add_client_error('put_object',service_error_code='ObjectLockedByBucketPolicy',http_status_code=409,expected_params=exp); st.add_client_error('put_object',service_error_code='ConditionalRequestConflict',http_status_code=409,expected_params=exp)
st.add_response('head_object',{'Metadata':{'FP':'f','Sha256':'s'}},{'Bucket':'alkyon-cur-fc','Key':'k'}); st.add_client_error('head_object',service_error_code='404',http_status_code=404)
st.activate(); a=c.put_new(exp['Key'],body,{'fp':'f'}); b=c.put_new(exp['Key'],body,{'fp':'f'})
try: c.put_new(exp['Key'],body,{'fp':'f'}); d='δέχτηκε'
except Exception as x: d=S.pub_err(x,'ανέβασμα')
lk=c.put_new(exp['Key'],body,{'fp':'f'})
try: c.put_new(exp['Key'],body,{'fp':'f'}); o9='δέχτηκε'
except Exception as x: o9=S.pub_err(x,'ανέβασμα')
assert lk is False and o9=='ανέβασμα: κάδος 409 ConditionalRequestConflict', (lk,o9)
J([a,b,d,c.head('k'),c.head('k2'),c.c.meta.endpoint_url,'AKIDSECRET1' in d or 'R2SECRETVALUE2' in d,[m for m in dir(c) if not m.startswith('_')]])`);
  assert.deepEqual(r, [true, false, 'ανέβασμα: κάδος 403 AccessDenied', { fp: 'f', sha256: 's' }, null, 'https://0123456789abcdef0123456789abcdef.r2.cloudflarestorage.com', false, ['c', 'dry', 'get', 'head', 'put_new']]);
});

test('φάκελος από το άλλο job: σύνδεσμος, υποφάκελος, άγνωστο αρχείο ή τεράστιο plan.json → δεν διαβάζεται τίποτα', () => {
  const r = py(`import tempfile
def t(f):
    with tempfile.TemporaryDirectory() as d:
        open(d+'/plan.json','w').write(json.dumps(mk())); open(d+'/med2d-cy.nc','wb').write(b'x'); open(d+'/summary.md','w').write('x'); f(d)
        return bad(lambda:S.load_stage(d)) if True else None
ok=t(lambda d: None)
J([isinstance(ok,str) and ok=='δέχτηκε', t(lambda d: os.symlink('/etc/passwd',d+'/om-cur.json.gz')), t(lambda d: os.mkdir(d+'/sub')), t(lambda d: open(d+'/evil.py','w').write('x')),
 t(lambda d: open(d+'/publish.md','w').write('x')), t(lambda d: open(d+'/plan.json','w').write(' '*(S.PLAN_MAX+1))), t(lambda d: os.remove(d+'/plan.json'))])`);
  assert.deepEqual(r, [true, 'ο φάκελος λήψης έχει κάτι που δεν περιμέναμε', 'ο φάκελος λήψης έχει κάτι που δεν περιμέναμε', 'ο φάκελος λήψης έχει κάτι που δεν περιμέναμε',
    'ο φάκελος λήψης έχει κάτι που δεν περιμέναμε', 'λείπει το plan.json ή είναι πολύ μεγάλο', 'λείπει το plan.json ή είναι πολύ μεγάλο']);
});

test('το αρχείο του workflow είναι έγκυρο YAML με τα τρία jobs (το «:all: » χωρίς εισαγωγικά το είχε σπάσει και κανένα test δεν το έπιανε)', (t) => {
  if (spawnSync('python3', ['-c', 'import yaml']).status !== 0) { t.skip('χωρίς PyYAML εδώ'); return; }
  const r = JSON.parse(execFileSync('python3', ['-c', `import yaml,json,sys
d=yaml.safe_load(open(sys.argv[1],encoding='utf-8')); j=d['jobs']
print(json.dumps([sorted(j), j['publish'].get('environment'), j['check'].get('environment'), [s.get('run') for s in j['publish']['steps'] if 'Εργαλείο' in s.get('name','')], d[True]['workflow_dispatch']['inputs']['mode']['options'], j['publish']['needs']]))`,
    path.join(ROOT, '.github/workflows/cur-fc-sync.yml')], { encoding: 'utf8' }));
  assert.deepEqual(r, [['alert', 'check', 'fetch', 'probe', 'publish'], "${{ github.event_name == 'schedule' && 'r2-cur-cron' || 'r2-cur-write' }}", null, ['pip install --quiet --require-hashes --only-binary=:all: -r tools/cur-store-requirements.txt\n'], ['probe', 'dry', 'write'], 'fetch']);
  for (const l of WF.split('\n')) if (/^\s+run: [^|]/.test(l)) assert.doesNotMatch(l.replace(/^\s+run: /, ''), /: /, 'γραμμή run με «: » θέλει μπλοκ |');
});

