// Ε10.4 / Ε10.9 (m-watch-fishask, Dinos 24/12 10:55): «Ψάρι» από το μενού του ρολογιού χωρίς έξοδο → στο πρώτο ψάρι της μέρας
// «▶ Έναρξη εξόδου» για 6″· χωρίς πάτημα μένει μόνο ψάρι. Το ψάρι γράφεται αμέσως στην ουρά και περιμένει (hold) την απάντηση.
// Τρέχει σε κάθε push (node --test). ΔΕΝ μεταγλωττίζει Kotlin / Swift: το object Ask του Kotlin μεταφράζεται εδώ σε JS και τρέχει·
// ο ίδιος πίνακας περιπτώσεων τρέχει στο πραγματικό Swift (watch/tests/main.swift, workflow «Alkyon watches»).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';

const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, '')).split('\n').map(l => l.replace(/(^|\s)\/\/.*$/, '$1')).join('\n');
const W = 'android/wear/src/main/java/com/alkyonfishing/app/wear/', I = 'ios/App/AlkyonWatch/';
const CORE = strip(rd(W + 'Core.kt')), ENGK = strip(rd(W + 'Engine.kt')), PAGES = strip(rd(W + 'ui/Pages.kt')), MENK = strip(rd(W + 'ui/Menus.kt')), ACT = strip(rd(W + 'ui/MainActivity.kt'));
const CORES = strip(rd(I + 'Core.swift')), ENGS = strip(rd(I + 'Engine.swift')), VIEWS = strip(rd(I + 'Views.swift')), MENS = strip(rd(I + 'Menus.swift')), APP = strip(rd(I + 'AlkyonWatchApp.swift'));
const count = (s, x) => s.split(x).length - 1;

class JA { constructor(a) { this.a = a.map(o => new JObj(o)); } length() { return this.a.length; } optJSONObject(i) { return this.a[i] ?? null; } }
class JObj { constructor(o) { this.o = { ...o }; } optString(k) { return typeof this.o[k] === 'string' ? this.o[k] : ''; } has(k) { return k in this.o; } remove(k) { delete this.o[k]; } put(k, v) { this.o[k] = v; return this; } }

function kotlinAsk() {
  const a = CORE.indexOf('object Ask {'), b = CORE.indexOf('\nobject Sender');
  assert.ok(a > 0 && b > a, 'δεν βρέθηκε το object Ask στο Core.kt');
  let s = CORE.slice(a + 'object Ask {'.length, CORE.lastIndexOf('}', b));
  s = s.replace(/const val (\w+) = (\d+)L/g, 'const $1 = $2;')
    .replace(/fun (\w+)\(([^)]*)\): \w+ = (.*)$/gm, (m, n, p, e) => `function ${n}(${p.replace(/: [\w?]+/g, '')}) { return ${e}; }`)
    .replace(/fun (\w+)\(([^)]*)\): \w+ \{/g, (m, n, p) => `function ${n}(${p.replace(/: [\w?]+/g, '')}) {`)
    .replace(/for \((\w+) in 0 until (.+?)\) \{/, 'for (let $1 = 0; $1 < $2; $1++) {')
    .replace(/val (\w+) = (.+?) \?: continue/, 'const $1 = $2; if ($1 == null) continue')
    .replace(/Math\.floorDiv\(([^,]+), (\d+)L\)/g, 'Math.floor(($1) / $2)').replace(/(\d)L\b/g, '$1');
  assert.doesNotMatch(s, /\bval \b|\bfun \b|\?:/, 'έμεινε Kotlin αμετάφραστο: ο έλεγχος δεν θα ήταν αληθινός');
  return new Function(s + '\nreturn { WAIT, day, should, held, open, stamp };')();
}

test('m-watch-fishask: ο κανόνας «πότε ρωτάμε» (Kotlin σε JS) — πρώτο ψάρι της μέρας, αλλαγή μέρας 04:00, όχι 30′ μετά από έξοδο', () => {
  const A = kotlinAsk(), a0 = 1798106400;   // 24/12/2026 12:00 Κύπρου
  assert.equal(A.WAIT, 6);
  assert.ok(A.should(a0, 0, 0, 120) && A.should(a0, a0 - 86400, 0, 120));
  assert.ok(!A.should(a0 + 3600, a0, 0, 120) && !A.should(a0 + 12 * 3600, a0, 0, 120));
  assert.ok(!A.should(a0 + 15 * 3600, a0, 0, 120), '03:00 την επόμενη νύχτα είναι ακόμη η ίδια μέρα του ψαρά');
  assert.ok(A.should(a0 + 16 * 3600, a0, 0, 120), '04:00 = νέα μέρα');
  assert.notEqual(A.day(a0, 120), A.day(a0, -600));
  assert.equal(A.day(-1, 0), -1); assert.equal(A.day(-80000, 0), -2, 'αρνητικοί χρόνοι: στρογγύλευση προς τα κάτω, όπως στο Swift');
  assert.ok(!A.should(a0, 0, a0 - 1799, 120) && A.should(a0, 0, a0 - 1800, 120) && A.should(a0, 0, a0 + 50, 120));
});
test('m-watch-fishask: το ψάρι περιμένει το πολύ 6″ και η απάντηση μετρά μόνο μέσα στα 6″', () => {
  const A = kotlinAsk(), a0 = 1798106400;
  assert.ok(A.held(a0 + 8, a0) && A.held(a0 + 1, a0), 'hold = ώρα ψαριού + 8″: καλύπτει όλα τα 6″ της ερώτησης');
  assert.ok(!A.held(a0, a0) && !A.held(a0 + 9, a0) && !A.held(a0 + 86400, a0) && !A.held(0, a0), 'ρολόι που γύρισε πίσω δεν κρατά ψάρι για πάντα');
  assert.ok(A.open(1000, 1000) && A.open(6999, 1000));
  assert.ok(!A.open(7000, 1000) && !A.open(999, 1000) && !A.open(5000, 0));
});
test('m-watch-fishask: ο κωδικός εξόδου γράφεται μόνο στο ψάρι που περιμένει· ό,τι έφυγε δεν αγγίζεται', () => {
  const A = kotlinAsk(), a0 = 1798106400;
  const mk = () => new JA([{ k: 'baro', cid: 'c1' }, { k: 'fish', cid: 'c2', hold: a0 + 6, ts: a0 }, { k: 'fish', cid: 'c3', ts: a0 }]);
  let q = mk(); assert.equal(A.stamp(q, 'c2', 'wt' + a0), true);
  assert.deepEqual(q.a[1].o, { k: 'fish', cid: 'c2', ts: a0, trip: 'wt' + a0 }); assert.deepEqual(q.a[0].o, { k: 'baro', cid: 'c1' });
  assert.equal(A.stamp(q, 'c2', 'x'), false, 'δεύτερη φορά: έχει ελευθερωθεί');
  q = mk(); assert.equal(A.stamp(q, 'c2', null), true); assert.deepEqual(q.a[1].o, { k: 'fish', cid: 'c2', ts: a0 });
  q = mk(); assert.equal(A.stamp(q, 'c3', 'x'), false); assert.equal(A.stamp(q, 'zz', 'x'), false); assert.equal(A.stamp(q, 'c1', 'x'), false);
  assert.deepEqual(q.a.map(o => o.o), mk().a.map(o => o.o));
});
test('m-watch-fishask Wear OS: η ουρά σέβεται το hold, το «Ψάρι» του μενού ρωτά, χωρίς πάτημα / στο παρασκήνιο μένει μόνο ψάρι', () => {
  assert.match(CORE, /if \(Ask\.held\(it\.optLong\("hold", 0L\), nowS\(\)\)\) break/);
  assert.match(CORE, /if \(k == "hold"\) continue/, 'το hold δεν φεύγει ποτέ στον server');
  assert.match(CORE, /fun begin\(at: Long = 0L\) \{[^\n]*\n\s*active = true; start = if \(at in 1\.\.nowS\(\)\) at else nowS\(\); tid = "wt\$start"/);
  assert.equal(count(MENK, 'E.menuFish()'), 2); assert.equal(count(MENK, 'E.logCatch("fish")'), 0);
  assert.match(MENK, /LaunchedEffect\(Unit\) \{ E\.afterStop\(\) \}/);
  assert.match(ENGK, /if \(trip\.active\) \{ logCatch\("fish"\); return \}/);
  assert.match(ENGK, /val ask = P\.linked\(\) && Ask\.should\(/);
  assert.match(ENGK, /fun menuFish\(\) \{\s*\n\s*askDone\(\)/); assert.match(ENGK, /fun quickFish\(\) \{\s*\n\s*askDone\(\)/);
  assert.match(ENGK, /if \(cid != null\) Sender\.flush\(\)/, 'το ψάρι φεύγει αμέσως και στο «Μπες στην έξοδο»');
  assert.match(ENGK, /!hasLoc\(\) \|\| askOn\) return/, 'όχι αυτόματη είσοδος σε έξοδο του κινητού όσο φαίνεται η ερώτηση');
  assert.match(ENGK, /fun askPause\(\) \{ if \(askOn\) \{ afterOn = false; askDone\(false\)/, 'αν η εφαρμογή πάει πίσω, η ερώτηση δεν «καίγεται» για τη μέρα');
  assert.match(ENGK, /tripBegin\(askPt, ts, cid\)/, 'ό,τι έγραφε το κουμπί, αυτό γίνεται');
  assert.match(CORE, /if \(busy\) \{ again = true; return \}/);
  assert.match(PAGES, /clickable\(enabled = E\.askOn, indication = null/, 'πάτημα δίπλα από το κουμπί δεν κλείνει την ερώτηση');
  assert.match(ENGK, /else if \(hold && kind == "fish"\) item\.put\("hold", ts \+ Ask\.WAIT \+ 2\)/);
  assert.match(ENGK, /if \(!askOn \|\| !afterOn \|\| !Ask\.open\(System\.currentTimeMillis\(\), afterAt\)\) return/);
  assert.match(ENGK, /if \(!hasLoc\(\)\) \{ afterStop\(\); sayK\(L\.t\("PermLoc"\)/, 'χωρίς άδεια τοποθεσίας: μόνο ψάρι');
  assert.match(ENGK, /fun afterStop\(\) \{ afterOn = false; askDone\(\) \}/);
  assert.match(ENGK, /if \(cid != null && at > 0 && Sender\.stamp\(cid, trip\.tid\)\) \{ trip\.n = 1; catchTs\.add\(at\) \}/);
  assert.match(ENGK, /if \(trip\.active\) P\.setS\("tripEndAt", nowS\(\)\.toString\(\)\)/);
  assert.match(ACT, /override fun onPause\(\) \{ Engine\.askPause\(\);/);
  assert.match(PAGES, /if \(E\.askOn\) \{/); assert.match(PAGES, /clickable \{ E\.askStart\(\) \}/);
  assert.match(PAGES, /if \(!E\.askJoin\) \{ T\(L\.t\("SafeNo1"\)/, 'η γραμμή ασφαλείας όχι όταν μπαίνει σε έξοδο του κινητού');
  assert.match(PAGES, /\} else if \(E\.trip\.active\) \{\s*\n\s*Box\([^\n]*E\.quickFish\(\)/, 'το ✓ (δεύτερο ψάρι) μόνο μέσα σε έξοδο');
});
test('m-watch-fishask Apple Watch: ίδιοι κανόνες', () => {
  assert.match(CORES, /if Ask\.held\(ji\(it, "hold"\) \?\? 0, nowS\(\)\) \{ break \}/);
  assert.match(CORES, /for \(k, v\) in it where k != "hold"/);
  assert.match(CORES, /func begin\(_ at: Int = 0\) \{ active = true; start = \(at > 0 && at <= nowS\(\)\) \? at : nowS\(\); tid = "wt\\\(start\)"/);
  assert.match(CORES, /static func day\(/); assert.match(CORES, /static func should\(/); assert.match(CORES, /static func stamp\(_ q: \[Any\]/);
  assert.equal(count(MENS, 'e.menuFish()'), 2); assert.equal(count(MENS, 'e.logCatch("fish")'), 0);
  assert.match(ENGS, /if trip\.active \{ logCatch\("fish"\); return \}/);
  assert.match(ENGS, /let ask = P\.linked && Ask\.should\(/);
  assert.match(ENGS, /func menuFish\(\) \{\s*\n\s*askDone\(\)/); assert.match(ENGS, /func quickFish\(\) \{\s*\n\s*askDone\(\)/);
  assert.match(ENGS, /if cid != nil \{ Sender\.flushBg\(\) \}/);
  assert.match(ENGS, /guard visible, !trip\.active, !askOn,/);
  assert.match(ENGS, /func askPause\(\) \{ if askOn \{ afterOn = false; askDone\(false\)/);
  assert.match(ENGS, /tripBegin\(askPt, ts, cid\)/);
  assert.match(CORES, /if busy \{ again = true; return true \}/);
  assert.equal(count(CORES, 'lock.lock(); defer { lock.unlock() }'), 3, 'add, stamp, drop1 με το ίδιο κλείδωμα');
  assert.match(ENGS, /else if hold && kind == "fish" \{ item\["hold"\] = ts \+ Ask\.wait \+ 2 \}/);
  assert.match(ENGS, /guard askOn, afterOn, Ask\.open\(ms\(\), afterAt\) else \{ return \}/);
  assert.match(ENGS, /func afterStop\(\) \{ afterOn = false; askDone\(\) \}/);
  assert.match(ENGS, /if let cid = cid, at > 0, Sender\.stamp\(cid, trip\.tid\) \{ trip\.n = 1; catchTs = \[at\] \}/);
  assert.match(ENGS, /if trip\.active \{ P\.setI\("tripEndAt", nowS\(\)\) \}/);
  assert.match(APP, /func applicationWillResignActive\(\) \{ Engine\.shared\.askPause\(\);/);
  assert.match(VIEWS, /Button \{ e\.askStart\(\) \}/); assert.match(VIEWS, /if !e\.askJoin \{ VStack/);
  assert.match(VIEWS, /\} else if e\.trip\.active \{\s*\n\s*RoundBtn\(t: "✓"/);
});
test('m-watch-fishask: τα κείμενα που ενέκρινε ο Dinos (ΕΛ / EN) υπάρχουν στα παραγόμενα αρχεία', () => {
  const sk = rd(W + 'S.kt'), ss = rd('ios/App/AlkyonShared/Strings.swift');
  for (const t of ['Μπες στην έξοδο', 'Join trip', 'Αλλιώς μόνο ψάρι', 'Otherwise fish only']) { assert.ok(sk.includes(t), 'S.kt: ' + t); assert.ok(ss.includes(t), 'Strings.swift: ' + t); }
  assert.match(PAGES, /"▶ " \+ L\.t\(if \(E\.askJoin\) "AskJoin" else "TripStart"\)/);
  assert.match(VIEWS, /"▶ " \+ L\.t\(e\.askJoin \? "AskJoin" : "TripStart"\)/);
});
