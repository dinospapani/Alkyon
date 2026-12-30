/* offline-areas (§20, 3/12/2026): «Χάρτες offline» (λίστα, διαγραφή ανά περιοχή χωρίς να σβήνει κοινά πλακίδια, όριο χώρου)
   και «Έλεγχος πριν βγεις». Ψεύτικη αποθήκη (caches) μέσα σε vm. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const J = x => JSON.parse(JSON.stringify(x));
const DAY = 864e5;

function tx(lon, z) { return Math.floor((lon + 180) / 360 * 2 ** z); }
function ty(lat, z) { const s = Math.sin(lat * Math.PI / 180); return Math.floor((.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * 2 ** z); }
const sat = (lat, lon, z) => `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${ty(lat, z)}/${tx(lon, z)}`;
const sea = (lat, lon, z) => `https://tiles.openseamap.org/seamark/${z}/${tx(lon, z)}/${ty(lat, z)}.png`;

/* m-precheck (δηλωμένη αλλαγή test): το ✓ θέλει τα πραγματικά αναμενόμενα πλακίδια (urls() του prefetch.js) και όλες τις ώρες της μέρας */
const PJ = SRC('v4/prefetch.js'), URLS = new Function('B', PJ.slice(PJ.indexOf('var ZR='), PJ.indexOf('/* δίκτυο:')) + 'return urls;')({});
const iso = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const FC24 = (skip = []) => ({ days: [{ date: iso(Date.now()), hours: Array.from({ length: 24 }, (_, hr) => ({ hr, wave: 0.4, gust: 9 })).filter(q => !skip.includes(q.hr)) }] });
function load({ ls = {}, tiles = [], extra = {}, size = 20480, online = true, answer = true } = {}) {
  const store = new Map(tiles.map(u => [u, size])), other = new Map(Object.entries(extra.shallow || {}));
  const caches = { open: (n) => Promise.resolve(n === 'alkyon-tiles' ? {
    keys: () => Promise.resolve([...store.keys()].map(url => ({ url }))),
    match: (rq) => Promise.resolve(store.has(rq.url || rq) ? { clone: () => ({ blob: () => Promise.resolve({ size: store.get(rq.url || rq) }) }) } : undefined),
    delete: (rq) => Promise.resolve(store.delete(rq.url || rq)),
  } : { match: (k) => Promise.resolve(other.has(k) ? {} : undefined) }) };
  const L = Object.assign({}, ls), asked = [];
  const B = { T: (a) => a, EN: false, num: (v, d) => String(+(+v).toFixed(d || 0)), pad: (n) => String(n).padStart(2, '0'), h: () => ({}),
    ls: { get: (k, d) => (k in L ? L[k] : d), set: (k, v) => { L[k] = v; } },
    ask: (q) => { asked.push(q); return Promise.resolve(answer); },
    prefetch: { due: () => extra.plan || null, urls: URLS }, trip: { state: () => extra.trip || {}, fix: () => null }, lastPos: () => extra.pos || null };
  const nav = { onLine: online, serviceWorker: extra.sw ? { controller: {} } : undefined, getBattery: extra.batt ? () => Promise.resolve(extra.batt) : undefined };
  const ctx = vm.createContext({ window: { AK: B, caches }, caches, navigator: nav, Math, Promise, Date, Object, Array, isFinite, JSON, String, Number });
  ctx.window.window = ctx.window;
  vm.runInContext(SRC('v4/offline.js'), ctx);
  return { O: B.offline, L, store, asked };
}
const A1 = { t: Date.now() - 2 * DAY, n: 4, lay: 'sat', s: 34.6, w: 32.3, nn: 34.75, e: 32.5, name: 'Πάφος' };
const A2 = { t: Date.now() - 40 * DAY, n: 4, lay: 'sat', s: 35.0, w: 33.9, nn: 35.1, e: 34.05 };

test('offline-areas: tile URL → area (ArcGIS z/y/x, OSM/OpenSeaMap z/x/y, WMS bbox in metres)', () => {
  const { O } = load();
  const b = J(O._tileBox(sat(34.7, 32.4, 12)));
  assert.ok(b[0] <= 34.7 && b[2] >= 34.7 && b[1] <= 32.4 && b[3] >= 32.4, JSON.stringify(b));
  const c = J(O._tileBox(sea(34.7, 32.4, 12))); assert.deepEqual(c, b);
  const w = J(O._tileBox('https://ows.emodnet-bathymetry.eu/wms?service=WMS&request=GetMap&layers=emodnet:contours&bbox=3600000,4100000,3620000,4120000&width=512'));
  assert.ok(w[0] > 34.5 && w[0] < 35 && w[1] > 32.3 && w[1] < 32.4, JSON.stringify(w));
  assert.equal(O._tileBox('https://example.com/a.json'), null);
});

test('offline-areas: delete one area keeps tiles shared with another area', async () => {
  const shared = sat(34.7, 33.2, 6) /* χαμηλό ζουμ: καλύπτει και τις δύο */, only1 = sat(34.7, 32.4, 13), only2 = sat(35.05, 34.0, 13);
  const { O, L, store } = load({ ls: { 'alkyon-offl': [A1, A2] }, tiles: [shared, only1, only2] });
  const n = await O.remove([1]);
  assert.equal(n, 1); assert.ok(store.has(shared) && store.has(only1) && !store.has(only2));
  assert.deepEqual(J(L['alkyon-offl']).map(r => r.name || ''), ['Πάφος']);
});

test('offline-areas: space limit (default 500 MB) — asks before a download that goes over, never deletes', async () => {
  const tiles = Array.from({ length: 30 }, (_, i) => sat(34.7, 32.4 + i * 0.03, 15));
  let x = load({ tiles, size: 20 * 1048576 }); /* 30 × 20 MB = 600 MB ήδη */
  assert.equal(x.O.cap(), 500);
  assert.equal(await x.O.capCheck(10), true); assert.equal(x.asked.length, 1); assert.match(x.asked[0], /πάνω από το όριο των 500 MB/);
  assert.equal(x.store.size, 30, 'nothing deleted by itself');
  x = load({ tiles, size: 20 * 1048576, answer: false }); assert.equal(await x.O.capCheck(10), false);
  x = load({ tiles: tiles.slice(0, 2), size: 20480 }); assert.equal(await x.O.capCheck(100), true); assert.equal(x.asked.length, 0, 'under the limit: no question');
  assert.equal(load({ ls: { 'alkyon-offl-cap': 1000 } }).O.cap(), 1000);
});

test('offline-areas: pre-departure check — all present', async () => {
  const now = Date.now();
  const { O } = load({ ls: { 'alkyon-offl': [A1], 'alkyon-v4-planfc': { t: now - 3600e3, lat: 34.7, lon: 32.4, fc: FC24() } }, tiles: URLS(34.7, 32.4),
    extra: { pos: { lat: 34.7, lon: 32.4 }, shallow: { ['/__sh/' + Math.floor(32.4 / 0.25) + '_' + Math.floor(34.7 / 0.25)]: 1 }, sw: true, trip: { phone: '99', name: 'Μαρία' }, batt: { level: 0.8, charging: false } } });
  const R = J(await O.precheck());
  assert.deepEqual(R.rows.map(r => [r.k, r.lv]), [['map', 'ok'], ['fc', 'ok'], ['depth', 'ok'], ['rules', 'ok'], ['contact', 'ok'], ['batt', 'ok']]);
  assert.match(R.rows[4].txt, /Μαρία/); assert.match(R.rows[5].txt, /80%/);
  assert.equal(O._missing(R), false);
});

test('offline-areas: pre-departure check — missing/old things are flagged, «download what is missing» offered', async () => {
  const { O } = load({ ls: { 'alkyon-offl': [A2], 'alkyon-v4-planfc': { t: Date.now() - 3 * DAY, lat: 35.05, lon: 34.0 } }, tiles: URLS(35.05, 34.0),
    extra: { plan: { date: '2026-12-04', lat: 35.05, lon: 34.0, name: 'Πρωταράς' }, batt: { level: 0.15, charging: false } } });
  const R = J(await O.precheck());
  const lv = Object.fromEntries(R.rows.map(r => [r.k, r.lv]));
  assert.deepEqual(lv, { map: 'warn', fc: 'warn', depth: 'warn', rules: 'warn', contact: 'warn', batt: 'bad' });
  assert.match(R.rows[0].txt, /παλιός/); assert.equal(R.p.name, 'Πρωταράς');
  assert.equal(O._missing(R), true);
  /* χωρίς χάρτη και χωρίς μπαταρία από το κινητό */
  const R2 = J(await load({ extra: { pos: { lat: 36, lon: 25 } } }).O.precheck());
  assert.equal(R2.rows.find(r => r.k === 'map').lv, 'bad'); assert.equal(R2.rows.find(r => r.k === 'batt').lv, 'off');
});

test('m-precheck: ίδια κρίση με τον Έλεγχο συστήματος — ανεπαλήθευτα «!» με αιτία, ποτέ ✓ και ποτέ «όχι για αυτή την περιοχή»', async () => {
  const pos = { lat: 34.7, lon: 32.4 }, pfc = fc => ({ t: Date.now() - 3600e3, lat: 34.7, lon: 32.4, fc }), full = URLS(34.7, 32.4), row = async (o, prof) => { const R = J(await load(Object.assign({ extra: { pos } }, o)).O.precheck(prof)); return ['map', 'fc'].map(k => R.rows.find(r => r.k === k)); };
  let [m, f] = await row({ tiles: full }); assert.equal(m.lv, 'warn'); assert.match(m.txt, /^Ο χάρτης δεν επαληθεύτηκε \(βρέθηκαν κομμάτια/); assert.equal(f.lv, 'warn'); assert.match(f.txt, /^Η πρόγνωση δεν επαληθεύτηκε/); /* η αποθήκη πρόγνωσης δεν διαβάζεται σε αυτό το περιβάλλον */
  [m, f] = await row({ ls: { 'alkyon-offl': [A1], 'alkyon-v4-planfc': pfc(FC24([23])) }, tiles: [sat(34.7, 32.4, 12)] }); assert.equal(m.lv, 'warn'); assert.match(m.txt, /βρέθηκαν 1 από \d+ κομμάτια/); assert.equal(f.lv, 'warn'); assert.match(f.txt, /^Λείπουν ώρες από την πρόγνωση της μέρας/);
  [m] = await row({ ls: { 'alkyon-offl': [A1] } }); assert.equal(m.lv, 'bad'); assert.match(m.txt, /όχι για αυτή την περιοχή/);
  /* χαλασμένη ώρα ή θέση (NaN): ποτέ ✓ και στους δύο ελέγχους (κριτική ChatGPT) */
  for (const bad of [{ lon: undefined }, { lat: undefined }, { lat: 'x' }, { t: 'bad' }, { t: undefined }, { t: NaN }, { t: Date.now() + 30 * DAY }]) { const o = { ls: { 'alkyon-offl': [A1], 'alkyon-v4-planfc': Object.assign(pfc(FC24()), bad) }, tiles: full }; [m, f] = await row(o); assert.equal(m.lv, 'ok'); assert.equal(f.lv, 'warn', JSON.stringify(bad)); assert.match(f.txt, /^Η πρόγνωση δεν επαληθεύτηκε/); assert.equal(J(await load(Object.assign({ extra: { pos } }, o)).O.ready()).lv, 'off'); }
  for (const t of ['bad', undefined, NaN, Date.now() + 30 * DAY]) { const o = { ls: { 'alkyon-offl': [Object.assign({}, A1, { t })], 'alkyon-v4-planfc': pfc(FC24()) }, tiles: full }; [m, f] = await row(o); assert.equal(m.lv, 'warn'); assert.match(m.txt, /^Ο χάρτης δεν επαληθεύτηκε/); assert.equal(J(await load(Object.assign({ extra: { pos } }, o)).O.ready()).lv, 'off'); }
  { const t = Date.now() + 600e3; [m, f] = await row({ ls: { 'alkyon-offl': [Object.assign({}, A1, { t })], 'alkyon-v4-planfc': Object.assign(pfc(FC24()), { t }) }, tiles: full }); assert.deepEqual([m.lv, f.lv], ['ok', 'ok']); } /* μικρή απόκλιση ρολογιού */
  [m, f] = await row({ ls: { 'alkyon-offl': [A1], 'alkyon-v4-planfc': pfc(FC24()) }, tiles: full }, 'lake'); assert.deepEqual([m.lv, f.lv], ['ok', 'ok']);
});
test('offline-areas: wired in Map › Layers, map download (limit), checklist, trip start, plan name; ΕΛ/EN help', () => {
  const m = SRC('v4/map-view.js'), sm = SRC('v4/smart.js'), tr = SRC('v4/trip.js'), pf = SRC('v4/prefetch.js'), ix = SRC('v4/index.html'), sw = SRC('v4/sw.js'), hp = SRC('v4/help.js');
  assert.match(m, /\(B\.offline\?B\.offline\.capCheck\(list\.length\):Promise\.resolve\(true\)\)\.then\(function\(go\)\{ if\(!go\) return;/);
  assert.match(m, /onclick:function\(\)\{ B\.offline\.open\(\); \}/);
  assert.match(sm, /if\(B\.offline\) wrap\.append\(B\.offline\.precheckCard\(\)\);/);
  assert.match(tr, /pcLink=B\.offline\?B\.offline\.precheckLink\(function\(\)\{ return tProf; \},\{compact:true\}\):null/); /* m-tripstart β2 (δηλωμένη αλλαγή test): μία γραμμή μέσα στην κάρτα ασφάλειας */
  assert.match(tr, /\(itx\|\|info\)\.append\(pcLink\)/);
  assert.match(pf, /plan:key,name:pl\.name\|\|'',/);
  assert.match(ix, /<script src="offline\.js"><\/script>/); assert.match(sw, /'offline\.js', /);
  assert.match(hp, /Χάρτες offline: Χάρτης › Στρώσεις/); assert.match(hp, /Offline maps: Map › Layers/);
});
