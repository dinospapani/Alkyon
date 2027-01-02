// m-tripstart-one (1.14.325): η νέα σελίδα Έναρξης δεν αλλάζει ό,τι πάει στον server.
// Το pushTrip (payload safety_trips), το safeLoc και η γραμμή args του ▶ είναι ίδια με το main 664ed71 (1.14.323).
// Αν αλλάξει κάποιο από αυτά, είναι αλλαγή ασφάλειας: θέλει δικό της brief και νέα τιμή εδώ.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';

const s = fs.readFileSync(new URL('../../v4/trip.js', import.meta.url), 'utf8');
const h = x => crypto.createHash('sha256').update(x || '').digest('hex').slice(0, 16);
const fn = name => { const i = s.indexOf('\nfunction ' + name + '('); assert.ok(i > 0, name); const j = s.indexOf('\nfunction ', i + 5); return s.slice(i, j); };

test('m-tripstart-one: payload safety_trips (pushTrip) ίδιο με το main', () => {
  assert.equal(h(fn('pushTrip')), '2ab75fd3b84ed581' /* δηλωμένη αλλαγή DOT-398-FINAL-1: μία γραμμή, έλεγχος πριν από την πρώτη «ενεργή» (gate)· πριν: δηλωμένη αλλαγή m14 (Μ1.57, DOT-M14-REVIEW-01): μόνο ο έλεγχος της απάντησης· το payload φυλάγεται στο m14-trip-ack */);
});
test('m-tripstart-one: safeLoc (γλώσσα, ζώνη ώρας, 112, τύπος) ίδιο με το main', () => {
  assert.equal(h(fn('safeLoc')), '81f02266162b91c1');
});
test('m-tripstart-one: τα args του ▶ (prof, due, route, sil, notify, target, lure, targets) ίδια με το main', () => {
  const a = s.match(/var args=\{prof:tProf[^\n]*?\};/);
  assert.ok(a, 'args');
  assert.equal(h(a[0]), 'c26fbc46e9465769');
});
test('m-tripstart-one: τύπος και λεπτά σήματος γράφονται ΜΟΝΟ στο ▶ (μετά την ερώτηση GPS)', () => {
  const g = s.indexOf('gpsAsked=true');
  assert.ok(g > 0);
  for (const re of [/ls\.set\('alkyon-trip-prof-last'/g, /d\.silBy=sb/g, /var args=\{prof:tProf/g]) {
    const all = [...s.matchAll(re)];
    assert.equal(all.length, 1, String(re));
    assert.ok(all[0].index > g && all[0].index - g < 4000, String(re));
  }
});
