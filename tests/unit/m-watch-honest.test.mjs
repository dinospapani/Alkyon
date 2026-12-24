// Μ10.12 / Μ10.14 (m-watch-honest, Dinos 24/12 07:54): το ρολόι γράφει «εκτός ορίων» μόνο όταν μένουν ώρες με φως και είναι όλες
// εκτός ορίων· αλλιώς «Νύχτα · χωρίς Δείκτη» ή «Σήμερα: χωρίς Δείκτη». Έξοδος από το ρολόι: «Δεν ειδοποιείται η επαφή ασφαλείας».
// Τρέχει σε κάθε push (node --test). ΔΕΝ μεταγλωττίζει Kotlin / Swift: ο κανόνας του Kotlin (Day.why) μεταφράζεται εδώ γραμμή προς
// γραμμή σε JS και τρέχει· ο ίδιος πίνακας περιπτώσεων τρέχει στο πραγματικό Swift (watch/tests/main.swift, workflow «Alkyon watches»).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';

const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, '')).split('\n').map(l => l.replace(/(^|\s)\/\/.*$/, '$1')).join('\n');
const W = 'android/wear/src/main/java/com/alkyonfishing/app/wear/';
const CORE = strip(rd(W + 'Core.kt')), PAGES = strip(rd(W + 'ui/Pages.kt')), TILE = strip(rd(W + 'Surfaces.kt')), ENGK = strip(rd(W + 'Engine.kt'));
const SHARED = strip(rd('ios/App/AlkyonShared/Shared.swift')), VIEWS = strip(rd('ios/App/AlkyonWatch/Views.swift')),
  ENGS = strip(rd('ios/App/AlkyonWatch/Engine.swift')), WIDG = strip(rd('ios/App/AlkyonWatchWidgets/AlkyonWidgets.swift'));
const count = (s, x) => s.split(x).length - 1;

/* ο κανόνας του Kotlin σε JS */
function kotlinDay() {
  const a = CORE.indexOf('object Day {'), b = CORE.indexOf('\nobject Geo {');
  assert.ok(a > 0 && b > a, 'δεν βρέθηκε το object Day στο Core.kt');
  let s = CORE.slice(a + 'object Day {'.length, CORE.lastIndexOf('}', b));
  s = s.replace(/const val (\w+) = (\d+)/g, 'const $1 = $2;')
    .replace(/fun (\w+)\(([^)]*)\): \w+ = (.*)$/gm, (m, n, p, e) => `function ${n}(${p.replace(/: [\w?]+/g, '')}) { return ${e}; }`)
    .replace(/fun (\w+)\(([^)]*)\): \w+ \{/g, (m, n, p) => `function ${n}(${p.replace(/: [\w?]+/g, '')}) {`)
    .replace(/val (\w+) = td\.optJSONArray\("h"\) \?: return NONE/, 'const $1 = td.h; if (!Array.isArray($1)) return NONE')
    .replace(/\bval /g, 'const ').replace(/\bvar /g, 'let ')
    .replace(/for \((\w+) in (.+?) until (.+?)\) \{/, 'for (let $1 = Math.trunc($2); $1 < $3; $1++) {')
    .replace(/td\.isNull\("(\w+)"\)/g, '(td.$1 == null)').replace(/td\.optInt\("(\w+)"\)/g, 'td.$1')
    .replace(/h\.optInt\(hr, -1\)/g, '(Number.isInteger(h[hr]) ? h[hr] : -1)').replace(/h\.length\(\)/g, 'h.length').replace(/minOf\(/g, 'Math.min(')
    .replace(/Math\.floorDiv\((.+?), (\d+)L\)/, 'Math.floor(($1) / $2)').replace(/(\d)L\b/g, '$1')
    .replace(/return if \((.+?)\) (\w+) else (\w+)/g, 'return ($1) ? $2 : $3').replace(/^(\s*)if \((.+)\) (\w+) else (.+)$/gm, '$1($2) ? $3 : $4');
  s = s.replace(/const (\w+) = if \((.+?)\) (.+?) else (.+)$/gm, 'const $1 = ($2) ? $3 : $4;');
  try { return new Function(s + '\nreturn { OLD, NIGHT, OVER, NONE, no, same, over, why, tmr };')(); }
  catch (e) { assert.fail('το Day του Core.kt δεν μεταφράζεται πια σε JS (' + e.message + '): άλλαξε και αυτό το test\n' + s); }
}
const td = (f, st = 1000, r = 410) => { const o = { h: Array.from({ length: 24 }, (_, i) => f(i)) }; if (st != null) o.st = st; if (r != null) o.r = r; return o; };

test('Μ10.12: ο κανόνας «γιατί δεν έχει Δείκτη σήμερα» του Wear OS (ίδιος πίνακας με το Swift)', () => {
  const D = kotlinDay(), bad = td(() => -1), dawn = td(i => i === 7 ? 60 : -1), late = td(i => i >= 19 ? 70 : -1);
  assert.deepEqual([D.OLD, D.NIGHT, D.OVER, D.NONE], [0, 1, 2, 3]);
  assert.equal(D.why(bad, false, 600), D.OLD); assert.equal(D.why(null, false, 600), D.OLD);
  assert.equal(D.why(bad, true, 600), D.OVER, 'μένουν ώρες με φως, όλες εκτός ορίων'); assert.equal(D.why(bad, true, 0), D.OVER);
  assert.equal(D.why(dawn, true, 300), D.NONE, 'υπάρχει ακόμη ασφαλής ώρα με φως'); assert.equal(D.why(dawn, true, 479), D.NONE);
  assert.equal(D.why(dawn, true, 480), D.OVER, 'ασφαλής ώρα που πέρασε δεν μετρά');
  assert.equal(D.why(late, true, 600), D.OVER, 'ασφαλείς ώρες μετά το σκοτάδι δεν μετράνε');
  assert.equal(D.why(bad, true, 1030), D.OVER); assert.equal(D.why(bad, true, 1031), D.NIGHT, 'νύχτα από δύση + 31′'); assert.equal(D.why(bad, true, 1439), D.NIGHT);
  assert.equal(D.over(bad, 1030), false); assert.equal(D.over(bad, 1031), true); assert.equal(D.over(null, 1400), false); assert.equal(D.over(td(() => -1, null), 1400), false);
  assert.equal(D.why(null, true, 600), D.NONE); assert.equal(D.why({ st: 1000 }, true, 600), D.NONE); assert.equal(D.why(td(() => 50, null, null), true, 600), D.NONE);
  assert.equal(D.why(td(() => -1, null, null), true, 1380), D.OVER, 'χωρίς ώρα δύσης μετράνε όλες οι ώρες που μένουν');
  assert.equal(D.why({ h: [-1, -1], st: 1000, r: 0 }, true, 600), D.NONE, 'ώρες που λείπουν δεν εφευρίσκονται');
  const t0 = 1798106400;   // 24/12/2026 10:00 UTC
  assert.ok(D.same(t0, t0 + 3600, 120) && !D.same(t0, t0 + 12 * 3600, 120) && D.same(t0, t0 + 12 * 3600, 0) && !D.same(0, t0, 120), 'η τοπική ημερομηνία αποφασίζει');
  assert.ok(!D.same(t0 + 11 * 3600 + 3000, t0 + 12 * 3600 + 600, 120), '23:50 και 00:10 είναι άλλη μέρα');
  assert.equal(D.no(-1, 0), -1);
  assert.ok(D.tmr(true, null) && D.tmr(false, bad) && !D.tmr(false, null) && !D.tmr(false, td(() => 50)) && !D.tmr(false, dawn), 'αύριο μόνο με βαθμό ή αληθινά εκτός ορίων (όχι σε κλειστή περίοδο)');
});

test('Μ10.12: Swift και Kotlin έχουν τον ίδιο κανόνα και το dayOver μένει όπως ήταν', () => {
  const m = SHARED.match(/static let old = (\d)[\s\S]{0,400}?static let night = (\d)[\s\S]{0,400}?static let over = (\d)[\s\S]{0,400}?static let none = (\d)/);
  assert.deepEqual(m && m.slice(1).map(Number), [0, 1, 2, 3]);
  for (const [s, f] of [[CORE, 'Core.kt'], [SHARED, 'Shared.swift']]) {
    assert.match(s, /nowMin \+ 30 > (td\.optInt\("st"\)|st) \+ 60/, f + ': τέλος μέρας = δύση + 30′');
    assert.match(s, /hr \* 60 (>= end \|\| \(hr \+ 1\) \* 60 <= rise|< end && \(hr \+ 1\) \* 60 > rise)/, f + ': ώρα με φως');
  }
  assert.match(ENGK, /fun dayOver\(\): Boolean \{[^\n]*Geo\.nowMin\(\) \+ 30 > st \+ 60 \}/);
  assert.match(ENGS, /func dayOver\(\) -> Bool \{ Day\.isOver\(td\(\), Geo\.nowMin\(\)\) \}/);
  assert.match(SHARED, /var has: Bool; var why: Int = -1 \}/, 'το νέο πεδίο έχει προεπιλογή (ο παλιός initialiser του widget δουλεύει)');
});

test('Μ10.12: «Πάνω από τα όρια» / «εκτός ορίων» για το σήμερα μόνο μέσα από τον κανόνα', () => {
  assert.equal(count(PAGES, 'L.t("TodayWind")'), 1); assert.match(PAGES, /Day\.OVER -> T\(L\.t\("TodayWind"\), 11\.sp, pc\(1\)\)/);
  assert.equal(count(VIEWS, 'L.t("TodayWind")'), 1); assert.match(VIEWS, /if w == Day\.over \{ Tx\(L\.t\("TodayWind"\), 10, pc\(1\)\) \}/);
  assert.equal(count(PAGES, 'L.t("Unsafe")'), 3);
  assert.match(PAGES, /Day\.OVER -> T\(L\.t\("Unsafe"\), big, pc\(1\), bold = true\)/);
  assert.match(PAGES, /if \(isToday\) WhyBig\(why, 22\.sp, 13\.sp\) else T\(L\.t\("Unsafe"\)/);
  assert.match(PAGES, /if \(tmr\) T\(L\.t\("Unsafe"\), 18\.sp, pc\(1\), bold = true\) else WhyBig\(whyNow\(\), 18\.sp, 12\.sp\)/);
  assert.equal(count(VIEWS, 'L.t("Unsafe")'), 3);
  assert.match(VIEWS, /if w == Day\.over \{ Tx\(L\.t\("Unsafe"\), big, pc\(1\), b: true\) \}/);
  assert.match(VIEWS, /else if tmr \{ Tx\(L\.t\("Unsafe"\), 20, pc\(1\), b: true\) \}\s*else \{ WhyBig\(w: whyNow\(\), big: 20, small: 12\) \}/);
  assert.match(VIEWS, /if tmr \{ Tx\(L\.t\("Unsafe"\), 16, pc\(1\), b: true\) \} else \{ WhyBig\(w: whyNow\(\), big: 16, small: 11\) \}/);
  for (const s of [PAGES, VIEWS]) { assert.ok(s.includes('L.t("NightNoScore")') && s.includes('L.t("TodayNoScore")')); assert.doesNotMatch(s, /dayOver\(\)\)? \{? ?T[x]?\(L\.t\("TodayWind"\)/); }
  /* πλακίδιο Wear OS */
  assert.equal(count(TILE, 'L.t("Unsafe")'), 1);
  assert.match(TILE, /val red = !old && \(tmr \|\| wy == Day\.OVER\)/);
  assert.match(TILE, /val no = if \(old\) "–" else if \(red\) L\.t\("Unsafe"\) else if \(wy == Day\.NIGHT\) L\.t\("NightNoScore"\) else L\.t\("TodayNoScore"\)/);
  assert.match(TILE, /else if \(red\) 0xFFFF5A4E\.toInt\(\) else 0xFFC4CDD6\.toInt\(\)/, 'κόκκινο μόνο όταν red');
  assert.match(TILE, /val fcT = fc != null && Day\.same\(gf, now, tz\)\s*val has = fcT && days != null/, 'χθεσινή πρόγνωση δεν δείχνεται ως σήμερα');
  assert.match(TILE, /if \(!Day\.over\(if \(fcT\) fc\?\.optJSONObject\("td"\) else null, nm\)\) \{\s*if \(fresh\) \{[^\n]*\}\s*else if \(bg != null && Day\.same\(gb, now, tz\) && bg\.has\("s"\)/, 'μετά το τέλος της μέρας ο σημερινός βαθμός φεύγει, από όποια πηγή κι αν ήρθε');
  for (const [s, f, n] of [[TILE, 'Surfaces.kt', 1], [PAGES, 'Pages.kt', 2], [VIEWS, 'Views.swift', 2], [SHARED, 'Shared.swift', 1]]) assert.equal(count(s, 'Day.tmr('), n, f + ': το αύριο περνά από το Day.tmr');
  /* widgets Apple Watch */
  assert.equal(count(WIDG, 'L.t("Unsafe")'), 1);
  assert.match(WIDG, /func wRed\(_ d: DayScore\) -> Bool \{ d\.s == nil && \(d\.tomorrow \|\| d\.why == Day\.over\) \}/);
  assert.match(WIDG, /wRed\(d\) \? L\.t\("Unsafe"\) : d\.why == Day\.night \? L\.t\("NightNoScore"\) : L\.t\("TodayNoScore"\)/);
  assert.doesNotMatch(WIDG.slice(WIDG.indexOf('struct AlkWidgetView')), /col\(d\.s\)\)(?!\s*\})|tint\(col\(/, 'τα χρώματα του widget περνούν από το wTint');
  assert.match(WIDG, /let m = st \+ 31 - Day\.mins\(now\)[\s\S]{0,200}es\.append\(AlkEntry\(date: t, d: Score\.today\(at: t\)\)\)/, 'δεύτερη εγγραφή στη δύση + 31′');
  assert.match(SHARED, /if !Day\.isOver\(td, nm\) \{\s*if fresh \{[^\n]*\}\s*else if Day\.same\(gb, ns, tz\), ji\(bg, "s"\) != nil/);
  assert.match(SHARED, /has: false, why: Day\.old\)/);
  /* βαθμός του αύριο ποτέ χωρίς ετικέτα: complication Wear με «ΑΥΡΙΟ», μικρά widgets Apple με «–» */
  assert.match(TILE, /val \(s, w, tmr\) = Surfaces\.today\(\)\s*return make\(request\.complicationType, s, w, tmr\)/); assert.equal(count(TILE, 'if (tmr) L.up(L.t("TmrU"))'), 4);
  assert.match(WIDG, /let sm = d\.tomorrow \? "–" : st, sv = d\.tomorrow \? 0\.0 : Double\(d\.s \?\? 0\), sc: Color = d\.tomorrow \? \.gray : wTint\(d\)/);
  assert.match(WIDG, /"Alkyon " \+ \(d\.tomorrow \? L\.up\(L\.t\("TmrU"\)\) \+ " " : ""\) \+ st/);
});

test('Μ10.14: «Δεν ειδοποιείται η επαφή ασφαλείας» πριν από την έναρξη και μόνο σε έξοδο του ρολογιού', () => {
  assert.match(PAGES, /T\("▶ " \+ L\.t\("TripStart"\)[\s\S]{0,300}if \(E\.phoneTrip\(\) == null\) \{ T\(L\.t\("SafeNo1"\), 10\.sp, hx\(0xF6B744\)\); T\(L\.t\("SafeNo2"\), 10\.sp, hx\(0xF6B744\)\)/);
  assert.match(VIEWS, /L\.t\("TripStart"\)[\s\S]{0,400}if e\.phoneTrip\(\) == nil \{ VStack\(spacing: 0\) \{ Tx\(L\.t\("SafeNo1"\), 9, hx\(0xF6B744\)\); Tx\(L\.t\("SafeNo2"\), 9, hx\(0xF6B744\)\)/);
  assert.match(PAGES, /if \(E\.trip\.tid\.startsWith\("wt"\) && \(E\.catchTs\.isEmpty\(\) \|\| nowS\(\) % 12 < 4\)\) T\(L\.t\("SafeNoShort"\)[^\n]*\n\s*else if \(E\.catchTs\.isNotEmpty\(\)\) T\(L\.t\("LastAgo"/);
  assert.match(VIEWS, /if e\.trip\.tid\.hasPrefix\("wt"\) && \(e\.catchTs\.isEmpty \|\| nowS\(\) % 12 < 4\) \{ Tx\(L\.t\("SafeNoShort"\)[^\n]*\n\s*else if let l = e\.catchTs\.last \{/);
  for (const s of [PAGES, VIEWS]) assert.equal(count(s, 'L.t("SafeNoShort")'), 1);
  /* το αναγνωριστικό εξόδου του ρολογιού αρχίζει ακόμη με «wt» */
  assert.match(CORE, /tid = "wt\$?\{?start/); assert.match(strip(rd('ios/App/AlkyonWatch/Core.swift')), /tid = "wt\\\(start\)"/);
});

test('m-watch-honest: τα νέα κείμενα υπάρχουν ίδια στη γεννήτρια και στα δύο παραγόμενα αρχεία, ΕΛ και EN', () => {
  const gen = rd('watch/gen-strings.py'), kt = rd(W + 'S.kt'), sw = rd('ios/App/AlkyonShared/Strings.swift');
  const want = { NightNoScore: ['Night · no score', 'Νύχτα · χωρίς Δείκτη'], TodayNoScore: ['Today: no score', 'Σήμερα: χωρίς Δείκτη'], SafeNo1: ['Safety contact', 'Δεν ειδοποιείται'],
    SafeNo2: ['won’t be alerted', 'η επαφή ασφαλείας'], SafeNoShort: ['Contact not alerted', 'Επαφή: δεν ειδοποιείται'] };
  for (const [k, [en, el]] of Object.entries(want)) {
    assert.ok(gen.includes(`'${k}': ('${en}', '${el}')`), 'γεννήτρια: ' + k);
    for (const v of [en, el]) { assert.ok(kt.includes(`"${k}" to "${v}",`), 'S.kt: ' + k + ' = ' + v); assert.ok(sw.includes(`"${k}": "${v}",`), 'Strings.swift: ' + k + ' = ' + v); }
    assert.ok(el.length <= 23 && en.length <= 23, k + ': χωρά σε μία γραμμή του ρολογιού');
  }
  assert.ok(!rd('watch/strings-garmin.json').includes('NightNoScore'), 'το αρχείο κειμένων του Garmin δεν αλλάζει (Μ10.02)');
});
