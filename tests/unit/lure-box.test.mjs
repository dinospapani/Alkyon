/* m-lure-form (Φ1, 17/12/2026, Κ1.204): κουτιά και τεχνικές τεχνητού (B.lureBox, B.lureTech στο v4/tackle-core.js).
   Κουτί = σταθερός κωδικός· το όνομα γράφεται και στο παλιό πεδίο box για τις παλιές εκδόσεις.
   Ελληνικά και αγγλικά ονόματα (παλιά δεδομένα) δίνουν τον ίδιο κωδικό· τίποτα δεν ξαναγράφεται μαζικά. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';

function load(en) {
  const noop = () => {};
  const B = { h: noop, T: (el, e) => (en ? e : el), EN: !!en, ls: { get: (k, d) => d, set: noop }, store: { raw: () => [] } };
  const ctx = { window: { AK: B }, console, FileReader: function () {}, fetch: async () => ({}) };
  vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(ROOT, 'v4/tackle-core.js'), 'utf8'), ctx);
  return B;
}

test('Greek and English box names (old data) give the same stable key', () => {
  for (const en of [false, true]) {
    const L = load(en).lureBox;
    assert.equal(L.key({ box: 'Καλαμάρι' }), 'squid'); assert.equal(L.key({ box: 'Squid' }), 'squid');
    assert.equal(L.key({ box: 'Ρίψεις / ακτή' }), 'cast'); assert.equal(L.key({ box: 'Casting / shore' }), 'cast');
    assert.equal(L.key({ box: 'Jigging' }), 'jig'); assert.equal(L.key({ box: 'Trolling' }), 'troll');
    assert.equal(L.key({ boxId: 'troll', box: 'Καλαμάρι' }), 'troll', 'boxId wins over the name');
    assert.equal(L.key({ box: 'Βαθιά Λάτσι' }), 'c:βαθιά λάτσι'); assert.equal(L.key({}), '');
  }
});

test('set() writes the key and the name in the user language; custom boxes keep their name', () => {
  const el = load(false).lureBox, en = load(true).lureBox;
  assert.deepEqual(JSON.parse(JSON.stringify(el.set({}, 'cast'))), { boxId: 'cast', box: 'Ρίψεις' });
  assert.deepEqual(JSON.parse(JSON.stringify(en.set({}, 'loose'))), { boxId: 'loose', box: 'Loose / bag' });
  assert.deepEqual(JSON.parse(JSON.stringify(el.set({}, 'c:x1', ' Πλάνα 2026 '))), { boxId: 'c:x1', box: 'Πλάνα 2026' });
  const o = el.set({ boxId: 'jig', box: 'Jigging' }, ''); assert.ok(!('boxId' in o) && !('box' in o));
});

test('automatic box from the lure kind: octopus jigs are not put in Squid (fisher, 17/12)', () => {
  const L = load(false).lureBox;
  assert.equal(L.auto('egi'), 'squid'); assert.equal(L.auto('trsq'), 'squid'); assert.equal(L.auto('octo'), 'loose');
  assert.equal(L.auto('slow'), 'jig'); assert.equal(L.auto('skirt'), 'troll'); assert.equal(L.auto('minnow'), 'cast'); assert.equal(L.auto(undefined), 'cast');
});

test('box list: 5 ready boxes + custom ones with counts; English and Greek names of the same box are one box', () => {
  const L = load(false).lureBox;
  const list = L.list([{ box: 'Jigging', _u: 3 }, { boxId: 'jig', box: 'Jigging', _u: 1 }, { box: 'Casting / shore' }, { box: 'Ρίψεις / ακτή' }, { boxId: 'c:a', box: 'Βαθιά', _u: 5 }, { boxId: 'c:a', box: 'Βαθιά Λάτσι', _u: 9 }]);
  const by = Object.fromEntries(list.map(b => [b.k, b]));
  assert.equal(list.length, 6); assert.equal(by.jig.c, 2); assert.equal(by.cast.c, 2); assert.equal(by['c:a'].c, 2);
  assert.equal(by['c:a'].n, 'Βαθιά Λάτσι', 'custom box takes its newest name');
  assert.deepEqual([...list.slice(0, 5).map(b => b.k)], ['squid', 'jig', 'troll', 'cast', 'loose']);
});

test('techniques: suggestions from the lure kind (fisher, 17/12); saved techs win', () => {
  const T = load(false).lureTech;
  assert.deepEqual([...T.auto('minnow')], ['troll', 'cast']); assert.deepEqual([...T.auto('slow')], ['jig', 'deep']);
  assert.deepEqual([...T.auto('inch')], ['jig', 'vert']); assert.deepEqual([...T.auto('sabiki')], ['vert']);
  assert.deepEqual([...T.auto('trsq')], ['squid', 'troll']); assert.deepEqual([...T.auto('octo')], ['octo']); assert.deepEqual([...T.auto('other')], []);
  assert.deepEqual([...T.of({ kind: 'minnow', techs: ['cast'] })], ['cast']); assert.deepEqual([...T.of({ kind: 'popper' })], ['cast']);
  assert.equal(T.LIST.length, 7); assert.equal(T.name('deep'), 'Βαθιά καθετή');
});

test('the catch form filters lures by box key, not by the translated name', () => {
  const s = fs.readFileSync(path.join(ROOT, 'v4/bite-form.js'), 'utf8');
  assert.match(s, /bxK\(x\)===boxF/); assert.ok(!/x\.box===boxF/.test(s));
  assert.match(s, /LB\.set\(o,LB\.auto\(x\.kind\)\)/, 'automatic boxes write boxId too');
});

test('Φ2: archived lures stay out of the catch form grid, trip start, suggestions and trolling (unless that catch already has them)', () => {
  const R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  assert.match(R('v4/bite-form.js'), /x\.type==='lure'&&\(!x\.archived\|\|!!\(e&&e\.tk&&e\.tk\.indexOf\(x\.id\)>=0\)\)/);
  assert.match(R('v4/lure.js'), /x\.type==='lure'&&!x\.archived/);
  assert.match(R('v4/lure-sug.js'), /x\.type==='lure'&&!x\.archived/);
  assert.match(R('v4/troll.js'), /x\.type==='lure'&&!x\.archived/);
});
