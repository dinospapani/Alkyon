// m-storm-trip (Dinos 26/12/2026 08:24, ⚠ ασφάλεια) · brief claude/alkyon-m-storm-trip-brief-2026-12-26.md v6, ενότητα «Tests»
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const M = { exports: {} }; new Function('module', 'exports', 'window', SRC('v4/storm-trip.js'))(M, M.exports, {});
const { scan, judge, advice, title, medium, same } = M.exports, H = 3600000, MIN = 60000;
const T0 = Date.parse('2026-12-26T10:00:00Z'), POS = { lat: 34.6, lon: 33 };
/* πρόγνωση: codes = {ώρα UTC από T0: κωδικός}, tz σε λεπτά */
const fc = (codes = {}, tz = 0, n = 40, from = T0 - 10 * H) => { const by = {}; for (let i = 0; i < n; i++) { const ms = from + i * H, k = Math.round((ms - T0) / H), c = k in codes ? codes[k] : 1; if (c === undefined) continue; const t = new Date(ms + tz * MIN).toISOString().slice(0, 16); (by[t.slice(0, 10)] = by[t.slice(0, 10)] || []).push({ t: t.slice(0, 13) + ':00', code: c }); } return { tz, days: Object.keys(by).map(date => ({ date, hours: by[date] })) }; };
const J = (f, o = {}, ep = null) => judge({ now: o.now || T0 + 5 * MIN, pos: o.pos === undefined ? POS : o.pos, data: f && { f, ft: o.ft === undefined ? (o.now || T0) : o.ft, lat: o.lat || 34.6, lon: 33 }, home: o.home == null ? null : o.home, online: o.online !== false }, ep);

test('κωδικοί: null / 3 δεν είναι καταιγίδα, 95 / 96 / 99 είναι· null = ελλιπής', () => {
  for (const c of [95, 96, 99]) assert.equal(scan(fc({ 1: c }), T0, null).storm.code, c);
  assert.equal(scan(fc({ 1: 3 }), T0, null).storm, null); const g = scan(fc({ 1: null }), T0, null); assert.equal(g.storm, null); assert.equal(g.gap, true); assert.equal(scan(fc(), T0, null).gap, false);
});
test('η τωρινή ώρα μετρά (στάδιο 3)· ακριβώς 2 ώρες = Γύρνα· πάνω από 2 = Νωρίς· 5 ώρες χωρίς ταχύτητα = έξω από τον έλεγχο', () => {
  assert.equal(scan(fc({ 0: 95 }), T0 + 40 * MIN, null).stage, 3); assert.equal(scan(fc({ 2: 95 }), T0, null).stage, 2); assert.equal(scan(fc({ 3: 95 }), T0 + 30 * MIN, null).stage, 1); assert.equal(scan(fc({ 5: 95 }), T0, null).storm, null);
});
test('λιμάνι 4 ώρες και καταιγίδα σε 5 = «Γύρνα»· πριν προλάβει = «Δεν προλαβαίνεις»', () => {
  const r = scan(fc({ 5: 95 }), T0, 240); assert.equal(r.stage, 2); assert.equal(r.late, false); const q = scan(fc({ 3: 95 }), T0, 240); assert.equal(q.stage, 2); assert.equal(q.late, true);
  assert.match(advice({ k: 'boat' }, 2, true, false), /Δεν προλαβαίνεις/);
});
test('μεσάνυχτα και ζώνες +2, +5:30, −3: ίδια στιγμή, τοπική ώρα στον τίτλο', () => {
  for (const [tz, lab] of [[120, '15:00'], [330, '18:00'], [-180, '10:00']]) { const n = T0 + 90 * MIN, f = fc({ 3: 95 }, tz), r = scan(f, n, null); assert.ok(r.storm, 'tz ' + tz); assert.equal(r.storm.lab.slice(0, 2), lab.slice(0, 2)); }
  const N = Date.parse('2026-12-26T22:10:00Z'); assert.equal(scan(fc({ 14: 95 }, 120), N, null).storm.lab, '02:00');
});
test('14:00 → 15:00 → καμία → 14:00 = κανένα διπλό μήνυμα· μήνυμα μόνο όταν ανεβαίνει το στάδιο', () => {
  let r = J(fc({ 4: 95 })), sent = [r.send]; r = J(fc({ 5: 95 }), { now: T0 + 65 * MIN }, r.ep); sent.push(r.send); r = J(fc(), { now: T0 + 70 * MIN }, r.ep); sent.push(r.send); assert.equal(r.bye, true); assert.equal(r.k, 'ok');
  r = J(fc(), { now: T0 + 80 * MIN }, r.ep); assert.equal(r.bye, false); r = J(fc({ 4: 95 }), { now: T0 + 85 * MIN }, r.ep); sent.push(r.send); assert.deepEqual(sent, [1, 0, 0, 1]); assert.equal(r.k, 'storm'); assert.equal(r.ep.gone, undefined);
  /* ξαναγύρισε (Dinos 26/12 10:16): ένα μήνυμα, όχι κάθε έλεγχο· και στα «Γύρνα» / «Τώρα» */
  r = J(fc({ 4: 95 }), { now: T0 + 90 * MIN }, r.ep); assert.equal(r.send, 0);
  for (const [h, st] of [[1, 2], [0, 3]]) { let q = J(fc({ [h]: 95 })); q = J(fc(), { now: T0 + 10 * MIN }, q.ep); assert.equal(q.bye, true); q = J(fc({ [h]: 95 }), { now: T0 + 20 * MIN }, q.ep); assert.equal(q.send, st); assert.equal(q.back, true); q = J(fc({ [h]: 95 }), { now: T0 + 25 * MIN }, q.ep); assert.equal(q.send, 0); }
  r = J(fc({ 4: 95 }), { now: T0 + 130 * MIN }, r.ep); assert.equal(r.send, 2); r = J(fc({ 4: 95 }), { now: T0 + 241 * MIN }, r.ep); assert.equal(r.send, 3); r = J(fc({ 4: 95 }), { now: T0 + 250 * MIN }, r.ep); assert.equal(r.send, 0);
});
test('4 συνεχόμενες ώρες = ένα επεισόδιο· νέο επεισόδιο μετά από πάνω από 3 ώρες', () => {
  const r = scan(fc({ 2: 95, 3: 95, 4: 96, 5: 95 }), T0, null); assert.equal(r.e - r.s, 4 * H); let ep = null, n = 0; for (let m = 5; m < 360; m += 10) { const q = J(fc({ 2: 95, 3: 95, 4: 96, 5: 95 }), { now: T0 + m * MIN }, ep); ep = q.ep; if (q.send) n++; } assert.equal(n, 2); /* Γύρνα και Τώρα */
  assert.equal(scan(fc({ 1: 95, 4: 95 }), T0, null).e, T0 + 5 * H, 'κενό 2 ωρών = το ίδιο'); assert.equal(scan(fc({ 0: 95, 4: 95 }), T0, null).e, T0 + H); assert.equal(same({ s: 0, e: H }, 5 * H, 6 * H), false);
});
test('χωρίς σήμα: 2 ωρών και 4 ωρών προειδοποιούν, 7 ωρών και 30 km όχι', () => {
  const f = fc({ 1: 95 }); assert.equal(J(f, { ft: T0 - 2 * H, online: false }).k, 'storm'); const q = J(f, { ft: T0 - 4 * H, online: false }); assert.equal(q.k, 'storm'); assert.equal(q.old, true);
  assert.deepEqual([J(f, { ft: T0 - 7 * H, online: false }).k, J(f, { ft: T0 - 7 * H, online: false }).why], ['gap', 'net']); assert.equal(J(f, { ft: T0 - H, online: false, lat: 34.87 }).k, 'gap');
});
test('αποθηκευμένη πρόγνωση χωρίς καταιγίδα: ποτέ δεν σβήνει· 4 ωρών ή άγνωστης ηλικίας = «δεν ελέγχθηκε»· 2 ωρών πλήρης = εντάξει', () => {
  const ep = J(fc({ 2: 95 })).ep; for (const o of [{ ft: T0 - 2 * H, online: false }, { ft: T0 - 4 * H, online: false }, { ft: null, online: false }]) { const r = J(fc(), o, ep); assert.equal(r.k, 'storm'); assert.equal(r.kept, true); assert.equal(r.bye, false); }
  assert.equal(J(fc(), { ft: T0 - 4 * H }).why, 'old'); assert.equal(J(fc(), { ft: null }).why, 'old'); assert.equal(J(fc(), { ft: T0 - 2 * H, online: false }).k, 'ok'); assert.equal(J(fc({ 1: null })).why, 'part'); assert.equal(J(fc(), { pos: null }).why, 'pos'); assert.equal(J(null, { online: false }).why, 'net');
});
test('πτήση με επεισόδιο 14–15 (έλεγχος 16:00 / 16:31 / 20:00): τέλος 16:00, μένει ως 16:30, μετά ουδέτερη', () => {
  const f = fc({ 4: 95, 5: 95 }), a = J(f, { now: T0 + 3 * H, ft: T0 + 3 * H }); assert.equal(a.ep.e, T0 + 6 * H); const at = m => J(f, { now: T0 + m * MIN, ft: T0 - H, online: false }, Object.assign({}, a.ep));
  assert.equal(at(360).k, 'storm'); assert.equal(at(360).stage, 3); assert.equal(at(391).k, 'gap'); assert.equal(at(600).k, 'gap');
});
test('φεύγει με φρέσκια πλήρη πρόγνωση· μετά το «Τώρα» η γραμμή «δεν δείχνει πια» μένει 30′· με ελλιπή δεν φεύγει', () => {
  const now = J(fc({ 0: 95 })).ep; let r = J(fc(), { now: T0 + 20 * MIN }, now); assert.equal(r.k, 'gone'); assert.equal(r.bye, true); r = J(fc(), { now: T0 + 40 * MIN }, r.ep); assert.equal(r.k, 'gone'); assert.equal(r.bye, false); r = J(fc(), { now: T0 + 55 * MIN }, r.ep); assert.equal(r.k, 'ok');
  assert.equal(J(fc({ 3: null }), { now: T0 + 20 * MIN }, now).k, 'storm');
});
test('όλα τα μέσα × στάδια × γλώσσες έχουν κείμενο· ποτέ «ασφαλ…»', () => {
  for (const k of ['boat', 'kayak', 'shore', 'bank', 'spear']) for (const sub of ['', 'boat', 'shore']) for (const s of [1, 2, 3]) for (const en of [false, true]) { const t = advice({ k, sub }, s, false, en); assert.ok(t.length > 10); assert.doesNotMatch(t, /ασφαλ|\bsafe\b/i); assert.equal(/[Α-Ωα-ω]/.test(t), !en); }
  assert.equal(title(3, '10:00', false), 'Πιθανή καταιγίδα τώρα'); assert.equal(title(1, '10:00', true), 'Possible thunderstorm around 10:00');
  assert.match(advice({ k: 'spear', sub: 'boat' }, 3), /Ανέβα στο σκάφος/); assert.match(advice({ k: 'spear', sub: '' }, 3), /Βγες από το νερό τώρα/); assert.match(advice({ k: 'spear', sub: 'shore' }, 3), /κτίριο ή αυτοκίνητο/);
});
test('μέσο της εξόδου', () => {
  const S = (c, v) => ({ ctx: c, vesselSnap: v && { kind: v } }); assert.equal(medium(S({ w: 'sea', p: 'x' }, 'rib'), 'boat').k, 'boat'); assert.equal(medium(S({ w: 'sea', p: 'x' }, 'kayak'), 'boat').k, 'kayak'); assert.equal(medium(S(), 'shore').k, 'shore');
  assert.deepEqual(medium(S({ w: 'lake', p: 'x' }, 'float'), 'lake'), { k: 'bank', sub: 'kayak' }); assert.equal(medium(S({ w: 'river', p: 'shore' }), 'lake').k, 'shore'); assert.equal(medium(S({ p: 'shore' }), 'spear').sub, 'shore'); assert.equal(medium(S({ p: 'x' }, 'boat'), 'spear').sub, 'boat'); assert.equal(medium(S(), 'spear', '').sub, '');
});
/* ηλικία πρόγνωσης: πύλη καιρού και service worker */
const wx = hdr => { const G = { fetch: async () => ({ ok: true, status: 200, headers: { get: k => hdr[k] || null }, text: async () => '{"a":1}' }), document: {}, localStorage: { getItem: () => null, setItem() {} }, navigator: { webdriver: true } }; new Function('window', 'localStorage', 'Response', 'Headers', SRC('v4/wxsrc.js'))(G, G.localStorage, Response, Headers); return G; };
const U = 'https://api.open-meteo.com/v1/forecast?latitude=34.6000&longitude=33.0000&hourly=weather_code';
test('δίκτυο με ή χωρίς service worker = τώρα· αποθήκη με σφραγίδα = η ώρα της· χωρίς = άγνωστη· από μνήμη κρατά την αρχική', async () => {
  let g = wx({}), t = Date.now(); await g.fetch(U); assert.ok(g.AlkyonWx.ftOf(34.6, 33, t) >= t); g = wx({ 'x-alk-cached': '1', 'x-alk-at': '1700000000000' }); await g.fetch(U); assert.equal(g.AlkyonWx.ftOf(34.6, 33, t), 1700000000000); await g.fetch(U); assert.equal(g.AlkyonWx.ftOf(34.6, 33, t), 1700000000000);
  g = wx({ 'x-alk-cached': '1' }); assert.equal(await (await g.fetch(U)).text(), '{"a":1}'); assert.equal(g.AlkyonWx.ftOf(34.6, 33, t), null); assert.equal(g.AlkyonWx.ftOf(35, 33, t), null);
});
test('ο Worker έδωσε παλιά απάντηση (x-wx-stale) → άγνωστη ηλικία, ποτέ «τώρα»', async () => { const t = Date.now(), g = wx({ 'x-wx-stale': '1' }); await g.fetch(U); assert.equal(g.AlkyonWx.ftOf(34.6, 33, t), null); assert.match(SRC('v4/sw.js'), /x-wx-stale'\) \? \{\}/); });
test('ίδια πρόγνωση, το λιμάνι πλησιάζει: 200′ → 170′ με καταιγίδα σε +5 ώρες → ποτέ «δεν δείχνει πια»· το ίδιο όταν μεταφερθεί από +3 σε +5', () => {
  const f = fc({ 5: 95 }); let r = J(f, { home: 200, now: T0 + 5 * MIN }); assert.equal(r.k, 'storm'); r = J(f, { home: 170, now: T0 + 35 * MIN }, r.ep); assert.equal(r.k, 'storm'); assert.equal(r.bye, false); assert.equal(r.send, 0); r = J(f, { home: 130, now: T0 + 125 * MIN }, r.ep); assert.equal(r.send, 2);
  r = J(fc({ 3: 95 })); r = J(fc({ 5: 95 }), { now: T0 + 15 * MIN }, r.ep); assert.equal(r.k, 'storm'); assert.equal(r.lab, '15:00'); assert.equal(r.bye, false);
});
test('μεταφέρθηκε πολύ (+4 → +9 ώρες) → ποτέ «δεν δείχνει πια», η γραμμή με τη νέα ώρα, και ειδοποιεί ξανά όταν πλησιάσει· πάνω από 12 ώρες = έφυγε', () => {
  let r = J(fc({ 4: 95 })); assert.equal(r.send, 1); r = J(fc({ 9: 95 }), { now: T0 + 15 * MIN }, r.ep); assert.equal(r.k, 'storm'); assert.equal(r.bye, false); assert.equal(r.send, 0); assert.equal(r.lab, '19:00');
  r = J(fc({ 9: 95 }), { now: T0 + 7 * H + 5 * MIN }, r.ep); assert.equal(r.send, 2); r = J(fc({ 4: 95 })); assert.equal(J(fc({ 17: 95 }), { now: T0 + 15 * MIN }, r.ep).bye, true);
});
test('«Τώρα» → έφυγε → «Νωρίς» → έφυγε μέσα σε 30′: ο κανόνας των 30′ μένει στη γραμμή · μετατόπιση +9 → «Τώρα» στέλνει αμέσως', () => {
  let r = J(fc({ 0: 95 })); r = J(fc(), { now: T0 + 5 * MIN }, r.ep); assert.equal(r.k, 'gone'); r = J(fc({ 4: 95 }), { now: T0 + 15 * MIN }, r.ep); assert.equal(r.send, 1); r = J(fc(), { now: T0 + 25 * MIN }, r.ep); assert.equal(r.k, 'gone');
  r = J(fc({ 4: 95 })); r = J(fc({ 9: 95 }), { now: T0 + 10 * MIN }, r.ep); assert.equal(r.send, 0); r = J(fc({ 0: 95 }), { now: T0 + 20 * MIN }, r.ep); assert.equal(r.send, 3);
});
test('κείμενα Dinos 26/12 10:32: «ξανά» μόνο όταν ξαναγύρισε η ίδια, «Μπορεί να αλλάξει» στο «έφυγε»', () => {
  assert.equal(J(fc({ 1: 95 })).back, undefined); assert.equal(M.exports.backTitle(2, '14:00', false), 'Η πρόγνωση δείχνει ξανά καταιγίδα, γύρω στις 14:00'); assert.equal(M.exports.backTitle(3, '', true), 'The forecast shows a thunderstorm again, now');
  assert.match(M.exports.TX.gone[0], /Μπορεί να αλλάξει· κοίτα τον ουρανό/); assert.match(M.exports.TX.gone[1], /It may change, watch the sky/);
});
test('καταιγίδα 3 ωρών και λιμάνι 3,5 ώρες = «Γύρνα», όχι «Νωρίς»', () => assert.equal(scan(fc({ 3: 95 }), T0, 210).stage, 2));
test('η καταιγίδα μόλις πέρασε και η εφαρμογή ήταν κλειστή → κανόνας των 30′ χωρίς μήνυμα, μετά τίποτα· δεύτερη καταιγίδα στην ίδια έξοδο ειδοποιεί', () => {
  let r = J(fc({ '-1': 95 }), { now: T0 + 10 * MIN }); assert.equal(r.k, 'gone'); assert.equal(r.send, 0); assert.equal(J(fc({ '-1': 95 }), { now: T0 + 40 * MIN }).k, 'ok');
  r = J(fc({ 0: 95 })); assert.equal(r.send, 3); r = J(fc({ 0: 95, 6: 95 }), { now: T0 + 70 * MIN }, r.ep); r = J(fc({ 0: 95, 6: 95 }), { now: T0 + 250 * MIN }, r.ep); assert.equal(r.send, 2);
});
test('καθυστερημένη παλιά απάντηση δεν σβήνει νεότερη προειδοποίηση', () => { const e = J(fc({ 2: 95 })).ep; assert.equal(J(fc(), { ft: T0 - 50 * MIN }, e).k, 'storm'); });
test('service worker: το αντίγραφο γράφει x-alk-at, η απάντηση από αποθήκη x-alk-cached, το σώμα ίδιο', async () => {
  const S = SRC('v4/sw.js'), h = {}, stores = {}, open = async n => (stores[n] = stores[n] || (() => { const m = new Map(); return { match: async u => { const r = m.get(typeof u === 'string' ? u : u.url); return r && r.clone(); }, put: async (u, r) => { m.set(u, r); }, keys: async () => [], delete: async () => {}, add: async () => {} }; })()); let net = true;
  const ctx = { self: { addEventListener: (n, f) => { h[n] = f; }, skipWaiting() {}, clients: {} }, caches: { open }, fetch: async () => { if (!net) throw new Error('off'); return new Response('{"x":2}', { headers: { 'content-type': 'application/json' } }); }, location: { origin: 'https://a.b' }, URL, Response, Headers, Request, Promise, Date, String, Math, Object, setTimeout, clearTimeout, console, RegExp }; vm.createContext(ctx); vm.runInContext(S, ctx);
  const go = async () => { let p; h.fetch({ request: { method: 'GET', url: U }, respondWith: x => { p = x; }, waitUntil() {} }); return p; };
  const a = await go(); assert.equal(a.headers.get('x-alk-cached'), null); await new Promise(z => setTimeout(z, 20)); net = false; const b = await go(); assert.equal(b.headers.get('x-alk-cached'), '1'); assert.ok(+b.headers.get('x-alk-at') > Date.now() - 5000); assert.equal(await b.text(), '{"x":2}');
});
test('σύνδεση: ίδιο όριο με την Έναρξη, αρχείο στο SHELL και στο index, ένα μήνυμα με τον άνεμο, «καλή ώρα» μόνο χωρίς καταιγίδα', () => {
  assert.match(SRC('v4/trip.js'), /B\.STORM=STORM/); assert.match(SRC('v4/index.html'), /storm-trip\.js/); assert.match(SRC('v4/sw.js'), /'storm-trip\.js'/); const s = SRC('v4/sea-tools.js');
  assert.equal((s.match(/B\.stormTrip\.join\(why\(\)\)/g) || []).length, 2); assert.match(s, /!\(B\.stormTrip&&B\.stormTrip\.ahead\(\)\)/); assert.match(SRC('v4/alerts-view.js'), /extra&&extra\.id\?\{id:extra\.id\}/);
});
