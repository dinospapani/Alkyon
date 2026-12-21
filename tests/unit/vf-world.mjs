/* Κοινός ψεύτικος κόσμος για τα tests του συλλέκτη «vf-collect» (m-wave-1b, m-wave-p2): ψεύτικο Open-Meteo, METAR, ΤΜ και ψεύτικο PostgREST.
   Τίποτα δεν βγαίνει στο δίκτυο. Οι δύο RPC μιμούνται τις συναρτήσεις SQL (που ελέγχονται χωριστά σε πραγματική Postgres, tests/sql). */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './harness.mjs';

export const SRC = fs.readFileSync(path.join(ROOT, 'vf-collect-index.ts'), 'utf8');
const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'vf-')), 'vf.mjs'); fs.writeFileSync(tmp, SRC);
export const V = await import(pathToFileURL(tmp).href);

export const H = 3600e3, RUN = Date.parse('2026-12-20T06:00:00Z'), AV = RUN + 6 * H + 8 * 60e3, T1 = AV + 11 * 60e3;   /* διαθέσιμο 12:08, πρώτη λήψη 12:19 */
export const ENV = { SUPABASE_URL: 'https://x.supabase.co', SERVICE_KEY: 'svc', CRON_SECRET: 'cs' };
export const res = (o, st = 200) => new Response(o == null ? '' : typeof o === 'string' ? o : JSON.stringify(o), { status: st });
export const hourIso = ms => new Date(ms).toISOString().slice(0, 16);
export const M = c => V.MODELS.find(m => m.code === c);
const NAT = { ecmwf_ifs025: 10800, ecmwf_aifs025_single: 21600, meteofrance_wave: 10800, ecmwf_wam025: 10800 };

/* Ψεύτικος κόσμος. Το Single Runs «ξέρει» το run που του ζητάς· το Forecast API δίνει ό,τι λέει το w.apiRun (το run που πραγματικά έχει ο server). */
export function world(o = {}) {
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
      /* w.dry(lat, lon) → 'null' = κόμβος χωρίς κελί θάλασσας (όλες οι τιμές null) · 'far' = το API έδωσε κελί πολύ μακριά (m-wave-grid) */
      const lo = +q.get('longitude').split(',')[p], dry = w.dry ? w.dry(+la, lo) : null;
      if (dry === 'null') for (const k of Object.keys(h)) if (k !== 'time') h[k] = h[k].map(() => null);
      out.push({ latitude: +la + (dry === 'far' ? 1.5 : sel === 'sea' ? -0.03 : 0.02), longitude: lo + 0.01, ...(p ? { location_id: p } : {}), hourly_units: u, hourly: h });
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
      if (w.only && !w.only.includes(md.code)) return res({ last_run_initialisation_time: RUN / 1000, last_run_availability_time: (RUN + 4000 * H) / 1000, data_end_time: (RUN + 400 * H) / 1000 });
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
      if (w.oldSql) {   /* η συνάρτηση του 2026-12-20: μόνο η πρώτη διόρθωση, χωρίς ιστορικό */
        for (const r0 of body.p.rows) { const r = { ...r0, loc: locs[r0.station + '|' + r0.src] ?? null }, k = r.station + '|' + r.t + '|' + r.src + '|' + r.sensor, o = w.obs.get(k);
          if (!o) { w.obs.set(k, { ...r }); ins++; } else if (r.is_cor && !o.is_cor) { w.obs.set(k, { ...r, loc: r.loc ?? o.loc, retrieved_utc: o.retrieved_utc, updated_utc: r.retrieved_utc }); cor++; } }
        return res({ inserted: ins, corrected: cor, moved }); }
      /* η συνάρτηση του …-p2: μία-μία σε σταθερή σειρά (κανονικό πριν από διόρθωση, μετά κατά ώρα παραλαβής με τις αχρονολόγητες πρώτες) */
      const bys = {}; let held = 0, capped = 0, over = 0; const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0), nf = v => (v == null ? '' : v);
      const sorted = body.p.rows.map(r0 => ({ receipt_utc: null, sensor: '', ...r0, loc: locs[r0.station + '|' + r0.src] ?? null }))
        .sort((a, b) => cmp(a.station, b.station) || cmp(a.t, b.t) || cmp(a.src, b.src) || cmp(a.sensor, b.sensor) || cmp(+!!a.is_cor, +!!b.is_cor) || cmp(nf(a.receipt_utc), nf(b.receipt_utc)) || cmp(nf(a.raw), nf(b.raw)));
      const snap = o => ({ ws: o.ws, wd: o.wd, raw: o.raw, is_cor: !!o.is_cor, receipt_utc: o.receipt_utc, receipt_seen_utc: o.receipt_seen_utc ?? null, loc: o.loc });
      for (const r of sorted) { const k = r.station + '|' + r.t + '|' + r.src + '|' + r.sensor, o = w.obs.get(k);
        if (!o) { const pv = [...w.obs.values()].filter(z => z.station === r.station && z.src === r.src && z.sensor === r.sensor && z.t < r.t).sort((x, y) => (x.t < y.t ? 1 : -1))[0];
          const same = pv && Date.parse(r.t) - Date.parse(pv.t) <= 3 * H && pv.loc === r.loc && pv.ws === r.ws && pv.wd === r.wd && !!pv.wd_vrb === !!r.wd_vrb;
          w.obs.set(k, { ...r, cor_n: 0, hist: null, rep: same ? pv.rep + 1 : 0 }); ins++; bys[r.src] = (bys[r.src] || 0) + 1; continue; }
        if (!r.is_cor) continue;
        const ofrom = o.updated_utc || o.retrieved_utc, later = (x, y) => (x > y ? x : y);
        if (r.raw != null && r.raw === o.raw) { if (o.receipt_utc == null && r.receipt_utc != null) { o.receipt_utc = r.receipt_utc; o.receipt_seen_utc = r.retrieved_utc; } continue; }
        if (r.raw != null && (o.hist || []).some(h => h.raw === r.raw)) {
          if (r.receipt_utc == null || o.hist.some(h => h.raw === r.raw && h.receipt_utc != null)) continue;
          o.hist = o.hist.map(h => (h.raw === r.raw && !h.applied && !h.rejudged ? { ...h, rejudged: r.retrieved_utc } : h)); }
        let newer, amb = false;
        if (!o.is_cor) newer = true; else if (r.raw == null) continue;
        else if (r.receipt_utc != null && o.receipt_utc != null) { newer = r.receipt_utc > o.receipt_utc; amb = r.receipt_utc === o.receipt_utc; }
        else if (r.receipt_utc != null) newer = true; else if (o.receipt_utc != null) newer = false; else { newer = r.retrieved_utc > ofrom; amb = r.retrieved_utc === ofrom; }
        if (newer && o.cor_n >= 5) { capped++; newer = false; }
        if (newer) { w.obs.set(k, { ...r, receipt_seen_utc: null, loc: r.loc ?? o.loc, retrieved_utc: o.retrieved_utc, updated_utc: later(r.retrieved_utc, ofrom), rep: o.rep, cor_n: o.cor_n + 1, hist: [...(o.hist || []), { ...snap(o), applied: true, from: ofrom, until: later(r.retrieved_utc, ofrom) }] }); cor++; }
        else if ((o.hist || []).filter(h => !h.applied).length < 12) { o.hist = [...(o.hist || []), { ...snap(r), applied: false, amb, seen: r.retrieved_utc }]; held++; }
        else over++; }
      return res({ inserted: ins, corrected: cor, moved, by_src: bys, held, capped, hist_overflow: over }); }
    if (tbl === 'vf_runs' && m === 'GET') return res(w.runs.map(r => ({ id: r.id, model_id: r.model_id, run_utc: r.run_utc, status: r.status, info: r.info })));
    if (tbl === 'vf_points' && m === 'GET') return res(w.points.map(p => ({ id: p.id, lat: p.lat, lon: p.lon })));
    if (tbl === 'vf_points') { w.points = body; return res(null, 201); }
    if (tbl === 'vf_models') { w.models = body; return res(null, 201); }
    if (tbl === 'job_state' && m === 'GET') { if (w.stateFail) return res({ message: 'boom' }, 503); const nm = new URL('https://x/' + pq).searchParams.get('name');
      /* select=…,alert:info->alert,… : μόνο τα πεδία του info που ζητήθηκαν, με το όνομα που ζητήθηκε (όπως το PostgREST) */
      if (/^in\./.test(nm)) { const pick = [...new URL('https://x/' + pq).searchParams.get('select').matchAll(/(\w+):info->(\w+)/g)];
        return res(nm.replace(/^in\.\(|\)$/g, '').split(',').map(n => w.state.get(n)).filter(Boolean).map(s => ({ name: s.name, last_try: s.last_try || null, last_ok: s.last_ok || null, ...Object.fromEntries(pick.map(([, as, f]) => [as, (s.info || {})[f] ?? null])) }))); }
      const s = w.state.get(nm.replace(/^eq\./, '')); return res(s ? [{ info: s.info }] : []); }
    /* upsert όπως στη βάση: στήλη που δεν στέλνεται (last_ok σε μη καθαρή εκτέλεση) κρατά την παλιά τιμή */
    if (tbl === 'job_state') { if (w.stateWriteFail) return res({ message: 'boom' }, 503); w.state.set(body.name, { ...(w.state.get(body.name) || {}), ...body }); return res(null, 201); }
    if (pq.startsWith('rpc/vf_grid_wet')) { if (w.wetFail) return res({ message: 'boom' }, 503); const ids = new Set(); for (const z of w.fc.values()) { const [rid, pt] = z.k.split('|'); const r = w.runs.find(x => String(x.id) === rid); if (r && r.model_id === body.p_model && +pt >= 1000) ids.add(+pt); } return res([...ids].sort((x, y) => x - y)); }
    throw new Error('unexpected db ' + m + ' ' + tbl);
  };
  w.fcCalls = c => w.calls.filter(u => /\/v1\/(forecast|marine)\?/.test(u) && !u.includes('single-runs-api') && (!c || u.includes('models=' + c + '&') || u.endsWith('models=' + c) || new URL(u).searchParams.get('models') === c));
  w.run = async (now, task = 'fc', env = ENV, hdr = { 'x-cron-secret': 'cs' }) => { w.now = now; const r = await V.handle(new Request('https://f/vf-collect?task=' + task, { method: 'POST', headers: hdr }), env, w.F, now); return { status: r.status, j: await r.json() }; };
  return w;
}
export const runOf = (w, code, runMs = RUN) => w.runs.find(z => z.model_id === M(code).id && Date.parse(z.run_utc) === runMs);
/* η τελευταία (πληρέστερη) έκδοση της σειράς· με ver → η συγκεκριμένη */
export const fcOf = (w, code, pt, v, runMs = RUN, ver) => { const r = runOf(w, code, runMs); if (!r) return undefined; const a = [...w.fc.values()].filter(z => z.k === r.id + '|' + pt + '|' + v); return ver ? a.find(z => z.ver === ver) : a[a.length - 1]; };
export const NS = V.POINTS.filter(p => p.kind === 'station').length, NSEA = V.POINTS.filter(p => p.kind === 'sea').length, NP = V.POINTS.length;

export const DOM = (t, obs, extra = '') => `<meteorology><stations><station><station_code>LCLK</station_code><station_latitude>34.873</station_latitude><station_longitude>33.617</station_longitude></station>
<station><station_code>CAVO_GRECO</station_code><station_latitude>34.971</station_latitude><station_longitude>34.0708</station_longitude></station>
<station><station_code>ZYGI</station_code><station_latitude>34.7413</station_latitude><station_longitude>33.3271</station_longitude></station></stations>
<observations><station_code>LCLK</station_code><date_time>${t} (Local Time)</date_time>${obs}</observations>
<observations><station_code>CAVO_GRECO</station_code><date_time>${t} (Local Time)</date_time><observation><observation_name>Wind Speed (10m)</observation_name><observation_value>0</observation_value><observation_unit>Knots</observation_unit></observation></observations>${extra}</meteorology>`;
export const ob = (n, v, u) => `<observation><observation_name>${n}</observation_name><observation_value>${v}</observation_value><observation_unit>${u}</observation_unit></observation>`;
