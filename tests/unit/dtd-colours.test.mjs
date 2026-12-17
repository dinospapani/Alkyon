/* 1/12/2026 · 1.14.115 dtd-colours: χρώματα του κατασκευαστή (cols) και φωτογραφία ανά χρώμα DTD (img/tackle/dtd/c/<σειρά>-<κωδ>.webp, από τον κατάλογο με άδεια DTD). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';

const ctx = { window: { LANG: 'el' } };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'tackle-lib-lure.js'), 'utf8'), ctx);
const L = ctx.window.TACKLE_LIB_K.lure;
const withCols = L.filter((r) => r[3] && r[3].cols);

/* 2/12/2026: φωτογραφία ανά χρώμα και στη Misaki (άδεια ArtFishing 30/11), κωδικοί και με αριθμούς (Elochibi) */
test('cols: μορφή, φωτογραφίες μόνο σε DTD/Misaki/Fishus/Yuki, κάθε * έχει αρχείο', () => {
  assert.ok(withCols.length >= 500, 'μοντέλα με χρώματα ' + withCols.length);
  let n = 0, nm = 0;
  for (const r of withCols) {
    assert.match(r[3].cols, /^[A-Z0-9]{1,4}\*?(,[A-Z0-9]{1,4}\*?)*$/);
    if (!/\*/.test(r[3].cols)) continue;
    assert.ok(['DTD', 'Misaki', 'Fishus', 'Yuki'].includes(r[1]), r[1]);
    const m = r[1] === 'DTD' ? /^(dtd)\/(\d+|cat-[a-z0-9-]+)\.webp$/.exec(r[3].img) : /^(misaki|fishus|yuki)\/([a-z0-9-]+)\.webp$/.exec(r[3].img);
    for (const c of r[3].cols.split(',').filter((x) => x.endsWith('*'))) { if (r[1] === 'DTD') n++; else nm++; assert.ok(fs.existsSync(path.join(ROOT, 'img/tackle', m[1], 'c', m[2] + '-' + c.slice(0, -1).toLowerCase() + '.webp')), r[2] + ' ' + c); }
  }
  assert.ok(n >= 900, 'φωτογραφίες DTD ' + n); assert.ok(nm >= 130, 'φωτογραφίες Misaki ' + nm);
});

test('Neon 2.0: B G R O P Y, φωτογραφία σε όλα εκτός του P', () => {
  const r = L.find((x) => x[1] === 'DTD' && x[2] === 'Neon 2.0');
  assert.equal(r[3].cols, 'B*,G*,R*,O*,P,Y*');
});

test('κάθε αρχείο στο dtd/c ανήκει σε μοντέλο (όχι ορφανά) και είναι μικρό', () => {
  const used = new Set();
  for (const r of withCols) { const m = /^dtd\/(\d+|cat-[a-z0-9-]+)\.webp$/.exec(r[3].img || ''); if (m) r[3].cols.split(',').filter((x) => x.endsWith('*')).forEach((c) => used.add(m[1] + '-' + c.slice(0, -1).toLowerCase() + '.webp')); }
  const dir = path.join(ROOT, 'img/tackle/dtd/c'); const files = fs.readdirSync(dir);
  for (const f of files) { assert.ok(used.has(f), 'ορφανό ' + f); assert.ok(fs.statSync(path.join(dir, f)).size < 20000, f); }
});

test('φόρμα: ονόματα χρωμάτων EL/EN και libImg δέχεται dtd/c/', () => {
  const v = fs.readFileSync(path.join(ROOT, 'v4/tackle-view.js'), 'utf8');
  assert.match(v, /\/\^dtd\\\/\(c\\\/\)\?\[a-z0-9-\]\+\\\.webp\$\//);
  for (const c of ['B', 'G', 'R', 'O', 'P', 'Y', 'W', 'RH', 'NS']) assert.match(v, new RegExp('[{,\\s]' + c + ":T\\('"), c);
});

test('16/12/2026: όλα τα τεχνητά DTD έχουν φωτογραφία, εκτός από όσα δεν είναι στον κατάλογο', () => {
  const no = L.filter((x) => x[0] === 'lure' && x[1] === 'DTD' && !(x[3] && x[3].img)).map((x) => x[2]).sort();
  assert.equal(no.join('|'), 'Projectile Deep Bukva|Καλαμαρίερα-Καφτερό');
  for (const n of ['Real Fish Bukva 7 cm', 'Wounded Fish Buvka 7 cm', 'Diamond Oita 10 cm', 'Knez 90 trolling']) assert.ok(!L.some((x) => x[1] === 'DTD' && x[2] === n), 'διπλή γραμμή ' + n);
  const cj = L.find((x) => x[1] === 'DTD' && x[2] === 'Calamari Jig 20 g');
  assert.equal(cj[3].img, 'dtd/cat-calamari-jig.webp'); assert.equal(cj[3].cols, 'O*,R*,P*,FP*');
  const pk = L.find((x) => x[1] === 'DTD' && x[2] === 'Pirka 1.5');
  assert.equal(pk[3].img, 'dtd/258.webp', 'η γραμμή του base.js παίρνει τη φωτογραφία της διπλής');
});

test('17/12/2026: φωτογραφίες προϊόντος (όχι εξώφυλλα) για τις 26 σειρές του src/dtd-product-shots.json', () => {
  const shots = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/tackle-data/src/dtd-product-shots.json'), 'utf8')).shots;
  assert.equal(Object.keys(shots).length, 26);
  for (const [id, s] of Object.entries(shots)) {
    assert.ok(fs.existsSync(path.join(ROOT, 'img/tackle/dtd', id + '.webp')), id);
    assert.match(s.image, /^https:\/\/dtd\.hr\/uploads\/images\//, 'μόνο από το dtd.hr ' + id);
  }
  for (const n of ['Kanjac Lead 10 g', 'Pauk Lead 70 g 2H', 'X Egi 3.0']) {
    const r = L.find((x) => x[1] === 'DTD' && x[2] === n);
    assert.ok(r && shots[r[3].img.replace(/^dtd\/|\.webp$/g, '')], n);
  }
});
