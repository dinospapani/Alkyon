/* m-flags (Dinos 15/12/2026 18:47 «Ναι»): διακόπτες από απόσταση (flags.json) χωρίς νέα έκδοση.
   Ό,τι δεν γράφεται είναι ανοιχτό· χωρίς αρχείο/σήμα όλα ανοιχτά· from/to ανά έκδοση· SOS/MOB/έξοδος/επαφή/ημερολόγιο ποτέ κλειστά. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

function boot({ ver = '1.14.291', cached = null, resp } = {}) {
  const store = new Map(); if (cached) store.set('alkyon-flags', JSON.stringify(cached));
  const ls = { get: (k, d) => store.has(k) ? JSON.parse(store.get(k)) : d, set: (k, v) => store.set(k, JSON.stringify(v)) };
  const ev = []; const calls = [];
  const win = { ALKYON_VERSION: ver, AK: { ls, emit: (n, d) => ev.push([n, d]) } };
  const ctx = {
    window: win, navigator: { onLine: true }, Date, JSON, Object, Promise,
    document: { addEventListener() {}, visibilityState: 'visible' },
    setTimeout() {}, setInterval() {},
    fetch: (u) => { calls.push(u); return resp === undefined ? Promise.reject(new Error('net')) : Promise.resolve({ ok: resp !== null, json: () => Promise.resolve(resp) }); },
  };
  vm.runInNewContext(R('v4/flags.js'), ctx);
  return { B: win.AK, store, ev, calls };
}

test('χωρίς αρχείο ή χωρίς σήμα: όλα ανοιχτά', async () => {
  const { B } = boot();
  assert.equal(B.flag('oldcond'), true); assert.equal(B.flag('seaask'), true);
  assert.equal(await B.flags.refresh(), false); assert.equal(B.flag('snaps'), true);
});
test('flags.json κλείνει μόνο ό,τι γράφει· κρατιέται στο κινητό και στέλνει «flags»', async () => {
  const { B, store, ev, calls } = boot({ resp: { v: 1, off: { oldcond: { why: 'x' } } } });
  assert.equal(await B.flags.refresh(), true);
  assert.equal(B.flag('oldcond'), false); assert.equal(B.flag('seaask'), true);
  assert.ok(JSON.parse(store.get('alkyon-flags')).off.oldcond);
  assert.equal(ev[0][0], 'flags'); assert.match(calls[0], /^\.\.\/flags\.json\?_=\d+$/);
});
test('from/to: κλείνει μόνο στις εκδόσεις με το πρόβλημα', () => {
  const a = boot({ ver: '1.14.291' }); a.B.flags._set({ seaask: { to: '1.14.290' }, snaps: { from: '1.14.291', to: '1.14.293' } });
  assert.equal(a.B.flag('seaask'), true); assert.equal(a.B.flag('snaps'), false);
  const b = boot({ ver: '1.14.294' }); b.B.flags._set({ snaps: { from: '1.14.291', to: '1.14.293' } });
  assert.equal(b.B.flag('snaps'), true);
});
test('SOS, MOB, έξοδος, ειδοποίηση επαφής, ημερολόγιο: ποτέ κλειστά', async () => {
  const { B } = boot({ resp: { v: 1, off: { sos: {}, mob: {}, trip: {}, safety: {}, contact: {}, log: {} } } });
  await B.flags.refresh();
  for (const k of ['sos', 'mob', 'trip', 'safety', 'contact', 'log']) assert.equal(B.flag(k), true, k);
});
test('χαλασμένο αρχείο: κρατά την τελευταία καλή λίστα· παλιά (> 7 μέρες) αγνοείται', async () => {
  const fresh = boot({ cached: { t: Date.now(), off: { seaask: {} } }, resp: { nope: 1 } });
  assert.equal(fresh.B.flag('seaask'), false); await fresh.B.flags.refresh(); assert.equal(fresh.B.flag('seaask'), false);
  const old = boot({ cached: { t: Date.now() - 8 * 86400000, off: { seaask: {} } } });
  assert.equal(old.B.flag('seaask'), true);
});
test('στο κινητό: από το alkyonfishing.com', async () => {
  const { B, calls } = boot({ resp: { v: 1, off: {} } });
  globalThis; // το AKN μπαίνει στο window μετά τη φόρτωση
  await B.flags.refresh(); assert.match(calls[0], /flags\.json/);
  assert.match(R('v4/flags.js'), /var s=window\.AKN&&window\.AKN\.site; return \(s\|\|'\.\.\/'\)\+'flags\.json/);
});
test('συνδέσεις: φορτώνει μετά το core.js, στο SHELL του sw, και οι 3 λειτουργίες ρωτούν τον διακόπτη', () => {
  assert.match(R('v4/index.html'), /<script src="core\.js"><\/script>\n<script src="flags\.js"><\/script>/);
  assert.match(R('v4/sw.js'), /'core\.js', 'flags\.js'/);
  assert.match(R('v4/trip.js'), /function seaWorth\(lat,lon,trip\)\{ if\(lat==null\|\|lon==null\|\|\(B\.flag&&!B\.flag\('seaask'\)\)\) return false;/);
  assert.match(R('v4/condat.js'), /function ocRun\(max\)\{ if\(\(B\.flag&&!B\.flag\('oldcond'\)\)\|\|ocBusy/);
  assert.match(R('v4/trip-extra.js'), /if\(\(B\.flag&&!B\.flag\('snaps'\)\)\|\|snBusy/);
  /* το "off" είναι ελεύθερο (επείγον κλείσιμο χωρίς αλλαγή test). m-tz-repair (Dinos 1/1/2027 06:41 «Ναι»): το "on" λείπει, ή ανοίγει μόνο για έναν λογαριασμό, ποτέ για όλους */
  const F = JSON.parse(R('flags.json')); assert.equal(F.v, 1); assert.equal(typeof F.off, 'object');
  if (F.on) { assert.deepEqual(Object.keys(F.on), ['tzrepair']); assert.equal(F.on.tzrepair.who.length, 1); assert.ok(!F.on.tzrepair.who.includes('*')); assert.equal(F.on.tzrepair.from, '1.14.397'); }
});
