/* B7 (1.14.118): η θάλασσα «για σένα» από τις δικές σου αναφορές. Μόνο στο κινητό, με πλήθος δειγμάτων, χωρίς αλλαγή σε όρια/βαθμό. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
function mk() { const st = {}; const c = { window: { AK: { T: a => a, ls: { get: (k, d) => (k in st ? st[k] : d), set: (k, v) => { st[k] = JSON.parse(JSON.stringify(v)); } } } }, AbortSignal, console };
  c.window.window = c.window; vm.createContext(c); vm.runInContext(rd('v4/seacal.js'), c); return { S: c.window.AK.seaCal, st }; }
test('καταγραφή: αποθηκεύεται αμέσως, μετά προστίθενται κύμα/άνεμος του μοντέλου εκείνης της ώρας', async () => {
  const { S, st } = mk(); const urls = [];
  const F = u => { urls.push(u); return Promise.resolve({ ok: true, json: () => Promise.resolve(u.includes('marine') ? { current: { wave_height: 0.73 } } : { current: { wind_speed_10m: 14.4 } }) }); };
  const r = await S.record({ lat: 34.7512, lon: 32.4011 }, 2, F);
  assert.equal(r.w, 0.73); assert.equal(r.k, 14); assert.equal(r.s, 2); assert.equal(st['alkyon-seacal'].length, 1);
  assert.ok(urls.every(u => u.includes('latitude=34.751&longitude=32.401')), 'θέση στρογγυλεμένη, μόνο προς Open-Meteo');
  assert.equal(await S.record({ lat: 1, lon: 1 }, 7, F), null);
});
test('λίγα δείγματα → όχι συμπέρασμα, μόνο «χρειάζονται ακόμα»· αρκετά → διάμεσος ανά κατάσταση με πλήθος', () => {
  const { S } = mk();
  const few = [{ s: 0, w: 0.2 }, { s: 2, w: 0.8 }, { s: 2, w: 0.9 }];
  const a = S.summary(few); assert.equal(a.ready, false); assert.equal(a.need, 5); assert.match(S.text(a), /Χρειάζονται τουλάχιστον 8/);
  const many = few.concat([{ s: 0, w: 0.3 }, { s: 0, w: 0.25 }, { s: 1, w: 0.5 }, { s: 2, w: 1.0 }, { s: 3, w: 1.6 }, { s: 1, w: null }]);
  const b = S.summary(many); assert.equal(b.ready, true); assert.equal(b.n, 8);
  assert.equal(b.states[0].wave, 0.25); assert.equal(b.states[2].wave, 0.9); assert.equal(b.states[2].n, 3);
  assert.match(S.text(b), /από 8 αναφορές σου/); assert.match(S.text(b), /Δεν αλλάζει τα όρια ασφαλείας/);
});
test('δεν ανεβαίνει, δεν συγχρονίζεται, δεν αγγίζει όρια ή βαθμό', () => {
  const s = rd('v4/seacal.js'); assert.ok(!/\.rest\(|supabase|sea_reports/.test(s));
  assert.ok(!rd('v4/store.js').includes('alkyon-seacal'), 'όχι στις συγχρονιζόμενες ρυθμίσεις');
  for (const f of ['score-core.js', 'forecast.js', 'v4/forecast-view.js', 'v4/bestspot.js', 'safety-job.mjs']) assert.ok(!/seaCal|alkyon-seacal/.test(rd(f)), f);
});
