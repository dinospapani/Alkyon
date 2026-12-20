/* m-wave-1b (Κύμα · Φάση 1Β, Dinos 20/12/2026 15:14 «Ναι εγκρίνω»): συλλέκτης επαλήθευσης προγνώσεων «vf-collect».
   ΔΕΝ έχει γίνει deploy/SQL/cron. Ψεύτικο Open-Meteo και ψεύτικο PostgREST· τίποτα δεν βγαίνει στο δίκτυο. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { ROOT } from './harness.mjs';

const SRC = fs.readFileSync(path.join(ROOT, 'vf-collect-index.ts'), 'utf8');
const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'vf-')), 'vf.mjs'); fs.writeFileSync(tmp, SRC);
const V = await import(pathToFileURL(tmp).href);

const H = 3600e3, RUN = Date.parse('2026-12-20T06:00:00Z'), AV = RUN + 6 * H + 8 * 60e3;   /* διαθέσιμο 12:08 */
const ENV = { SUPABASE_URL: 'https://x.supabase.co', SERVICE_KEY: 'svc', CRON_SECRET: 'cs' };
const res = (o, st = 200) => new Response(o == null ? '' : JSON.stringify(o), { status: st });
const hourIso = ms => new Date(ms).toISOString().slice(0, 16);

/* ψεύτικος κόσμος: metadata ανά μοντέλο, πρόγνωση που «ξέρει» από ποιο run είναι, και οι πίνακες vf_* */
function world(o = {}) {
  const w = { runs: [], fc: new Map(), obs: new Map(), stations: new Map(), points: [], models: [], calls: [], dbMb: 30, nextId: 1,
    meta: Object.fromEntries(V.MODELS.map(m => [m.meta, { run: RUN, av: AV, res: m.code === 'ecmwf_aifs025_single' ? 21600 : m.code === 'ecmwf_ifs025' ? 10800 : 3600 }])),
    only: o.only || null, fcStatus: 200, drop: new Set(), nullVar: {}, obsList: [], obsStatus: 200 };
  w.F = async (url, opt = {}) => {
    url = String(url); const m = (opt.method || 'GET').toUpperCase(); w.calls.push(url);
    let x = /open-meteo\.com\/data\/([a-z0-9_]+)\/static\/meta\.json/.exec(url);
    if (x) { const md = V.MODELS.find(q => q.meta === x[1]); if (w.only && !w.only.includes(md.code)) return res({ last_run_initialisation_time: (RUN - 200 * H) / 1000, last_run_availability_time: 1 });
      const d = w.meta[x[1]]; return res({ last_run_initialisation_time: d.run / 1000, last_run_availability_time: d.av / 1000, temporal_resolution_seconds: d.res }); }
    if (/open-meteo\.com\/v1\/(forecast|marine)\?/.test(url)) {
      if (w.fcStatus !== 200) return res({ error: true }, w.fcStatus);
      const q = new URL(url).searchParams, code = q.get('models'), md = V.MODELS.find(z => z.code === code), n = q.get('latitude').split(',').length;
      const past = +q.get('past_hours'), fut = +q.get('forecast_hours'), now0 = Math.floor(w.now / H) * H, time = [];
      for (let i = -past; i < fut; i++) time.push(hourIso(now0 + i * H));
      const out = []; for (let p = 0; p < n; p++) { if (w.drop.has(p)) { out.push({ error: true }); continue; }
        const h = { time }; for (const [vid, name] of V.VARS[md.kind]) h[name + '_' + code] = time.map((t, i) => (w.nullVar[name] === 'all' || (w.nullVar[name] === i - past)) ? null : (name.includes('direction') ? 200 : 5 + (i - past) * 0.1 + p)); out.push({ hourly: h }); }
      return res(n === 1 ? out[0] : out);
    }
    if (url.includes('/functions/v1/smart-api')) return res(w.obsList, w.obsStatus);
    const pq = url.split('/rest/v1/')[1]; assert.ok(pq, 'unexpected url ' + url); assert.equal(opt.headers.apikey, 'svc');
    const tbl = pq.split('?')[0], body = opt.body ? JSON.parse(opt.body) : null, pref = opt.headers.Prefer || '';
    if (tbl === 'rpc/vf_db_mb') return res(w.dbMb);
    if (tbl === 'vf_runs' && m === 'GET') return res(w.runs.map(r => ({ ...r })));
    if (tbl === 'vf_runs' && m === 'POST') { let r = w.runs.find(z => z.model_id === body.model_id && z.run_utc === body.run_utc); if (r) Object.assign(r, body); else { r = { id: w.nextId++, ...body }; w.runs.push(r); } return res([{ ...r }]); }
    if (tbl === 'vf_fc') { for (const r of body) w.fc.set(r.run_id + '|' + r.point_id + '|' + r.var, r); return res(null, 201); }
    if (tbl === 'vf_points') { w.points = body; return res(null, 201); }
    if (tbl === 'vf_models') { w.models = body; return res(null, 201); }
    if (tbl === 'vf_obs') { assert.match(pref, /ignore-duplicates/); for (const r of body) { const k = r.station + '|' + r.t + '|' + r.src; if (!w.obs.has(k)) w.obs.set(k, r); } return res(null, 201); }
    if (tbl === 'vf_stations') { for (const r of body) w.stations.set(r.code + '|' + r.src, r); return res(null, 201); }
    throw new Error('unexpected db ' + m + ' ' + tbl);
  };
  w.fcCalls = () => w.calls.filter(u => /\/v1\/(forecast|marine)\?/.test(u));
  w.run = async (now, task = 'fc', env = ENV, hdr = { 'x-cron-secret': 'cs' }) => { w.now = now; const r = await V.handle(new Request('https://f/vf-collect?task=' + task, { method: 'POST', headers: hdr }), env, w.F, now); return { status: r.status, j: await r.json() }; };
  return w;
}
const fcOf = (w, code, pt, v) => { const m = V.MODELS.find(z => z.code === code), r = w.runs.find(z => z.model_id === m.id); return r && w.fc.get(r.id + '|' + pt + '|' + v); };

test('σημεία και μοντέλα: 25 σημεία (16 σταθμοί + 9 θάλασσας) μέσα στην Κύπρο, 8 μοντέλα, μοναδικοί κωδικοί, ≤ 10 μεταβλητές ανά κλήση', () => {
  assert.equal(V.POINTS.length, 25); assert.equal(V.POINTS.filter(p => p.kind === 'station').length, 16); assert.equal(V.POINTS.filter(p => p.kind === 'sea').length, 9);
  assert.equal(new Set(V.POINTS.map(p => p.id)).size, 25); assert.equal(new Set(V.POINTS.map(p => p.code)).size, 25);
  for (const p of V.POINTS) { assert.ok(p.lat > 34.5 && p.lat < 35.3 && p.lon > 32.2 && p.lon < 34.2, p.code); if (p.kind === 'station') assert.ok(p.station, p.code); }
  assert.equal(V.MODELS.length, 8); assert.equal(new Set(V.MODELS.map(m => m.id)).size, 8);
  assert.deepEqual(V.MODELS.filter(m => m.kind === 'wind').map(m => m.code).slice(0, 4).sort(), ['ecmwf_ifs', 'ecmwf_ifs025', 'gfs_seamless', 'icon_seamless']);
  assert.ok(V.VARS.wind.length <= 10 && V.VARS.wave.length <= 10, 'πάνω από 10 μεταβλητές μετρά ως πολλαπλή κλήση στο Open-Meteo');
  assert.equal(V.pointsFor(V.MODELS.find(m => m.kind === 'wave')).length, 9); assert.equal(V.pointsFor(V.MODELS[0]).length, 25);
});

test('χωρίς το μυστικό του cron → 403· λάθος μέθοδος → 405· άγνωστο task → 400· VF_OFF=1 → δεν κάνει τίποτα', async () => {
  const w = world();
  assert.equal((await w.run(AV + 20 * 60e3, 'fc', ENV, {})).status, 403); assert.equal((await w.run(AV, 'fc', ENV, { 'x-cron-secret': 'no' })).status, 403);
  assert.equal((await w.run(AV, 'fc', { ...ENV, CRON_SECRET: '' }, { 'x-cron-secret': '' })).status, 403, 'κενό μυστικό δεν ανοίγει την πόρτα');
  assert.equal((await V.handle(new Request('https://f/vf-collect?task=fc'), ENV, w.F)).status, 405);
  assert.equal((await w.run(AV, 'x')).status, 400);
  const off = await w.run(AV + 20 * 60e3, 'fc', { ...ENV, VF_OFF: '1' }); assert.deepEqual(off.j, { ok: true, off: true }); assert.equal(w.calls.length, 0);
});

test('νέο run: περιμένει 10′ μετά τη διαθεσιμότητα, γράφεται ΜΙΑ φορά, με runUTC / availableUTC / retrievedUTC', async () => {
  const w = world({ only: ['ecmwf_ifs'] });
  let r = await w.run(AV + 9 * 60e3); assert.equal(r.j.models.ecmwf_ifs, 'wait'); assert.equal(w.fcCalls().length, 0); assert.equal(w.runs.length, 0);
  const t = AV + 11 * 60e3; r = await w.run(t); assert.equal(r.j.models.ecmwf_ifs, 'ok 25/25'); assert.equal(w.fcCalls().length, 1);
  assert.equal(w.runs.length, 1); const R = w.runs[0];
  assert.equal(R.run_utc, '2026-12-20T06:00:00.000Z'); assert.equal(R.available_utc, new Date(AV).toISOString()); assert.equal(R.retrieved_utc, new Date(t).toISOString()); assert.equal(R.status, 'ok'); assert.equal(R.n_points, 25);
  assert.equal(w.points.length, 25); assert.equal(w.models.length, 8);
  r = await w.run(t + 15 * 60e3); assert.equal(r.j.models.ecmwf_ifs, 'have'); assert.equal(w.fcCalls().length, 1, 'το ίδιο run δεν ξανακατεβαίνει'); assert.equal(w.runs.length, 1);
  w.meta.ecmwf_ifs = { run: RUN + 6 * H, av: AV + 6 * H, res: 3600 };
  r = await w.run(AV + 6 * H + 11 * 60e3); assert.equal(r.j.models.ecmwf_ifs, 'ok 25/25'); assert.equal(w.runs.length, 2, 'το επόμενο run γράφεται χωριστά');
});

test('σειρά τιμών: μόνο από την ώρα του run και μετά, στο εγγενές βήμα, κλιμακωμένη· τιμή που λείπει = null, ποτέ 0', async () => {
  const w = world({ only: ['ecmwf_ifs', 'ecmwf_ifs025', 'ecmwf_aifs025_single'] }); w.nullVar.wind_gusts_10m = 3;   /* λείπει η ριπή 3 ώρες μετά το «τώρα» */
  const now = AV + 11 * 60e3; await w.run(now);
  const a = fcOf(w, 'ecmwf_ifs', 1, 1); assert.equal(a.t0, '2026-12-20T06:00:00.000Z'); assert.equal(a.step_min, 60); assert.equal(a.vals.length, 169, 'run + 168 ώρες');
  /* το ψεύτικο API δίνει 5 + 0,1×(ώρες από το τώρα) kn· «τώρα» = 12:00, run = 06:00 → −6 ώρες → 4,4 kn → 44 */
  assert.equal(a.vals[0], 44); assert.equal(a.vals[6], 50); assert.ok(a.vals.every(x => x == null || Number.isInteger(x)));
  const g = fcOf(w, 'ecmwf_ifs', 1, 3); assert.equal(g.vals[9], null, 'η ώρα που λείπει μένει null'); assert.ok(g.vals[8] > 0 && g.vals[10] > 0); assert.ok(!g.vals.includes(0));
  const b = fcOf(w, 'ecmwf_ifs025', 1, 1); assert.equal(b.step_min, 180); assert.equal(b.vals.length, 57); assert.equal(b.vals[1], 47, 'κάθε 3 ώρες από την ώρα του run');
  const c = fcOf(w, 'ecmwf_aifs025_single', 1, 1); assert.equal(c.step_min, 360); assert.equal(c.vals.length, 29);
  assert.equal(fcOf(w, 'ecmwf_ifs', 1, 2).vals[0], 200, 'η διεύθυνση σε μοίρες'); assert.equal(fcOf(w, 'ecmwf_ifs', 1, 4).vals[0], 44);
});

test('μεταβλητή χωρίς καμία τιμή (ριπές στο AIFS, swell στο ECMWF WAM) δεν γράφεται ως μηδενικά', async () => {
  const w = world({ only: ['ecmwf_wam'] }); for (const n of ['swell_wave_height', 'swell_wave_direction', 'swell_wave_period', 'wind_wave_height', 'wind_wave_direction', 'wind_wave_period']) w.nullVar[n] = 'all';
  const r = await w.run(AV + 11 * 60e3); assert.equal(r.j.models.ecmwf_wam, 'ok 9/9', 'κύμα μόνο στα 9 σημεία θάλασσας');
  assert.ok(fcOf(w, 'ecmwf_wam', 31, 10)); assert.equal(fcOf(w, 'ecmwf_wam', 31, 16), undefined); assert.equal(fcOf(w, 'ecmwf_wam', 1, 10), undefined, 'όχι κύμα σε σταθμό ξηράς');
  assert.equal(fcOf(w, 'ecmwf_wam', 31, 10).vals[0], Math.round((5 - 0.6) * 100), 'ύψος σε cm');
  assert.equal(V.scale(0, 10), 0); assert.equal(V.scale(null, 10), null); assert.equal(V.scale(undefined, 10), null); assert.equal(V.scale(NaN, 10), null); assert.equal(V.scale('5', 10), null); assert.equal(V.scale(99999, 10), null);
});

test('μερική αποτυχία: γράφεται «partial», ξαναδοκιμάζεται και συμπληρώνεται χωρίς διπλές γραμμές· έως 6 προσπάθειες', async () => {
  const w = world({ only: ['gfs_seamless'] }); w.drop.add(3); w.drop.add(7);
  let now = AV + 11 * 60e3, r = await w.run(now); assert.equal(r.j.models.gfs_seamless, 'partial 23/25'); assert.equal(w.runs[0].status, 'partial'); assert.equal(w.runs[0].info.tries, 1);
  const n1 = w.fc.size; assert.equal(n1, 23 * 4);
  w.drop.clear(); r = await w.run(now += 15 * 60e3); assert.equal(r.j.models.gfs_seamless, 'ok 25/25'); assert.equal(w.runs.length, 1); assert.equal(w.runs[0].status, 'ok'); assert.equal(w.fc.size, 25 * 4);
  const w2 = world({ only: ['gfs_seamless'] }); w2.fcStatus = 500; now = AV + 11 * 60e3;
  for (let i = 0; i < 8; i++) await w2.run(now + i * 15 * 60e3);
  assert.equal(w2.runs.length, 1); assert.equal(w2.runs[0].status, 'failed'); assert.equal(w2.runs[0].info.tries, V.MAX_TRIES); assert.equal(w2.fcCalls().length, V.MAX_TRIES, 'σταματά μετά από 6 προσπάθειες'); assert.equal(w2.fc.size, 0);
});

test('αν η ώρα του run δεν υπάρχει στην απάντηση, δεν γράφεται τίποτα ως «ok» (καμία σειρά με λάθος αφετηρία)', () => {
  const m = V.MODELS[1], h = { time: ['2026-12-20T07:00', '2026-12-20T08:00'] }; h['wind_speed_10m_' + m.code] = [5, 6];
  assert.equal(V.rowsFor(m, V.POINTS[0], { hourly: h }, RUN, 1), null); assert.equal(V.rowsFor(m, V.POINTS[0], {}, RUN, 1), null); assert.equal(V.rowsFor(m, V.POINTS[0], null, RUN, 1), null);
});

test('φρένο χώρου: με βάση ≥ 350 MB δεν κατεβάζει ούτε γράφει νέες προγνώσεις', async () => {
  const w = world({ only: ['ecmwf_ifs'] }); w.dbMb = 351;
  const r = await w.run(AV + 11 * 60e3); assert.equal(r.j.models.ecmwf_ifs, 'db full'); assert.equal(r.j.stopped, true); assert.equal(w.fcCalls().length, 0); assert.equal(w.runs.length, 0);
  assert.equal(V.DB_STOP_MB, 350);
});

test('κλειδί Open-Meteo: με OM_KEY πάει στο customer-*, χωρίς κλειδί στο δωρεάν· το κλειδί δεν γράφεται πουθενά', async () => {
  const w = world({ only: ['ecmwf_ifs', 'meteofrance_wave'] }); const r = await w.run(AV + 6 * H, 'fc', { ...ENV, OM_KEY: 'SECRETKEY' });
  const om = w.calls.filter(u => u.includes('open-meteo.com')); assert.ok(om.length >= 10); assert.ok(om.every(u => /^https:\/\/customer-(api|marine-api)\.open-meteo\.com\//.test(u) && u.endsWith('apikey=SECRETKEY')));
  assert.ok(!JSON.stringify([r.j, w.runs, [...w.fc.values()]]).includes('SECRETKEY'));
  const w2 = world({ only: ['ecmwf_ifs', 'meteofrance_wave'] }); await w2.run(AV + 6 * H);
  const om2 = w2.calls.filter(u => u.includes('open-meteo.com')); assert.ok(om2.every(u => /^https:\/\/(api|marine-api)\.open-meteo\.com\//.test(u) && !u.includes('apikey')));
  assert.ok(om2.some(u => u.startsWith('https://marine-api.open-meteo.com/v1/marine?')) && om2.some(u => u.includes('/data/meteofrance_wave/static/meta.json')));
  const fu = w2.fcCalls().find(u => u.includes('/v1/forecast')); assert.match(fu, /wind_speed_unit=kn/); assert.match(fu, /timezone=UTC/); assert.match(fu, /models=ecmwf_ifs(&|$)/); assert.ok(!fu.includes('alkyonfishing.com/wx'), 'όχι μέσω του Worker wx');
  assert.equal(new URL(fu).searchParams.get('latitude').split(',')[12], '34.8735', 'ακριβής θέση σταθμού, χωρίς στρογγύλεμα');
});

test('ένα μοντέλο που αποτυγχάνει δεν σταματά τα υπόλοιπα', async () => {
  const w = world({ only: ['ecmwf_ifs', 'icon_seamless'] }), F0 = w.F;
  w.F = async (u, o) => { if (String(u).includes('/data/ecmwf_ifs/static')) throw new Error('net'); return F0(u, o); };
  const r = await w.run(AV + 11 * 60e3); assert.match(r.j.models.ecmwf_ifs, /^error/); assert.equal(r.j.models.icon_seamless, 'ok 25/25'); assert.equal(r.status, 200);
  assert.equal(fcOf(w, 'icon_seamless', 1, 1).vals.length, 121, 'ICON-EU: 120 ώρες');
});

test('μετρήσεις σταθμών: μόνο Κύπρος, kn×10 / hPa×10, χωρίς ταχύτητα δεν γράφεται, η ίδια μέτρηση μία φορά', async () => {
  const w = world(), now = Date.parse('2026-12-20T13:22:00Z');
  w.obsList = [
    { id: 'LCLK', name: 'Larnaca', lat: 34.875, lon: 33.625, t: '2026-12-20T13:00:00.000Z', dir: 60, spd: 8, gust: 17, pres: 1026.2, src: 'METAR' },
    { id: 'LCLK', name: 'Lclk', lat: 34.873, lon: 33.617, t: '2026-12-20T13:10:00.000Z', dir: 55, spd: 7.4, gust: null, pres: 1026, src: 'DoM' },
    { id: 'CAVO_GRECO', name: 'Cavo Greco', lat: 34.971, lon: 34.07, t: '2026-12-20T13:10:00.000Z', dir: null, spd: 0, gust: null, pres: null, src: 'DoM' },
    { id: 'LGAV', name: 'Athens', lat: 37.9, lon: 23.9, t: '2026-12-20T13:20:00.000Z', dir: 10, spd: 5, gust: null, pres: 1020, src: 'METAR' },
    { id: 'ZYGI', name: 'Zygi', lat: 34.74, lon: 33.33, t: '2026-12-19T01:00:00.000Z', dir: 1, spd: 1, gust: null, pres: null, src: 'DoM' },
    { id: 'POLIS', name: 'Polis', lat: 35.04, lon: 32.43, t: 'bad', dir: 1, spd: 1, src: 'DoM' },
  ];
  let r = await w.run(now, 'obs'); assert.equal(r.j.n, 3); assert.equal(w.obs.size, 3);
  const a = w.obs.get('LCLK|2026-12-20T13:00:00.000Z|METAR'); assert.deepEqual([a.ws, a.wd, a.wg, a.pres], [80, 60, 170, 10262]);
  const b = w.obs.get('LCLK|2026-12-20T13:10:00.000Z|DoM'); assert.deepEqual([b.ws, b.wg], [74, null], 'το ΤΜ δεν δίνει ριπές → null');
  const c = w.obs.get('CAVO_GRECO|2026-12-20T13:10:00.000Z|DoM'); assert.equal(c.ws, 0, 'πραγματική άπνοια = 0'); assert.equal(c.wd, null); assert.equal(c.pres, null);
  assert.equal(w.stations.size, 3); assert.ok(![...w.obs.keys()].some(k => k.startsWith('LGAV') || k.startsWith('ZYGI') || k.startsWith('POLIS')));
  w.obsList[0].spd = 99; r = await w.run(now + 10 * 60e3, 'obs'); assert.equal(w.obs.size, 3); assert.equal(w.obs.get('LCLK|2026-12-20T13:00:00.000Z|METAR').ws, 80, 'δεν ξαναγράφεται');
  w.obsStatus = 502; r = await w.run(now, 'obs'); assert.equal(r.status, 200); assert.equal(r.j.error, 'obs 502');
  assert.ok(V.isCy({ id: 'LCRA', src: 'METAR' }) && V.isCy({ id: 'TEPAK', src: 'DoM' }) && !V.isCy({ id: 'LTAI', src: 'METAR' }) && !V.isCy(null));
});

test('το αρχείο έχει σωστό αποτύπωμα build (?build=1), δεν αγγίζει το quick-processor και τα SQL είναι χωριστά', async () => {
  const fp = execFileSync('python3', ['tools/edge-build.py', 'vf-collect-index.ts'], { cwd: ROOT }).toString().trim(); assert.match(fp, /^[0-9a-f]{12}$/);
  const r = await V.handle(new Request('https://f/vf-collect?build=1'), ENV, async () => { throw new Error('no net'); }); assert.equal((await r.json()).build, fp);
  assert.ok(!/quick-processor|safety_trips|notify\(/.test(SRC.replace(/\/\*[\s\S]*?\*\//g, '')));
  const S = f => fs.readFileSync(path.join(ROOT, 'sql', f), 'utf8');
  assert.ok(!/cron\.schedule/.test(S('2026-12-20-wave-verif.sql')), 'το migration δεν ξεκινά jobs');
  const C = S('2026-12-20-wave-verif-cron.sql'); assert.equal((C.match(/cron\.schedule\(/g) || []).length, 3); assert.match(C, /vault\.decrypted_secrets where name = 'cron_secret'/); assert.ok(!/x-cron-secret',\s*'[0-9a-f]{8,}/.test(C), 'κανένα μυστικό γραμμένο καθαρό');
  assert.match(S('2026-12-20-wave-verif-rollback.sql'), /cron\.unschedule/);
});

test('edge-deploy.yml: το vf-collect ανεβαίνει μόνο όταν επιλεγεί ρητά· το «both» μένει quick-processor + watch (δηλωμένη αλλαγή workflow, Dinos 20/12 15:47)', () => {
  const w = fs.readFileSync(path.join(ROOT, '.github/workflows/edge-deploy.yml'), 'utf8');
  assert.match(w, /options: \[quick-processor, watch, both, vf-collect\]/); assert.match(w, /default: quick-processor/);
  assert.match(w, /\[ "\$T" = vf-collect \] && dep vf-collect vf-collect-index\.ts/); assert.match(w, /\[ "\$T" = vf-collect \] && chk vf-collect vf-collect-index\.ts/);
  assert.match(w, /\[ "\$T" = quick-processor -o "\$T" = both \] && dep quick-processor quick-processor-index\.ts/); assert.match(w, /\[ "\$T" = watch -o "\$T" = both \] && dep watch watch-edge-index\.ts/);
  assert.ok(!/both \] && dep vf-collect/.test(w)); assert.match(w, /^on:\n  workflow_dispatch:/m); assert.doesNotMatch(w, /^\s+push:/m);
});
