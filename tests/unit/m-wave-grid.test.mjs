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
const runOfId = (w, mid, runMs) => (w.runs.find(r => r.model_id === mid && Date.parse(r.run_utc) === runMs) || {}).id;
const gridRuns = w => w.runs.filter(r => r.model_id > 100), marine = w => w.calls.filter(u => /\/v1\/marine\?/.test(u));
/* μάσκα κάλυψης «ήδη μαθημένη»: οι κόμβοι του ψεύτικου νησιού έχουν έρθει κενοί σε GRID_DRY_RUNS runs (ό,τι θα έχει γίνει μετά τις πρώτες μέρες) */
const learned = (w, ids = DRY) => { w.state.set('vf-grid', { name: 'vf-grid', info: { mask: Object.fromEntries(GM.map(g => [g.code, { w: {}, d: Object.fromEntries(ids.map(id => [id, V.GRID_DRY_RUNS])), r: null }])) } }); return w; };
const nextRun = (w, k) => { const R = RUN + k * 6 * H; for (const c of Object.keys(w.meta)) w.meta[c] = { ...w.meta[c], run: R, av: R + 6 * H, end: R + 400 * H }; w.apiRun = R; return R + 6 * H + 20 * 60e3; };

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
  const w = learned(world()); w.dry = island; const r = await w.run(T1, 'grid');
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
  const w = learned(world()); w.dry = island; await w.run(T1, 'grid'); const n0 = marine(w).length, f0 = w.fc.size;
  const r2 = await w.run(T1 + 15 * 60e3, 'grid'); assert.ok(GM.every(g => r2.j.models[g.code] === 'have')); assert.equal(marine(w).length, n0); assert.equal(w.fc.size, f0);
  const r3 = await w.run(nextRun(w, 1), 'grid'); assert.ok(GM.every(g => /^ok /.test(r3.j.models[g.code])), JSON.stringify(r3.j.models)); assert.equal(gridRuns(w).length, 6); assert.equal(w.fc.size, 2 * f0);
});

test('[grid:4] φρένο: αν ο πάροχος δώσει τιμές σε λιγότερους από τους μισούς κόμβους, ΤΙΠΟΤΑ δεν μετρά ως «χωρίς κάλυψη» και το run μένει ελλιπές', async () => {
  const w = learned(world()); w.dry = (la, lo) => (lo >= 32 ? 'null' : null);   /* «βλάβη»: τιμές μόνο σε 4 από τις 19 στήλες */
  const r = await w.run(T1, 'grid'), wet = GP.filter(p => p.lon < 32).length; assert.ok(wet < V.GRID_MIN * 247);
  for (const g of GM) { const run = w.runs.find(x => x.model_id === g.id); assert.equal(run.status, 'partial'); assert.deepEqual(run.info.nocover, []); assert.equal(run.info.miss[0], 'few ' + wet + '/247', '[P1.2] με τιμή / αναμενόμενοι');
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
  const w = learned(world()); w.dry = island; await w.run(T1, 'grid'); const g0 = w.fc.size;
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
  w.dbMb = 360; const full = await w.run(T1, 'grid'); assert.equal(full.j.stopped, true); assert.ok(GM.every(g => full.j.models[g.code] === 'db full')); assert.equal(marine(w).length, 0); assert.ok(!full.j.why);
  /* [P1.3] το πλέγμα σταματά νωρίτερα (300 MB) από τις μετρήσεις και τα 10 σημεία (350 MB): κρατά απόθεμα για τη βασική συλλογή */
  const w3 = world(); w3.dbMb = 320; const res3 = await w3.run(T1, 'grid'); assert.equal(res3.j.stopped, true); assert.equal(res3.j.why, 'grid reserve'); assert.equal(marine(w3).length, 0);
  const fc3 = await w3.run(T1, 'fc'); assert.ok(!fc3.j.stopped && Object.values(fc3.j.models).every(x => /^ok /.test(x)), 'στα 320 MB το fc συνεχίζει'); assert.equal(V.GRID_STOP_MB, 300); assert.equal(V.DB_STOP_MB, 350);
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

test('[r2:P0.1] μάθηση της ξηράς: κόμβος γίνεται «χωρίς κάλυψη» μόνο μετά από 6 διαφορετικά υγιή runs στη σειρά· ως τότε το run μένει ελλιπές· η επανάληψη του ίδιου run δεν μετρά', async () => {
  const w = world(); w.dry = island; let t = T1;
  for (let k = 0; k < V.GRID_DRY_RUNS; k++) { if (k) t = nextRun(w, k); const r = await w.run(t, 'grid'), last = k === V.GRID_DRY_RUNS - 1;
    for (const g of GM) { const run = gridRuns(w).filter(x => x.model_id === g.id).pop(); assert.equal(run.status, last ? 'ok' : 'partial', g.code + ' run ' + (k + 1)); assert.equal(run.n_points, WET);
      if (!last) { assert.deepEqual(run.info.nocover, []); assert.ok(run.info.miss.includes('dry? ' + DRY.length)); assert.deepEqual(r.j.learn[g.code], { wet: WET, dry: 0, open: DRY.length }); }
      else { assert.deepEqual([...run.info.nocover].sort((a, b) => a - b), DRY); assert.deepEqual(r.j.learn[g.code], { wet: WET, dry: DRY.length, open: 0 }); } }
    if (!k) { const again = await w.run(t + 15 * 60e3, 'grid'); assert.ok(GM.every(g => /^partial /.test(again.j.models[g.code]))); assert.ok(GM.every(g => Object.values(w.state.get('vf-grid').info.mask[g.code].d).every(n => n === 1)), 'δεύτερη προσπάθεια για το ίδιο run: ο μετρητής μένει 1'); } }
  assert.equal(gridRuns(w).length, 3 * V.GRID_DRY_RUNS);
  /* κόμβος «ξηράς» που δίνει κάποτε τιμή ξαναμπαίνει αμέσως στους κόμβους με κάλυψη */
  w.dry = null; const r7 = await w.run(nextRun(w, 7), 'grid'); assert.ok(GM.every(g => /^ok 247\/247/.test(r7.j.models[g.code]))); assert.deepEqual(r7.j.learn[GM[0].code], { wet: 247, dry: 0, open: 0 });
});

test('[r2:P0.1] κόμβος που έχει δώσει τιμή και τώρα ήρθε κενός ΛΕΙΠΕΙ (δεν είναι «χωρίς κάλυψη»): το run μένει ελλιπές και συμπληρώνεται στην επανάληψη', async () => {
  const w = world(); const r1 = await w.run(T1, 'grid'); assert.ok(GM.every(g => /^ok 247\/247/.test(r1.j.models[g.code])));
  w.dry = la => (la <= 34.5 ? 'null' : null);   /* προσωρινή βλάβη: τα 5 νοτιότερα πλάτη (95 κόμβοι θάλασσας) έρχονται κενά· 152 από 247 = 61,5% > φρένο */
  const t2 = nextRun(w, 1), r2 = await w.run(t2, 'grid');
  for (const g of GM) { const run = gridRuns(w).filter(x => x.model_id === g.id).pop(); assert.equal(run.status, 'partial'); assert.equal(run.n_points, 152); assert.deepEqual(run.info.nocover, []); assert.ok(run.info.miss.some(x => /^lost 95: /.test(x)), JSON.stringify(run.info.miss)); assert.match(r2.j.models[g.code], /^partial 152\/247/); }
  assert.ok(!w.state.get('vf-grid').last_ok || Date.parse(w.state.get('vf-grid').last_ok) < t2, 'όχι καθαρή εκτέλεση');
  w.dry = null; const r3 = await w.run(t2 + 15 * 60e3, 'grid'); assert.ok(GM.every(g => /^ok 247\/247/.test(r3.j.models[g.code])), JSON.stringify(r3.j.models)); assert.equal(gridRuns(w).length, 6);
});

test('[r2:P1.1] μακρινό κελί («far») δεν είναι από μόνο του «χωρίς κάλυψη»: θέλει την ίδια επιβεβαίωση, και ποτέ για κόμβο που έχει δώσει τιμή', async () => {
  const w = world(); await w.run(T1, 'grid'); w.dry = la => (la >= 36.5 ? 'far' : null); const r = await w.run(nextRun(w, 1), 'grid');
  for (const g of GM) { const run = gridRuns(w).filter(x => x.model_id === g.id).pop(); assert.equal(run.status, 'partial'); assert.deepEqual(run.info.nocover, []); assert.ok(run.info.miss.some(x => /^lost 19: /.test(x))); assert.match(r.j.models[g.code], /^partial 228\/247/); }
});

test('[r2:P0.2] κάθε task ελέγχει μόνο τα δικά του σημεία: κόμβος πλέγματος με λάθος θέση στη βάση δεν σταματά τα 11 κανονικά μοντέλα, και αντίστροφα', async () => {
  const w = world(); w.points = [{ id: V.GRID_ID0, lat: 10, lon: 10 }];
  const fc = await w.run(T1, 'fc'); assert.equal(Object.values(fc.j.models).filter(x => /^ok /.test(x)).length, 11, JSON.stringify(fc.j.models));
  w.points = [{ id: V.GRID_ID0, lat: 10, lon: 10 }]; const gr = await w.run(T1, 'grid'); assert.ok(GM.every(g => /^error point moved G/.test(gr.j.models[g.code])), JSON.stringify(gr.j.models)); assert.equal(gridRuns(w).length, 0);
  const w2 = world(); w2.points = [{ id: 1, lat: 10, lon: 10 }];
  const gr2 = await w2.run(T1, 'grid'); assert.ok(GM.every(g => /^ok 247\/247/.test(gr2.j.models[g.code])), JSON.stringify(gr2.j.models));
  w2.points = [{ id: 1, lat: 10, lon: 10 }]; const fc2 = await w2.run(T1, 'fc'); assert.ok(Object.values(fc2.j.models).some(x => /^error point moved/.test(x))); assert.equal(w2.runs.filter(x => x.model_id < 100).length, 0);
  assert.ok(w.calls.some(u => u.includes('vf_points?select=id,lat,lon&id=lt.' + V.GRID_ID0)) && w.calls.some(u => u.includes('vf_points?select=id,lat,lon&id=gte.' + V.GRID_ID0)), 'και το αίτημα στη βάση περιορίζεται στα id του task');
  /* το obs δεν διαβάζει καθόλου σημεία */
  const w3 = world(); w3.points = [{ id: V.GRID_ID0, lat: 10, lon: 10 }, { id: 1, lat: 10, lon: 10 }]; await w3.run(T1, 'obs'); assert.ok(!w3.calls.some(u => u.includes('vf_points')));
});

test('[r2] αν η μάσκα δεν διαβάζεται, το πλέγμα σταματά χωρίς να γράψει κατάσταση (δεν σβήνει ό,τι έχει μάθει) και χωρίς καμία κλήση στο API', async () => {
  const w = learned(world()); const before = JSON.stringify(w.state.get('vf-grid')); w.stateFail = true;
  const r = await w.run(T1, 'grid'); assert.equal(r.j.error, 'state'); assert.equal(r.status, 500); assert.equal(r.j.ok, false); assert.equal(marine(w).length, 0); assert.equal(w.runs.length, 0); assert.equal(JSON.stringify(w.state.get('vf-grid')), before);
});

test('[r3:P0.1] η μάσκα ΔΕΝ μαθαίνει από run που απορρίφθηκε (άλλαξε όσο κατεβάζαμε): 1 «changed» + 5 έγκυρα runs = μετρητής 5, κανένας «χωρίς κάλυψη»', async () => {
  const w = world(); w.dry = island; const base = { ...w.meta };
  for (const c of Object.keys(base)) { let n = 0; w.meta[c] = () => (n++ ? { ...base[c], av: base[c].av + 60e3 } : base[c]); }
  const r0 = await w.run(T1, 'grid'); assert.ok(GM.every(g => r0.j.models[g.code] === 'changed'), JSON.stringify(r0.j.models)); assert.equal(gridRuns(w).length, 0);
  assert.ok(GM.every(g => { const k = w.state.get('vf-grid').info.mask[g.code]; return !Object.keys(k.w).length && !Object.keys(k.d).length && !k.r; }), 'τίποτα δεν έμεινε στη μάσκα');
  Object.assign(w.meta, base); let r;
  for (let k = 1; k <= 5; k++) r = await w.run(nextRun(w, k), 'grid');
  for (const g of GM) { const run = gridRuns(w).filter(x => x.model_id === g.id).pop(); assert.equal(run.status, 'partial'); assert.deepEqual(run.info.nocover, []); assert.deepEqual(r.j.learn[g.code], { wet: WET, dry: 0, open: DRY.length });
    assert.ok(Object.values(w.state.get('vf-grid').info.mask[g.code].d).every(n => n === 5)); }
  assert.equal(gridRuns(w).length, 15);
  const r6 = await w.run(nextRun(w, 6), 'grid'); assert.ok(GM.every(g => /^ok /.test(r6.j.models[g.code])), 'το 6ο ΑΠΟΘΗΚΕΥΜΕΝΟ run επιβεβαιώνει');
});

test('[r3:P0.1] ούτε από run που δεν αποθηκεύτηκε (αποτυχία της vf_store_run)', async () => {
  const w = world(); w.dry = island; const F0 = w.F; w.F = (u, o) => (String(u).includes('rpc/vf_store_run') ? Promise.resolve(new Response('{"message":"boom"}', { status: 503 })) : F0(u, o));
  const r = await w.run(T1, 'grid'); assert.ok(GM.every(g => /^error /.test(r.j.models[g.code])), JSON.stringify(r.j.models));
  assert.ok(GM.every(g => { const k = w.state.get('vf-grid').info.mask[g.code]; return !Object.keys(k.w).length && !Object.keys(k.d).length; })); assert.deepEqual(r.j.learn[GM[0].code], { wet: 0, dry: 0, open: 0 });
});

test('[r3:P0.2] αποτυχία εγγραφής της μάσκας: εμφανές σφάλμα (HTTP 500) και, στην επόμενη εκτέλεση, ανάκτηση από τις αποθηκευμένες σειρές: κόμβος που έχει δώσει τιμή δεν γίνεται «χωρίς κάλυψη»', async () => {
  const w = learned(world()); w.dry = island; const r1 = await w.run(T1, 'grid'); assert.ok(GM.every(g => /^ok /.test(r1.j.models[g.code])));
  w.dry = null; w.stateWriteFail = true; const r2 = await w.run(nextRun(w, 1), 'grid');   /* οι κόμβοι «ξηράς» δίνουν πραγματική τιμή, αλλά η κατάσταση δεν γράφεται */
  assert.equal(r2.status, 500); assert.equal(r2.j.ok, false); assert.equal(r2.j.error, 'state write'); assert.ok(GM.every(g => /^ok 247\/247/.test(r2.j.models[g.code])), 'τα δεδομένα αποθηκεύτηκαν');
  assert.ok(GM.every(g => !w.state.get('vf-grid').info.mask[g.code].w[DRY[0]]), 'η αποθηκευμένη μάσκα έμεινε η παλιά');
  w.stateWriteFail = false; w.dry = island; const r3 = await w.run(nextRun(w, 2), 'grid');   /* οι ίδιοι κόμβοι έρχονται προσωρινά κενοί */
  for (const g of GM) { const run = gridRuns(w).filter(x => x.model_id === g.id).pop(); assert.equal(r3.j.recovered[g.code], DRY.length, 'οι κόμβοι που είχαν δώσει τιμή ξαναδιαβάστηκαν από τη βάση'); assert.equal(run.status, 'partial'); assert.deepEqual(run.info.nocover, []); assert.ok(run.info.miss.some(x => new RegExp('^lost ' + DRY.length + ': ').test(x)), JSON.stringify(run.info.miss)); }
  assert.equal(r3.status, 200);
  /* κανονική λειτουργία: μία ανάγνωση ανά μοντέλο και λήψη, τίποτα νέο → κανένα «recovered»· στο «έχω» καμία ανάγνωση */
  const t4 = nextRun(w, 3), n = w.calls.filter(u => u.includes('rpc/vf_grid_wet')).length; w.dry = null; const r4 = await w.run(t4, 'grid'); assert.equal(w.calls.filter(u => u.includes('rpc/vf_grid_wet')).length, n + 3); assert.equal(r4.j.recovered, undefined);
  const r4b = await w.run(t4 + 15 * 60e3, 'grid'); assert.ok(GM.every(g => r4b.j.models[g.code] === 'have')); assert.equal(w.calls.filter(u => u.includes('rpc/vf_grid_wet')).length, n + 3);
  /* κατάσταση που σβήστηκε ολόκληρη ενώ υπάρχουν αποθηκευμένα runs → ίδια ανάκτηση */
  w.state.delete('vf-grid'); const r5 = await w.run(nextRun(w, 4), 'grid'); assert.ok(GM.every(g => r5.j.recovered[g.code] === 247));
  /* αν η ανάκτηση δεν διαβάζεται, το μοντέλο σταματά με σφάλμα και δεν γράφει τίποτα */
  w.state.delete('vf-grid'); w.wetFail = true; const c0 = gridRuns(w).length, r6 = await w.run(nextRun(w, 5), 'grid'); assert.ok(GM.every(g => /^error /.test(r6.j.models[g.code]))); assert.equal(gridRuns(w).length, c0);
});

test('[r3:P1.1] από μη υγιή προσπάθεια που αποθηκεύτηκε μαθαίνονται ΜΟΝΟ οι κόμβοι με πραγματική τιμή· τα κενά της δεν μετρούν', async () => {
  const w = world(); w.dry = (la, lo) => (lo >= 32 ? 'null' : null); const r = await w.run(T1, 'grid');
  for (const g of GM) { assert.match(r.j.models[g.code], /^partial 52\/247/); assert.deepEqual(r.j.learn[g.code], { wet: 52, dry: 0, open: 0 }); }
});

test('[r4:P0.1] δύο ΠΑΡΑΛΛΗΛΕΣ εκτελέσεις για το ίδιο run (ίδια προσπάθεια): η μία παίρνει τιμή σε κόμβους «χωρίς κάλυψη», η άλλη κενό. Όποια κι αν γράψει τελευταία τη μάσκα, στο επόμενο run οι κόμβοι αυτοί ΛΕΙΠΟΥΝ (δεν είναι «χωρίς κάλυψη»)', async () => {
  const w = learned(world()); w.dry = island; await w.run(T1, 'grid');
  const t2 = nextRun(w, 1), F0 = w.F, seen = new Set();
  /* το πρώτο αίτημα κάθε διεύθυνσης (εκτέλεση Α) παίρνει τιμές παντού· το δεύτερο, ίδιο αίτημα (εκτέλεση Β) παίρνει τους κόμβους του «νησιού» κενούς */
  w.F = (u, o) => { const k = String(u); if (/\/v1\/marine\?/.test(k)) { w.dry = seen.has(k) ? island : null; seen.add(k); } return F0(u, o); };
  w.now = t2; const hdr = { method: 'POST', headers: { 'x-cron-secret': 'cs' } }, call = () => V.handle(new Request('https://f/vf-collect?task=grid', hdr), ENV, w.F, t2).then(r => r.json());
  const [a, b] = await Promise.all([call(), call()]);
  assert.ok(GM.every(g => /^(ok|partial|have) /.test(a.models[g.code] + ' ') && /^(ok|partial|have) /.test(b.models[g.code] + ' ')), JSON.stringify([a.models, b.models]));
  assert.ok(GM.every(g => DRY.every(id => [...w.fc.values()].some(z => z.k.startsWith(runOfId(w, g.id, RUN + 6 * H) + '|' + id + '|')))), 'η βάση έχει πραγματική τιμή στους κόμβους του νησιού');
  w.F = F0; w.dry = island; const r3 = await w.run(nextRun(w, 2), 'grid');
  for (const g of GM) { const run = gridRuns(w).filter(x => x.model_id === g.id).pop(); assert.equal(run.status, 'partial', g.code); assert.deepEqual(run.info.nocover, []); assert.ok(run.info.miss.some(x => new RegExp('^lost ' + DRY.length + ': ').test(x)), JSON.stringify(run.info.miss)); }
});

test('[r4:P1.2] κατάσταση χαμένη ΚΑΙ κανένα πρόσφατο run (η συλλογή έμεινε σταματημένη μέρες): η γνώση ξαναδιαβάζεται από τη βάση', async () => {
  const w = world(); await w.run(T1, 'grid'); w.state.delete('vf-grid'); w.dry = island;
  const r = await w.run(nextRun(w, 20), 'grid');   /* 5 μέρες αργότερα */
  for (const g of GM) { assert.equal(r.j.recovered[g.code], 247); assert.match(r.j.models[g.code], /^partial /); const run = gridRuns(w).filter(x => x.model_id === g.id).pop(); assert.deepEqual(run.info.nocover, []); }
});
