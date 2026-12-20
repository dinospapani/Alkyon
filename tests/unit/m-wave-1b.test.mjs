/* m-wave-1b (Κύμα · Φάση 1Β): συλλέκτης επαλήθευσης προγνώσεων «vf-collect», έκδοση vf5.
   vf5 = διορθώσεις από τον 4ο έλεγχο του ChatGPT στο 0c46a82 (Dinos 20/12/2026 17:14 «Προχώρα παρακάτω»). Κάθε test με [4:…] αποτυγχάνει στο 0c46a82.
   vf4 = διορθώσεις από τον 3ο έλεγχο του ChatGPT στο 35d343d (Dinos 20/12/2026 16:59 «εγκρίνω»). Κάθε test με [3:…] αποτυγχάνει στο 35d343d.
   vf3 = διορθώσεις από τον 2ο έλεγχο του ChatGPT στο 50d3cfd (Dinos 20/12/2026 16:28 «Ναι»). Κάθε test με [2:…] αποτυγχάνει στο 50d3cfd.
   vf2 = διορθώσεις από τον έλεγχο του ChatGPT στο 84781a5 (Dinos 20/12/2026 16:05 «Εγκρίνω»). Κάθε test με [P0.x]/[P1.x]/[P2] αποτυγχάνει στο 84781a5.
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

const H = 3600e3, RUN = Date.parse('2026-12-20T06:00:00Z'), AV = RUN + 6 * H + 8 * 60e3, T1 = AV + 11 * 60e3;   /* διαθέσιμο 12:08, πρώτη λήψη 12:19 */
const ENV = { SUPABASE_URL: 'https://x.supabase.co', SERVICE_KEY: 'svc', CRON_SECRET: 'cs' };
const res = (o, st = 200) => new Response(o == null ? '' : typeof o === 'string' ? o : JSON.stringify(o), { status: st });
const hourIso = ms => new Date(ms).toISOString().slice(0, 16);
const M = c => V.MODELS.find(m => m.code === c);
const NAT = { ecmwf_ifs025: 10800, ecmwf_aifs025_single: 21600, meteofrance_wave: 10800, ecmwf_wam025: 10800 };

/* Ψεύτικος κόσμος. Το Single Runs «ξέρει» το run που του ζητάς· το Forecast API δίνει ό,τι λέει το w.apiRun (το run που πραγματικά έχει ο server). */
function world(o = {}) {
  const w = { runs: [], fc: new Map(), obs: new Map(), stations: new Map(), points: [], models: [], state: new Map(), calls: [], dbMb: 30, nextId: 1, only: o.only || null,
    meta: Object.fromEntries(V.MODELS.filter(m => m.meta).map(m => [m.meta, { run: RUN, av: AV, end: RUN + 400 * H, res: NAT[m.code] || 3600 }])),
    fail: {}, drop: {}, nul: {}, units: {}, cut: null, gap: null, slow: 0, storeFail: 0, metar: [], metarStatus: 200, dom: '', domStatus: 200, order: null };
  const series = (md, q, t0, n, valOf) => {
    const lats = q.get('latitude').split(','), sel = q.get('cell_selection'), out = [];
    lats.forEach((la, p) => {
      if ((w.drop[md.code] || []).includes(sel + p)) { out.push({ error: true, ...(p ? { location_id: p } : {}) }); return; }
      let time = []; for (let i = 0; i < n; i++) time.push(t0 + i * H);
      if (w.gap != null) time = time.filter(t => t !== w.gap);
      const h = { time: time.map(hourIso) }, u = { time: 'iso8601' };
      for (const [, name, , unit] of V.VARS[md.kind]) { const k = name; u[k] = (w.units[name] || unit);
        h[k] = time.map(t => { const mode = (w.nul[md.code] || {})[name]; if (mode === 'all' || mode === sel || (typeof mode === 'number' && t === mode)) return null; if (w.cut != null && t > w.cut && (!w.cutOnly || w.cutOnly === md.code)) return null; return valOf(name, t, p, sel); }); }
      out.push({ latitude: +la + (sel === 'sea' ? -0.03 : 0.02), longitude: +q.get('longitude').split(',')[p] + 0.01, ...(p ? { location_id: p } : {}), hourly_units: u, hourly: h });
    });
    if (w.order === 'noid') { out.reverse(); out.forEach(x => { delete x.location_id; }); } else if (w.order) out.reverse().forEach((x, i) => { x.location_id = out.length - 1 - i; });
    return lats.length === 1 ? out[0] : out;
  };
  /* τιμή που «θυμάται» το run: 5 kn + 0,1×(ώρες από το run) + σημείο + 100×(αν είναι παλιό run) */
  const val = base => (name, t, p, sel) => name.includes('direction') ? 200 : name === 'pressure_msl' ? 1020 : 5 + (t - base) / H * 0.1 + p + (sel === 'sea' ? 2 : 0);
  w.F = async (url, opt = {}) => {
    url = String(url); const m = (opt.method || 'GET').toUpperCase(); w.calls.push(url);
    let x = /open-meteo\.com\/data\/([a-z0-9_]+)\/static\/meta\.json/.exec(url);
    if (x) { const md = V.MODELS.find(q => q.meta === x[1]); if (w.fail['meta:' + md.code]) return res({}, 503);
      if (w.only && !w.only.includes(md.code)) return res({ last_run_initialisation_time: (RUN - 200 * H) / 1000, last_run_availability_time: (RUN - 190 * H) / 1000 });
      const d = typeof w.meta[x[1]] === 'function' ? w.meta[x[1]]() : w.meta[x[1]];
      return res({ last_run_initialisation_time: d.run / 1000, last_run_availability_time: d.av / 1000, data_end_time: d.end / 1000, temporal_resolution_seconds: d.res }); }
    if (/single-runs-api\.open-meteo\.com\/v1\/forecast\?/.test(url)) { const q = new URL(url).searchParams, md = M(q.get('models')); if (w.fail['sr:' + md.code]) return res({ error: true }, w.fail['sr:' + md.code]);
      const run = Date.parse(q.get('run') + ':00Z'); return res(series(md, q, run, +q.get('forecast_hours'), val(run))); }
    if (/open-meteo\.com\/v1\/(forecast|marine)\?/.test(url)) { const q = new URL(url).searchParams, md = M(q.get('models')); if (w.fail['fc:' + md.code]) return res({ error: true }, w.fail['fc:' + md.code]);
      if (w.only && md.mode === 'product' && !w.only.includes(md.code)) return res({ error: true }, 500);
      const past = +q.get('past_hours'), fut = +q.get('forecast_hours'), now0 = Math.floor(w.now / H) * H; return res(series(md, q, now0 - past * H, past + fut, val(w.apiRun != null ? w.apiRun : RUN))); }
    if (url.includes('aviationweather.gov')) return res(w.metar, w.metarStatus);
    if (url.includes('dom.org.cy')) return res(w.dom, w.domStatus);
    const pq = url.split('/rest/v1/')[1]; assert.ok(pq, 'unexpected url ' + url.replace(/apikey=[^&]+/, 'apikey=…')); assert.equal(opt.headers.apikey, 'svc');
    const tbl = pq.split('?')[0], body = opt.body ? JSON.parse(opt.body) : null;
    if (tbl === 'rpc/vf_db_mb') return res(w.dbMb);
    if (tbl === 'rpc/vf_store_run') { if (w.storeFail) { w.storeFail--; return res({ message: 'boom' }, 503); }   /* ίδια λογική με τη συνάρτηση SQL (ελέγχεται χωριστά στο tests/sql) */
      const p = body.p; let r = w.runs.find(z => z.model_id === p.model_id && z.run_utc === p.run_utc);
      if (!r) { r = { id: w.nextId++, model_id: p.model_id, run_utc: p.run_utc, available_utc: p.available_utc, first_attempt_utc: p.attempt_utc, collector: p.collector, data_end_utc: p.data_end_utc, info: {} }; w.runs.push(r); }
      r.last_attempt_utc = p.attempt_utc; const keep = { ...r.info }; delete keep.err; delete keep.miss; r.info = { ...keep, ...p.info, nocover: p.nocover || [] }; let ins = 0;
      for (const row of p.rows) { assert.ok(row.n_valid > 0 && row.n_exp >= row.n_valid && row.cell_lat != null && row.cell_lon != null, 'σειρά χωρίς πληρότητα ή κελί'); assert.equal(row.n_valid, row.vals.filter(z => z != null).length, 'n_valid = πραγματικές τιμές'); assert.ok(row.n_exp >= row.vals.length);
        const k = r.id + '|' + row.point_id + '|' + row.var, old = [...w.fc.values()].filter(z => z.k === k);   /* νέα έκδοση μόνο αν είναι πληρέστερη από κάθε αποθηκευμένη */
        if (!old.length || row.n_valid > Math.max(...old.map(z => z.n_valid)) || row.vals.some((x, i) => x != null && old.every(z => z.vals[i] == null))) { w.fc.set(k + '|' + (old.length + 1), { run_id: r.id, k, ver: old.length + 1, ...row }); ins++; } }
      const mine = [...w.fc.values()].filter(z => z.run_id === r.id), full = new Set(mine.filter(z => z.var === p.req_var && z.n_valid * 10 >= z.n_exp * 9).map(z => z.point_id)), anyReq = new Set(mine.filter(z => z.var === p.req_var).map(z => z.point_id));
      const n = full.size, nc = [...new Set(p.nocover || [])].filter(id => !anyReq.has(id)).length, apis = new Set(mine.map(z => z.api));
      r.ident = !mine.length ? null : p.product ? 'product' : apis.size > 1 ? 'mixed' : apis.has('s') ? 'exact' : 'estimated'; r.retrieved_utc = mine.length ? mine.map(z => z.retrieved_utc).sort()[0] : null;
      r.n_points = n; r.status = n > 0 && n + nc >= p.expected ? 'ok' : n > 0 ? 'partial' : 'failed'; return res({ id: r.id, status: r.status, n, nocover: nc, inserted: ins, ident: r.ident }); }
    if (tbl === 'rpc/vf_store_obs') { let ins = 0, cor = 0; const locs = {}, moved = []; w.obsCalls = (w.obsCalls || 0) + 1;   /* ίδια λογική με τη συνάρτηση SQL: πρώτα η θέση, μετά οι μετρήσεις */
      for (const s of body.p.stations || []) { const k = s.code + '|' + s.src; if (k in locs) continue; const vs = w.stations.get(k) || []; let v = vs.find(z => Math.abs(z.lat - s.lat) <= 0.003 && Math.abs(z.lon - s.lon) <= 0.003);
        if (!v) { v = { ...s, loc: vs.length + 1 }; vs.push(v); w.stations.set(k, vs); } locs[k] = v.loc; if (v.loc > 1) moved.push(k); }
      for (const r0 of body.p.rows) { const r = { ...r0, loc: locs[r0.station + '|' + r0.src] ?? null }, k = r.station + '|' + r.t + '|' + r.src + '|' + r.sensor, o = w.obs.get(k);
        if (!o) { w.obs.set(k, { ...r }); ins++; } else if (r.is_cor && !o.is_cor) { w.obs.set(k, { ...r, loc: r.loc ?? o.loc, retrieved_utc: o.retrieved_utc, updated_utc: r.retrieved_utc }); cor++; } } return res({ inserted: ins, corrected: cor, moved }); }
    if (tbl === 'vf_runs' && m === 'GET') return res(w.runs.map(r => ({ id: r.id, model_id: r.model_id, run_utc: r.run_utc, status: r.status, info: r.info })));
    if (tbl === 'vf_points' && m === 'GET') return res(w.points.map(p => ({ id: p.id, lat: p.lat, lon: p.lon })));
    if (tbl === 'vf_points') { w.points = body; return res(null, 201); }
    if (tbl === 'vf_models') { w.models = body; return res(null, 201); }
    if (tbl === 'job_state') { w.state.set(body.name, body); return res(null, 201); }
    throw new Error('unexpected db ' + m + ' ' + tbl);
  };
  w.fcCalls = c => w.calls.filter(u => /\/v1\/(forecast|marine)\?/.test(u) && !u.includes('single-runs-api') && (!c || u.includes('models=' + c + '&') || u.endsWith('models=' + c) || new URL(u).searchParams.get('models') === c));
  w.run = async (now, task = 'fc', env = ENV, hdr = { 'x-cron-secret': 'cs' }) => { w.now = now; const r = await V.handle(new Request('https://f/vf-collect?task=' + task, { method: 'POST', headers: hdr }), env, w.F, now); return { status: r.status, j: await r.json() }; };
  return w;
}
const runOf = (w, code, runMs = RUN) => w.runs.find(z => z.model_id === M(code).id && Date.parse(z.run_utc) === runMs);
/* η τελευταία (πληρέστερη) έκδοση της σειράς· με ver → η συγκεκριμένη */
const fcOf = (w, code, pt, v, runMs = RUN, ver) => { const r = runOf(w, code, runMs); if (!r) return undefined; const a = [...w.fc.values()].filter(z => z.k === r.id + '|' + pt + '|' + v); return ver ? a.find(z => z.ver === ver) : a[a.length - 1]; };
const NS = V.POINTS.filter(p => p.kind === 'station').length, NSEA = V.POINTS.filter(p => p.kind === 'sea').length, NP = V.POINTS.length;

test('σημεία και μοντέλα: 16 σταθμοί + 10 θάλασσας (μαζί ο κυματογράφος HydrOTEC), 11 μοντέλα σε 3 τρόπους, ≤ 10 μεταβλητές ανά κλήση', () => {
  assert.equal(NS, 16); assert.equal(NSEA, 10); assert.equal(new Set(V.POINTS.map(p => p.id)).size, NP); assert.equal(new Set(V.POINTS.map(p => p.code)).size, NP);
  for (const p of V.POINTS) { assert.ok(p.lat > 34.5 && p.lat < 35.3 && p.lon > 32.2 && p.lon < 34.2, p.code); if (p.kind === 'station') assert.ok(p.station, p.code); }
  const hy = V.POINTS.find(p => p.code === 'SEA_HYDROTEC'); assert.deepEqual([hy.lat, hy.lon, hy.kind], [34.9761, 33.9396, 'sea']);
  assert.equal(V.MODELS.length, 11); assert.equal(new Set(V.MODELS.map(m => m.id)).size, 11);
  assert.deepEqual(V.MODELS.filter(m => m.mode === 'run').map(m => m.code).sort(), ['ecmwf_aifs025_single', 'ecmwf_ifs', 'ecmwf_ifs025', 'gfs_global', 'icon_eu', 'icon_global']);
  assert.deepEqual(V.MODELS.filter(m => m.mode === 'product').map(m => m.code).sort(), ['gfs_seamless', 'icon_seamless'], '[P0.2] τα seamless είναι «προϊόν», όχι run');
  assert.deepEqual(V.MODELS.filter(m => m.mode === 'est').map(m => m.kind), ['wave', 'wave', 'wave']); assert.ok(V.MODELS.filter(m => m.mode !== 'product').every(m => m.meta));
  assert.ok(V.VARS.wind.length <= 10 && V.VARS.wave.length <= 10); assert.equal(V.expected(M('ecmwf_ifs')), NP); assert.equal(V.expected(M('ecmwf_wam')), NSEA);
});

test('χωρίς το μυστικό του cron → 403· λάθος μέθοδος → 405· άγνωστο task → 400· VF_OFF=1 → δεν κάνει τίποτα', async () => {
  const w = world();
  assert.equal((await w.run(T1, 'fc', ENV, {})).status, 403); assert.equal((await w.run(T1, 'fc', ENV, { 'x-cron-secret': 'no' })).status, 403);
  assert.equal((await w.run(T1, 'fc', { ...ENV, CRON_SECRET: '' }, { 'x-cron-secret': '' })).status, 403);
  assert.equal((await V.handle(new Request('https://f/vf-collect?task=fc'), ENV, w.F)).status, 405); assert.equal((await w.run(T1, 'x')).status, 400);
  assert.deepEqual((await w.run(T1, 'fc', { ...ENV, VF_OFF: '1' })).j, { ok: true, off: true }); assert.equal(w.calls.length, 0);
});

test('[P0.1] άνεμος: Single Runs με ρητό run= (ταυτότητα exact)· αν ο server του Forecast API έχει ακόμη το παλιό run, δεν μας επηρεάζει', async () => {
  const w = world({ only: ['ecmwf_ifs'] }); w.apiRun = RUN - 6 * H;   /* το κανονικό API «μένει πίσω» */
  let r = await w.run(AV + 9 * 60e3); assert.equal(r.j.models.ecmwf_ifs, 'wait'); assert.equal(w.runs.filter(z => z.model_id === 2).length, 0);
  r = await w.run(T1); assert.equal(r.j.models.ecmwf_ifs, `ok ${NP}/${NP} exact`);
  const sr = w.calls.filter(u => u.includes('single-runs-api') && u.includes('models=ecmwf_ifs&')); assert.equal(sr.length, 2, 'μία κλήση για σταθμούς, μία για θάλασσα');
  assert.ok(sr.every(u => u.includes('&run=2026-12-20T06:00') && u.includes('forecast_hours=169'))); assert.equal(w.fcCalls('ecmwf_ifs').length, 0, 'όχι Forecast API για μοντέλο ανέμου');
  const R = runOf(w, 'ecmwf_ifs'); assert.equal(R.ident, 'exact'); assert.equal(R.collector, 'vf5'); assert.equal(R.available_utc, new Date(AV).toISOString());
  const a = fcOf(w, 'ecmwf_ifs', 1, 1); assert.equal(a.api, 's'); assert.equal(a.vals[0], 50, 'τιμή του run 06:00 (5,0 kn), όχι του παλιού'); assert.equal(a.vals.length, 169);
  r = await w.run(T1 + 15 * 60e3); assert.equal(r.j.models.ecmwf_ifs, 'have'); assert.equal(w.calls.filter(u => u.includes('single-runs-api') && u.includes('models=ecmwf_ifs&')).length, 2, 'το ίδιο run δεν ξανακατεβαίνει');
});

test('[P0.1] metadata με διαθεσιμότητα ΠΡΙΝ από το run απορρίπτεται· [P1.2] η ώρα λήψης είναι όταν τελείωσε η λήψη, όχι η αρχή του task', async () => {
  const w = world({ only: ['ecmwf_ifs'] }); w.meta.ecmwf_ifs = { run: RUN, av: RUN - H, end: RUN + 200 * H, res: 3600 };
  let r = await w.run(T1); assert.equal(r.j.models.ecmwf_ifs, 'meta bad'); assert.equal(runOf(w, 'ecmwf_ifs'), undefined);
  const w2 = world({ only: ['ecmwf_ifs'] }), F0 = w2.F; w2.F = async (u, o) => { if (String(u).includes('single-runs-api')) await new Promise(z => setTimeout(z, 30)); return F0(u, o); };
  await w2.run(T1); const R = runOf(w2, 'ecmwf_ifs'), a = fcOf(w2, 'ecmwf_ifs', 1, 1), b = fcOf(w2, 'ecmwf_ifs', 31, 1);
  assert.ok(Date.parse(a.retrieved_utc) >= T1 + 25, 'μετά την πρώτη λήψη'); assert.ok(Date.parse(b.retrieved_utc) >= Date.parse(a.retrieved_utc) + 25, 'η δεύτερη ομάδα έχει τη δική της ώρα'); assert.equal(R.retrieved_utc, a.retrieved_utc, 'η κεφαλίδα κρατά την ώρα της πρώτης αποθηκευμένης σειράς');
});

test('[P0.1][2:P0.2] κύμα (χωρίς Single Runs): metadata πριν και μετά· αν άλλαξε το run στο μεταξύ, η λήψη πετιέται· το data_end_time είναι αποκλειστικό όριο· ταυτότητα estimated', async () => {
  const w = world({ only: ['ecmwf_wam'] }); let n = 0; const m0 = { run: RUN, av: AV, end: RUN + 400 * H, res: 3600 }; w.meta.ecmwf_wam = () => (++n >= 2 ? { ...m0, run: RUN + 6 * H, av: AV + 6 * H } : m0);
  let r = await w.run(T1); assert.equal(r.j.models.ecmwf_wam, 'changed'); assert.equal(runOf(w, 'ecmwf_wam'), undefined, 'τίποτα δεν γράφτηκε με λάθος ταυτότητα');
  const w2 = world({ only: ['meteofrance_wave'] }); w2.meta.meteofrance_wave = { run: RUN, av: AV, end: RUN + 30 * H, res: 10800 };
  r = await w2.run(T1); assert.equal(r.j.models.meteofrance_wave, `ok ${NSEA}/${NSEA} estimated`); const R = runOf(w2, 'meteofrance_wave'); assert.equal(R.ident, 'estimated'); assert.equal(R.data_end_utc, new Date(RUN + 30 * H).toISOString());
  const a = fcOf(w2, 'meteofrance_wave', 31, 10); assert.equal(a.api, 'f'); assert.equal(a.step_min, 180); assert.equal(a.vals.length, 10, '[2:P0.2] data_end_time αποκλειστικό: ώρες 0…27, ΟΧΙ η 30ή (ανήκει σε προηγούμενο run)'); assert.equal(a.n_exp, 10);
  assert.equal(fcOf(w2, 'meteofrance_wave', 1, 10), undefined, 'όχι κύμα σε σταθμό ξηράς'); assert.equal(w2.calls.filter(u => u.includes('/data/meteofrance_wave/')).length, 2);
});

test('[P0.2] icon_eu: γράφεται μόνο όσο φτάνει το run (π.χ. 30 h στο run των 09:00)· τα seamless γράφονται ως στιγμιότυπο προϊόντος ανά 3 ώρες', async () => {
  const w = world({ only: ['icon_eu', 'icon_seamless'] }); const R9 = RUN + 3 * H; w.meta.dwd_icon_eu = { run: R9, av: R9 + 3 * H, end: R9 + 31 * H, res: 3600 }; w.cut = R9 + 30 * H; w.cutOnly = 'icon_eu';
  const now = R9 + 3 * H + 11 * 60e3; let r = await w.run(now); assert.equal(r.j.models.icon_eu, `ok ${NP}/${NP} exact`);
  const a = fcOf(w, 'icon_eu', 1, 1, R9); assert.equal(a.vals.length, 31, '31 τιμές = +30 h· όχι 120 h με ταυτότητα αυτού του run'); assert.ok(!a.vals.includes(null));
  const slot = Math.floor(now / (3 * H)) * 3 * H; assert.equal(r.j.models.icon_seamless, `ok ${NP}/${NP} product`); const P = runOf(w, 'icon_seamless', slot);
  assert.equal(P.ident, 'product'); assert.equal(P.available_utc, null); assert.equal(fcOf(w, 'icon_seamless', 1, 1, slot).t0, new Date(slot).toISOString()); assert.equal(fcOf(w, 'icon_seamless', 1, 1, slot).api, 'f');
  r = await w.run(now + 15 * 60e3); assert.equal(r.j.models.icon_seamless, 'have'); r = await w.run(slot + 3 * H + 60e3); assert.equal(r.j.models.icon_seamless, `ok ${NP}/${NP} product`, 'νέο στιγμιότυπο στο επόμενο τρίωρο');
});

test('[P0.3] αν αποτύχει η εγγραφή, ΔΕΝ μένει «ok» χωρίς σειρές: μία συναλλαγή, και την επόμενη φορά ξαναδοκιμάζει', async () => {
  const w = world({ only: ['ecmwf_ifs'] }); w.storeFail = 1;
  let r = await w.run(T1); assert.match(r.j.models.ecmwf_ifs, /^error db 503/); assert.equal(runOf(w, 'ecmwf_ifs'), undefined); assert.equal(w.fc.size, 0);
  assert.equal(w.state.get('vf-fc').last_ok, undefined, 'η εκτέλεση καταγράφεται ως αποτυχημένη');
  r = await w.run(T1 + 15 * 60e3); assert.equal(r.j.models.ecmwf_ifs, `ok ${NP}/${NP} exact`); assert.equal(w.fc.size, NP * 4);
  assert.ok(!/vf_runs\?on_conflict|vf_fc\?on_conflict/.test(SRC), 'ο συλλέκτης δεν γράφει πια κεφαλίδα και σειρές σε χωριστά βήματα');
  assert.match(fs.readFileSync(path.join(ROOT, 'sql/2026-12-20-wave-verif.sql'), 'utf8'), /create or replace function public\.vf_store_run\(p jsonb\)[\s\S]*insert into public\.vf_runs[\s\S]*insert into public\.vf_fc[\s\S]*update public\.vf_runs set n_points/);
});

test('[P0.4] μοντέλο ανέμου χωρίς ταχύτητα δεν είναι πλήρες (μόνο πίεση → failed και ξαναδοκιμάζει)· το AIFS χωρίς ριπές είναι πλήρες', async () => {
  const w = world({ only: ['ecmwf_ifs', 'ecmwf_aifs025_single'] }); w.nul.ecmwf_ifs = { wind_speed_10m: 'all', wind_direction_10m: 'all', wind_gusts_10m: 'all' }; w.nul.ecmwf_aifs025_single = { wind_gusts_10m: 'all' };
  let r = await w.run(T1); assert.equal(r.j.models.ecmwf_ifs, `failed 0/${NP} exact`); assert.equal(runOf(w, 'ecmwf_ifs').status, 'failed'); assert.ok(fcOf(w, 'ecmwf_ifs', 1, 4), 'η πίεση γράφτηκε, αλλά δεν μετρά ως πρόγνωση ανέμου');
  assert.equal(r.j.models.ecmwf_aifs025_single, `ok ${NP}/${NP} exact`); assert.equal(fcOf(w, 'ecmwf_aifs025_single', 1, 3), undefined); assert.equal(fcOf(w, 'ecmwf_aifs025_single', 1, 1).step_min, 360);
  w.nul.ecmwf_ifs = {}; r = await w.run(T1 + 15 * 60e3); assert.equal(r.j.models.ecmwf_ifs, `ok ${NP}/${NP} exact`);
});

test('[P0.4][2:P0.3] «χωρίς κάλυψη» μετρά ως πλήρες ΜΟΝΟ για γνωστό ζεύγος μοντέλου–σημείου· προσωρινό κενό σε άλλο σημείο = ελλιπές και ξαναζητείται', async () => {
  const w = world({ only: ['ecmwf_wam025'] }); w.drop = {}; const F0 = w.F;
  w.F = async (u, o) => { const r = await F0(u, o); if (!/\/v1\/marine\?/.test(String(u))) return r; const j = await r.json(); for (const k of Object.keys(j[7].hourly)) if (k !== 'time') j[7].hourly[k] = j[7].hourly[k].map(() => null); return res(j); };
  let r = await w.run(T1); assert.equal(r.j.models.ecmwf_wam025, `ok ${NSEA - 1}/${NSEA} nocover 1 estimated`); assert.deepEqual(runOf(w, 'ecmwf_wam025').info.nocover, [38]); assert.deepEqual(V.NOCOVER, { ecmwf_wam025: [38, 39, 40] });
  r = await w.run(T1 + 15 * 60e3); assert.equal(r.j.models.ecmwf_wam025, 'have'); assert.equal(w.fcCalls('ecmwf_wam025').length, 1);
  /* ίδιο κενό σε σημείο που ΔΕΝ είναι στη λίστα (ecmwf_wam, σημείο 38) → partial, και στην επόμενη προσπάθεια έρχεται κανονικά */
  const w2 = world({ only: ['ecmwf_wam'] }), F2 = w2.F; let blank = true;
  w2.F = async (u, o) => { const q = await F2(u, o); if (!blank || !/\/v1\/marine\?/.test(String(u))) return q; const j = await q.json(); for (const x of j) for (const k of Object.keys(x.hourly)) if (k !== 'time') x.hourly[k] = x.hourly[k].map(() => null); return res(j); };
  r = await w2.run(T1); assert.equal(r.j.models.ecmwf_wam, `failed 0/${NSEA} none`, 'όλα τα σημεία θάλασσας κενά: ΔΕΝ είναι ok'); assert.equal(runOf(w2, 'ecmwf_wam').info.miss.length, NSEA); assert.match(runOf(w2, 'ecmwf_wam').info.miss[0], /^31:empty$/);
  blank = false; r = await w2.run(T1 + 15 * 60e3); assert.equal(r.j.models.ecmwf_wam, `ok ${NSEA}/${NSEA} estimated`, 'ξαναζητήθηκαν και ήρθαν και τα 10');
});

test('[P0.5] σταθμοί ξηράς με cell_selection=land, σημεία θάλασσας με sea, σε χωριστές κλήσεις· γράφεται το κελί που επέστρεψε το API', async () => {
  const w = world({ only: ['ecmwf_ifs', 'ecmwf_wam'] }); await w.run(T1);
  const sr = w.calls.filter(u => u.includes('single-runs-api')).map(u => new URL(u).searchParams);
  const land = sr.find(q => q.get('cell_selection') === 'land'), sea = sr.find(q => q.get('cell_selection') === 'sea');
  assert.equal(land.get('latitude').split(',').length, NS); assert.equal(sea.get('latitude').split(',').length, NSEA);
  assert.ok(!land.get('latitude').split(',').includes('34.7200'), 'το SEA_PAPHOS_W δεν μπαίνει σε αίτημα με κελί ξηράς'); assert.equal(sea.get('latitude').split(',')[0], '34.7200'); assert.equal(land.get('latitude').split(',')[12], '34.8735', 'ακριβής θέση σταθμού');
  const a = fcOf(w, 'ecmwf_ifs', 13, 1), b = fcOf(w, 'ecmwf_ifs', 31, 1); assert.deepEqual([a.cell_sel, a.cell_lat, a.cell_lon], ['land', 34.8935, 33.6273]); assert.deepEqual([b.cell_sel, b.cell_lat, b.cell_lon], ['sea', 34.69, 32.34]);
  assert.equal(new URL(w.fcCalls('ecmwf_wam')[0]).searchParams.get('cell_selection'), 'sea'); assert.equal(fcOf(w, 'ecmwf_wam', 40, 10).cell_sel, 'sea');
});

test('[P0.6] αν λείπει μία ώρα από την απάντηση, οι επόμενες τιμές ΔΕΝ μετατοπίζονται: null στη θέση της· διπλές/αταξινόμητες ώρες απορρίπτονται', () => {
  const m = M('ecmwf_ifs'), P = V.POINTS[0], u = { wind_speed_10m: 'kn' }, t = h => hourIso(RUN + h * H), O = (time, a, x = {}) => ({ latitude: P.lat + 0.02, longitude: P.lon + 0.01, hourly_units: u, hourly: { time, wind_speed_10m: a }, ...x });
  let q = V.rowsFor(m, P, O([t(0), t(2), t(3)], [5, 7, 8]), RUN, 1, RUN + 4 * H);
  assert.deepEqual(q.rows[0].vals, [50, null, 70, 80], 'η τιμή των 08:00 μένει στις 08:00'); assert.equal(q.has, true); assert.deepEqual([q.rows[0].n_valid, q.rows[0].n_exp], [3, 4]);
  assert.equal(V.rowsFor(m, P, O([t(0), t(1), t(1)], [5, 6, 7]), RUN, 1).bad, 'time'); assert.equal(V.rowsFor(m, P, O([t(1), t(0)], [5, 6]), RUN, 1).bad, 'time');
  assert.equal(V.rowsFor(m, P, O([t(1), t(2)], [5, 6]), RUN, 1).bad, 'norun', 'χωρίς την ώρα του run δεν υπάρχει αφετηρία');
  assert.equal(V.rowsFor(m, P, {}, RUN, 1).bad, 'shape'); assert.equal(V.rowsFor(m, P, null, RUN, 1).bad, 'shape');
  assert.equal(V.rowsFor(m, P, O([t(0)], [5], { latitude: null }), RUN, 1).bad, 'cell', '[2:P2] σειρά χωρίς κελί δεν γράφεται'); assert.equal(V.rowsFor(m, P, O([t(0)], [5], { longitude: P.lon + 1 }), RUN, 1).bad, 'far', '[2:P2] κελί άλλου σημείου');
  q = V.rowsFor(M('ecmwf_ifs025'), P, O([0, 1, 2, 3, 4, 5, 6].map(t), [5, 9, 9, 6, 9, 9, 7]), RUN, 3); assert.deepEqual(q.rows[0].vals, [50, 60, 70], 'εγγενές βήμα 3 ωρών από την ώρα του run');
  q = V.rowsFor(m, P, O([0, 1, 2, 3].map(t), [5, 6, 7, 8]), RUN, 1, RUN + 3 * H); assert.deepEqual(q.rows[0].vals, [50, 60, 70], '[2:P0.2] η ώρα που ισούται με το data_end_time ΔΕΝ γράφεται');
  q = V.rowsFor(m, P, O([0, 1, 2, 3].map(t), [5, null, null, null]), RUN, 1, RUN + 4 * H); assert.deepEqual([q.rows[0].n_valid, q.rows[0].n_exp, q.rows[0].vals.length], [1, 4, 1], '[2:P1.1] μία τιμή από τέσσερις: φαίνεται στην πληρότητα');
  assert.equal(V.rowsFor(m, P, O([t(0)], [null]), RUN, 1).why, 'empty'); assert.equal(V.rowsFor(m, P, { ...O([t(0)], [5]), hourly_units: { wind_speed_10m: 'km/h' } }, RUN, 1).why, 'units', '[2:P0.3] λάθος μονάδα δεν είναι «χωρίς κάλυψη»');
  assert.equal(V.scale(0, 10), 0); assert.equal(V.scale(null, 10), null); assert.equal(V.scale(NaN, 10), null); assert.equal(V.scale('5', 10), null); assert.equal(V.scale(99999, 10), null);
});

test('[P1.1] δύο μερικές λήψεις δεν ανακατεύονται: η πρώτη μένει, η δεύτερη συμπληρώνει μόνο ό,τι έλειπε, και η πληρότητα βγαίνει από τα αποθηκευμένα', async () => {
  const w = world({ only: ['gfs_global'] }); w.drop.gfs_global = ['land3'];
  let r = await w.run(T1); assert.equal(r.j.models.gfs_global, `partial ${NP - 1}/${NP} exact`); const first = fcOf(w, 'gfs_global', 1, 1), t1 = runOf(w, 'gfs_global').retrieved_utc;
  w.drop.gfs_global = ['land5']; r = await w.run(T1 + 15 * 60e3); assert.equal(r.j.models.gfs_global, `ok ${NP}/${NP} exact`, 'και τα 26 σημεία υπάρχουν πλέον');
  const R = runOf(w, 'gfs_global'); assert.equal(R.n_points, NP); assert.equal(R.retrieved_utc, t1, 'η ώρα της πρώτης λήψης μένει'); assert.ok(R.last_attempt_utc > t1); assert.equal(R.info.tries, 2);
  assert.equal(fcOf(w, 'gfs_global', 1, 1), first, 'σημείο που υπήρχε δεν ξαναγράφεται'); assert.ok(fcOf(w, 'gfs_global', 4, 1).retrieved_utc > first.retrieved_utc, 'το σημείο που έλειπε έχει τη δική του ώρα λήψης');
});

test('[P0.1][2:P0.1] αν το Single Runs δεν απαντά: 4 προσπάθειες χωρίς ταυτότητα, μετά Forecast API → η ΚΕΦΑΛΙΔΑ γράφει estimated και την ώρα της πρώτης ΕΠΙΤΥΧΗΜΕΝΗΣ λήψης', async () => {
  const w = world({ only: ['icon_global'] }); w.fail['sr:icon_global'] = 404; let now = T1;
  for (let i = 0; i < 4; i++) { const r = await w.run(now + i * 15 * 60e3); assert.equal(r.j.models.icon_global, `failed 0/${NP} none`); }
  let R = runOf(w, 'icon_global'); assert.equal(R.info.tries, 4); assert.equal(R.ident, null, 'αποτυχημένη προσπάθεια δεν έχει ταυτότητα'); assert.equal(R.retrieved_utc, null); assert.equal(w.fcCalls('icon_global').length, 0);
  const tOk = now + 4 * 15 * 60e3, r = await w.run(tOk); assert.equal(r.j.models.icon_global, `ok ${NP}/${NP} estimated`); R = runOf(w, 'icon_global');
  assert.equal(R.ident, 'estimated', 'ούτε μία τιμή δεν ήρθε από το Single Runs: δεν είναι exact'); assert.ok(Date.parse(R.retrieved_utc) >= tOk, 'ώρα της επιτυχημένης λήψης, όχι της πρώτης αποτυχίας'); assert.equal(Date.parse(R.first_attempt_utc) < tOk, true);
  assert.equal(fcOf(w, 'icon_global', 1, 1).api, 'f'); assert.equal(fcOf(w, 'icon_global', 1, 1).vals.length, 169); assert.equal(R.info.last_api, 'f');
  /* μισό από Single Runs, μισό από Forecast API → mixed */
  const w3 = world({ only: ['gfs_global'] }); w3.drop.gfs_global = ['sea0', 'sea1', 'sea2', 'sea3', 'sea4', 'sea5', 'sea6', 'sea7', 'sea8', 'sea9'];
  for (let i = 0; i < 4; i++) await w3.run(now + i * 15 * 60e3); assert.equal(runOf(w3, 'gfs_global').ident, 'exact'); assert.equal(runOf(w3, 'gfs_global').status, 'partial');
  w3.drop.gfs_global = []; const r3 = await w3.run(now + 4 * 15 * 60e3); assert.equal(r3.j.models.gfs_global, `ok ${NP}/${NP} mixed`); assert.equal(fcOf(w3, 'gfs_global', 1, 1).api, 's'); assert.equal(fcOf(w3, 'gfs_global', 31, 1).api, 'f');
  /* [2:P2] όταν εξαντληθούν οι προσπάθειες δεν λέγεται «have» και η εκτέλεση δεν καταγράφεται ως καθαρή */
  const w2 = world({ only: ['icon_global'] }); w2.fail['sr:icon_global'] = 500; w2.fail['fc:icon_global'] = 500; let last;
  for (let i = 0; i < 9; i++) last = await w2.run(now + i * 15 * 60e3);
  assert.equal(runOf(w2, 'icon_global').info.tries, V.MAX_TRIES); assert.equal(runOf(w2, 'icon_global').status, 'failed'); assert.equal(w2.fc.size, 0); assert.equal(last.j.models.icon_global, 'gave up failed'); assert.equal(w2.state.get('vf-fc').last_ok, undefined);
});

test('[2:P1.1] πρόγνωση με μία μόνο ώρα δεν είναι πλήρης: γράφεται ό,τι ήρθε, το σημείο μένει ελλιπές', async () => {
  const w = world({ only: ['ecmwf_ifs'] }); w.cut = RUN;   /* μόνο η ώρα του run έχει τιμές */
  const r = await w.run(T1); assert.equal(r.j.models.ecmwf_ifs, `failed 0/${NP} exact`); const a = fcOf(w, 'ecmwf_ifs', 1, 1); assert.deepEqual([a.vals.length, a.n_valid, a.n_exp], [1, 1, 169]); assert.equal(runOf(w, 'ecmwf_ifs').status, 'failed');
  /* [3:P0.1] η επόμενη λήψη είναι πλήρης: ΔΕΝ μένει ελλιπές για πάντα. Η πρώτη σειρά μένει αυτούσια, η πληρέστερη γράφεται ως έκδοση 2. */
  w.cut = null; const r2 = await w.run(T1 + 15 * 60e3); assert.equal(r2.j.models.ecmwf_ifs, `ok ${NP}/${NP} exact`, 'η πληρέστερη λήψη αποκαθιστά το run');
  const v1 = fcOf(w, 'ecmwf_ifs', 1, 1, RUN, 1), v2 = fcOf(w, 'ecmwf_ifs', 1, 1, RUN, 2); assert.equal(v1, a, 'η πρώτη λήψη δεν άλλαξε'); assert.deepEqual([v1.vals.length, v1.n_valid], [1, 1]); assert.deepEqual([v2.vals.length, v2.n_valid, v2.n_exp], [169, 169, 169]);
  assert.ok(v2.retrieved_utc > v1.retrieved_utc, 'κάθε έκδοση έχει τη δική της ώρα λήψης'); assert.equal(v2.vals[0], v1.vals[0]); assert.equal(runOf(w, 'ecmwf_ifs').info.tries, 2);
  const size = w.fc.size, r3 = await w.run(T1 + 30 * 60e3); assert.equal(r3.j.models.ecmwf_ifs, 'have'); assert.equal(w.fc.size, size);
  /* ίδια ή φτωχότερη λήψη δεν γράφει νέα έκδοση */
  const wb = world({ only: ['ecmwf_ifs'] }); wb.cut = RUN + 100 * H; await wb.run(T1); const n1 = wb.fc.size; wb.cut = RUN + 50 * H; await wb.run(T1 + 15 * 60e3); assert.equal(wb.fc.size, n1); assert.equal(fcOf(wb, 'ecmwf_ifs', 1, 1).n_valid, 101);
});

test('[3:P1.1] κύμα χωρίς data_end_time στο metadata: δεν ξέρουμε πού τελειώνει το run → ΔΕΝ γράφεται, ξαναδοκιμάζει· ο άνεμος με ρητό run= δεν επηρεάζεται', async () => {
  const w = world({ only: ['ecmwf_wam'] }); w.meta.ecmwf_wam = { run: RUN, av: AV, end: undefined, res: 3600 };
  let r = await w.run(T1); assert.equal(r.j.models.ecmwf_wam, 'meta noend'); assert.equal(runOf(w, 'ecmwf_wam'), undefined); assert.equal(w.fc.size, 0); assert.equal(w.fcCalls('ecmwf_wam').length, 0); assert.equal(w.state.get('vf-fc').last_ok, undefined);
  w.meta.ecmwf_wam = { run: RUN, av: AV, end: RUN + 145 * H, res: 3600 }; r = await w.run(T1 + 15 * 60e3); assert.equal(r.j.models.ecmwf_wam, `ok ${NSEA}/${NSEA} estimated`); assert.equal(fcOf(w, 'ecmwf_wam', 31, 10).vals.length, 145);
  const w2 = world({ only: ['ecmwf_ifs'] }); w2.meta.ecmwf_ifs = { run: RUN, av: AV, end: undefined, res: 3600 }; r = await w2.run(T1); assert.equal(r.j.models.ecmwf_ifs, `ok ${NP}/${NP} exact`, 'Single Runs: το run ζητείται ρητά');
  /* αν ο άνεμος πέσει στο Forecast API (μετά από 4 αποτυχίες) και δεν υπάρχει τέλος run, ούτε αυτός γράφεται ως εκτίμηση */
  const w3 = world({ only: ['icon_global'] }); w3.meta.dwd_icon = { run: RUN, av: AV, end: undefined, res: 3600 }; w3.fail['sr:icon_global'] = 404;
  for (let i = 0; i < 5; i++) r = await w3.run(T1 + i * 15 * 60e3); assert.equal(r.j.models.icon_global, 'meta noend'); assert.equal(w3.fc.size, 0); assert.equal(w3.fcCalls('icon_global').length, 0);
});

test('[3:P1.2] ελαττωματική απάντηση σε σημείο «χωρίς κάλυψη» (πίνακας με λάθος μήκος) ΔΕΝ περνά ως «χωρίς κάλυψη»· «empty» μόνο όταν η υποχρεωτική μεταβλητή υπάρχει και είναι όλη null', async () => {
  const mk = f => { const w = world({ only: ['ecmwf_wam025'] }), F0 = w.F; w.F = async (u, o) => { const r = await F0(u, o); if (!/\/v1\/marine\?/.test(String(u))) return r; const j = await r.json(); f(j[7]); return res(j); }; return w; };
  let w = mk(x => { x.hourly.wave_height = [1.2]; }); let r = await w.run(T1); assert.equal(r.j.models.ecmwf_wam025, `partial ${NSEA - 1}/${NSEA} estimated`); assert.deepEqual(runOf(w, 'ecmwf_wam025').info.miss, ['38:shape']); assert.deepEqual(runOf(w, 'ecmwf_wam025').info.nocover, []);
  assert.equal(fcOf(w, 'ecmwf_wam025', 38, 11), undefined, 'από ελαττωματική απάντηση δεν κρατιέται τίποτα για το σημείο');
  w = mk(x => { for (const k of Object.keys(x.hourly)) if (k !== 'time') x.hourly[k] = x.hourly[k].map(() => null); delete x.hourly.wave_height; }); r = await w.run(T1); assert.deepEqual(runOf(w, 'ecmwf_wam025').info.miss, ['38:novar'], 'η υποχρεωτική μεταβλητή λείπει εντελώς: δεν είναι «χωρίς κάλυψη»');
  w = mk(x => { for (const k of Object.keys(x.hourly)) if (k !== 'time') x.hourly[k] = x.hourly[k].map(() => null); x.hourly_units.wave_height = 'ft'; }); r = await w.run(T1); assert.deepEqual(runOf(w, 'ecmwf_wam025').info.miss, ['38:units']);
  w = mk(x => { x.hourly.wave_height = x.hourly.wave_height.map(() => null); }); r = await w.run(T1); assert.deepEqual(runOf(w, 'ecmwf_wam025').info.miss, ['38:noreq'], 'ύψος κενό αλλά άλλες μεταβλητές με τιμές: ελλιπές, όχι «χωρίς κάλυψη»');
  w = mk(x => { for (const k of Object.keys(x.hourly)) if (k !== 'time') x.hourly[k] = x.hourly[k].map(() => null); }); r = await w.run(T1); assert.equal(r.j.models.ecmwf_wam025, `ok ${NSEA - 1}/${NSEA} nocover 1 estimated`);
});

test('[4:P0.1] δύο λήψεις με διαφορετικά κενά κρατιούνται και οι δύο (νέα έκδοση όταν φέρνει ώρα που δεν είχε καμία προηγούμενη)· [4:P1.2] αριθμοί που απορρίφθηκαν ≠ «χωρίς κάλυψη»', async () => {
  const w = world({ only: ['ecmwf_ifs'] }); w.drop.ecmwf_ifs = ['land3']; w.nul.ecmwf_ifs = { wind_speed_10m: RUN + 5 * H };
  let r = await w.run(T1); assert.equal(r.j.models.ecmwf_ifs, `partial ${NP - 1}/${NP} exact`); const a = fcOf(w, 'ecmwf_ifs', 1, 1); assert.deepEqual([a.ver, a.n_valid, a.vals[5]], [1, 168, null]);
  w.drop.ecmwf_ifs = []; w.nul.ecmwf_ifs = { wind_speed_10m: RUN + 7 * H }; r = await w.run(T1 + 15 * 60e3); assert.equal(r.j.models.ecmwf_ifs, `ok ${NP}/${NP} exact`);
  const b = fcOf(w, 'ecmwf_ifs', 1, 1); assert.deepEqual([b.ver, b.n_valid, b.vals[7]], [2, 168, null], 'ίδιο πλήθος, άλλη ώρα κενή → νέα έκδοση'); assert.ok(b.vals[5] != null, 'η ώρα που έλειπε ήρθε'); assert.equal(fcOf(w, 'ecmwf_ifs', 1, 1, RUN, 1), a); assert.ok(a.vals[7] != null);
  assert.equal(fcOf(w, 'ecmwf_ifs', 1, 2).ver, 1, 'σειρά που δεν έφερε νέα ώρα δεν ξαναγράφεται');
  /* [4:P1.2] −999 σε όλη τη σειρά του ύψους, σε γνωστό σημείο «χωρίς κάλυψη»: ελαττωματική απάντηση, ξαναδοκιμάζει */
  const w2 = world({ only: ['ecmwf_wam025'] }), F0 = w2.F; w2.F = async (u, o) => { const q = await F0(u, o); if (!/\/v1\/marine\?/.test(String(u))) return q; const j = await q.json(); for (const k of Object.keys(j[7].hourly)) if (k !== 'time') j[7].hourly[k] = j[7].hourly[k].map(() => (k === 'wave_height' ? -999 : null)); return res(j); };
  r = await w2.run(T1); assert.equal(r.j.models.ecmwf_wam025, `partial ${NSEA - 1}/${NSEA} estimated`); assert.deepEqual(runOf(w2, 'ecmwf_wam025').info.miss, ['38:invalid']); assert.deepEqual(runOf(w2, 'ecmwf_wam025').info.nocover, []);
  /* ο έλεγχος ορίων γίνεται πριν από τη στρογγυλοποίηση: μικρή αρνητική τιμή δεν γίνεται «νόμιμο μηδέν»· τιμή που δεν χωρά = απορρίφθηκε */
  const t = ['2026-12-20T06:00', '2026-12-20T07:00'], pt = V.POINTS.find(p => p.id === 31), one = h => ({ latitude: 34.72, longitude: 32.33, hourly_units: { wave_height: 'm' }, hourly: { time: t, wave_height: h } });
  assert.deepEqual(V.rowsFor(M('ecmwf_wam'), pt, one([-0.004, 1]), RUN, 1, RUN + 2 * H).rows[0].vals, [null, 100]); assert.equal(V.rowsFor(M('ecmwf_wam'), pt, one([-0.004, 9999]), RUN, 1, RUN + 2 * H).why, 'invalid'); assert.equal(V.rowsFor(M('ecmwf_wam'), pt, one([null, null]), RUN, 1, RUN + 2 * H).why, 'empty');
});

test('[3:P1.3] δύο γειτονικά σημεία που ανταλλάσσονται χωρίς location_id ΔΕΝ γράφονται λάθος: χωρίς πλήρη αρίθμηση η ομάδα απορρίπτεται και ξαναζητείται', async () => {
  const w = world({ only: ['ecmwf_ifs'] }), F0 = w.F; let mode = 'swap';
  w.F = async (u, o) => { const r = await F0(u, o); if (!mode || !/single-runs-api/.test(String(u))) return r; const j = await r.json();
    if (mode === 'swap' && j.length === NS) { [j[0], j[1]] = [j[1], j[0]]; } if (mode !== 'gap') j.forEach(x => { delete x.location_id; }); else delete j[3].location_id; return res(j); };
  let r = await w.run(T1); assert.equal(r.j.models.ecmwf_ifs, `failed 0/${NP} none`); assert.equal(w.fc.size, 0, 'η τιμή της Πάφου δεν γράφτηκε στο αεροδρόμιο'); assert.match(runOf(w, 'ecmwf_ifs').info.err.join(','), /land noid,sea noid/);
  mode = 'gap'; r = await w.run(T1 + 15 * 60e3); assert.equal(r.j.models.ecmwf_ifs, `failed 0/${NP} none`, 'αρίθμηση με κενό στη μέση'); assert.match(runOf(w, 'ecmwf_ifs').info.err.join(','), /land order,sea order/);
  mode = null; r = await w.run(T1 + 30 * 60e3); assert.equal(r.j.models.ecmwf_ifs, `ok ${NP}/${NP} exact`, 'με σωστή αρίθμηση (η πρώτη απάντηση χωρίς αριθμό, όπως στέλνει το API) γράφεται κανονικά');
  /* κλήση με ΕΝΑ σημείο δεν χρειάζεται αρίθμηση */
  const one = { latitude: 34.7, longitude: 32.47, hourly_units: { wind_speed_10m: 'kn' }, hourly: { time: ['2026-12-20T06:00'], wind_speed_10m: [5] } }; assert.equal(V.rowsFor(M('ecmwf_ifs'), V.POINTS[0], one, RUN, 1, null).has, true);
});

test('[3:P2] φυσικά αδύνατες τιμές πρόγνωσης (αρνητικό ύψος/ταχύτητα, διεύθυνση > 360°) γίνονται null, δεν αποθηκεύονται', () => {
  const t = ['2026-12-20T06:00', '2026-12-20T07:00', '2026-12-20T08:00'], q = V.rowsFor(M('ecmwf_wam'), V.POINTS.find(p => p.id === 31), { latitude: 34.72, longitude: 32.33, hourly_units: { wave_height: 'm', wave_direction: '°' }, hourly: { time: t, wave_height: [1.2, -1, 0], wave_direction: [200, 361, 360] } }, RUN, 1, RUN + 3 * H);
  assert.deepEqual(q.rows.find(r => r.var === 10).vals, [120, null, 0], 'το 0 είναι τιμή, το −1 όχι'); assert.equal(q.rows.find(r => r.var === 10).n_valid, 2); assert.deepEqual(q.rows.find(r => r.var === 11).vals, [200, null, 360]);
  const u = V.rowsFor(M('ecmwf_ifs'), V.POINTS[0], { latitude: 34.7, longitude: 32.47, hourly_units: { wind_speed_10m: 'kn' }, hourly: { time: t, wind_speed_10m: [-5, 4, 3] } }, RUN, 1, null); assert.deepEqual(u.rows[0].vals, [null, 40, 30]);
});

test('[2:P2] metadata που αλλάζει στη διάρκεια της λήψης (ίδιο run, άλλο τέλος) → πετιέται· «changed» και «later» δεν γράφουν καθαρή επιτυχία· προειδοποίηση χώρου στα 250 MB', async () => {
  const w = world({ only: ['ecmwf_wam'] }); let n = 0; const m0 = { run: RUN, av: AV, end: RUN + 145 * H, res: 3600 }; w.meta.ecmwf_wam = () => (++n >= 2 ? { ...m0, end: RUN + 146 * H } : m0);
  let r = await w.run(T1); assert.equal(r.j.models.ecmwf_wam, 'changed'); assert.equal(runOf(w, 'ecmwf_wam'), undefined); assert.equal(w.state.get('vf-fc').last_ok, undefined);
  const w2 = world({ only: ['ecmwf_ifs'] }); w2.dbMb = 260; r = await w2.run(T1); assert.equal(r.j.warn, 'db 250 MB'); assert.equal(r.j.models.ecmwf_ifs, `ok ${NP}/${NP} exact`); w2.dbMb = 310; r = await w2.run(T1 + 15 * 60e3); assert.equal(r.j.warn, 'db 300 MB');
  const w3 = world({ only: ['ecmwf_ifs'] }); w3.order = 'noid'; r = await w3.run(T1); assert.equal(r.j.models.ecmwf_ifs, `failed 0/${NP} none`, '[3:P1.3] χωρίς location_id δεν γράφεται τίποτα'); assert.match(runOf(w3, 'ecmwf_ifs').info.err.join(','), /land noid,sea noid/);
});

test('[P1.5] ενιαίο χρονικό όριο: το σώμα της απάντησης μετρά στο όριο· η σειρά των μοντέλων γυρίζει ώστε να μη μένουν πάντα τα ίδια τελευταία', async () => {
  assert.match(SRC, /async function grab\(F, url, opt, ms, as\) \{[\s\S]*?await F\(url[\s\S]*?await r\.text\(\)[\s\S]*?finally \{ clearTimeout\(t\); \}/, 'το χρονόμετρο σβήνει ΜΕΤΑ την ανάγνωση του σώματος');
  const first = async now => { const w = world(); await w.run(now); return new URL(w.calls.find(u => /\/v1\/(forecast|marine)\?/.test(u))).searchParams.get('models'); };
  const a = await first(T1 + 6 * H), b = await first(T1 + 6 * H + 15 * 60e3), c = await first(T1 + 6 * H + 30 * 60e3); assert.equal(new Set([a, b, c]).size, 3, 'διαφορετικό πρώτο μοντέλο σε κάθε εκτέλεση');
  const w = world(); const r = await w.run(T1 + 6 * H); assert.ok(Object.values(r.j.models).every(s => /^(ok|have)/.test(s)), JSON.stringify(r.j.models)); assert.equal(Object.keys(r.j.models).length, 11);
  assert.ok(w.state.get('vf-fc').last_ok, 'καθαρή εκτέλεση καταγράφεται'); assert.equal(w.runs.length, 11);
});

test('[P2] μονάδες: km/h αντί για kn δεν γράφεται· σημεία σε λάθος σειρά απορρίπτονται· σημείο που «μετακινήθηκε» με το ίδιο id σταματά τη συλλογή', async () => {
  const w = world({ only: ['ecmwf_ifs'] }); w.units.wind_speed_10m = 'km/h';
  let r = await w.run(T1); assert.equal(r.j.models.ecmwf_ifs, `failed 0/${NP} exact`); assert.equal(fcOf(w, 'ecmwf_ifs', 1, 1), undefined); assert.ok(fcOf(w, 'ecmwf_ifs', 1, 2), 'η διεύθυνση (σωστή μονάδα) γράφεται');
  const w2 = world({ only: ['ecmwf_ifs'] }); w2.order = true; r = await w2.run(T1); assert.equal(r.j.models.ecmwf_ifs, `failed 0/${NP} none`); assert.match(runOf(w2, 'ecmwf_ifs').info.err.join(','), /land order,sea order/);
  const w3 = world({ only: ['ecmwf_ifs'] }); w3.points = [{ id: 1, lat: 34.80, lon: 32.4791 }]; r = await w3.run(T1); assert.match(r.j.models.ecmwf_ifs, /^error point moved LCPH/); assert.equal(w3.runs.length, 0);
});

test('[P2] φρένο χώρου: με βάση ≥ 350 MB δεν γράφονται ούτε προγνώσεις ούτε μετρήσεις', async () => {
  const w = world(); w.dbMb = 351; w.metar = [{ icaoId: 'LCLK', obsTime: T1 / 1000, wspd: 5, wdir: 10, lat: 34.87, lon: 33.62 }];
  let r = await w.run(T1); assert.equal(r.j.stopped, true); assert.equal(r.j.models.ecmwf_ifs, 'db full'); assert.equal(w.calls.filter(u => u.includes('open-meteo')).length, 0); assert.equal(w.runs.length, 0);
  r = await w.run(T1, 'obs'); assert.equal(r.j.stopped, true); assert.equal(w.obs.size, 0); assert.equal(w.calls.filter(u => u.includes('aviationweather')).length, 0); assert.equal(V.DB_STOP_MB, 350); assert.deepEqual(V.DB_WARN_MB, [250, 300]);
});

test('κλειδί Open-Meteo: με OM_KEY όλα στο customer-* (και το Single Runs)· χωρίς κλειδί στο δωρεάν· το κλειδί δεν γράφεται πουθενά· όχι μέσω του Worker wx', async () => {
  const w = world({ only: ['ecmwf_ifs', 'meteofrance_wave'] }); const r = await w.run(T1, 'fc', { ...ENV, OM_KEY: 'SECRETKEY' });
  const om = w.calls.filter(u => u.includes('open-meteo.com')); assert.ok(om.length >= 12); assert.ok(om.every(u => /^https:\/\/customer-(api|marine-api|single-runs-api)\.open-meteo\.com\//.test(u) && u.endsWith('apikey=SECRETKEY')));
  assert.ok(!JSON.stringify([r.j, w.runs, [...w.fc.values()], [...w.state.values()]]).includes('SECRETKEY'));
  const w2 = world({ only: ['ecmwf_ifs', 'meteofrance_wave'] }); await w2.run(T1); const om2 = w2.calls.filter(u => u.includes('open-meteo.com'));
  assert.ok(om2.every(u => /^https:\/\/(api|marine-api|single-runs-api)\.open-meteo\.com\//.test(u) && !u.includes('apikey'))); assert.ok(!om2.some(u => u.includes('alkyonfishing.com/wx')));
  const fu = om2.find(u => u.includes('single-runs-api')); assert.match(fu, /wind_speed_unit=kn/); assert.match(fu, /timezone=UTC/);
  const w3 = world({ only: ['ecmwf_ifs'] }); await w3.run(T1, 'fc', { ...ENV, OM_KEY: 'K', SR_HOST: 'customer-other' }); assert.ok(w3.calls.some(u => u.startsWith('https://customer-other.open-meteo.com/v1/forecast?')), 'ο host του Single Runs ρυθμίζεται χωρίς νέο deploy');
});

test('ένα μοντέλο που αποτυγχάνει δεν σταματά τα υπόλοιπα', async () => {
  const w = world({ only: ['ecmwf_ifs', 'icon_global'] }); w.fail['meta:ecmwf_ifs'] = 1;
  const r = await w.run(T1); assert.match(r.j.models.ecmwf_ifs, /^meta 503/); assert.equal(r.j.models.icon_global, `ok ${NP}/${NP} exact`); assert.equal(r.status, 200); assert.equal(w.state.get('vf-fc').last_ok, undefined);
});

const DOM = (t, obs, extra = '') => `<meteorology><stations><station><station_code>LCLK</station_code><station_latitude>34.873</station_latitude><station_longitude>33.617</station_longitude></station>
<station><station_code>CAVO_GRECO</station_code><station_latitude>34.971</station_latitude><station_longitude>34.0708</station_longitude></station>
<station><station_code>ZYGI</station_code><station_latitude>34.7413</station_latitude><station_longitude>33.3271</station_longitude></station></stations>
<observations><station_code>LCLK</station_code><date_time>${t} (Local Time)</date_time>${obs}</observations>
<observations><station_code>CAVO_GRECO</station_code><date_time>${t} (Local Time)</date_time><observation><observation_name>Wind Speed (10m)</observation_name><observation_value>0</observation_value><observation_unit>Knots</observation_unit></observation></observations>${extra}</meteorology>`;
const ob = (n, v, u) => `<observation><observation_name>${n}</observation_name><observation_value>${v}</observation_value><observation_unit>${u}</observation_unit></observation>`;

test('[P1.3] METAR: ώρα παρατήρησης ≠ ώρα αναφοράς· VRB· μόνο altim = QNH· χωρίς ριπή = null (όχι μηδενική ριπή)· ακατέργαστο δελτίο· SPECI· μόνο Κύπρος', async () => {
  const now = Date.parse('2026-12-20T13:22:00Z'), w = world();
  w.metar = [
    { icaoId: 'LCLK', obsTime: Date.parse('2026-12-20T12:50:00Z') / 1000, reportTime: '2026-12-20 13:00:00', receiptTime: '2026-12-20 12:54:10', wdir: 60, wspd: 8, wgst: 17, slp: 1026.2, altim: 1026, rawOb: 'METAR LCLK 201250Z 06008G17KT 9999 FEW030 18/10 Q1026', name: 'Larnaca', lat: 34.875, lon: 33.625, elev: 2 },
    { icaoId: 'LCPH', obsTime: Date.parse('2026-12-20T13:00:00Z') / 1000, reportTime: '2026-12-20T13:00:00Z', wdir: 'VRB', wspd: 2, altim: 1025, rawOb: 'SPECI LCPH 201300Z VRB02KT CAVOK 17/11 Q1025', lat: 34.72, lon: 32.48 },
    { icaoId: 'LGAV', obsTime: now / 1000, wdir: 10, wspd: 5, lat: 37.9, lon: 23.9 },
    { icaoId: 'LCRA', obsTime: (now + 45 * 60e3) / 1000, wdir: 10, wspd: 5, lat: 34.59, lon: 32.99 },
    { icaoId: 'LCEN', obsTime: now / 1000, wdir: 10, lat: 35.1, lon: 33.5 },
    { icaoId: 'LCGK', obsTime: now / 1000, wdir: 10, wspd: -5, lat: 35.2, lon: 33.7 },
  ];
  w.dom = DOM('2026-12-20 15:10', ob('Wind Speed (10m)', 3.8, 'm/s') + ob('Wind Speed (2m)', 9, 'm/s') + ob('Wind Direction (10m)', 55, 'Degrees') + ob('Atmospheric Pressure (Station Level)', 1024.1, 'hPa') + ob('Atmospheric Pressure (Mean Sea Level)', 1026.0, 'hPa'),
    `<observations><station_code>ZYGI</station_code><date_time>2026-12-20 15:10 (Local Time)</date_time>${ob('Wind Speed (10m)', -999, 'Knots')}</observations>`);
  const r = await w.run(now, 'obs'); assert.equal(r.status, 200); assert.deepEqual(r.j.src, { METAR: 2, DoM: 2 }); assert.deepEqual(r.j.stations, { METAR: 2, DoM: 2 }); assert.equal(w.obs.size, 4); assert.equal(r.j.stored, 4);
  const a = w.obs.get('LCLK|2026-12-20T12:50:00.000Z|METAR|'); assert.deepEqual([a.ws, a.wd, a.wd_vrb, a.wg, a.pres, a.pres_type, a.rtype, a.is_cor], [80, 60, false, 170, 10262, 'slp', 'METAR', false]);
  assert.equal(a.report_utc, '2026-12-20T13:00:00.000Z'); assert.match(a.raw, /^METAR LCLK 201250Z/);
  const b = w.obs.get('LCPH|2026-12-20T13:00:00.000Z|METAR|'); assert.deepEqual([b.ws, b.wd, b.wd_vrb, b.wg, b.pres, b.pres_type, b.rtype], [20, null, true, null, 10250, 'qnh', 'SPECI']);
  const c = w.obs.get('LCLK|2026-12-20T13:10:00.000Z|DoM|'); assert.deepEqual([c.ws, c.wd, c.wg, c.pres, c.pres_type, c.rtype], [74, 55, null, 10260, 'msl', 'DoM'], 'άνεμος 10 m (όχι 2 m), πίεση μέσης στάθμης, το ΤΜ δεν δίνει ριπές');
  const d = w.obs.get('CAVO_GRECO|2026-12-20T13:10:00.000Z|DoM|'); assert.equal(d.ws, 0, 'πραγματική άπνοια = 0'); assert.equal(d.wd, null); assert.equal(d.pres, null);
  assert.ok(![...w.obs.keys()].some(k => /^(LGAV|LCRA|LCEN|LCGK|ZYGI)/.test(k)), 'όχι Ελλάδα, όχι 45′ στο μέλλον, όχι χωρίς ταχύτητα, [2:P2] όχι αρνητική ταχύτητα (−5, −999)');
  assert.equal(w.stations.get('LCLK|METAR')[0].elev, 2); assert.equal(w.stations.get('LCLK|METAR')[0].loc, 1); assert.ok([...w.obs.values()].every(o => o.loc === 1), '[3:P0.2] κάθε μέτρηση γράφει την έκδοση θέσης του σταθμού της'); assert.equal(w.stations.size, 4, 'θέσεις μόνο για σταθμούς με μέτρηση που γράφτηκε: LCLK, LCPH (METAR) και LCLK, CAVO_GRECO (ΤΜ)· όχι LCRA (μέτρηση στο μέλλον), όχι ZYGI');
  assert.ok(!SRC.includes('/functions/v1/smart-api'), 'ο συλλέκτης δεν εξαρτάται από το smart-api της εφαρμογής');
});

test('[2:P1.2] το διορθωμένο METAR (COR) αντικαθιστά το αρχικό, ΠΟΤΕ το αντίστροφο· η ώρα της πρώτης παραλαβής δεν αλλάζει όσες φορές κι αν ξανάρθει το ίδιο δελτίο', async () => {
  const now = Date.parse('2026-12-20T13:22:00Z'), w = world(), t = Date.parse('2026-12-20T12:50:00Z') / 1000, K = 'LCLK|2026-12-20T12:50:00.000Z|METAR|';
  const plain = { icaoId: 'LCLK', obsTime: t, wdir: 60, wspd: 3, altim: 1026, rawOb: 'METAR LCLK 201250Z 06003KT Q1026', lat: 34.875, lon: 33.625 }, cor = { ...plain, wspd: 10, rawOb: 'METAR COR LCLK 201250Z 06010KT Q1026' };
  w.dom = DOM('2026-12-20 15:10', ob('Wind Speed (10m)', 5, 'Knots'));
  w.metar = [cor]; await w.run(now, 'obs'); const first = w.obs.get(K).retrieved_utc; assert.equal(w.obs.get(K).ws, 100); assert.equal(w.obs.get(K).is_cor, true);
  w.metar = [plain]; let r = await w.run(now + 10 * 60e3, 'obs'); assert.equal(w.obs.get(K).ws, 100, 'το παλαιότερο κανονικό δελτίο δεν σβήνει τη διόρθωση'); assert.equal(r.j.corrected, 0);
  r = await w.run(now + 20 * 60e3, 'obs'); assert.equal(w.obs.get(K).ws, 100); assert.equal(w.obs.get(K).retrieved_utc, first, 'η πρώτη παραλαβή μένει');
  const w2 = world(); w2.dom = w.dom; w2.metar = [plain]; await w2.run(now, 'obs'); const f2 = w2.obs.get(K).retrieved_utc; w2.metar = [cor]; r = await w2.run(now + 10 * 60e3, 'obs');
  assert.equal(r.j.corrected, 1); assert.equal(w2.obs.get(K).ws, 100); assert.equal(w2.obs.get(K).retrieved_utc, f2); assert.ok(w2.obs.get(K).updated_utc > f2);
  assert.match(fs.readFileSync(path.join(ROOT, 'sql/2026-12-20-wave-verif.sql'), 'utf8'), /x\.is_cor and not o\.is_cor/);
});

test('[2:P1.3] άνεμος ανά αισθητήρα (διάδρομοι αεροδρομίων): ταχύτητα και διεύθυνση ζευγαρώνουν από τον ίδιο αισθητήρα, όποια κι αν είναι η σειρά στο XML', () => {
  const now = Date.parse('2026-12-20T13:22:00Z'), A = [ob('Wind Speed (10m) at Runway 22', 12, 'Knots'), ob('Wind Direction (10m) at Runway 22', 220, 'Degrees'), ob('Wind Speed (10m) at Runway 04', 7, 'Knots'), ob('Wind Direction (10m) at Runway 04', 40, 'Degrees'), ob('Atmospheric Pressure (QNH)', 1026, 'hPa')];
  const pick = xml => V.domRows(xml, now).rows.filter(r => r.station === 'LCLK').map(r => [r.sensor, r.ws, r.wd, r.pres_type]);
  const x1 = pick(DOM('2026-12-20 15:10', A.join(''))), x2 = pick(DOM('2026-12-20 15:10', [A[3], A[0], A[4], A[2], A[1]].join('')));
  assert.deepEqual(x1, [['RUNWAY 04', 70, 40, 'qnh'], ['RUNWAY 22', 120, 220, 'qnh']]); assert.deepEqual(x2, x1, 'η αντιστροφή της σειράς δεν αλλάζει το αποτέλεσμα');
  assert.deepEqual(pick(DOM('2026-12-20 15:10', ob('Wind Speed (10m) at Port Gate', 9, 'Knots'))), [['PORT GATE', 90, null, null]]);
});

test('[2:P1.5] αλλαγή σε χειμερινή ώρα: η ίδια τοπική ώρα υπάρχει δύο φορές και διαλέγεται με βάση την ώρα λήψης', () => {
  assert.equal(V.cyLocalMs('2026-07-01 15:10 (Local Time)', Date.parse('2026-07-01T12:20:00Z')), Date.parse('2026-07-01T12:10:00Z'), 'θερινή ώρα Κύπρου'); assert.equal(V.cyLocalMs('2026-12-20 15:10', Date.parse('2026-12-20T13:20:00Z')), Date.parse('2026-12-20T13:10:00Z'));
  const s = '2026-10-25 03:10 (Local Time)';   /* 25/10/2026: 04:00 θερινή → 03:00 χειμερινή */
  assert.equal(V.cyLocalMs(s, Date.parse('2026-10-25T00:15:00Z')), Date.parse('2026-10-25T00:10:00Z'), 'πρώτη εμφάνιση (θερινή)'); assert.equal(V.cyLocalMs(s, Date.parse('2026-10-25T01:15:00Z')), Date.parse('2026-10-25T01:10:00Z'), 'δεύτερη εμφάνιση (χειμερινή), μία πραγματική ώρα μετά');
  assert.equal(V.cyLocalMs(s, Date.parse('2026-10-25T01:02:00Z')), Date.parse('2026-10-25T00:10:00Z'), '[3:P1.4] στη διπλή ώρα ΔΕΝ διαλέγεται ώρα στο μέλλον (01:10) όταν υπάρχει έγκυρη προηγούμενη'); assert.equal(V.cyLocalMs(s, Date.parse('2026-10-25T00:12:00Z')), Date.parse('2026-10-25T00:10:00Z'));
  assert.equal(V.cyLocalMs('2026-03-29 03:30', Date.parse('2026-03-29T01:00:00Z')), null, 'ώρα που δεν υπάρχει (αλλαγή σε θερινή)'); assert.equal(V.cyLocalMs('bad', 0), null);
});

test('[P1.4][2:P1.4] αποτυχία μίας πηγής φαίνεται ανά πηγή· πηγή που απαντά χωρίς καμία μέτρηση ΔΕΝ είναι επιτυχία· όλες κάτω = HTTP 502· [2:P2] σταθμός που άλλαξε θέση αναφέρεται', async () => {
  const now = Date.parse('2026-12-20T13:22:00Z'), w = world(); w.metar = [{ icaoId: 'LCLK', obsTime: now / 1000, wspd: 5, wdir: 10, lat: 34.87, lon: 33.62 }]; w.domStatus = 503;
  let r = await w.run(now, 'obs'); assert.equal(r.status, 200); assert.equal(r.j.ok, true); assert.deepEqual(r.j.src, { METAR: 1, DoM: 'error http 503' }); assert.equal(w.obs.size, 1);
  assert.equal(w.state.get('vf-obs').last_ok, undefined, 'μερική αποτυχία δεν καταγράφεται ως καθαρή επιτυχία'); assert.equal(w.state.get('vf-obs').info.src.DoM, 'error http 503');
  w.metarStatus = 503; r = await w.run(now, 'obs'); assert.equal(r.status, 502); assert.equal(r.j.ok, false); assert.equal(r.j.failed, true);
  w.metarStatus = 200; w.metar = []; w.domStatus = 200; w.dom = '<meteorology><stations></stations><observations></observations></meteorology>'; r = await w.run(now, 'obs');
  assert.equal(r.status, 502, 'δύο πηγές που απαντούν 200 χωρίς καμία μέτρηση = αποτυχία'); assert.deepEqual(r.j.src, { METAR: 0, DoM: 0 }); assert.equal(w.state.get('vf-obs').last_ok, undefined);
  w.metar = [{ icaoId: 'LCLK', obsTime: now / 1000, wspd: 5, wdir: 10, lat: 34.87, lon: 33.62 }]; w.dom = DOM('2026-12-20 15:20', ob('Wind Speed (10m)', 2, 'm/s')); r = await w.run(now, 'obs'); assert.equal(r.status, 200); assert.ok(w.state.get('vf-obs').last_ok);
  w.metar = [{ icaoId: 'LCLK', obsTime: now / 1000 + 600, wspd: 5, wdir: 10, lat: 34.90, lon: 33.62 }]; r = await w.run(now + 10 * 60e3, 'obs'); assert.deepEqual(r.j.moved, ['LCLK|METAR']); assert.equal(w.stations.get('LCLK|METAR')[0].lat, 34.87, 'η αρχική θέση δεν γράφεται από πάνω');
  /* [3:P0.2] η μέτρηση που ήρθε από την άλλη θέση το γράφει ΜΟΝΙΜΑ πάνω της· όταν ο σταθμός γυρίσει στην αρχική θέση, οι επόμενες είναι πάλι loc 1 */
  const at = t => [...w.obs.values()].find(o => o.station === 'LCLK' && o.src === 'METAR' && Date.parse(o.t) === t); assert.equal(at(now).loc, 1); assert.equal(at(now + 600e3).loc, 2, 'η μέτρηση από τη νέα θέση ΔΕΝ δένεται με την παλιά');
  assert.deepEqual(w.stations.get('LCLK|METAR').map(z => [z.loc, z.lat]), [[1, 34.87], [2, 34.90]]); assert.equal(w.state.get('vf-obs').last_ok, undefined, 'όσο ο σταθμός είναι εκτός αρχικής θέσης, η εκτέλεση δεν είναι καθαρή');
  w.metar = [{ icaoId: 'LCLK', obsTime: now / 1000 + 1200, wspd: 5, wdir: 10, lat: 34.87, lon: 33.62 }]; r = await w.run(now + 20 * 60e3, 'obs'); assert.equal(r.j.moved, undefined); assert.equal(at(now + 1200e3).loc, 1); assert.equal(at(now + 600e3).loc, 2, 'η σήμανση δεν χάνεται');
  /* [4:P1.1] διορθωμένο δελτίο χωρίς συντεταγμένες: διορθώνει την τιμή, ΔΕΝ σβήνει τη θέση της μέτρησης */
  w.metar = [{ icaoId: 'LCLK', obsTime: now / 1000 + 600, wspd: 9, wdir: 10, rawOb: 'METAR COR LCLK 201332Z 01009KT' }]; r = await w.run(now + 30 * 60e3, 'obs'); assert.equal(r.j.corrected, 1); assert.deepEqual([at(now + 600e3).ws, at(now + 600e3).loc, at(now + 600e3).is_cor], [90, 2, true]);
  assert.equal(w.stations.get('LCLK|METAR').length, 2); assert.ok(!w.calls.some(u => /\/rest\/v1\/vf_stations/.test(u)), 'η θέση αποφασίζεται μέσα στην ίδια συναλλαγή με τις μετρήσεις, όχι με χωριστή κλήση μετά');
});

test('αποτύπωμα build (?build=1)· δεν αγγίζει το quick-processor· [P1.6] τίποτα δεν σβήνει δεδομένα επαλήθευσης αυτόματα· [P1.7] ρητά δικαιώματα service_role', async () => {
  const fp = execFileSync('python3', ['tools/edge-build.py', 'vf-collect-index.ts'], { cwd: ROOT }).toString().trim(); assert.match(fp, /^[0-9a-f]{12}$/);
  const r = await V.handle(new Request('https://f/vf-collect?build=1'), ENV, async () => { throw new Error('no net'); }); assert.equal((await r.json()).build, fp);
  assert.ok(!/quick-processor|safety_trips|notify\(/.test(SRC.replace(/\/\*[\s\S]*?\*\//g, ''))); assert.equal(V.ALG, 'vf5');
  const S = f => fs.readFileSync(path.join(ROOT, 'sql', f), 'utf8'), Mg = S('2026-12-20-wave-verif.sql'), C = S('2026-12-20-wave-verif-cron.sql');
  assert.ok(!/cron\.schedule/.test(Mg)); assert.ok(!/delete from public\.vf_|vf_clean\(\) returns/.test(Mg + C), 'κανένα αυτόματο σβήσιμο runs ή μετρήσεων');
  assert.match(Mg, /bool_and\(api = 's'\) then 'exact' when bool_and\(api = 'f'\) then 'estimated' else 'mixed'/, '[2:P0.1] η ταυτότητα βγαίνει από τις αποθηκευμένες σειρές'); assert.match(Mg, /n_valid \* 10 >= n_exp \* 9/);
  assert.match(Mg, /primary key \(run_id, point_id, var, ver\)/, '[3:P0.1] εκδόσεις σειράς'); assert.match(Mg, /where o\.mv is null or q\.n_valid > o\.mn/); assert.ok(!/on conflict \(run_id, point_id, var\) do nothing/.test(Mg)); assert.match(Mg, /primary key \(code, src, loc\)/, '[3:P0.2] εκδόσεις θέσης');
  assert.match(Mg, /n_valid = cardinality\(array_remove\(vals, null\)\)/, '[3:P2]'); assert.match(Mg, /loc = coalesce\(x\.loc, o\.loc\)/, '[4:P1.1]'); assert.match(Mg, /or q\.n_valid > o\.mn or exists \(/, '[4:P0.1]'); assert.ok(!/vf_stations\?/.test(SRC), 'ο συλλέκτης δεν γράφει θέσεις σταθμών με χωριστή κλήση');
  assert.match(Mg, /grant select, insert, update, delete on public\.%I to service_role/); assert.match(Mg, /grant execute on function public\.vf_store_run\(jsonb\) to service_role/); assert.match(Mg, /grant execute on function public\.vf_store_obs\(jsonb\) to service_role/);
  assert.equal((C.match(/cron\.schedule\(/g) || []).length, 3); assert.match(C, /vault\.decrypted_secrets where name = 'cron_secret'/); assert.ok(!/x-cron-secret',\s*'[0-9a-f]{8,}/.test(C));
  assert.match(S('2026-12-20-wave-verif-rollback.sql'), /cron\.unschedule/); assert.match(S('2026-12-20-wave-verif-rollback.sql'), /drop function if exists public\.vf_store_run\(jsonb\)/);
  const T = fs.readFileSync(path.join(ROOT, 'tests/sql/wave-verif.test.sql'), 'utf8'); assert.ok(!/'20\d\d-\d\d-\d\d/.test(T), '[P2] το SQL test δεν έχει σταθερές ημερομηνίες');
});

test('edge-deploy.yml: το vf-collect ανεβαίνει μόνο όταν επιλεγεί ρητά· το «both» μένει quick-processor + watch (δηλωμένη αλλαγή workflow, Dinos 20/12 15:47)', () => {
  const w = fs.readFileSync(path.join(ROOT, '.github/workflows/edge-deploy.yml'), 'utf8');
  assert.match(w, /options: \[quick-processor, watch, both, vf-collect\]/); assert.match(w, /default: quick-processor/);
  assert.match(w, /\[ "\$T" = vf-collect \] && dep vf-collect vf-collect-index\.ts/); assert.match(w, /\[ "\$T" = vf-collect \] && chk vf-collect vf-collect-index\.ts/);
  assert.match(w, /\[ "\$T" = quick-processor -o "\$T" = both \] && dep quick-processor quick-processor-index\.ts/); assert.match(w, /\[ "\$T" = watch -o "\$T" = both \] && dep watch watch-edge-index\.ts/);
  assert.ok(!/both \] && dep vf-collect/.test(w)); assert.match(w, /^on:\n  workflow_dispatch:/m); assert.doesNotMatch(w, /^\s+push:/m);
});
