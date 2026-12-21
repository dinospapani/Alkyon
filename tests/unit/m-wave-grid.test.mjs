/* m-wave-grid (vf7): πλέγμα θάλασσας 0,25° γύρω από την Κύπρο, ΜΟΝΟ ύψος κύματος, για σύγκριση με τον δορυφόρο.
   Brief: claude/alkyon-m-wave-grid-brief-2026-12-21.md (Dinos 21/12 18:51). Χωριστό task «grid»· τα «fc» / «obs» δεν αλλάζουν.
   Ίδιος ψεύτικος κόσμος με τα m-wave-1b / m-wave-p2 (vf-world.mjs): τίποτα δεν βγαίνει στο δίκτυο. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
import { SRC, V, H, RUN, T1, ENV, world, NP } from './vf-world.mjs';

const GP = V.GRID_POINTS, GM = V.GRID_MODELS, WAVE = V.MODELS.filter(m => m.kind === 'wave');
/* ψεύτικη γεωγραφία: ένα «νησί» (όλες οι τιμές null) και μια βόρεια «ακτή» όπου το API δίνει κελί πολύ μακριά */
const island = (la, lo) => (la >= 34.75 && la <= 35.5 && lo >= 32.5 && lo <= 34 ? 'null' : la >= 36.5 ? 'far' : null);
const DRY = GP.filter(p => island(p.lat, p.lon)).map(p => p.id), WET = GP.length - DRY.length;
const gridRuns = w => w.runs.filter(r => r.model_id > 100), marine = w => w.calls.filter(u => /\/v1\/marine\?/.test(u));

test('[grid:1] το πλέγμα: 13 × 19 = 247 κόμβοι ανά 0,25°, δικά τους id και είδος «grid»· 3 ψευδο-μοντέλα με γονικό, μόνο ύψος κύματος', () => {
  assert.equal(GP.length, 247); assert.equal(new Set(GP.map(p => p.id)).size, 247); assert.equal(new Set(GP.map(p => p.code)).size, 247);
  assert.ok(GP.every(p => p.kind === 'grid' && p.id >= V.GRID_ID0 && p.id < 32767 && p.lat >= 33.5 && p.lat <= 36.5 && p.lon >= 31 && p.lon <= 35.5));
  assert.ok(GP.every(p => Number.isInteger(Math.round(p.lat * 100) / 25) && Number.isInteger(Math.round(p.lon * 100) / 25)), 'όλοι οι κόμβοι πάνω στο βήμα των 0,25°');
  assert.ok(!V.POINTS.some(p => GP.some(g => g.id === p.id || g.code === p.code)), 'κανένα id ή code κοινό με τα 26 σημεία'); assert.equal(V.POINTS.length, NP);
  assert.equal(GM.length, 3); assert.deepEqual(GM.map(m => m.api).sort(), WAVE.map(m => m.code).sort());
  for (const g of GM) { const p = V.MODELS.find(m => m.id === g.parent); assert.ok(p && p.kind === 'wave' && g.code === p.code + '@grid' && g.id === p.id + 100 && g.meta === p.meta && g.mode === 'est' && g.grid);
    assert.deepEqual(g.vars.map(v => v[1]), ['wave_height']); assert.equal(V.expected(g), 247); assert.ok(V.groups(g).every(x => x.sel === 'sea' && x.pts.length <= V.GRID_CHUNK)); assert.equal(V.groups(g).length, 3); }
  assert.ok(!V.MODELS.some(m => m.grid || m.code.includes('@')), 'τα κανονικά μοντέλα δεν άλλαξαν'); assert.equal(V.MODELS.length, 11); assert.equal(V.ALG, 'vf7');
});

test('[grid:2] task=grid: γράφει ένα run ανά ψευδο-μοντέλο, μόνο ύψος κύματος, με το πραγματικό όνομα μοντέλου στο API· ξηρά = «χωρίς κάλυψη»', async () => {
  const w = world(); w.dry = island; const r = await w.run(T1, 'grid');
  assert.equal(r.status, 200); assert.equal(r.j.task, 'grid'); assert.equal(r.j.alg, 'vf7');
  const runs = gridRuns(w); assert.equal(runs.length, 3); assert.equal(w.runs.length, 3, 'κανένα run κανονικού μοντέλου από το task του πλέγματος');
  for (const g of GM) { const run = runs.find(x => x.model_id === g.id); assert.ok(run, g.code); assert.equal(run.status, 'ok'); assert.equal(run.n_points, WET); assert.equal(run.ident, 'estimated'); assert.equal(Date.parse(run.run_utc), RUN);
    assert.deepEqual([...run.info.nocover].sort((a, b) => a - b), DRY, 'οι κόμβοι χωρίς κελί θάλασσας (null ή μακρινό κελί) δηλώνονται «χωρίς κάλυψη»');
    assert.match(r.j.models[g.code], new RegExp('^ok ' + WET + '/247 nocover ' + DRY.length + ' estimated$')); }
  const fc = [...w.fc.values()]; assert.equal(fc.length, 3 * WET); assert.ok(fc.every(x => x.var === 10 && x.point_id >= V.GRID_ID0 && x.cell_sel === 'sea' && x.api === 'f' && x.n_valid > 0), 'μόνο ύψος κύματος, μόνο κόμβοι');
  assert.ok(!fc.some(x => DRY.includes(x.point_id)));
  const mc = marine(w); assert.equal(mc.length, 9, '3 μοντέλα × 3 αιτήματα');
  for (const u of mc) { const q = new URL(u).searchParams; assert.equal(q.get('hourly'), 'wave_height'); assert.ok(WAVE.some(m => m.code === q.get('models')), 'στο API πάει το πραγματικό μοντέλο, όχι «…@grid»');
    assert.equal(q.get('cell_selection'), 'sea'); assert.ok(q.get('latitude').split(',').length <= 100); assert.ok(!u.includes('%40grid') && !u.includes('@grid')); }
  assert.ok(!w.calls.some(u => /\/v1\/forecast\?|single-runs-api|aviationweather|dom\.org\.cy/.test(u)), 'το πλέγμα δεν καλεί άνεμο ή σταθμούς');
  assert.ok(w.state.get('vf-grid') && w.state.get('vf-grid').last_ok, 'δική του κατάσταση, καθαρή εκτέλεση'); assert.ok(!w.state.get('vf-fc') && !w.state.get('vf-obs'), 'δεν αγγίζει την κατάσταση των άλλων task');
  assert.equal(w.points.length, 247); assert.ok(w.points.every(p => p.kind === 'grid' && p.wave === true)); assert.equal(w.models.length, 3); assert.ok(w.models.every(m => m.parent_id && m.code.endsWith('@grid')));
});

test('[grid:3] δεύτερη εκτέλεση για το ίδιο run: «have», καμία νέα κλήση· νέο run του παρόχου → νέα γραμμή', async () => {
  const w = world(); w.dry = island; await w.run(T1, 'grid'); const n0 = marine(w).length, f0 = w.fc.size;
  const r2 = await w.run(T1 + 15 * 60e3, 'grid'); assert.ok(GM.every(g => r2.j.models[g.code] === 'have')); assert.equal(marine(w).length, n0); assert.equal(w.fc.size, f0);
  const R2 = RUN + 6 * H; for (const k of Object.keys(w.meta)) w.meta[k] = { ...w.meta[k], run: R2, av: R2 + 6 * H, end: R2 + 400 * H }; w.apiRun = R2;
  const r3 = await w.run(R2 + 6 * H + 20 * 60e3, 'grid'); assert.ok(GM.every(g => /^ok /.test(r3.j.models[g.code])), JSON.stringify(r3.j.models)); assert.equal(gridRuns(w).length, 6); assert.equal(w.fc.size, 2 * f0);
});

test('[grid:4] φρένο: αν ο πάροχος δώσει τιμές σε λιγότερους από τους μισούς κόμβους, ΤΙΠΟΤΑ δεν μετρά ως «χωρίς κάλυψη» και το run μένει ελλιπές', async () => {
  const w = world(); w.dry = (la, lo) => (lo >= 32 ? 'null' : null);   /* «βλάβη»: τιμές μόνο σε 4 από τις 19 στήλες */
  const r = await w.run(T1, 'grid'), wet = GP.filter(p => p.lon < 32).length; assert.ok(wet < V.GRID_MIN * 247);
  for (const g of GM) { const run = w.runs.find(x => x.model_id === g.id); assert.equal(run.status, 'partial'); assert.deepEqual(run.info.nocover, []); assert.ok(run.info.miss.some(x => /^few /.test(x)), 'γράφεται γιατί');
    assert.match(r.j.models[g.code], /^partial /); }
  assert.ok(!w.state.get('vf-grid').last_ok, 'δεν είναι καθαρή εκτέλεση');
  /* στην επόμενη προσπάθεια ο πάροχος είναι εντάξει: το ίδιο run συμπληρώνεται και γίνεται ok */
  w.dry = island; const r2 = await w.run(T1 + 15 * 60e3, 'grid'); assert.ok(GM.every(g => /^ok /.test(r2.j.models[g.code])), JSON.stringify(r2.j.models)); assert.equal(gridRuns(w).length, 3);
});

test('[grid:5] ένα αίτημα από τα τρία αποτυγχάνει: γράφονται οι κόμβοι που ήρθαν, το run μένει ελλιπές και συμπληρώνεται μετά', async () => {
  const w = world(), F0 = w.F; let hit = 0;
  w.F = async (url, opt) => { if (/\/v1\/marine\?/.test(String(url)) && String(url).includes('models=ecmwf_wam025') && ++hit === 2) { w.calls.push(String(url)); return new Response('{}', { status: 503 }); } return F0(url, opt); };
  const r = await w.run(T1, 'grid'), g = GM.find(x => x.api === 'ecmwf_wam025'), run = w.runs.find(x => x.model_id === g.id);
  assert.match(r.j.models[g.code], /^partial 147\/247/); assert.equal(run.status, 'partial'); assert.ok(run.info.err.some(x => /^g1 503$/.test(x)), 'το μήνυμα λέει ποιο κομμάτι του πλέγματος');
  assert.ok(GM.filter(x => x !== g).every(x => /^ok 247\/247/.test(r.j.models[x.code])), 'τα άλλα δύο μοντέλα δεν επηρεάζονται');
  const r2 = await w.run(T1 + 15 * 60e3, 'grid'); assert.match(r2.j.models[g.code], /^ok 247\/247/);
});

test('[grid:6] το «fc» δεν άλλαξε: ίδια μοντέλα, 9 μεταβλητές κύματος στα 10 σημεία, χωρίς parent_id· τα δύο task δεν μπερδεύουν runs ή κατάσταση', async () => {
  const w = world(); w.dry = island; await w.run(T1, 'grid'); const g0 = w.fc.size;
  w.dry = null; const r = await w.run(T1, 'fc'); assert.equal(r.j.task, 'fc'); assert.ok(Object.keys(r.j.models).every(c => !c.includes('@grid'))); assert.equal(Object.keys(r.j.models).length, 11);
  assert.equal(w.points.length, NP); assert.ok(w.points.every(p => p.kind !== 'grid')); assert.equal(w.models.length, 11); assert.ok(w.models.every(m => !('parent_id' in m)), 'το fc στέλνει ό,τι έστελνε: δουλεύει και χωρίς το migration του πλέγματος');
  const seaU = w.calls.filter(u => /\/v1\/marine\?/.test(u) && new URL(u).searchParams.get('latitude').split(',').length === 10); assert.equal(seaU.length, 3);
  assert.ok(seaU.every(u => new URL(u).searchParams.get('hourly').split(',').length === 9));
  for (const m of WAVE) { const a = w.runs.find(x => x.model_id === m.id), b = w.runs.find(x => x.model_id === m.id + 100); assert.ok(a && b && a.id !== b.id, m.code); }
  assert.ok([...w.fc.values()].filter(x => x.point_id >= V.GRID_ID0).length === g0, 'οι σειρές του πλέγματος δεν πειράχτηκαν'); assert.ok(w.state.get('vf-fc') && w.state.get('vf-grid'));
});

test('[grid:7] χωρίς μυστικό → 403· άγνωστο task → 400· VF_OFF σταματά και το πλέγμα· γεμάτη βάση → δεν γράφει· το κλειδί δεν γράφεται πουθενά', async () => {
  const w = world(); assert.equal((await w.run(T1, 'grid', ENV, {})).status, 403); assert.equal((await w.run(T1, 'gridx')).status, 400);
  const off = await w.run(T1, 'grid', { ...ENV, VF_OFF: '1' }); assert.equal(off.j.off, true); assert.equal(w.runs.length, 0);
  w.dbMb = 360; const full = await w.run(T1, 'grid'); assert.equal(full.j.stopped, true); assert.ok(GM.every(g => full.j.models[g.code] === 'db full')); assert.equal(marine(w).length, 0);
  const w2 = world(), KEY = 'SECRETKEY123'; const r = await w2.run(T1, 'grid', { ...ENV, OM_KEY: KEY }); assert.equal(r.j.om, 'customer');
  assert.ok(marine(w2).every(u => u.includes('customer-marine-api.open-meteo.com') && u.includes('apikey=' + KEY)));
  assert.ok(!JSON.stringify(r.j).includes(KEY) && !JSON.stringify([...w2.state.values()]).includes(KEY) && !JSON.stringify(w2.runs).includes(KEY), 'το κλειδί ούτε στην απάντηση, ούτε στην κατάσταση, ούτε στα runs');
  assert.ok(gridRuns(w2).every(x => x.info.host === 'customer'));
});

test('[grid:8] SQL: μόνο προσθήκες, χωρίς σβήσιμο· cron χωριστό αρχείο με το μυστικό από το Vault· δεν αγγίζει τίποτα εκτός Κύματος', () => {
  const S = f => fs.readFileSync(path.join(ROOT, 'sql', f), 'utf8'), code = t => t.split('\n').filter(l => !l.trim().startsWith('--')).join('\n');
  const Mg = code(S('2026-12-21-wave-grid.sql')), Rb = code(S('2026-12-21-wave-grid-rollback.sql')), Cr = code(S('2026-12-21-wave-grid-cron.sql'));
  assert.match(Mg, /check \(kind in \('station', 'sea', 'grid'\)\)/); assert.match(Mg, /add column if not exists parent_id smallint references public\.vf_models\(id\)/);
  assert.ok(!/\b(delete|truncate|update|drop table|drop column|cron\.schedule)\b/i.test(Mg), 'το migration δεν σβήνει και δεν αλλάζει γραμμές');
  assert.ok(!/\b(delete from|truncate|drop table|drop column|drop constraint)\b/i.test(Rb), 'το rollback δεν σβήνει δεδομένα'); assert.match(Rb, /alkyon-vf-grid/);
  assert.equal((Cr.match(/cron\.schedule\(/g) || []).length, 1); assert.match(Cr, /'alkyon-vf-grid', '9-59\/15 \* \* \* \*'/); assert.match(Cr, /vf-collect\?task=grid/);
  assert.match(Cr, /vault\.decrypted_secrets where name = 'cron_secret'/); assert.ok(!/x-cron-secret',\s*'[0-9a-f]{8,}/.test(Cr));
  assert.ok(!/quick-processor|safety_trips|notify\(/.test(SRC.replace(/\/\*[\s\S]*?\*\//g, '')));
  const T = fs.readFileSync(path.join(ROOT, 'tests/sql/wave-grid.test.sql'), 'utf8'); assert.ok(!/'20\d\d-\d\d-\d\d/.test(T), 'το SQL test δεν έχει σταθερές ημερομηνίες');
  assert.match(fs.readFileSync(path.join(ROOT, 'tests/sql/run.sh'), 'utf8'), /wave-grid\.test\.sql/);
});
