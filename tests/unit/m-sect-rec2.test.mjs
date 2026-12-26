/* m-sect-rec2 (24/12/2026, «Τομή 2»): ό,τι έμεινε από το Βήμα 1 του πυρήνα της Τομής: σημάδια μέσα σε κενό GPS, αναίρεση, Μοτέρ ON / OFF,
   στοιχεία ντριφτ, χρόνος παράδοσης, και η λογική της μπάρας καταγραφής. Tests συμπεριφοράς. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { ROOT } from './harness.mjs';
const require = createRequire(import.meta.url);
const T = require(path.join(ROOT, 'v4/sectrack.js')), R = require(path.join(ROOT, 'v4/sectrec.js'));
const fx = (t, n = 0, e = 0, o = {}) => Object.assign({ t, lat: 34.65 + n / 111195, lon: 33.02 + e / (111195 * Math.cos(34.65 * Math.PI / 180)), acc: 4 }, o);

test('σημάδι με dt: ένα πάτημα μέσα σε κενό GPS γράφεται στη σωστή στιγμή, όχι πάνω στο τελευταίο στίγμα· πάντα σχετικός χρόνος με όριο 1 ώρα', () => {
  const rec = T.recorder(); rec.push(fx(1798100000000)); rec.push(fx(1798100005000, 3));
  assert.ok(rec.mark('off', null, 0)); assert.ok(rec.mark('drop', null, 42000)); assert.ok(rec.mark('bottom', null, 9e9)); assert.ok(rec.mark('nobottom', null, -50));
  assert.deepEqual(rec.marks(), [[5000, 'off'], [47000, 'drop'], [5000 + 3600000, 'bottom'], [5000 + 3600000, 'nobottom']]);
  assert.ok(rec.mark('off'), 'ο παλιός τρόπος (χωρίς dt) δουλεύει όπως πριν'); assert.equal(rec.marks()[4][0], 5000);
  assert.equal(rec.mark('fish', null, 0), false, 'άγνωστο είδος σημαδιού δεν γράφεται'); assert.equal(T.recorder().mark('off', null, 0), false, 'πριν από το πρώτο στίγμα τίποτα');
  rec.marks()[0][0] = 1; assert.equal(rec.marks()[0][0], 5000, 'η λίστα είναι αντίγραφο');
});

test('αναίρεση: κάθε «undo» σβήνει το πιο πρόσφατο σημάδι χρήστη· δύο στη σειρά σβήνουν δύο· ποτέ το «jump» της καταγραφής', () => {
  const M = T.marksClean;
  assert.deepEqual(M([[1, 'off'], [2, 'drop'], [3, 'undo'], [4, 'drop'], [5, 'bottom']]).map(m => m[1]), ['off', 'drop', 'bottom']);
  assert.deepEqual(M([[1, 'off'], [2, 'drop'], [3, 'undo'], [4, 'undo']]), []);
  assert.deepEqual(M([[1, 'jump'], [2, 'undo'], [3, 'undo']]), [[1, 'jump']]);
  assert.deepEqual(M([[1, 'motor_on'], [2, 'undo'], [3, 'motor_on'], [4, 'motor_off']]).map(m => m[1]), ['motor_on', 'motor_off']);
  assert.deepEqual(M(null), []); assert.deepEqual(M([null, 7, [1, 'off']]), [[1, 'off']]);
  const src = [[1, 'off']]; M(src)[0][0] = 9; assert.equal(src[0][0], 1, 'δεν πειράζει την είσοδο');
});

test('ντριφτ μιας καταγραφής: από κάθε «Έσβησα» ως το επόμενο ή ως το τέλος· ρίψεις και πατώματα μέσα τους, τα αναιρεμένα δεν μετρούν', () => {
  const d = T.drifts([[10000, 'drop'], [60000, 'off'], [90000, 'drop'], [120000, 'bottom'], [130000, 'drop'], [131000, 'undo'], [400000, 'off'], [420000, 'drop'], [450000, 'nobottom']], 700000);
  assert.deepEqual(d, [{ t0: 60000, t1: 400000, drops: 1, bottoms: 1 }, { t0: 400000, t1: 700000, drops: 1, bottoms: 0 }]);
  assert.deepEqual(T.drifts([[5, 'drop']], 99), [], 'χωρίς «Έσβησα» δεν υπάρχει ντριφτ'); assert.deepEqual(T.drifts([[50, 'off']]), [{ t0: 50, t1: 50, drops: 0, bottoms: 0 }]);
});

test('στοιχεία ντριφτ: μόνο αριθμοί μέσα σε όρια και λέξεις από κλειστή λίστα· ελεύθερο κείμενο δεν μπαίνει ποτέ στο αρχείο', () => {
  assert.deepEqual(T.sanInfo({ z: '62,5', w: 120, mode: 'free', k: 'slow', pe: '1.5', wkn: 12.4, wdir: 359, n: 2 }), { z: 62.5, w: 120, pe: 1.5, wkn: 12, wdir: 359, n: 2, mode: 'free', k: 'slow' });
  assert.deepEqual(T.sanInfo({ z: 0, w: -5, mode: 'Ντίνος', k: '34.65N <b>', pe: 99, wkn: 500, wdir: 360, n: 0, name: 'x', lat: 34.65 }), {});
  assert.deepEqual(T.sanInfo({ z: '', w: 'abc', mode: '' }), {}); assert.deepEqual(T.sanInfo(), {});
  const rec = T.recorder(); assert.equal(rec.info({ z: 60 }), false, 'πριν από το πρώτο στίγμα τίποτα'); rec.push(fx(1000)); rec.push(fx(9000, 2));
  assert.equal(rec.info({}), false, 'κενά στοιχεία δεν γράφονται'); assert.ok(rec.info({ z: 60, w: 100, mode: 'drogue' }, 3000)); assert.ok(rec.info({ w: 150 }));
  const f = rec.dump(); assert.deepEqual(f.info, [[3000, { z: 60, w: 100, mode: 'drogue' }], [8000, { w: 150 }]]);
  f.info[0][1].z = 1; assert.equal(rec.dump().info[0][1].z, 60, 'το αρχείο είναι αντίγραφο');
});

test('χρόνος παράδοσης (rt) δίπλα στον χρόνο GPS: από το πρώτο στίγμα, ποτέ αρνητικός· χωρίς rt η στήλη είναι null· το παλιό αρχείο 6 στηλών ξαναπαίζει', () => {
  const rec = T.recorder(); rec.push(fx(1798100000000, 0, 0, { rt: 5000.4 })); rec.push(fx(1798100001000, 1, 0, { rt: 6200 })); rec.push(fx(1798100002000, 2, 0, { rt: 100 })); rec.push(fx(1798100003000, 3));
  const f = rec.dump(); assert.deepEqual(f.cols, ['t', 'x', 'y', 'acc', 'spd', 'hdg', 'rt']); assert.deepEqual(f.fixes.map(r => r[6]), [0, 1200, 0, null]);
  const s = JSON.stringify(f); assert.ok(!/17981|34\.6|33\.0/.test(s), 'ούτε απόλυτος χρόνος ούτε συντεταγμένη');
  const old = { alkyon: 'sect-track', v: 1, fixes: [[0, 0, 0, 4, null, null], [1000, 1, 2, 4, 0.5, 90]], marks: [[500, 'off']] };
  assert.equal(T.replay(old).length, 2); assert.equal(T.replay(f).length, 4); assert.deepEqual(T.replayMarks(old), [{ t: 500, kind: 'off' }]);
});

test('μπάρα: ώρα, επόμενο κουμπί, κατάσταση GPS, όνομα αρχείου και συσκευή χωρίς τίποτα που να δείχνει πότε, πού ή ποιος', () => {
  assert.equal(R.fmtDur(0), '0:00'); assert.equal(R.fmtDur(61500), '1:01'); assert.equal(R.fmtDur(3723000), '1:02:03'); assert.equal(R.fmtDur(-5), '0:00'); assert.equal(R.fmtDur(), '0:00');
  assert.deepEqual([null, 'off', 'drop', 'bottom', 'nobottom', 'motor_on'].map(R.nextOf), ['off', 'drop', 'bottom', 'drop', 'drop', 'off']);
  assert.deepEqual([null, 0, 3000, 3001, 10000, 10001].map(R.gpsState), ['none', 'ok', 'ok', 'stale', 'stale', 'gap']);
  assert.equal(R.fileName(742), 'alkyon-sect-track-742.json'); assert.equal(R.fileName(-3), 'alkyon-sect-track-0.json');
  assert.equal(R.platform('Mozilla/5.0 (Linux; Android 16; Pixel 10 Pro)'), 'android'); assert.equal(R.platform('Mozilla/5.0 (iPhone; CPU iPhone OS 20_1)'), 'ios'); assert.equal(R.platform(''), 'web');
  assert.ok(R.UNDO_MS >= 5000 && R.HOLD_MS >= 1000 && R.SAVE_MS <= 30000);
});

test('η μπάρα δεν φορτώνεται για κανέναν εκτός από διαχειριστή, δεν γράφει απόλυτο χρόνο ή θέση στη συσκευή και δεν αγγίζει έξοδο, συγχρονισμό ή server', () => {
  const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const rec = rd('v4/sectrec.js'), prof = rd('v4/profile-view.js');
  for (const f of ['v4/index.html', 'v4/lazy.js', 'v4/trip.js', 'v4/store.js', 'v4/map-view.js']) assert.ok(!rd(f).includes('sectrec'), f + ' δεν ξέρει τη μπάρα');
  const line = prof.split('\n').find(l => l.includes('B.sectRec.open()')); assert.ok(line && prof.split('\n').filter(l => l.includes('sectrec.js')).length === 2, 'δύο γραμμές στο Προφίλ: η μπάρα (διαχειριστής) και η οθόνη των testers (m-sect-open), που ΔΕΝ ανοίγει τη μπάρα');
  const i = prof.indexOf('B.sectRec.open()'), gate = prof.lastIndexOf('isAdmin().then(function(y){ if(!y) return;', i);
  assert.ok(gate > 0 && i - gate < 4000, 'η γραμμή έρχεται μετά το «μόνο διαχειριστής» (ότι ο απλός χρήστης δεν τη βλέπει το ελέγχει η ενότητα browser «m-sect-rec2»)');
  assert.ok(/loadScripts\(\['sectgeo\.js','sectrack\.js','sectrec\.js'\]\)/.test(line), 'φορτώνει με τη σωστή σειρά, μόνο με το πάτημα');
  assert.ok(!/localStorage|B\.ls\.|\.rest\(|fetch\(|B\.cloud\.(?!session)|B\.store|B\.trip|errlog|console\./.test(rec.replace(/errlog posts/g, '')), 'ούτε localStorage, ούτε δίκτυο, ούτε έξοδος');
  assert.ok(!/Date\.now\(\)\s*[,})]|new Date|toISOString/.test(rec.replace(/performance\.now\)\?performance\.now\(\):Date\.now\(\)/, '')), 'καμία ημερομηνία· το ρολόι είναι μόνο για διαφορές');
  assert.ok(!/new Error\([^)]*(lat|lon|coords)/.test(rec) && (rec.match(/new Error\('([^']*)'\)/g) || []).every(e => /^new Error\('sectrec: (αποθήκη|λείπει)/.test(e)), 'τα σφάλματα δεν κουβαλούν θέση');
  assert.ok(/put\(\{id:'cur',uid:st\.uid,d:d\}\)/.test(rec) && /if\(me&&st\.uid&&me!==st\.uid\)\{ stop\(\); wipe\(\)/.test(rec) && /o\.uid!==me/.test(rec) && /if\(o\.uid&&me\) return wipe\(\)/.test(rec), 'στη συσκευή μένει μόνο το αρχείο εξαγωγής, δεμένο με τον λογαριασμό· άλλου λογαριασμού σβήνεται, χωρίς συνεδρία απλώς δεν φαίνεται');
  assert.ok(/B\.saveFile\(name,txt,'application\/json',name\)/.test(rec), 'εξαγωγή με την κοινή συνάρτηση της εφαρμογής (δουλεύει και μέσα στο κινητό)');
  assert.ok(/maximumAge:0/.test(rec) && /p\.timestamp/.test(rec) && /visibilitychange/.test(rec), 'φρέσκα στίγματα, χρόνος GPS, ξανά οθόνη αναμμένη στην επιστροφή');
});

test('ανθεκτικότητα: άγνωστο ή «κληρονομημένο» είδος σημαδιού και τρόπου απορρίπτεται· τα σημάδια με dt δεν γυρίζουν πίσω· στοιχεία με απόλυτο χρόνο κόβονται', () => {
  const rec = T.recorder(); rec.push(fx(1798100000000.56)); rec.push(fx(1798100010000.4, 2));
  for (const k of ['constructor', 'toString', '__proto__', 'hasOwnProperty', 7, null, {}]) assert.equal(rec.mark(k, null, 0), false, String(k));
  assert.deepEqual(T.sanInfo({ mode: { toString: () => 'free' }, z: 60 }), { z: 60 }); assert.deepEqual(T.sanInfo({ mode: 'constructor' }), {});
  rec.mark('off', null, 30000); rec.push(fx(1798100020000, 4)); rec.mark('drop', null, 500);
  assert.deepEqual(rec.marks(), [[40000, 'off'], [40000, 'drop']], 'το δεύτερο πάτημα δεν γράφεται πριν από το πρώτο');
  assert.ok(T.drifts(rec.marks(), 20000).every(d => d.t1 >= d.t0));
  rec.info({ z: 60 }, 1798100000000); const f = rec.dump(); assert.ok(f.info[0][0] <= 20000 + 3600000 && !JSON.stringify(f).includes('17981'));
  assert.ok(f.fixes.every(r => Number.isInteger(r[0])), 'ακέραιοι χρόνοι');
});

test('υπενθύμιση «Νέο ντριφτ» (Ε6.12): οπλίζει με Μοτέρ ON ή ταχύτητα που ΚΡΑΤΑ, φωτίζει όταν σβήσει / πέσει, δεν αναβοσβήνει, σβήνει με πάτημα', () => {
  const S = R.remindStep, Z = { armed: false, on: false, by: '' }; let r = S(null, { slow: true }); assert.deepEqual(r, Z, 'απλό ντριφτ: τίποτα');
  r = S(r, { motor: true, slow: true }); assert.deepEqual(r, { armed: true, on: false, by: 'm' }); r = S(r, { motor: true }); assert.equal(r.on, false, 'όσο δουλεύει το μοτέρ δεν φωτίζει');
  r = S(r, { motor: false }); assert.equal(r.on, true, 'για το μοτέρ αρκεί το OFF, και χωρίς ταχύτητα'); r = S(r, { fast: true }); assert.equal(r.on, true, 'η ταχύτητα δεν τη σβήνει ποτέ');
  assert.deepEqual(S(r, { mark: 'off' }), Z); assert.deepEqual(S(r, { mark: 'drop' }), Z, '«Έριξα» = συνεχίζω το ίδιο ντριφτ'); assert.equal(S(r, { mark: 'bottom' }).on, true); assert.equal(S(r, { motor: true }).on, false);
  r = S(Z, { fast: true }); assert.deepEqual(r, { armed: true, on: false, by: 's' }); r = S(r, {}); assert.equal(r.on, false, 'ακόμη τσουλά (ούτε γρήγορα ούτε αργά) ή άγνωστη ταχύτητα'); r = S(r, { slow: true }); assert.equal(r.on, true);
  assert.ok(R.REM_LO < R.REM_HI && R.REM_HOLD >= 5);
});
test('ταχύτητα της υπενθύμισης: από θέσεις, μόνο με πλήρη βάση· κενό ή λίγα στίγματα → άγνωστη', () => {
  const G = require(path.join(ROOT, 'v4/sectgeo.js')), at = (t, m) => { const p = G.dest(34.6, 33, 90, m); return [t * 1000, p.lat, p.lon]; };
  const near = (a, b) => Math.abs(a - b) < 0.05;
  assert.ok(near(R.knOf([at(0, 0), at(5, 10), at(10, 20)], G), G.kn(2))); assert.equal(R.knOf([at(0, 0), at(5, 10)], G), null, 'βάση 5 s: όχι');
  assert.equal(R.knOf([at(0, 0), at(60, 20)], G), null, 'άκρο πριν από κενό: όχι'); assert.equal(R.knOf([at(0, 0)], G), null); assert.equal(R.knOf([at(0, 0), at(10, 20)], null), null);
});
