// m-radar-merge (29/12/2026): το ραντάρ έδειχνε καθαρή την Πάφο ενώ έβρεχε. Τρέχει το ίδιο το radar_build.py (μόνο τη λογική, χωρίς numpy / δίκτυο).
import test from 'node:test'; import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process'; import { readFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../../', import.meta.url)), src = readFileSync(root + 'radar_build.py', 'utf8');
const PY = `
import re,os,sys,json,hashlib,datetime as dt
s=open('radar_build.py',encoding='utf-8').read()
C=s[s.index('PAIR_MIN ='):s.index('UA = {')]; exec('MAX_AGE_MIN = 150\\n'+C.replace('BUDGET_S','_b'))
exec(s[s.index('def cy_offset'):s.index('# ---------------------------------------------------------------- ODIM')])
U=dt.timezone.utc
q=json.load(sys.stdin); now=dt.datetime.strptime(q['now'],'%Y%m%d%H%M%S').replace(tzinfo=U)
S=scans_of(['https://x/radar/LONGRANGE_%s_00.h5'%x for x in q['f']],now)
f=pair_scans(S,q.get('have') or (),{k:dt.datetime.strptime('20261229'+v,'%Y%m%d%H%M').replace(tzinfo=U) for k,v in q.get('seen',{'LCA':'0100','PFO':'0100'}).items()})
print(json.dumps([[frame_ts(x).strftime('%H%M'),'+'.join(k+v[0].strftime('%H%M') for k,v in sorted(x.items())),img_name(src_key(frame_src(x)))] for x in f]))`;
const D = '20261229';
const run = (now, f, o = {}) => { const r = spawnSync('python3', ['-c', PY], { cwd: root, input: JSON.stringify({ ...o, now: D + now, f: f.map(x => x.replace('_', '_' + D)) }), encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); return JSON.parse(r.stdout); };
const pairs = r => r.map(x => x[1]);

test('Λάρνακα 20:24 και Πάφος 20:25 (όρια πενταλέπτου) γίνονται μία εικόνα', () => {
  assert.deepEqual(pairs(run('202900', ['LCA_202455', 'PFO_202540', 'LCA_201450', 'PFO_201545'])), ['LCA2024+PFO2025', 'LCA2014+PFO2015']);
});
test('όσο λείπει η Πάφος του ίδιου κύκλου, δεν βγαίνει μισή εικόνα: μένει η προηγούμενη ολόκληρη', () => {
  assert.deepEqual(pairs(run('202700', ['LCA_202455', 'LCA_201450', 'PFO_201545'])), ['LCA2014+PFO2015']);
});
test('αρχείο 2 ωρών δεν περνά για καινούργιο: η ώρα είναι του ονόματος (UTC)', () => {
  const r = run('204802', ['LCA_203550', 'PFO_203648', 'LCA_184210', 'PFO_184305']);
  assert.deepEqual(r.map(x => x[0]), ['2035', '1842']);
});
test('η ώρα της εικόνας είναι της παλιότερης σάρωσης', () => { assert.equal(run('205000', ['LCA_204800', 'PFO_203900'])[0][0], '2039'); });
test('πάνω από 15 λεπτά δεν ενώνονται, και μισή δεν βγαίνει', () => { assert.deepEqual(run('205000', ['LCA_204800', 'PFO_203000']), []); });
test('αν η Πάφος σωπαίνει πάνω από 90 λεπτά, η Λάρνακα βγαίνει μόνη της', () => {
  assert.deepEqual(pairs(run('210000', ['LCA_205500', 'LCA_203000', 'PFO_192000'])), ['LCA2055']);
  assert.deepEqual(pairs(run('210000', ['LCA_205500'])), ['LCA2055']);
  assert.deepEqual(run('210000', ['LCA_205500'], { seen: {} }), [], 'δεν ξέρουμε πότε έστειλε η Πάφος');
  assert.deepEqual(run('210000', ['LCA_205500'], { seen: { PFO: '2040' } }), [], 'μισή λίστα της πηγής: η Πάφος έστελνε πριν από 20 λεπτά');
  assert.deepEqual(run('201000', ['LCA_182000', 'LCA_200000'], { seen: { PFO: '2000' } }), [], 'παλιότερη σάρωση δεν αποδεικνύει σιωπή');
  assert.deepEqual(run('210000', ['LCA_205500', 'PFO_194500']), [], '70 λεπτά σιωπή: ακόμη περιμένει');
});
test('ονόματα σε ώρα Κύπρου: γυρίζουν ΟΛΑ του ραντάρ, όχι μόνο όσα είναι στο μέλλον', () => {
  const r = run('204800', ['LCA_223550', 'LCA_222630', 'LCA_221709', 'LCA_204210', 'PFO_203648', 'PFO_184305']);
  assert.deepEqual(pairs(r), ['LCA2035+PFO2036', 'LCA1842+PFO1843']);
  assert.deepEqual(pairs(run('204800', ['LCA_223550', 'LCA_203550', 'LCA_202630', 'LCA_201709', 'PFO_203648'])), ['LCA2035+PFO2036'], 'ένα λάθος όνομα δεν γυρίζει όλο το ραντάρ');
});
test('όνομα εικόνας: 12 ψηφία όπως τα δέχεται ο Worker, και αλλάζει με το ζευγάρι', () => {
  const re = /^radar_\d{12}\.png$/, a = run('205000', ['LCA_203550', 'PFO_203648'])[0][2], b = run('205000', ['LCA_203550', 'PFO_203748'])[0][2];
  assert.match(a, re); assert.match(b, re); assert.notEqual(a, b);
  assert.ok(readFileSync(root + 'cloudflare/depth/worker.js', 'utf8').includes('radar_\\d{12}\\.png'));
});
test('η κύρια ροή δεν παίρνει πια ώρα από τη σάρωση και δεν γράφει μισή εικόνα όταν δεν κατέβει το ένα αρχείο', () => {
  const m = src.slice(src.indexOf('def main'));
  assert.ok(!m.includes('fix_local(')); assert.ok(m.includes('if len(files) < len(f_): skip.add(key); continue')); assert.ok(m.includes('if failed: bad +='));
});
