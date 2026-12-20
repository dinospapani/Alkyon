// m-storm-multi (εύρημα ChatGPT 20/12, Dinos 09:40 «όπως νομίζεις» → διόρθωση μετά το 1.14.335): πολλές καταιγίδες την ίδια μέρα
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const R = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const ctx = { self: {}, console }; ctx.self = ctx; vm.createContext(ctx);
for (const f of ['score-config.js', 'score-config2.js', 'score-core.js', 'forecast.js']) { try { vm.runInContext(R(f), ctx); } catch (e) { if (f === 'forecast.js') throw e; } }
const X = ctx.PFwx;
const H = (o) => Object.assign({ hr: 12, wind: 8, gust: 12, mm: 0, rain: 0, code: 1, vis: 20000, cape: 0, atp: 15, temp: 16, pres: 1015 }, o);
const day = [H({ hr: 10, code: 95, cape: 100, gust: 20, mm: 2 }), H({ hr: 11 }), H({ hr: 12, code: 95, cape: 1200, gust: 40, mm: 12 }), H({ hr: 13, code: 95, cape: 900, gust: 30, mm: 5 }), H({ hr: 14 })];
test('δύο καταιγίδες (10:00 CAPE 100 · 12–13 CAPE 1200): κόκκινο → δείχνεται το διάστημα 12–13 με τις ριπές/βροχή ΤΟΥ, το 10:00 στο more', () => {
  const a = X.storm(day, () => true);
  assert.equal(a.red, true); assert.equal(a.first.hr, 12); assert.equal(a.last.hr, 13); assert.equal(a.gust, 40); assert.equal(a.mm, 12);
  assert.equal(a.more.length, 1); assert.equal(a.more[0].first.hr, 10); assert.equal(a.more[0].last.hr, 10);
});
test('χωρίς κόκκινο: το πρώτο διάστημα που αγγίζει την έξοδο· αλλιώς το πρώτο της μέρας', () => {
  const lo = day.map(q => Object.assign({}, q, { cape: q.code === 95 ? 200 : 0 }));
  const b = X.storm(lo, q => q.hr >= 12); assert.equal(b.red, false); assert.equal(b.first.hr, 12); assert.equal(b.inWin, true); assert.equal(b.more[0].first.hr, 10);
  const c = X.storm(lo, null); assert.equal(c.first.hr, 10); assert.equal(c.inWin, false); assert.equal(c.more[0].first.hr, 12);
});
test('η κόκκινη ώρα ΕΚΤΟΣ εξόδου δεν επιλέγει το διάστημα της (μένει το διάστημα της εξόδου, κεχριμπαρί)', () => {
  const d = X.storm(day, q => q.hr === 10); assert.equal(d.red, false); assert.equal(d.first.hr, 10); assert.equal(d.gust, 20);
});
test('κάρτα Πρόγνωσης: «Επίσης …» για τα άλλα διαστήματα', () => {
  assert.match(R('v4/forecast-view.js'), /WXS\.more&&WXS\.more\.length\?T\('Επίσης ','Also '\)\+WXS\.more\.map/);
});
