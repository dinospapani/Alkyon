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
  assert.equal(h(fn('pushTrip')), '350e107dda46f4a0');
});
test('m-tripstart-one: safeLoc (γλώσσα, ζώνη ώρας, 112, τύπος) ίδιο με το main', () => {
  assert.equal(h(fn('safeLoc')), '81f02266162b91c1');
});
test('m-tripstart-one: τα args του ▶ (prof, due, route, sil, notify, target, lure, targets) ίδια με το main', () => {
  const a = s.match(/var args=\{prof:tProf[^\n]*?\};/);
  assert.ok(a, 'args');
  assert.equal(h(a[0]), 'c26fbc46e9465769');
});
test('m-tripstart-one: η εξοπλισμού/τύπου μνήμη δεν γράφει διακόπτη, σήμα, επαφή ή ώρα', () => {
  // το alkyon-trip-prof-last κρατά μόνο τον τύπο· καμία γραμμή που γράφει noAlert/sil/name/due από «Ίδια με την τελευταία»
  const m = s.match(/Ίδια με την τελευταία[^\n]*/g) || [];
  for (const ln of m) assert.ok(!/noAlert|\.sil=|silBy|\.name=|\.due=|nt\.checked=/.test(ln), ln.slice(0, 120));
});
