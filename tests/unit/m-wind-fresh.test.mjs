/* m-wind-fresh (Dinos 30/12/2026 17:15 «old · updated 09:13» με 4G, 17:33 «Ναι»): ο άνεμος του ανοιχτού Χάρτη ανανεώνεται μόνος του· ηλικία = η πραγματική ώρα των στοιχείων, για κάθε πηγή.
   Τρέχει ο αληθινός κώδικας (windmap.js, wxtop.js, wxfx.js, seastate.js, worker.js) με ψεύτικο ρολόι, χάρτη και δίκτυο. */
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm'; import { execFileSync } from 'node:child_process'; import os from 'node:os'; import path from 'node:path';
const rd = f => fs.readFileSync(new URL('../../' + f, import.meta.url), 'utf8'), HR = 3600e3, M = 60e3;
const WM = rd('windmap.js'), X = rd('v4/wxtop.js'), FX = rd('v4/wxfx.js'), SS = rd('seastate.js'), WC = rd('v4/wxcard.js');
const fn = (s, n) => { const i = s.indexOf('function ' + n + '('); assert.ok(i >= 0, n); let d = 0; for (let k = s.indexOf('{', i); k < s.length; k++) { if (s[k] === '{') d++; else if (s[k] === '}' && !--d) return s.slice(i, k + 1); } };
const T00 = Date.parse('2026-12-30T12:00:00Z');
const iso = ms => new Date(ms).toISOString(), hours = (t0, n = 186) => Array.from({ length: n }, (_, i) => iso(t0 + i * HR).slice(0, 16));
/* at = ώρα που φτιάχτηκε· first = πρώτη ώρα (κανονικά at − 18 ώρες, στρογγυλή προς τα κάτω) */
const first = at => Math.floor(at / HR) * HR - 18 * HR;
function points(NN, at, kn, o = {}) { const t = hours(o.first ?? first(at), o.n), a = v => Array.from({ length: o.cut || t.length }, (_, i) => typeof v === 'function' ? v(i) : v);
  return Array.from({ length: NN }, () => ({ hourly: { time: t, wind_speed_10m_ecmwf_ifs: a(kn), wind_direction_10m_ecmwf_ifs: a(270), wind_speed_10m_icon_eu: a(o.icon === undefined ? kn : o.icon), wind_direction_10m_icon_eu: a(270) } })); }
const lin = (a, b, n) => Array.from({ length: n }, (_, k) => a + (b - a) * k / (n - 1));
const stat = (at, kn = 10, o = {}) => ({ v: 1, N: 3, lat: lin(33, 36.4, 3), lon: lin(31, 35.8, 3), fetched_at: iso(o.fetched ?? at), data: points(9, at, kn, o) });
function world(o = {}) {
  let now = o.now ?? T00, tid = 1; const Q = new Map(), ev = {}, dev = {}, calls = [], toasts = [], fired = [];
  class D extends Date { constructor(...a) { if (a.length) super(...a); else super(now); } static now() { return now; } }
  const setT = (f, ms = 0) => { Q.set(tid, { f, at: now + Math.max(0, ms) }); return tid++; }, setI = (f, ms) => { Q.set(tid, { f, at: now + ms, ev: ms }); return tid++; }, clr = i => { Q.delete(i); };
  const body = new Set(['mapon']);
  const el = () => { const e = { style: { setProperty() {}, removeProperty() {} }, dataset: {}, children: [], classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, setAttribute() {}, getAttribute: () => '', append() {}, appendChild() {}, replaceChildren() {}, remove() {}, addEventListener() {}, removeEventListener() {}, getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }), getBoundingClientRect: () => ({ height: 10 }), isConnected: true, scrollTop: 0 }; return e; };
  let box = o.box || [34.4, 34.9, 32.7, 33.4];
  const bounds = (b = box) => ({ getSouth: () => b[0], getNorth: () => b[1], getWest: () => b[2], getEast: () => b[3], pad: p => { const h = (b[1] - b[0]) * p, w = (b[3] - b[2]) * p; return bounds([b[0] - h, b[1] + h, b[2] - w, b[3] + w]); }, contains: () => true });
  const mapEv = {}, map = { getBounds: () => bounds(), getCenter: () => ({ lat: (box[0] + box[1]) / 2, lng: (box[2] + box[3]) / 2 }), getZoom: () => 10, getSize: () => ({ x: 20, y: 20 }), getContainer: () => el(), getPane: () => el(), on: (n, f) => n.split(' ').forEach(k => (mapEv[k] = mapEv[k] || []).push(f)), off() {}, containerPointToLatLng: () => ({ lat: 34.6, lng: 33 }), containerPointToLayerPoint: () => [0, 0], removeLayer() {} };
  const doc = { querySelector: () => el(), createElement: el, createTextNode: () => ({}), getElementById: () => null, documentElement: el(), body: Object.assign(el(), { classList: { contains: c => body.has(c), add: c => body.add(c), remove: c => body.delete(c) } }), addEventListener: (n, f) => (dev[n] = dev[n] || []).push(f), hidden: false };
  const w = { AlkyonCore: { map: () => map, toast() {} }, L: { DomUtil: { setPosition() {} } }, LANG: o.en ? 'en' : 'el', AK: { toast: t => toasts.push(t) }, addEventListener: (n, f) => (ev[n] = ev[n] || []).push(f), removeEventListener() {}, dispatchEvent: e => { fired.push(e.type); (ev[e.type] || []).forEach(f => f(e)); }, devicePixelRatio: 1, ALKYON_OBS_URL: 'obs:' };
  const net = o.net || {}, nav = { onLine: true, connection: { saveData: !!o.save } }, G = Object.assign({ window: w, document: doc, navigator: nav, Date: D, Math: Object.assign(Object.create(Math), { random: () => o.rnd ?? 0 }), setTimeout: setT, setInterval: setI, clearTimeout: clr, clearInterval: clr, requestAnimationFrame: () => 1, cancelAnimationFrame() {}, AbortController, Float32Array, console: { warn() {}, log() {} }, localStorage: { getItem: () => null, setItem() {} }, CustomEvent: class { constructor(t, d) { this.type = t; Object.assign(this, d); } }, Event: class { constructor(t) { this.type = t; } }, isFinite, parseFloat, MutationObserver: class { observe() {} },
    fetch: (u, i) => { const k = /cy-wind/.test(u) ? 'st' : /wind-grid/.test(u) ? 'px' : /open-meteo/.test(u) ? 'direct' : 'obs'; if (k !== 'obs') calls.push(k); const f = net[k]; if (!nav.onLine) return Promise.reject(new TypeError('Failed to fetch')); return new Promise((res, rej) => { if (i && i.signal) i.signal.addEventListener('abort', () => rej(Object.assign(new Error('aborted'), { name: 'AbortError' }))); Promise.resolve(f ? f(u, now) : 404).then(j => typeof j === 'number' ? res({ ok: false, status: j, text: async () => '' }) : j instanceof Error ? rej(j) : res({ ok: true, status: 200, json: async () => j })); }); } });
  vm.createContext(G); vm.runInContext(WM, G); const W = w.AlkyonWindMap;
  const flush = async () => { for (let i = 0; i < 40; i++) await new Promise(r => setImmediate(r)); };
  const go = async ms => { const end = now + ms; await flush(); for (;;) { let m = null, id = 0; for (const [k, t] of Q) if (t.at <= end && (!m || t.at < m.at)) { m = t; id = k; } if (!m) break; now = Math.max(now, m.at); if (m.ev) m.at = now + m.ev; else Q.delete(id); m.f(); if (!m.ev || m.ev >= 1000) await flush(); } now = end; await flush(); };
  const px = (kn, at, q = {}) => u => { const p = new URL(u).searchParams, N = +p.get('N'), g = k => +p.get(k), a = typeof at === 'function' ? at(now) : at ?? now; return { N, lat: lin(g('s'), g('n'), N), lon: lin(g('w'), g('e'), N), fetched_at: iso(q.fetched === 'now' ? now : a), cached: !!q.stale, stale: !!q.stale, data: points(N * N, a, kn, q) }; };
  return { W, w, G, nav, doc, net, calls, toasts, fired, go, flush, px, now: () => now, set: b => { box = b; }, move: b => { box = b; mapEv.moveend.forEach(f => f()); }, ev: n => (ev[n] || []).forEach(f => f({ type: n })), dev: n => (dev[n] || []).forEach(f => f()), sp: (i) => { const v = i == null ? W.sample(34.6, 33) : W.sampleAt(34.6, 33, i); return v && +v.sp.toFixed(1); }, at: () => W.meta().at && iso(Date.parse(W.meta().at)).slice(11, 16), body };
}
const start = async (o) => { const x = world(o); x.W.start(); await x.go(100); return x; };

/* ---------- Α. Χρονισμός ---------- */
test('Worker: 00:45 και 03:45 UTC → ραντάρ και άνεμος· 01:45, 03:30 → μόνο ραντάρ· χωρίς token τίποτα', async () => {
  const { default: W, windTurn, windDispatch } = await import('../../cloudflare/worker.js'), of = globalThis.fetch, ol = console.log; console.log = () => {};
  try { const run = async (t, env = { GH_DISPATCH_TOKEN: 'x' }, f) => { const c = [], p = []; globalThis.fetch = async (u, i) => { const n = u.match(/workflows\/([^/]+)\//)[1]; c.push(n); assert.equal(i.body, '{"ref":"main"}'); assert.equal(i.headers['X-GitHub-Api-Version'], '2022-11-28'); return f ? f(n, c) : new Response(null, { status: 204 }); }; await W.scheduled({ scheduledTime: Date.parse(t) }, env, { waitUntil: q => p.push(q) }); await Promise.all(p); return c; };
    for (const t of ['2026-12-30T00:45:00Z', '2026-12-30T03:45:00Z', '2026-12-30T21:45:00Z']) assert.deepEqual(await run(t), ['radar-sync.yml', 'wind-sync.yml']);
    for (const t of ['2026-12-30T01:45:00Z', '2026-12-30T03:30:00Z', '2026-12-30T00:00:00Z']) assert.deepEqual(await run(t), ['radar-sync.yml']);
    assert.deepEqual(await run('2026-12-30T00:45:00Z', {}), []); assert.equal(windTurn(undefined), false);
    /* αποτυχία του ενός δεν αγγίζει το άλλο */
    assert.deepEqual(await run('2026-12-30T00:45:00Z', undefined, n => { if (n === 'radar-sync.yml') throw new Error('net'); return new Response(null, { status: 204 }); }), ['radar-sync.yml', 'wind-sync.yml']);
    let n = 0; globalThis.fetch = async () => { n++; return n === 1 ? new Response('busy', { status: 502 }) : new Response(null, { status: 204 }); }; assert.equal(await windDispatch({ GH_DISPATCH_TOKEN: 'x' }, 1), true); assert.equal(n, 2);
    n = 0; globalThis.fetch = async () => { n++; throw new Error('net'); }; assert.equal(await windDispatch({ GH_DISPATCH_TOKEN: 'x' }, 1), false); assert.equal(n, 2, 'μία μόνο νέα προσπάθεια');
  } finally { globalThis.fetch = of; console.log = ol; } });
test('wind-sync.yml: εφεδρεία 1,5 ώρα μετά, παραλείπει μόνο με αρχείο κάτω από 120′· αποτυχία στο R2 φαίνεται', () => {
  const Y = rd('.github/workflows/wind-sync.yml'); assert.match(Y, /cron: "15 2-23\/3 \* \* \*"/); assert.match(Y, /cancel-in-progress: false/); assert.ok(!/^\s*continue-on-error:/m.test(Y)); assert.equal((Y.match(/steps\.need\.outputs\.run != '0'/g) || []).length, 3); assert.match(Y, /WX_SRV_KEY: \$\{\{ secrets\.WX_SRV_KEY \}\}/);
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'wn')), py = (...a) => execFileSync('python3', [new URL('../../tools/wind_need.py', import.meta.url).pathname, ...a], { encoding: 'utf8' }).trim(), age = t => { fs.writeFileSync(d + '/h.json', t); return py('age', d + '/h.json'); };
  assert.equal(age('{"radarMin":4,"windMin":119,"ok":true}'), '119'); assert.equal(age('{"windMin":0}'), '0'); for (const t of ['', '<html>', '{}', '{"windMin":null}', '{"windMin":-3}', '{"windMin":true}', '[]']) assert.equal(age(t), '?'); assert.equal(py('age', d + '/no.json'), '?');
  assert.equal(py('run', 'schedule', '119'), '0'); assert.equal(py('run', 'schedule', '120'), '1'); assert.equal(py('run', 'schedule', '?'), '1'); assert.equal(py('run', 'workflow_dispatch', '5'), '1'); });

/* ---------- Β. Ηλικία ---------- */
test('Β12: η ηλικία είναι η πραγματική ώρα των στοιχείων, για κάθε πηγή', async () => {
  const x = await start({ net: { st: () => stat(T00 - 7 * HR, 10, { fetched: T00 + 30 * M }) }, now: T00 + 31 * M }); assert.equal(x.at(), '05:00', 'σειρά των 05:00 με ώρα λήψης 12:30');
  const y = await start({ now: Date.parse('2026-12-30T07:13:00Z'), net: { direct: (u, n) => points(121, n, 9) } }); assert.equal(y.W.meta().src, 'direct'); assert.equal(y.at(), '07:00', 'απευθείας 07:13 → 07:00');
  for (const q of [{ fetched: T00 + 6 * M }, { first: first(T00) + 2 * HR }]) { const z = await start({ net: { st: () => stat(T00, 10, q) } }); assert.notEqual(z.W.meta().src, 'cache', 'κοινό αρχείο με ώρα στο μέλλον δεν μπαίνει'); }
  const z = world({ net: {} }); z.net.px = u => { const j = z.px(10, T00)(u); j.fetched_at = iso(T00 + 10 * M); return j; }; z.W.start(); await z.go(100); assert.equal(z.W.meta().at, null, 'άκυρη ώρα = χωρίς ηλικία → stale() true'); });
test('Β1: κομμένη ή χαλασμένη νέα απάντηση → μένει παλιός άνεμος ΚΑΙ παλιά ώρα', async () => {
  const x = await start({ net: { st: () => stat(T00, 10) } }), h0 = x.W.hours(); assert.equal(x.sp(), 10); assert.equal(x.at(), '12:00');
  for (const bad of [{ v: 1, N: 3 }, () => { const j = stat(x.now(), 3); j.data[4].hourly = {}; return j; }, () => stat(x.now(), 3, { cut: 40 }), () => stat(x.now(), 3, { n: 60 })]) { x.net.st = () => typeof bad === 'function' ? bad() : bad; x.net.px = () => ({ N: 11, lat: [], lon: [], data: [], fetched_at: iso(x.now()) }); await x.go(4.6 * HR);
    assert.equal(x.sp(), 10); assert.equal(x.at(), '12:00'); assert.equal(x.W.hours(), h0); assert.equal(x.W.meta().refresh, 'fail'); }
  assert.deepEqual(x.toasts, [], 'αθόρυβα: κανένα μήνυμα'); assert.equal(x.w.AlkyonWindErr ?? null, null); });
test('Β13: ώρα χωρίς τιμή = κενό, ποτέ άπνοια· πραγματικό 0 μένει 0· και με μόνο ICON', async () => {
  const x = await start({ net: { st: () => stat(T00, i => i === 20 ? null : i === 21 ? 0 : 10, { icon: i => i === 22 ? 12 : null }) } });
  assert.equal(x.sp(19), 10); assert.equal(x.W.sampleAt(34.6, 33, 20), null); assert.equal(x.sp(21), 0); assert.equal(x.sp(22), 11, 'μέσος όρος μόνο από όσα έχουν τιμή');
  x.W.goto(20); assert.equal(x.W.sample(34.6, 33), null); assert.equal(x.W.sampleNear(34.6, 33), null); assert.equal(x.W.sampleAll(34.6, 33).length, 0); x.W.goto(23); assert.equal(x.W.sampleAll(34.6, 33).length, 1, 'το ICON χωρίς τιμή δεν μετρά ως 0');
  assert.ok(!/\?su\/c:0|a\[z\]=0/.test(WM)); });

test('P0 της κριτικής: σημεία με άλλες ώρες από το πρώτο → η απάντηση δεν μπαίνει, ούτε στην πρώτη φόρτωση· το ίδιο και στο κύμα, κάθε κομμάτι στη δική του ώρα', async () => {
  const mix = (n, N) => { const a = points(N * N, n, 5), b = points(N * N, n - 6 * HR, 22); return a.map((p, i) => i ? b[i] : p); };
  const x = await start({ net: { st: () => stat(T00, 22) } }); x.net.st = () => 502; x.net.px = u => Object.assign(x.px(5)(u), { data: mix(x.now(), 11) }); await x.go(7 * HR); assert.equal(x.sp(), 22); assert.equal(x.at(), '12:00');
  const y = await start({ net: { direct: (u, n) => mix(n, 11).slice(0, 121) } }); assert.equal(y.sp(), null);
  const swp = (n, N) => { const a = points(N * N, n, 5); return a.map((p, i) => { if (!i) return p; const t = [...p.hourly.time]; [t[20], t[21]] = [t[21], t[20]]; return { hourly: { ...p.hourly, time: t } }; }); }, w = await start({ net: { direct: (u, n) => swp(n, 11) } }); assert.equal(w.sp(), null, 'ίδια πρώτη και τελευταία ώρα, άλλη σειρά στη μέση'); assert.match(rd('wind_build.py'), /sys\.exit\('bad answer: different hours'\)/);
  const src = SS.slice(SS.indexOf('get=function(p,b)'), SS.indexOf('/* m-wind-fresh: κομμάτι από αποθήκη')), get = new Function('tl', 'nul', 'col', 'var ' + src + 'return get;')(['a', 'b', 'c'], [null, null, null], (p, b) => p.hourly[b]);
  assert.deepEqual(get({ hourly: { time: ['a', 'b', 'c'], h: [1, 2, 3] } }, 'h'), [1, 2, 3]); assert.deepEqual(get({ hourly: { time: ['z', 'a', 'b'], h: [9, 1, 2] } }, 'h'), [1, 2, null]); assert.deepEqual(get({ hourly: { time: ['a', 'c', 'b'], h: [1, 3, 2] } }, 'h'), [1, 2, 3]); assert.deepEqual(get(null, 'h'), [null, null, null]); });

/* ---------- Β. Πότε ζητά ---------- */
test('Β4: ως 4 ώρες κανένα αίτημα· 4,1 ώρες → ένα, όχι δεύτερο πριν τα 30′', async () => {
  const x = await start({ net: { st: () => stat(T00, 10) } }); x.calls.length = 0; await x.go(4 * HR - 2 * M); assert.deepEqual(x.calls, []);
  await x.go(5 * M); assert.deepEqual([...new Set(x.calls)], ['st']); const n = x.calls.length; await x.go(25 * M); assert.equal(x.calls.length, n); });
test('Β14: 4:29 → το κοινό αρχείο μόνο· 4:31 → μία κλήση στην κοινή μνήμη, δεκτή, ποτέ απευθείας', async () => {
  const x = await start({ net: { st: () => stat(T00, 10) } }); x.net.px = x.px(14); x.net.direct = () => points(121, x.now(), 20); x.calls.length = 0; await x.go(4 * HR + 28 * M); assert.ok(!x.calls.includes('px')); assert.equal(x.sp(), 10);
  await x.go(7 * M); assert.equal(x.calls.filter(k => k === 'px').length, 1); assert.ok(!x.calls.includes('direct')); assert.equal(x.sp(), 14); assert.equal(x.at(), '16:00'); assert.equal(x.W.meta().refresh, ''); });
test('Β14: άνοιγμα με αρχείο 5 ωρών → φαίνεται αμέσως με τη δική του ώρα, και από πίσω έρχεται νεότερο, με τυχαία αναμονή ως 10′', async () => {
  const mk = rnd => { const x = world({ rnd, net: { st: () => stat(T00 - 5 * HR, 10) } }); x.net.px = x.px(14); return x; }; const x = mk(0.5); x.W.start(); await x.go(200); assert.equal(x.sp(), 10); assert.equal(x.at(), '07:00'); assert.ok(!x.calls.includes('px'));
  await x.go(4 * M); assert.ok(!x.calls.includes('px')); await x.go(2 * M); assert.equal(x.sp(), 14);
  /* 100 κινητά: απλωμένα στα 10′ */
  const b = Array(10).fill(0); for (let i = 0; i < 100; i++) { const y = mk((i * 37 % 100) / 100); y.W.start(); let t = 0; while (!y.calls.includes('px') && t < 12) { await y.go(M); t++; } assert.ok(t <= 11); b[Math.min(9, t - 1)]++; } assert.ok(Math.max(...b) <= 20, b.join()); });
test('7,5 και 8 ώρες: μία προσπάθεια γίνεται πάντα, χωρίς αναμονή', async () => {
  const x = await start({ rnd: 0.99, net: { st: () => stat(T00, 10) } }); const t = []; x.net.px = () => { t.push((x.now() - T00) / HR); return 502; }; x.net.st = () => 502; await x.go(8 * HR + 2 * M);
  assert.ok(t.some(h => h >= 7.5 && h <= 7.52), t.join()); assert.ok(t.some(h => h >= 8 && h <= 8.02), t.join()); });
test('Β4: κρυμμένη εφαρμογή, κρυφός άνεμος, ▶, εκκρεμής προσπάθεια → περιμένει· εξοικονόμηση δεδομένων μόνο μετά τις 8 ώρες', async () => {
  const base = () => ({ net: { st: () => stat(T00, 10) } }); let x = await start(base()); x.calls.length = 0; x.doc.hidden = true; await x.go(6 * HR); assert.deepEqual(x.calls, []);
  x.doc.hidden = false; x.dev('visibilitychange'); await x.flush(); assert.ok(x.calls.length > 0, 'επιστροφή → αμέσως');
  x = world(base()); x.W.start({ hidden: true }); await x.go(100); x.calls.length = 0; await x.go(6 * HR); assert.deepEqual(x.calls, [], 'μόνο Βροχή: έχει δικό της κανόνα'); x.body.add('ndsea'); await x.go(2 * M); assert.ok(x.calls.length > 0, 'με Κύμα μετρά');
  x = await start(base()); await x.go(3.9 * HR); x.W.play(); x.calls.length = 0; await x.go(20 * M); assert.deepEqual(x.calls, []); x.W.pause(); await x.go(M); assert.ok(x.calls.length > 0);
  x = await start(base()); x.calls.length = 0; x.w._wRetry = 999; await x.go(5 * HR); assert.deepEqual(x.calls, []);
  x = await start({ ...base(), save: true }); x.calls.length = 0; await x.go(7.9 * HR); assert.deepEqual(x.calls, []); await x.go(10 * M); assert.ok(x.calls.length > 0); });
test('αποτυχία και μετά σήμα → αμέσως (με ελάχιστο 15″)· αποτυχία → επιτυχία → 4,1 ώρες → ζητά ξανά', async () => {
  const x = await start({ net: { st: () => stat(T00, 10) } }); x.nav.onLine = false; x.calls.length = 0; await x.go(9 * HR); assert.deepEqual(x.calls, []); assert.equal(x.sp(), 10); x.nav.onLine = true; x.net.st = () => 502; x.net.px = () => 502; x.net.direct = () => 502; x.ev('online'); await x.flush(); assert.equal(x.W.meta().refresh, 'fail');
  x.net.px = x.px(15); const n = x.calls.length; x.ev('online'); await x.flush(); assert.equal(x.calls.length, n, 'κάτω από 15″'); await x.go(16e3); x.ev('online'); await x.flush(); assert.equal(x.sp(), 15); assert.equal(x.W.meta().refresh, '');
  x.calls.length = 0; await x.go(4.2 * HR); assert.ok(x.calls.length > 0); });
test('το σήμα γύρισε αλλά το δίκτυο δεν δουλεύει ακόμη → μία δεύτερη δοκιμή σε 20″, όχι ατέλειωτες', async () => {
  const x = await start({ net: { st: () => stat(T00, 10) } }); x.nav.onLine = false; await x.go(9 * HR); x.nav.onLine = true; let n = 0; const dead = () => new TypeError('Failed to fetch'); x.net.st = dead; x.net.direct = dead; x.net.px = () => { n++; return dead(); }; x.ev('online'); await x.go(19e3); assert.equal(n, 1); await x.go(3e3); assert.equal(n, 2); await x.go(3 * M); assert.equal(n, 2);
  x.net.px = x.px(15); await x.go(5 * M); assert.equal(x.sp(), 15); });
test('κανονική αποτυχία → το χρονόμετρο της νέας προσπάθειας γίνεται null μόλις τρέξει (πριν θα μπλόκαρε την ανανέωση για πάντα)', async () => {
  const x = await start({ net: { st: () => stat(T00, 10) } }); x.net.st = () => 502; x.net.px = () => 502; x.net.direct = () => 502; x.move([34.4, 34.9, 34.9, 36.2]); await x.go(1000); assert.ok(x.w._wRetry != null || !x.W.sample(34.6, 35)); x.net.px = x.px(8); await x.go(4 * M); assert.equal(x.w._wRetry, null); assert.equal(x.sp() ?? 8, 8); });
test('Β3, Β14: 429, 502, παλιότερη, κομμένη → μένει το παλιό με την ώρα του, όχι απευθείας πριν τις 8 ώρες· μετά τις 8, και απευθείας', async () => {
  for (const bad of [() => 429, () => 502, x => x.px(3, T00 - 2 * HR), x => x.px(3, null, { cut: 30 }), x => x.px(3, null, { n: 50 })]) { const x = await start({ net: { st: () => stat(T00, 10) } }); const b = bad(x); x.net.px = typeof b === 'function' ? b : () => b; x.net.direct = () => points(121, x.now(), 17); await x.go(7.9 * HR); assert.equal(x.sp(), 10); assert.equal(x.at(), '12:00'); assert.ok(!x.calls.includes('direct')); assert.deepEqual(x.toasts, []);
    await x.go(10 * M); assert.equal(x.sp(), 17, 'παλιό πάνω από 8 ώρες → η ίδια η πηγή'); assert.equal(x.W.meta().src, 'direct'); } });
test('απάντηση από παλιά μνήμη του server (stale) με νέα ώρα λήψης δεν περνά για νέα, και δεν μένει στη μνήμη', async () => {
  const x = await start({ net: { st: () => stat(T00, 10) } }); x.net.st = () => 502; x.net.direct = () => 502; x.net.px = x.px(3, T00 - HR, { stale: true, fetched: 'now' }); await x.go(5 * HR); assert.equal(x.sp(), 10); const n = x.calls.filter(k => k === 'px').length; assert.ok(n >= 1); await x.go(31 * M); assert.ok(x.calls.filter(k => k === 'px').length > n); });
test('και οι δύο πηγές παλιές → στις 8:00 ακριβώς φεύγουν τα «✓» (7:59 ισχύει, 8:01 όχι), και χωρίς σήμα, σε ακίνητη οθόνη, με ▶', async () => {
  for (const how of ['air', 'play', 'fail']) { const x = await start({ net: { st: () => stat(T00, 10) } }); if (how === 'air') x.nav.onLine = false; if (how === 'fail') { x.net.st = () => 502; x.net.px = () => 502; x.net.direct = () => 502; }
    const old = () => !(x.now() - Date.parse(x.W.meta().at) <= 8 * HR); if (how === 'play') { await x.go(7.9 * HR); x.W.play(); await x.go(6 * M - 1100); } else await x.go(8 * HR - 1100); assert.equal(old(), false); x.fired.length = 0; await x.go(1500); assert.equal(old(), true); assert.ok(x.fired.includes('alkyon-wxchange'), how); } });

/* ---------- Β. Ποτέ πίσω, κίνηση, ώρα ---------- */
test('ζουμ στο ίδιο σημείο μετά από ανανέωση → ίδια τιμή· δεν γυρίζει στο αργοπορημένο αρχείο', async () => {
  const x = await start({ net: { st: () => stat(T00, 10) } }); x.net.px = x.px(14); await x.go(4.6 * HR); assert.equal(x.sp(), 14); for (const b of [[34.58, 34.62, 32.97, 33.03], [34.4, 34.9, 32.7, 33.4]]) { x.move(b); await x.go(1500); assert.equal(x.sp(), 14); assert.equal(x.at(), '16:00'); } assert.deepEqual(x.toasts, []); });
test('χοντρό πλέγμα μεγάλης περιοχής δεν κρατιέται σε ζουμ όταν το κοινό αρχείο είναι φρέσκο (όπως σήμερα)', async () => {
  const x = world({ box: [28, 42, 20, 38], net: { st: () => stat(T00 - 2 * HR, 10) } }); x.net.px = x.px(20); x.W.start(); await x.go(200); assert.equal(x.sp(), 20); x.move([34.4, 34.9, 32.7, 33.4]); await x.go(1500); assert.equal(x.sp(), 10); assert.equal(x.at(), '10:00'); });
test('νέα περιοχή: ποτέ παλιός άνεμος με νέα ώρα· το κοινό αρχείο φαίνεται με τη δική του ώρα και ανανεώνεται αμέσως εκεί', async () => {
  const x = await start({ net: { st: () => stat(T00, 10) } }); x.net.px = x.px(14); await x.go(4.6 * HR); assert.equal(x.at(), '16:00'); let rel; x.net.px = u => new Promise(r => { rel = () => r(x.px(16)(u)); }); x.calls.length = 0; x.move([34.9, 35.4, 33.9, 34.6]); await x.go(700); const v = x.W.sample(35.1, 34.2); assert.equal(+v.sp.toFixed(1), 10); assert.equal(x.at(), '12:00'); assert.ok(rel, 'η ανανέωση ξεκίνησε αμέσως'); rel(); await x.flush(); assert.equal(+x.W.sample(35.1, 34.2).sp.toFixed(1), 16); assert.equal(x.at(), '16:00');
  x.move([34.4, 34.9, 32.7, 33.4]); await x.go(1000); assert.equal(x.sp(), 14, 'πίσω στην πρώτη περιοχή: το νεότερο που κρατήθηκε'); });
test('ως 6 αθόρυβες κλήσεις την ώρα κάτω από τις 8 ώρες, όσο κι αν κουνάς τον χάρτη', async () => {
  const x = await start({ net: { st: () => stat(T00 - 5 * HR, 10) } }); let n = 0; x.net.px = () => { n++; return 502; }; for (let i = 0; i < 40; i++) { x.move([34 + (i % 2) * 0.9, 34.3 + (i % 2) * 0.9, 32.2, 32.6]); x.dev('visibilitychange'); await x.go(M); } assert.ok(n <= 6 && n >= 1, String(n)); });
test('Β5: η κίνηση του χάρτη ακυρώνει την αθόρυβη, ποτέ το αντίστροφο· απαντήσεις με αντίστροφη σειρά', async () => {
  const x = await start({ net: { st: () => stat(T00, 10) } }); let rel; x.net.px = u => new Promise(r => { rel = () => r(x.px(14)(u)); }); await x.go(4.6 * HR); assert.equal(x.W.meta().refresh === 'loading' || x.W.meta().refresh === 'fail', true); const r0 = rel; x.net.px = x.px(18); x.move([36.6, 37.1, 28, 28.6]); await x.go(1500); assert.equal(+x.W.sample(36.8, 28.3).sp.toFixed(1), 18); r0(); await x.flush(); assert.equal(+x.W.sample(36.8, 28.3).sp.toFixed(1), 18); assert.equal(x.W.meta().refresh, '');
  /* παλιός άνεμος, δύο κινήσεις στη σειρά: η δεύτερη ακυρώνει την πρώτη, και όσο φορτώνει η δεύτερη ούτε το σήμα ούτε η επιστροφή ξεκινούν άλλη */
  const y = await start({ net: { st: () => stat(T00 - 5 * HR, 10) } }); y.net.px = () => new Promise(() => {}); y.move([36.6, 37.1, 28, 28.6]); await y.go(600); y.move([40, 40.5, 5, 5.6]); await y.go(600); const c = y.calls.length; assert.ok(c >= 3); await y.go(20e3); y.ev('online'); y.dev('visibilitychange'); await y.flush(); assert.equal(y.calls.length, c, 'φορτώνει ήδη: καμία δεύτερη'); });
test('P1 της κριτικής: έξω από το πλέγμα και οι πηγές πέφτουν → πιο αραιές δοκιμές, καμία με κρυμμένη εφαρμογή, συνεχίζει στην επιστροφή', async () => {
  const x = await start({ net: { st: () => stat(T00, 10) } }); const t = []; x.net.px = () => { t.push(x.now()); return 500; }; x.net.direct = () => 500; x.move([36.6, 37.1, 28, 28.6]); await x.go(1000); assert.equal(x.W.sample(36.8, 28.3), null); x.move([34.4, 34.9, 32.7, 33.4]); await x.go(1000); assert.equal(x.sp(), 10, 'πίσω στην Κύπρο: το πλέγμα κρατήθηκε'); x.move([36.6, 37.1, 28, 28.6]); await x.go(1000); t.length = 0; await x.go(HR); const runs = t.filter((v, i) => !i || v - t[i - 1] > 5e3); assert.ok(runs.length <= 20 && runs.length >= 5, String(runs.length)); assert.ok(runs.at(-1) - runs.at(-2) >= 295e3);
  x.doc.hidden = true; const n = t.length; await x.go(HR); assert.equal(t.length, n); x.net.px = x.px(12); x.doc.hidden = false; x.dev('visibilitychange'); await x.flush(); assert.equal(+x.W.sample(36.8, 28.3).sp.toFixed(1), 12);
  /* το παλιό πλέγμα καλύπτει το κέντρο, η φόρτωση αποτυγχάνει: ούτε αυτή η επανάληψη τρέχει κρυμμένη */
  const y = await start({ net: { st: () => stat(T00, 10) } }); let m = 0; y.net.px = () => { m++; return 500; }; y.net.direct = () => 500; y.move([36, 36.7, 33, 33.6]); await y.go(2000); assert.ok(m > 0 && y.w._wRetry != null); y.doc.hidden = true; m = 0; await y.go(HR); assert.equal(m, 0); });
test('P2 της κριτικής: ώρα που διάλεξες μένει και όταν το ρολόι τη φτάσει και την περάσει· το πάτημα στο «Τώρα» την αφήνει', async () => {
  const x = await start({ net: { st: () => stat(T00, 10) } }); x.W.goto(20); const h = x.W.hour(); assert.equal(h, '2026-12-30T14:00'); await x.go(2.1 * HR); assert.equal(x.W.idx(), x.W.nowIdx()); await x.go(HR); assert.equal(x.W.hour(), h); assert.equal(x.W.hours()[x.W.nowIdx()], '2026-12-30T15:00');
  x.W.goto(x.W.nowIdx()); await x.go(HR); assert.equal(x.W.hour(), '2026-12-30T16:00'); x.W.goto(24); await x.go(2.1 * HR); x.W.pick(true); await x.go(HR); assert.equal(x.W.hour(), x.W.hours()[x.W.nowIdx()]); });
test('φρέσκο κοινό αρχείο δεν παίρνει τη θέση νεότερου και πιο λεπτού πλέγματος', () => { assert.match(WM, /!coarse\(g\)&&ageOf\(g\)<=A45&&step\(g\)<step\(m\)/); });
test('Β7: «Τώρα» → το νέο «Τώρα»· διαλεγμένη ώρα μένει· αν λείπει, η πλησιέστερη χωρίς κρίση ώσπου να διαλέξεις· το ▶ δεν πειράζεται', async () => {
  let x = await start({ net: { st: () => stat(T00, 10) } }); assert.equal(x.W.hour(), '2026-12-30T12:00'); x.net.px = x.px(14); await x.go(4.6 * HR); assert.equal(x.W.hour(), '2026-12-30T16:00'); assert.equal(x.W.idx(), x.W.nowIdx());
  x = await start({ net: { st: () => stat(T00, 10) } }); x.net.px = x.px(14); x.W.goto(40); const h = x.W.hour(); await x.go(4.6 * HR); assert.equal(x.sp(), 14); assert.equal(x.W.hour(), h); assert.equal(x.W.meta().ask, false);
  x = await start({ net: { st: () => stat(T00, 10) } }); x.net.px = x.px(14); x.W.goto(1); await x.go(4.6 * HR); assert.equal(x.W.hour(), x.W.hours()[0]); assert.equal(x.W.meta().ask, true); x.W.pick(); assert.equal(x.W.meta().ask, false);
  x = await start({ net: { st: () => stat(T00, 10) } }); let rel; x.net.px = u => new Promise(r => { rel = () => r(x.px(14)(u)); }); await x.go(4.4 * HR); while (!rel) await x.go(5e3); x.W.play(); await x.go(1500); const p = x.W.hour(); rel(); await x.flush(); assert.equal(x.W.hour(), p); assert.equal(x.W.playing(), true); assert.equal(x.sp(), 14); });
test('meta().refresh: πρώτη προσπάθεια «loading», μετά από αποτυχία «fail» ώσπου να πετύχει· ήρθε αλλά είναι ακόμη παλιό = «fail»', async () => {
  const x = await start({ net: { st: () => stat(T00, 10) } }); let rel; x.net.st = () => 502; x.net.direct = () => 502; x.net.px = () => new Promise(r => { rel = r; }); await x.go(4.6 * HR); assert.equal(x.W.meta().refresh, 'fail', 'στις 4:01 το κοινό αρχείο απέτυχε'); rel(502); await x.flush(); x.net.px = x.px(9); await x.go(HR); assert.equal(x.W.meta().refresh, '');
  let r2; x.net.px = () => new Promise(r => { r2 = r; }); await x.go(4.1 * HR); assert.equal(x.W.meta().refresh === 'loading' || x.W.meta().refresh === 'fail', true); x.W.stop(); assert.equal(x.W.meta().refresh, ''); });

/* ---------- Ε. Κύμα, ριπές, καταιγίδα ---------- */
test('Ε1: κύμα από αποθήκη με νέα ώρα φόρτωσης μετρά ως παλιό· στα 3:00 αλλάζει· μέλλον ή αδιάβαστη ώρα = παλιό', () => {
  let now = T00; class D extends Date { static now() { return now; } } const i0 = SS.indexOf('function regFull(R)'), a = SS.lastIndexOf('/* m-wind-fresh Ε1: η πραγματική', i0);
  const c = { Date: D, Math, Object, isFinite, String }; vm.createContext(c); vm.runInContext(SS.slice(a, i0) + ['regFull', 'readyFirst', 'waveSt'].map(n => fn(SS, n)).join('\n') + ';var LOADMAX=12000;', c);
  const p = h => [{ hourly: { time: hours(Math.floor(now / HR) * HR - 24 * HR - h * HR) } }], R = at => ({ t0: now, at: now, dataAt: at, done: true, fail: {}, waves: [{ name: 'A' }, { name: 'B' }] });
  assert.equal(c.partAt(p(0)), T00); assert.equal(c.partAt(p(2)), T00 - 2 * HR); assert.equal(c.partAt(p(-1)), 0); assert.equal(c.partAt([{ hourly: { time: ['χχ'] } }]), 0); assert.equal(c.partAt([...p(1), ...p(5)]), T00 - 5 * HR, 'το παλιότερο κομμάτι'); assert.equal(c.partAt([...p(-3), ...p(0)]), 0, 'ένα άκυρο κομμάτι τα χαλάει όλα');
  assert.equal(c.waveSt(R(T00)), ''); assert.equal(c.waveSt(R(T00 - 5 * HR)), 'old'); assert.equal(c.waveSt(R(0)), 'old'); assert.equal(c.waveSt(R(Infinity)), 'old'); const r = R(T00); now = T00 + 3 * HR; assert.equal(c.waveSt(r), ''); now++; assert.equal(c.waveSt(r), 'old'); now = T00;
  const old = R(T00 - 5 * HR), nw = R(T00 - HR); assert.equal(c.readyFirst([old, nw])[0], nw); assert.match(SS, /R\.dataAt=Math\.min\(R\.dataAt,partAt\(a\)\)/); assert.match(SS, /if\(waveOld\(R\)\) R\.at=Date\.now\(\)-3300000;/); });
test('Ε2: ριπές και καταιγίδα άνω των 6 ωρών (ή άγνωστης ώρας) → ποτέ «✓»· «!» και «✕» μένουν', () => {
  let now = T00; const f = new Function('Date', 'pfFt', fn(X, 'pfOld') + 'return pfOld();'), g = new Function('Date', 'e', 'var CFSAFE=6*3600000;' + fn(FX, 'cfOld') + 'return cfOld(e);'), D = { now: () => now };
  for (const [ft, o] of [[T00, false], [T00 - 6 * HR, false], [T00 - 6 * HR - 1, true], [0, true], [NaN, true], [T00 + 6 * M, true]]) { assert.equal(f(D, ft), o); assert.equal(g(D, { ft }), o); } assert.equal(g(D, null), true); assert.equal(g(D, {}), true);
  assert.match(X, /if\(pO&&!mi&&lvv>=0&&lvv<2\) mi='q';/); const lf = new Function(fn(X, 'lvFix') + 'return lvFix;')(); assert.equal(lf(0, 'q', 1, {}), 1); assert.equal(lf(1, 'q', 1, {}), 1); assert.equal(lf(2, 'q', 1, {}), 2);
  assert.match(FX, /cfPut\(w,fc,0,window\.AlkyonWx&&AlkyonWx\.ftOf\?AlkyonWx\.ftOf\(w\.lat,w\.lng,tq\):0\)/, 'η πραγματική ώρα λήψης, όχι «τώρα»'); assert.match(FX, /e\.ft!==undefined&&/, 'εγγραφή παλιάς έκδοσης χωρίς ώρα → ζητιέται ξανά');
  const put = new Function('CF', 'CFMAX', 'cfPack', 'cfSave', fn(FX, 'cfPut') + 'return cfPut;')({ m: {} }, 20, () => [], () => {}); assert.equal(put({ k: 'a' }, {}, 0, null).ft, 0); assert.equal(put({ k: 'a' }, {}, 0, 5).ft, 5); assert.equal(put({ k: 'a' }, {}, 7, 9).ft, 7); });
test('Β10: ένα χρονόμετρο στην πρώτη λήξη από ριπές (6 ώρες) και κύμα (3)', () => {
  const T = []; let now = T00, ev = 0; const G = new Function('Date', 'setTimeout', 'clearTimeout', 'window', 'Event', 'var ser=1,serP=1;' + X.slice(X.indexOf('var exT=0'), X.indexOf('\n', X.indexOf('var exT=0'))) + 'return {expAt,ser:()=>ser};')({ now: () => now }, (f, ms) => { T.push([f, ms]); return T.length; }, () => {}, { dispatchEvent: () => ev++ }, class {});
  G.expAt([T00 + 6 * HR, T00 + 3 * HR]); assert.equal(T[0][1], 3 * HR + 50); G.expAt([T00 + 6 * HR, T00 + 3 * HR]); assert.equal(T.length, 1, 'όχι νέο σε κάθε ζωγραφική'); G.expAt([T00 + 2 * HR, 0]); assert.equal(T[1][1], 2 * HR + 50); now += 2 * HR + 50; T[1][0](); assert.equal(ev, 1); assert.equal(G.ser(), null); G.expAt([0, NaN, T00]); assert.equal(T.length, 2); });

/* ---------- Γ. Κείμενα ---------- */
test('Γ: «Χρειάζεται σύνδεση» μόνο χωρίς σύνδεση· αλλιώς φορτώνει / ξαναδοκιμάζει / σταμάτα το ▶, ΕΛ και EN', () => {
  const f = (en, on, refresh, play) => new Function('navigator', 'window', 'T', 'W', 'isStale', fn(WC, 'oldTxt') + 'return oldTxt(W,{});')({ onLine: on }, { AlkyonWindMap: { meta: () => ({ refresh }) } }, (a, b) => en ? b : a, { playing: () => play, agedTxt: () => 'aged' }, () => true);
  assert.equal(f(0, false, 'fail'), 'aged'); assert.equal(f(1, false, ''), 'aged'); /* m-map-offwx Ε7 (δηλωμένη αλλαγή): χωρίς σήμα «? Πρόγνωση πριν από … ώρες, χωρίς «✓».» */
  assert.equal(f(0, true, 'loading'), '? Παλιά δεδομένα, χωρίς «✓». Φορτώνει…'); assert.equal(f(1, true, 'loading'), '? Old data, no “✓”. Loading…'); assert.equal(f(0, true, 'fail'), '? Παλιά δεδομένα, χωρίς «✓». Ξαναδοκιμάζει…'); assert.equal(f(1, true, 'fail'), '? Old data, no “✓”. Trying again…');
  assert.equal(f(0, true, 'fail', true), '? Παλιά δεδομένα, χωρίς «✓». Σταμάτα το ▶ για νέα.'); assert.equal(f(1, true, '', true), '? Old data, no “✓”. Stop ▶ to update.'); });
