/* m-lure-hooks (Φ3, 17/12/2026): αγκίστρια «από το εργοστάσιο / τώρα» (B.lureHook) και αντίγραφο του τεχνητού στην ψαριά (B.lureSnapFix), v4/tackle-core.js.
   Κριτική #6: νούμερο χωρίς «#», μόνο καθαρό κείμενο από τη Βιβλιοθήκη. Κριτική #8: η ψαριά κρατά το τεχνητό όπως ήταν τότε. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';

function load(en, tackle) {
  const noop = () => {};
  const B = { h: noop, T: (el, e) => (en ? e : el), EN: !!en, ls: { get: (k, d) => d, set: noop }, store: { raw: (k) => (k === 'tackle' ? tackle || [] : []) } };
  const ctx = { window: { AK: B }, console, FileReader: function () {}, fetch: async () => ({}) };
  vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(ROOT, 'v4/tackle-core.js'), 'utf8'), ctx);
  return B;
}
const J = (x) => JSON.parse(JSON.stringify(x));

test('library text: only clean hook segments are read, the number is stored without «#»', () => {
  const H = load(false).lureHook;
  assert.deepEqual(J(H.parse('85 mm · 8,6 g · suspending · rattling · Treble #6 · ref. FBLEJ08')), { hk: { t: 'treble', n: '6' }, seg: 'Treble #6' });
  assert.deepEqual(J(H.parse('120 mm · 2 × Treble #4').hk), { t: 'treble', n: '4', c: 2 });
  assert.deepEqual(J(H.parse('jig · 2 hooks #1/0').hk), { n: '1/0', c: 2 });
  assert.deepEqual(J(H.parse('Assist hook').hk), { t: 'assist' });
  assert.equal(H.parse('size #3.5 · 140 mm'), null, 'squid-jig sizes are not hooks');
  assert.equal(H.parse('αγκίστρια #6 / #4 / #2'), null, 'unclear text stays text');
  assert.equal(H.num('#2/0'), '2/0'); assert.equal(H.num('3.5'), ''); assert.equal(H.num('8/6'), '');
});

test('names in both languages; equality ignores empty fields', () => {
  assert.equal(load(false).lureHook.name({ t: 'treble', n: '6', c: 2 }), '2 × Τριπλό #6');
  assert.equal(load(true).lureHook.name({ t: 'single', n: '1/0' }), 'Single #1/0');
  const H = load(true).lureHook;
  assert.ok(H.eq({ t: 'treble', n: '6' }, { n: '6', t: 'treble', c: 0 }));
  assert.ok(!H.eq({ t: 'treble', n: '6' }, { t: 'single', n: '6' }));
  assert.deepEqual(J(H.cur({ hk0: { t: 'treble', n: '6' } })), { t: 'treble', n: '6' });
  assert.deepEqual(J(H.cur({ hk0: { t: 'treble', n: '6' }, hk: { t: 'inline', n: '4' } })), { t: 'inline', n: '4' });
});

test('catch keeps a copy of the lure at that moment; later edits keep the old copy', () => {
  const lure = { id: 'L1', type: 'lure', name: 'Espetit Jerk · Pink Yamame', kind: 'jerk', len: 8.5, buoy: 'susp', w: [8.6], hk0: { t: 'treble', n: '6' } };
  const tackle = [lure, { id: 'H1', type: 'hook', name: 'Owner' }];
  const B = load(false, tackle);
  const rec = B.lureSnapFix({ tk: ['L1', 'H1'] });
  assert.deepEqual(J(rec.tkSp), { L1: { n: 'Espetit Jerk · Pink Yamame', k: 'jerk', len: 8.5, buoy: 'susp', w: 8.6, hk: { t: 'treble', n: '6' } } });
  lure.hk = { t: 'inline', n: '4' }; lure.name = 'Renamed';
  const again = B.lureSnapFix(J(rec)); assert.deepEqual(J(again.tkSp), J(rec.tkSp), 'the copy of the moment is not rewritten');
  const gone = B.lureSnapFix(Object.assign(J(rec), { tk: ['H1'] })); assert.ok(!('tkSp' in gone), 'removed lure drops its copy');
  const noLure = B.lureSnapFix({ tk: ['H1'] }); assert.ok(!('tkSp' in noLure));
});
