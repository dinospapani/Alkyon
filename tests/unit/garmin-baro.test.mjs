/* garmin-baro (6/12/2026, 1.14.141 + Garmin 1.12.30, θέλει έγκριση/deploy/upload): βαρόμετρο του Garmin στο κινητό,
   ελαφρύ ρώτημα σε έξοδο, λογαριασμός στο ρολόι και στο Προφίλ › Ρολόι. Ο βαθμός (AlkyonScore) δεν αλλάζει. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
let seq = 0;
async function load(file) {
  const tmp = path.join(ROOT, 'tests', 'unit', '.tmp-gbaro-' + process.pid + '-' + (seq++) + '.mjs');
  fs.writeFileSync(tmp, SRC(file));
  try { return await import(pathToFileURL(tmp).href); } finally { fs.unlinkSync(tmp); }
}
process.env.SUPABASE_URL = 'https://x.supabase.co'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'k';
const UID = 'dc58a1b2-0000-4000-8000-000000000001';
function srv(now, { wbaro = null, settings = null } = {}) {
  const posts = [], gets = [];
  const res = (o, st = 200) => ({ ok: st < 300, status: st, json: async () => o, text: async () => JSON.stringify(o) });
  const F = async (url, opt = {}) => { url = String(url); const m = opt.method || 'GET', u = new URL(url);
    if (u.pathname.endsWith('/watch_links')) { if (m === 'PATCH') return res({}, 204); return res([{ user_id: UID, lang: 'el', last_used_at: new Date(now).toISOString() }]); }
    if (u.pathname.endsWith('/watch_auth_fail')) return res([]);
    if (m === 'POST' && u.pathname.endsWith('/records')) { posts.push({ prefer: (opt.headers || {}).Prefer || '', rows: JSON.parse(opt.body) }); return res({}, 201); }
    gets.push(url);
    if (u.pathname.endsWith('/records') && /kind=eq\.wbaro/.test(url)) return res(wbaro ? [{ data: wbaro }] : []);
    if (u.pathname.endsWith('/records') && /kind=eq\.settings/.test(url)) return res(settings ? [settings] : []);
    if (/open-meteo|api\.open/.test(url)) throw new Error('no forecast in lite');
    return res([]); };
  return { F, posts, gets };
}
const post = (W, F, t, b) => W.handle(new Request('https://x/functions/v1/watch', { method: 'POST', headers: { 'x-forwarded-for': '1.1.1.1' }, body: JSON.stringify({ code: 'ABCD2345', ...b }) }), F, t);
const H = 3600e3, Q = 900e3;

/* ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ (watch-baro-j, Dinos 9/12 17:43): καμία διόρθωση υψομέτρου· ό,τι γράφτηκε δεν ξαναγράφεται· src ανά ρολόι, v:2· η παλιά σειρά κρατιέται ως inv */
test('server baro: watch series → private wbaro record v:2, NO altitude correction, written points never rewritten, 15′ buckets, 48 h max, old series kept as inv', async () => {
  const W = await load('watch-index.ts'); const t = Date.parse('2026-12-06T09:00:00Z');
  const s = Math.round(t / 1000);
  /* παλιά σειρά χωρίς v:2 (διπλό υψόμετρο) → κρατιέται ως inv, δεν ενώνεται */
  const old1 = { pts: [[t - 2 * H, 1042.2]], alt: 190 };
  const d = srv(t, { wbaro: old1 });
  const r = await post(W, d.F, t, { kind: 'baro', raw: 1, alt: 190, lat: 34.712, lon: 33.051, pts: [[s, 1019.2], [s - 900, 1019.0], [s - 99999999, 1000], [s, 5000]] });
  assert.equal(r.status, 200); const j = await r.json(); assert.equal(j.ok, 1);
  assert.equal(d.posts.length, 1); const row = d.posts[0].rows[0];
  assert.equal(row.kind, 'wbaro'); assert.equal(row.id, 'main'); assert.equal(row.user_id, UID); assert.match(d.posts[0].prefer, /merge-duplicates/);
  assert.deepEqual(row.data.pts, [[t - Q, 1019], [t, 1019.2]], 'alt ignored (no +23 hPa), nonsense dropped, sorted');
  assert.equal(row.data.v, 2); assert.equal(row.data.src, 'garmin'); assert.deepEqual(row.data.inv.pts, old1.pts); assert.equal(row.data.inv.why, 'alt-x2');
  assert.equal(row.data.lat, 34.71); assert.equal(row.data.lon, 33.05);
  /* v:2 υπάρχει → ίδιο τέταρτο ΔΕΝ ξαναγράφεται, νέο προστίθεται, >48 h φεύγει */
  const old2 = { v: 2, src: 'garmin', pts: [[t - 50 * H, 1010], [t - Q, 1018.0]] };
  const d2 = srv(t, { wbaro: old2 }); await post(W, d2.F, t, { kind: 'baro', raw: 1, alt: 300, pts: [[s - 900, 1030.0], [s, 1018.1]] });
  assert.deepEqual(d2.posts[0].rows[0].data.pts, [[t - Q, 1018.0], [t, 1018.1]], 'written point kept, alt 300 changes nothing');
  /* Apple Watch / Wear OS: src από το dev */
  const d4 = srv(t); await post(W, d4.F, t, { kind: 'baro', raw: 1, dev: 'wearos', alt: 0, pts: [[s, 1013.0]] }); assert.equal(d4.posts[0].rows[0].data.src, 'wearos');
  /* τίποτα έγκυρο → 200 χωρίς εγγραφή (το παρασκήνιο δεν ξαναστέλνει) */
  const d3 = srv(t); const r3 = await post(W, d3.F, t, { kind: 'baro', raw: 1, pts: [[s, 2000]] }); assert.equal(r3.status, 200); assert.equal(d3.posts.length, 0);
  /* watch-baro-a 1.14.240 (δηλωμένη αλλαγή test): χωρίς raw:1 (εκτός εξόδου) → 200 skip, τίποτα δεν γράφεται */
  const d5 = srv(t); const r5 = await post(W, d5.F, t, { kind: 'baro', pts: [[s, 1019.0]] }); assert.equal(r5.status, 200); assert.equal(d5.posts.length, 0);
  /* ποτέ ψάρι */
  assert.ok(![...d.posts, ...d2.posts].some(p => p.rows.some(x => x.kind === 'bites')));
  /* κανένα υψόμετρο στον κώδικα του baro */
  const w = SRC('watch-index.ts'), b0 = w.indexOf("if (b.kind === 'baro') {"), b1 = w.indexOf("if (b.kind === 'undo'", b0);
  assert.ok(!/0\.0065|5\.255|b\.alt/.test(w.slice(b0, b1)), 'no altitude formula in the baro handler');
});

test('server lite: GET lite=1 with code gives only the trip part (pt/pe/lw/ua), no forecast; without a valid code 403', async () => {
  const W = await load('watch-index.ts'); const t = Date.parse('2026-12-06T09:00:00Z');
  const d = srv(t, { settings: { lw: { n: 'Pink', s: '', x: 'Blue', t: t - 60e3 }, pt: { on: 1, id: 'trip-ab12', s: t - 600e3 } } });
  const r = await W.handle(new Request('https://x/functions/v1/watch?lat=34.7&lon=33.0&code=ABCD2345&lite=1', { headers: { 'x-forwarded-for': '1.1.1.1' } }), d.F, t);
  assert.equal(r.status, 200); const j = await r.json();
  assert.equal(j.lite, 1); assert.equal(j.tv, 1); assert.equal(j.ua, 'dc58'); assert.equal(j.pt.id, 'trip-ab12'); assert.equal(j.lw.n, 'Pink');
  assert.ok(!('days' in j) && !('hrs' in j), 'no forecast in the lite answer');
  assert.ok(!d.gets.some(u => /open-meteo/.test(u)), 'no weather fetch');
  const W2 = await load('watch-index.ts');
  const bad = async (url, opt = {}) => { const u = new URL(String(url)); if (u.pathname.endsWith('/watch_links')) return { ok: true, status: 200, json: async () => [] }; return { ok: true, status: 200, json: async () => [] }; };
  const r2 = await W2.handle(new Request('https://x/functions/v1/watch?lat=34.7&lon=33.0&code=ZZZZ9999&lite=1', { headers: { 'x-forwarded-for': '2.2.2.2' } }), bad, t);
  assert.equal(r2.status, 403);
});

test('server: the full GET also carries ua (account tag) through the same syncOf; the edge copy is rebuilt', () => {
  const w = SRC('watch-index.ts'), e = SRC('watch-edge-index.ts');
  assert.match(w, /o = await syncOf\(us, o\);/); assert.match(w, /ua: String\(us\.user_id \|\| ''\)/);
  for (const x of ["kind: 'wbaro'", "q.get('lite') === '1'", 'const syncOf = async (us, o) =>']) assert.ok(e.includes(x), 'watch-edge-index.ts must be rebuilt: ' + x);
});

/* ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ (watch-baro-j): wbPick δέχεται ωριαία σειρά μοντέλου και κρατά μόνο τις αλλαγές του ρολογιού (επίπεδο μοντέλο/σταθμός)· όχι πια κόψιμο ±8 hPa· μόνο v:2 */
test('phone: wbPick: only v:2, nearby (60 km); level from the model (+ station bias), changes from the watch; 3 h change; 1 h for the text line', async () => {
  const FV = SRC('v4/forecast-view.js'); const i = FV.indexOf('function wbPick('); let d = 0, j = FV.indexOf('{', i), e = -1;
  for (let k = j; k < FV.length; k++) { if (FV[k] === '{') d++; else if (FV[k] === '}') { d--; if (!d) { e = k + 1; break; } } }
  const g = { navigator: {} }; (await import('node:vm')).runInNewContext(SRC('v4/pdyn.js'), Object.assign(g, { window: g, globalThis: g }));
  const wbPick = new Function('window', FV.slice(i, e) + '\nreturn wbPick;')({ AlkyonPdyn: g.AlkyonPdyn });
  const now = Date.parse('2026-12-06T09:00:00Z'), P = { lat: 34.7, lon: 33.0 };
  const pts = []; for (let k = 16; k >= 0; k--) pts.push([now - k * Q - 300e3, 1033 + (16 - k) * 0.2]);   /* +23 hPa πάνω από το μοντέλο, ανεβαίνει 0,2/15′ */
  const model = []; for (let k = -6; k <= 2; k++) model.push([now + k * H, 1012.5]);
  const r = wbPick({ pts, lat: 34.72, lon: 33.05, v: 2 }, P, model, now);
  assert.ok(r && r.fresh); assert.equal(r.pts.length, 17); assert.ok(Math.abs(r.last[1] - (1012.5 + 1.6)) < 0.2, String(r.last[1])); assert.equal(r.d3, 2.4);
  const rb = wbPick({ pts, lat: 34.72, lon: 33.05, v: 2 }, P, model, now, 1.5); assert.ok(Math.abs(rb.last[1] - r.last[1] - 1.5) < 0.05, 'station bias shifts the level');
  assert.equal(wbPick({ pts, lat: 35.5, lon: 33.0, v: 2 }, P, model, now), null, 'far away (89 km)');
  assert.equal(wbPick({ pts, lat: 34.72, lon: 33.05 }, P, model, now), null, 'old series without v:2');
  const st = wbPick({ pts: pts.map(q => [q[0] - 2 * H, q[1]]), lat: 34.72, lon: 33.05, v: 2 }, P, model, now);
  assert.ok(st && !st.fresh, 'older than 1 h: chart yes, text line no');
  assert.equal(wbPick(null, P, model, now), null);
});

test('phone: chart draws the measured line (pml) on the same hPa scale, legend «⌚ Measured (Garmin)»; text line only without a phone barometer; score untouched', () => {
  const PW = SRC('v4/pwchart.js'), FV = SRC('v4/forecast-view.js');
  assert.match(PW, /\.concat\(meas\.map\(function\(m\)\{ return m\[1\]; \}\)\)\.concat\(meas2\.map\(function\(m\)\{ return m\[1\]; \}\)\), pmin=/, 'meas (Garmin) and meas2 (phone, catch-baro3) widen the hPa scale');
  assert.match(PW, /class:'pml'/); assert.match(PW, /hasMeas:meas\.length>=2/);
  assert.match(FV, /meas:wb&&wb\.pts/); assert.match(FV, /T\('⌚ Μετρημένη \(','⌚ Measured \('\)\+wbName\(wb&&wb\.src\)/);   /* ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ: όνομα ρολογιού */
  assert.match(FV, /ph=l&&Date\.now\(\)-l\.t<=45\*60000; if\(ph\|\|!wb\|\|!wb\.fresh\) return;/);
  assert.match(FV, /records\?kind=eq\.wbaro&id=eq\.main&deleted=eq\.false&select=data&limit=1/);
  for (const f of ['score-core.js', 'score-config.js', 'forecast.js']) assert.ok(!SRC(f).includes('wbaro'), f + ' must not use the watch barometer');
});

test('phone: Profile › Watch shows the account tag and warns when the code was not used by a watch in 24 h', () => {
  const G = SRC('v4/garmin.js');
  assert.match(G, /watch_links\?code=eq\.'\+encodeURIComponent\(code\)\+'&select=last_used_at&limit=1'/);
  assert.match(G, /ok=lu&&Date\.now\(\)-lu<=24\*3600000/); assert.match(G, /class:'wn gmwarn'/);
  assert.match(G, /«Καταγράφηκε · /); assert.match(G, /«Saved · /);
});

test('privacy: wbaro is private (friends policies list bites/spots only), never in contributions', () => {
  assert.ok(!/wbaro/.test(SRC('sql/2026-11-28-stage2-friends.sql')));
  assert.ok(!SRC('v4/contrib.js').includes('wbaro'));
});

test('Garmin strings mirror: PressChart (Forecast / Πρόγνωση) and the generated Apple Watch / Wear OS strings are in step', () => {
  const g = JSON.parse(SRC('watch/strings-garmin.json'));
  assert.equal(g.en.PressChart, 'Forecast'); assert.equal(g.el.PressChart, 'Πρόγνωση');
  for (const f of ['ios/App/AlkyonShared/Strings.swift', 'android/wear/src/main/java/com/alkyonfishing/app/wear/S.kt']) assert.ok(SRC(f).includes('PressChart'), f);
});

test('garmin-baro: «What\'s new» 1.14.141 ΕΛ/EN, How it works updated, version', () => {
  const Hh = SRC('v4/help.js');
  assert.match(Hh, /\['1\.14\.141',\[T\('Ρολόι Garmin: το βαρόμετρο/); assert.match(Hh, /«⌚ Measured \(Garmin\)» line next to the forecast/);
  assert.match(Hh, /η καμπύλη «Πρόγνωση» είναι από τώρα και μετά/);
  const v = SRC('version.js').match(/ALKYON_VERSION='([\d.]+)'/)[1]; assert.ok(SRC('v4/sw.js').includes("'alkyon4-" + v + "'"));
});
