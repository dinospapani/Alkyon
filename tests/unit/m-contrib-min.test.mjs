/* m-contrib-min (Dinos 23/12/2026 14:15, Ε7.1 και 26/12 08:28): το «Βοήθησε την πρόγνωση» δεν στέλνει τεχνητό, δόλωμα, βάθος, μήκος,
   ώσπου να εγκριθεί νέο κείμενο συναίνεσης. Τρέχει το ΠΡΑΓΜΑΤΙΚΟ v4/contrib.js, και στο rowOf και στην αποστολή. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';

const SRC = fs.readFileSync(path.join(ROOT, 'v4/contrib.js'), 'utf8');
const OUT = ['len', 'lc', 'lw', 'lk', 'bait', 'depth'];
/* ό,τι επιτρέπεται να έχει το cond ενός ψαριού· νέο κλειδί = συνειδητή αλλαγή, μαζί με το κείμενο συναίνεσης */
const OK = ['wind', 'wdeg', 'gust', 'wave', 'wavePeriod', 'press', 'ptrend', 'cloud', 'temp', 'sst', 'tide', 'wv', 'csrc', 'nm', 'pb', 'pbd3'];
const LURE = { id: 'egi1', type: 'lure', kind: 'egi', name: 'Yamashita', color: 'Πορτοκαλί', w: [2.5] };
const FISH = { id: 'b1', date: '2026-11-20', time: '06:10', tz: 120, lat: 34.71, lon: 32.42, species: 'Φαγκρί', latin: 'Pagrus pagrus', tech: 'Slow jigging',
  wind: 6.04, wdeg: 90, gust: 9, wave: 0.4, wavePeriod: 4, press: 1012, ptrend: -1.2, cloud: 20, temp: 19, sst: 21, tide: 'rise', cond: { v: 2, wv: 'open', src: 'om' }, pb: { hpa: 1011.5, d3: -0.4 },
  bait: 'Σαρδέλα', depth: 42.4, len: 31, tk: ['egi1'], tkw: { egi1: 2.5 }, lure: 'Yamashita πορτοκαλί' };

function app({ bites = [], trips = [], on = true, sent = {}, fail = false } = {}) {
  const store = { 'alkyon-contrib': on, 'alkyon-contrib-sent': sent }, calls = [], noop = () => {};
  const B = { h: () => ({ append: noop, addEventListener: noop }), T: el => el, EN: false,
    ls: { get: (k, d) => (k in store ? store[k] : d), set: (k, v) => { store[k] = v; } },
    store: { raw: k => (k === 'bites' ? bites : k === 'trips' ? trips : k === 'tackle' ? [LURE] : []) }, emit: noop, on: noop, toast: noop, sheet: noop, num: String,
    cloud: { session: () => ({ uid: 'u1' }), rest: (u, o) => { calls.push({ u, m: o.method, b: o.body && JSON.parse(o.body) }); const bad = typeof fail === 'function' ? fail(calls.length) : fail; return Promise.resolve({ ok: !bad, status: bad ? 500 : 201 }); } } };
  const ctx = { window: { AK: B, baitBase: x => x }, document: { addEventListener: noop, querySelector: () => null, hidden: true }, location: { search: '', pathname: '/' },
    history: { replaceState: noop, state: null }, setInterval: () => 0, clearInterval: noop, setTimeout: () => 0, clearTimeout: noop, navigator: {}, console };
  ctx.window.window = ctx.window; vm.createContext(ctx); vm.runInContext(SRC, ctx);
  return { B, calls, store };
}
const clean = r => { const s = JSON.stringify(r); for (const k of OUT) assert.ok(!(k in (r.cond || {})) && !(k in r), k + ' must not be sent'); assert.ok(!/Σαρδέλα|πορτοκαλί|egi|yamashita|"?31"?[,}]|42/i.test(s.replace(/"lon":32\.4,?/, '').replace(/"ms":\d+/, '')), s); };

test('a catch, a lost fish and a gear catch never carry the lure, the bait, the depth or the length', () => {
  const { B } = app(), f = B.contrib._rowOf;
  for (const x of [FISH, { ...FISH, miss: true }, { ...FISH, gear: 'g1', gt: 'net' }]) { const r = f('b', x); assert.ok(r, 'the row is still sent'); clean(r); }
});

test('the rest is sent as before, and the cond of a catch holds only the listed keys', () => {
  const r = app().B.contrib._rowOf('b', FISH);
  assert.deepEqual(Object.keys(r.cond).sort(), [...OK].sort());
  assert.deepEqual([r.sp, r.tech, r.cnt, r.lat, r.lon, r.kind, r.cond.nm, r.cond.wind, r.cond.pb], ['pagrus pagrus', 'Slow jigging', 1, 34.7, 32.4, 'catch', 'Φαγκρί', 6, 1011.5]);
});

test('the user\'s own catch is not touched', () => {
  const x = JSON.parse(JSON.stringify(FISH)); app().B.contrib._rowOf('b', x); assert.deepEqual(x, FISH);
});

test('a catch already sent with these fields is sent once more without them, then stays quiet', async () => {
  const old = app().B.contrib._rowOf('b', FISH); old.cond = { ...old.cond, len: 31, lc: 'πορτοκαλί', lw: 2.5, lk: 'egi', bait: 'Σαρδέλα', depth: 42 };
  const a = app({ bites: [FISH], sent: { 'b:b1': JSON.stringify(old) } });
  await a.B.contrib.sync();
  assert.equal(a.calls.length, 1); assert.equal(a.calls[0].m, 'POST'); assert.match(a.calls[0].u, /on_conflict=user_id,ref/); assert.equal(a.calls[0].b[0].ref, 'b:b1'); clean({ ...a.calls[0].b[0], updated_at: '' });
  await a.B.contrib.sync(); assert.equal(a.calls.length, 1, 'no second send');
});

test('if that send fails it is tried again; with the switch off nothing is sent', async () => {
  const a = app({ bites: [FISH], sent: { 'b:b1': 'old' }, fail: true }); await a.B.contrib.sync(); assert.equal(a.store['alkyon-contrib-sent']['b:b1'], 'old'); await a.B.contrib.sync(); assert.equal(a.calls.length, 2);
  const o = app({ bites: [FISH], on: false }); await o.B.contrib.sync(); assert.equal(o.calls.length, 0);
});

test('700 old catches are cleaned in three syncs, each one once', async () => {
  const bites = Array.from({ length: 700 }, (_, i) => ({ ...FISH, id: 'n' + i })), sent = Object.fromEntries(bites.map(b => ['b:' + b.id, 'old']));
  const a = app({ bites, sent }); for (let i = 0; i < 4; i++) await a.B.contrib.sync();
  assert.deepEqual(a.calls.map(c => c.b.length), [300, 300, 100]); assert.equal(new Set(a.calls.flatMap(c => c.b.map(r => r.ref))).size, 700);
  for (const c of a.calls) for (const r of c.b) for (const k of OUT) assert.ok(!(k in r.cond));
});

test('the second batch fails: the first 300 stay done, the other 400 are sent again; switched off in between, nothing more goes out', async () => {
  const bites = Array.from({ length: 700 }, (_, i) => ({ ...FISH, id: 'n' + i })), sent = () => Object.fromEntries(bites.map(b => ['b:' + b.id, 'old']));
  const a = app({ bites, sent: sent(), fail: n => n === 2 }); for (let i = 0; i < 5; i++) await a.B.contrib.sync();
  assert.deepEqual(a.calls.map(c => c.b.length), [300, 300, 300, 100]); assert.ok(Object.values(a.store['alkyon-contrib-sent']).every(v => v !== 'old'));
  const o = app({ bites, sent: sent() }); await o.B.contrib.sync(); o.store['alkyon-contrib'] = false; await o.B.contrib.sync(); assert.equal(o.calls.length, 1);
});
