// score-gate (Στάδια Ι + Λ, 2026.12-2): ο νέος Δείκτης = ΜΟΝΟ ψάρια, πύλη θάλασσας χωριστά, παλιός βαθμός κρυφά.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadNew, fakeMeteo } from './score-load.mjs';

const SM = { f: 0.5, rise: 400, set: 1000, maj: [600], min: [900] };
const SQUID = { n: 'Καλαμάρι', l: 'Loligo vulgaris', sst: [13, 20] };
const W = (o) => Object.assign({ sst: 18, rain: 0, pres: 1015, ptrend: 'stable', cloud: 'part', temp: 20, wind: 8, wave: 0.4, month: 11 }, o);

test('Δείκτης μόνο ψάρια: άνεμος / κύμα / ριπές / καταιγίδα δεν αλλάζουν τον αριθμό (χωρίς είδος)', () => {
  const { AS } = loadNew();
  for (const hr of [5, 9, 13, 17, 22]) {
    const a = AS.hour2(SM, hr, W({}), { prof: 'boat' }), b = AS.hour2(SM, hr, W({ wind: 30, wave: 2.5, gust: 45 }), { prof: 'boat' });
    assert.equal(a, b, 'ώρα ' + hr);
    assert.ok(a >= 2 && a <= 98);
  }
});

test('ουδέτερες συνθήκες χωρίς είδος: 50 + μόνο φως/σύννεφα· solunar = 0 (υπόθεση, όχι πόντοι)', () => {
  const { AS } = loadNew();
  const noon = AS.explain2(SM, 13, W({ cloud: 'clear' }), { prof: 'boat' });
  assert.ok(noon.reasons.every(r => r.k !== 'solunarMajor' && r.k !== 'solunarMinor'));
  const maj = AS.explain2(SM, 9, W({}), { prof: 'boat' }), noMaj = AS.explain2(Object.assign({}, SM, { maj: [], min: [] }), 9, W({}), { prof: 'boat' });
  assert.equal(maj.score, noMaj.score, 'η περίοδος solunar δεν δίνει πόντους');
  assert.ok(maj.hyp.includes('solunarMajor'), 'αποθηκεύεται ως υπόθεση');
});

test('ομάδες με όριο ±12 και μαλακή συμπίεση (tanh): όλα μέσα στο 2–98', () => {
  const { AS, ctx } = loadNew(); const C = ctx.self.AlkyonScoreConfig2;
  for (let hr = 0; hr < 24; hr++) for (const w of [W({}), W({ sst: 30, ptrend: 'fast', rain: 90, rain48: 40, stormAgo: true, sstD48: -3 }), W({ sst: 16, cloud: 'over' })]) {
    const e = AS.explain2(SM, hr, w, { sp: SQUID, prof: 'shore', lights: true });
    e.groups.forEach(gk => assert.ok(Math.abs(gk.d) <= C.groupCap + 1e-9, gk.k));
    assert.equal(e.score, Math.round(C.base + C.squash.amp * Math.tanh(e.raw / C.squash.scale)));
    assert.ok(e.score >= 2 && e.score <= 98);
  }
});

test('καλαμάρι: δύση > μεσημέρι· δυνατός άνεμος < ήπιος· πανσέληνος με φώτα < χωρίς φώτα', () => {
  const { AS } = loadNew(), sp = SQUID;
  const dusk = AS.hour2(SM, 16, W({}), { sp, prof: 'shore' }), noon = AS.hour2(SM, 12, W({}), { sp, prof: 'shore' });
  assert.ok(dusk > noon, `δύση ${dusk} > μεσημέρι ${noon}`);
  assert.ok(AS.hour2(SM, 16, W({ wind: 20 }), { sp, prof: 'shore' }) < AS.hour2(SM, 16, W({ wind: 5 }), { sp, prof: 'shore' }));
  const night = { sp, prof: 'boat' };
  assert.ok(AS.hour2(SM, 22, W({ cloud: 'clear' }), Object.assign({ lights: true }, night)) < AS.hour2(SM, 22, W({ cloud: 'clear' }), night));
});

test('κλειστή περίοδος / απαγόρευση: ξιφίας στην Κύπρο, τόνος στην Ελλάδα', () => {
  const { AS } = loadNew();
  assert.ok(AS.closedFor({ l: 'Xiphias gladius', n: 'Ξιφίας' }, 'cy'));
  assert.ok(AS.closedFor({ l: 'Thunnus thynnus', n: 'Τόνος' }, 'gr'));
  assert.ok(!AS.closedFor({ l: 'Dentex dentex', n: 'Συναγρίδα' }, 'cy'));
});

test('πρόγνωση: score = bite = νέος Δείκτης, scoreOld = παλιός, πύλη gate· οι ώρες ⛔ δεν είναι υποψήφιες για την καλύτερη ώρα', async () => {
  const U = loadNew({ now: '2026-11-09T04:00:00Z', storage: { 'alkyon-fprof': 'boat' } });
  const fc = await U.PF.getForecast(34.66, 33.04, fakeMeteo(901), { days: 4 });
  let n = 0;
  fc.days.forEach(d => { d.hours.forEach(h => { n++; assert.equal(h.score, h.bite); assert.ok(typeof h.scoreOld === 'number'); assert.ok(['ok', 'no'].includes(h.gate)); assert.equal(h.gate === 'ok', h.safe); });
    if (d.win) for (let hr = d.win.s; hr <= d.win.e; hr++) assert.equal(d.hours.find(h => h.hr === hr).gate, 'ok'); });
  assert.ok(n > 60);
  const R = U.PF.scoreRows(fc, 34.66, 33.04); assert.equal(R.cfg, '2026.12-3'); /* ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ (m-good 1.14.287): νέα έκδοση config για τα όρια από εκατοστημόρια· τα βάρη ίδια */ assert.equal(R.cfgOld, '2026.12-1'); assert.equal(R.h[0].length, 8, '+ παλιός βαθμός + πύλη');
});
