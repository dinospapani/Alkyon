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

test('server baro: Garmin series (seconds, ambient hPa) → private wbaro record, MSL with the altitude, 15′ buckets, merged with what exists, 48 h max', async () => {
  const W = await load('watch-index.ts'); const t = Date.parse('2026-12-06T09:00:00Z');
  const old = { pts: [[t - 50 * H, 1010], [t - 2 * H, 1012.0], [t - 1.75 * H, 1012.1]] };
  const d = srv(t, { wbaro: old });
  const s = Math.round(t / 1000);
  const r = await post(W, d.F, t, { kind: 'baro', alt: 0, lat: 34.712, lon: 33.051, pts: [[s, 1013.2], [s - 900, 1013.0], [s - 7200, 1012.4], [s - 99999999, 1000], [s, 5000]] });
  assert.equal(r.status, 200); const j = await r.json(); assert.equal(j.ok, 1);
  assert.equal(d.posts.length, 1); const row = d.posts[0].rows[0];
  assert.equal(row.kind, 'wbaro'); assert.equal(row.id, 'main'); assert.equal(row.user_id, UID); assert.match(d.posts[0].prefer, /merge-duplicates/);
  assert.deepEqual(row.data.pts, [[t - 2 * H, 1012.4], [t - 1.75 * H, 1012.1], [t - Q, 1013], [t, 1013.2]], 'old >48 h dropped, same bucket overwritten by the new value, nonsense dropped, sorted');
  assert.equal(row.data.lat, 34.71); assert.equal(row.data.lon, 33.05);
  /* 300 m υψόμετρο: ~ +35 hPa στη στάθμη της θάλασσας */
  const d2 = srv(t); await post(W, d2.F, t, { kind: 'baro', alt: 300, pts: [[s, 978.0]] });
  const v = d2.posts[0].rows[0].data.pts[0][1]; assert.ok(v > 1012 && v < 1015, String(v));
  /* τίποτα έγκυρο → 200 χωρίς εγγραφή (το παρασκήνιο δεν ξαναστέλνει) */
  const d3 = srv(t); const r3 = await post(W, d3.F, t, { kind: 'baro', pts: [[s, 2000]] }); assert.equal(r3.status, 200); assert.equal(d3.posts.length, 0);
  /* ποτέ ψάρι */
  assert.ok(![...d.posts, ...d2.posts].some(p => p.rows.some(x => x.kind === 'bites')));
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

test('phone: wbPick keeps only a nearby, sane, recent series (60 km, ±8 hPa from the model, 1 h for the text line) and finds the 3 h change', () => {
  const FV = SRC('v4/forecast-view.js'); const i = FV.indexOf('function wbPick('); let d = 0, j = FV.indexOf('{', i), e = -1;
  for (let k = j; k < FV.length; k++) { if (FV[k] === '{') d++; else if (FV[k] === '}') { d--; if (!d) { e = k + 1; break; } } }
  const wbPick = new Function(FV.slice(i, e) + '\nreturn wbPick;')();
  const now = Date.parse('2026-12-06T09:00:00Z'), P = { lat: 34.7, lon: 33.0 };
  const pts = []; for (let k = 16; k >= 0; k--) pts.push([now - k * Q - 300e3, 1010 + (16 - k) * 0.2]);
  const r = wbPick({ pts, lat: 34.72, lon: 33.05 }, P, 1012.5, now);
  assert.ok(r && r.fresh); assert.equal(r.pts.length, 17); assert.equal(r.last[1], 1013.2); assert.equal(r.d3, 2.4);
  assert.equal(wbPick({ pts, lat: 35.5, lon: 33.0 }, P, 1012.5, now), null, 'far away (89 km)');
  assert.equal(wbPick({ pts, lat: 34.72, lon: 33.05 }, P, 1002, now), null, 'more than 8 hPa from the model');
  const st = wbPick({ pts: pts.map(q => [q[0] - 2 * H, q[1]]), lat: 34.72, lon: 33.05 }, P, 1012.5, now);
  assert.ok(st && !st.fresh, 'older than 1 h: chart yes, text line no');
  assert.equal(wbPick(null, P, 1012, now), null);
});

test('phone: chart draws the measured line (pml) on the same hPa scale, legend «⌚ Measured (Garmin)»; text line only without a phone barometer; score untouched', () => {
  const PW = SRC('v4/pwchart.js'), FV = SRC('v4/forecast-view.js');
  assert.match(PW, /\.concat\(meas\.map\(function\(m\)\{ return m\[1\]; \}\)\)\.concat\(meas2\.map\(function\(m\)\{ return m\[1\]; \}\)\), pmin=/, 'meas (Garmin) and meas2 (phone, catch-baro3) widen the hPa scale');
  assert.match(PW, /class:'pml'/); assert.match(PW, /hasMeas:meas\.length>=2/);
  assert.match(FV, /meas:wb&&wb\.pts/); assert.match(FV, /T\('⌚ Μετρημένη \(Garmin\)','⌚ Measured \(Garmin\)'\)/);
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
