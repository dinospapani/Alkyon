/* packs-b-laws (Packs β, βήμα 1, 5/12/2026, 1.14.129): νόμοι Κύπρου/Ελλάδας ως δεδομένα (laws-local.js), όχι μέσα στον κώδικα. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const W = {}; new Function('window', SRC('laws-local.js'))(W);
const D = W.ALKYON_LAWS_LOCAL;
const pair = x => Array.isArray(x) && x.length === 2 && typeof x[0] === 'string' && typeof x[1] === 'string' && x[0].trim() && x[1].trim();
const greek = s => /[α-ωά-ώ]/i.test(s);

test('laws-local: Κύπρος και Ελλάδα, κάθε κάρτα με ελληνικά ΚΑΙ αγγλικά (τίτλος, γραμμές, πηγές)', () => {
  assert.deepEqual(Object.keys(D).sort(), ['cy', 'gr']);
  for (const c of ['cy', 'gr']) {
    let n = 0;
    for (const k of D[c].blocks) {
      if (k.dyn) continue; n++;
      if (k.p) { assert.ok(pair(k.p), c + ' p'); continue; }
      assert.ok(pair(k.t), c + ' t');
      if (k.links) { assert.ok(k.links.length && k.links.every(x => /^https:\/\//.test(x.u) && pair(x.n)), c + ' links'); continue; }
      assert.ok(k.i.length && k.i.every(pair), c + ' ' + k.t[0]);
      assert.ok(k.src.length && k.src.every(x => Array.isArray(x) ? pair(x) : /^https:\/\//.test(x.u) && pair(x.n)), c + ' src ' + k.t[0]);
    }
    assert.ok(n >= 8, c + ': ' + n + ' κάρτες');
  }
});

test('laws-local: τα αγγλικά κείμενα δεν έχουν ελληνικά (εκτός από ονόματα πάρκων/νόμων που μένουν ως έχουν στο πρωτότυπο)', () => {
  const en = [];
  for (const c of ['cy', 'gr']) for (const k of D[c].blocks) {
    if (k.dyn) continue;
    if (k.p) en.push(k.p[1]); else { en.push(k.t[1]); (k.i || []).forEach(x => en.push(x[1])); (k.links || []).forEach(x => en.push(x.n[1])); }
  }
  const bad = en.filter(greek);
  assert.ok(bad.length <= 3, bad.join(' | '));
});

test('laws-local: οι κάρτες που φτιάχνει ο κώδικας είναι στη σωστή θέση (ελάχιστα μεγέθη, ζώνες, Λιμενικές Αρχές)', () => {
  assert.deepEqual(D.cy.blocks.filter(k => k.dyn).map(k => k.dyn), ['min', 'zones']);
  assert.deepEqual(D.gr.blocks.filter(k => k.dyn).map(k => k.dyn), ['min', 'grlocal']);
  const gc = SRC('v4/guide-core.js');
  assert.match(gc, /const LAW_DYN=\{cy:\{min:lawMinCY,zones:lawZonesCY\},gr:\{min:lawMinGR,grlocal:/);
});

test('laws-local: το κείμενο των νόμων δεν είναι πια μέσα στο guide-core.js· φορτώνεται (εφεδρικά) από τον Οδηγό και μπαίνει στον service worker', () => {
  const gc = SRC('v4/guide-core.js');
  for (const s of ['Έως 5 kg ψάρια ή κεφαλόποδα', 'Τέλος άδειας 35 €.', 'Όχι τον Μάιο', 'Υδατοφράκτες (φράγματα) 2026']) {
    assert.ok(!gc.includes(s), 'ακόμα στο guide-core.js: ' + s);
    assert.ok(SRC('laws-local.js').includes(s), 'λείπει από το laws-local.js: ' + s);
  }
  assert.deepEqual(new Function('window', SRC('packs.js') + ';return window.AlkyonPacks._fallback')({})['laws-local'], ['../laws-local.js']);   /* εφεδρικά, αν αποτύχει το pack (1.14.133: στο packs.js) */
  assert.match(SRC('v4/sw.js'), /'\.\.\/laws-local\.js'/);
  const pk = JSON.parse(SRC('packs/laws-local.json'));
  assert.deepEqual(pk.laws, JSON.parse(JSON.stringify(D)));
});

test('packs-b-laws: έκδοση 1.14.129 (ή νεότερη) σε version.js και «Τι νέο» (ΕΛ/EN)', () => {
  const v = /ALKYON_VERSION='1\.14\.(\d+)'/.exec(SRC('version.js'));   /* 1.14.129 ή νεότερη· η ισότητα version/sw/NEWS ελέγχεται στο forecast-simple */
  assert.ok(v && +v[1] >= 129);
  assert.match(SRC('v4/help.js'), /\['1\.14\.129',\[T\('Οδηγός › Νόμοι: [^']+','Guide › Laws: [^']+'\)\]\]/);
});
