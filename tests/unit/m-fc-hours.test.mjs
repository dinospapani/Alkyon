// m-fc-hours (Dinos 26/12 02:36): τα ‹ › της ώρας περνούν στη διπλανή μέρα· περασμένη μέρα = τι έδειχνε η πρόγνωση
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const F = readFileSync(new URL('../../v4/forecast-view.js', import.meta.url), 'utf8');
const fn = name => { const i = F.indexOf('function ' + name + '('); assert.ok(i >= 0, name); let d = 0, j = F.indexOf('{', i); for (; j < F.length; j++) { if (F[j] === '{') d++; else if (F[j] === '}' && --d === 0) break; } return F.slice(i, j + 1); };
const add = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const plain = x => JSON.parse(JSON.stringify(x));
const mk = (hist, fc) => { const c = { st: { fc, place: {} }, hist: () => hist, current: () => ({}), today: () => '2026-12-27', addDays: add, Array, Date, JSON }; vm.createContext(c); vm.runInContext(['navFor', 'navDays', 'pastHrs', 'pastBest'].map(fn).join('\n'), c); return c; };
const H = f => Array.from({ length: 24 }, (_, i) => f(i));

test('υψηλότερος Δείκτης: μόνο ώρες φωτός και εντός ορίων· αν όλες εκτός, το μέγιστο με σήμανση· χωρίς τιμές → τίποτα', () => {
  const c = mk({}, null), P = h => plain(c.pastBest({ hours: h, rise: 420, set: 1020 }));
  assert.deepEqual(P(H(i => ({ hr: i, sc: i === 3 ? 95 : i === 9 ? 70 : 40, ov: false }))), { sc: 70, s: 9, e: 9, ov: false });
  assert.deepEqual(P(H(i => ({ hr: i, sc: i === 9 ? 90 : i === 14 ? 60 : 40, ov: i === 9 }))), { sc: 60, s: 14, e: 14, ov: false });
  assert.equal(P(H(i => ({ hr: i, sc: i === 9 ? 90 : 40, ov: true }))).ov, true);
  assert.equal(P(H(i => ({ hr: i, sc: null, ov: true }))), null); assert.equal(c.pastBest(null), null);
});

test('ιστορικό: παλιά εγγραφή (−1 = εκτός, ο Δείκτης δεν κρατήθηκε) και νέα (h2 + ov)', () => {
  const c = mk({ '2026-12-22': { h: H(i => (i === 5 ? -1 : 50)) }, '2026-12-23': { h: H(i => (i === 5 ? -1 : 50)), h2: H(i => (i === 5 ? 66 : 50)), ov: H(i => (i === 5 ? 1 : 0)).join('') } }, { past: [], days: [] });
  const a = c.pastHrs('2026-12-22').hours[5], b = c.pastHrs('2026-12-23').hours[5]; assert.deepEqual([a.sc, a.ov], [null, true]); assert.deepEqual([b.sc, b.ov], [66, true]); assert.equal(c.pastHrs('2026-12-21'), null);
});

test('μέρες των βελών: ως −7, άγνωστες προσπερνιούνται, μετά οι μέρες της πρόγνωσης· μισή περασμένη μέρα → από το ιστορικό', () => {
  const h = { h: H(() => 50) }, c = mk({ '2026-12-19': h, '2026-12-20': h, '2026-12-24': h, '2026-12-25': h }, { past: [{ date: '2026-12-25', hours: [{ hr: 20, score: 9 }] }, { date: '2026-12-26', hours: H(i => ({ hr: i, score: 41, safe: i !== 2 })) }], days: [{ date: '2026-12-26' }, { date: '2026-12-27' }, { date: '2026-12-28' }] });
  assert.deepEqual(plain(c.navDays()), ['2026-12-20', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28']);
  assert.equal(c.pastHrs('2026-12-25').hours.length, 24); assert.equal(c.pastHrs('2026-12-26').hours[2].ov, true);
});

test('η ώρα που διάλεξες ισχύει μόνο για τη μέρα της κάρτας', () => {
  const c = mk({}, null); c.st.nav = { d: 'a', full: true }; assert.ok(c.navFor('a')); assert.equal(c.navFor('b'), null); c.st.nav = { d: 'a', home: 'a', roll: true }; assert.ok(c.navFor('a')); c.st.nav = null; assert.equal(c.navFor('a'), null);
});

test('η κάρτα περασμένης μέρας δεν δίνει ποτέ συμβουλή· τα βέλη δεν ζητούν καιρό· η απάντηση και η θάλασσα δεν άλλαξαν', () => {
  const p = fn('pastCard'); assert.doesNotMatch(p, /✓|Μείνε|Stay in|μέσα στα όρι|fcarem|fcasea/); assert.match(p, /Υπολογισμένος Δείκτης, όχι μέτρηση\./);
  for (const n of ['goHour', 'navEdge', 'navNow', 'pastCard', 'navKeep']) assert.doesNotMatch(fn(n), /load\(|fetch|scrollTo|scrollIntoView/, n);
  assert.match(F, /h2:\(d\.hours\|\|\[\]\)\.length===24/); assert.match(F, /x<addDays\(td,-8\)/);
});
