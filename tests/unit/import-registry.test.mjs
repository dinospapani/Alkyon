/* 5/12/2026 · §26 μητρώο εισαγωγών (v4/import-registry.js) και οι parsers του βυθομέτρου (v4/sounder-parse.js) */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { ROOT } from './harness.mjs';
const require = createRequire(import.meta.url);
const REG = require(path.join(ROOT, 'v4/import-registry.js'));
const SND = require(path.join(ROOT, 'v4/sounder-parse.js'));

test('μητρώο: πρώτα από το όνομα (needsText=false), μετά από όνομα + κείμενο, με τη σειρά καταχώρισης', () => {
  const R = REG.create();
  R.add({ id: 'bin', area: 'a', match: n => /\.bin$/.test(n), read: () => 'bin' });
  R.add({ id: 'sniff', area: 'a', needsText: true, match: (n, t) => t != null && t.startsWith('MAGIC'), read: () => 'sniff' });
  R.add({ id: 'csv', area: 'a', needsText: true, match: n => /\.csv$/.test(n), read: () => 'csv' });
  R.add({ id: 'other', area: 'b', match: () => true, read: () => 'b' });
  assert.equal(R.pick('a', 'X.BIN', null).id, 'bin');            // πεζά/κεφαλαία
  assert.equal(R.pick('a', 'f.csv', null), null);                 // χρειάζεται κείμενο → όχι στο 1ο βήμα
  assert.equal(R.pick('a', 'f.csv', 'MAGIC…').id, 'sniff');        // η σειρά κρίνει
  assert.equal(R.pick('a', 'f.csv', 'a,b').id, 'csv');
  assert.equal(R.pick('a', 'f.txt', 'a,b'), null);
  assert.deepEqual(R.list('a').map(p => p.id), ['bin', 'sniff', 'csv']);
  assert.equal(R.avail(R.get('a', 'bin')).depth, false);           // ό,τι δεν δίνει η μορφή = μη διαθέσιμο
  assert.throws(() => R.add({ id: 'x' }), /parser/);
});

test('νέα μορφή = ένας parser: μπαίνει στη σωστή θέση χωρίς αλλαγή στον υπόλοιπο κώδικα', () => {
  const R = REG.create();
  R.add({ id: 'csv', area: 'a', needsText: true, match: n => /\.csv$|\.txt$/.test(n), read: () => 'csv' });
  R.add({ id: 'vendor', area: 'a', needsText: true, match: (n, t) => /\.txt$/.test(n) && /^VENDOR/.test(t), read: () => 'vendor' }, 'csv');
  assert.equal(R.pick('a', 'w.txt', 'VENDOR,1').read(), 'vendor');
  assert.equal(R.pick('a', 'w.txt', 'lat,lon').read(), 'csv');
});

test('βυθόμετρο: οι 8 μορφές είναι στο μητρώο με την ίδια σειρά, και η αναγνώριση μένει ίδια', () => {
  assert.deepEqual(REG.list('sounder').map(p => p.id), ['son', 'hdat', 'rsd', 'sl2', 'sl3', 'gpx', 'csv', 'nmea']);
  const K = (n, h) => SND.kindOf(n, h);
  assert.deepEqual(['a.SON', 'b.dat', 'c.rsd', 'd.sl2', 'e.sl3', 'f.gpx', 'g.csv', 'h.nmea', 'i.n0183', 'j.log', 'k.txt', 'l.nma', 'm.xyz'].map(n => K(n, null)),
    ['son', 'hdat', 'rsd', 'sl2', 'sl3', 'gpx', 'csv', 'nmea', 'nmea', 'nmea', 'nmea', 'nmea', null]);
  assert.equal(K('', '<?xml?><gpx>'), 'gpx');
  assert.equal(K('', 'x\n$GPGGA,1,2'), 'nmea');
  assert.equal(K('a.csv', '<gpx>'), 'csv');                         // η κατάληξη προηγείται του περιεχομένου, όπως πριν
  assert.equal(K('', 'lat,lon'), null);
  const nm = SND.parse('log.txt', new TextEncoder().encode('$GPGGA,060000,3442.000,N,03300.000,E,1,08,0.9,0,M,0,M,,*47\n$SDDPT,12.4,0.0*00\n').buffer);
  assert.equal(nm.kind, 'nmea'); assert.equal(nm.pts.length, 1); assert.equal(nm.pts[0].d, 12.4);
});

test('στιγμιότυπο εισαγωγών: υπάρχει baseline για όλα τα δείγματα', () => {
  const b = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/import-baseline.json'), 'utf8'));
  const fx = fs.readdirSync(path.join(ROOT, 'tests/import-fixtures'));
  assert.deepEqual(Object.keys(b.plotter).sort(), fx.filter(n => !n.startsWith('snd')).sort());
  for (const n of fx) assert.ok(n in b.sounder, n);
});
