/* Alkyon · «vf-collect» — συλλέκτης επαλήθευσης προγνώσεων (Κύμα · Φάση 1Β, m-wave-1b, Dinos 20/12/2026 15:14 «Ναι εγκρίνω»).
   ΔΕΝ έχει γίνει deploy. Κάθε SQL, cron και deploy θέλει χωριστό «ναι». Σχέδιο: claude/alkyon-wave-1b-step0-2026-12-20.md.
   Τι κάνει (μόνο στον server, χωριστά από το quick-processor της ασφάλειας):
   - POST ?task=fc  (pg_cron ανά 15′): για κάθε μοντέλο διαβάζει το metadata του Open-Meteo· αν υπάρχει νέο run και έχουν περάσει 10′ από τη
     διαθεσιμότητά του, κατεβάζει την πρόγνωση για τα σημεία και τη γράφει ΜΙΑ φορά (vf_runs + vf_fc). runUTC, availableUTC, retrievedUTC.
   - POST ?task=obs (pg_cron ανά 10′): μετρήσεις σταθμών Κύπρου (METAR + Τμήμα Μετεωρολογίας) μέσω της function smart-api → vf_obs.
   Κανόνες: τιμή που λείπει = NULL, ποτέ 0 · μόνο ώρες από την ώρα του run και μετά · στο εγγενές βήμα του μοντέλου ·
   απευθείας στο Open-Meteo (όχι μέσω του Worker «wx», που στρογγυλεύει τη θέση και κρατά μνήμη) · με OM_KEY → customer-*.open-meteo.com.
   Το κλειδί δεν γράφεται ποτέ σε βάση, απάντηση ή log. Φρένα: VF_OFF=1 · βάση ≥ 350 MB → δεν γράφει νέες προγνώσεις.
   Το αρχείο είναι σκέτη JavaScript (χωρίς τύπους), ώστε να τρέχει ίδιο στο Deno και στα unit tests (Node). */
globalThis.__ALKYON_EDGE_BUILD = '76774a2e5b88';
export const WAIT_MS = 10 * 60e3;      /* αναμονή μετά το last_run_availability_time (σύσταση Open-Meteo: όλοι οι servers να έχουν το run) */
export const DB_STOP_MB = 350;         /* το Supabase Free έχει 500 MB */
export const MAX_TRIES = 6;            /* προσπάθειες για ελλιπές run (6 × 15′) */
export const BUDGET_MS = 40e3;         /* δεν ξεκινά νέο μοντέλο μετά από τόσο */
const T_META = 8000, T_FC = 25000, T_DB = 12000, T_OBS = 25000;

/* 25 σημεία: 16 παράκτιοι σταθμοί ανέμου (ακριβώς στη θέση του σταθμού) + 9 σημεία θάλασσας (ελεγμένα με το coast_cy.geojson). */
export const POINTS = [
  { id: 1, code: 'LCPH', name: 'Αεροδρόμιο Πάφου', lat: 34.7154, lon: 32.4791, kind: 'station', station: 'LCPH' },
  { id: 2, code: 'PAPHOS', name: 'Πάφος', lat: 34.7794, lon: 32.4385, kind: 'station', station: 'PAPHOS' },
  { id: 3, code: 'AKAMAS', name: 'Ακάμας', lat: 35.026, lon: 32.3289, kind: 'station', station: 'AKAMAS' },
  { id: 4, code: 'POLIS', name: 'Πόλη Χρυσοχούς', lat: 35.042, lon: 32.4372, kind: 'station', station: 'POLIS' },
  { id: 5, code: 'KPYRGOS', name: 'Κάτω Πύργος', lat: 35.1816, lon: 32.6871, kind: 'station', station: 'KPYRGOS' },
  { id: 6, code: 'AVDIMOU', name: 'Αυδήμου', lat: 34.6844, lon: 32.7574, kind: 'station', station: 'AVDIMOU' },
  { id: 7, code: 'LCRA', name: 'Ακρωτήρι', lat: 34.5904, lon: 32.9879, kind: 'station', station: 'LCRA' },
  { id: 8, code: 'LIMASSOL', name: 'Λεμεσός (λιμάνι)', lat: 34.6457, lon: 33.004, kind: 'station', station: 'LIMASSOL' },
  { id: 9, code: 'TEPAK', name: 'Λεμεσός (ΤΕΠΑΚ)', lat: 34.677, lon: 33.0375, kind: 'station', station: 'TEPAK' },
  { id: 10, code: 'PAREKLISIA', name: 'Παρεκκλησιά', lat: 34.7388, lon: 33.159, kind: 'station', station: 'PAREKLISIA' },
  { id: 11, code: 'PENTAKOMO', name: 'Πεντάκωμο', lat: 34.7076, lon: 33.2617, kind: 'station', station: 'PENTAKOMO' },
  { id: 12, code: 'ZYGI', name: 'Ζύγι', lat: 34.7413, lon: 33.3271, kind: 'station', station: 'ZYGI' },
  { id: 13, code: 'LCLK', name: 'Αεροδρόμιο Λάρνακας', lat: 34.8735, lon: 33.6173, kind: 'station', station: 'LCLK' },
  { id: 14, code: 'FANEROMENI', name: 'Λάρνακα', lat: 34.9116, lon: 33.6301, kind: 'station', station: 'FANEROMENI' },
  { id: 15, code: 'XYLOPHAGOU', name: 'Ξυλοφάγου', lat: 34.9778, lon: 33.838, kind: 'station', station: 'XYLOPHAGOU' },
  { id: 16, code: 'CAVO_GRECO', name: 'Κάβο Γκρέκο', lat: 34.971, lon: 34.0708, kind: 'station', station: 'CAVO_GRECO' },
  { id: 31, code: 'SEA_PAPHOS_W', name: 'Πάφος ανοιχτά (δυτικά)', lat: 34.72, lon: 32.33, kind: 'sea' },
  { id: 32, code: 'SEA_CHRYSOCHOU', name: 'Κόλπος Χρυσοχούς', lat: 35.08, lon: 32.42, kind: 'sea' },
  { id: 33, code: 'SEA_POMOS', name: 'Πωμός – Κάτω Πύργος', lat: 35.2, lon: 32.6, kind: 'sea' },
  { id: 34, code: 'SEA_EPISKOPI', name: 'Κόλπος Επισκοπής (Πισσούρι)', lat: 34.62, lon: 32.78, kind: 'sea' },
  { id: 35, code: 'SEA_AKROTIRI', name: 'Κόλπος Ακρωτηρίου (Λεμεσός)', lat: 34.62, lon: 33.08, kind: 'sea' },
  { id: 36, code: 'SEA_ZYGI', name: 'Ζύγι – Βασιλικό', lat: 34.68, lon: 33.33, kind: 'sea' },
  { id: 37, code: 'SEA_LARNACA', name: 'Κόλπος Λάρνακας', lat: 34.88, lon: 33.7, kind: 'sea' },
  { id: 38, code: 'SEA_AYIA_NAPA', name: 'Αγία Νάπα – Κάβο Γκρέκο', lat: 34.93, lon: 34.02, kind: 'sea' },
  { id: 39, code: 'SEA_PROTARAS', name: 'Πρωταράς (ανατολικά)', lat: 35.02, lon: 34.1, kind: 'sea' },
];

/* Μοντέλα. code = όπως το ζητά το API (&models=) · meta = φάκελος metadata (ελέγχθηκαν ζωντανά 20/12/2026 15:20: όλα απαντούν).
   icon_seamless στην Κύπρο = ICON-EU (run ανά 3 h) · gfs_seamless = GFS 0,13° · η προεπιλογή του Marine API στην Κύπρο = meteofrance_wave
   (ίδιες τιμές, ελέγχθηκε) · το ecmwf_wam025 δεν έχει τιμή σε μερικά παράκτια κελιά → και το ecmwf_wam (9 km). */
export const MODELS = [
  { id: 1, code: 'ecmwf_ifs025', kind: 'wind', meta: 'ecmwf_ifs025', hz: 168 },
  { id: 2, code: 'ecmwf_ifs', kind: 'wind', meta: 'ecmwf_ifs', hz: 168 },
  { id: 3, code: 'icon_seamless', kind: 'wind', meta: 'dwd_icon_eu', hz: 120 },
  { id: 4, code: 'gfs_seamless', kind: 'wind', meta: 'ncep_gfs013', hz: 168 },
  { id: 5, code: 'ecmwf_aifs025_single', kind: 'wind', meta: 'ecmwf_aifs025_single', hz: 168 },
  { id: 11, code: 'meteofrance_wave', kind: 'wave', meta: 'meteofrance_wave', hz: 168 },
  { id: 12, code: 'ecmwf_wam025', kind: 'wave', meta: 'ecmwf_wam025', hz: 168 },
  { id: 13, code: 'ecmwf_wam', kind: 'wave', meta: 'ecmwf_wam', hz: 168 },
];

/* [αριθμός, όνομα Open-Meteo, πολλαπλασιαστής]. Άνεμος σε kn ×10 · μοίρες · hPa ×10 · ύψος σε cm · περίοδος s ×10. */
export const VARS = {
  wind: [[1, 'wind_speed_10m', 10], [2, 'wind_direction_10m', 1], [3, 'wind_gusts_10m', 10], [4, 'pressure_msl', 10]],
  wave: [[10, 'wave_height', 100], [11, 'wave_direction', 1], [12, 'wave_period', 10], [13, 'wind_wave_height', 100], [14, 'wind_wave_direction', 1],
    [15, 'wind_wave_period', 10], [16, 'swell_wave_height', 100], [17, 'swell_wave_direction', 1], [18, 'swell_wave_period', 10]],
};
/* Μόνο Κύπρος: METAR LC?? και όλοι οι σταθμοί του Τμήματος Μετεωρολογίας. Τα ελληνικά METAR (LG??) του smart-api δεν γράφονται. */
export const isCy = s => !!s && (s.src === 'DoM' || /^LC[A-Z]{2}$/.test(String(s.id || '')));

const HOST = { wind: 'api', wave: 'marine-api' }, PATH = { wind: 'forecast', wave: 'marine' };
const J = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const iso = ms => new Date(ms).toISOString();
/* κλιμάκωση σε smallint· ό,τι δεν είναι αριθμός ή δεν χωρά → null (ποτέ 0) */
export function scale(v, k) { if (v == null || typeof v !== 'number' || !Number.isFinite(v)) return null; const x = Math.round(v * k); return x >= -32768 && x <= 32767 ? x : null; }
const tmo = async (F, url, opt, ms) => { const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms); try { return await F(url, { ...(opt || {}), signal: ac.signal }); } finally { clearTimeout(t); } };

export function metaUrl(m, key) {
  const h = HOST[m.kind];
  return key ? `https://customer-${h}.open-meteo.com/data/${m.meta}/static/meta.json?apikey=${encodeURIComponent(key)}` : `https://${h}.open-meteo.com/data/${m.meta}/static/meta.json`;
}
/* Οι ώρες πριν από το run ζητούνται μόνο για να βρεθεί η ώρα του run στη σειρά (το API μετρά από το «τώρα»)· δεν αποθηκεύονται. */
export function fcUrl(m, pts, key, now, runMs) {
  const past = Math.min(48, Math.max(1, Math.ceil((now - runMs) / 3600e3) + 1)), fut = Math.max(1, m.hz - past + 4);   /* φτάνει σίγουρα έως run + hz (το «τώρα» του API είναι η αρχή της τρέχουσας ώρας) */
  const q = 'latitude=' + pts.map(p => p.lat.toFixed(4)).join(',') + '&longitude=' + pts.map(p => p.lon.toFixed(4)).join(',') +
    '&hourly=' + VARS[m.kind].map(v => v[1]).join(',') + (m.kind === 'wind' ? '&wind_speed_unit=kn' : '') +
    '&timezone=UTC&past_hours=' + past + '&forecast_hours=' + fut + '&models=' + m.code;
  const h = HOST[m.kind], p = PATH[m.kind];
  return key ? `https://customer-${h}.open-meteo.com/v1/${p}?${q}&apikey=${encodeURIComponent(key)}` : `https://${h}.open-meteo.com/v1/${p}?${q}`;
}
export const pointsFor = m => POINTS.filter(p => m.kind === 'wind' || p.kind === 'sea');

/* Από την απάντηση ενός σημείου → γραμμές vf_fc. Κρατά μόνο ώρες ≥ run, ανά stepH ώρες από την ώρα του run, έως hz ώρες.
   Μεταβλητή χωρίς καμία τιμή (π.χ. ριπές στο AIFS, swell στο ECMWF WAM) δεν γράφεται. Χωρίς την ώρα του run στη σειρά → null (ελλιπές). */
export function rowsFor(m, pt, one, runMs, stepH) {
  const h = one && one.hourly; if (!h || !Array.isArray(h.time)) return null;
  const i0 = h.time.findIndex(t => Date.parse(t + ':00Z') === runMs); if (i0 < 0) return null;
  const out = [];
  for (const [vid, name, k] of VARS[m.kind]) {
    const a = h[name + '_' + m.code] || h[name]; if (!Array.isArray(a)) continue;
    const vals = []; let any = false;
    for (let i = i0; i < a.length && i - i0 <= m.hz; i += stepH) { const x = scale(a[i], k); if (x != null) any = true; vals.push(x); }
    while (vals.length && vals[vals.length - 1] == null) vals.pop();
    if (any) out.push({ point_id: pt.id, var: vid, t0: iso(runMs), step_min: stepH * 60, vals });
  }
  return out;
}

function db(env, F) {
  const H = { apikey: env.SERVICE_KEY, Authorization: 'Bearer ' + env.SERVICE_KEY, 'Content-Type': 'application/json' };
  return async (path, opt = {}) => {
    const r = await tmo(F, env.SUPABASE_URL + '/rest/v1/' + path, { ...opt, headers: { ...H, ...(opt.headers || {}) } }, T_DB);
    if (!r.ok) throw new Error('db ' + r.status + ' ' + path.split('?')[0]);
    const t = await r.text(); return t ? JSON.parse(t) : null;
  };
}
const UPS = { Prefer: 'resolution=merge-duplicates,return=minimal' };

export async function taskFc(env, F, now) {
  const sb = db(env, F), key = env.OM_KEY || '', t0 = Date.now(), res = { task: 'fc', models: {} };
  const since = iso(now - 3 * 86400e3);
  const have = await sb('vf_runs?select=id,model_id,run_utc,status,info&run_utc=gte.' + encodeURIComponent(since) + '&order=run_utc.desc&limit=400') || [];
  let synced = false, dbOk = null;
  for (const m of MODELS) {
    if (Date.now() - t0 > BUDGET_MS) { res.models[m.code] = 'later'; continue; }
    try {
      const mr = await tmo(F, metaUrl(m, key), null, T_META); if (!mr.ok) { res.models[m.code] = 'meta ' + mr.status; continue; }
      const mj = await mr.json(), runMs = mj.last_run_initialisation_time * 1000, avMs = (mj.last_run_availability_time || 0) * 1000;
      if (!Number.isFinite(runMs) || runMs <= 0 || runMs % 3600e3) { res.models[m.code] = 'meta bad'; continue; }
      if (now - runMs > 47 * 3600e3) { res.models[m.code] = 'old run'; continue; }
      const old = have.find(r => r.model_id === m.id && Date.parse(r.run_utc) === runMs), tries = old && old.info && +old.info.tries || 0;
      if (old && (old.status === 'ok' || tries >= MAX_TRIES)) { res.models[m.code] = 'have'; continue; }
      if (!avMs || now < avMs + WAIT_MS) { res.models[m.code] = 'wait'; continue; }
      if (dbOk == null) { const mb = await sb('rpc/vf_db_mb', { method: 'POST', body: '{}' }); dbOk = typeof mb === 'number' && mb < DB_STOP_MB; res.db_mb = mb; }
      if (!dbOk) { res.models[m.code] = 'db full'; res.stopped = true; continue; }
      if (!synced) { /* ο κώδικας είναι η μία πηγή για σημεία και μοντέλα· οι πίνακες ακολουθούν */
        await sb('vf_points?on_conflict=id', { method: 'POST', headers: UPS, body: JSON.stringify(POINTS.map(p => ({ id: p.id, code: p.code, name: p.name, lat: p.lat, lon: p.lon, kind: p.kind, station: p.station || null, wave: p.kind === 'sea' }))) });
        await sb('vf_models?on_conflict=id', { method: 'POST', headers: UPS, body: JSON.stringify(MODELS.map(x => ({ id: x.id, code: x.code, kind: x.kind, horizon_h: x.hz }))) });
        synced = true;
      }
      const pts = pointsFor(m), stepH = Math.max(1, Math.round((mj.temporal_resolution_seconds || 3600) / 3600));
      let rows = [], got = 0, err = null;
      try {
        const fr = await tmo(F, fcUrl(m, pts, key, now, runMs), null, T_FC);
        if (!fr.ok) err = 'fc ' + fr.status;
        else { const fj = await fr.json(), arr = Array.isArray(fj) ? fj : [fj];
          pts.forEach((p, i) => { const r = rowsFor(m, p, arr[i], runMs, stepH); if (r && r.length) { got++; rows = rows.concat(r); } }); }
      } catch (e) { err = 'fc net'; }
      const status = got === pts.length ? 'ok' : got ? 'partial' : 'failed';
      const head = { model_id: m.id, run_utc: iso(runMs), available_utc: iso(avMs), retrieved_utc: iso(now), status, n_points: got, info: { tries: tries + 1, step_h: stepH, ...(err ? { err } : {}) } };
      const ins = await sb('vf_runs?on_conflict=model_id,run_utc', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=representation' }, body: JSON.stringify(head) });
      const rid = ins && ins[0] && ins[0].id; if (rid == null) throw new Error('no run id');
      if (rows.length) await sb('vf_fc?on_conflict=run_id,point_id,var', { method: 'POST', headers: UPS, body: JSON.stringify(rows.map(r => ({ run_id: rid, ...r }))) });
      res.models[m.code] = status + ' ' + got + '/' + pts.length;
    } catch (e) { res.models[m.code] = 'error ' + String(e && e.message || e).slice(0, 60); }
  }
  return res;
}

const sm = (v, k) => scale(typeof v === 'number' ? v : null, k);
export async function taskObs(env, F, now) {
  const sb = db(env, F);
  const r = await tmo(F, (env.OBS_URL || env.SUPABASE_URL + '/functions/v1/smart-api'), { headers: { apikey: env.SERVICE_KEY, Authorization: 'Bearer ' + env.SERVICE_KEY } }, T_OBS);
  if (!r.ok) return { task: 'obs', error: 'obs ' + r.status };
  const list = await r.json(); if (!Array.isArray(list)) return { task: 'obs', error: 'obs shape' };
  const rows = [], st = new Map();
  for (const s of list) {
    if (!isCy(s)) continue; const t = Date.parse(s.t); if (!Number.isFinite(t) || t > now + 3600e3 || t < now - 6 * 3600e3) continue;
    const ws = sm(s.spd, 10); if (ws == null) continue;   /* χωρίς ταχύτητα δεν είναι μέτρηση ανέμου */
    const code = String(s.id), src = String(s.src);
    rows.push({ station: code, t: iso(t), src, ws, wd: sm(s.dir, 1), wg: sm(s.gust, 10), pres: sm(s.pres, 10), retrieved_utc: iso(now) });
    if (Number.isFinite(s.lat) && Number.isFinite(s.lon)) st.set(code + '|' + src, { code, src, name: s.name || code, lat: s.lat, lon: s.lon });
  }
  if (!rows.length) return { task: 'obs', n: 0 };
  /* η ίδια μέτρηση (σταθμός, ώρα, πηγή) δεν γράφεται δεύτερη φορά */
  await sb('vf_obs?on_conflict=station,t,src', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify(rows) });
  await sb('vf_stations?on_conflict=code,src', { method: 'POST', headers: UPS, body: JSON.stringify([...st.values()]) });
  return { task: 'obs', n: rows.length };
}

export async function handle(req, env, F = fetch, now = Date.now()) {
  const u = new URL(req.url);
  if (req.method === 'GET' && u.searchParams.has('build')) return J({ ok: true, build: globalThis.__ALKYON_EDGE_BUILD || null });
  if (req.method !== 'POST') return J({ error: 'method' }, 405);
  if (!env.CRON_SECRET || req.headers.get('x-cron-secret') !== env.CRON_SECRET) return J({ error: 'forbidden' }, 403);
  if (env.VF_OFF === '1') return J({ ok: true, off: true });
  const task = u.searchParams.get('task');
  try {
    if (task === 'fc') return J({ ok: true, ...(await taskFc(env, F, now)) });
    if (task === 'obs') return J({ ok: true, ...(await taskObs(env, F, now)) });
    return J({ error: 'task' }, 400);
  } catch (e) { return J({ ok: false, error: String(e && e.message || e).slice(0, 80) }, 500); }
}

if (typeof Deno !== 'undefined' && Deno.serve) {
  const g = k => Deno.env.get(k) || '';
  Deno.serve(req => handle(req, { SUPABASE_URL: g('SUPABASE_URL'), SERVICE_KEY: g('SERVICE_KEY') || g('SUPABASE_SERVICE_ROLE_KEY'), CRON_SECRET: g('CRON_SECRET'), OM_KEY: g('OM_KEY'), VF_OFF: g('VF_OFF'), OBS_URL: g('OBS_URL') }));
}
