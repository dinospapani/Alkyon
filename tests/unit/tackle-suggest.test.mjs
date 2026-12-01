/* 1/12/2026 · 1.14.115 βήμα 5 «Πρότεινέ το για τη βιβλιοθήκη»: τι στέλνει η εφαρμογή και πώς μπαίνουν τα εγκεκριμένα στη βιβλιοθήκη. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
import { convert } from '../../tools/tackle-data/src/user_suggest.mjs';

function client(lib = {}) {
  const ctx = { window: { TACKLE_LIB_K: lib } }; ctx.window.AK = { h: () => ({}), T: (a) => a, EN: false }; ctx.window.window = ctx.window;
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'v4/tackle-suggest.js'), 'utf8'), ctx.window); return ctx.window.AK.tkSuggest;
}

test('payload: μόνο μάρκα/όνομα/περιγραφή και τα πεδία της βιβλιοθήκης — ποτέ φωτογραφία, σημειώσεις, ποσότητα, χρώμα', () => {
  const S = client();
  const p = S.payload({ id: 'tk1', type: 'lure', name: 'Kalamaro Egi 3.0', brand: 'Kalamaro', spec: '15 g', w: [15], kind: 'egi', color: 'ροζ', notes: 'μυστικό σημείο', qty: 3, photo: true, ts: 1 }, ' από το κατάστημα ');
  assert.deepEqual(JSON.parse(JSON.stringify(p)), { kind: 'lure', brand: 'Kalamaro', name: 'Kalamaro Egi 3.0', spec: '15 g', data: { kind: 'egi', w: [15] }, note: 'από το κατάστημα', lang: 'el' });
  const r = S.payload({ type: 'reel', name: 'X 3000', drag: 9, cap: [[0.8, 150]], hand: 'R', svc: '2026-01-01' }, '');
  assert.deepEqual(Object.keys(r.data).sort(), ['cap', 'drag', 'hand']); assert.equal(r.brand, null); assert.equal(r.note, null);
  assert.equal(S.payload({ type: 'acc', name: 'Δικό μου', kind: 'c:abc' }, '').data.kind, undefined, 'δική του κατηγορία αξεσουάρ δεν στέλνεται');
});

test('can / inLib: μόνο κομμάτια που δεν είναι από τη βιβλιοθήκη και δεν έχουν ήδη προταθεί', () => {
  const S = client({ lure: [['lure', 'DTD', 'Neon 2.0', { model: 'DTD Neon 2.0' }]] });
  assert.ok(S.can({ type: 'lure', name: 'Kalamaro 3.0' }));
  assert.ok(!S.can({ type: 'lure', name: 'x' }));
  assert.ok(!S.can({ type: 'gun', name: 'Omer Cayman' }), 'ψαροντούφεκο: χωρίς βιβλιοθήκη');
  assert.ok(!S.can({ type: 'lure', name: 'DTD Neon 2.0', img: 'dtd/289.webp' }));
  assert.ok(!S.can({ type: 'lure', name: 'Kalamaro 3.0', sug: '2026-12-01' }));
  assert.ok(S.inLib({ type: 'lure', name: 'dtd  neon 2.0' }));
  assert.ok(S.inLib({ type: 'lure', name: 'Neon 2.0', brand: 'DTD' }));
  assert.ok(!S.inLib({ type: 'lure', name: 'Neon 2.5', brand: 'DTD' }));
});

test('convert: χωρίς μάρκα έξω, όνομα χωρίς τη μάρκα, μόνο έγκυρα πεδία, χωρίς διπλά', () => {
  const have = new Set(['lure|dtd neon 2.0']);
  const { out, skip } = convert([
    { kind: 'lure', brand: 'Kalamaro', name: 'Kalamaro Egi 3.0', spec: '15 g', data: { w: [15], kind: 'egi', img: 'x.webp', color: 'pink' } },
    { kind: 'lure', brand: 'kalamaro', name: 'Egi 3.0', data: {} },
    { kind: 'lure', brand: '', name: 'Χωρίς μάρκα', data: {} },
    { kind: 'lure', brand: 'DTD', name: 'Neon 2.0', data: {} },
    { kind: 'rod', brand: 'Shimano', name: 'Test 270', data: { lw: [10, 40], pe: [2, 1], tech: 'cast' } },
    { kind: 'boat', brand: 'A', name: 'B', data: {} },
  ], have);
  assert.deepEqual(out, [['lure', 'Kalamaro', 'Egi 3.0', { spec: '15 g', kind: 'egi', w: [15] }], ['rod', 'Shimano', 'Test 270', { lw: [10, 40], tech: 'cast' }]]);
  assert.equal(skip.length, 4);
});

test('SQL: σε αναμονή, μόνο δικά του, ο διαχειριστής αλλάζει μόνο την κατάσταση, όριο ανά μέρα, αναίρεση', () => {
  const s = fs.readFileSync(path.join(ROOT, 'sql/2026-12-01-tackle-suggest.sql'), 'utf8');
  for (const re of [/new\.status := 'pending'/, /using \(user_id = auth\.uid\(\) or public\.is_admin\(\)\)/, /for update to authenticated using \(public\.is_admin\(\)\)/, /only the status can change/, />= 20/, /grant update \(status\)/, /revoke all on public\.tackle_suggest from anon/]) assert.match(s, re);
  assert.ok(fs.existsSync(path.join(ROOT, 'sql/2026-12-01-tackle-suggest-rollback.sql')));
  assert.match(fs.readFileSync(path.join(ROOT, 'tests/sql/run.sh'), 'utf8'), /tackle-suggest\.test\.sql/);
});

test('φόρμα, Προφίλ και offline: το κουμπί, η γραμμή διαχειριστή και το αρχείο στο sw.js', () => {
  const v = fs.readFileSync(path.join(ROOT, 'v4/tackle-view.js'), 'utf8');
  assert.match(v, /function sugBtn\(e\)/); assert.match(v, /Πρότεινέ το για τη βιβλιοθήκη','Suggest it for the library'/);
  assert.match(fs.readFileSync(path.join(ROOT, 'v4/profile-view.js'), 'utf8'), /B\.tkSuggest\.adminRow/);
  assert.match(fs.readFileSync(path.join(ROOT, 'v4/sw.js'), 'utf8'), /'tackle-suggest\.js'/);
});
