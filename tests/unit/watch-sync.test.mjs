/* watch-sync (1/12/2026, θέλει έγκριση/deploy/upload): λήξη εξόδου ρολόι ↔ κινητό, ίδια σε Garmin, Apple Watch, Wear OS.
   Απόφαση Dinos: τέλος στο ρολόι → τέλος και στο κινητό (με «Αναίρεση»)· τέλος στο κινητό → τέλος και στο ρολόι (δόνηση, «Τέλος από το κινητό»). */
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
  const tmp = path.join(ROOT, 'tests', 'unit', '.tmp-wsync-' + process.pid + '-' + (seq++) + '.mjs');
  fs.writeFileSync(tmp, SRC(file));
  try { return await import(pathToFileURL(tmp).href); } finally { fs.unlinkSync(tmp); }
}
process.env.SUPABASE_URL = 'https://x.supabase.co'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'k';

function srv(now, live) {
  const posts = [], patches = [];
  const res = (o, st = 200) => ({ ok: st < 300, status: st, json: async () => o, text: async () => JSON.stringify(o) });
  const F = async (url, opt = {}) => { url = String(url); const m = opt.method || 'GET', u = new URL(url);
    if (u.pathname.endsWith('/watch_links')) { if (m === 'PATCH') return res({}, 204); return res([{ user_id: 'u1', lang: 'el', last_used_at: new Date(now).toISOString() }]); }
    if (u.pathname.endsWith('/watch_auth_fail')) return res([]);
    if (u.pathname.endsWith('/push_subs')) return res([{ id: 's1', sub: { endpoint: 'fcm:x', fcm: 'x' } }]);
    if (u.pathname.endsWith('/safety_trips') && m === 'PATCH') { patches.push({ q: u.search, body: JSON.parse(opt.body) }); return res({}, 204); }
    if (m === 'GET' && u.pathname.endsWith('/records') && /kind=eq\.settings/.test(u.search)) return res(live ? [{ pt: live, lw: null }] : []);
    if (m === 'POST' && u.pathname.endsWith('/records')) { posts.push(JSON.parse(opt.body)); return res({}, 201); }
    return res([]); };
  return { F, posts, patches };
}
const post = (W, F, t, b) => W.handle(new Request('https://x/functions/v1/watch', { method: 'POST', headers: { 'x-forwarded-for': '1.1.1.1' }, body: JSON.stringify({ code: 'ABCD2345', ...b }) }), F, t);
function pushMock() { const sent = []; globalThis.__ALKYON_PUSH = { sendNotification: async (sub, p) => { sent.push(JSON.parse(p)); return { statusCode: 200 }; } }; return sent; }

test('server: watch ends the phone’s trip (same id) → safety closed at once + push to the phone; other trips untouched', async () => {
  const W = await load('watch-index.ts'); const t = Date.parse('2026-12-01T12:00:00Z'), sent = pushMock();
  const d = srv(t, { id: 'trip-abc', s: t - 3600e3, on: 1, ws: 1, t: t - 3600e3 });
  const r = await post(W, d.F, t, { kind: 'trip', tid: 'trip-abc', ts: Math.round(t / 1000) - 3600, te: Math.round(t / 1000), tz: 120, n: 1, pts: [] });
  assert.equal(r.status, 200);
  assert.equal(d.patches.length, 1); assert.match(d.patches[0].q, /id=eq\.trip-abc/); assert.match(d.patches[0].q, /status=eq\.active/); assert.equal(d.patches[0].body.status, 'done');
  assert.equal(sent.length, 1); assert.match(sent[0].title, /τελείωσε από το ρολόι/);
  const off = d.posts.map(x => x[0]).filter(x => x.kind === 'wlive').pop(); assert.equal(off.data.on, 0);
  /* η έξοδος του κινητού είναι άλλη: τίποτα */
  const sent2 = pushMock(); const d2 = srv(t, { id: 'trip-other', s: t - 3600e3, on: 1, t: t });
  await post(W, d2.F, t, { kind: 'trip', tid: 'wt1796', ts: Math.round(t / 1000) - 3600, te: Math.round(t / 1000), n: 0, pts: [] });
  assert.equal(d2.patches.length, 0); assert.equal(sent2.length, 0);
  /* παλιό κινητό (1.14.116, χωρίς ws): η ασφάλεια ΔΕΝ κλείνει, γιατί το κινητό δεν θα έκλεινε την έξοδο */
  const sent3 = pushMock(); const d3 = srv(t, { id: 'trip-abc', s: t - 3600e3, on: 1, t: t });
  await post(W, d3.F, t, { kind: 'trip', tid: 'trip-abc', ts: Math.round(t / 1000) - 3600, te: Math.round(t / 1000), n: 0, pts: [] });
  assert.equal(d3.patches.length, 0); assert.equal(sent3.length, 0);
  delete globalThis.__ALKYON_PUSH;
});

test('server: trip started on the watch → push to the phone only when the phone has no trip of its own', async () => {
  const W = await load('watch-index.ts'); const t = Date.parse('2026-12-01T09:00:00Z');
  let sent = pushMock(); let d = srv(t, null);
  await post(W, d.F, t, { kind: 'tstart', tid: 'wt1796114643', ts: Math.round(t / 1000) - 60 });
  assert.equal(sent.length, 1); assert.match(sent[0].title, /ξεκίνησε από το ρολόι/); assert.equal(sent[0].url, '#map');
  sent = pushMock(); d = srv(t, { id: 'trip-x', s: t - 600e3, on: 1, t: t });
  await post(W, d.F, t, { kind: 'tstart', tid: 'wt1796114643', ts: Math.round(t / 1000) - 60 });
  assert.equal(sent.length, 0);
  delete globalThis.__ALKYON_PUSH;
  /* χωρίς τον κώδικα αποστολής (π.χ. tests/παλιό build): απαντά κανονικά */
  d = srv(t, null); const r = await post(W, d.F, t, { kind: 'tstart', tid: 'wt1', ts: Math.round(t / 1000) - 60 }); assert.equal(r.status, 200);
});

test('server: GET gives pe (phone trip ended, 12 h) and the edge copy carries the push sender', () => {
  const w = SRC('watch-index.ts');
  assert.match(w, /!pt\.on && tripId\(pt\.id\) && \+pt\.t > now - 12 \* 3600e3\) o = \{ \.\.\.o, pe: \{ id: tripId\(pt\.id\) \} \}/);
  const e = SRC('watch-edge-index.ts');
  assert.ok(e.includes('globalThis.__ALKYON_PUSH = pushx(__wpLazy);'), 'run build_edge.py'); assert.ok(e.includes('function fcmSend('));
  assert.ok(!/^import webpush/m.test(e), 'web-push is loaded only when needed (watch cold start)');
});

/* κινητό: το πραγματικό v4/trip-watch.js με ψεύτικο store / cloud */
function phone({ safe = {}, wlive = null } = {}) {
  const L = new Map([['alkyon-safe', safe]]), toasts = [], ended = [], timers = [];
  const B = { T: (a) => a, ls: { get: (k, d) => (L.has(k) ? L.get(k) : d), set: (k, v) => L.set(k, v) }, store: { raw: () => [] }, emit() {}, on() {},
    toast: (m, ms, act) => toasts.push({ m, ms, act }), garmin: { code: () => 'ABCD2345' },
    cloud: { session: () => ({ uid: 'u1' }), rest: async () => ({ json: async () => (wlive ? [{ data: wlive }] : []) }) },
    trip: { back: (e) => { ended.push(e); L.set('alkyon-safe', { active: false, id: safe.id }); }, reopen: () => { ended.push('reopen'); } } };
  const ctx = { window: { AK: B }, document: { visibilityState: 'visible', addEventListener() {} }, setTimeout: (f, ms) => { timers.push({ f, ms }); return timers.length; }, clearTimeout() {}, setInterval: () => 0, Date, JSON, Math, String, Object, Array, Promise };
  vm.runInNewContext(SRC('v4/trip-watch.js'), ctx);
  return { B, L, toasts, ended, timers };
}

test('phone: watch end closes a trip that started ON THE PHONE too, after the undo window; one toast with «Αναίρεση»', async () => {
  const now = Date.now(), p = phone({ safe: { active: true, id: 'trip-abc', start: now - 3600e3 }, wlive: { tid: 'trip-abc', s: now - 3600e3, e: now - 60e3, on: 0 } });
  assert.equal(await p.B.tripWatchPoll(), 'end');
  assert.equal(p.ended.length, 0, 'not closed before the undo window');
  const t = p.toasts.pop(); assert.match(t.m, /τελείωσε από το ρολόι/); assert.equal(t.act.map(a => a.label).join('|'), 'Κλείσε τώρα|Αναίρεση');
  const w = p.timers.filter(x => x.ms > 50000).pop(); assert.ok(w && w.ms <= 60000, 'watch-undo 1.14.142: 1′ window');
  w.f(); assert.deepEqual(p.ended, [now - 60e3], 'closes with the watch end time');
});

test('phone: «Αναίρεση» keeps the trip, reopens safety, and the same watch end is not applied twice', async () => {
  const now = Date.now(), p = phone({ safe: { active: true, id: 'trip-abc', start: now - 3600e3 }, wlive: { tid: 'trip-abc', e: now - 60e3, on: 0 } });
  await p.B.tripWatchPoll(); p.toasts.pop().act.find(a => a.label === 'Αναίρεση').fn();
  assert.deepEqual(p.ended, ['reopen']); assert.equal(p.B.tripWatchPending(), null);
  assert.equal(p.L.get('alkyon-trip-live').on, 1, 'the watch sees the phone trip again (it does not rejoin: ptDone)'); assert.equal(p.L.get('alkyon-trip-live').ws, 1);
  assert.equal(await p.B.tripWatchPoll(), null);
});

test('phone: a different trip id is never ended by the watch', async () => {
  const now = Date.now(), p = phone({ safe: { active: true, id: 'trip-abc', start: now - 3600e3 }, wlive: { tid: 'wt999', e: now, on: 0 } });
  assert.equal(await p.B.tripWatchPoll(), null); assert.equal(p.B.tripWatchPending(), null);
});

test('phone: settings sync and watch poll run with the screen locked during a trip', () => {
  assert.ok(!/a\.active&&B\.garmin\.code\(\)&&!document\.hidden/.test(SRC('v4/garmin.js')));
  assert.match(SRC('v4/trip-watch.js'), /document\.visibilityState==='visible'\|\|safe\(\)\.active\) B\.tripWatchPoll\(\)/);
  assert.match(SRC('v4/trip.js'), /function reopen\(\)\{ var s=load\(\); if\(!s\.active\) return Promise\.resolve\(\); gLive\(s\); s\.synced=undefined; save\(s\); return pushTrip\(\); \}/);
});

test('watches: Wear OS and Apple Watch stop on pe (same id), vibrate, «Τέλος από το κινητό»; refresh also with the screen off in a trip', () => {
  const k = SRC('android/wear/src/main/java/com/alkyonfishing/app/wear/Engine.kt'), sw = SRC('ios/App/AlkyonWatch/Engine.swift');
  assert.match(k, /fun phoneEnded\(\)/); assert.match(k, /if \(id\.isEmpty\(\) \|\| id != trip\.tid\) return/); assert.match(k, /sayK\(L\.t\("PhoneEnd"\)/); assert.match(k, /if \(visible \|\| trip\.active\) load\(false\)/);
  assert.match(sw, /func phoneEnded\(\)/); assert.match(sw, /if id\.isEmpty \|\| id != trip\.tid \{ return \}/); assert.match(sw, /sayK\(L\.t\("PhoneEnd"\)/); assert.match(sw, /if visible \|\| trip\.active \{ load\(false\) \}/);
  const g = JSON.parse(SRC('watch/strings-garmin.json'));
  assert.equal(g.en.PhoneEnd, 'Trip ended|on the phone'); assert.equal(g.el.PhoneEnd, 'Τέλος από|το κινητό');
  assert.ok(SRC('android/wear/src/main/java/com/alkyonfishing/app/wear/S.kt').includes('"PhoneEnd" to "Τέλος από|το κινητό"'), 'run watch/gen-strings.py');
  assert.ok(SRC('ios/App/AlkyonShared/Strings.swift').includes('PhoneEnd'), 'run watch/gen-strings.py');
});

/* watch-undo (6/12/2026, 1.14.142, απόφαση Dinos 06:25): 1′ αντί για 3′ και «Κλείσε τώρα» */
test('watch-undo: «Κλείσε τώρα» closes at once with the watch end time; message counts in seconds under 1′', async () => {
  const now = Date.now(), p = phone({ safe: { active: true, id: 'trip-abc', start: now - 3600e3 }, wlive: { tid: 'trip-abc', s: now - 3600e3, e: now - 30e3, on: 0 } });
  assert.equal(await p.B.tripWatchPoll(), 'end');
  const t = p.toasts.pop(); assert.match(t.m, /σε (60″|1′)\.$/); assert.ok(t.ms <= 60000);
  t.act.find(a => a.label === 'Κλείσε τώρα').fn();
  assert.deepEqual(p.ended, [now - 30e3]); assert.equal(p.B.tripWatchPending(), null);
  p.L.set('alkyon-trip-wend', { id: 'trip-abc', e: now, until: now + 20e3 }); p.L.set('alkyon-safe', { active: true, id: 'trip-abc', start: now - 3600e3 });
  p.B.tripWatchEnd(now); const t2 = p.toasts.pop(); assert.match(t2.m, /σε (60″|1′)\./);
});

test('watch-undo: toast takes one or two actions; «What\'s new» 1.14.142 ΕΛ/EN, How it works, version', () => {
  const u = SRC('v4/ui.js'); assert.match(u, /var acts=act\?\[\]\.concat\(act\):\[\]/); assert.match(u, /h\('div',\{class:'tacts'\},bt\)/);
  assert.match(SRC('v4/app.css'), /\.toast \.tacts\{display:flex;flex-direction:column/);
  assert.match(SRC('v4/trip-watch.js'), /UNDO_MS=60000/);
  const Hh = SRC('v4/help.js'); assert.match(Hh, /\['1\.14\.142',\[T\('Ρολόι: όταν τελειώνεις την έξοδο στο ρολόι, το κινητό κλείνει την έξοδο σε 1 λεπτό/);
  assert.match(Hh, /the phone gives you 1 minute for «Undo» or «Close now»/); assert.ok(!/«Αναίρεση» για 3 λεπτά\. Αν/.test(Hh));
  const v = SRC('version.js').match(/ALKYON_VERSION='([\d.]+)'/)[1]; assert.ok(SRC('v4/sw.js').includes("'alkyon4-" + v + "'"));
});
