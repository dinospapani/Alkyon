// m-dam-fc (Λ1, Dinos 27/12/2026 22:29 «Ναι»): Πρόγνωση σε φράγμα = Λίμνη από όχθη, χωρίς κύμα θάλασσας, ώρες μέσα στο ωράριο
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const R = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const C = R('v4/core.js'), F = R('v4/forecast-view.js'), M = R('v4/map-view.js');
const tab = (s, n) => { const i = s.indexOf('var ' + n + '=['); return new Function(s.slice(i, s.indexOf('];', i) + 2) + 'return ' + n + ';')(); };
const mk = () => { const i = C.indexOf('var cyDay='), j = C.indexOf('/* κείμενο ωρών για σήμερα'), B = {}; const c = { B, pad: n => String(n).padStart(2, '0'), Math, Date, Number, Object, String, parseInt }; vm.createContext(c); vm.runInContext(C.slice(i, j), c); return B; };

test('ο πίνακας του core είναι ίδιος με του χάρτη (όνομα, θέση, κατάσταση)', () => {
  assert.deepEqual(tab(C, 'DAMP'), tab(M, 'DAMS').map(d => d.slice(0, 5)));
});
test('⚠ θαλασσινό σημείο κοντά σε φράγμα ΔΕΝ γίνεται ποτέ φράγμα· το GPS και το λιμάνι ποτέ', () => {
  const B = mk();
  assert.equal(B.damPl({ id: 'a', name: 'Ασπρόκρεμμος', lat: 34.7259, lon: 32.5543 })[1], 'Asprokremmos');
  assert.equal(B.damPl({ id: 'a', name: 'Asprokremmos', lat: 34.74, lon: 32.56 })[1], 'Asprokremmos', 'με το όνομα ως 2,5 km');
  for (const p of [[35.165, 32.565], [35.06, 32.487], [34.86, 32.378], [35.13, 32.527], [34.70, 33.10], [34.66, 32.99]]) assert.equal(B.damPl({ id: 'x', name: 'Σημείο πρόγνωσης', kind: 'fcpoint', lat: p[0], lon: p[1] }), null, p.join());
  assert.equal(B.damPl({ id: 'gps', gps: true, lat: 34.7278, lon: 32.9178 }), null); assert.equal(B.damPl({ id: 'l', kind: 'port', lat: 34.7278, lon: 32.9178 }), null); assert.equal(B.damPl(null), null);
});
test('Άχνα κλειστή 1/1–30/6, κλειστό φράγμα πάντα, έτος χωρίς όρους = έλεγξε', () => {
  const B = mk(), a = B.damPl({ id: 'a', lat: 35.055321, lon: 33.814307 }), k = B.damPl({ id: 'k', lat: 34.7278, lon: 32.9178 }), x = B.damPl({ id: 'x', lat: 35.0089, lon: 33.0372 });
  assert.equal(B.damDay(a, '2026-12-31'), 'open'); assert.equal(B.damDay(a, '2027-01-01'), 'shut'); assert.equal(B.damDay(a, '2027-07-01'), 'open'); assert.equal(B.damDay(x, '2026-12-28'), 'shut'); assert.equal(B.damDay(k, '2028-02-01'), 'ask');
});
test('⚠ εμβέλεια: το Προφίλ, η έξοδος και οι έλεγχοι ασφαλείας της δεν αλλάζουν· μόνο η σελίδα της Πρόγνωσης', () => {
  assert.match(C, /function prof\(\)\{ return tripProf\(\)\|\|profTmp\|\|profBase\(\); \}/);
  assert.match(F, /function FP\(\)\{ return root&&DM\(st\.place\|\|current\(\)\)\?'lake':B\.prof\(\); \}/); assert.equal((F.match(/B\.prof\(\)/g) || []).length, 2);
  for (const f of ['v4/storm-trip.js', 'v4/sea-tools.js']) assert.doesNotMatch(R(f), /fc\.dam|damPl/);
  assert.match(R('v4/trip.js'), /isFinite\(\+p\.lat\)&&!\(B\.damPl&&B\.damPl\(p\)\)/);
});
test('αποθηκευμένη πρόγνωση παλιάς έκδοσης (κύμα θάλασσας) δεν δείχνεται σε φράγμα· σε φράγμα δεν φεύγει αίτημα κύματος', async () => {
  const g = n => { const i = F.indexOf('function ' + n + '('); return F.slice(i, F.indexOf('\n', i)); };
  const ok = new Function('DM', g('damOk') + 'return damOk;')(p => (p.d ? [1] : null)); assert.equal(ok({ fc: {} }, { d: 1 }), false); assert.equal(ok({ fc: { dam: 1 } }, { d: 1 }), true); assert.equal(ok({ fc: { dam: 1 } }, {}), false);
  let n = 0; const df = new Function('fetch', g('damFetch') + 'return damFetch;')(() => { n++; return 1; }); assert.deepEqual(await (await df('https://marine-api.x/v1')).json(), { hourly: { time: [] } }); assert.equal(n, 0); df('https://api.x'); assert.equal(n, 1);
});
