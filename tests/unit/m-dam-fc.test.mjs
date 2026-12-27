// m-dam-fc (Λ1, Dinos 27/12/2026 22:29 «Ναι»): Πρόγνωση σε φράγμα = Λίμνη από όχθη, χωρίς κύμα θάλασσας, ώρες μέσα στο ωράριο
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const R = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const C = R('v4/core.js'), F = R('v4/forecast-view.js'), M = R('v4/map-view.js');
const tab = (s, n) => { const i = s.indexOf('var ' + n + '=['); return new Function(s.slice(i, s.indexOf('];', i) + 2) + 'return ' + n + ';')(); };
const mk = () => { const i = C.indexOf('var cyDay='), j = C.indexOf('/* κείμενο ωρών για σήμερα'), B = {}; B.ls = { get: (k, d) => B._st && k in B._st ? B._st[k] : d }; const c = { B, pad: n => String(n).padStart(2, '0'), Math, Date, Number, Object, String, parseInt }; vm.createContext(c); vm.runInContext(C.slice(i, j), c); return B; };
const fnOf = (src, n) => { const i = src.indexOf('function ' + n + '('); assert.ok(i >= 0, n); let d = 0, j = src.indexOf('{', i); for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && --d === 0) break; } return src.slice(i, j + 1); };

test('ο πίνακας του core είναι ίδιος με του χάρτη (όνομα, θέση, κατάσταση)', () => {
  assert.deepEqual(tab(C, 'DAMP'), tab(M, 'DAMS').map(d => d.slice(0, 5)));
});
test('⚠ θαλασσινό σημείο κοντά σε φράγμα ΔΕΝ γίνεται ποτέ φράγμα· το GPS και το λιμάνι ποτέ', () => {
  const B = mk();
  assert.equal(B.damPl({ id: 'a', name: 'Ασπρόκρεμμος', lat: 34.7259, lon: 32.5543 })[1], 'Asprokremmos');
  for (const [n, a, o] of [['Pomos', 35.165, 32.565], ['Αργάκα', 35.06, 32.487], ['Αγία Μαρίνα', 35.13, 32.527], ['Asprokremmos', 34.74, 32.56]]) assert.equal(B.damPl({ id: 'x', name: n, kind: 'fcpoint', lat: a, lon: o }), null, 'ChatGPT P0: το όνομα δεν κάνει ποτέ φράγμα · ' + n);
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

/* σενάρια ChatGPT 27/12: κλείσιμο 17:46, η ώρα 17:00 είναι εν μέρει ανοιχτή */
function page(o = {}) {
  const B = mk(); B.damHours = () => ({ a: 356, b: 1066 }); B.damHM = t => String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); B.damDay = () => o.on || 'open'; B.hm = t => B.damHM(t); B.fcMiss = (q, f, n) => q.some(x => x.gust == null) || (n && q.length < n) ? { gust: true } : null; B.fcNear = q => { const x = q.filter(z => z.safe !== false && z.wind >= 14 * 0.8)[0]; return x ? { q: x } : null; }; B.limNearTxt = n => 'Άνεμος ' + n.q.wind + ' kn, κοντά στο όριό σου'; B.limMissWhat = () => 'ριπές';
  const h = (t, a, ...k) => ({ t, a: a || {}, k: k.flat() }), txt = x => x == null ? '' : typeof x === 'string' ? x : (x.a && x.a.text || '') + (x.k || []).map(txt).join(' ');
  const c = { B, T: a => a, h, hh: x => String(x).padStart(2, '0') + ':00', LIM: () => ({ wind: 14, gust: 24, wave: 0.9 }), U: { wind: v => v + ' kn', gust: v => v + ' kn' }, exitWx: () => null, st: {}, wvV: () => null, relWin: d => { d.win = { s: 15, e: 15 }; }, FP: () => 'lake', prof: () => 'lake', Math, Date, Infinity };
  vm.createContext(c); vm.runInContext(['overWhy', 'damGate', 'packBy', 'packTxt', 'exitDam'].map(n => fnOf(F, n)).join('\n'), c);
  const d = { date: '2026-12-28', rise: 400, set: 1000, hours: Array.from({ length: 24 }, (_, i) => Object.assign({ hr: i, wind: 5, gust: 8, code: 1, safe: true }, (o.hrs || {})[i])).filter(q => q.hr !== o.del) }, fc = { days: [d] };
  c.damGate(fc, [0, 0, 35, 33]); if (o.twice) { c.damGate(fc, [0, 0, 35, 33]); c.damGate(fc, [0, 0, 35, 33]); } const W = d.win || { s: 15, e: 15 };
  return { d, c, pk: c.packBy(d, W, fc), card: () => txt(c.exitDam(d, W, fc, false, { go: 15, back: { d, hr: 16 } }, (x, hr) => hr + ':00', (a, b, s) => h('div', null, a + ' ' + b + (s ? ' ' + s : '')))) };
}
test('⚠ η τελευταία, μισή ώρα (17:00 με κλείσιμο 17:46): δεν προτείνεται, αλλά ο καιρός της μετρά — ποτέ ψεύτικο «ως το κλείσιμο μέσα στα όριά σου»', () => {
  const ok = page(); assert.equal(ok.d.hours[17].safe, false); assert.equal(ok.d.hours[17]._damP, true); assert.equal(ok.d.hours[18]._damP, false); assert.equal(ok.pk, null); assert.match(ok.card(), /Ως το κλείσιμο ο καιρός είναι μέσα/);
  const w = page({ hrs: { 17: { wind: 30, safe: false } } }); assert.doesNotMatch(w.card(), /Ως το κλείσιμο/); assert.match(w.card(), /Από 17:00 εκτός ορίων σου \([^)]*30 kn/); assert.equal(w.pk.hr, 17); assert.equal(w.c.packTxt(w.pk), 'Φύγε πριν τις 17:00'); assert.doesNotMatch(w.pk.why, /ωραρίου/);
  const s = page({ hrs: { 17: { code: 95, safe: false } } }); assert.match(s.card(), /Από 17:00 εκτός ορίων σου \(καταιγίδα/);
  const m = page({ hrs: { 17: { gust: null } } }); assert.match(m.card(), /δεν ξέρουμε αν είναι μέσα/); assert.doesNotMatch(m.card(), /Ως το κλείσιμο/);
  assert.equal(page({ hrs: { 18: { wind: 40, safe: false } } }).pk, null, 'μετά το κλείσιμο δεν αφορά');
});
test('⚠ γύρος 2 ChatGPT: λείπει ολόκληρη η ώρα, κοντά στο όριο στη μισή ώρα, άγνωστο πριν από υπέρβαση, διπλή πύλη', () => {
  for (const del of [16, 17]) { const m = page({ del }); assert.match(m.card(), /δεν ξέρουμε αν είναι μέσα/); assert.doesNotMatch(m.card(), /Ως το κλείσιμο/); }
  const n = page({ hrs: { 17: { wind: 13 } } }); assert.match(n.card(), /Αν μείνεις: άνεμος 13 kn, κοντά στο όριό σου γύρω στις 17:00/);
  const b = page({ hrs: { 16: { gust: null }, 17: { wind: 30, safe: false } } }).card(); assert.match(b, /Από 17:00 εκτός ορίων σου/); assert.match(b, /Για τις ώρες πριν: ριπές, δεν ξέρουμε/);
  const hrs = Object.fromEntries(Array.from({ length: 24 }, (_, i) => [i, { _safe0: true }])), t = page({ twice: 1, hrs }); assert.equal(t.d.hours[17]._sf, true); assert.equal(t.pk, null); assert.equal(t.card(), page({ hrs }).card());
  assert.match(F, /q\._safe0!==undefined\?q\._safe0:q\.safe/); assert.match(R('forecast.js'), /timezone=auto/, 'οι ώρες έρχονται σε ώρα του τόπου, όχι της συσκευής');
});
test('κλειστό: καμία ώρα «ασφαλής» σε κανέναν καταναλωτή· άγνωστο: ποτέ «είναι ανοιχτό»', () => {
  const s = page({ on: 'shut' }); assert.ok(s.d.hours.every(q => q.safe === false && q.closed === true)); assert.equal(s.c.overWhy(s.d.hours[12]), 'κλειστό φράγμα'); assert.equal(s.d.win, null);
  const a = page({ on: 'ask' }); assert.match(a.card(), /Δεν ξέρουμε αν το φράγμα είναι ανοιχτό/); assert.doesNotMatch(a.card(), /Το φράγμα είναι ανοιχτό/);
  assert.match(F, /q\.good=!\(hh\?hh\.closed\|\|hh\._dam:fc\.dam\)&&/);
});
test('⚠ αποθηκευμένη πρόγνωση: φράγμα ποτέ σε έξοδο με σκάφος, παλιά χωρίς σημάδι ποτέ στην Αρχική', () => {
  const B = mk(); B._st = { 'alkyon-places': [{ id: 'd', lat: 34.7259, lon: 32.5543 }, { id: 's', name: 'Pomos', lat: 35.165, lon: 32.565 }] };
  assert.equal(B.damFcOk({ id: 'd', fc: {} }), false); assert.equal(B.damFcOk({ id: 'd', fc: { dam: 1 } }), true); assert.equal(B.damFcOk({ id: 'd', fc: { dam: 1 } }, 1), false); assert.equal(B.damFcOk({ id: 's', fc: { dam: 1 } }), false); assert.equal(B.damFcOk({ id: 's', fc: {} }, 1), true); assert.equal(B.damFcOk({ id: 'gps', fc: {} }, 1), true); assert.equal(B.damFcOk(null), false);
  assert.match(R('v4/trip.js'), /c7\.id===p\.id&&c7\.fc&&!c7\.fc\.dam\?/);
  const C7 = c => new Function('ls', 'B', 'fcPt', fnOf(R('v4/start-pick.js'), 'C7') + 'return C7;')({ get: () => c }, B, () => B._st['alkyon-places'][0]); let gated = 0; B.fcDamReady = () => { gated++; return true; }; const old = { id: 'd', fc: {} }, dm = { id: 'd', fc: { dam: 1 } }, sea = { id: 's', fc: {} };
  assert.equal(C7(old)('boat'), null); assert.equal(C7(dm)('boat'), null); assert.equal(C7(dm)('lake'), dm); assert.equal(gated, 1, 'και στην Αρχική περνά από το ωράριο'); assert.equal(C7(sea)('boat'), sea);
});
test('Ευκαιρίες: ούτε από τους τόπους ούτε από τα Σημεία· αίτημα και γραφήματα ξεχωρίζουν φράγμα από θάλασσα', () => {
  assert.equal((R('v4/opps.js').match(/!\(B\.damPl&&B\.damPl\((p|s)\)\)/g) || []).length, 2);
  const g = n => { const i = F.indexOf('function ' + n + '('); return F.slice(i, F.indexOf('\n', i)); }, same = new Function('DM', 'RE', 'rqLim', 'rqWf', g('rqSame') + 'return rqSame;')(p => p.dm ? [1] : null, 1, () => 1, () => true);
  assert.equal(same({ e: 1, la: 1, lo: 1, lm: 1, dm: true }, { lat: 1, lon: 1 }), false); assert.equal(same({ e: 1, la: 1, lo: 1, lm: 1, dm: true }, { lat: 1, lon: 1, dm: 1 }), true);
  assert.match(F, /c\.id!==p\.id\|\|!!c\.lk!==lk/);
});
test('ωράριο σε ώρα Κύπρου, χειμώνα και καλοκαίρι', () => {
  const B = {}; new Function('B', 'pad', C.match(/B\.damHM=[^\n]*/)[0])(B, String); assert.equal(B.damHM(Date.parse('2026-12-28T15:46:00Z')), '17:46'); assert.equal(B.damHM(Date.parse('2026-07-10T17:46:00Z')), '20:46');
});
