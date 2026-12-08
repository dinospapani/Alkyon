/* gr-local-en (5/12/2026, 1.14.130): Οδηγός › Νόμοι › Ελλάδα, κάρτα Λιμενικών Αρχών στα αγγλικά. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('gr-local-en: κάθε περίοδος των Λιμενικών Αρχών μεταφράζεται πλήρως (και «βλ. απόφαση» πριν από «απόφαση»)', () => {
  const W = {}; new Function('window', SRC('gr-local.js'))(W);
  const WEN = eval(SRC('v4/extras.js').match(/var WEN=(\[.*?\]\]);/)[1]);
  const en = t => { WEN.forEach(x => { t = t.split(x[0]).join(x[1]); }); return t; };
  const bad = new Set();
  W.GR_LOCAL.a.forEach(a => a.r.forEach(r => { const t = en(r[2] || ''); if (/[α-ωά-ώΑ-Ω]/.test(t)) bad.add(r[2] + ' → ' + t); }));
  assert.deepEqual([...bad], []);
  assert.equal(en('βλ. απόφαση'), 'see the decision');
  assert.ok(W.GR_LOCAL.a.every(a => a.e && a.r.every(r => r[4])), 'κάθε λιμάνι και κανόνας έχει αγγλικά');
});

test('gr-local-en: η κάρτα του Οδηγού χρησιμοποιεί τα αγγλικά των δεδομένων και τη μετάφραση του χάρτη', () => {
  const gc = SRC('v4/guide-core.js'), f = gc.slice(gc.indexOf('function grLocalCard'), gc.indexOf('function grLocalCard') + 4000);
  assert.match(f, /nm=a=>EN&&a\.e\?a\.e:a\.n/);
  assert.match(f, /GL\.rTx\(r\)/);
  assert.match(f, /GL\.wEn\(t\)/);
  assert.match(f, /T2\('Τοπικές απαγορεύσεις Λιμενικών Αρχών','Local prohibitions of Port Authorities'\)/);
});

test('gr-local-en: έκδοση 1.14.130 σε version.js, sw.js και «Τι νέο» (ΕΛ/EN)', () => {
  assert.match(SRC('version.js'), /ALKYON_VERSION='1\.14\.(1[3-9]\d|[2-9]\d\d)'/);
  assert.match(SRC('v4/help.js'), /\['1\.14\.130',\[T\('Οδηγός › Νόμοι › Ελλάδα: [^']+','Guide › Laws › Greece: [^']+'\)\]\]/);
});
