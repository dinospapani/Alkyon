// Μ10.22 (m-watch-quiet, Dinos 24/12/2026 22:09): ώρες ησυχίας 23:00–07:00 (ώρα ρολογιού) για τις τρεις ειδοποιήσεις παρασκηνίου του ρολογιού
// (καλύτερη ώρα, καμπές πίεσης, πίεση 3 ωρών), εκτός σε έξοδο ή επιτήρηση άγκυρας· ακολουθεί τον διακόπτη «Ησυχία τη νύχτα» του κινητού (aq από τον
// server, ΜΟΝΟ στην απάντηση παρασκηνίου)· διακόπτης ρολογιού «Και τη νύχτα» μόνο για την καλύτερη ώρα.
// Τρέχει σε κάθε push. ΔΕΝ μεταγλωττίζει Kotlin / Swift: το object Quiet του Kotlin μεταφράζεται σε JS και τρέχει· ο ίδιος πίνακας τρέχει στο
// πραγματικό Swift (watch/tests/main.swift, workflow «Alkyon watches»). Ο server τρέχει αληθινός, με ψεύτικη βάση και ψεύτικο καιρό.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './harness.mjs';
import { loadNew, fakeMeteo } from './score-load.mjs';

const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, '')).split('\n').map(l => l.replace(/(^|\s)\/\/.*$/, '$1')).join('\n');
const W_ = 'android/wear/src/main/java/com/alkyonfishing/app/wear/';
const CORE = strip(rd(W_ + 'Core.kt')), SRVK = strip(rd(W_ + 'Services.kt')), SHARED = strip(rd('ios/App/AlkyonShared/Shared.swift')), SRVS = strip(rd('ios/App/AlkyonWatch/Services.swift'));
const MENK = strip(rd(W_ + 'ui/Menus.kt')), MENS = strip(rd('ios/App/AlkyonWatch/Menus.swift'));

function kotlinQuiet() {
  const a = CORE.indexOf('object Quiet {'); assert.ok(a > 0, 'δεν βρέθηκε το object Quiet στο Core.kt');
  let s = CORE.slice(a + 'object Quiet {'.length, CORE.indexOf('\n}', a));
  s = s.replace(/fun (\w+)\(([^)]*)\): \w+ = (.*)$/gm, (m, n, p, e) => `function ${n}(${p.replace(/: [\w?]+/g, '')}) { return ${e.replace(/if \(([^()]+)\) (\w+) else /g, '($1) ? $2 : ')}; }`);
  assert.doesNotMatch(s, /\bfun \b|\bif \(|\belse\b/, 'έμεινε Kotlin αμετάφραστο: ο έλεγχος δεν θα ήταν αληθινός');
  return new Function(s + '\nreturn { hours, keep, mute };')();
}
const HM = (h, m) => h * 60 + m;

test('m-watch-quiet: ο κανόνας (Kotlin σε JS): όρια 22:59 / 23:00 / 06:59 / 07:00 και όλοι οι συνδυασμοί', () => {
  const Q = kotlinQuiet();
  assert.equal(Q.hours(HM(22, 59)), false); assert.equal(Q.hours(HM(23, 0)), true); assert.equal(Q.hours(HM(23, 59)), true); assert.equal(Q.hours(0), true);
  assert.equal(Q.hours(HM(6, 59)), true); assert.equal(Q.hours(HM(7, 0)), false); assert.equal(Q.hours(HM(12, 0)), false);
  let n = 0;
  for (const m of [HM(22, 59), HM(23, 0), HM(2, 0), HM(4, 30), HM(6, 59), HM(7, 0), HM(15, 0)]) for (const aq of [-1, 0, 1, 2, 7]) for (const awake of [false, true]) for (const best of [false, true]) for (const night of [false, true]) {
    const inQ = m >= 1380 || m < 420, want = inQ && aq !== 0 && !awake && !(best && night);
    assert.equal(Q.mute(m, aq, awake, best, night), want, JSON.stringify({ m, aq, awake, best, night })); n++; }
  assert.equal(n, 280);
  /* τα σημαντικά, με λόγια */
  assert.equal(Q.mute(HM(4, 30), 1, false, true, false), true, 'αυγή, ησυχία ανοιχτή, χωρίς «Και τη νύχτα»: η καλύτερη ώρα σιγεί');
  assert.equal(Q.mute(HM(4, 30), 1, false, true, true), false, 'με «Και τη νύχτα» η καλύτερη ώρα έρχεται');
  assert.equal(Q.mute(HM(4, 30), 1, false, false, true), true, 'το «Και τη νύχτα» ΔΕΝ ανοίγει την πίεση');
  assert.equal(Q.mute(HM(2, 0), 0, false, false, false), false, 'ο χρήστης έκλεισε την ησυχία στο κινητό: όλα έρχονται');
  assert.equal(Q.mute(HM(2, 0), -1, false, false, false), true, 'άγνωστο (ποτέ δεν ήρθε απάντηση) = ησυχία ανοιχτή');
  assert.equal(Q.mute(HM(2, 0), 1, true, false, false), false, 'σε έξοδο ή με άγκυρα το ρολόι ειδοποιεί κανονικά');
  assert.equal(Q.mute(HM(7, 0), 1, false, false, false), false, 'στις 07:00 τελειώνει');
  assert.equal(Q.keep(0, 1), 0); assert.equal(Q.keep(1, 0), 1); assert.equal(Q.keep(-1, 0), 0, 'δεν ήρθε aq: μένει ό,τι ήξερε'); assert.equal(Q.keep(-1, -1), -1); assert.equal(Q.keep(2, 1), 1, 'άγνωστη τιμή: μένει το παλιό');
  /* το Swift έχει τον ίδιο κανόνα, γραμμή προς γραμμή */
  assert.match(SHARED, /static func hours\(_ m: Int\) -> Bool \{ m >= 1380 \|\| m < 420 \}/);
  assert.match(SHARED, /static func keep\(_ got: Int, _ old: Int\) -> Int \{ \(got == 0 \|\| got == 1\) \? got : old \}/);
  assert.match(SHARED, /static func mute\(_ m: Int, _ aq: Int, _ awake: Bool, _ best: Bool, _ night: Bool\) -> Bool \{ hours\(m\) && aq != 0 && !awake && !\(best && night\) \}/);
  assert.match(CORE, /fun mute\(m: Int, aq: Int, awake: Boolean, best: Boolean, night: Boolean\): Boolean = hours\(m\) && aq != 0 && !awake && !\(best && night\)/);
});

test('m-watch-quiet: τα ρολόγια κόβουν μόνο εμφάνιση και σημάδι· ο υπόλοιπος έλεγχος τρέχει· ασφάλεια και έξοδος δεν περνούν από τον κανόνα', () => {
  /* Wear OS */
  assert.match(SRVK, /val qm = Geo\.nowMin\(\); val awake = Engine\.trip\.active \|\| Engine\.anchor != null/);
  assert.match(SRVK, /if \(abs\(d\) >= thr && now - fired\.optLong\(key, 0\) > 3 \* 3600 && !Quiet\.mute\(qm, P\.i\("aq"\) \?: -1, awake, false, false\)\) \{\s*fired\.put\(key, now\)/, 'πίεση: σημάδι μόνο όταν δεν σιγεί');
  assert.match(SRVK, /val aq = Quiet\.keep\(if \(d\.has\("aq"\)\) d\.optInt\("aq", -1\) else -1, P\.i\("aq"\) \?: -1\)\s*P\.setI\("aq", if \(aq >= 0\) aq else null\)/);
  assert.match(SRVK, /if \(db in 1\.\.2700 && !fired\.has\(key\) && !Quiet\.mute\(qm, aq, awake, true, P\.b\("bestNight"\)\)\) \{ fired\.put\(key, now\)/, 'καλύτερη ώρα: σημάδι μόνο όταν δεν σιγεί');
  assert.match(SRVK, /if \(P\.b\("turnAlert"\) && tn != null && !Quiet\.mute\(qm, aq, awake, false, false\)\) for/, 'καμπές: ο βρόχος (και τα σημάδια του) δεν τρέχει στην ησυχία');
  assert.equal(SRVK.split('Quiet.mute(').length - 1, 3, 'ακριβώς τρεις χρήσεις: πίεση, καλύτερη ώρα, καμπές');
  { const a = SRVK.indexOf('class AlertWorker'), b = SRVK.indexOf('companion object', a), body = SRVK.slice(a, b);
    for (const must of ['Baro.store(', 'P.put("bgd"', 'Surfaces.update(c)', 'P.setI("ath"', 'P.put("fired", fired)', 'Sender.flush()']) assert.ok(body.includes(must), 'ο έλεγχος παρασκηνίου κρατά το ' + must);
    assert.doesNotMatch(body, /if \([^)]*Quiet\.[^)]*\) return/, 'η ησυχία δεν σταματά τον έλεγχο'); }
  { const a = SRVK.indexOf('object Notify'), b = SRVK.indexOf('\nclass ', a), body = SRVK.slice(a, b);
    assert.ok(body.includes('fun alarm(') || body.includes('CH_ALARM'), 'ο συναγερμός άγκυρας υπάρχει'); assert.ok(!body.includes('Quiet.'), 'συναγερμός άγκυρας / ειδοποίηση εξόδου δεν ρωτούν την ησυχία'); }
  assert.match(SRVK, /if \(P\.b\("turnAlert"\) \|\| P\.b\("bestAlert"\) \|\| \(P\.b\("pressAlert"\) && P\.linked\(\) && Quiet\.hours\(qm\)\)\) \{/, 'μόνο πίεση: μέσα στην ησυχία και με κωδικό ρωτά τον server, για να μάθει τον διακόπτη του κινητού');
  assert.match(SRVS, /if P\.b\("turnAlert"\) \|\| P\.b\("bestAlert"\) \|\| \(P\.b\("pressAlert"\) && P\.linked && Quiet\.hours\(qm\)\) \{/);
  /* Apple Watch */
  assert.match(SRVS, /let qm = Day\.mins\(Date\(\)\), awake = Engine\.shared\.trip\.active \|\| Engine\.shared\.anchor != nil/);
  assert.match(SRVS, /if abs\(d\) >= thr && now - \(ji\(fired, key\) \?\? 0\) > 3 \* 3600 && !Quiet\.mute\(qm, P\.i\("aq"\) \?\? -1, awake, false, false\) \{\s*fired\[key\] = now/);
  assert.match(SRVS, /let aq = Quiet\.keep\(ji\(d, "aq"\) \?\? -1, P\.i\("aq"\) \?\? -1\)\s*P\.setI\("aq", aq >= 0 \? aq : nil\)/);
  assert.match(SRVS, /if db > 0 && db <= 2700 && fired\[key\] == nil && !Quiet\.mute\(qm, aq, awake, true, P\.b\("bestNight"\)\) \{ fired\[key\] = now/);
  assert.match(SRVS, /if P\.b\("turnAlert"\) && !Quiet\.mute\(qm, aq, awake, false, false\) \{/);
  assert.equal(SRVS.split('Quiet.mute(').length - 1, 3);
  { const a = SRVS.indexOf('static func run() async'), b = SRVS.indexOf('\n}', a), body = SRVS.slice(a, b);
    for (const must of ['Baro.store(', 'P.put("bgd", d)', 'reloadAllTimelines()', 'P.setI("ath"', 'P.put("fired", fired)', 'Sender.flush()']) assert.ok(body.includes(must), 'ο έλεγχος παρασκηνίου κρατά το ' + must);
    assert.doesNotMatch(body, /Quiet\.[^\n]*\{ return \}/, 'η ησυχία δεν σταματά τον έλεγχο'); }
  /* κανένα άλλο αρχείο ρολογιού δεν ρωτά την ησυχία (έξοδος, SOS, άγκυρα, οθόνες) */
  for (const f of ['Engine.kt', 'Surfaces.kt', 'ui/Pages.kt', 'ui/MainActivity.kt']) assert.ok(!rd(W_ + f).includes('Quiet.'), f);
  for (const f of ['Engine.swift', 'Views.swift', 'Core.swift', 'AlkyonWatchApp.swift']) assert.ok(!rd('ios/App/AlkyonWatch/' + f).includes('Quiet.'), f);
  /* άλλος κωδικός ή αποσύνδεση: ο διακόπτης του προηγούμενου λογαριασμού δεν μένει */
  assert.match(CORE, /if \(c != code\) setI\("aq", null\)/);
  assert.match(SHARED, /if c != clean\(ud\.string\(forKey: "code"\) \?\? ""\) \{ ud\.removeObject\(forKey: "aq"\) \}/);
  { const a = CORE.indexOf('set(v) { val c ='), b = CORE.indexOf('setS("code", c)', a); assert.ok(a > 0 && b > a && CORE.slice(a, b).includes('setI("aq", null)') && CORE.slice(a, b).includes('setI("ath", null)'), 'και τα δύο σβήνονται ΠΡΙΝ γραφτεί ο νέος κωδικός'); }
  { const a = SHARED.indexOf('set { let c = clean(newValue)'), b = SHARED.indexOf('ud.set(c, forKey: "code")', a); assert.ok(a > 0 && b > a && SHARED.slice(a, b).includes('forKey: "aq"') && SHARED.slice(a, b).includes('forKey: "ath"')); }
});

test('m-watch-quiet: ο διακόπτης «Και τη νύχτα (23–07)» φαίνεται μόνο με ανοιχτή τη βασική ειδοποίηση· κλειστός από προεπιλογή· κείμενα', () => {
  assert.match(MENK, /item \{ Toggle\(L\.t\("SetBest"\), "bestAlert", sched\) \}\s*if \(P\.b\("bestAlert"\)\) item \{ Toggle\(L\.t\("SetBestN"\), "bestNight"\) \}/);
  assert.match(MENS, /tg\(L\.t\("SetBest"\), "bestAlert"\)\s*if P\.b\("bestAlert"\) \{ tg\(L\.t\("SetBestN"\), "bestNight"\) \}/);
  assert.doesNotMatch(rd(W_ + 'Core.kt'), /"bestNight" to true/); assert.doesNotMatch(rd('ios/App/AlkyonShared/Shared.swift'), /"bestNight": true/);
  const sk = rd(W_ + 'S.kt'), ss = rd('ios/App/AlkyonShared/Strings.swift');
  for (const s of [sk, ss]) assert.ok(s.includes('Και τη νύχτα (23–07)') && s.includes('Also at night (23–07)'));
  assert.ok(!rd('watch/strings-garmin.json').includes('SetBestN'), 'το αρχείο του Garmin δεν αλλάζει');
});

/* ---------- server ---------- */
const NOW = '2026-11-09T04:00:00Z';
process.env.SUPABASE_URL = 'https://x.supabase.co'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'k';
let seq = 0;
async function load() {
  const tmp = path.join(ROOT, 'tests', 'unit', '.tmp-wq-' + process.pid + '-' + (seq++) + '.mjs');
  fs.writeFileSync(tmp, rd('watch-index.ts'));
  try { return await import(pathToFileURL(tmp).href); } finally { fs.unlinkSync(tmp); }
}
const res = (o, st = 200) => ({ ok: st < 300, status: st, json: async () => o, text: async () => JSON.stringify(o) });
/* ψεύτικη βάση: κάθε κωδικός είναι άλλος χρήστης· subs[χρήστης] = γραμμές push_subs· 'fail' = κάθε ανάγνωση αποτυγχάνει· {col:[…]} = η στήλη threshold δεν διαβάζεται, η δεύτερη ανάγνωση πετυχαίνει */
function world(subs) {
  const M = fakeMeteo(51), seen = [];
  const F = async (url, opt = {}) => { url = String(url); const u = new URL(url);
    if (url.includes('open-meteo')) return M(url);
    if (u.pathname.endsWith('/watch_links')) { if ((opt.method || 'GET') === 'PATCH') return res({}, 204); const c = (/code=eq\.([A-Z0-9]+)/.exec(u.search) || [])[1]; return res(subs[c] === undefined ? [] : [{ user_id: 'u-' + c, lang: 'el', last_used_at: new Date(Date.parse(NOW)).toISOString() }]); }
    if (u.pathname.endsWith('/push_subs')) { seen.push(u.search); const c = (/user_id=eq\.u-([A-Z0-9]+)/.exec(u.search) || [])[1], v = subs[c];
      if (v === 'fail') return res({ message: 'x' }, 400);
      if (v && !Array.isArray(v) && v.col) return u.search.includes('threshold') ? res({ message: 'x' }, 400) : res(v.col);
      return res(v || []); }
    return res([]); };
  return { F, seen };
}
async function withScore(fn) { const L = loadNew({ now: NOW, storage: null }); globalThis.__ALKYON_PF = L.PF; globalThis.AlkyonScore = L.AS; try { return await fn(); } finally { delete globalThis.__ALKYON_PF; delete globalThis.AlkyonScore; } }
const get = async (W, F, q) => { const r = await W.handle(new Request('https://x/functions/v1/watch?lat=44.09&lon=-123.16' + q), F, Date.parse(NOW)); return { st: r.status, j: await r.json() }; };
const pl = (quiet, extra = {}) => ({ id: 'a', name: 'A', lat: 44.09, lon: -123.16, quiet, ...extra });

test('m-watch-quiet server: ο διακόπτης ησυχίας του κινητού φτάνει ως aq μόνο στο παρασκήνιο, ανά χρήστη', async () => {
  await withScore(async () => {
    const W = await load();
    const w = world({ AAAA2345: [{ threshold: 53, places: [pl('on')] }], BBBB2345: [{ threshold: 62, places: [pl('off')] }], CCCC2345: [{ threshold: 56, places: [pl('on'), pl('off', { id: 'b' })] }],
      DDDD2345: [{ threshold: 56, places: [] }], EEEE2345: [], FFFF2345: 'fail', GGGG2345: [{ threshold: 56, places: [pl(undefined)] }], HHHH2345: [{ threshold: 56 }],
      IIII2345: { col: [{ places: [pl('off')] }] }, JJJJ2345: { col: [] }, KKKK2345: { message: 'not a list' }, LLLL2345: [{ threshold: 56, places: [pl('on', { night: 'on' })] }] });
    const a = await get(W, w.F, '&bg=1&code=AAAA2345'); assert.equal(a.st, 200); assert.equal(a.j.aq, 1); assert.equal(a.j.ath, 53, 'το όριο του m-watch-bestthr μένει');
    /* ίδια θέση, άλλος χρήστης, μέσα στα 30′ της κρυφής μνήμης: το aq ΔΕΝ διαρρέει από τον έναν στον άλλον */
    const b = await get(W, w.F, '&bg=1&code=BBBB2345'); assert.equal(b.j.aq, 0, 'ο χρήστης έκλεισε την ησυχία'); assert.equal(b.j.ath, 62);
    assert.equal((await get(W, w.F, '&bg=1&code=AAAA2345')).j.aq, 1);
    assert.equal((await get(W, w.F, '&bg=1&code=CCCC2345')).j.aq, 0, 'ίδιος κανόνας με το κινητό: κλειστή όταν ΚΑΠΟΙΑ τοποθεσία γράφει off');
    assert.equal((await get(W, w.F, '&bg=1&code=DDDD2345')).j.aq, 1, 'γραμμή χωρίς τοποθεσίες: ανοιχτή');
    const e = await get(W, w.F, '&bg=1&code=EEEE2345'); assert.equal(e.j.aq, 1, 'καμία γραμμή (κλειστές ειδοποιήσεις κινητού): ησυχία ανοιχτή'); assert.equal(e.j.ath, 0);
    const f = await get(W, w.F, '&bg=1&code=FFFF2345'); assert.ok(!('aq' in f.j) && !('ath' in f.j), 'αποτυχία ανάγνωσης → κανένα πεδίο (το ρολόι κρατά ό,τι ήξερε)');
    assert.equal((await get(W, w.F, '&bg=1&code=GGGG2345')).j.aq, 1, 'τοποθεσία χωρίς πεδίο quiet (παλιά εφαρμογή): ανοιχτή');
    assert.equal((await get(W, w.F, '&bg=1&code=HHHH2345')).j.aq, 1, 'γραμμή χωρίς places');
    const i = await get(W, w.F, '&bg=1&code=IIII2345'); assert.equal(i.j.aq, 0, 'η στήλη threshold δεν διαβάζεται, η δεύτερη ανάγνωση δίνει τον διακόπτη'); assert.ok(!('ath' in i.j));
    assert.equal((await get(W, w.F, '&bg=1&code=JJJJ2345')).j.aq, 1, 'δεύτερη ανάγνωση χωρίς γραμμή');
    const k = await get(W, w.F, '&bg=1&code=KKKK2345'); assert.ok(!('aq' in k.j), 'απάντηση που δεν είναι λίστα → κανένα aq');
    assert.equal((await get(W, w.F, '&bg=1&code=LLLL2345')).j.aq, 1, 'το «ειδοποίησέ με τη νύχτα…» του κινητού δεν αλλάζει το aq');
    const anon = await get(W, w.F, '&bg=1'); assert.equal(anon.st, 200); assert.ok(!('aq' in anon.j), 'χωρίς κωδικό κανένα aq');
    assert.ok(!('aq' in (await get(W, w.F, '&bg=1&code=ZZZZ2345')).j), 'άγνωστος κωδικός: κανένα aq');
    /* πλήρες και ελαφρύ ρώτημα δεν αλλάζουν */
    const full = await get(W, w.F, '&code=BBBB2345'); assert.equal(full.st, 200); assert.ok(!('aq' in full.j) && !('ath' in full.j));
    assert.ok(!('aq' in (await get(W, w.F, '&lite=1&code=BBBB2345')).j), 'το ελαφρύ ρώτημα του Garmin δεν αλλάζει');
    /* η μικρή απάντηση έχει μόνο τα γνωστά πεδία + ath + aq (+ pl όταν υπάρχει) */
    for (const key of Object.keys(b.j)) assert.ok(['ok', 'tn', 'p', 's', 'w', 'bw', 'pl', 'ath', 'aq'].includes(key), 'απρόσμενο πεδίο ' + key);
    assert.ok(w.seen.every(s => !/quiet/.test(s)), 'καμία νέα ανάγνωση: ο διακόπτης έρχεται με την ίδια γραμμή');
    assert.ok(w.seen.length > 0 && w.seen.every(s => /order=updated_at\.desc\.nullslast&limit=1/.test(s)), 'πάντα η πιο πρόσφατη γραμμή, όπως στις ειδοποιήσεις του κινητού');
    /* η βάση δεν απαντά καθόλου (σφάλμα δικτύου): κανένα πεδίο, και η πρόγνωση έρχεται κανονικά */
    const F2 = async (url, opt) => { if (new URL(String(url)).pathname.endsWith('/push_subs')) throw new Error('net'); return w.F(url, opt); };
    const t = await get(W, F2, '&bg=1&code=AAAA2345'); assert.equal(t.st, 200); assert.ok(!('aq' in t.j) && !('ath' in t.j));
  });
});

test('m-watch-quiet server: aqOf, και το παράγωγο αρχείο της function έχει την αλλαγή', async () => {
  const W = await load();
  assert.equal(W.aqOf(null), undefined); assert.equal(W.aqOf({}), undefined); assert.equal(W.aqOf({ ps: 1, row: true }), undefined, 'χωρίς δική του επιβεβαίωση ανάγνωσης κανένα aq');
  assert.equal(W.aqOf({ qs: 1, qrow: false }), 1); assert.equal(W.aqOf({ qs: 1, qrow: true, q: true }), 0); assert.equal(W.aqOf({ qs: 1, qrow: true, q: false }), 1);
  const b = rd('watch-edge-index.ts');
  assert.ok(b.includes('export function aqOf(o)') && b.includes('const aq = bg && us ? aqOf(po) : undefined;'));
  assert.equal(b.split('J(withAth(withPl(small(await withDue(').length - 1, 3, 'οι τρεις επιστροφές του GET περνούν από το ίδιο περιτύλιγμα');
});

test('m-watch-quiet server: και η παλιά πρόγνωση (όταν ο καιρός δεν απαντά) φέρνει το aq του χρήστη', async () => {
  await withScore(async () => {
    const W = await load(); const M = fakeMeteo(51); let down = false;
    const F = async (url, opt = {}) => { url = String(url); const u = new URL(url);
      if (url.includes('open-meteo')) { if (down) return res({ error: true }, 503); return M(url); }
      if (u.pathname.endsWith('/watch_links')) { if ((opt.method || 'GET') === 'PATCH') return res({}, 204); return res([{ user_id: 'u-1', lang: 'el', last_used_at: new Date(Date.parse(NOW)).toISOString() }]); }
      if (u.pathname.endsWith('/push_subs')) return res([{ threshold: 59, places: [pl('off')] }]);
      return res([]); };
    const at = (ms) => W.handle(new Request('https://x/functions/v1/watch?lat=44.09&lon=-123.16&bg=1&code=AAAA2345'), F, Date.parse(NOW) + ms);
    const a = await (await at(0)).json(); assert.equal(a.aq, 0);
    down = true; const r = await at(31 * 60e3); assert.equal(r.status, 200); const b = await r.json(); assert.equal(b.aq, 0); assert.equal(b.ath, 59);
  });
});
