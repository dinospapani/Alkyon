// m-sync-stock (22/12/2026): νέο είδος εγγραφής 'stock' στον συγχρονισμό (αίτημα Εξοπλισμού, Dinos 22/12 06:43).
// Το κρίσιμο: μια ΠΑΛΙΑ έκδοση της εφαρμογής (χωρίς 'stock' στο KINDS) δεν σβήνει, δεν αλλοιώνει και δεν ξαναστέλνει εγγραφές stock.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { FakeServer, device, ROOT } from './harness.mjs';

const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const OLD = src => { const a = ",'gear','stock']", n = src.split(a).length - 1; if (n) assert.equal(n, 1); return src.replace(a, ",'gear']"); };

test('τα δύο KINDS (store.js, syncmerge.js) είναι ίδια και έχουν το stock', () => {
  const k = f => /var KINDS=(\[[^\]]+\])/.exec(SRC(f))[1];
  assert.equal(k('v4/store.js'), k('v4/syncmerge.js')); assert.ok(k('v4/store.js').includes("'stock'"));
});

test('νέα έκδοση: εγγραφή stock πάει στον server και έρχεται σε δεύτερη συσκευή· σβήσιμο = tombstone και στις δύο', async () => {
  const srv = new FakeServer(), a = device(srv), b = device(srv);
  const id = a.store.save('stock', { box: 'b1', tk: 't9', n: 3 }); assert.ok(id);
  await a.sync(); assert.equal(srv.get('u1', 'stock', id).data.n, 3);
  await b.sync(); assert.equal(b.store.get('stock', id).n, 3);
  b.store.remove('stock', id); await b.sync(); assert.equal(srv.get('u1', 'stock', id).deleted, true);
  await a.sync(); assert.equal(a.store.raw('stock').filter(x => !x.deleted && x.id === id).length, 0);
});

test('ΠΑΛΙΑ έκδοση: αγνοεί το stock, δεν το σβήνει, δεν το αλλοιώνει, δεν γράφει τίποτα δικό της γι’ αυτό', async () => {
  const srv = new FakeServer(), nu = device(srv), old = device(srv, { patch: OLD });
  assert.ok(!old.store.KINDS.includes('stock'), 'η «παλιά» συσκευή δεν ξέρει το stock');
  const id = nu.store.save('stock', { box: 'b1', tk: 't9', n: 3, extra: { x: 1 } }); await nu.sync();
  const before = JSON.stringify(srv.get('u1', 'stock', id));
  await old.sync(); old.store.save('spots', { name: 'Α', lat: 34.6, lon: 33 }); await old.sync(); await old.sync();
  assert.equal(JSON.stringify(srv.get('u1', 'stock', id)), before, 'η γραμμή stock στον server είναι ακριβώς ίδια');
  assert.equal(old.mem.has('alkyon-stock'), false, 'η παλιά συσκευή δεν κράτησε τίποτα για το stock');
  assert.equal(old.tombs().filter(t => t.k === 'stock').length, 0, 'ούτε tombstone');
  await nu.sync(); assert.equal(nu.store.get('stock', id).n, 3); assert.deepEqual(nu.store.get('stock', id).extra, { x: 1 });
  assert.equal(nu.store.raw('spots').length, 1, 'και οι δικές της αλλαγές φτάνουν κανονικά');
});

test('ΠΑΛΙΑ έκδοση με πλήρη συγχρονισμό / αλλαγή ρυθμίσεων: το stock μένει, οι ρυθμίσεις της δεν χαλάνε', async () => {
  const srv = new FakeServer(), nu = device(srv), old = device(srv, { patch: OLD });
  old.ls.set('alkyon-limits', { wind: 12, wave: 0.8, gust: 20 });
  const id = nu.store.save('stock', { box: 'b2', n: 1 }); await nu.sync(); await old.sync();
  old.store.resetSyncMarks && old.store.resetSyncMarks(); await old.sync();
  assert.equal(srv.get('u1', 'stock', id).deleted, false);
  assert.deepEqual(old.ls.get('alkyon-limits', null), { wind: 12, wave: 0.8, gust: 20 });
});
