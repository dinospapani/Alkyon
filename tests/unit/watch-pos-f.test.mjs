// watch-pos-f 1.14.235 (F + C, Dinos 9/12 17:43 σειρά, 19:33 «Γ»): θέση ρολογιών.
// Server: ψάρι χωρίς φρέσκο GPS → χωρίς θέση (pna:1), ποτέ «σκάφος» από μαντεψιά· πρόγνωση: GPS ρολογιού ≤ 30′ → κινητό ≤ 2 ώρες (ppos, μόνο ο ίδιος) → Spot → παλιό με σήμανση.
// Κινητό: συμπλήρωση από διαδρομή ±5′ / GPS κινητού ≤ 10′, αλλιώς «Άγνωστη θέση»· εκτός μάθησης· οι φίλοι δεν διαβάζουν ppos.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { pathToFileURL } from 'node:url';
import { ROOT } from './harness.mjs';
import { loadNew, fakeMeteo } from './score-load.mjs';

const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const NOW = '2026-11-09T04:00:00Z';
process.env.SUPABASE_URL = 'https://x.supabase.co'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'k';
let seq = 0;
async function load() {
  const tmp = path.join(ROOT, 'tests', 'unit', '.tmp-wposf-' + process.pid + '-' + (seq++) + '.mjs');
  fs.writeFileSync(tmp, SRC('watch-index.ts'));
  try { return await import(pathToFileURL(tmp).href); } finally { fs.unlinkSync(tmp); }
}
const UID = 'dc58a1b2-0000-4000-8000-000000000001';
const res = (o, st = 200) => ({ ok: st < 300, status: st, json: async () => o, text: async () => JSON.stringify(o) });
function srv(now, { ppos = null, settings = null, meteo = null } = {}) {
  const posts = [], om = [];
  const F = async (url, opt = {}) => { url = String(url); const m = opt.method || 'GET', u = new URL(url);
    if (url.includes('open-meteo')) { om.push(url); return meteo(url); }
    if (u.pathname.endsWith('/watch_links')) { if (m === 'PATCH') return res({}, 204); return res([{ user_id: UID, lang: 'el', last_used_at: new Date(now).toISOString() }]); }
    if (u.pathname.endsWith('/watch_auth_fail')) return res([]);
    if (m === 'POST' && u.pathname.endsWith('/records')) { posts.push(JSON.parse(opt.body)); return res({}, 201); }
    if (u.pathname.endsWith('/records') && /kind=eq\.ppos/.test(url)) { assert.match(url, new RegExp('user_id=eq\\.' + UID)); return res(ppos ? [{ data: ppos }] : []); }
    if (u.pathname.endsWith('/records') && /kind=eq\.settings/.test(url)) return res(settings ? [settings] : []);
    return res([]); };
  return { F, posts, om };
}
const post = (W, F, t, b) => W.handle(new Request('https://x/functions/v1/watch', { method: 'POST', headers: { 'x-forwarded-for': '1.1.1.1' }, body: JSON.stringify({ code: 'ABCD2345', ...b }) }), F, t);

test('server: catch with pna:1 is stored WITHOUT position (even if lat/lon sent), pna:1; no «boat» guess when the user has no profile setting', async () => {
  const W = await load(); const t = Date.parse(NOW); const d = srv(t);
  const r = await post(W, d.F, t, { kind: 'fish', ts: Math.round(t / 1000), lat: 35.05978, lon: 32.45975, pna: 1, tz: 120 });
  assert.equal((await r.json()).ok, 1);
  const row = d.posts.flat().find(x => x.kind === 'bites'); assert.ok(row);
  assert.equal(row.data.lat, null); assert.equal(row.data.lon, null); assert.equal(row.data.pna, 1);
  assert.equal(row.data.prof, null); assert.equal(row.data.pf, undefined);
});

test('server: catch with a fresh position keeps it; no pna', async () => {
  const W = await load(); const t = Date.parse(NOW); const d = srv(t);
  await post(W, d.F, t, { kind: 'fish', ts: Math.round(t / 1000), lat: 34.70001, lon: 32.99999, tz: 120 });
  const row = d.posts.flat().find(x => x.kind === 'bites');
  assert.equal(row.data.lat, 34.70001); assert.equal(row.data.lon, 32.99999); assert.equal(row.data.pna, undefined);
});

test('server source: no «boat» fallback for watch catches / trips any more (C)', () => {
  const s = SRC('watch-index.ts');
  assert.doesNotMatch(s, /prefsOf\(F, us, PFw\)\)\.prof \|\| 'boat'/);
  assert.match(s, /prof, \.\.\.\(prof \? \{ pf: 1 \} : \{\}\)/);
});

async function fcGet(W, F, t, qs) { const r = await W.handle(new Request('https://x/functions/v1/watch?code=ABCD2345&' + qs, { headers: { 'x-forwarded-for': '1.1.1.1' } }), F, t); return { st: r.status, j: await r.json() }; }
test('server forecast position: fresh watch GPS wins; old fix / no pa → phone position (≤ 2 h, same account) with pl; Spot; old with mark', async () => {
  const W = await load(); globalThis.__ALKYON_PF = loadNew({ now: NOW, storage: null }).PF;
  try {
    const t = Date.parse(NOW), M = fakeMeteo(51), ppos = { lat: 34.775, lon: 32.42, t: t - 40 * 60e3 };
    const lat = u => +new URL(u).searchParams.get('latitude');
    /* 1) GPS ρολογιού 5′ → η θέση του ρολογιού, χωρίς pl */
    let d = srv(t, { ppos, meteo: M }); let r = await fcGet(W, d.F, t, 'lat=35.06&lon=32.46&pk=g&pa=300');
    assert.equal(r.st, 200); assert.equal(r.j.pl, undefined); assert.ok(d.om.some(u => Math.abs(lat(u) - 35.06) < 0.02));
    /* 2) παλιό fix 3 μέρες → το κινητό (40′) */
    d = srv(t + 1, { ppos, meteo: M }); r = await fcGet(W, d.F, t + 1, 'lat=35.06&lon=32.46&pk=o&pa=259200');
    assert.deepEqual(r.j.pl, { src: 'p', age: 40 }); assert.ok(d.om.length === 0 || d.om.every(u => Math.abs(lat(u) - 34.775) < 0.02));
    /* 3) παλιά έκδοση ρολογιού (χωρίς pk/pa) → κινητό αν είναι φρέσκο */
    d = srv(t + 2, { ppos, meteo: M }); r = await fcGet(W, d.F, t + 2, 'lat=35.07&lon=32.47');
    assert.equal(r.j.pl.src, 'p');
    /* 4) κινητό πάνω από 2 ώρες → Spot του ρολογιού με σήμανση */
    d = srv(t + 3, { ppos: { ...ppos, t: t - 3 * 3600e3 }, meteo: M }); r = await fcGet(W, d.F, t + 3, 'lat=34.75&lon=32.42&pk=s');
    assert.deepEqual(r.j.pl, { src: 's' });
    /* 5) χωρίς κινητό, παλιό fix → σήμανση «παλιά θέση · πριν 3 μέρες» (ηλικία σε λεπτά) */
    d = srv(t + 4, { ppos: null, meteo: M }); r = await fcGet(W, d.F, t + 4, 'lat=35.06&lon=32.46&pk=o&pa=259200');
    assert.deepEqual(r.j.pl, { src: 'o', age: 4320 });
    /* 6) χωρίς κωδικό ρολογιού: κανένα ppos (δεν ξέρουμε λογαριασμό) → μόνο η σήμανση «παλιά θέση» */
    d = srv(t + 5, { ppos, meteo: M }); const r6 = await W.handle(new Request('https://x/functions/v1/watch?lat=35.06&lon=32.46&pk=o&pa=999999'), d.F, t + 5); const j6 = await r6.json();
    assert.equal(j6.pl.src, 'o'); assert.equal(d.posts.length, 0);
  } finally { delete globalThis.__ALKYON_PF; }
});

test('privacy: ppos is read only for the watch owner (user_id of the link code); friends cannot read records (friend_view gives species/time only)', () => {
  const s = SRC('watch-index.ts');
  assert.match(s, /records\?user_id=eq\.' \+ us\.user_id \+ '&kind=eq\.ppos/);
  const fv = SRC('sql/2026-11-28-stage2-friends.sql');
  assert.match(fv, /drop policy if exists records_friends_read on public\.records;/);
  assert.doesNotMatch(fv, /create policy records_friends_read/);
  assert.doesNotMatch(fv, /ppos/);
  const g = SRC('v4/garmin.js'); assert.match(g, /kind:'ppos',id:'main',data:\{lat:\+p\.lat\.toFixed\(3\),lon:\+p\.lon\.toFixed\(3\),t:p\.t\}/);
});

/* κινητό: posFill (διαδρομή ±5′, GPS κινητού ≤ 10′) */
const J = o => (o == null ? o : JSON.parse(JSON.stringify(o)));
function phoneCtx(now, ls0) {
  const store = Object.assign({}, ls0 || {}); const ls = { get: (k, d) => (k in store ? store[k] : d), set: (k, v) => { store[k] = v; } };
  const B = { h: () => ({}), T: (a) => a, EN: false, ls, on: () => {}, lastPos: () => store['alkyon-v4-pos'] || null, garmin: null };
  const win = { AK: B, setTimeout: () => 0, setInterval: () => 0, Date: class extends Date { constructor(...a) { if (a.length) super(...a); else super(now); } static now() { return now; } } };
  const ctx = vm.createContext({ window: win, Date: win.Date, setTimeout: win.setTimeout, setInterval: win.setInterval, Math, JSON, Object, Array, Uint8Array, crypto: { getRandomValues: a => a } });
  vm.runInContext(SRC('v4/garmin.js'), ctx); return B;
}
test('phone posFill: active-trip track ±5′ → track; saved trip with trackT → track; else phone GPS within 10′; else null (Unknown position)', () => {
  const now = Date.parse('2026-12-09T12:30:00Z'), ms = now - 2 * 60e3;
  let B = phoneCtx(now, { 'alkyon-track': { id: 'x', pts: [[34.7, 32.9, ms - 4 * 60e3], [34.71, 32.91, ms + 60e3]] } });
  assert.deepEqual(J(B.watchPosFill(ms, [])), { lat: 34.71, lon: 32.91, src: 'track' });
  B = phoneCtx(now, {}); const trip = { startMs: ms - 3600e3, endMs: ms + 600e3, track: [[34.5, 33.0], [34.52, 33.02]], trackT: [0, 3600 - 30] };
  assert.deepEqual(J(B.watchPosFill(ms, [trip])), { lat: 34.52, lon: 33.02, src: 'track' });
  B = phoneCtx(now, { 'alkyon-track': { pts: [[34.7, 32.9, ms - 20 * 60e3]] }, 'alkyon-v4-pos': { lat: 34.9, lon: 32.4, t: ms + 8 * 60e3 } });
  assert.deepEqual(J(B.watchPosFill(ms, [])), { lat: 34.9, lon: 32.4, src: 'phone' });
  B = phoneCtx(now, { 'alkyon-v4-pos': { lat: 34.9, lon: 32.4, t: ms - 30 * 60e3 } });
  assert.equal(B.watchPosFill(ms, []), null);
});

test('phone: catch with unknown position stays out of learning (advise act/misses) and the card offers «Add position»; conditions recomputed when a position is set', () => {
  const a = SRC('v4/advise.js'); assert.match(a, /!b\.miss&&!b\.gear&&!b\.pna/); assert.match(a, /b\.miss&&!b\.pna/);
  const l = SRC('v4/log-view.js'); assert.match(l, /Πρόσθεσε θέση','Add position'/); assert.match(l, /delete nx\.pna;[^\n]*\n[^\n]*AlkyonBiteWx\.ensure\(nx\)/);
  const g = SRC('v4/garmin.js'); assert.match(g, /o\.prof=tp\|\|\(o\.pf\?o\.prof:null\)\|\|B\.prof\(\);/); assert.match(g, /o\.pna=1;/);
});

test('version + «Τι νέο» 1.14.235 (EL/EN)', () => {
  /* sect-aim 1.14.236 (δηλωμένη αλλαγή): έκδοση ≥ 1.14.235, όχι ακριβώς ίδια (όπως τα άλλα unit tests) */
  const v = SRC('version.js').match(/ALKYON_VERSION='1\.14\.(\d+)'/); assert.ok(v && +v[1] >= 235, v && v[0]); assert.ok(SRC('v4/sw.js').includes("'alkyon4-1.14." + v[1] + "'"));
  const h = SRC('v4/help.js'); const i = h.indexOf("['1.14.235'"); assert.ok(i > 0); const line = h.slice(i, h.indexOf('\n', i)); assert.match(line, /Άγνωστη θέση/); assert.match(line, /Unknown position/);
});
