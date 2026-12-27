/* m-dams-look (Dinos 27/12/2026): ώρες φραγμάτων με σωστό ήλιο, κατάσταση ανά μέρα, στοιχεία ΤΑΥ (7 μέρες, τέλος μήνα). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT } from './harness.mjs';
const R = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), CORE = R('v4/core.js'), MV = R('v4/map-view.js');

test('ήλιος: κάτω από 10″ από τον υπολογισμό NOAA (πριν: 1–2′ νωρίς)', () => {
  const B = {}; new Function('B', CORE.slice(CORE.indexOf('function sunAltC'), CORE.indexOf('B.damHours=')))(B);
  /* NOAA (Meeus) για 34,7278 Β 32,9178 Α, λεπτά UTC: ανατολή, δύση */
  const N = {"2026-12-27": [294.18, 884.54], "2027-03-20": [232.63, 959.64], "2027-06-21": [155.42, 1024.75], "2027-09-23": [216.77, 944.36], "2027-02-11": [278.44, 927.11], "2027-11-03": [250.31, 892.95]};
  for (const [d, v] of Object.entries(N)) { const s = B.sunRS(34.7278, 32.9178, Date.parse(d + 'T10:00:00Z')), m = x => (x - Date.parse(d + 'T00:00:00Z')) / 6e4;
    assert.ok(Math.abs(m(s.rise) - v[0]) < 10 / 60, d + ' ανατολή ' + (m(s.rise) - v[0])); assert.ok(Math.abs(m(s.set) - v[1]) < 10 / 60, d + ' δύση ' + (m(s.set) - v[1])); }
});
test('damOn: Άχνα ανοιχτή ως 31/12 και από 1/7, έτος χωρίς όρους ποτέ «open», «check» πάντα «ask»', () => {
  const B = {}; new Function('B', 'pad', CORE.slice(CORE.indexOf('var cyDay='), CORE.indexOf('/* Άχνα και Πολεμίδια (ως')))(B, n => (n < 10 ? '0' : '') + n);
  const f = MV.slice(MV.indexOf('function damOn('), MV.indexOf('/* θέση και πρόσβαση')), on = new Function('B', f + 'return damOn;')(B);
  assert.deepEqual(['2026-12-31', '2027-01-01', '2027-06-30', '2027-07-01'].map(d => on('seasonal', d)), ['open', 'shut', 'shut', 'open']);
  for (const k of ['open', 'cr', 'seasonal', 'check']) assert.equal(on(k, '2028-08-01'), 'ask', k); assert.equal(on('closed', '2028-08-01'), 'shut');
  assert.equal(on('check', '2027-08-01'), 'ask'); assert.equal(on('open', '2027-08-01'), 'open');
});
const py = src => JSON.parse(execFileSync('python3', ['-c', `import sys,json,datetime\nsys.path.insert(0,${JSON.stringify(ROOT)})\nimport dams_build as D\nd=datetime.date\n` + src], { encoding: 'utf8', cwd: ROOT }));
test('ΤΑΥ: η τιμή «-15» από 2/2026 είναι του τέλους του μήνα· όπου υπάρχει η «-01» του επόμενου μένει 15', () => {
  const r = py(`print(json.dumps(D.month_ends([{'date':'2025-12-15','value':9},{'date':'2026-01-01','value':9.4},{'date':'2026-01-15','value':10.9},{'date':'2026-02-15','value':21},{'date':'2026-11-15','value':41.19},{'date':'2026-12-15','value':43.4},{'date':'2027-01-01','value':44}])))`);
  assert.deepEqual(r.map(x => x.date), ['2025-12-15', '2026-01-01', '2026-01-15', '2026-02-28', '2026-11-30', '2026-12-15', '2027-01-01']);
});
test('ΤΑΥ: 7 μέρες από μέτρηση 7–10 μέρες πριν, και στην αλλαγή μήνα· αλλιώς τίποτα', () => {
  assert.deepEqual(py(`dl={'2026-12-24':50.0,'2026-12-29':52.0,'2027-01-04':60.0}\nprint(json.dumps([D.week(dl,d(2027,1,4),100),D.week({'2026-12-31':50.0,'2027-01-04':60.0},d(2027,1,4),100),D.week({'2026-12-29':51.0,'2027-01-05':60.0},d(2027,1,5),100)]))`), [[null, null], [null, null], [9, '2026-12-29']]);
});
test('ΤΑΥ: 12 μήνες, κενό όπου δεν υπάρχει τέλος μήνα', () => {
  const r = py(`print(json.dumps(D.year_hist([{'date':'2026-01-01','value':10},{'date':'2026-01-15','value':12},{'date':'2026-02-28','value':20},{'date':'2026-11-30','value':40}],d(2026,12,23),100)))`);
  assert.equal(r.length, 12); assert.deepEqual([r[0], r[1], r[2], r[11]], [10, null, 20, 40]);
});
test('dams_levels.json: ίδιες ημερομηνίες για όλα, κάθε όνομα ταιριάζει με φράγμα του χάρτη', () => {
  const j = JSON.parse(R('dams_levels.json')), nrm = x => String(x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-zα-ω]/g, ''), D = new Function(MV.slice(MV.indexOf('var DAMS=['), MV.indexOf('];', MV.indexOf('var DAMS=[')) + 2) + 'return DAMS;')();
  assert.equal(D.length, 28); for (const [n, d] of Object.entries(j.dams)) { assert.ok(D.some(q => nrm(q[0]) === nrm(n)), n); if (d.dv) assert.equal(d.dv.length, j.days.length); if (d.yr) assert.equal(d.yr.length, 12); }
});
test('builder: αποτυχία ιστορικού ή Excel ίδιας μέρας δεν σβήνει «πέρσι», 12 μήνες και ημέρες· χωρίς ημερομηνία δεν γράφει', () => {
  const r = py(`import os,tempfile
os.chdir(tempfile.mkdtemp()); out=[]; sys.argv=['x']
import io,contextlib
def run(f,ex=None):
    D.from_api=f; D.find_xlsx=lambda:['u']; D.get=lambda u:(b'',u); D.parse=lambda b:ex
    with contextlib.redirect_stdout(io.StringIO()):
        try: D.main()
        except SystemExit: pass
    return json.load(open('dams_levels.json',encoding='utf-8'))
mk=lambda ly,yr:{'A':{'cap':10,'stor':5,'pct':50,'ly':ly,'lyPct':ly,'d7':1,'d7f':'x','yr':yr,'dv':[1]*11}}
a=run(lambda:('2026-12-23',mk(8,[1]*12),None)); b=run(lambda:('2026-12-23',mk(None,[None]*12),None))
def bad(): raise ValueError('x')
ex={'A':{'cap':10,'stor':6,'pct':60,'ly':None,'lyPct':None}}
c=run(bad,('2026-12-23',ex,None)); d=run(bad,(None,ex,None)); e=run(bad,('2026-12-24',ex,None))
print(json.dumps([b['dams']['A']['lyPct'],b['dams']['A']['yr'][0],c['dams']['A']['pct'],c['days'][-1],d['date'],e['date'],e['dams']['A']['dv'][0],e['days'][-1]]))`);
  assert.deepEqual(r, [8, 1, 50, '2026-12-23', '2026-12-23', '2026-12-24', 1, '2026-12-23']);
});
