// m-wave-alert (21/12/2026): υγεία της συλλογής επαλήθευσης (vf-collect?health=1) και νέος έλεγχος «vf» στον φύλακα alkyon-guard.
// Γιατί: δύο συλλογές τρέχουν μόνες τους στον server· αν σταματήσουν ή γράψουν alert, ο Dinos το μαθαίνει μόνο αν κοιτάξει τη βάση.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { V, H, T1, ENV, world } from './vf-world.mjs';
import { decide, VF_FAILS, REPEAT_MS } from '../../cloudflare/guard/guard-core.mjs';
import { check } from '../../cloudflare/guard/worker.js';

const at = t => new Date(t).toISOString();
const M = 60e3, get = async (w, now, env = ENV) => { w.now = now; const r = await V.handle(new Request('https://f/vf-collect?health=1'), env, w.F, now); return { status: r.status, j: await r.json() }; };
/* οι μετρήσεις (obs) θέλουν ψεύτικες πηγές που δεν χρειάζονται εδώ: η υγεία διαβάζει μόνο την κατάσταση, άρα γράφεται απευθείας μια καθαρή εκτέλεση */
const obsOk = (w, t) => w.state.set('vf-obs', { name: 'vf-obs', last_try: at(t), last_ok: at(t), info: { task: 'obs', alg: V.ALG } });
const all = async (w, t) => { await w.run(t, 'fc'); obsOk(w, t); await w.run(t, 'grid'); };

test('[alert:1] υγιής συλλογή: χωρίς μυστικό, 200, καμία ένδειξη προβλήματος· δεν εκθέτει δεδομένα ούτε κλειδιά', async () => {
  const w = world(); await all(w, T1); const r = await get(w, T1 + 5 * M);
  assert.equal(r.status, 200); assert.equal(r.j.vf, 1); assert.equal(r.j.off, false); assert.deepEqual(Object.keys(r.j.jobs), ['fc', 'obs', 'grid']);
  assert.deepEqual(r.j.jobs.fc.flags, []); assert.deepEqual(r.j.jobs.obs.flags, []); assert.equal(r.j.jobs.fc.try_min, 5);
  assert.deepEqual(r.j.bad, [], JSON.stringify(r.j));
  const txt = JSON.stringify(r.j); for (const s of Object.values(ENV)) if (typeof s === 'string' && s.length > 1) assert.ok(!txt.includes(s), 'κανένα μυστικό στην απάντηση');
  assert.ok(!/models|mask|noid|quiet/.test(txt), 'μόνο ηλικίες και ονόματα προβλημάτων');
});

test('[alert:2] το πλέγμα όσο μαθαίνει την ξηρά δεν έχει καθαρή εκτέλεση: ΔΕΝ είναι πρόβλημα· πρόβλημα γίνεται όταν σταματήσει να τρέχει', async () => {
  const w = world(); await w.run(T1, 'fc'); obsOk(w, T1); w.dry = (la, lo) => (la >= 34.5 && la <= 35.25 && lo >= 32.5 && lo <= 34 ? 'null' : null); await w.run(T1, 'grid');
  assert.ok(!w.state.get('vf-grid').last_ok); let r = await get(w, T1 + 10 * M); assert.deepEqual(r.j.jobs.grid.flags, []); assert.deepEqual(r.j.bad, []);
  w.dry = null; await w.run(T1 + 45 * M, 'fc'); obsOk(w, T1 + 45 * M); r = await get(w, T1 + 50 * M);   /* fc και obs έτρεξαν, το πλέγμα όχι εδώ και 50′ */
  assert.deepEqual(r.j.bad, ['grid: stale 50m']);
});

test('[alert:3] το cron σταμάτησε: «stale» ανά εργασία με τα δικά της όρια (fc 40′, obs 30′, grid 40′)· εργασία που δεν έτρεξε ποτέ: «no state»', async () => {
  const w = world(); await all(w, T1);
  let r = await get(w, T1 + 31 * M); assert.deepEqual(r.j.bad, ['obs: stale 31m']);
  r = await get(w, T1 + 41 * M); assert.deepEqual(r.j.bad, ['fc: stale 41m', 'obs: stale 41m', 'grid: stale 41m']);
  const w2 = world(); await w2.run(T1, 'fc'); r = await get(w2, T1 + M); assert.deepEqual(r.j.bad, ['obs: no state', 'grid: no state']);
  assert.deepEqual([V.HEALTH.fc.tryMin, V.HEALTH.obs.tryMin, V.HEALTH.grid.tryMin], [40, 30, 40]);
});

test('[alert:4] τρέχει αλλά όχι καθαρά: alert / stuck / error / stopped φαίνονται με το όνομά τους· πολλές ώρες χωρίς καθαρή εκτέλεση: «no ok»', async () => {
  const w = world(); await all(w, T1); const st = n => w.state.get(n);
  st('vf-fc').info = { ...st('vf-fc').info, alert: 'noid ecmwf_wam:sea' }; st('vf-obs').info = { ...st('vf-obs').info, stuck: ['DoM'], cor_capped: 2 }; st('vf-grid').info = { ...st('vf-grid').info, error: 'state write' };
  let r = await get(w, T1 + M); assert.deepEqual(r.j.bad, ['fc: alert noid ecmwf_wam:sea', 'obs: stuck DoM', 'obs: cor_capped', 'grid: error state write']);
  /* τρέχουν (πρόσφατη προσπάθεια) αλλά η τελευταία καθαρή εκτέλεση είναι 7 ώρες πίσω: fc όριο 6 ώρες, obs 2, πλέγμα 12 */
  const w2 = world(); await all(w2, T1); for (const n of ['vf-fc', 'vf-obs', 'vf-grid']) { w2.state.get(n).last_try = at(T1 + 7 * H); w2.state.get(n).last_ok = at(T1); }
  r = await get(w2, T1 + 7 * H + M); assert.deepEqual(r.j.bad, ['fc: no ok 7h', 'obs: no ok 7h']);
  const w3 = world(); await all(w3, T1); w3.dbMb = 320; await w3.run(T1 + 15 * M, 'grid'); r = await get(w3, T1 + 16 * M); assert.deepEqual(r.j.bad, ['grid: stopped']);
});

test('[alert:5] σκόπιμο σταμάτημα (VF_OFF=1) δεν είναι βλάβη· κατάσταση που δεν διαβάζεται → 503· με POST ισχύει ο κανονικός έλεγχος μυστικού· η υγεία δεν γράφει τίποτα', async () => {
  const w = world(); await all(w, T1); let r = await get(w, T1 + 3 * H, { ...ENV, VF_OFF: '1' }); assert.equal(r.j.off, true); assert.deepEqual(r.j.bad, []); assert.equal(r.j.jobs.fc.flags[0], 'stale 180m');
  w.stateFail = true; r = await get(w, T1 + M); assert.equal(r.status, 503); assert.equal(r.j.vf, 0); w.stateFail = false;
  const post = await V.handle(new Request('https://f/vf-collect?health=1', { method: 'POST' }), ENV, w.F, T1); assert.equal(post.status, 403);
  const n = w.runs.length, s0 = JSON.stringify([...w.state]); await get(w, T1 + M); assert.equal(w.runs.length, n); assert.equal(JSON.stringify([...w.state]), s0); assert.equal(V.ALG, 'vf7');
});

/* ---- φύλακας ---- */
const HB = { at: at(T1 - M), safeFails: 0 }, WATCH = { status: 200, json: { watch: 1 } }, vfOk = { status: 200, json: { vf: 1, bad: [] } }, vfBad = b => ({ status: 200, json: { vf: 1, bad: b } });
test('[alert:6] φύλακας: πρόβλημα στη συλλογή → μήνυμα μόνο στον 2ο συνεχόμενο κύκλο, με τους λόγους· όχι ξανά πριν από 6 ώρες· «δουλεύει ξανά» μία φορά', () => {
  let d = decide({ hb: HB, st: {}, watch: WATCH, now: T1, vf: vfBad(['obs: stale 31m']) }); assert.deepEqual(d.msgs, []); assert.equal(d.st.vfFails, 1);
  d = decide({ hb: { ...HB, at: at(T1 + 4 * M) }, st: d.st, watch: WATCH, now: T1 + 5 * M, vf: vfBad(['obs: stale 36m', 'fc: alert noid x']) }); assert.equal(VF_FAILS, 2);
  assert.deepEqual(d.msgs.map(m => m.key), ['vf']); assert.match(d.msgs[0].subject, /συλλογή/); assert.match(d.msgs[0].text, /obs: stale 36m/); assert.match(d.msgs[0].text, /fc: alert noid x/); assert.match(d.msgs[0].text, /Δεν επηρεάζει την εφαρμογή ούτε την ασφάλεια/);
  const t3 = T1 + 10 * M; let e = decide({ hb: { at: at(t3 - M) }, st: d.st, watch: WATCH, now: t3, vf: vfBad(['obs: stale 41m']) }); assert.deepEqual(e.msgs, []);
  const t4 = t3 + REPEAT_MS; e = decide({ hb: { at: at(t4 - M) }, st: e.st, watch: WATCH, now: t4, vf: vfBad(['obs: stale 6h']) }); assert.deepEqual(e.msgs.map(m => m.key), ['vf'], 'υπενθύμιση μετά από 6 ώρες');
  const t5 = t4 + 5 * M, f = decide({ hb: { at: at(t5 - M) }, st: e.st, watch: WATCH, now: t5, vf: vfOk }); assert.deepEqual(f.msgs.map(m => m.key), ['vf']); assert.match(f.msgs[0].subject, /^✅/); assert.equal(f.st.vfFails, 0);
  assert.deepEqual(decide({ hb: { at: at(t5 + 4 * M) }, st: f.st, watch: WATCH, now: t5 + 5 * M, vf: vfOk }).msgs, []);
});

test('[alert:7] φύλακας: μεμονωμένο πρόβλημα (ένας κύκλος) δεν στέλνει τίποτα· function που δεν απαντά μετρά ως πρόβλημα· σκόπιμο σταμάτημα όχι· οι έλεγχοι ασφαλείας δεν άλλαξαν', () => {
  let d = decide({ hb: HB, st: {}, watch: WATCH, now: T1, vf: vfBad(['fc: stale 41m']) }); d = decide({ hb: HB, st: d.st, watch: WATCH, now: T1 + 5 * M, vf: vfOk }); assert.deepEqual(d.msgs, []); assert.equal(d.st.vfFails, 0);
  d = decide({ hb: HB, st: {}, watch: WATCH, now: T1, vf: null }); d = decide({ hb: HB, st: d.st, watch: WATCH, now: T1 + 5 * M, vf: { status: 503, json: { vf: 0 } } }); assert.deepEqual(d.msgs.map(m => m.key), ['vf']); assert.match(d.msgs[0].text, /δεν απαντά \(HTTP 503\)/);
  d = decide({ hb: HB, st: { vfFails: 5 }, watch: WATCH, now: T1, vf: { status: 200, json: { vf: 1, off: true, bad: [] } } }); assert.deepEqual(d.msgs, []);
  /* χωρίς vf (παλιός τρόπος κλήσης) τίποτα δεν αλλάζει· πρόβλημα στη συλλογή ούτε κρύβει ούτε προκαλεί συναγερμό ασφαλείας */
  assert.deepEqual(decide({ hb: HB, st: {}, watch: WATCH, now: T1 }).msgs, []);
  d = decide({ hb: { at: at(T1 - 20 * M) }, st: { vfFails: 1 }, watch: WATCH, now: T1, vf: vfBad(['x']) }); assert.deepEqual(d.msgs.map(m => m.key).sort(), ['server', 'vf']);
  d = decide({ hb: HB, st: { vfFails: 1 }, watch: WATCH, now: T1, vf: vfBad(['x']) }); assert.deepEqual(d.msgs.map(m => m.key), ['vf'], 'υγιής ασφάλεια: μόνο το μήνυμα της συλλογής');
});

test('[alert:8] Worker: διαβάζει το vf-collect?health=1 χωρίς κλειδί· 2 κύκλοι με πρόβλημα → ένα email και ένα Telegram· «ξανά εντάξει» μετά', async () => {
  const mk = (bad, st0, t) => { const s = { mail: [], tg: [], put: null, hdr: 'x' }; const R = (b, c = 200) => ({ ok: c < 400, status: c, json: async () => b });
    s.F = async (url, o = {}) => { url = String(url);
      if (url.endsWith('heartbeat.json')) return R({ at: at(t - M), safeFails: 0 }); if (url.endsWith('guard.json') && (!o.method || o.method === 'GET')) return st0 ? R(st0) : R(null, 404);
      if (url.endsWith('guard.json')) { s.put = JSON.parse(o.body); return R({}); } if (url.includes('watch?health=1')) return R({ watch: 1 });
      if (url.includes('vf-collect?health=1')) { s.hdr = o.headers || null; return R({ ok: true, vf: 1, bad }); }
      if (url.includes('api.resend.com')) { s.mail.push(JSON.parse(o.body)); return R({}); } if (url.includes('app_admins')) return R([{ user_id: 'u1' }]); if (url.includes('safety_contacts')) return R([{ self_chat_id: '77' }]);
      if (url.includes('api.telegram.org')) { s.tg.push(JSON.parse(o.body)); return R({}); } return R(null, 404); }; return s; };
  const E = { SUPABASE_SERVICE_KEY: 'k', TELEGRAM_BOT_TOKEN: 't', RESEND_API_KEY: 'r' }, FAST = { sl: async () => {} };
  const a = mk(['grid: stale 50m'], null, T1); const r1 = await check(E, a.F, T1, FAST); assert.deepEqual(r1.msgs, []); assert.equal(a.put.vfFails, 1); assert.equal(a.hdr, null, 'καμία κεφαλίδα με κλειδί προς το vf-collect');
  const b = mk(['grid: stale 55m'], a.put, T1 + 5 * M); const r2 = await check(E, b.F, T1 + 5 * M, FAST); assert.deepEqual(r2.msgs, ['vf']); assert.equal(b.mail.length, 1); assert.equal(b.tg.length, 1); assert.match(b.mail[0].text, /grid: stale 55m/);
  const c = mk([], b.put, T1 + 10 * M); const r3 = await check(E, c.F, T1 + 10 * M, FAST); assert.deepEqual(r3.msgs, ['vf']); assert.match(c.mail[0].subject, /^✅/);
});
