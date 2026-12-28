// m-wave-tell (Dinos 26/12/2026 15:54): αναφορές κύματος, αποστολή κλειστή.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const R = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), SRC = R('v4/wavetell.js');
function boot(t) {
  const db = {}, calls = [], g = { Math, Date, JSON, Object, String, Array, Number, isFinite, Infinity, Promise, Error, Uint8Array, Int32Array, Float64Array, atob, parseInt, setTimeout, clearTimeout, AbortController, crypto: globalThis.crypto, navigator: { onLine: true }, location: { hash: '' }, addEventListener() {}, ALKYON_VERSION: '1.14.388', __ALK_WT_TEST: t };
  g.window = g; g.fetch = (u, o) => { calls.push([u, o]); return Promise.resolve({ ok: true }); };
  g.AK = { T: a => a, h() {}, num: (v, d) => v.toFixed(d), ls: { get: (k, d) => k in db ? db[k] : d, set: (k, v) => { db[k] = v; } }, seaAsk: { cats: [] }, waveFactor: () => 1 };
  vm.createContext(g); vm.runInContext(R('seastate-core.js'), g); vm.runInContext(SRC, g); return { g, db, calls, W: g.AK.waveTell, S: g.AlkyonSeaCore };
}
const inp = { windKn: 12, windDir: 225, dur: 12, open: 1, per: 6, wvDir: 240, swH: 0.8, swDir: 250, swPer: 7, wwH: 0.6, wwDir: 225, wwPer: 4 };
function tile(e, k) { e.S.TL[k] = { st: 'ok', t: e.S.decodeTile(JSON.parse(R('cx_' + k + '.json'))) }; }
test('η αποστολή είναι κλειστή: καμία κλήση δικτύου, ούτε με απευθείας κλήση', async () => {
  const e = boot(); assert.equal(e.W.open(), false); await assert.rejects(e.W._send({ ver: 'x' }), /closed/); assert.equal(e.calls.length, 0); assert.match(SRC, /var OPEN=false,/); assert.equal(e.W._test, undefined);
  for (const f of fs.readdirSync(path.join(ROOT, 'v4')).filter(f => f.endsWith('.js') && f !== 'wavetell.js')) assert.doesNotMatch(R('v4/' + f), /waveTell\._test/);
});
test('κρίση: μόνο μεγάλα λάθη, η κάτω κατηγορία ποτέ «χαμηλή», η πάνω ποτέ «ψηλή», «Δεν ξέρω» καμία', () => {
  const j = boot().W.judge; assert.equal(j(0, 0), 'same'); assert.equal(j(0, 0.66), 'high'); assert.equal(j(0, 0.65), 'same'); assert.equal(j(1, 0.34), 'low'); assert.equal(j(1, 0.35), 'same'); assert.equal(j(1, 1.31), 'high'); assert.equal(j(2, 0.69), 'low'); assert.equal(j(3, 1.04), 'low'); assert.equal(j(3, 9), 'same'); assert.equal(j(4, 1), null); assert.equal(j(1, null), null);
});
test('μήνυμα: χωρίς ακριβές σημείο, έξοδο, ακτή, βάθος, ψάρι· και ≥ 10 ίδια κελιά ή δεν φτιάχνεται', () => {
  const e = boot(); tile(e, 'N34E032'); tile(e, 'N34E033'); let made = 0, none = 0;
  for (let la = 34.505; la < 35; la += 0.02) for (let lo = 32.305; lo < 33.4; lo += 0.03) {
    const c = e.S.cellAt(la, lo); if (!c) continue; const s = e.S.spot(c, inp); if (s.breaking) continue; const lat = la + 0.00123, lon = lo + 0.00317;
    const w = { here: Math.round(s.spot * 100) / 100, open: 1, inp, mll: [la, lo], rt: Date.now() - 3600000, alg: 'w2a' }, ctx = { lat, lon, ms: Date.now(), t0: Date.now(), trip: 'TRIP-SECRET', from: 'fish', pic: 2 };
    for (const ht of [0, 1, 2, 3]) { const m = e.W._build(ctx, w, ht), an = e.W._anon(ctx, w, ht); if (!m) { none++; assert.equal(an, null); continue; } made++; assert.ok(an.n >= 10);
      const t = JSON.stringify(m); assert.doesNotMatch(t, /TRIP-SECRET|dist|depth|shore|lat|lon|user|spot/); assert.ok(!t.includes(lat.toFixed(3)) && !t.includes(lon.toFixed(3)));
      assert.deepEqual(Object.keys(m).filter(k => !['v', 'id', 'pic', 'ht', 'at', 'ans', 'area', 'open', 'sw', 'per', 'wind', 'dir', 'age', 'seen', 'from', 'fac', 'ver', 'alg', 'here', 'res'].includes(k)), []); assert.match(m.at, /^\d{4}-\d\d-\d\dT\d\d$/); }
  }
  assert.ok(made > 500, String(made)); assert.ok(none < made, none + '/' + made);
  assert.equal(e.W._build({ lat: 34.7, lon: 32.4, ms: 0, t0: 0, from: 'trip', pic: 0 }, { here: null }, 1), null); assert.equal(e.W._build({ lat: 34.7, lon: 32.4 }, { here: 1 }, 4), null);
});
test('ανοιχτή (μόνο στο test): χωρίς token, χωρίς τύπο κινητού, ετικέτα [wave1]', async () => {
  const e = boot(1); e.db['alkyon-sess'] = { access_token: 'TOKEN', uid: 'U' }; e.W._test(true); await e.W._send({ ver: '1' }); const [u, o] = e.calls[0]; assert.match(u, /app_errors$/); assert.equal(e.calls.length, 1); assert.ok(!('Authorization' in o.headers)); assert.doesNotMatch(o.body, /TOKEN|"ua"|user_id/); assert.match(JSON.parse(o.body)[0].msg, /^\[wave1\] /);
});
test('ο διαχειριστής δεν βλέπει τις αναφορές στα «Μηνύματα»· privacy.html δεν άλλαξε όσο είναι κλειστή', () => { assert.equal((R('v4/profile-view.js').match(/kind=eq\.feedback&msg=not\.like\.%5Bwave1%5D\*/g) || []).length, 2); assert.ok(R('v4/sw.js').includes("'wavetell.js'")); });
test('Χάρτης: μία απάντηση ανά ώρα και ~1 km στο alkyon-seaobs· πρόγνωση που ήρθε μετά την απάντηση δεν μετρά', () => {
  const t = R('v4/trip.js'), w = R('v4/waveat.js'); assert.match(t, /if\(ob\.kind==='map'\) a=a\.filter\(function\(x\)\{ return !\(x\.kind==='map'&&ob\.t-x\.t<3600000/); assert.match(w, /var rt=Math\.max\(R\.tw\|\|R\.t,R\.tm\|\|R\.t\);[^\n]*rt>maxT/); assert.match(SRC, /c\.pic=i; try\{ w0=held\(c\); \}catch[^\n]*B\.seaAsk\.rec\(/); assert.match(SRC, /function pick\(i\)\{ ht=i; w=w0;/);
});
