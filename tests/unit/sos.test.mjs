/* r-sos (Φάση 2.1, 15/12/2026): αριθμοί έκτακτης ανάγκης ανά χώρα (packs/emergency.json) και AlkyonRegion.emergency().
   Σειρά χώρας: GPS → τελευταίο σημείο → ρύθμιση → 112. Πάντα ενσωματωμένο, δουλεύει χωρίς σήμα. ΕΛ/EN. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const JS = f => JSON.parse(SRC(f));
const E = JS('packs/emergency.json'), I = JS('packs/index.json');
const J = x => JSON.parse(JSON.stringify(x));

function app({ at = {}, last = null, country = 'xx', store = {}, noFile = false } = {}) {
  const ls = { get: (k, d) => (k in store ? store[k] : d), set: (k, v) => { store[k] = v; } };
  const win = { crypto: globalThis.crypto, TextEncoder, URL, setTimeout: () => 0,
    AK: { ls, country: () => country, lastPos: () => last, countryAt: (la, lo) => (at[la + ',' + lo] !== undefined ? at[la + ',' + lo] : null), on: () => {} },
    addEventListener: () => {}, dispatchEvent: () => true, CustomEvent: class {},
    fetch: u => { const f = u.replace(/^\.\.\//, '').replace(/\?.*$/, ''); if (noFile && /emergency/.test(f)) return Promise.resolve({ ok: false, status: 404 });
      const t = SRC(f); return Promise.resolve({ ok: true, status: 200, text: () => Promise.resolve(t), json: () => Promise.resolve(JSON.parse(t)) }); } };
  win.window = win; vm.runInContext(SRC('region.js'), vm.createContext(win));
  return { R: win.AlkyonRegion, store };
}

test('emergency.json: ~240 countries/territories, a dialable number for each, VHF 16 / DSC everywhere, source on each', () => {
  assert.equal(E.format, 'alkyon-emergency/1'); assert.deepEqual(J(E.vhf), { ch: 16, dsc: true }); assert.deepEqual(E.fallback, ['112']);
  const ks = Object.keys(E.c); assert.ok(ks.length >= 200, ks.length);
  for (const [iso, e] of Object.entries(E.c)) {
    assert.match(iso, /^[a-z]{2}$/, iso); assert.ok(e.call.length, iso);
    for (const n of e.call.concat((e.sea || []).map(s => s.tel))) assert.match(n, /^\+?\d{2,15}$/, iso + ' ' + n);
    assert.ok(e.src && e.src.length && e.src.every(s => /^https:\/\//.test(s.u)), iso + ' src');
    assert.equal(typeof e.v, 'boolean', iso);
  }
  for (const iso of Object.keys(I.countries)) assert.ok(E.c[iso], 'πακέτο χώρας χωρίς αριθμό: ' + iso);
});

test('official numbers: 112 first in all 27 EU countries (europa.eu); Greece 100/166/199 + Coast Guard 108 (gov.gr); Cyprus JRCC; Japan 110/119 + 118', () => {
  const EU = ['at', 'be', 'bg', 'hr', 'cy', 'cz', 'dk', 'ee', 'fi', 'fr', 'de', 'gr', 'hu', 'ie', 'it', 'lv', 'lt', 'lu', 'mt', 'nl', 'pl', 'pt', 'ro', 'sk', 'si', 'es', 'se'];
  for (const iso of EU) { assert.equal(E.c[iso].call[0], '112', iso); assert.equal(E.c[iso].v, true, iso); assert.ok(E.c[iso].src.some(s => /europa\.eu/.test(s.u)), iso); }
  const gr = E.c.gr; assert.equal(gr.police, '100'); assert.equal(gr.amb, '166'); assert.equal(gr.fire, '199');
  assert.equal(gr.sea[0].tel, '108'); assert.equal(gr.sea[0].v, true); assert.match(gr.sea[0].src.u, /gov\.gr/);
  assert.equal(E.c.cy.sea[0].tel, '+35724643005'); assert.deepEqual(E.c.cy.sea[0].n, ['JRCC Λάρνακας', 'JRCC Larnaca']);
  assert.deepEqual(E.c.jp.call.slice(0, 2), ['110', '119']); assert.equal(E.c.jp.sea[0].tel, '118');
  assert.equal(E.c.it.sea[0].tel, '1530'); assert.equal(E.c.fr.sea[0].tel, '196'); assert.equal(E.c.hr.sea[0].tel, '195');
  assert.equal(E.c.us.call[0], '911'); assert.equal(E.c.au.call[0], '000'); assert.equal(E.c.nz.call[0], '111'); assert.equal(E.c.gb.call[0], '999');
  /* μόνο από ανεπίσημες πηγές → v:false («έλεγξε τοπικά») */
  assert.equal(E.c.tr.sea[0].v, false); assert.equal(E.c.us.v, false);   /* m-emg-b1 (25/12/2026): το 900 202 202 της Ισπανίας έχει πλέον επίσημη πηγή → βλ. m-emg-b1.test.mjs */
  assert.equal(E.c.cy.subs['CY-N'].police, '155');
});

test('emergency.json is built in (index embed, service worker list) so SOS never waits for the network', () => {
  assert.equal(I.packs.emergency.embed, true); assert.equal(I.packs.emergency.kind, 'emergency');
  assert.match(SRC('v4/sw.js'), /^const PACKS = \[[^\n]*'\.\.\/packs\/emergency\.json'/m);
});

test('AlkyonRegion.emergency(): GPS → last point → setting → 112 (fallback), synchronously', async () => {
  const { R } = app({ at: { '25.76,-80.19': 'us', '34.7,33': 'cy' }, last: { lat: 34.7, lon: 33 }, country: 'gr' });
  const f0 = R.emergency({ pos: { lat: 25.76, lon: -80.19 } }); assert.equal(f0.source, 'fallback', 'πριν φορτωθεί: 112'); assert.deepEqual(J(f0.call), ['112']);
  await R.emergencyLoad();
  const g = R.emergency({ pos: { lat: 25.76, lon: -80.19 } }); assert.equal(g.source, 'gps'); assert.equal(g.iso, 'us'); assert.equal(g.call[0], '911'); assert.equal(g.vhf, 16);
  const l = R.emergency({}); assert.equal(l.source, 'last'); assert.equal(l.iso, 'cy'); assert.equal(l.sea[0].tel, '+35724643005');
  const { R: R2 } = app({ country: 'au' }); await R2.emergencyLoad(); const s = R2.emergency({}); assert.equal(s.source, 'setting'); assert.equal(s.call[0], '000');
  const { R: R3 } = app({ country: 'xx' }); await R3.emergencyLoad(); const z = R3.emergency({}); assert.equal(z.source, 'fallback'); assert.deepEqual(J(z.call), ['112']);
  const gv = R.emergency({ iso: 'jp' }); assert.equal(gv.source, 'given'); assert.equal(gv.sea[0].tel, '118');
});

test('offline: the last country\'s numbers are kept, so SOS still shows them if the file cannot be read', async () => {
  const store = {};
  const { R } = app({ at: { '25.76,-80.19': 'us' }, store }); await R.emergencyLoad(); R.emergency({ pos: { lat: 25.76, lon: -80.19 } });
  assert.equal(store['alkyon-emergency-last'].iso, 'us');
  const { R: R2 } = app({ at: { '25.76,-80.19': 'us' }, store, noFile: true }); await R2.emergencyLoad().catch(() => 0);
  const e = R2.emergency({ pos: { lat: 25.76, lon: -80.19 } }); assert.equal(e.call[0], '911'); assert.equal(e.source, 'gps');
});

test('no hard-coded 112 left in the SOS code (sosnear.js, map-view.js SOS lines); sheet order VHF → position → call → disclaimer', () => {
  const sn = SRC('v4/sosnear.js'), mv = SRC('v4/map-view.js');
  assert.doesNotMatch(sn, /tel:112/); assert.doesNotMatch(mv, /tel:112/);
  assert.doesNotMatch(sn.replace(/\/\*[\s\S]*?\*\//g, ''), /T\('[^']*\b112\b/, 'κείμενο με 112 μέσα');
  const hs = sn.slice(sn.indexOf('function helpSheet('), sn.indexOf('function paintBar('));
  const i = k => hs.indexOf(k); assert.ok(i("'sosvhf'") < i("'sospos'") && i("'sospos'") < i('...callBtns(e)') && i('...callBtns(e)') < i('disclaimer(e)'));
  assert.match(sn, /Δεν είναι υπηρεσία έκτακτης ανάγκης και δεν αντικαθιστά το VHF 16/);
  assert.match(sn, /It is not an emergency service and does not replace VHF 16/);
  assert.match(SRC('v4/trip.js'), /kind:'mob'/); assert.match(SRC('v4/trip.js'), /kind:'sos',auto:auto/);
});

/* ---------- «Δεν γύρισα» (Φάση 2.2): μηνύματα στη γλώσσα / ώρα / αριθμό / τύπο εξόδου του ψαρά, και 2η ειδοποίηση ---------- */
import { pathToFileURL } from 'node:url';
const SJ = () => import(pathToFileURL(path.join(ROOT, 'safety-job.mjs')).href + '?rsos');
test('safety messages: English, New York time, 911, shore trip; Greek defaults (Cyprus time, 112) when the app sent nothing', async () => {
  const { safetyMsg } = await SJ();
  const t = { user_name: 'Nick', route: 'Pier', due_at: '2026-12-15T15:00:00Z', last_at: '2026-12-15T14:10:00Z', lang: 'en', tz: 'America/New_York', em: '911', prof: 'shore' };
  const en = safetyMsg('overdue', t, { link: 'https://maps.google.com/?q=1,2' });
  assert.match(en, /^SAFETY ALERT: Nick was due back at 10:00 from a shore fishing trip \(Pier\)/); assert.match(en, /call 911\. Do not wait for the second alert: it will be sent in about 30 minutes if they do not confirm\.$/ /* m-safety-text 4: δηλωμένη αλλαγή */); assert.doesNotMatch(en, /112|σκάφος|[Ͱ-Ͽ]/);
  assert.match(en, /Last known position \(09:10\)/);
  const el = safetyMsg('overdue', { user_name: 'Νίκος', due_at: '2026-12-15T15:00:00Z' });
  assert.match(el, /επιστροφή στις 17:00 από έξοδο ψαρέματος και/); assert.match(el, /κάλεσε το 112\. Μην περιμένεις τη δεύτερη ειδοποίηση: θα σταλεί σε περίπου 30 λεπτά αν δεν επιβεβαιώσει\.$/); assert.doesNotMatch(el, /μ\.μ\./);
  assert.match(safetyMsg('start', { prof: 'boat', due_at: '2026-12-15T15:00:00Z' }), /ξεκίνησε έξοδο με σκάφος\. Επιστροφή στις 17:00/);
  assert.match(safetyMsg('start', { prof: 'spear', lang: 'en', due_at: '2026-12-15T15:00:00Z' }), /started a spearfishing trip/);
  assert.match(safetyMsg('overdue', { em: '112; drop', due_at: '2026-12-15T15:00:00Z' }), /κάλεσε το 112\. Μην περιμένεις τη δεύτερη ειδοποίηση: θα σταλεί σε περίπου 30 λεπτά αν δεν επιβεβαιώσει\.$/, 'μη έγκυρος αριθμός → 112');
  assert.match(safetyMsg('overdue2', t), /^SAFETY ALERT \(2nd\): Nick has still not confirmed/);
  assert.deepEqual(J(safetyMsg('latePush', t)), { title: '⚠️ Not back yet', body: 'Nick: was due back at 10:00 and has not confirmed. Call them; if there is no answer, 911.' });
  assert.match(safetyMsg('ping', { lang: 'en' }, { age: 40, wait: 15 }), /^Are you OK\? .*40 minutes.*15 minutes/);
  assert.equal(safetyMsg('okBtn', { lang: 'en' }), '✅ I am OK');
});
/* r-overdue Α (15/12, ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ): το φίλτρο είναι πια status=in.(active,alerted), γιατί η εφαρμογή ξαναγράφει «active» μετά την ειδοποίηση */
test('second alert: 30 minutes after the first, the contact is alerted again once (alert2_at); a missing column never stops the job', async () => {
  const { run } = await SJ();
  const res = (o, s = 200) => ({ ok: s < 400, status: s, json: async () => o, text: async () => (o == null ? '' : JSON.stringify(o)), headers: new Map() });
  const mk = (cols) => { const st = { tg: [], patch: [] };
    const trip = { id: 'tr1', user_id: 'u1', user_name: 'Nick', status: 'alerted', due_at: new Date(Date.now() - 3 * 3600e3).toISOString(), alerted_at: new Date(Date.now() - 45 * 60e3).toISOString(), lang: 'en', em: '911', prof: 'boat' };
    st.F = async (url, opt = {}) => { url = String(url); const m = (opt.method || 'GET').toUpperCase();
      if (url.includes('api.telegram.org')) { st.tg.push(JSON.parse(opt.body || '{}')); return res({ ok: true, result: [] }); }
      if (url.includes('safety_contacts')) return res([{ user_id: 'u1', tg_chat_id: 99 }]);
      if (/safety_trips\?status=in\.\(active,alerted\)&alert2_at=is\.null/.test(url)) return cols ? res([trip]) : res({ code: '42703', message: 'column safety_trips.alert2_at does not exist' }, 400);
      if (m === 'PATCH' && url.includes('safety_trips?id=eq.tr1')) { st.patch.push(JSON.parse(opt.body)); return res([Object.assign({}, trip, JSON.parse(opt.body))]); }   /* m-safety-server (δηλωμένη αλλαγή test): το κλείδωμα ζητά Prefer return=representation */
      return res(m === 'GET' ? [] : null, 200); };
    return st; };
  const ENV = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_KEY: 'k', TELEGRAM_BOT_TOKEN: 't' };
  const a = mk(true); await run({ env: ENV, fetch: a.F, PF: null, webpush: null, sendMail: null, log: () => {} });
  assert.ok(a.tg.some(x => /^SAFETY ALERT \(2nd\): Nick/.test(x.text || '') && /call 911/.test(x.text)), JSON.stringify(a.tg).slice(0, 300));
  assert.ok(a.patch.some(p => p.alert2_at));
  const b = mk(false); const logs = []; await run({ env: ENV, fetch: b.F, PF: null, webpush: null, sendMail: null, log: x => logs.push(String(x)) });
  assert.ok(!b.tg.some(x => /\(2nd\)/.test(x.text || ''))); assert.ok(logs.some(l => /escalate/.test(l)), 'καταγράφεται');
});
test('second alert: NEVER for a trip whose first alert is older than 2 hours (incident 15/12 13:00: 4 stale October/November trips)', async () => {
  const { run } = await SJ();
  const res = (o, s = 200) => ({ ok: s < 400, status: s, json: async () => o, text: async () => (o == null ? '' : JSON.stringify(o)), headers: new Map() });
  const st = { tg: [], patch: [], q: [] };
  const old = { id: 'old1', user_id: 'u1', user_name: 'Nick', status: 'alerted', due_at: '2026-10-19T09:07:00Z', alerted_at: '2026-10-19T09:10:21Z', lang: 'en', em: '911', prof: 'boat' };
  st.F = async (url, opt = {}) => { url = String(url); const m = (opt.method || 'GET').toUpperCase();
    if (url.includes('api.telegram.org')) { st.tg.push(JSON.parse(opt.body || '{}')); return res({ ok: true, result: [] }); }
    if (url.includes('safety_contacts')) return res([{ user_id: 'u1', tg_chat_id: 99 }]);
    if (/safety_trips\?status=in\.\(active,alerted\)&alert2_at=is\.null/.test(url)) { st.q.push(url); return res([old]); }   /* και αν το φίλτρο δεν κόψει, ο κώδικας κόβει */
    if (m === 'PATCH' && url.includes('safety_trips?id=eq.old1')) { st.patch.push(JSON.parse(opt.body)); return res(null, 204); }
    return res(m === 'GET' ? [] : null, 200); };
  const ENV = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_KEY: 'k', TELEGRAM_BOT_TOKEN: 't' };
  await run({ env: ENV, fetch: st.F, PF: null, webpush: null, sendMail: null, log: () => {} });
  assert.ok(!st.tg.some(x => /\(2nd\)/.test(x.text || '')), 'καμία 2η ειδοποίηση');
  assert.ok(!st.patch.some(p => p.alert2_at), 'καμία εγγραφή');
  assert.ok(st.q.some(u => /alerted_at=gt\./.test(u)), 'και το φίλτρο της βάσης έχει κάτω όριο');
});

test('the app sends language / time zone / emergency number / trip type with the trip, cleaned, and retries without them on an old server', () => {
  const tr = SRC('v4/trip.js');
  assert.match(tr, /function safeLoc\(s\)/); assert.match(tr, /\['boat','shore','lake','spear'\]\.indexOf\(o\.prof\)<0/);
  assert.match(tr, /else locOK=false;/);
  assert.match(SRC('sql/2026-12-15-safety-locale.sql'), /add column if not exists alert2_at timestamptz/);
});
