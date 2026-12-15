/* r-sos (Φάση 2.1, 15/12/2026): αριθμοί έκτακτης ανάγκης ανά χώρα (packs/emergency.json) και AlkyonRegion.emergency().
   Σειρά χώρας: GPS → τελευταίο σημείο → ρύθμιση → 112. Πάντα ενσωματωμένο, δουλεύει χωρίς σήμα. ΕΛ/EN. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const JS = f => JSON.parse(SRC(f));
const E = JS('packs/emergency.json'), I = JS('packs/index.json');
const J = x => JSON.parse(JSON.stringify(x));

function app({ at = {}, last = null, country = 'xx', store = {}, noFile = false } = {}) {
  const ls = { get: (k, d) => (k in store ? store[k] : d), set: (k, v) => { store[k] = v; } };
  const win = { crypto: globalThis.crypto, TextEncoder, URL, setTimeout: () => 0,
    AK: { ls, country: () => country, lastPos: () => last, countryAt: (la, lo) => (at[la + ',' + lo] !== undefined ? at[la + ',' + lo] : null), on: () => {} },
    addEventListener: () => {}, dispatchEvent: () => true, CustomEvent: class {},
    fetch: u => { const f = u.replace(/^\.\.\//, '').replace(/\?.*$/, ''); if (noFile && /emergency/.test(f)) return Promise.resolve({ ok: false, status: 404 });
      const t = SRC(f); return Promise.resolve({ ok: true, status: 200, text: () => Promise.resolve(t), json: () => Promise.resolve(JSON.parse(t)) }); } };
  win.window = win; vm.runInContext(SRC('region.js'), vm.createContext(win));
  return { R: win.AlkyonRegion, store };
}

test('emergency.json: ~240 countries/territories, a dialable number for each, VHF 16 / DSC everywhere, source on each', () => {
  assert.equal(E.format, 'alkyon-emergency/1'); assert.deepEqual(J(E.vhf), { ch: 16, dsc: true }); assert.deepEqual(E.fallback, ['112']);
  const ks = Object.keys(E.c); assert.ok(ks.length >= 200, ks.length);
  for (const [iso, e] of Object.entries(E.c)) {
    assert.match(iso, /^[a-z]{2}$/, iso); assert.ok(e.call.length, iso);
    for (const n of e.call.concat((e.sea || []).map(s => s.tel))) assert.match(n, /^\+?\d{2,15}$/, iso + ' ' + n);
    assert.ok(e.src && e.src.length && e.src.every(s => /^https:\/\//.test(s.u)), iso + ' src');
    assert.equal(typeof e.v, 'boolean', iso);
  }
  for (const iso of Object.keys(I.countries)) assert.ok(E.c[iso], 'πακέτο χώρας χωρίς αριθμό: ' + iso);
});

test('official numbers: 112 first in all 27 EU countries (europa.eu); Greece 100/166/199 + Coast Guard 108 (gov.gr); Cyprus JRCC; Japan 110/119 + 118', () => {
  const EU = ['at', 'be', 'bg', 'hr', 'cy', 'cz', 'dk', 'ee', 'fi', 'fr', 'de', 'gr', 'hu', 'ie', 'it', 'lv', 'lt', 'lu', 'mt', 'nl', 'pl', 'pt', 'ro', 'sk', 'si', 'es', 'se'];
  for (const iso of EU) { assert.equal(E.c[iso].call[0], '112', iso); assert.equal(E.c[iso].v, true, iso); assert.ok(E.c[iso].src.some(s => /europa\.eu/.test(s.u)), iso); }
  const gr = E.c.gr; assert.equal(gr.police, '100'); assert.equal(gr.amb, '166'); assert.equal(gr.fire, '199');
  assert.equal(gr.sea[0].tel, '108'); assert.equal(gr.sea[0].v, true); assert.match(gr.sea[0].src.u, /gov\.gr/);
  assert.equal(E.c.cy.sea[0].tel, '+35724643005'); assert.deepEqual(E.c.cy.sea[0].n, ['JRCC Λάρνακας', 'JRCC Larnaca']);
  assert.deepEqual(E.c.jp.call.slice(0, 2), ['110', '119']); assert.equal(E.c.jp.sea[0].tel, '118');
  assert.equal(E.c.it.sea[0].tel, '1530'); assert.equal(E.c.fr.sea[0].tel, '196'); assert.equal(E.c.hr.sea[0].tel, '195');
  assert.equal(E.c.us.call[0], '911'); assert.equal(E.c.au.call[0], '000'); assert.equal(E.c.nz.call[0], '111'); assert.equal(E.c.gb.call[0], '999');
  /* μόνο από ανεπίσημες πηγές → v:false («έλεγξε τοπικά») */
  assert.equal(E.c.tr.sea[0].v, false); assert.equal(E.c.es.sea[0].v, false); assert.equal(E.c.us.v, false);
  assert.equal(E.c.cy.subs['CY-N'].police, '155');
});

test('emergency.json is built in (index embed, service worker list) so SOS never waits for the network', () => {
  assert.equal(I.packs.emergency.embed, true); assert.equal(I.packs.emergency.kind, 'emergency');
  assert.match(SRC('v4/sw.js'), /^const PACKS = \[[^\n]*'\.\.\/packs\/emergency\.json'/m);
});

test('AlkyonRegion.emergency(): GPS → last point → setting → 112 (fallback), synchronously', async () => {
  const { R } = app({ at: { '25.76,-80.19': 'us', '34.7,33': 'cy' }, last: { lat: 34.7, lon: 33 }, country: 'gr' });
  const f0 = R.emergency({ pos: { lat: 25.76, lon: -80.19 } }); assert.equal(f0.source, 'fallback', 'πριν φορτωθεί: 112'); assert.deepEqual(J(f0.call), ['112']);
  await R.emergencyLoad();
  const g = R.emergency({ pos: { lat: 25.76, lon: -80.19 } }); assert.equal(g.source, 'gps'); assert.equal(g.iso, 'us'); assert.equal(g.call[0], '911'); assert.equal(g.vhf, 16);
  const l = R.emergency({}); assert.equal(l.source, 'last'); assert.equal(l.iso, 'cy'); assert.equal(l.sea[0].tel, '+35724643005');
  const { R: R2 } = app({ country: 'au' }); await R2.emergencyLoad(); const s = R2.emergency({}); assert.equal(s.source, 'setting'); assert.equal(s.call[0], '000');
  const { R: R3 } = app({ country: 'xx' }); await R3.emergencyLoad(); const z = R3.emergency({}); assert.equal(z.source, 'fallback'); assert.deepEqual(J(z.call), ['112']);
  const gv = R.emergency({ iso: 'jp' }); assert.equal(gv.source, 'given'); assert.equal(gv.sea[0].tel, '118');
});

test('offline: the last country\'s numbers are kept, so SOS still shows them if the file cannot be read', async () => {
  const store = {};
  const { R } = app({ at: { '25.76,-80.19': 'us' }, store }); await R.emergencyLoad(); R.emergency({ pos: { lat: 25.76, lon: -80.19 } });
  assert.equal(store['alkyon-emergency-last'].iso, 'us');
  const { R: R2 } = app({ at: { '25.76,-80.19': 'us' }, store, noFile: true }); await R2.emergencyLoad().catch(() => 0);
  const e = R2.emergency({ pos: { lat: 25.76, lon: -80.19 } }); assert.equal(e.call[0], '911'); assert.equal(e.source, 'gps');
});

test('no hard-coded 112 left in the SOS code (sosnear.js, map-view.js SOS lines); sheet order VHF → position → call → disclaimer', () => {
  const sn = SRC('v4/sosnear.js'), mv = SRC('v4/map-view.js');
  assert.doesNotMatch(sn, /tel:112/); assert.doesNotMatch(mv, /tel:112/);
  assert.doesNotMatch(sn.replace(/\/\*[\s\S]*?\*\//g, ''), /T\('[^']*\b112\b/, 'κείμενο με 112 μέσα');
  const hs = sn.slice(sn.indexOf('function helpSheet('), sn.indexOf('function paintBar('));
  const i = k => hs.indexOf(k); assert.ok(i("'sosvhf'") < i("'sospos'") && i("'sospos'") < i('...callBtns(e)') && i('...callBtns(e)') < i('disclaimer(e)'));
  assert.match(sn, /Δεν είναι υπηρεσία έκτακτης ανάγκης και δεν αντικαθιστά το VHF 16/);
  assert.match(sn, /It is not an emergency service and does not replace VHF 16/);
  assert.match(SRC('v4/trip.js'), /kind:'mob'/); assert.match(SRC('v4/trip.js'), /kind:'sos',auto:auto/);
});
