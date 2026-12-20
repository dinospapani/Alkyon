/* m-fishctx-grace (19/12/2026, ΘΕΛΕΙ «ναι» Dinos για SQL + deploy): περιθώριο ειδοποίησης ανά έξοδο (safety_trips.grace_min, 5–60′),
   COALESCE(grace_min, 15)· ο κανόνας «90′ χωρίς σήμα» όχι στο ψαροντούφεκο. Χωρίς τη στήλη: όπως πριν (15′). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './harness.mjs';

const mod = () => import(pathToFileURL(path.join(ROOT, 'safety-job.mjs')).href + '?grace');
const ENV = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_KEY: 'k', TELEGRAM_BOT_TOKEN: 't' };
const res = (o, st = 200) => ({ ok: st < 400, status: st, json: async () => o, text: async () => (o == null ? '' : JSON.stringify(o)) });
function db(row) {
  const st = { row: Object.assign({}, row), tg: [] };
  const match = (q) => q.split('&').every(c => { const m = c.match(/^(\w+)=(eq|is|lt|gt|in)\.(.*)$/); if (!m) return true; const [, k, op, v0] = m, v = decodeURIComponent(v0), x = st.row[k];
    if (k === 'select' || k === 'id') return true;
    if (op === 'is') return v === 'null' ? x == null : true; if (op === 'eq') return String(x) === v;
    if (op === 'in') return v.replace(/[()]/g, '').split(',').includes(String(x));
    if (op === 'lt') return x != null && Date.parse(x) < Date.parse(v); if (op === 'gt') return x != null && (Date.parse(x) > Date.parse(v) || +x > +v); return true; });
  const F = async (url, opt = {}) => { url = String(url); const m = (opt.method || 'GET').toUpperCase();
    if (url.includes('api.telegram.org')) { if (url.endsWith('/sendMessage')) st.tg.push(JSON.parse(opt.body)); return res({ ok: true, result: {} }); }
    const q = (url.split('/rest/v1/')[1] || '');
    if (q.startsWith('safety_trips?')) { const qs = q.slice(13); if (m === 'GET') return res(match(qs) ? [Object.assign({}, st.row)] : []);
      if (m === 'PATCH') { if (!match(qs)) return res([]); Object.assign(st.row, JSON.parse(opt.body)); return res([Object.assign({}, st.row)]); } }
    if (q.startsWith('safety_contacts?user_id=eq.')) return res([{ user_id: 'u1', tg_chat_id: 42 }]);
    if (q.startsWith('notif_log') && m === 'POST') return res([JSON.parse(opt.body)]);
    return res([]); };
  return { st, F };
}
const now = Date.now();
const trip = (min, o = {}) => Object.assign({ id: 'tr1', user_id: 'u1', user_name: 'Dinos', status: 'active', start_sent: true, alerted_at: null, alert2_at: null, due_at: new Date(now - min * 60000).toISOString(), lang: 'el', prof: 'boat', tz: 'Asia/Nicosia', silence_min: 0, silence_sent: false }, o);
const go = async (w) => { const { run } = await mod(); return run({ env: ENV, fetch: w.F, sendMail: null, webpush: null, log: () => {} }); };
const alerts = (st) => st.tg.filter(x => x.chat_id === 42 && /ΕΙΔΟΠΟΙΗΣΗ ΑΣΦΑΛΕΙΑΣ/.test(x.text));

test('grace_min: χωρίς τιμή (ή χωρίς τη στήλη) 15′ όπως πριν', async () => {
  let w = db(trip(14)); await go(w); assert.equal(alerts(w.st).length, 0);
  w = db(trip(16)); await go(w); assert.equal(alerts(w.st).length, 1);
});
test('grace_min 10 (ψαροντούφεκο μόνος): 9′ τίποτα, 11′ ειδοποίηση· 15 με ζευγάρι: 14′ τίποτα', async () => {
  let w = db(trip(9, { prof: 'spear', grace_min: 10 })); await go(w); assert.equal(alerts(w.st).length, 0);
  w = db(trip(11, { prof: 'spear', grace_min: 10 })); await go(w); assert.equal(alerts(w.st).length, 1);
  w = db(trip(14, { prof: 'spear', grace_min: 15 })); await go(w); assert.equal(alerts(w.st).length, 0);
});
test('grace_min έξω από 5–60 ή λάθος τύπος → 15′', async () => {
  const { graceOf } = await mod();
  for (const g of [null, undefined, 0, 4, 61, 'x', 7.5]) assert.equal(graceOf({ grace_min: g }), 15, String(g));
  assert.equal(graceOf({ grace_min: 5 }), 5); assert.equal(graceOf({ grace_min: 60 }), 60);
});
test('ψαροντούφεκο: ο κανόνας «σιωπής» δεν τρέχει (ισχύει η ειδοποίηση της ώρας επιστροφής)', () => {
  const s = fs.readFileSync(path.join(ROOT, 'safety-job.mjs'), 'utf8'), i = s.indexOf('silence_min=gt.0&silence_sent=eq.false');
  assert.ok(i > 0 && /if \(t\.prof === 'spear'\) continue;/.test(s.slice(i, i + 400)));
});
test('SQL: προαιρετική στήλη με check 5–60 (null επιτρέπεται: τα παλιά κινητά περνούν) + rollback', () => {
  const a = fs.readFileSync(path.join(ROOT, 'sql/2026-12-19-safety-grace.sql'), 'utf8'), r = fs.readFileSync(path.join(ROOT, 'sql/2026-12-19-safety-grace-rollback.sql'), 'utf8');
  assert.match(a, /add column if not exists grace_min smallint/); assert.match(a, /grace_min is null or grace_min between 5 and 60/); assert.match(r, /drop column if exists grace_min/);
});
test('quick-processor με τον ίδιο κώδικα (build_edge.py)', () => {
  const q = fs.readFileSync(path.join(ROOT, 'quick-processor-index.ts'), 'utf8'); assert.match(q, /function graceOf\(t\)/); assert.match(q, /graceOf\(t\) \* 60000/);
});
