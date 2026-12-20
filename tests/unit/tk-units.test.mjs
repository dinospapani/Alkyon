/* 1.14.114 · μονάδες εξοπλισμού: κάθε μονάδα την επιλέγει χωριστά ο χρήστης· η χώρα δίνει μόνο την αρχική προεπιλογή.
   Μετατροπή του κειμένου χαρακτηριστικών μόνο για την οθόνη (τα δεδομένα μένουν μετρικά).
   Τρέχει το πραγματικό v4/tackle-core.js σε vm. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';

function app(initial = {}, country = 'cy', langs = ['el-GR']) {
  const store = Object.assign({}, initial), noop = () => {};
  const B = { h: noop, T: el => el, EN: false, country: () => B._c, _c: country,
    ls: { get: (k, d) => (k in store ? store[k] : d), set: (k, v) => { store[k] = v; } },
    store: { raw: () => [] } };
  const ctx = { window: { AK: B }, navigator: { languages: langs, language: langs[0] }, console, FileReader: function () {} };
  vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(ROOT, 'v4/tackle-core.js'), 'utf8'), ctx);
  return { B, store, U: B.tkUnits };
}
const plain = o => JSON.parse(JSON.stringify(o));

test('country gives only the starting default: metric in Cyprus, imperial in the US, mixed in the UK', () => {
  assert.deepEqual(plain(app({}, 'cy').U.get()), { w: 'g', d: 'kg', l: 'm', r: 'm', s: 'mm' });
  assert.deepEqual(plain(app({}, 'us').U.get()), { w: 'oz', d: 'lb', l: 'yd', r: 'ft', s: 'in' });
  assert.deepEqual(plain(app({}, 'gb').U.get()), { w: 'g', d: 'lb', l: 'm', r: 'ft', s: 'mm' });
  assert.deepEqual(plain(app({}, 'lr').U.get()).w, 'oz');
  /* «άλλη χώρα» (θέση έξω από Κύπρο/Ελλάδα): από τη γλώσσα της συσκευής· χωρίς καμία θέση ακόμα: μετρικά (όχι ΗΠΑ από ένα en-US κινητό στην Κύπρο) */
  assert.equal(app({}, 'xx', ['en-US']).U.get().r, 'ft');
  assert.equal(app({}, 'xx', ['en-GB']).U.get().d, 'lb');
  assert.equal(app({}, '', ['en-US']).U.get().r, 'm');
  assert.equal(app({}, 'xx', ['de-DE']).U.get().r, 'm');
});

test('each unit the user picks is kept on its own and wins over the country, even when the country changes', () => {
  const { B, U, store } = app({}, 'us');
  U.set('r', 'm');                               /* Αμερικανός που θέλει μέτρα στα καλάμια */
  assert.deepEqual(plain(U.get()), { w: 'oz', d: 'lb', l: 'yd', r: 'm', s: 'in' });
  assert.equal(store['alkyon-tk-units-set'], 'r');
  B._c = 'cy';                                   /* αλλάζει χώρα: μόνο όσα δεν άλλαξε ακολουθούν τη νέα χώρα */
  assert.deepEqual(plain(U.get()), { w: 'g', d: 'kg', l: 'm', r: 'm', s: 'mm' });
  U.set('w', 'oz');
  B._c = 'us';
  assert.deepEqual(plain(U.get()), { w: 'oz', d: 'lb', l: 'yd', r: 'm', s: 'in' });
  B._c = 'gr';
  assert.deepEqual(plain(U.get()), { w: 'oz', d: 'kg', l: 'm', r: 'm', s: 'mm' });
  U.reset();
  assert.deepEqual(plain(U.get()), { w: 'g', d: 'kg', l: 'm', r: 'm', s: 'mm' });
  U.set('w', 'kg');                              /* άκυρη τιμή: δεν γράφεται */
  assert.equal(U.get().w, 'g');
});

test('an older app version that saved g|kg|m keeps those three as the user\'s own choice', () => {
  const { U, store } = app({ 'alkyon-tk-units': 'oz|kg|m' }, 'us');
  assert.deepEqual(plain(U.get()), { w: 'oz', d: 'kg', l: 'm', r: 'ft', s: 'in' });
  assert.equal(store['alkyon-tk-units-set'], 'w,d,l');
});

test('spec text converts on screen only, with ranges, lists and the decimal comma', () => {
  const { U } = app({}, 'us'), us = U.get(), S = (s, t) => U.specText(s, t, us);
  assert.equal(S('1,85–3,43 m · 10-30 g', 'rod'), `6'1"–11'3" · 0,35-1,06 oz`);
  assert.equal(S('2.13m PE 0.8-1.5 lure 7-21g', 'rod'), `7'0" PE 0.8-1.5 lure 0.25-0.74 oz`);
  assert.equal(S('110 mm · 7/10/14 g', 'lure'), '4.3 in · 0.25/0.35/0.49 oz');
  assert.equal(S('12 cm, 40 g', 'lure'), '4.7 in, 1.41 oz');
  assert.equal(S('Drag 8 kg (17.6 lb) · 250 g · PE2-200m', 'reel'), 'Drag 17.6 lb · 8.82 oz · PE2-219 yd');
  assert.equal(S('0.30mm/150m 6,8 kg', 'line'), '0.30mm/164 yd 15,0 lb'.replace('15,0', '15'));
  /* αντοχή σε kg χωρίς lb δίπλα */
  assert.equal(S('12 kg', 'leader'), '26.5 lb');
  /* ό,τι είναι ήδη σε αυτοκρατορικές μονάδες μένει ίδιο */
  assert.equal(S(`7'0" 1/2 oz 20 lb`, 'rod'), `7'0" 1/2 oz 20 lb`);
  /* η διάμετρος νήματος σε mm δεν αλλάζει, ούτε το m σε άλλα είδη (π.χ. βάθος φωτός) */
  assert.equal(S('έως 600 m', 'acc'), 'έως 600 m');
  assert.equal(S('0.40 mm', 'line'), '0.40 mm');
});

test('metric user: text is returned unchanged; mixed UK: only rods and drag change', () => {
  const cy = app({}, 'cy').U, gb = app({}, 'gb').U;
  const t = '2,40 m · 10-40 g · 8 kg · 110 mm · 150 m';
  assert.equal(cy.specText(t, 'rod'), t);
  assert.equal(gb.specText('2,40 m · 10-40 g', 'rod'), `7'10" · 10-40 g`);
  assert.equal(gb.specText('110 mm 40 g', 'lure'), '110 mm 40 g');
  assert.equal(gb.specText('8 kg · 150 m', 'line'), '17,6 lb · 150 m'.replace('17,6', '17.6'));
});

test('the tackle page reads units only through B.tkUnits and the Units sheet offers rod length and lure size', () => {
  const V = fs.readFileSync(path.join(ROOT, 'v4/tackle-view.js'), 'utf8');
  assert.match(V, /function uget\(\)\{ return B\.tkUnits\.get\(\); \}/);
  assert.match(V, /seg\(T\('Μήκος καλαμιού','Rod length'\),'r',\[\['m','m'\],\['ft','ft'\]\]\)/);
  assert.match(V, /seg\(T\('Μήκος τεχνητού','Lure length'\),'s',\[\['mm','mm'\],\['in','in'\]\]\)/);
  assert.match(V, /B\.tkUnits\.set\(key,o\[0\]\)/);
  /* m-tk-fix 7 (δηλωμένη αλλαγή test): το κείμενο περνά και από τον formatter δεκαδικών B.tkDec (μόνο εμφάνιση) — οι μονάδες διαβάζονται ακόμα μόνο μέσω B.tkUnits */
  /* m-tk-polish Α (δηλωμένη αλλαγή test): + elSpec (ελληνικές λέξεις, μόνο εμφάνιση) — οι μονάδες διαβάζονται ακόμα μόνο μέσω B.tkUnits */
  assert.match(V, /if\(it\.spec\) m\.push\(B\.tkDec\(elSpec\(B\.tkUnits\.specText\(it\.spec,it\.type\)\)\)\)/);
});
