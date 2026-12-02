/* worldwide (1.14.118, audit §2.4 και §2.8): χώρα από τη θέση για όλο τον κόσμο (v4/country.js + country.bin, χωρίς internet)
   και μονάδες καιρού με αρχική προεπιλογή από τη χώρα (units.js). Τρέχουν τα πραγματικά αρχεία σε vm. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';

function country() {
  const ctx = { window: {}, console };
  vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(ROOT, 'v4/country.js'), 'utf8'), ctx);
  const b = fs.readFileSync(path.join(ROOT, 'v4/country.bin'));
  ctx.window.AlkyonCountry._parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  return ctx.window.AlkyonCountry;
}

test('country.bin: χώρα από τη θέση, και στη θάλασσα κοντά στην ακτή', () => {
  const C = country();
  assert.equal(C.ready(), true);
  const P = { pt: [[38.69, -9.3], [36.95, -7.9]], us: [[25.76, -80.13], [27.6, -82.8], [21.3, -157.9]], au: [[-33.85, 151.3], [-31.95, 115.7]],
    mt: [[35.95, 14.6]], hr: [[43.5, 16.4]], fr: [[43.3, 5.3], [43.68, 7.3]], es: [[41.3, 2.3]], it: [[40.8, 14.2]], si: [[45.53, 13.55]], gb: [[51.1, 1.4]],
    nz: [[-36.8, 174.8]], tr: [[36.6, 30.6]] };
  for (const [c, pts] of Object.entries(P)) for (const p of pts) assert.equal(C.at(p[0], p[1]), c, c + ' ' + p);
});

test('country.bin: ανοιχτή θάλασσα (πάνω από ~200 ν.μ.) → κενό, όχι χώρα', () => {
  const C = country();
  assert.equal(C.at(30, -40), '');      /* μέσος Ατλαντικός */
  assert.equal(C.at(-40, -120), '');    /* νότιος Ειρηνικός */
});

test('country.bin: άκυρη θέση → null· μήκος εκτός ±180 τυλίγεται', () => {
  const C = country();
  assert.equal(C.at(null, 10), null);
  assert.equal(C.at(NaN, 10), null);
  assert.equal(C.at(38.69, -9.3 + 360), 'pt');
});

function units(stored) {
  const store = Object.assign({}, stored || {}), ev = [];
  const ctx = { window: { dispatchEvent: e => ev.push(e.type) }, Event: function (t) { this.type = t; }, console,
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } } };
  vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(ROOT, 'units.js'), 'utf8'), ctx);
  return { U: ctx.window.AlkyonUnits, store, ev };
}
const plain = o => JSON.parse(JSON.stringify(o));

test('μονάδες καιρού: Κύπρος/Ελλάδα/άλλες χώρες όπως πριν (Bft, °C, hPa, m, km)', () => {
  const D = { wind: 'bft', temp: 'c', press: 'hpa', wave: 'm', depth: 'm', dist: 'km', coord: 'dm' };
  for (const c of ['', 'cy', 'gr', 'xx', 'it', 'au']) { const { U } = units(); U.country(c); assert.deepEqual(plain(U.cfg), D, c); }
});

test('μονάδες καιρού: ΗΠΑ mph/°F/inHg/ft/mi, Ηνωμένο Βασίλειο mph/mi, Λιβερία μόνο °F', () => {
  let { U, ev } = units(); assert.equal(U.country('us'), true);
  assert.deepEqual(plain(U.cfg), { wind: 'mph', temp: 'f', press: 'inhg', wave: 'ft', depth: 'ft', dist: 'mi', coord: 'dm' });
  assert.ok(ev.includes('alkyon-units'));
  ({ U } = units()); U.country('gb'); assert.deepEqual([U.cfg.wind, U.cfg.temp, U.cfg.wave, U.cfg.dist], ['mph', 'c', 'm', 'mi']);
  ({ U } = units()); U.country('lr'); assert.deepEqual([U.cfg.wind, U.cfg.temp], ['bft', 'f']);
  ({ U } = units()); U.country('pr'); assert.equal(U.cfg.temp, 'f');
});

test('μονάδες καιρού: ό,τι διάλεξε ο χρήστης κρατιέται πάντα, ακόμη κι αν αλλάξει χώρα', () => {
  const { U, store } = units(); U.country('us'); U.set('temp', 'c');
  assert.deepEqual(JSON.parse(store['alkyon-units']), { temp: 'c' });     /* αποθηκεύεται μόνο η δική του επιλογή */
  assert.equal(U.cfg.temp, 'c'); assert.equal(U.cfg.wind, 'mph');
  U.country('cy'); assert.equal(U.cfg.temp, 'c'); assert.equal(U.cfg.wind, 'bft');
  U.country('us'); assert.equal(U.cfg.temp, 'c'); assert.equal(U.cfg.depth, 'ft');
  U.set('temp', 'x'); assert.equal(U.cfg.temp, 'c');                       /* άκυρη τιμή δεν γράφεται */
});

test('μονάδες καιρού: παλιός χρήστης με πλήρες alkyon-units κρατά όλες τις μονάδες του', () => {
  const old = { wind: 'kn', temp: 'c', press: 'hpa', wave: 'm', depth: 'fa', dist: 'nm', coord: 'dd' };
  const { U } = units({ 'alkyon-units': JSON.stringify(old) }); U.country('us');
  assert.deepEqual(plain(U.cfg), old);
  assert.equal(U.country('us'), false);                                    /* ίδια χώρα: καμία αλλαγή */
});
