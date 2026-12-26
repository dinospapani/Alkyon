// m-map-overlap (Μ5.38, Dinos 26/12/2026 13:45): σταθμοί με ώρα μέτρησης σε άλλη ώρα, πυξίδα κάτω από την πάνω κάρτα, ετικέτα πινέζας έξω από κουμπιά
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const R = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const W = R('windmap.js'), M = R('v4/map-view.js'), O = R('orient.js');
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return s.slice(i, j); };

test('σταθμοί: «άλλη ώρα» από την 1 ώρα και πάνω, ως προς την αρχή της τωρινής ώρας· εικόνα ραντάρ ως προς το ακριβές τώρα', () => {
  const f = new Function('ST_HR', cut(W, 'function stAwayAt(', '\nfunction stAway()') + 'return stAwayAt;')(3600000), H = 3600000, n0 = 500000 * H, now = n0 + 24 * 60000;
  assert.equal(f(n0, false, now), false); assert.equal(f(n0 + H, false, now), true); assert.equal(f(n0 - H, false, now), true); assert.equal(f(n0 + 29 * H, false, now), true);
  assert.equal(f(now - 10 * 60000, true, now), false, 'ραντάρ πριν από 10′'); assert.equal(f(now - 70 * 60000, true, now), true);
  for (const x of [null, undefined, NaN]) assert.equal(f(x, false, now), false);
});
test('σταθμοί: «σήμερα ΩΩ:ΛΛ» / «χθες ΩΩ:ΛΛ», ποτέ σκέτη ώρα', () => {
  const src = cut(W, 'function stWhen(', '/* ως 3 ωρών'), g = l => new Function('T', src + 'return stWhen;')((a, b) => l === 'en' ? b : a), now = new Date(2026, 11, 27, 0, 40).getTime();
  assert.equal(g('el')(new Date(2026, 11, 27, 0, 20).getTime(), now), 'σήμερα 00:20'); assert.equal(g('el')(new Date(2026, 11, 26, 23, 50).getTime(), now), 'χθες 23:50');
  assert.equal(g('en')(new Date(2026, 11, 26, 23, 50).getTime(), now), 'yesterday 23:50'); assert.equal(g('en')(new Date(2026, 11, 27, 0, 5).getTime(), now), 'today 00:05'); assert.equal(g('el')('x', now), '');
});
test('σταθμοί: κάτω από ζώνες (400), πάνω από άνεμο (360)· οι τιμές του ανέμου δεν αλλάζουν', () => {
  const z = +/createPane\('wstPane'\); p\.style\.zIndex='(\d+)'/.exec(W)[1]; assert.ok(z > 360 && z < 400); assert.match(W, /pane:stPane\(\)/);
});
test('πινέζα: δεξιά → αριστερά → πάνω → κάτω → μόνο κύκλος· ποτέ έξω από την οθόνη ή πάνω σε εμπόδιο', () => {
  const p = new Function(cut(M, 'function fcpPick(', '\nfunction fcpFit()') + 'return fcpPick;')(), w = 120, h = 24, q = (x, y, o) => p(x, y, w, h, 390, 4, 840, o || []);
  assert.deepEqual(q(100, 400), [21, -12]); assert.deepEqual(q(320, 400), [-141, -12], 'κόβεται δεξιά → αριστερά');
  assert.deepEqual(q(195, 400, [{ left: 230, right: 300, top: 380, bottom: 420 }]), [-141, -12]);
  assert.deepEqual(q(195, 400, [{ left: 230, right: 300, top: 390, bottom: 420 }, { left: 60, right: 160, top: 390, bottom: 420 }]), [-60, -46]);
  assert.deepEqual(q(195, 30, [{ left: 230, right: 300, top: 0, bottom: 45 }, { left: 60, right: 160, top: 0, bottom: 45 }]), [-60, 22], 'πάνω δεν χωρά → κάτω');
  assert.equal(q(195, 30, [{ left: 0, right: 390, top: 0, bottom: 90 }]), null, 'πουθενά → μόνο ο κύκλος');
  const obs = [{ left: 324, right: 374, top: 240, bottom: 290 }, { left: 0, right: 390, top: 0, bottom: 230 }];
  for (let x = 0; x <= 390; x += 13) for (let y = 0; y <= 844; y += 17) { const r = q(x, y, obs); if (!r) continue; const l = x + r[0], t = y + r[1]; assert.ok(l >= 4 && l + w <= 386 && t >= 4 && t + h <= 840); for (const o of obs) assert.ok(!(l < o.right && l + w > o.left && t < o.bottom && t + h > o.top)); }
});
test('πυξίδα: μετρά την πάνω κάρτα και ξαναμπαίνει στη θέση της όταν αλλάζει το ύψος', () => {
  assert.match(cut(O, 'function updN()', "window.addEventListener('resize'"), /querySelector\('\.wxtop'\)/); assert.match(R('v4/wxtop.js'), /function posVar\(\)\{[^\n]*AlkyonOrient\.pos\(\)/);
});
