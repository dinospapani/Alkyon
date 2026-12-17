/* 29/11/2026 · βιβλιοθήκη εξοπλισμού: tools/tackle-data/base.js + *.json → ένα αρχείο ανά είδος (tackle-lib-<είδος>.js).
   Ελέγχει ότι τα αρχεία είναι ενημερωμένα, ότι το καθένα έχει μόνο το είδος του, ότι η φόρμα φορτώνει μόνο το είδος που διαλέγει, ότι δεν υπάρχουν διπλές εγγραφές και ότι τα στοιχεία είναι στη σωστή μορφή για τη φόρμα (tackle-view.js). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { ROOT } from './harness.mjs';

const KINDS = ['rod', 'reel', 'line', 'leader', 'hook', 'lure', 'acc'];
const R = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const load = (lang = 'el', kinds = KINDS) => { const ctx = { window: { LANG: lang } }; for (const k of kinds) vm.runInNewContext(R(`tackle-lib-${k}.js`), ctx); return ctx.window; };

test('tackle-lib-<kind>.js match tools/tackle-data (build --check)', () => {
  execFileSync(process.execPath, [path.join(ROOT, 'tools/build-tackle-lib.mjs'), '--check'], { stdio: 'pipe' });
});

test('no duplicate kind + brand + model', () => {
  const seen = new Set();
  for (const r of load().TACKLE_LIB) { const k = r[0] + '|' + (r[1] + ' ' + r[2]).trim().toLowerCase(); assert.ok(!seen.has(k), 'duplicate ' + k); seen.add(k); }
});

test('DTD official figures fill the form', () => {
  const L = load().TACKLE_LIB;
  const f = (b, m) => L.find((r) => r[1] === b && r[2] === m);
  const rf = f('DTD', 'Real Fish 2.5');
  assert.equal(rf[3].kind, 'egi'); assert.equal(JSON.stringify(rf[3].w), '[9.8]'); assert.match(rf[3].spec, /70 mm · sink 6,5 s\/m/);
  assert.equal(JSON.stringify(f('DTD', 'Color Oita 4.0')[3].w), '[27]');
  assert.equal(f('DTD', 'Incun 70')[3].kind, 'minnow');
  assert.ok(L.filter((r) => r[1] === 'DTD').length >= 160);
  /* παλιές εγγραφές μένουν όπως ήταν */
  assert.equal(JSON.stringify(f('DUEL', 'EZ-Q Cast Rattle #3.0')[3].w), '[14]');
});

test('one file per kind: only its own rows, loading twice adds nothing', () => {
  assert.ok(!fs.existsSync(path.join(ROOT, 'tackle-lib.js')));
  let total = 0;
  for (const k of KINDS) {
    const w = load('el', [k, k]);
    assert.ok(w.TACKLE_LIB_K[k].length > 0, k);
    assert.equal(Object.keys(w.TACKLE_LIB_K).join(), k);
    assert.ok(w.TACKLE_LIB.every((r) => r[0] === k), k);
    assert.equal(w.TACKLE_LIB.length, w.TACKLE_LIB_K[k].length, k);
    total += w.TACKLE_LIB.length;
  }
  assert.ok(total >= 5729);
  assert.ok(Buffer.byteLength(R('tackle-lib-lure.js')) < 1200 * 1024); /* 2/12/2026: 1,2 MB (Dinos, για τα τεχνητά Yuki)· όριο ασφαλείας· το τεχνητό είναι το μεγαλύτερο αρχείο */
});

test('language-dependent rows follow window.LANG', () => {
  const sp = (lang) => load(lang, ['line']).TACKLE_LIB_K.line.find((r) => r[2] === 'X-Braid Super Jigman X8 PE 1')[3].spec;
  assert.match(sp('el'), /^πλεκτό PE 1 .*κλωστές/); assert.match(sp('en'), /^braided PE 1 .*strands/);
});

test('form loads only the chosen kind; sw.js caches every kind file', () => {
  const v = R('v4/tackle-view.js'), sw = R('v4/sw.js');
  assert.ok(!/tackle-lib\.js/.test(v) && !/TACKLE_LIB\|\|/.test(v));
  assert.match(v, /load\('\.\.\/tackle-lib-'\+k\+'\.js'\)/);
  assert.match(v, /ty\.addEventListener\('change',function\(\)\{ sug\.hidden=true; (?:libI=null; )?needLib\(\); \}\)/);
  assert.ok(!/'\.\.\/tackle-lib\.js'/.test(sw));
  for (const k of KINDS) assert.ok(sw.includes(`'../tackle-lib-${k}.js'`), k);
});

test('model is omitted when it is just «brand + name» and the form rebuilds it (29/11)', () => {
  const w = load('el', ['lure']);
  const rows = w.TACKLE_LIB_K.lure;
  assert.ok(rows.every((r) => !r[3] || r[3].model !== (r[1] + ' ' + r[2]).trim()));
  assert.ok(rows.some((r) => r[1] === 'Tailwalk' || r[1] === 'Jackall'));
  assert.match(R('v4/tackle-view.js'), /br\.value=\(d&&d\.model\)\|\|\(r\[1\]\+' '\+r\[2\]\)\.trim\(\)/);
});

/* 30/11/2026: φωτογραφίες κατασκευαστή μόνο με άδεια (DTD 30/11· KZ Lures 2/12, ο Dinos μίλησε με την KZ· Misaki/ArtFishing 30/11) */
test('library photos only for brands with permission (DTD, KZ Lures, Misaki, Fishus, Yuki, Seaguar από τον κατάλογο Yuki)', () => {
  const b = fs.readFileSync(new URL('../../tools/build-tackle-lib.mjs', import.meta.url), 'utf8');
  const m = b.match(/const IMG_OK = \{([^}]*)\}/); assert.ok(m, 'IMG_OK');
  assert.deepEqual([...m[1].matchAll(/(?:'([^']+)'|(\w+)):/g)].map((x) => x[1] || x[2]), ['DTD', 'KZ Lures', 'Misaki', 'Fishus', 'Yuki', 'Seaguar']);
  const v = fs.readFileSync(new URL('../../v4/tackle-view.js', import.meta.url), 'utf8');
  assert.match(v, /function libImg\(x\)\{ return x&&typeof x\.img==='string'&&\(?\/\^dtd/);
  assert.match(v, /if\(!x\.photo&&libImg\(x\)\)/, 'η φωτογραφία του χρήστη έχει προτεραιότητα');
});

test('17/12/2026: τα νήματα Seaguar του καταλόγου Yuki γράφονται με μάρκα Seaguar (οι αρματωσιές μένουν Yuki)', async () => {
  const { fixBrand } = await import('../../tools/tackle-data/rules.mjs');
  assert.deepEqual(fixBrand(['leader', 'Yuki', 'Seaguar Neox 0,059 mm 50 m', { model: 'Yuki Seaguar Neox 0,059 mm 50 m', img: 'yuki/l-neox.webp' }]),
    ['leader', 'Seaguar', 'Neox 0,059 mm 50 m', { model: 'Seaguar Neox 0,059 mm 50 m', img: 'yuki/l-neox.webp' }]);
  assert.equal(fixBrand(['lure', 'Yuki', 'Sabiki Seaguar R203 #10', {}]), null);
  assert.equal(fixBrand(['acc', 'Yuki', 'Surf Rig Seaguar SSS1', {}]), null);
  assert.equal(fixBrand(['leader', 'Yuki', 'Carbo Line 0,20', {}]), null);
  const lead = fs.readFileSync(new URL('../../tackle-lib-leader.js', import.meta.url), 'utf8');
  assert.ok(!/\["Yuki","Seaguar /.test(lead), 'καμία γραμμή «Yuki Seaguar …»');
  assert.match(lead, /\["Seaguar","Neox 0,059 mm 50 m",\{[^}]*"img":"yuki\/l-neox\.webp"/);
});
