/* trip-one (1/12/2026, θέλει έγκριση/deploy/upload): μία έξοδος όταν ψαρεύεις με κινητό και ρολόι. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { pathToFileURL } from 'node:url';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
let seq = 0;
async function load(file) {
  const tmp = path.join(ROOT, 'tests', 'unit', '.tmp-trip1-' + process.pid + '-' + (seq++) + '.mjs');
  fs.writeFileSync(tmp, SRC(file));
  try { return await import(pathToFileURL(tmp).href); } finally { fs.unlinkSync(tmp); }
}
process.env.SUPABASE_URL = 'https://x.supabase.co'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'k';

function srv(now) {
  const posts = [];
  const res = (o, st = 200) => ({ ok: st < 300, status: st, json: async () => o, text: async () => JSON.stringify(o) });
  const F = async (url, opt = {}) => { url = String(url); const m = opt.method || 'GET', u = new URL(url);
    if (u.pathname.endsWith('/watch_links')) { if (m === 'PATCH') return res({}, 204); return res([{ user_id: 'u1', lang: 'el', last_used_at: new Date(now).toISOString() }]); }
    if (u.pathname.endsWith('/watch_auth_fail')) return res([]);
    if (m === 'POST' && u.pathname.endsWith('/records')) { posts.push({ prefer: (opt.headers || {}).Prefer || '', rows: JSON.parse(opt.body) }); return res({}, 201); }
    return res([]); };
  return { F, posts };
}
const post = (W, F, t, b) => W.handle(new Request('https://x/functions/v1/watch', { method: 'POST', headers: { 'x-forwarded-for': '1.1.1.1' }, body: JSON.stringify({ code: 'ABCD2345', ...b }) }), F, t);

test('server: tstart writes one private wlive record (upsert), never a fish; trip end marks it off', async () => {
  const W = await load('watch-index.ts'); const t = Date.parse('2026-12-01T09:00:00Z'); const d = srv(t);
  const r = await post(W, d.F, t, { kind: 'tstart', tid: 'wt1796114643', ts: Math.round(t / 1000) - 60, tz: 120 });
  assert.equal(r.status, 200);
  assert.equal(d.posts.length, 1); const row = d.posts[0].rows[0];
  assert.equal(row.kind, 'wlive'); assert.equal(row.id, 'main'); assert.equal(row.data.tid, 'wt1796114643'); assert.equal(row.data.on, 1);
  assert.match(d.posts[0].prefer, /merge-duplicates/);
  assert.ok(!d.posts.some(p => p.rows.some(x => x.kind === 'bites')), 'tstart must never become a catch');
  const e = await post(W, d.F, t + 3600e3, { kind: 'trip', tid: 'trip-mk2x9', ts: Math.round(t / 1000), te: Math.round(t / 1000) + 3600, tz: 120, n: 2, pts: [] });
  assert.equal(e.status, 200);
  const trip = d.posts.find(p => p.rows[0].kind === 'trips').rows[0];
  assert.equal(trip.id, 'trip-mk2x9', 'a phone trip id keeps its dash');
  const off = d.posts.filter(p => p.rows[0].kind === 'wlive').pop().rows[0];
  assert.equal(off.data.on, 0); assert.equal(off.data.tid, 'trip-mk2x9');
});

test('server: a bad tstart is answered 200 (the watch would otherwise keep it in its queue forever)', async () => {
  const W = await load('watch-index.ts'); const t = Date.parse('2026-12-01T09:00:00Z'); const d = srv(t);
  const r = await post(W, d.F, t, { kind: 'tstart', tid: '', ts: 5 });
  assert.equal(r.status, 200); assert.equal(d.posts.length, 0);
});

test('server: GET gives the phone trip (pt) and tv only to the linked user; edge copy rebuilt', () => {
  const w = SRC('watch-index.ts');
  assert.match(w, /pt:data->alkyon-trip-live/); assert.match(w, /o = \{ \.\.\.o, pt: \{ id: tripId\(pt\.id\)/); assert.match(w, /let o = \{ \.\.\.v, tv: 1 \}/);
  assert.ok(SRC('watch-edge-index.ts').includes("kind: 'wlive'"), 'run build_edge.py');
  assert.ok(SRC('v4/store.js').includes("'alkyon-trip-live'"), 'the phone syncs its live trip in the account settings');
  assert.ok(!/wlive|alkyon-trip-live/.test(SRC('sql/2026-11-28-stage2-friends.sql')), 'friends never see it');
});

/* κινητό: τρέχει το πραγματικό v4/trip-watch.js με ψεύτικο store */
function phone({ trips = [], bites = [], safe = {} } = {}) {
  const L = new Map([['alkyon-safe', safe]]), recs = { trips: trips.slice(), bites: bites.slice() }, toasts = [], removed = [];
  const store = { raw: k => recs[k], get: (k, id) => recs[k].find(x => x.id === id) || null,
    save: (k, o) => { recs[k] = recs[k].filter(x => x.id !== o.id).concat([o]); return o.id; }, remove: (k, id) => { removed.push(k + ':' + id); recs[k] = recs[k].filter(x => x.id !== id); } };
  const B = { T: (a) => a, ls: { get: (k, d) => (L.has(k) ? L.get(k) : d), set: (k, v) => L.set(k, v) }, store, toast: m => toasts.push(m), emit() {}, on() {} };
  const ctx = { window: { AK: B }, document: { visibilityState: 'hidden', addEventListener() {} }, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, Date, JSON, Math, String, Object, Array };
  vm.runInNewContext(SRC('v4/trip-watch.js'), ctx);
  return { B, recs, toasts, removed, L };
}
const H = 3600e3, T0 = Date.parse('2026-12-01T08:00:00Z');

test('phone: a watch trip that overlaps a phone trip is merged into it (watch track only if the phone has none); its catches move', () => {
  const p = phone({ trips: [
    { id: 'p1', sid: 'trip-abc', startMs: T0, endMs: T0 + 2 * H, count: 3 },
    { id: 'wt1', sid: 'wt1', src: 'watch', startMs: T0 + 5 * 60e3, endMs: T0 + 2 * H + 60e3, track: [[34.7, 32.4, 1], [34.71, 32.41, 2]], km: 1.2 } ],
    bites: [{ id: 'c1', src: 'watch', trip: 'wt1' }, { id: 'c2', trip: 'trip-abc' }] });
  assert.equal(p.B.tripWatchMerge(), 1);
  assert.deepEqual(p.removed, ['trips:wt1']);
  const ph = p.recs.trips.find(t => t.id === 'p1');
  assert.equal(ph.track.length, 2); assert.equal(ph.km, 1.2); assert.equal(ph.garmin, 1); assert.equal(ph.endMs, T0 + 2 * H + 60e3);
  assert.equal(p.recs.bites.find(b => b.id === 'c1').trip, 'trip-abc');
  assert.equal(p.recs.trips.length, 1, 'one trip in the Logbook');
});

test('phone: same trip id (watch joined the phone trip) merges even without overlap; the phone’s own track wins', () => {
  const p = phone({ trips: [
    { id: 'p1', sid: 'trip-abc', startMs: T0, endMs: T0 + H, track: [[1, 1, 1], [1, 2, 2], [1, 3, 3]], km: 5 },
    { id: 'trip-abc', sid: 'trip-abc', src: 'watch', startMs: T0 + 3 * H, endMs: T0 + 4 * H, track: [[2, 2, 1], [2, 3, 2]], km: 1 } ] });
  assert.equal(p.B.tripWatchMerge(), 1);
  const ph = p.recs.trips.find(t => t.id === 'p1'); assert.equal(ph.km, 5); assert.equal(ph.track.length, 3);
});

test('phone: waits while the phone trip is still running; separate days are not merged', () => {
  const p = phone({ safe: { active: true, id: 'trip-now', start: Date.now() - H },
    trips: [{ id: 'wtA', sid: 'wtA', src: 'watch', startMs: Date.now() - 30 * 60e3, endMs: Date.now() - 60e3 }] });
  assert.equal(p.B.tripWatchMerge(), 0); assert.equal(p.removed.length, 0);
  const q = phone({ trips: [{ id: 'p1', sid: 'trip-x', startMs: T0, endMs: T0 + H }, { id: 'wtB', sid: 'wtB', src: 'watch', startMs: T0 + 24 * H, endMs: T0 + 25 * H }] });
  assert.equal(q.B.tripWatchMerge(), 0);
});

test('phone: publishes its live trip for the watch and clears it at the end', () => {
  const p = phone({ safe: { active: true, id: 'trip-abc', start: T0 } });
  const o = p.B.tripLiveSync(); assert.equal(o.id, 'trip-abc'); assert.equal(o.on, 1); assert.equal(o.s, T0);
  p.L.set('alkyon-safe', { active: false, id: 'trip-abc' }); p.B.tripLiveSync();
  assert.equal(p.L.get('alkyon-trip-live').on, 0);
});

test('phone: trip started on the watch → B.tripJoin with the same id; lure box from the last trip; watch catches with wt… ids get the lure', () => {
  const t = SRC('v4/trip.js');
  assert.match(t, /id:o\.id\|\|'trip-'/); assert.match(t, /B\.tripJoin=function\(tid,startMs\)/); assert.match(t, /fromWatch:1,due:Date\.now\(\)\+8\*3600e3,notify:false/);
  assert.match(SRC('v4/lure-watch.js'), /b\.trip!==s\.id&&!\/\^wt\/\.test\(b\.trip\)/);
  assert.ok(SRC('v4/index.html').includes('<script src="trip-watch.js"></script>')); assert.ok(SRC('v4/sw.js').includes("'trip-watch.js'"));
  const g = JSON.parse(SRC('watch/strings-garmin.json'));
  assert.equal(g.en.TripJoin, 'Same trip as phone|recording GPS'); assert.equal(g.el.TripJoin, 'Ίδια έξοδος με κινητό|καταγραφή GPS');
});
