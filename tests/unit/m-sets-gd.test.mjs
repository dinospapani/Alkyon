// m-notif-d2 Ζ (αίτημα Ειδοποιήσεων 2, Dinos 22/12 05:03 «Ναι»): η ρύθμιση «Η καλή μου μέρα» (alkyon-gd) συγχρονίζεται μεταξύ συσκευών.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FakeServer, device } from './harness.mjs';

const OLD = src => src.replace(",'alkyon-gd']", ']');
const GD = { mode: 'sea', minH: 3, days: [0, 6] };

test('νέα έκδοση: το alkyon-gd περνά από τη μία συσκευή στην άλλη', async () => {
  const srv = new FakeServer(), a = device(srv), b = device(srv);
  a.ls.set('alkyon-gd', GD); a.ctx.AK.store.touchSets ? a.ctx.AK.store.touchSets() : null;
  await a.sync(); await b.sync();
  assert.deepEqual(b.ls.get('alkyon-gd', null), GD);
});

test('παλιά έκδοση: δεν σβήνει το alkyon-gd από τον server ούτε το δικό της τοπικό', async () => {
  const srv = new FakeServer(), nu = device(srv), old = device(srv, { patch: OLD });
  nu.ls.set('alkyon-gd', GD); await nu.sync();
  old.ls.set('alkyon-gd', { mode: 'fish' }); old.ls.set('alkyon-limits', { wind: 11, wave: 0.7, gust: 19 });
  await old.sync(); await old.sync();
  assert.deepEqual(old.ls.get('alkyon-gd', null), { mode: 'fish' }, 'το τοπικό της παλιάς δεν πειράζεται');
  const fresh = device(srv); await fresh.sync();
  assert.deepEqual(fresh.ls.get('alkyon-gd', null), GD, 'ο server κρατά το alkyon-gd της νέας έκδοσης');
});
