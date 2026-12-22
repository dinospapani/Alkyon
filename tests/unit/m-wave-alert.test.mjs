// m-wave-alert (21/12/2026): υγεία της συλλογής επαλήθευσης (vf-collect?health=1) και νέοι έλεγχοι «vf…» στον φύλακα alkyon-guard.
// Γιατί: δύο συλλογές τρέχουν μόνες τους στον server· αν σταματήσουν ή γράψουν alert, ο Dinos το μαθαίνει μόνο αν κοιτάξει τη βάση.
// Γύρος 2 (έλεγχος ChatGPT στο 9e2278b): χωριστή κατάσταση ανά εργασία, επιβεβαίωση αποστολής, όριο στη μάθηση του πλέγματος,
// παύση (VF_OFF) χωρίς ψεύτικο «ξανά εντάξει», μόνο κωδικοί στη δημόσια απάντηση, καμία καθυστέρηση στους συναγερμούς ασφαλείας.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { V, H, T1, ENV, world } from './vf-world.mjs';
import { decide, VF_FAILS, VF_WHY, REPEAT_MS } from '../../cloudflare/guard/guard-core.mjs';
import { check } from '../../cloudflare/guard/worker.js';

const at = t => new Date(t).toISOString(), M = 60e3;
const get = async (w, now, env = ENV) => { V._healthReset(); w.now = now; const r = await V.handle(new Request('https://f/vf-collect?health=1'), env, w.F, now); return { status: r.status, j: await r.json() }; };
const flags = j => Object.fromEntries(Object.entries(j.jobs).map(([k, v]) => [k, v.flags]));
/* οι μετρήσεις (obs) θέλουν ψεύτικες πηγές που δεν χρειάζονται εδώ: η υγεία διαβάζει μόνο την κατάσταση, άρα γράφεται απευθείας μια καθαρή εκτέλεση */
const obsOk = (w, t) => w.state.set('vf-obs', { name: 'vf-obs', last_try: at(t), last_ok: at(t), info: { task: 'obs', alg: V.ALG } });
const all = async (w, t) => { await w.run(t, 'fc'); obsOk(w, t); await w.run(t, 'grid'); };
const OK = { fc: [], obs: [], grid: [] };

test('[alert:1] υγιής συλλογή: χωρίς μυστικό, 200, κανένα πρόβλημα· η απάντηση έχει μόνο ηλικίες και κωδικούς, και η βάση ρωτιέται μόνο για τα πεδία που χρειάζονται (όχι τη μάσκα)', async () => {
  const w = world(); await all(w, T1); const r = await get(w, T1 + 5 * M);
  assert.equal(r.status, 200); assert.equal(r.j.vf, 1); assert.equal(r.j.off, false); assert.deepEqual(flags(r.j), OK); assert.equal(r.j.jobs.fc.try_min, 5); assert.equal(r.j.jobs.fc.ok_min, 5);
  assert.deepEqual(Object.keys(r.j).sort(), ['alg', 'at', 'jobs', 'off', 'ok', 'vf']); for (const j of Object.values(r.j.jobs)) assert.deepEqual(Object.keys(j).sort(), ['flags', 'ok_min', 'try_min']);
  const q = w.calls.filter(u => u.includes('job_state?select=name,last_try,last_ok,')).pop(); assert.ok(q, 'ερώτημα με συγκεκριμένα πεδία'); assert.ok(!/select=[^&]*\binfo(,|&|$)/.test(q) && !q.includes('mask') && !q.includes('models'), q);
});

test('[alert:2] ποτέ ελεύθερο κείμενο: ό,τι κι αν γράφει το info (μήνυμα σφάλματος, κάτι που μοιάζει με κλειδί), βγαίνει μόνο ο κωδικός', async () => {
  const w = world(); await all(w, T1); const st = n => w.state.get(n);
  st('vf-fc').info = { ...st('vf-fc').info, alert: 'noid ecmwf_wam:sea apikey=SECRET123' }; st('vf-obs').info = { ...st('vf-obs').info, stuck: ['DoM'], cor_capped: 2, moved: [] }; st('vf-grid').info = { ...st('vf-grid').info, error: 'state write Bearer abc.def' };
  const r = await get(w, T1 + M); assert.deepEqual(flags(r.j), { fc: ['alert'], obs: ['stuck', 'cor_capped'], grid: ['error'] });
  const txt = JSON.stringify(r.j); assert.ok(!/SECRET|Bearer|noid|DoM|apikey/.test(txt), txt); for (const s of Object.values(ENV)) if (typeof s === 'string' && s.length > 1) assert.ok(!txt.includes(s));
  for (const f of Object.values(flags(r.j)).flat()) assert.ok(VF_WHY[f], 'ο φύλακας ξέρει κάθε κωδικό: ' + f);
});

test('[alert:3] το cron σταμάτησε: «stale» ανά εργασία με τα δικά της όρια (fc 40′, obs 30′, grid 40′)· εργασία που δεν έτρεξε ποτέ: «no_state»· πολλές ώρες χωρίς καθαρή εκτέλεση: «no_ok»', async () => {
  const w = world(); await all(w, T1);
  assert.deepEqual(flags((await get(w, T1 + 31 * M)).j), { fc: [], obs: ['stale'], grid: [] });
  assert.deepEqual(flags((await get(w, T1 + 41 * M)).j), { fc: ['stale'], obs: ['stale'], grid: ['stale'] });
  const w2 = world(); await w2.run(T1, 'fc'); assert.deepEqual(flags((await get(w2, T1 + M)).j), { fc: [], obs: ['no_state'], grid: ['no_state'] });
  /* τρέχουν (πρόσφατη προσπάθεια) αλλά η τελευταία καθαρή εκτέλεση είναι 7 ώρες πίσω: fc όριο 6 ώρες, obs 2, πλέγμα 12 */
  const w3 = world(); await all(w3, T1); for (const n of ['vf-fc', 'vf-obs', 'vf-grid']) { w3.state.get(n).last_try = at(T1 + 7 * H); w3.state.get(n).last_ok = at(T1); }
  assert.deepEqual(flags((await get(w3, T1 + 7 * H + M)).j), { fc: ['no_ok'], obs: ['no_ok'], grid: [] });
  const w4 = world(); await all(w4, T1); w4.dbMb = 320; await w4.run(T1 + 15 * M, 'grid'); assert.deepEqual(flags((await get(w4, T1 + 16 * M)).j).grid, ['stopped']);
  assert.deepEqual([V.HEALTH.fc.tryMin, V.HEALTH.obs.tryMin, V.HEALTH.grid.tryMin, V.HEALTH.fc.okMin, V.HEALTH.obs.okMin, V.HEALTH.grid.okMin], [40, 30, 40, 360, 120, 720]);
});

test('[r2:P0.3] πλέγμα: όσο μαθαίνει την ξηρά (χωρίς καθαρή εκτέλεση) δεν είναι πρόβλημα, αλλά ΜΟΝΟ για 96 ώρες από την πρώτη του εκτέλεση· μετά «never_ok»', async () => {
  const w = world(); await w.run(T1, 'fc'); obsOk(w, T1); w.dry = (la, lo) => (la >= 34.5 && la <= 35.25 && lo >= 32.5 && lo <= 34 ? 'null' : null); await w.run(T1, 'grid');
  assert.ok(!w.state.get('vf-grid').last_ok); assert.equal(w.state.get('vf-grid').info.since, at(T1), 'η πρώτη εκτέλεση γράφεται'); assert.deepEqual(flags((await get(w, T1 + 10 * M)).j).grid, []);
  const t2 = T1 + 15 * M; await w.run(t2, 'grid'); assert.equal(w.state.get('vf-grid').info.since, at(T1), 'και δεν αλλάζει στις επόμενες');
  const st = w.state.get('vf-grid'); st.last_try = at(T1 + 95 * H); assert.deepEqual(flags((await get(w, T1 + 95 * H + M)).j).grid, [], '95 ώρες: ακόμη μάθηση');
  st.last_try = at(T1 + 97 * H); assert.deepEqual(flags((await get(w, T1 + 97 * H + M)).j).grid, ['never_ok'], '97 ώρες χωρίς καμία καθαρή εκτέλεση'); assert.equal(V.GRID_LEARN_H, 96);
});

test('[r2:P0.3] τρέχει αλλά δεν παίρνει τίποτα: 3 συνεχόμενες εκτελέσεις όπου κανένα μοντέλο δεν είναι ok / partial / have / wait → «failing»· μία καλή εκτέλεση το μηδενίζει· τα «have» δεν είναι αποτυχία', async () => {
  const w = world(); const F0 = w.F; w.F = (u, o) => (/\/v1\/marine\?/.test(String(u)) ? Promise.resolve(new Response('{"error":true}', { status: 503 })) : F0(u, o));
  for (let k = 0; k < 3; k++) { const r = await w.run(T1 + k * 15 * M, 'grid'); assert.equal(r.j.failN, k + 1, JSON.stringify(r.j.models));
    assert.deepEqual(flags((await get(w, T1 + k * 15 * M + M)).j).grid, k < 2 ? [] : ['failing']); }
  assert.equal(V.FAIL_RUNS, 3); assert.ok(!w.state.get('vf-grid').last_ok, 'και μέσα στις 96 ώρες της μάθησης το «failing» φαίνεται');
  w.F = F0; let r = await w.run(T1 + 45 * M, 'grid'); assert.equal(r.j.failN, 0); assert.deepEqual(flags((await get(w, T1 + 46 * M)).j).grid, []);
  r = await w.run(T1 + 60 * M, 'grid'); assert.ok(Object.values(r.j.models).every(x => x === 'have')); assert.equal(r.j.failN, 0, 'όλα «έχω» = κανονική εκτέλεση');
});

test('[r2:P1.2] η απάντηση κρατιέται 60″ στη μνήμη: πολλά δημόσια αιτήματα = ένα ερώτημα στη βάση· μετά τα 60″ ξαναδιαβάζει· POST θέλει μυστικό· 503 αν η κατάσταση δεν διαβάζεται· δεν γράφει τίποτα', async () => {
  const w = world(); await all(w, T1); V._healthReset(); const n0 = w.calls.length, G = t => V.handle(new Request('https://f/vf-collect?health=1'), ENV, w.F, t).then(r => r.json());
  const a = await G(T1 + M); for (let i = 0; i < 20; i++) { const b = await G(T1 + M + i * 1000); assert.equal(b.cached, true); assert.deepEqual(b.jobs, a.jobs); }
  assert.equal(w.calls.length - n0, 1, 'ένα ερώτημα για 21 αιτήματα'); await G(T1 + M + 61e3); assert.equal(w.calls.length - n0, 2); assert.equal(V.HEALTH_TTL_MS, 60e3);
  w.stateFail = true; const r = await get(w, T1 + 5 * M); assert.equal(r.status, 503); assert.equal(r.j.vf, 0); w.stateFail = false;
  const post = await V.handle(new Request('https://f/vf-collect?health=1', { method: 'POST' }), ENV, w.F, T1); assert.equal(post.status, 403);
  const n = w.runs.length, s0 = JSON.stringify([...w.state]); await get(w, T1 + 6 * M); assert.equal(w.runs.length, n); assert.equal(JSON.stringify([...w.state]), s0); assert.equal(V.ALG, 'vf7');
  assert.equal((await get(w, T1 + 3 * H, { ...ENV, VF_OFF: '1' })).j.off, true);
});

/* ---- φύλακας ---- */
const WATCH = { status: 200, json: { watch: 1 } }, hb = t => ({ at: at(t - M), safeFails: 0 });
const vfJ = (f = {}) => ({ status: 200, json: { vf: 1, off: false, jobs: { fc: { try_min: 3, flags: f.fc || [] }, obs: { try_min: 2, flags: f.obs || [] }, grid: { try_min: 4, flags: f.grid || [] } } } });
const step = (st, t, vf) => decide({ hb: hb(t), st, watch: WATCH, now: t, vf }), keys = d => d.msgs.map(m => m.key);

test('[alert:6] φύλακας: πρόβλημα σε εργασία → μήνυμα μόνο στον 2ο συνεχόμενο κύκλο, με περιγραφή στα ελληνικά· όχι ξανά πριν από 6 ώρες· «δουλεύει ξανά» μία φορά· μεμονωμένο πρόβλημα δεν στέλνει τίποτα', () => {
  let d = step({}, T1, vfJ({ obs: ['stale'] })); assert.deepEqual(d.msgs, []); assert.equal(d.st['vf-obs'].fails, 1); assert.equal(VF_FAILS, 2);
  d = step(d.st, T1 + 5 * M, vfJ({ obs: ['stale'] })); assert.deepEqual(keys(d), ['vf-obs']); assert.match(d.msgs[0].subject, /μετρήσεις σταθμών/); assert.match(d.msgs[0].text, /δεν έχει τρέξει/); assert.match(d.msgs[0].text, /Οι λειτουργίες ασφαλείας παρακολουθούνται χωριστά/);
  assert.ok(!/Δεν επηρεάζει/.test(d.msgs[0].text), 'χωρίς απόλυτη διαβεβαίωση');
  let e = step(d.st, T1 + 10 * M, vfJ({ obs: ['stale'] })); assert.deepEqual(e.msgs, []);
  e = step(e.st, T1 + 10 * M + REPEAT_MS, vfJ({ obs: ['stale'] })); assert.deepEqual(keys(e), ['vf-obs'], 'υπενθύμιση μετά από 6 ώρες');
  const f = step(e.st, T1 + 15 * M + REPEAT_MS, vfJ()); assert.deepEqual(keys(f), ['vf-obs']); assert.match(f.msgs[0].subject, /^✅/); assert.equal(f.st['vf-obs'].fails, 0); assert.deepEqual(step(f.st, T1 + 20 * M + REPEAT_MS, vfJ()).msgs, []);
  let g = step({}, T1, vfJ({ fc: ['alert'] })); g = step(g.st, T1 + 5 * M, vfJ()); assert.deepEqual(g.msgs, []); assert.equal(g.st['vf-fc'].fails, 0);
});

test('[r2:P0.1] χωριστή κατάσταση ανά εργασία: το πλέγμα έχει ήδη ειδοποιήσει· όταν σταματήσουν ΚΑΙ οι μετρήσεις, φεύγει δικό τους μήνυμα (δεν κρύβονται 6 ώρες πίσω από το πλέγμα)', () => {
  let d = step({}, T1, vfJ({ grid: ['stopped'] })); d = step(d.st, T1 + 5 * M, vfJ({ grid: ['stopped'] })); assert.deepEqual(keys(d), ['vf-grid']);
  d = step(d.st, T1 + 10 * M, vfJ({ grid: ['stopped'], obs: ['stale'] })); assert.deepEqual(d.msgs, []);
  d = step(d.st, T1 + 15 * M, vfJ({ grid: ['stopped'], obs: ['stale'] })); assert.deepEqual(keys(d), ['vf-obs'], 'οι μετρήσεις ειδοποιούν μόνες τους');
  d = step(d.st, T1 + 20 * M, vfJ({ grid: ['stopped'] })); assert.deepEqual(keys(d), ['vf-obs']); assert.match(d.msgs[0].subject, /^✅/); assert.equal(d.st['vf-grid'].down, true, 'το πλέγμα μένει σε συναγερμό');
});

test('[r2:P1.1] σκόπιμο σταμάτημα (VF_OFF) μετά από συναγερμό = παύση: ούτε νέα βλάβη ούτε ψεύτικο «δουλεύει ξανά»· η κατάσταση μένει όπως ήταν', () => {
  let d = step({}, T1, vfJ({ fc: ['stale'] })); d = step(d.st, T1 + 5 * M, vfJ({ fc: ['stale'] })); assert.deepEqual(keys(d), ['vf-fc']);
  const off = { status: 200, json: { vf: 1, off: true, jobs: vfJ({ fc: ['stale'], obs: ['stale'], grid: ['stale'] }).json.jobs } };
  const p = step(d.st, T1 + 10 * M, off); assert.deepEqual(p.msgs, []); assert.deepEqual(p.st['vf-fc'], d.st['vf-fc']); assert.deepEqual(p.st['vf-obs'], d.st['vf-obs']);
  const q = step(p.st, T1 + 15 * M, vfJ()); assert.deepEqual(keys(q), ['vf-fc']); assert.match(q.msgs[0].subject, /^✅/, 'αποκατάσταση μόνο μετά από πραγματική υγιή απάντηση');
});

test('[alert:7] function που δεν απαντά = δικό της πρόβλημα («vf») μετά από 2 κύκλους, χωρίς να πειράζει την κατάσταση των εργασιών· άγνωστος κωδικός αγνοείται· οι έλεγχοι ασφαλείας δεν άλλαξαν', () => {
  let d = step({}, T1, null); d = step(d.st, T1 + 5 * M, { status: 503, json: { vf: 0 } }); assert.deepEqual(keys(d), ['vf']); assert.match(d.msgs[0].text, /δεν απαντά εδώ και 2 κύκλους.*HTTP 503/); assert.equal(d.st['vf-fc'], undefined);
  d = step(d.st, T1 + 10 * M, vfJ()); assert.deepEqual(keys(d), ['vf']); assert.match(d.msgs[0].subject, /^✅/);
  /* [r3:P1.3] άγνωστος κωδικός = πρόβλημα με γενική περιγραφή (ποτέ το ίδιο το κείμενο, ποτέ «υγιές») */
  let e = step({}, T1, vfJ({ fc: ['<script>alert(1)</script>', 'κάτι άλλο'] })); e = step(e.st, T1 + 5 * M, vfJ({ fc: ['<script>alert(1)</script>'] })); assert.deepEqual(keys(e), ['vf-fc']); assert.match(e.msgs[0].text, /δεν αναγνωρίζει/); assert.ok(!/script|κάτι άλλο/.test(e.msgs[0].text));
  /* [r3:P1.3] ελλιπής απάντηση (λείπει εργασία, λείπουν flags, HTTP όχι 2xx με vf:1) = «δεν απαντά»: δεν κλείνει ψεύτικα ανοιχτό συναγερμό */
  const open = { 'vf-grid': { down: true, alerted: T1, since: T1, fails: 3 } };
  for (const bad of [{ status: 200, json: { vf: 1, jobs: { fc: { flags: [] }, obs: { flags: [] } } } }, { status: 200, json: { vf: 1, jobs: { fc: {}, obs: { flags: [] }, grid: { flags: [] } } } }, { status: 500, json: vfJ().json }, { status: 200, json: { vf: 1 } }]) {
    let m = step(open, T1 + 5 * M, bad); assert.deepEqual(m.msgs, [], JSON.stringify(bad)); assert.deepEqual(m.st['vf-grid'], open['vf-grid'], 'ο συναγερμός του πλέγματος μένει ανοιχτός'); assert.equal(m.st.vf.fails, 1);
    m = step(m.st, T1 + 10 * M, bad); assert.deepEqual(keys(m), ['vf']); }
  /* χωρίς vf (δεν ελέγχθηκε) τίποτα δεν αλλάζει· πρόβλημα στη συλλογή ούτε κρύβει ούτε προκαλεί συναγερμό ασφαλείας */
  assert.deepEqual(decide({ hb: hb(T1), st: {}, watch: WATCH, now: T1 }).msgs, []); const keep = { 'vf-fc': { down: true, alerted: T1, since: T1, fails: 4 } }; assert.deepEqual(decide({ hb: hb(T1), st: keep, watch: WATCH, now: T1 + M }).st['vf-fc'], keep['vf-fc']);
  const s = decide({ hb: { at: at(T1 - 20 * M) }, st: { 'vf-obs': { fails: 1 } }, watch: WATCH, now: T1, vf: vfJ({ obs: ['stale'] }) }); assert.deepEqual(keys(s).sort(), ['server', 'vf-obs']);
});

/* ---- Worker ---- */
const mk = (o = {}) => { const s = { mail: [], tg: [], put: null, hdr: 'x', vfN: 0 }; const R = (b, c = 200) => ({ ok: c < 400, status: c, json: async () => b });
  s.F = async (url, q = {}) => { url = String(url);
    if (url.endsWith('heartbeat.json')) return R(o.hb || hb(o.t)); if (url.endsWith('guard.json') && (!q.method || q.method === 'GET')) return o.gd429 ? R(null, 429) : o.st ? R(o.st) : R(null, 404);
    if (url.endsWith('guard.json')) { s.put = JSON.parse(q.body); return R({}); } if (url.includes('watch?health=1')) return R({ watch: 1 });
    if (url.includes('vf-collect?health=1')) { s.vfN++; s.hdr = q.headers || null; s.sig = !!q.signal; if (o.vfThrow) throw new Error('timeout'); return R(o.vf ? o.vf.json : vfJ().json, o.vf ? o.vf.status : 200); }
    if (url.includes('api.resend.com')) { s.mail.push(JSON.parse(q.body)); return R({}, o.mailSt || 200); } if (url.includes('app_admins')) return R([{ user_id: 'u1' }]); if (url.includes('safety_contacts')) return R([{ self_chat_id: '77' }]);
    if (url.includes('api.telegram.org')) { s.tg.push(JSON.parse(q.body)); return R({}, o.tgSt || 200); } return R(null, 404); }; return s; };
const E = { SUPABASE_SERVICE_KEY: 'k', TELEGRAM_BOT_TOKEN: 't', RESEND_API_KEY: 'r' }, FAST = { sl: async () => {} };

test('[alert:8] Worker: ρωτά το vf-collect?health=1 χωρίς κλειδί· 2 κύκλοι με πρόβλημα → ένα email και ένα Telegram· «ξανά εντάξει» μετά', async () => {
  const bad = vfJ({ grid: ['stale'] });
  const a = mk({ t: T1, vf: bad }); const r1 = await check(E, a.F, T1, FAST); assert.deepEqual(r1.msgs, []); assert.equal(a.put['vf-grid'].fails, 1); assert.equal(a.hdr, null, 'καμία κεφαλίδα με κλειδί προς το vf-collect');
  const b = mk({ t: T1 + 5 * M, vf: bad, st: a.put }); const r2 = await check(E, b.F, T1 + 5 * M, FAST); assert.deepEqual(r2.msgs, ['vf-grid']); assert.equal(b.mail.length, 1); assert.equal(b.tg.length, 1); assert.match(b.mail[0].text, /πλέγμα κύματος/); assert.equal(r2.undelivered, undefined);
  const c = mk({ t: T1 + 10 * M, st: b.put }); const r3 = await check(E, c.F, T1 + 10 * M, FAST); assert.deepEqual(r3.msgs, ['vf-grid']); assert.match(c.mail[0].subject, /^✅/);
});

test('[r2:P1.3] ο έλεγχος της συλλογής δεν καθυστερεί την ασφάλεια: ΜΙΑ προσπάθεια με χρονικό όριο (όχι 3 × 20″)· αν σκάσει, οι συναγερμοί ασφαλείας βγαίνουν κανονικά· αν η κατάσταση του φύλακα δεν διαβάζεται, δεν ρωτά καθόλου', async () => {
  let slept = 0; const SL = { sl: async () => { slept++; } };
  const a = mk({ t: T1, vf: { status: 503, json: null } }); await check(E, a.F, T1, SL); assert.equal(a.vfN, 1, 'καμία επανάληψη'); assert.equal(slept, 0); assert.equal(a.sig, true, 'με χρονικό όριο');
  const b = mk({ t: T1, vfThrow: true, hb: { at: at(T1 - 40 * M) } }); const r = await check(E, b.F, T1, FAST); assert.deepEqual(r.msgs, ['server'], 'ο συναγερμός ασφαλείας φεύγει παρότι το vf-collect δεν απάντησε'); assert.equal(b.put.vf.fails, 1);
  const { _mem } = await import('../../cloudflare/guard/worker.js'); for (const k in _mem) delete _mem[k];
  const c = mk({ t: T1, gd429: true }); await check(E, c.F, T1, FAST); assert.equal(c.vfN, 0); for (const k in _mem) delete _mem[k];
});

test('[r2:P0.2] μήνυμα που ΚΑΝΕΝΑ κανάλι δεν δέχτηκε δεν μετρά ως «ειδοποιήθηκε»: ξαναδοκιμάζει στον επόμενο κύκλο (όχι σιωπή 6 ωρών)· ένα κανάλι αρκεί· ισχύει και για τους συναγερμούς ασφαλείας και για το «ξανά εντάξει»', async () => {
  const bad = vfJ({ obs: ['stale'] }), st1 = { 'vf-obs': { fails: 1 } };
  const a = mk({ t: T1, vf: bad, st: st1, mailSt: 503, tgSt: 503 }); const r1 = await check(E, a.F, T1, FAST); assert.deepEqual(r1.msgs, ['vf-obs']); assert.deepEqual(r1.undelivered, ['vf-obs']); assert.ok(!a.put['vf-obs'].down && !a.put['vf-obs'].alerted, 'δεν γράφτηκε ως ειδοποιημένο');
  const b = mk({ t: T1 + 5 * M, vf: bad, st: a.put }); const r2 = await check(E, b.F, T1 + 5 * M, FAST); assert.deepEqual(r2.msgs, ['vf-obs'], 'ξανά στον επόμενο κύκλο'); assert.equal(b.mail.length, 1); assert.equal(b.put['vf-obs'].down, true); assert.equal(r2.undelivered, undefined);
  const c = mk({ t: T1 + 10 * M, vf: bad, st: b.put }); assert.deepEqual((await check(E, c.F, T1 + 10 * M, FAST)).msgs, [], 'μετά την επιτυχημένη αποστολή ισχύει το εξάωρο');
  const d = mk({ t: T1, vf: bad, st: st1, mailSt: 503 }); const r4 = await check(E, d.F, T1, FAST); assert.equal(r4.undelivered, undefined); assert.equal(d.put['vf-obs'].down, true, 'το Telegram το δέχτηκε: αρκεί');
  /* συναγερμός ασφαλείας («ο έλεγχος δεν τρέχει») με τα δύο κανάλια κάτω → ξανά στον επόμενο κύκλο */
  const old = { at: at(T1 - 40 * M) }, e = mk({ t: T1, hb: old, mailSt: 500, tgSt: 500 }); const r5 = await check(E, e.F, T1, FAST); assert.deepEqual(r5.undelivered, ['server']); assert.ok(!e.put.server);
  const f = mk({ t: T1 + 5 * M, hb: old, st: e.put }); assert.deepEqual((await check(E, f.F, T1 + 5 * M, FAST)).msgs, ['server']); assert.equal(f.put.server.down, true);
  /* «ξανά εντάξει» που δεν παραδόθηκε → η βλάβη μένει ανοιχτή και το ✅ ξαναστέλνεται */
  const g = mk({ t: T1 + 10 * M, st: f.put, mailSt: 503, tgSt: 503 }); const r7 = await check(E, g.F, T1 + 10 * M, FAST); assert.deepEqual(r7.undelivered, ['server']); assert.equal(g.put.server.down, true);
  const h = mk({ t: T1 + 15 * M, st: g.put }); const r8 = await check(E, h.F, T1 + 15 * M, FAST); assert.deepEqual(r8.msgs, ['server']); assert.match(h.mail[0].subject, /^✅/); assert.equal(h.put.server.down, false);
});

test('[r3:P0.1] κανονική μάθηση του πλέγματος δεν είναι «failing»: partial μόνο από «dry?» είναι καλό, και όταν εξαντληθούν οι προσπάθειες («gave up partial») είναι ουδέτερο· partial με χαμένους κόμβους ή «few» μετρά ως αποτυχία', async () => {
  const island = (la, lo) => (la >= 34.5 && la <= 35.25 && lo >= 32.5 && lo <= 34 ? 'null' : null);
  const w = world(); w.dry = island; let r;
  for (let k = 0; k < V.MAX_TRIES + 4; k++) { r = await w.run(T1 + k * 15 * M, 'grid'); assert.equal(r.j.failN, 0, 'εκτέλεση ' + (k + 1) + ': ' + JSON.stringify(r.j.models)); }
  assert.ok(Object.values(r.j.models).every(x => x === 'gave up partial'), JSON.stringify(r.j.models)); assert.deepEqual(flags((await get(w, T1 + (V.MAX_TRIES + 3) * 15 * M + M)).j).grid, [], 'κανένας ψεύτικος συναγερμός όσο μαθαίνει');
  /* πραγματική βλάβη: λίγοι κόμβοι με τιμή («few») → κάθε εκτέλεση μετρά, και μετά την εξάντληση συνεχίζει να μετρά */
  const w2 = world(); w2.dry = (la, lo) => (lo >= 32 ? 'null' : null); let q;
  for (let k = 0; k < 3; k++) q = await w2.run(T1 + k * 15 * M, 'grid'); assert.equal(q.j.failN, 3, JSON.stringify(q.j.models)); assert.deepEqual(flags((await get(w2, T1 + 31 * M)).j).grid, ['failing']);
  for (let k = 3; k < V.MAX_TRIES + 2; k++) q = await w2.run(T1 + k * 15 * M, 'grid'); assert.ok(Object.values(q.j.models).every(x => x === 'gave up partial')); assert.equal(q.j.failN, V.MAX_TRIES + 2);
  /* κόμβοι που είχαν δώσει τιμή και χάθηκαν («lost») = αποτυχία, όχι μάθηση */
  const w3 = world(); await w3.run(T1, 'grid'); const R2 = T1 + 6 * H; for (const c of Object.keys(w3.meta)) w3.meta[c] = { ...w3.meta[c], run: w3.meta[c].run + 6 * H, av: w3.meta[c].av + 6 * H, end: w3.meta[c].end + 6 * H }; w3.apiRun = w3.meta[Object.keys(w3.meta)[0]].run;
  w3.dry = la => (la <= 34.5 ? 'null' : null); const l = await w3.run(R2, 'grid'); assert.ok(Object.values(l.j.models).every(x => /^partial /.test(x)), JSON.stringify(l.j.models)); assert.equal(l.j.failN, 1);
});

test('[r3:P0.2] αν το guard.json δεν γράφεται, ο φύλακας ΔΕΝ μένει σιωπηλός: οι μετρητές συνεχίζουν από τη μνήμη (ειδοποίηση στον 2ο κύκλο), το αποτέλεσμα το λέει, και φεύγει ένα μήνυμα «δεν μπορώ να αποθηκεύσω» (όχι σε κάθε κύκλο)', async () => {
  const { _mem } = await import('../../cloudflare/guard/worker.js'); for (const k in _mem) delete _mem[k];
  const bad = vfJ({ obs: ['stale'] }), mkW = t => { const s = mk({ t, vf: bad }), F0 = s.F; s.F = (u, q = {}) => (String(u).endsWith('guard.json') && q.method === 'POST' ? Promise.resolve({ ok: false, status: 503, json: async () => null }) : F0(u, q)); return s; };
  const a = mkW(T1); const r1 = await check(E, a.F, T1, FAST); assert.equal(r1.state_write_failed, true); assert.deepEqual(r1.msgs, []); assert.equal(a.mail.length, 1); assert.match(a.mail[0].subject, /δεν μπορεί να αποθηκεύσει/);
  const b = mkW(T1 + 5 * M); const r2 = await check(E, b.F, T1 + 5 * M, FAST); assert.deepEqual(r2.msgs, ['vf-obs'], 'ο 2ος κύκλος ειδοποιεί παρότι τίποτα δεν γράφτηκε στο Storage'); assert.equal(b.mail.length, 1, 'μόνο το μήνυμα της βλάβης· το «δεν μπορώ να αποθηκεύσω» όχι ξανά'); assert.match(b.mail[0].text, /μετρήσεις σταθμών/);
  const c = mkW(T1 + 10 * M); const r3 = await check(E, c.F, T1 + 10 * M, FAST); assert.deepEqual(r3.msgs, [], 'και δεν ξαναστέλνει το ίδιο σε κάθε κύκλο'); assert.equal(c.mail.length, 0);
  /* μόλις γραφτεί ξανά, η κατάσταση της μνήμης αποθηκεύεται και η μνήμη αδειάζει */
  const d = mk({ t: T1 + 15 * M, vf: bad }); const r4 = await check(E, d.F, T1 + 15 * M, FAST); assert.equal(r4.state_write_failed, undefined); assert.equal(d.put['vf-obs'].down, true); assert.equal(_mem._st, undefined);
  for (const k in _mem) delete _mem[k];
});

test('[r4:P0.1] το guard.json δεν ΔΙΑΒΑΖΕΤΑΙ για πολλούς κύκλους ενώ το heartbeat είναι υγιές: ο φύλακας το λέει (ένα μήνυμα, όχι σε κάθε κύκλο), δεν γράφει πάνω στην παλιά κατάσταση, καμία ψεύτικη αποκατάσταση· αν δεν διαβάζεται ούτε το heartbeat, δεν φεύγουν δύο ίδια μηνύματα', async () => {
  const { _mem } = await import('../../cloudflare/guard/worker.js'); for (const k in _mem) delete _mem[k];
  let mails = 0, puts = 0;
  for (let k = 0; k < 4; k++) { const t = T1 + k * 5 * M, s = mk({ t, gd429: true, vf: vfJ({ obs: ['stale'] }) }); const r = await check(E, s.F, t, FAST);
    assert.equal(r.state_read_failed, true); assert.equal(s.vfN, 0); assert.ok(!s.mail.some(m => /^✅/.test(m.subject))); mails += s.mail.length; if (s.put) puts++;
    if (!k) { assert.equal(s.mail.length, 1); assert.match(s.mail[0].subject, /δεν μπορεί να διαβάσει την κατάστασή του/); assert.match(s.mail[0].text, /παρακολούθηση της συλλογής δεδομένων έχει προσωρινά διακοπεί/); } }
  assert.equal(mails, 1, 'ένα μήνυμα σε 4 κύκλους'); assert.equal(puts, 0, 'η παλιά κατάσταση δεν αντικαθίσταται');
  const s6 = mk({ t: T1 + 20 * M + REPEAT_MS, gd429: true }); await check(E, s6.F, T1 + 20 * M + REPEAT_MS, FAST); assert.equal(s6.mail.length, 1, 'υπενθύμιση μετά από 6 ώρες');
  /* ούτε το heartbeat διαβάζεται → μόνο ο υπάρχων συναγερμός «read», όχι και δεύτερο μήνυμα */
  for (const k in _mem) delete _mem[k];
  const z = mk({ t: T1, gd429: true }), F0 = z.F; z.F = (u, q = {}) => (String(u).endsWith('heartbeat.json') ? Promise.resolve({ ok: false, status: 429, json: async () => null }) : F0(u, q));
  const rz = await check(E, z.F, T1, FAST); assert.deepEqual(rz.msgs, ['read']); assert.equal(z.mail.length, 1); assert.match(z.mail[0].subject, /heartbeat/);
  for (const k in _mem) delete _mem[k];
});
