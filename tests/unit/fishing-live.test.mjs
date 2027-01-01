/* fishing-live (§17, 3/12/2026): γραμμή ζωντανών τιμών στο πάνελ «ΨΑΡΕΜΑ».
   Ο βαθμός = ο ίδιος αριθμός της Πρόγνωσης για την ώρα (q.score), κανένας νέος υπολογισμός· ό,τι λείπει δεν φαίνεται. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const J = x => JSON.parse(JSON.stringify(x));
const H = 3600e3;
const NOW = new Date(2026, 11, 3, 10, 20).getTime();
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const FC = { days: [{ date: ymd(new Date(NOW)), hours: [{ hr: 9, wind: 5, score: 40 }, { hr: 10, wind: 12, dir: 315, wave: 0.6, score: 67.6, safe: true }] }] };

function load({ ls = {}, trip = { active: true, phone: '99' }, smart = {}, track = null, online = true } = {}) {
  const L = Object.assign({}, ls);
  const B = { T: (a) => a, EN: false, pad: (n) => String(n).padStart(2, '0'), num: (v, d) => String(+(+v).toFixed(d || 0)), h: (t, a, ...c) => ({ t, a, c }), toast() {},
    ls: { get: (k, d) => (k in L ? L[k] : d), set: (k, v) => { L[k] = v; } },
    trip: { state: () => trip, track: () => track, srv: () => '' }, smart: { state: () => smart } };
  const ctx = vm.createContext({ window: { AK: B }, navigator: { onLine: online }, Math, Date, Object, Array, isFinite, String, Number });
  ctx.window.window = ctx.window;
  vm.runInContext(SRC('v4/dq.js'), ctx); vm.runInContext(SRC('v4/fishlive.js'), ctx);
  return B.fishLive;
}
const FIX = { lat: 34.70, lon: 32.40 };
const realNow = Date.now;

test('fishing-live: all values present — wind, wave, the Forecast score for this hour, distance from port, protected', () => {
  Date.now = () => NOW + 10 * 60000;
  try {
    const F = load({ ls: { 'alkyon-fc7': { id: 'gps', t: NOW, fc: FC } }, smart: { home: { lat: 34.75, lon: 32.42, name: 'Λιμάνι' } } });
    const o = J(F.data(FIX, NOW));
    assert.equal(o.wind.kn, 12); assert.equal(o.wind.dir, 315); assert.equal(o.wind.q.s, 'fresh');
    assert.equal(o.wave.m, 0.6);
    assert.equal(o.score, 68, 'same number the Forecast shows: Math.round(q.score)');
    assert.equal(o.port.src, 'port'); assert.ok(Math.abs(o.port.nm - 3.0) < 0.3, String(o.port.nm));
    assert.deepEqual(o.safe, { lv: 'ok', txt: '✓ προστασία' });
  } finally { Date.now = realNow; }
});

test('fishing-live: missing things are simply not shown; old forecast hides the score and marks ⏱', () => {
  Date.now = () => NOW + 5 * H;
  try {
    const F = load({ ls: { 'alkyon-fc7': { id: 'gps', t: NOW, fc: FC } }, trip: { active: true } });
    const o = J(F.data(FIX, NOW));
    assert.equal(o.score, undefined, 'no stale score shown as live'); assert.equal(o.wind.q.s, 'old');
    assert.equal(o.port, undefined); assert.deepEqual(o.safe, { lv: 'warn', txt: '⚠ χωρίς επαφή' });
    assert.deepEqual(J(load({ trip: {} }).data(FIX, NOW)), {}, 'nothing cached, no trip → empty');
  } finally { Date.now = realNow; }
});

test('fishing-live: forecast far from the boat (> 30 km) is not used; trip start used when no port', () => {
  Date.now = () => NOW;
  try {
    const far = { 'alkyon-places': [{ id: 'p1', lat: 35.1, lon: 33.9 }], 'alkyon-fc7': { id: 'p1', t: NOW, fc: FC } };
    const o = J(load({ ls: far, track: { pts: [[34.66, 32.40, NOW - H]] } }).data(FIX, NOW));
    assert.equal(o.wind, undefined); assert.equal(o.port.src, 'start');
    const near = { 'alkyon-v4-planfc': { lat: 34.71, lon: 32.41, t: NOW, fc: FC } };
    assert.equal(J(load({ ls: near }).data(FIX, NOW)).score, 68, 'the «I’ll go out» plan forecast is used when near');
  } finally { Date.now = realNow; }
});

test('fishing-live: safety states — alert off, not on server, no signal', () => {
  assert.equal(J(load({ trip: { active: true, phone: '9', noAlert: true } }).data(FIX)).safe.txt, '⚠ χωρίς ειδοποίηση επαφής');
  assert.equal(J(load({ trip: { active: true, phone: '9', synced: false } }).data(FIX)).safe.txt, '⚠ δεν έφτασε στον server');
  assert.equal(J(load({ trip: { active: true, phone: '9' }, online: false }).data(FIX)).safe.txt, '⚠ χωρίς σήμα');
});

test('fishing-live: choices on the trip top bar (panel stays slim, rule 1.14.80); cells untouched; no score calculation; ΕΛ/EN help', () => {
  const m = SRC('v4/map-view.js'), f = SRC('v4/fishlive.js');
  assert.doesNotMatch(m, /fishLive\.row\(/, 'no extra row in the FISHING panel');
  assert.match(m, /\['score',T\('Βαθμός ώρας','Hour score'\)\],\['port',T\('Απόσταση από λιμάνι','Distance from port'\)\],\['prot',T\('Προστασία εξόδου','Trip protection'\)\]/);
  assert.match(m, /var MEK='alkyon-v4-mebar', MEDEF=\['gust','wave','lim'\];/, 'defaults unchanged');
  assert.match(m, /var cells=TC&&TC\.foot\(\)\?\[\]:\[cell\(T\('ΤΑΧΥΤΗΤΑ','SPEED'\),kn!=null\?B\.num\(kn,1\):'–','kn'\)\];/);
  assert.doesNotMatch(f, /hourScore|scoreCore|AlkyonScore\.|PF\.|PP\./);
  assert.match(SRC('v4/index.html'), /<script src="fishlive\.js"><\/script>/); assert.match(SRC('v4/sw.js'), /'fishlive\.js', /);
  assert.match(SRC('v4/help.js'), /Λειτουργία ψαρέματος: στην έξοδο, πάτα την πάνω μπάρα/); assert.match(SRC('v4/help.js'), /Fishing mode: on a trip, tap the top bar/);
});

test('fishing-live: departure port is recognised from the position when away (> 1,5 km) from the home port; home not changed without asking', () => {
  const s = SRC('v4/smart.js');
  assert.match(s, /if\(fp==='boat'&&S\.home\) fixNow\(function\(p\)\{ if\(distKm\(p\.lat,p\.lon,S\.home\.lat,S\.home\.lon\)<=1\.5\) return;/);
  assert.match(s, /return y\.named&&y\.d<=1\.5;/);
  assert.match(s, /Make it your permanent home port too\? \(Otherwise only for this trip\.\)/, 'apply still asks permanent / this trip');
  assert.match(SRC('v4/help.js'), /Departure port: at trip start, if you are more than 1\.5 km from your home port/);
});

test('fishing-live: bar() texts — score, port distance, protection (warning emphasised); empty when missing', () => {
  const realNow = Date.now; const NOW = new Date(); NOW.setMinutes(10, 0, 0); Date.now = () => +NOW;
  try {
    const F = load({ trip: { active: true, phone: '9', noAlert: true } });
    assert.equal(F.bar('prot', FIX), '<em>⚠ χωρίς ειδοποίηση επαφής</em>');
    assert.equal(load({ trip: { active: true, phone: '9' } }).bar('prot', FIX), '✓ προστασία');
    assert.equal(load({}).bar('score', FIX), '');
    assert.equal(load({}).bar('xx', FIX), '');
  } finally { Date.now = realNow; }
});
