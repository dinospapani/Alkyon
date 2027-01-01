// m-wave-send (Dinos 1/1/2027 06:16, Μ8.41): αναφορές κύματος σε δικό τους πίνακα, διαγραφή με κωδικό. Η αποστολή μένει κλειστή.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const R = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), SRC = R('v4/wavetell.js'), SQL = R('sql/2027-01-01-wave-reports.sql');
function boot(o = {}) {
  const db = o.db || {}, calls = [], g = { Math, Date, JSON, Object, String, Array, Number, isFinite, Infinity, Promise, Error, Uint8Array, setTimeout, clearTimeout, AbortController, crypto: globalThis.crypto, navigator: { onLine: true }, location: { hash: '' }, addEventListener() {}, ALKYON_VERSION: '1.14.398', __ALK_WT_TEST: 1 };
  g.window = g; g.fetch = (u, q) => { calls.push([u, q, JSON.parse(JSON.stringify(db))]); return o.net ? o.net(u, q) : Promise.resolve({ ok: true, json: () => Promise.resolve({ ok: true }) }); };
  g.AK = { T: a => a, h() {}, num: (v, d) => v.toFixed(d), ls: { get: (k, d) => k in db && db[k] !== null ? JSON.parse(JSON.stringify(db[k])) : d, set: (k, v) => { if (!o.full) db[k] = JSON.parse(JSON.stringify(v)); } }, seaAsk: { cats: [] }, waveFactor: () => 1 };
  vm.createContext(g); vm.runInContext(SRC, g); const W = g.AK.waveTell; if (o.open !== false) W._test(true); return { db, calls, W };
}
const sent = e => e.db['alkyon-wt-sent'] || [], ans = j => () => Promise.resolve({ ok: true, json: () => Promise.resolve(j) }), M = id => ({ v: 1, id, at: '2027-01-01T05', pic: 2, ht: 1 });
test('κωδικός: 80 bit, 16 χαρακτήρες που τους δέχεται η βάση, ίδιος στην έξοδο, νέος μετά τη διαγραφή', async () => {
  const e = boot(), a = new Set(); for (let i = 0; i < 400; i++) { const c = e.W._code({ trip: 't' + i }).id; assert.match(c, /^([0-9A-HJKMNP-TV-Z]{4}-){3}[0-9A-HJKMNP-TV-Z]{4}$/); a.add(c); } assert.equal(a.size, 400);
  const x = e.W._code({ trip: 'A' }).id; assert.equal(e.W._code({ trip: 'A' }).id, x); await e.W._del(x); assert.notEqual(e.W._code({ trip: 'A' }).id, x);
});
test('αποστολή: ο κωδικός είναι στο κινητό ΠΡΙΝ φύγει το αίτημα· χωρίς token, λογαριασμό, τύπο κινητού· ο κωδικός όχι στη διεύθυνση', async () => {
  const e = boot({ db: { 'alkyon-sess': { access_token: 'TOKEN', uid: 'USER-1' } } }); await e.W._send(M('AAAA-BBBB-CCCC-DDDD')); const [u, o, was] = e.calls[0];
  assert.match(u, /\/rest\/v1\/rpc\/wave_report_add$/); assert.equal(was['alkyon-wt-sent'][0].st, 'try'); assert.equal(was['alkyon-wt-sent'][0].id, 'AAAA-BBBB-CCCC-DDDD');
  assert.ok(!('Authorization' in o.headers)); assert.equal(o.credentials, 'omit'); assert.doesNotMatch(o.body, /TOKEN|USER-1|"ua"/); assert.deepEqual(Object.keys(JSON.parse(o.body)), ['p']); assert.equal(sent(e)[0].st, 'ok'); assert.equal(sent(e)[0].u, 'USER-1');
});
test('κόπηκε το σήμα: η αναφορά μένει στη λίστα ως «ίσως έφτασε»· απόρριψη από τον server: φεύγει και παίρνει νέο κωδικό', async () => {
  const e = boot({ net: () => Promise.reject(new Error('net')) }); const id = e.W._code({ trip: 'A' }).id; await assert.rejects(e.W._send(M(id))); assert.equal(sent(e)[0].st, 'try'); assert.equal(e.W._code({ trip: 'A' }).id, id);
  const r = boot({ net: ans({ ok: false, why: 'later' }) }); const i2 = r.W._code({ trip: 'A' }).id; await assert.rejects(r.W._send(M(i2)), /no:later/); assert.equal(sent(r).length, 0); assert.notEqual(r.W._code({ trip: 'A' }).id, i2);
  for (const bad of [ans(null), ans({}), ans('ok'), () => Promise.resolve({ ok: false, status: 500 })]) { const b = boot({ net: bad }); await assert.rejects(b.W._send(M('AAAA-BBBB-CCCC-DDDD'))); assert.equal(sent(b)[0].st, 'try'); }
});
test('κόπηκε το σήμα και άλλαξε απάντηση: διαγράφεται η πρώτη και φεύγει η νέα με άλλο κωδικό· ίδια απάντηση = ίδιος κωδικός', async () => {
  let down = true; const e = boot({ net: () => down ? Promise.reject(new Error('net')) : ans({ ok: true })() }), m = M(e.W._code({ trip: 'A' }).id), first = m.id; await assert.rejects(e.W._send(m)); const n = { ...m, ht: 3 };
  await assert.rejects(e.W._send(n)); assert.match(e.calls.at(-1)[0], /wave_report_delete$/); assert.equal(sent(e).length, 1); assert.equal(sent(e)[0].id, first); /* χωρίς σήμα ούτε η νέα */
  down = false; await e.W._send(n); assert.deepEqual(e.calls.slice(-2).map(c => c[0].split('/').pop()), ['wave_report_delete', 'wave_report_add']); assert.notEqual(n.id, first); assert.deepEqual(sent(e).map(r => [r.id, r.ht, r.st]), [[n.id, 3, 'ok']]); assert.equal(e.W._code({ trip: 'A' }).id, n.id);
  const f = boot({ net: () => Promise.reject(new Error('net')) }), x = M(f.W._code({ trip: 'A' }).id); await assert.rejects(f.W._send(x)); await assert.rejects(f.W._send(x)); assert.ok(f.calls.every(c => /add$/.test(c[0]))); assert.equal(JSON.parse(f.calls[1][1].body).p.id, x.id);
});
test('κοινό κινητό, χωρίς επιβεβαίωση: ο επόμενος λογαριασμός δεν διαγράφει και δεν παίρνει την αναφορά του προηγούμενου (ChatGPT P0)', async () => {
  let down = true; const e = boot({ db: { 'alkyon-sess': { uid: 'A' } }, net: () => down ? Promise.reject(new Error('net')) : ans({ ok: true })() }), m = M(e.W._code({}).id); await assert.rejects(e.W._send(m));
  e.db['alkyon-sess'] = { uid: 'B' }; down = false; const n = { ...M(e.W._code({}).id), ht: 3 }; assert.notEqual(n.id, m.id); await e.W._send(n); assert.ok(e.calls.every(c => /add$/.test(c[0]))); assert.deepEqual(sent(e).map(r => [r.id, r.u, r.st]), [[m.id, 'A', 'try'], [n.id, 'B', 'ok']]);
});
test('χωρίς επιβεβαίωση και μετά άρνηση του server: ο κωδικός μένει, εκτός αν είναι ήδη διαγραμμένη (ChatGPT P0)', async () => {
  for (const [why, left] of [['closed', 1], ['later', 1], ['bad', 1], ['gone', 0]]) { let n = 0; const e = boot({ net: () => n++ ? ans({ ok: false, why })() : Promise.reject(new Error('net')) }), m = M(e.W._code({}).id); await assert.rejects(e.W._send(m)); await assert.rejects(e.W._send(m), /^Error: no:/); assert.equal(sent(e).length, left, why); if (left) assert.equal(sent(e)[0].id, m.id); }
});
test('γεμάτο κινητό με παλιά ληγμένη εγγραφή: ίδιο πλήθος δεν περνά για «γράφτηκε» (ChatGPT P0)', async () => { const e = boot({ full: 1, db: { 'alkyon-wt-sent': [{ id: 'OLD', t: Date.now() - 800 * 864e5, u: '' }] } }); await assert.rejects(e.W._send(M('AAAA-BBBB-CCCC-DDDD')), /store/); assert.equal(e.calls.length, 0); });
test('Α → Β → Α την ίδια μέρα: ο Α βρίσκει τον ίδιο κωδικό, και μετά τη διαγραφή λογαριασμού ο επόμενος χωρίς σύνδεση παίρνει νέο (ChatGPT P1)', () => {
  const e = boot({ db: { 'alkyon-sess': { uid: 'A' } } }), a = e.W._code({ trip: 't1' }).id; e.db['alkyon-sess'] = { uid: 'B' }; const b = e.W._code({ trip: 't1' }).id; e.db['alkyon-sess'] = { uid: 'A' };
  assert.notEqual(a, b); assert.equal(e.W._code({ trip: 't1' }).id, a); e.W.unbind('A'); e.db['alkyon-sess'] = null; assert.notEqual(e.W._code({ trip: 't1' }).id, a); assert.ok(!JSON.stringify(e.db['alkyon-wt-id']).includes('A|'));
  for (let i = 0; i < 60; i++) e.W._code({ trip: 'x' + i }); assert.equal(Object.keys(e.db['alkyon-wt-id']).length, 40);
});
test('γεμάτο κινητό: αν δεν γράφεται ο κωδικός, δεν στέλνεται τίποτα', async () => { const e = boot({ full: 1 }); await assert.rejects(e.W._send(M('AAAA-BBBB-CCCC-DDDD')), /store/); assert.equal(e.calls.length, 0); });
test('διαγραφή: δουλεύει και με κλειστή αποστολή· φεύγει από τη λίστα ΜΟΝΟ με απάντηση του server', async () => {
  const row = { id: 'AAAA-BBBB-CCCC-DDDD', t: Date.now(), u: '', st: 'ok' }, e = boot({ open: false, db: { 'alkyon-wt-sent': [row] } }); assert.equal(e.W.open(), false); await e.W._del(row.id); assert.match(e.calls[0][0], /rpc\/wave_report_delete$/); assert.deepEqual(JSON.parse(e.calls[0][1].body), { p_code: row.id }); assert.equal(sent(e).length, 0);
  for (const net of [() => Promise.reject(new Error('net')), ans({ ok: false, why: 'later' }), ans({}), () => Promise.resolve({ ok: false, status: 404 })]) { const f = boot({ net, db: { 'alkyon-wt-sent': [row] } }); await assert.rejects(f.W._del(row.id)); assert.equal(sent(f)[0].st, 'fail'); }
});
test('κοινό κινητό: κάθε λογαριασμός βλέπει μόνο τις δικές του· μετά τη διαγραφή λογαριασμού δεν χάνονται', () => {
  const rows = [{ id: 'A', t: Date.now(), u: 'U1' }, { id: 'B', t: Date.now(), u: 'U2' }, { id: 'C', t: Date.now(), u: '' }, { id: 'OLD', t: Date.now() - 731 * 864e5, u: '' }], e = boot({ db: { 'alkyon-wt-sent': rows, 'alkyon-sess': { uid: 'U1' } } });
  assert.deepEqual([...e.W._mine()].map(r => r.id), ['A']); assert.equal(e.W.any(), 3); delete e.db['alkyon-sess']; assert.deepEqual([...e.W._mine()].map(r => r.id), ['C']); e.W.unbind('U1'); assert.deepEqual([...e.W._mine()].map(r => r.id).sort(), ['A', 'C']); assert.equal(sent(e).find(r => r.id === 'B').u, 'U2');
});
test('ο κατάλογος δεν μπαίνει στα αντίγραφα ασφαλείας ούτε στον συγχρονισμό, και ο κωδικός δεν πάει σε άλλο αρχείο', () => { for (const f of fs.readdirSync(path.join(ROOT, 'v4')).filter(f => f.endsWith('.js') && f !== 'wavetell.js')) assert.doesNotMatch(R('v4/' + f), /alkyon-wt-/, f); });
test('εφαρμογή και βάση μιλούν για τα ίδια πεδία· καμία αποστολή στον app_errors', () => {
  const ok = /ok constant text\[\] := array\[([^\]]+)\]/.exec(SQL)[1].replace(/'/g, '').split(',').sort(), b = SRC.slice(SRC.indexOf('function build('), SRC.indexOf('function rpc(')), keys = [...b.slice(b.indexOf('var m={')).matchAll(/[{,]\s*([a-z]+):/g)].map(x => x[1]).concat([...b.matchAll(/m\.([a-z]+)=/g)].map(x => x[1]));
  assert.deepEqual([...new Set(keys)].sort(), ok); assert.doesNotMatch(SRC, /rest\/v1\/app_errors/); assert.match(SRC, /var OPEN=false,/); assert.match(SQL, /open boolean not null default false/); assert.match(SQL, /interval '6 days'/); assert.match(SQL, /interval '7 days'/); assert.doesNotMatch(R('privacy.html'), /wave report/i);
});
