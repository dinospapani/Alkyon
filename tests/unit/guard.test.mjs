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

test('δεν διαβάζεται καθόλου το heartbeat (βάση/αποθήκη κάτω) → ειδοποίηση· όχι επανάληψη πριν τις 6 ώρες· «ξανά εντάξει» όταν γυρίσει', () => {
  const a = decide({ hb: null, read: false, watch: OKW, now: NOW });
  assert.deepEqual(a.msgs.map(m => m.key), ['server']);
  const b = decide({ hb: null, read: false, st: a.st, watch: OKW, now: NOW + 3600000 }); assert.deepEqual(b.msgs, []);
  const c = decide({ hb: null, read: false, st: a.st, watch: OKW, now: NOW + 6.5 * 3600000 }); assert.deepEqual(c.msgs.map(m => m.key), ['server']);
  const e = decide({ hb: { at: new Date(NOW + 7 * 3600000).toISOString() }, st: c.st, watch: OKW, now: NOW + 7 * 3600000 + 60000 });
  assert.equal(e.msgs.length, 1); assert.match(e.msgs[0].subject, /^✅/);
});

test('ο server τρέχει αλλά ο έλεγχος ασφαλείας αποτυγχάνει 2 φορές → ειδοποίηση με την αιτία· watch κάτω → ειδοποίηση', () => {
  const d = decide({ hb: { at: new Date(NOW - 60000).toISOString(), safeFails: 2, safeLast: 'Telegram 401' }, watch: { status: 502, json: null }, now: NOW });
  assert.deepEqual(d.msgs.map(m => m.key).sort(), ['safe', 'watch']);
  assert.match(d.msgs.find(m => m.key === 'safe').text, /Telegram 401/);
});

test('Worker: email (Resend) ΚΑΙ Telegram στους διαχειριστές, κατάσταση στο guard.json· χωρίς RESEND μόνο Telegram', async () => {
  const mk = () => { const s = { mail: [], tg: [], put: null };
    s.F = async (url, o = {}) => { url = String(url);
      const R = (b, st = 200) => ({ ok: st < 400, status: st, json: async () => b });
      if (url.endsWith('heartbeat.json')) return R({ at: new Date(NOW - 40 * 60000).toISOString() });
      if (url.endsWith('guard.json') && (!o.method || o.method === 'GET')) return R(null, 404);
      if (url.endsWith('guard.json')) { s.put = JSON.parse(o.body); return R({}); }
      if (url.includes('watch?health=1')) return R({ ok: 1, watch: 1 });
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
