/* B3 (1.14.118): ναυάγια (EMODnet/UKHO) ως δομή βυθού και στρώση «Βιότοπος βυθού» (ΤΑΘΕ Κύπρου + EUSeaMap 2025).
   - τα αρχεία ναυαγίων περνούν το φίλτρο που εγκρίθηκε (ναυάγιο, κάτω από το νερό, βάθος ≤ 300 m, χωρίς πολεμικά/προστατευόμενα)
   - ο AlkyonScore και ο βαθμός τόπου δεν διαβάζουν τα νέα στρώματα· στα Καλύτερα σημεία μετράει μόνο το ναυάγιο, μόνο με σκάφος (έγκριση Dinos 1/12 20:55) */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('ναυάγια: ευρετήριο και κομμάτια 10° με σωστό σχήμα και φίλτρο', () => {
  const idx = JSON.parse(rd('seabed/wr_index.json'));
  assert.ok(idx.n > 1000, 'αρκετά ναυάγια'); assert.ok(idx.tiles.includes('30_30'), 'κομμάτι Κύπρου');
  let n = 0;
  for (const k of idx.tiles) {
    const j = JSON.parse(rd('seabed/wr_' + k + '.json')); assert.equal(j.v, 1);
    const [la0, lo0] = k.split('_').map(Number);
    for (const w of j.w) { n++;
      assert.equal(w.length, 7); assert.ok(w[0] >= la0 && w[0] < la0 + 10 && w[1] >= lo0 && w[1] < lo0 + 10, k + ' ' + w);
      assert.ok(w[2] === null || (w[2] > 0 && w[2] <= 300), 'βάθος ' + w); assert.ok(w[3] === null || w[3] > 0);   /* wrecks-unified: άγνωστο βάθος = null */
      assert.ok(!/\b(HMS|USS|HMAS)\b|submarine|destroyer|gunboat|warship|war grave/i.test(w[4] + ' ' + w[5]), 'πολεμικό: ' + w); }
  }
  assert.equal(n, idx.n);
});

function wrecks() {
  const ctx = { window: { AK: { h: () => ({}), T: (a) => a, on: () => {} }, addEventListener: () => {} }, document: { body: { classList: { contains: () => false } } }, setTimeout: () => 0, clearTimeout: () => {}, MutationObserver: function () { this.observe = () => {}; }, fetch: () => Promise.reject(new Error('offline')), console };
  ctx.window.window = ctx.window; vm.createContext(ctx); vm.runInContext(rd('v4/wrecks.js'), ctx); return ctx.window.AK.wrecks;
}
test('wrecks.js: κοντινά ναυάγια από τα φορτωμένα κομμάτια, το κοντινότερο πρώτο· χωρίς δίκτυο κενό, χωρίς σφάλμα', async () => {
  const W = wrecks(); const j = JSON.parse(rd('seabed/wr_30_30.json')); W._put('30_30', j.w);
  const z = W.nearSync(34.8977, 33.65735, 1);           /* Ζηνοβία, Λάρνακα */
  assert.ok(z.length >= 1 && z[0].name === 'ZENOBIA' && z[0].km < 0.01, JSON.stringify(z[0]));
  assert.ok(z.every((x, i) => i === 0 || x.km >= z[i - 1].km));
  assert.equal(W.nearSync(34.0, 31.0, 1).length, 0);
  await W.load(10, 10, 5);                               /* χωρίς δίκτυο: τίποτα, χωρίς εξαίρεση */
  assert.equal(W.nearSync(10, 10, 5).length, 0);
});

test('ο AlkyonScore, ο πυρήνας βαθμού και ο βαθμός τόπου δεν διαβάζουν ναυάγια ή βιότοπο', () => {
  for (const f of ['score-core.js', 'score-config.js', 'forecast.js', 'personal.js', 'v4/species-spots.js', 'safety-job.mjs', 'watch-index.ts'])
    assert.ok(!/B\.wrecks|B\.habitat|AK\.wrecks|AK\.habitat|seabed\/wr_/.test(rd(f)), f);
  const bs = rd('v4/bestspot.js');
  assert.ok(!/habitat/.test(bs), 'τα Καλύτερα σημεία δεν διαβάζουν τον βιότοπο');
  const shore = bs.slice(bs.indexOf('function shoreScore('), bs.indexOf('function score('));
  assert.ok(!/wreck/i.test(shore), 'η ακτή δεν αλλάζει');
  const b0 = bs.indexOf('function scoreCore(') >= 0 ? bs.indexOf('function scoreCore(') : bs.indexOf('function score('), boat = bs.slice(b0, bs.indexOf('function techMatch('));
  assert.ok(boat.includes("B.wrecks.nearSync(p.la,p.lo,1)") && boat.includes('w.d<=TP.d[2]') && boat.includes('part=10*TP.sl'), 'ναυάγιο ≤ 1 km, βάθος της τεχνικής, ίδιο βάρος με την κλίση');
});

test('αποδόσεις (attribution) ΕΛ/EN και «όχι για ναυσιπλοΐα»', () => {
  const w = rd('v4/wrecks.js'), h = rd('v4/habitat.js');
  assert.ok(w.includes('Open Government Licence v3.0') && w.includes('Not for navigation') && w.includes('Όχι για ναυσιπλοΐα'));
  assert.ok(h.includes('CC-BY 4.0') && h.includes('Department of Fisheries and Marine Research') && h.includes('Model, not a survey'));
  assert.ok(rd('privacy.html').includes('EMODnet'));
});
