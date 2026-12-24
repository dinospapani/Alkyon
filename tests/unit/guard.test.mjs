// r-overdue Β (15/12/2026): φύλακας «alkyon-guard» (Cloudflare, κάθε 5′) για τον έλεγχο ασφαλείας.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decide, MAX_AGE_MIN } from '../../cloudflare/guard/guard-core.mjs';
import { check } from '../../cloudflare/guard/worker.js';

const NOW = Date.parse('2026-12-15T13:00:00Z');
const hbAt = min => ({ at: new Date(NOW - min * 60000).toISOString(), safeFails: 0 });
const OKW = { status: 200, json: { ok: 1, watch: 1 } };

test('φρέσκο heartbeat (5′) → τίποτα· 16′ → ειδοποίηση «δεν τρέχει»· όριο 15′', () => {
  assert.equal(MAX_AGE_MIN, 15);
  assert.deepEqual(decide({ hb: hbAt(5), watch: OKW, now: NOW }).msgs, []);
  const d = decide({ hb: hbAt(16), watch: OKW, now: NOW });
  assert.deepEqual(d.msgs.map(m => m.key), ['server']); assert.match(d.msgs[0].text, /16 λεπτά/); assert.ok(d.st.server.down);
});

// guard-retry (16/12/2026): ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ του παλιού test — ένα «δεν διαβάζεται» δεν ειδοποιεί πια αμέσως, μόνο στον 2ο συνεχόμενο κύκλο,
// με δικό του μήνυμα (key 'read'), όχι «ΔΕΝ τρέχει». Η επανάληψη ανά 6 ώρες και το «ξανά εντάξει» μένουν.
test('δεν διαβάζεται το heartbeat → 1ος κύκλος τίποτα, 2ος ειδοποίηση «δεν μπορεί να διαβάσει»· όχι επανάληψη πριν τις 6 ώρες· «ξανά εντάξει» όταν γυρίσει', () => {
  const a0 = decide({ hb: null, read: false, watch: OKW, now: NOW });
  assert.deepEqual(a0.msgs, []); assert.equal(a0.st.readFails, 1);
  const a = decide({ hb: null, read: false, st: a0.st, watch: OKW, now: NOW + 300000 });
  assert.deepEqual(a.msgs.map(m => m.key), ['read']); assert.match(a.msgs[0].subject, /δεν μπορεί να διαβάσει/); assert.doesNotMatch(a.msgs[0].subject, /ΔΕΝ τρέχει/);
  const b = decide({ hb: null, read: false, st: a.st, watch: OKW, now: NOW + 3600000 }); assert.deepEqual(b.msgs, []);
  const c = decide({ hb: null, read: false, st: a.st, watch: OKW, now: NOW + 6.5 * 3600000 }); assert.deepEqual(c.msgs.map(m => m.key), ['read']);
  const e = decide({ hb: { at: new Date(NOW + 7 * 3600000).toISOString() }, st: c.st, watch: OKW, now: NOW + 7 * 3600000 + 60000 });
  assert.equal(e.msgs.length, 1); assert.equal(e.msgs[0].key, 'read'); assert.match(e.msgs[0].subject, /^✅/); assert.equal(e.st.readFails, 0);
});

test('guard-retry: ένα «δεν διαβάζεται» ανάμεσα σε καλούς κύκλους δεν ειδοποιεί και μηδενίζει· όσο δεν διαβάζεται, ο συναγερμός «server» ούτε κλείνει ούτε ανοίγει', () => {
  const a = decide({ hb: null, read: false, watch: OKW, now: NOW });
  const b = decide({ hb: hbAt(1), st: a.st, watch: OKW, now: NOW + 300000 });
  assert.deepEqual(b.msgs, []); assert.equal(b.st.readFails, 0);
  const down = decide({ hb: hbAt(20), watch: OKW, now: NOW });
  assert.deepEqual(down.msgs.map(m => m.key), ['server']);
  const u = decide({ hb: null, read: false, st: down.st, watch: OKW, now: NOW + 300000 });
  assert.deepEqual(u.msgs, []); assert.ok(u.st.server.down);
  const missing = decide({ hb: null, read: true, watch: OKW, now: NOW }); // διαβάστηκε αλλά λείπει (404) → αμέσως «ΔΕΝ τρέχει»
  assert.deepEqual(missing.msgs.map(m => m.key), ['server']);
});

test('guard-retry: retry() ξαναδοκιμάζει σε 429/5xx/σφάλμα δικτύου, όχι σε 200/404· έως 3 προσπάθειες με αναμονή', async () => {
  const { retry } = await import('../../cloudflare/guard/worker.js');
  const waits = []; const sl = async ms => { waits.push(ms); };
  let n = 0; const r1 = await retry(async () => (++n < 3 ? { ok: false, status: 429 } : { ok: true, status: 200 }), { sl });
  assert.equal(r1.status, 200); assert.equal(n, 3); assert.deepEqual(waits, [20000, 20000]);
  n = 0; const r2 = await retry(async () => { n++; throw new Error('net'); }, { sl }); assert.equal(n, 3); assert.equal(r2.ok, false);
  n = 0; const r3 = await retry(async () => { n++; return { ok: false, status: 404 }; }, { sl }); assert.equal(n, 1); assert.equal(r3.status, 404);
  n = 0; const r4 = await retry(async () => { n++; return { ok: false, status: 503 }; }, { sl }); assert.equal(n, 3); assert.equal(r4.status, 503);
});

const mkStore = ({ hb429 = 0, gd429 = 0, hb = null } = {}) => { const s = { mail: [], tg: [], put: null, hbN: 0, gdN: 0 };
  s.F = async (url, o = {}) => { url = String(url);
    const R = (b, st = 200) => ({ ok: st < 400, status: st, json: async () => b });
    if (url.endsWith('heartbeat.json')) return ++s.hbN <= hb429 ? R(null, 429) : R(hb || { at: new Date(NOW - 60000).toISOString(), safeFails: 0 });
    if (url.endsWith('guard.json') && (!o.method || o.method === 'GET')) return ++s.gdN <= gd429 ? R(null, 429) : R(null, 404);
    if (url.endsWith('guard.json')) { s.put = JSON.parse(o.body); return R({}); }
    if (url.includes('watch?health=1')) return R({ ok: 1, watch: 1 }); if (url.includes('vf-collect?health=1')) return R({ ok: true, vf: 1, jobs: { fc: { try_min: 1, flags: [] }, obs: { try_min: 1, flags: [] }, grid: { try_min: 1, flags: [] } } });   /* m-wave-alert (Κύμα, δηλωμένη προσθήκη): υγιής συλλογή επαλήθευσης */
    if (url.includes('api.resend.com')) { s.mail.push(JSON.parse(o.body)); return R({ id: 'm' }); }
    if (url.includes('app_admins')) return R([{ user_id: 'u1' }]);
    if (url.includes('safety_contacts')) return R([{ self_chat_id: '77' }]);
    if (url.includes('api.telegram.org')) { s.tg.push(JSON.parse(o.body)); return R({ ok: true }); }
    return R(null, 404); };
  return s; };
const ENV = { SUPABASE_SERVICE_KEY: 'k', TELEGRAM_BOT_TOKEN: 't', RESEND_API_KEY: 'r' };
const FAST = { sl: async () => {} };

test('guard-retry Worker: το σενάριο της 16/12 21:20 (heartbeat και guard.json δίνουν 429 μία φορά) → κανένα email, κατάσταση γράφεται', async () => {
  const a = mkStore({ hb429: 1, gd429: 1 });
  const r = await check(ENV, a.F, NOW, FAST);
  assert.deepEqual(r.msgs, []); assert.equal(a.mail.length, 0); assert.equal(a.tg.length, 0); assert.equal(a.hbN, 2); assert.ok(a.put); assert.equal(a.put.readFails, 0);
});

test('guard-retry Worker: heartbeat 429 σε όλες τις προσπάθειες → 1ος κύκλος χωρίς email (readFails 1), 2ος κύκλος email «δεν μπορεί να διαβάσει»', async () => {
  const a = mkStore({ hb429: 99 });
  const r1 = await check(ENV, a.F, NOW, FAST); assert.deepEqual(r1.msgs, []); assert.equal(a.put.readFails, 1);
  const b = mkStore({ hb429: 99 }); const F2 = async (u, o = {}) => (String(u).endsWith('guard.json') && (!o.method || o.method === 'GET'))
    ? { ok: true, status: 200, json: async () => a.put } : b.F(u, o);
  const r2 = await check(ENV, F2, NOW + 300000, FAST);
  assert.deepEqual(r2.msgs, ['read']); assert.equal(b.mail.length, 1); assert.match(b.mail[0].subject, /δεν μπορεί να διαβάσει/);
});

test('guard-retry Worker: ούτε heartbeat ούτε guard.json διαβάζονται → ειδοποίηση μία φορά, όχι ξανά στον επόμενο κύκλο, χωρίς εγγραφή guard.json', async () => {
  const { _mem } = await import('../../cloudflare/guard/worker.js'); for (const k in _mem) delete _mem[k];
  const a = mkStore({ hb429: 99, gd429: 99 });
  const r1 = await check(ENV, a.F, NOW, FAST); assert.deepEqual(r1.msgs, ['read']); assert.equal(a.mail.length, 1); assert.equal(a.put, null);
  const b = mkStore({ hb429: 99, gd429: 99 });
  const r2 = await check(ENV, b.F, NOW + 300000, FAST); assert.deepEqual(r2.msgs, []); assert.equal(b.mail.length, 0);
  for (const k in _mem) delete _mem[k];
});

// m-guard-watch (23/12/2026): ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ του παλιού test: το «watch κάτω» ειδοποιεί πια στον 2ο συνεχόμενο κύκλο, όχι στον 1ο.
test('ο server τρέχει αλλά ο έλεγχος ασφαλείας αποτυγχάνει 2 φορές → ειδοποίηση με την αιτία· watch κάτω → ειδοποίηση στον 2ο κύκλο', () => {
  const hb = t => ({ at: new Date(t - 60000).toISOString(), safeFails: 2, safeLast: 'Telegram 401' }), W = { status: 502, json: null };
  const d = decide({ hb: hb(NOW), watch: W, now: NOW });
  assert.deepEqual(d.msgs.map(m => m.key), ['safe']); assert.equal(d.st.watch.fails, 1); assert.ok(!d.st.watch.down);
  assert.match(d.msgs.find(m => m.key === 'safe').text, /Telegram 401/);
  const d2 = decide({ hb: hb(NOW + 300000), st: d.st, watch: W, now: NOW + 300000 });
  assert.deepEqual(d2.msgs.map(m => m.key), ['watch']); assert.match(d2.msgs[0].text, /2 ελέγχους \(~10 λεπτά\).*HTTP 502/); assert.ok(d2.st.watch.down);
});

test('m-guard-watch: 3η αποτυχία → όχι δεύτερο μήνυμα, since αμετάβλητο· επανάληψη μόνο μετά από 6 ώρες· «ξανά εντάξει» μηδενίζει', () => {
  const H = t => hbAt(1) && { at: new Date(t - 60000).toISOString(), safeFails: 0 }, W = null; let st = {}, t = NOW;
  const step = (w = W) => { const d = decide({ hb: H(t), st, watch: w, now: t }); st = d.st; t += 300000; return d.msgs.map(m => m.subject); };
  assert.deepEqual(step(), []); const two = step(); assert.equal(two.length, 1); const since = st.watch.since;
  assert.deepEqual(step(), []); assert.equal(st.watch.since, since); assert.equal(st.watch.fails, 3);
  t = NOW + 6.5 * 3600000; assert.equal(step().length, 1);
  const ok = step(OKW); assert.equal(ok.length, 1); assert.match(ok[0], /^✅/); assert.equal(st.watch.fails, 0); assert.ok(!st.watch.down);
});

test('m-guard-watch: αποτυχία-επιτυχία-αποτυχία → κανένα μήνυμα και κανένα ψεύτικο «ξανά εντάξει»· παλιά κατάσταση χωρίς μετρητή δουλεύει', () => {
  let st = {}, t = NOW; const H = () => ({ at: new Date(t - 60000).toISOString(), safeFails: 0 });
  for (const w of [null, OKW, { status: 500, json: null }, OKW]) { const d = decide({ hb: H(), st, watch: w, now: t }); assert.deepEqual(d.msgs, []); st = d.st; t += 300000; }
  /* κατάσταση από παλιότερη έκδοση του φύλακα: watch ήδη «κάτω», χωρίς fails → δεν ξαναστέλνει πριν τις 6 ώρες, και κλείνει κανονικά */
  const old = { watch: { down: true, alerted: NOW - 3600000, since: NOW - 3600000 } };
  const a = decide({ hb: H(), st: old, watch: null, now: t }); assert.deepEqual(a.msgs, []); assert.ok(a.st.watch.down);
  const b = decide({ hb: H(), st: a.st, watch: OKW, now: t + 300000 }); assert.equal(b.msgs.length, 1); assert.match(b.msgs[0].subject, /^✅/);
  /* HTTP 503 αλλά σώμα watch:1 μετρά «ζωντανό», όπως πριν */
  assert.deepEqual(decide({ hb: H(), watch: { status: 503, json: { watch: 1 } }, now: t }).msgs, []);
});

test('Worker: email (Resend) ΚΑΙ Telegram στους διαχειριστές, κατάσταση στο guard.json· χωρίς RESEND μόνο Telegram', async () => {
  const mk = () => { const s = { mail: [], tg: [], put: null };
    s.F = async (url, o = {}) => { url = String(url);
      const R = (b, st = 200) => ({ ok: st < 400, status: st, json: async () => b });
      if (url.endsWith('heartbeat.json')) return R({ at: new Date(NOW - 40 * 60000).toISOString() });
      if (url.endsWith('guard.json') && (!o.method || o.method === 'GET')) return R(null, 404);
      if (url.endsWith('guard.json')) { s.put = JSON.parse(o.body); return R({}); }
      if (url.includes('watch?health=1')) return R({ ok: 1, watch: 1 }); if (url.includes('vf-collect?health=1')) return R({ ok: true, vf: 1, jobs: { fc: { try_min: 1, flags: [] }, obs: { try_min: 1, flags: [] }, grid: { try_min: 1, flags: [] } } });   /* m-wave-alert (Κύμα, δηλωμένη προσθήκη): υγιής συλλογή επαλήθευσης */
      if (url.includes('api.resend.com')) { s.mail.push(JSON.parse(o.body)); return R({ id: 'm' }); }
      if (url.includes('app_admins')) return R([{ user_id: 'u1' }]);
      if (url.includes('safety_contacts')) return R([{ self_chat_id: '77' }]);
      if (url.includes('api.telegram.org')) { s.tg.push(JSON.parse(o.body)); return R({ ok: true }); }
      return R(null, 404); };
    return s; };
  const a = mk(); const r = await check({ SUPABASE_SERVICE_KEY: 'k', TELEGRAM_BOT_TOKEN: 't', RESEND_API_KEY: 'r' }, a.F, NOW);
  assert.deepEqual(r.msgs, ['server']); assert.equal(a.mail.length, 1); assert.deepEqual(a.mail[0].to, ['alkyonfishingapp@gmail.com']);
  assert.match(a.mail[0].subject, /ΔΕΝ τρέχει/); assert.equal(a.tg[0].chat_id, 77); assert.ok(a.put && a.put.server.down);
  const b = mk(); await check({ SUPABASE_SERVICE_KEY: 'k', TELEGRAM_BOT_TOKEN: 't' }, b.F, NOW);
  assert.equal(b.mail.length, 0); assert.equal(b.tg.length, 1);
});

test('cron κάθε 5′, μόνο με το χέρι deploy, χωρίς κλειδιά στο repo', () => {
  const w = fs.readFileSync(new URL('../../cloudflare/guard/wrangler.toml', import.meta.url), 'utf8');
  assert.match(w, /crons = \["\*\/5 \* \* \* \*"\]/);
  const y = fs.readFileSync(new URL('../../.github/workflows/guard-deploy.yml', import.meta.url), 'utf8');
  assert.match(y, /workflow_dispatch/); assert.doesNotMatch(y, /\n  push:/);
  assert.doesNotMatch(w + y, /re_[A-Za-z0-9]{10,}|eyJhbGci/);
});
