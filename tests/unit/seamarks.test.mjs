/* seamarks-info (3/12/2026): «Τι σημαίνουν τα ναυτικά σήματα»: κωδικός φανού, περιγραφή από tags του OpenStreetMap, IALA A/B, χωρίς δίκτυο από shoals.js */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

function load(en) {
  const AK = { h: () => ({ append() {} }), T: (a, b) => (en ? b : a), EN: !!en, num: (x, d) => (en ? x.toFixed(d) : x.toFixed(d).replace('.', ',')) };
  const ctx = { window: { AK, addEventListener: () => {} }, document: { body: { classList: { contains: () => false } } }, setTimeout: () => 0, clearTimeout: () => {},
    MutationObserver: function () { this.observe = () => {}; }, localStorage: { getItem: () => null, setItem: () => {} }, navigator: {}, fetch: () => Promise.reject(new Error('x')) };
  ctx.window.window = ctx.window; vm.createContext(ctx); vm.runInContext(rd('v4/seamarks.js'), ctx); return ctx.window.AK.seamarks;
}

test('κωδικός φανού σε διεθνή μορφή', () => {
  const S = load(false);
  assert.equal(S.light({ 'seamark:light:character': 'F', 'seamark:light:colour': 'red', 'seamark:light:height': '8', 'seamark:light:range': '2' }).code, 'F.R.8m2M');
  assert.equal(S.light({ 'seamark:light:character': 'Fl', 'seamark:light:group': '2', 'seamark:light:colour': 'green', 'seamark:light:period': '5', 'seamark:light:height': '8', 'seamark:light:range': '3' }).code, 'Fl(2)G.5s8m3M');
  assert.equal(S.light({ 'seamark:light:character': 'Q', 'seamark:light:colour': 'white' }).code, 'Q.W');
  assert.equal(S.light({ 'seamark:light:1:character': 'Fl', 'seamark:light:1:colour': 'white', 'seamark:light:2:colour': 'red', 'seamark:light:1:period': '2.5' }).code, 'Fl.W.2.5s');
  assert.equal(S.light({ 'seamark:type': 'wreck' }), null);
  const w = S.light({ 'seamark:light:character': 'F', 'seamark:light:colour': 'red', 'seamark:light:range': '2' }).words;
  assert.match(w, /σταθερό/); assert.match(w, /κόκκινο/); assert.match(w, /2 ν\.μ\./);
});

test('περιγραφή: αγκυροβόλιο, ναυάγιο, καρδινάλια, ειδική, ελληνικά και αγγλικά', () => {
  const S = load(false), E = load(true);
  const a = S.describe({ 'seamark:type': 'anchorage' }, 34.7, 32.4); assert.equal(a.label, 'Αγκυροβόλιο'); assert.equal(a.kind, 'anch');
  const w = S.describe({ 'seamark:type': 'wreck', 'seamark:name': 'White Stars', 'seamark:wreck:category': 'dangerous_wreck' }, 34.73, 32.41);
  assert.equal(w.title, 'Ναυάγιο · White Stars'); assert.equal(w.kind, 'wreckd'); assert.ok(w.note.length > 10);
  assert.equal(S.describe({ 'seamark:type': 'wreck', 'seamark:wreck:category': 'non_dangerous_wreck' }, 0, 0).kind, 'wreck');
  assert.equal(S.describe({ 'seamark:type': 'buoy_cardinal', 'seamark:buoy_cardinal:category': 'west' }, 35, 25).kind, 'cw');
  assert.equal(E.describe({ 'seamark:type': 'buoy_special_purpose' }, 35, 25).label, 'Special purpose buoy');
  const r = S.describe({ 'seamark:type': 'restricted_area', 'seamark:restricted_area:restriction': 'no_anchoring' }, 35, 25); assert.equal(r.kind, 'noanch');
  const d = S.describe({ 'seamark:type': 'rock', 'seamark:rock:value_of_sounding': '1.4' }, 35, 25); assert.ok(d.rows.some(x => x[0] === 'Βάθος' && /1,4/.test(x[1])));
  const unk = S.describe({ 'seamark:type': 'something_new' }, 35, 25); assert.equal(unk.label, 'something new');
  for (const x of [a, w, r, d]) assert.ok(!/[α-ω]/i.test(JSON.stringify(E.describe({ 'seamark:type': x.type }, 35, 25))), 'ελληνικά στα αγγλικά');
});

test('πλευρικές: IALA A στη Μεσόγειο, IALA B στην Αμερική', () => {
  const S = load(false);
  assert.equal(S.describe({ 'seamark:type': 'buoy_lateral', 'seamark:buoy_lateral:category': 'port' }, 34.75, 32.4).kind, 'port');
  assert.equal(S.describe({ 'seamark:type': 'buoy_lateral', 'seamark:buoy_lateral:category': 'starboard' }, 34.75, 32.4).kind, 'stbd');
  const b = S.describe({ 'seamark:type': 'buoy_lateral', 'seamark:buoy_lateral:category': 'port' }, 25.7, -80.1); assert.equal(b.kind, 'stbd'); assert.match(b.rows[0][1], /IALA B/);
  assert.equal(S._ialaB(35.6, 139.7), true); assert.equal(S._ialaB(38, 23.7), false);
});

test('Overpass: κρατά μόνο ναυτικά σήματα και τα tags τους· χωρίς δίκτυο ναυάγια από shoals.js', () => {
  const S = load(false);
  assert.equal(S._slim({ lat: 1, lon: 2, tags: { amenity: 'cafe' } }), null);
  const s = S._slim({ type: 'way', center: { lat: 34.7, lon: 32.4 }, tags: { 'seamark:type': 'harbour', name: 'Paphos', highway: 'x' } });
  assert.deepEqual(Object.keys(s[2]).sort(), ['name', 'seamark:type']);
  const ctx = { window: {} }; vm.createContext(ctx); vm.runInContext(rd('shoals.js'), ctx);
  globalThis.window = globalThis.window || {};
  const sh = ctx.window.ALKYON_SHOALS; assert.ok(sh.some(x => x[4] === 'White Stars'));
  /* shoalsIn διαβάζει window.ALKYON_SHOALS του ίδιου context */
  const S2 = (() => { const c = { window: { AK: { h: () => ({}), T: a => a }, addEventListener: () => {}, ALKYON_SHOALS: sh }, document: { body: { classList: { contains: () => false } } }, setTimeout: () => 0, clearTimeout: () => {}, MutationObserver: function () { this.observe = () => {}; }, localStorage: { getItem: () => null, setItem: () => {} }, navigator: {} };
    c.window.window = c.window; vm.createContext(c); vm.runInContext(rd('v4/seamarks.js'), c); return c.window.AK.seamarks; })();
  const got = S2._shoalsIn({ s: 34.72, n: 34.74, w: 32.40, e: 32.43 });
  const ws = got.find(x => x[2]['seamark:name'] === 'White Stars'); assert.ok(ws, 'White Stars'); assert.equal(ws[2]['seamark:type'], 'wreck'); assert.equal(ws[3], 1);
  assert.ok(S2._shoalsIn({ s: 34.72, n: 34.74, w: 32.40, e: 32.43 }).every(x => /^(wreck|rock|obstruction)$/.test(x[2]['seamark:type'])));
});

test('υπόμνημα: κάθε σύμβολο έχει σχέδιο και κείμενο ΕΛ/EN· το map-view και το lazy το φορτώνουν', () => {
  const S = load(false);
  let n = 0; for (const g of S._legend) for (const r of g[1]) { n++; assert.match(S.icon(r[0]), /^<svg/); assert.ok(r[1] && r[2] && r[3] && r[4]); assert.ok(!/[α-ω]/i.test(r[2] + r[4]), r[2]); }
  assert.ok(n >= 20, 'σύμβολα: ' + n);
  assert.match(rd('v4/lazy.js'), /'seamarks\.js'/); assert.match(rd('v4/sw.js'), /'seamarks\.js'/);
  const mv = rd('v4/map-view.js'); assert.match(mv, /seamarks\.legend\(\)/); assert.match(mv, /seadk/);
  assert.match(rd('v4/map.css'), /\.seatl\.seadk img\.leaflet-tile\{filter:drop-shadow/);
});
