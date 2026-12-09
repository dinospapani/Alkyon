/* sect-b 1.14.227 (Πακέτο 4): μοντέλο ρίψης */
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm';
const ctx = { window: {}, Math }; vm.createContext(ctx); vm.runInContext(fs.readFileSync('v4/castsim.js', 'utf8'), ctx); const C = ctx.window.AlkyonCast;
const cal = { d: 100, w: 120, k: 'sinker' };
test('castsim: άπνοια = βαθμονόμηση (±1 m)', () => { const v = C.v0From(cal, 'sinker'); assert.ok(Math.abs(C.fly(120, 'sinker', v, null).x - 100) < 1); });
test('castsim: κόντρα < άπνοια < ούριος· πλάγιος → πλευρική μετατόπιση προς τη μεριά που φυσά', () => {
  const v = C.v0From(cal, 'sinker'), calm = C.fly(120, 'sinker', v, null).x, head = C.fly(120, 'sinker', v, C.windRel(15, 0, 0)).x, tail = C.fly(120, 'sinker', v, C.windRel(15, 180, 0)).x;
  assert.ok(head < calm && calm < tail, [head, calm, tail].join());
  const fromLeft = C.fly(120, 'sinker', v, C.windRel(15, 270, 0)); assert.ok(fromLeft.y > 1, 'άνεμος από αριστερά (Δ) σπρώχνει δεξιά'); assert.equal(C.windWord(270, 0), 'left'); assert.equal(C.windWord(0, 0), 'head'); assert.equal(C.windWord(180, 0), 'tail');
});
test('castsim: το ελαφρύ βάρος επηρεάζεται περισσότερο από τον άνεμο (ποσοστό)', () => {
  const w = C.windRel(15, 0, 0), l = C.v0For(cal, 40, 'sinker'), hv = C.v0For(cal, 150, 'sinker');
  const lr = 1 - C.fly(40, 'sinker', l, w).x / C.fly(40, 'sinker', l, null).x, hr = 1 - C.fly(150, 'sinker', hv, w).x / C.fly(150, 'sinker', hv, null).x; assert.ok(lr > hr, [lr, hr].join());
});
test('castsim: καλαμαριέρα βυθίζεται ~3 s/m· plug επιφάνειας χωρίς βύθιση', () => { assert.ok(Math.abs(C.sinkTime('egi', 6) - 18.2) < 0.5); assert.equal(C.sinkTime('popper', 6), null); });
test('section: προτάσεις βάρους ΜΟΝΟ μέσα στο εύρος του καλαμιού (ποτέ πάνω από το όριο)', () => {
  const s = fs.readFileSync('v4/section.js', 'utf8'); assert.match(s, /if\(o\.w>=a&&o\.w<=b&&/); assert.match(s, /if\(w>\+mm\[2\]\)\{ err\.textContent/);
  for (const f of ['score-core.js', 'forecast.js', 'personal.js', 'v4/bestspot.js']) assert.ok(!/AlkyonCast|castsim/.test(fs.readFileSync(f, 'utf8')), f);
});
