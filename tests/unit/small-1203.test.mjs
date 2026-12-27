// Alkyon · small-1203 (5/12/2026): μέγεθος κεφαλόποδων στο «Τι μου δουλεύει», Λογαριασμός, «Αναφορά προβλήματος», watchdog, CI.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';

const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

/* το πραγματικό v4/lure-adv.js σε vm, με ψεύτικο AK (μόνο όσα χρειάζεται το B.lureFishSize) */
function loadAdv(bites, tackle, en = false) {
  const T = (el, e) => en ? e : el;
  const store = { raw: k => k === 'bites' ? bites : k === 'tackle' ? tackle : [], get: (k, id) => tackle.find(t => t.id === id) || null };
  const AK = { h: () => ({}), T, EN: en, ls: { get: (k, d) => d, set() {} }, store, num: (x) => String(Math.round(x * 10) / 10) };
  const ctx = { window: { AK }, setTimeout: () => 0, console };
  vm.createContext(ctx); vm.runInContext(SRC('v4/spgroup.js'), ctx); vm.runInContext(SRC('v4/lure-adv.js'), ctx);
  return AK;
}
const egi = (id, n) => ({ id, type: 'lure', kind: 'egi', sizeEgi: n });
const sq = (tk, extra) => Object.assign({ species: 'Καλαμάρι', latin: 'Loligo vulgaris', lure: { tk } }, extra);

test('small-1203: καλαμάρι μετρά με το μέγεθος Μικρό/Μεσαίο/Μεγάλο (sz) της φόρμας', () => {
  const tackle = [egi('a', '2.5'), egi('b', '3.0')];
  const bites = [
    sq('a', { sz: 's' }), sq('a', { sz: 's' }), sq('a', { sz: 'm' }), sq('a', { sz: 's' }),
    sq('b', { sz: 'm' }), sq('b', { sz: 'm' }), sq('b', { sz: 'l' }), sq('b', { sz: 'm', cnt: 2 }), sq('b', { sz: 'm' }), sq('b', { sz: 's' }),
  ];
  const AK = loadAdv(bites, tackle), r = AK.lureFishSize();
  assert.equal(r.length, 1); assert.equal(r[0].ceph, true);
  assert.equal(r[0].big.k, '#3.0'); assert.equal(r[0].big.top, 'm'); assert.equal(r[0].big.n, 7); assert.equal(r[0].big.sz.m, 5);
  assert.equal(AK.lureFishSizeText(r[0]), 'τα μεγαλύτερα σε #3.0 · κυρίως μεσαία, 5 από 7 (#2.5: 4, #3.0: 7)');
  assert.equal(loadAdv(bites, tackle, true).lureFishSizeText(r[0]), 'biggest on #3.0 · mostly medium, 5 of 7 (#2.5: 4, #3.0: 7)');
});

test('small-1203: χωρίς sz, το μέγεθος βγαίνει από cm/kg με τα όρια της φόρμας', () => {
  const tackle = [egi('a', '2.5'), egi('b', '3.5')];
  const bites = [
    sq('a', { len: 12 }), sq('a', { len: 14 }), sq('a', { len: 18 }),          // s, s, m
    sq('b', { len: 26 }), sq('b', { len: 30 }), sq('b', { len: 20 }),          // l, l, m
    { species: 'Σουπιά', latin: 'Sepia officinalis', lure: { tk: 'a' }, kg: 0.2 }, // σουπιά: άλλο είδος
  ];
  const r = loadAdv(bites, tackle).lureFishSize();
  assert.equal(r.length, 1); assert.equal(r[0].big.k, '#3.5'); assert.equal(r[0].big.top, 'l');
  // όρια φόρμας: καλαμάρι < 15 / 15–25 / > 25 cm· σουπιά < 0,3 / 0,3–1 / > 1 kg· χταπόδι < 0,5 / 0,5–1,5 / > 1,5 kg
  const one = (b) => { const A = loadAdv([b, b, b, Object.assign({}, b, { lure: { tk: 'b' } }), Object.assign({}, b, { lure: { tk: 'b' } }), Object.assign({}, b, { lure: { tk: 'b' } })], tackle).lureFishSize(); return A[0].big.top; };
  assert.equal(one({ species: 'Σουπιά', latin: 'Sepia officinalis', lure: { tk: 'a' }, kg: 0.5 }), 'm');
  assert.equal(one({ species: 'Σουπιά', latin: 'Sepia officinalis', lure: { tk: 'a' }, kg: 1.2 }), 'l');
  assert.equal(one({ species: 'Χταπόδι', latin: 'Octopus vulgaris', lure: { tk: 'a' }, kg: 0.4 }), 's');
  assert.equal(one({ species: 'Καλαμάρι', lure: { tk: 'a' }, len: 25 }), 'm');
});

test('small-1203: κεφαλόποδα χωρίς μέγεθος, cm ή kg δεν μετράνε· τα άλλα ψάρια όπως πριν', () => {
  const tackle = [{ id: 'm1', type: 'lure', kind: 'minnow', len: 9 }, { id: 'm2', type: 'lure', kind: 'minnow', len: 14 }];
  const fish = (tk, len) => ({ species: 'Λαβράκι', latin: 'Dicentrarchus labrax', lure: { tk }, len });
  const bites = [fish('m1', 30), fish('m1', 34), fish('m1', 32), fish('m2', 50), fish('m2', 46), fish('m2', 48),
    sq('m1', {}), sq('m1', {}), sq('m1', {}), sq('m2', {}), sq('m2', {}), sq('m2', {})];
  const AK = loadAdv(bites, tackle), r = AK.lureFishSize();
  assert.equal(r.length, 1); assert.equal(r[0].ceph, false); assert.equal(r[0].big.k, '12–16 cm'); assert.equal(r[0].big.len, 48);
  assert.equal(AK.lureFishSizeText(r[0]), 'τα μεγαλύτερα σε 12–16 cm · 48 cm (8–12 cm: 3, 12–16 cm: 3)');
});

/* ---------- 4) watchdog: σφάλματα στον έλεγχο ασφαλείας, function «watch», UptimeRobot ---------- */
import { pathToFileURL } from 'node:url';
const res = (o, stc = 200) => ({ ok: stc < 400, status: stc, json: async () => o, text: async () => (o == null ? '' : JSON.stringify(o)), headers: new Map() });
const ENV = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_KEY: 'k', TELEGRAM_BOT_TOKEN: 't' };

/* ψεύτικος server με heartbeat που κρατιέται ανάμεσα στις εκτελέσεις· tgOk=false → το Telegram απαντά σφάλμα */
function fakeSrv() {
  const st = { hb: null, tgOk: true, readFail: false, tg: [] };
  st.F = async (url, opt = {}) => { url = String(url); const m = (opt.method || 'GET').toUpperCase();
    if (url.includes('/_system/heartbeat.json')) { if (m === 'POST') { st.hb = JSON.parse(opt.body); return res(null, 200); } return st.hb ? res(st.hb) : res(null, 404); }
    if (url.includes('api.telegram.org')) { st.tg.push(url); return st.tgOk ? res({ ok: true, result: [] }) : res({ ok: false, description: 'Bad Gateway' }, 502); }
    if (st.readFail && /safety_trips\?status=eq\.active&(lowbat|silence)/.test(url)) return res({ message: 'down' }, 500);
    return res(m === 'GET' ? [] : null, 200); };
  return st;
}
const runOnce = async (st) => { const { run } = await import(pathToFileURL(path.join(ROOT, 'safety-job.mjs')).href + '?small1203');
  return run({ env: ENV, fetch: st.F, PF: null, webpush: null, sendMail: null, log: () => {} }); };

test('small-1203 server: το heartbeat μετρά συνεχόμενες εκτελέσεις με σφάλμα στον έλεγχο ασφαλείας και μηδενίζει όταν περάσει', async () => {
  const st = fakeSrv(); st.tgOk = false;
  for (let i = 1; i <= 3; i++) { assert.equal((await runOnce(st)).ok, true); assert.equal(st.hb.safeFails, i); assert.match(st.hb.safeLast, /^Telegram updates: /); }
  st.tgOk = true; await runOnce(st); assert.equal(st.hb.safeFails, 0); assert.equal(st.hb.safeLast, null);
});

test('small-1203 server: αποτυχία ανάγνωσης safety_trips (μπαταρία/σιωπή) δεν είναι πια σιωπηλή· η εκτέλεση συνεχίζει όπως πριν', async () => {
  const st = fakeSrv(); st.readFail = true;
  const r = await runOnce(st); assert.equal(r.ok, true); assert.equal(st.hb.safeFails, 1); assert.match(st.hb.safeLast, /^safety read: /);
  assert.ok(st.hb.fails['safety read'] >= 1, 'το βήμα μετρά και στα fails ανά βήμα');
  const plain = fakeSrv(); await runOnce(plain); assert.equal(plain.hb.safeFails, 0, 'χωρίς σφάλμα: 0');
});

test('small-1203 watchdog: ειδοποίηση μόνο στην 3η αποτυχία της ασφάλειας, μία φορά ανά 6 ώρες, και «ξανά εντάξει»', async () => {
  const { decide } = await import(pathToFileURL(path.join(ROOT, 'tools/watchdog.mjs')).href);
  const now = Date.parse('2026-12-05T10:00:00Z'), fresh = new Date(now - 5 * 60000).toISOString(), W = { status: 200, json: { ok: 1, watch: 1 } };
  let wd = {};
  for (const sf of [1, 2]) { const d = decide({ hb: { at: fresh, safeFails: sf }, wd, watch: W, now }); assert.deepEqual(d.msgs, []); wd = d.wd; }
  let d = decide({ hb: { at: fresh, safeFails: 3, safeLast: 'Telegram send: 502' }, wd, watch: W, now });
  assert.equal(d.msgs.length, 1); assert.match(d.msgs[0], /απέτυχε 3 συνεχόμενες φορές/); assert.match(d.msgs[0], /Telegram send: 502/); wd = d.wd;
  d = decide({ hb: { at: new Date(now + 25 * 60000).toISOString(), safeFails: 4 }, wd, watch: W, now: now + 30 * 60000 }); assert.deepEqual(d.msgs, [], 'όχι ξανά μέσα στις 6 ώρες');
  d = decide({ hb: { at: new Date(now + 7 * 3600000 - 60000).toISOString(), safeFails: 40 }, wd, watch: W, now: now + 7 * 3600000 }); assert.equal(d.msgs.length, 1, 'ξανά μετά από 6 ώρες'); wd = d.wd;
  d = decide({ hb: { at: fresh, safeFails: 0 }, wd, watch: W, now }); assert.deepEqual(d.msgs, ['✅ Alkyon ασφάλεια: ο έλεγχος ασφαλείας τρέχει ξανά χωρίς σφάλμα.']);
});

test('small-1203 watchdog: ο παλιός έλεγχος (server σταμάτησε) ίδιος· «watch» που δεν απαντά → ειδοποίηση', async () => {
  const { decide } = await import(pathToFileURL(path.join(ROOT, 'tools/watchdog.mjs')).href);
  const now = Date.parse('2026-12-05T10:00:00Z'), old = new Date(now - 45 * 60000).toISOString(), W = { status: 503, json: { ok: 0, watch: 1, hb: 45 } };
  let d = decide({ hb: { at: old, safeFails: 9 }, wd: {}, watch: W, now });
  assert.equal(d.msgs.length, 1, 'μόνο το «δεν έχει τρέξει» (όχι και ασφάλεια ή watch)'); assert.match(d.msgs[0], /δεν έχει τρέξει εδώ και 45 λεπτά/); assert.equal(d.wd.down, true);
  d = decide({ hb: { at: new Date(now).toISOString() }, wd: d.wd, watch: { status: 200, json: { ok: 1, watch: 1 } }, now }); assert.deepEqual(d.msgs, ['✅ Alkyon server: τρέχει ξανά κανονικά.']);
  d = decide({ hb: null, wd: {}, watch: null, now }); assert.equal(d.msgs.length, 1); assert.match(d.msgs[0], /watch: η function των ρολογιών δεν απαντά/);
  d = decide({ hb: null, wd: d.wd, watch: { status: 502, json: null }, now: now + 600000 }); assert.deepEqual(d.msgs, [], 'μία φορά ανά 6 ώρες');
  d = decide({ hb: null, wd: d.wd, watch: { status: 200, json: { ok: 1, watch: 1 } }, now }); assert.deepEqual(d.msgs, ['✅ Alkyon watch: η function των ρολογιών απαντά ξανά.']);
});

test('small-1203 watch ?health=1: 200 με φρέσκο heartbeat, 503 όταν είναι παλιό ή η ασφάλεια απέτυχε 3 φορές· πριν από κάθε άλλο έλεγχο', async () => {
  process.env.SUPABASE_URL = 'https://x.supabase.co'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'k';
  const tmp = path.join(ROOT, 'tests', 'unit', '.tmp-watch-health-' + process.pid + '.mjs'); fs.writeFileSync(tmp, SRC('watch-index.ts'));
  let W; try { W = await import(pathToFileURL(tmp).href); } finally { fs.unlinkSync(tmp); }
  const now = Date.parse('2026-12-05T10:00:00Z'); let hb = null, seen = [];
  const F = async (u) => { seen.push(String(u)); return hb ? res(hb) : res(null, 404); };
  const call = async () => { const r = await W.handle(new Request('https://x.supabase.co/functions/v1/watch?health=1'), F, now); return [r.status, await r.json()]; };
  hb = { at: new Date(now - 4 * 60000).toISOString(), safeFails: 0 }; assert.deepEqual(await call(), [200, { ok: 1, watch: 1, hb: 4, safeFails: 0 }]);
  hb = { at: new Date(now - 40 * 60000).toISOString() }; assert.deepEqual(await call(), [503, { ok: 0, watch: 1, hb: 40, safeFails: 0 }]);
  hb = { at: new Date(now - 4 * 60000).toISOString(), safeFails: 3 }; assert.equal((await call())[0], 503);
  hb = null; assert.equal((await call())[0], 503);
  assert.ok(seen.every(u => u.includes('/_system/heartbeat.json')), 'διαβάζει μόνο το heartbeat');
  const r = await W.handle(new Request('https://x.supabase.co/functions/v1/watch'), F, now); assert.equal(r.status, 400, 'χωρίς health: όπως πριν (θέλει lat/lon)');
});
