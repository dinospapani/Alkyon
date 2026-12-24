// Ε10.6 / Μ10.11 (m-watch-bestthr, Dinos 24/12/2026 18:21): η ειδοποίηση «καλύτερη ώρα σε λίγο» του ρολογιού ακολουθεί το όριο «Καλή μέρα»
// του κινητού (push_subs.threshold), αλλιώς 56· ως τώρα σταθερό 60. Ο server στέλνει το όριο ως «ath», ΜΟΝΟ στην απάντηση παρασκηνίου.
// Τρέχει σε κάθε push. ΔΕΝ μεταγλωττίζει Kotlin / Swift: το object Best του Kotlin μεταφράζεται σε JS και τρέχει· ο ίδιος πίνακας τρέχει
// στο πραγματικό Swift (watch/tests/main.swift, workflow «Alkyon watches»). Ο server τρέχει αληθινός, με ψεύτικη βάση και ψεύτικο καιρό.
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

function kotlinBest() {
  const a = CORE.indexOf('object Best {'); assert.ok(a > 0, 'δεν βρέθηκε το object Best στο Core.kt');
  let s = CORE.slice(a + 'object Best {'.length, CORE.indexOf('\n}', a));
  s = s.replace(/fun (\w+)\(([^)]*)\): \w+ = (.*)$/gm, (m, n, p, e) => `function ${n}(${p.replace(/: [\w?]+/g, '')}) { return ${e.replace(/if \(([^()]+)\) (\w+) else /g, '($1) ? $2 : ')}; }`);
  assert.doesNotMatch(s, /\bfun \b|\bif \(|\belse\b/, 'έμεινε Kotlin αμετάφραστο: ο έλεγχος δεν θα ήταν αληθινός');
  return new Function(s + '\nreturn { thr, keep };')();
}

test('m-watch-bestthr: ο κανόνας του ρολογιού (Kotlin σε JS): όριο κινητού 50..62, αλλιώς 56· τι κρατά το ρολόι', () => {
  const B = kotlinBest();
  for (const v of [50, 53, 56, 59, 62]) assert.equal(B.thr(v), v);
  for (const v of [0, -1, 49, 63, 70, 75, 100]) assert.equal(B.thr(v), 56);
  assert.equal(B.keep(53, 62), 53); assert.equal(B.keep(62, 0), 62);
  assert.equal(B.keep(0, 62), 0, '0 από τον server = το κινητό δεν έχει όριο → σβήνει'); assert.equal(B.thr(B.keep(0, 62)), 56);
  assert.equal(B.keep(-1, 62), 62, 'δεν ήρθε ath (σφάλμα βάσης, παλιός server): μένει ό,τι ήξερε το ρολόι');
  assert.equal(B.keep(49, 59), 59); assert.equal(B.keep(70, 53), 53); assert.equal(B.keep(-1, 0), 0);
  assert.ok(59 >= B.thr(59) && !(58 >= B.thr(59)), 'βαθμός ίσος με το όριο δονεί, ένας κάτω όχι');
});
test('m-watch-bestthr: τα δύο ρολόγια χρησιμοποιούν τον κανόνα και όχι πια το 60', () => {
  assert.match(SRVK, /val ath = Best\.keep\(if \(d\.has\("ath"\)\) d\.optInt\("ath", -1\) else -1, P\.i\("ath"\) \?: 0\)/);
  assert.match(SRVK, /P\.setI\("ath", if \(ath > 0\) ath else null\)/);
  assert.match(SRVK, /bw\.optInt\("s", 0\) >= Best\.thr\(ath\)/); assert.doesNotMatch(SRVK, /optInt\("s", 0\) >= 60/);
  assert.match(SRVS, /let ath = Best\.keep\(ji\(d, "ath"\) \?\? -1, P\.i\("ath"\) \?\? 0\)/);
  assert.match(SRVS, /P\.setI\("ath", ath > 0 \? ath : nil\)/);
  assert.match(SRVS, /\(ji\(bw, "s"\) \?\? 0\) >= Best\.thr\(ath\)/); assert.doesNotMatch(SRVS, /\?\? 0\) >= 60/);
  assert.match(CORE, /if \(c != code\) setI\("ath", null\)/, 'άλλος κωδικός ή αποσύνδεση σβήνει το αποθηκευμένο όριο');
  assert.match(SHARED, /if c != clean\(ud\.string\(forKey: "code"\) \?\? ""\) \{ ud\.removeObject\(forKey: "ath"\) \}/);
  assert.match(SHARED, /static func thr\(_ a: Int\) -> Int \{ \(a >= 50 && a <= 62\) \? a : 56 \}/);
  assert.match(SHARED, /static func keep\(_ got: Int, _ old: Int\) -> Int \{ \(got >= 50 && got <= 62\) \? got : \(got == 0 \? 0 : old\) \}/);
});
test('m-watch-bestthr: το κείμενο του διακόπτη δεν υπόσχεται πια «30 λεπτά» (ο κανόνας είναι 1–45′)', () => {
  const sk = rd(W_ + 'S.kt'), ss = rd('ios/App/AlkyonShared/Strings.swift');
  for (const s of [sk, ss]) { assert.ok(s.includes('Ειδοποίηση λίγο πριν από την καλύτερη ώρα') && s.includes('Alert shortly before the best time')); assert.ok(!s.includes('30 λεπτά πριν την καλύτερη') && !s.includes('30 min before the best')); }
  assert.ok(rd('watch/strings-garmin.json').includes('Alert 30 min before the best time'), 'το αρχείο του Garmin δεν αλλάζει');
});

/* ---------- server ---------- */
const NOW = '2026-11-09T04:00:00Z';
process.env.SUPABASE_URL = 'https://x.supabase.co'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'k';
let seq = 0;
async function load() {
  const tmp = path.join(ROOT, 'tests', 'unit', '.tmp-bt-' + process.pid + '-' + (seq++) + '.mjs');
  fs.writeFileSync(tmp, rd('watch-index.ts'));
  try { return await import(pathToFileURL(tmp).href); } finally { fs.unlinkSync(tmp); }
}
const res = (o, st = 200) => ({ ok: st < 300, status: st, json: async () => o, text: async () => JSON.stringify(o) });
/* ψεύτικη βάση: κάθε κωδικός είναι άλλος χρήστης· subs[χρήστης] = γραμμές push_subs, 'fail' = η ανάγνωση αποτυγχάνει */
function world(subs) {
  const M = fakeMeteo(51), seen = [];
  const F = async (url, opt = {}) => { url = String(url); const u = new URL(url);
    if (url.includes('open-meteo')) return M(url);
    if (u.pathname.endsWith('/watch_links')) { if ((opt.method || 'GET') === 'PATCH') return res({}, 204); const c = (/code=eq\.([A-Z0-9]+)/.exec(u.search) || [])[1]; return res(subs[c] === undefined ? [] : [{ user_id: 'u-' + c, lang: 'el', last_used_at: new Date(Date.parse(NOW)).toISOString() }]); }
    if (u.pathname.endsWith('/push_subs')) { seen.push(u.search); const c = (/user_id=eq\.u-([A-Z0-9]+)/.exec(u.search) || [])[1]; if (subs[c] === 'fail') return res({ message: 'x' }, 400); return res(subs[c] || []); }
    return res([]); };
  return { F, seen };
}
async function withScore(fn) { const L = loadNew({ now: NOW, storage: null }); globalThis.__ALKYON_PF = L.PF; globalThis.AlkyonScore = L.AS; try { return await fn(); } finally { delete globalThis.__ALKYON_PF; delete globalThis.AlkyonScore; } }
const get = async (W, F, q) => { const r = await W.handle(new Request('https://x/functions/v1/watch?lat=44.09&lon=-123.16' + q), F, Date.parse(NOW)); return { st: r.status, j: await r.json() }; };

test('m-watch-bestthr server: το όριο του κινητού φτάνει ως ath μόνο στο παρασκήνιο· παλιές τιμές μετατρέπονται· χωρίς γραμμή 0· αποτυχία = κανένα', async () => {
  await withScore(async () => {
    const W = await load();
    const w = world({ AAAA2345: [{ places: [], threshold: 53 }], BBBB2345: [{ places: [], threshold: 62 }], CCCC2345: [{ places: [], threshold: 75 }], DDDD2345: [{ places: [], threshold: 70 }], EEEE2345: [], FFFF2345: 'fail', GGGG2345: [{ places: [], threshold: 40 }], HHHH2345: [{ places: [], threshold: 63 }], IIII2345: [{ places: [], threshold: 85 }], JJJJ2345: [{ places: [], threshold: null }], KKKK2345: { message: 'odd' } });
    const a = await get(W, w.F, '&bg=1&code=AAAA2345'); assert.equal(a.st, 200); assert.equal(a.j.ath, 53);
    assert.match(w.seen[0], /select=places,threshold,updated_at/); assert.match(w.seen[0], /order=updated_at\.desc\.nullslast&limit=1/);
    /* ίδια θέση, άλλος χρήστης, μέσα στα 30′ της κρυφής μνήμης: το ath ΔΕΝ διαρρέει από τον έναν στον άλλον */
    assert.equal((await get(W, w.F, '&bg=1&code=BBBB2345')).j.ath, 62);
    assert.equal((await get(W, w.F, '&bg=1&code=AAAA2345')).j.ath, 53);
    assert.equal((await get(W, w.F, '&bg=1&code=CCCC2345')).j.ath, 56, 'παλιά προεπιλογή 75 → 56');
    assert.equal((await get(W, w.F, '&bg=1&code=DDDD2345')).j.ath, 56, 'παλιά κλίμακα 70 → 56');
    assert.equal((await get(W, w.F, '&bg=1&code=EEEE2345')).j.ath, 0, 'η ανάγνωση πέτυχε, καμία γραμμή → 0 (το ρολόι πάει στο 56)');
    assert.ok(!('ath' in (await get(W, w.F, '&bg=1&code=FFFF2345')).j), 'αποτυχία ανάγνωσης → κανένα ath (το ρολόι κρατά ό,τι ήξερε)');
    assert.equal((await get(W, w.F, '&bg=1&code=GGGG2345')).j.ath, 50, 'τιμή κάτω από την κλίμακα → 50');
    assert.equal((await get(W, w.F, '&bg=1&code=HHHH2345')).j.ath, 62, '63 → 62'); assert.equal((await get(W, w.F, '&bg=1&code=IIII2345')).j.ath, 62, 'παλιό 85 → 62');
    assert.equal((await get(W, w.F, '&bg=1&code=JJJJ2345')).j.ath, 56, 'γραμμή χωρίς τιμή → 56, όπως το κινητό');
    assert.ok(!('ath' in (await get(W, w.F, '&bg=1&code=KKKK2345')).j), 'απάντηση που δεν είναι λίστα → κανένα ath');
    const anon = await get(W, w.F, '&bg=1'); assert.equal(anon.st, 200); assert.ok(!('ath' in anon.j), 'χωρίς κωδικό κανένα ath');
    const dead = await get(W, w.F, '&bg=1&code=ZZZZ2345'); assert.ok(!('ath' in dead.j), 'άγνωστος κωδικός: κανένα ath');
    /* το πλήρες ρώτημα (ανοιχτή εφαρμογή ρολογιού) δεν αλλάζει: το «at» μένει ώρα και δεν υπάρχει ath */
    const full = await get(W, w.F, '&code=AAAA2345'); assert.equal(full.st, 200); assert.ok(!('ath' in full.j)); assert.match(String(full.j.at), /^\d\d:\d\d$/);
    const lite = await get(W, w.F, '&lite=1&code=AAAA2345'); assert.ok(!('ath' in lite.j), 'το ελαφρύ ρώτημα του Garmin δεν αλλάζει');
    /* το πλήρες ρώτημα μένει ίδιο πριν και μετά από ρώτημα παρασκηνίου (η κρυφή μνήμη δεν λερώνεται) */
    await get(W, w.F, '&bg=1&code=BBBB2345'); const full2 = await get(W, w.F, '&code=AAAA2345'); assert.deepEqual(full2.j, full.j);
    /* αν η στήλη δεν διαβάζεται (400), τα όρια του χρήστη δεν χάνονται: δεύτερη ανάγνωση χωρίς αυτήν, και κανένα ath */
    const n0 = w.seen.length; const f = await get(W, w.F, '&bg=1&code=FFFF2345'); assert.equal(f.st, 200); assert.equal(w.seen.length - n0, 2); assert.match(w.seen[n0 + 1], /select=places,updated_at/);
  });
});
test('m-watch-bestthr server: athOf, και το παράγωγο αρχείο της function έχει την αλλαγή', async () => {
  const W = await load();
  assert.equal(W.athOf(null), undefined); assert.equal(W.athOf({}), undefined); assert.equal(W.athOf({ ps: 1, row: false }), 0);
  /* χωρίς τον κανόνα μετατροπής (δεν πρέπει να συμβεί στην παραγωγή): μόνο καθαρή τιμή 50..62, αλλιώς κανένα ath αντί για λάθος 56 */
  assert.equal(W.athOf({ ps: 1, row: true, thr: 59 }), 59); assert.equal(W.athOf({ ps: 1, row: true, thr: 75 }), undefined); assert.equal(W.athOf({ ps: 1, row: true, thr: 40 }), undefined); assert.equal(W.athOf({ ps: 1, row: true, thr: null }), undefined);
  const b = rd('watch-edge-index.ts');
  assert.ok(b.includes('export function athOf(o)') && b.includes('select=places,threshold,updated_at') && b.includes('J(withAth(withPl(small(await withDue(v)))), 200'));
  assert.equal(b.split('J(withAth(withPl(small(await withDue(').length - 1, 3, 'και οι τρεις επιστροφές του GET');
  assert.match(b, /g\.AlkyonScore=|AlkyonScore\s*=/, 'ο κανόνας μετατροπής υπάρχει μέσα στη function');
});
test('m-watch-bestthr server: και η παλιά πρόγνωση (όταν ο καιρός δεν απαντά) φέρνει το ath του χρήστη', async () => {
  await withScore(async () => {
    const W = await load(); W.OM_TRY_MS[0] = 30; W.OM_TRY_MS[1] = 30;
    const w = world({ AAAA2345: [{ places: [], threshold: 59 }] }); let down = false;
    const hang = (opt) => new Promise((_, rej) => { const s = opt && opt.signal; if (s) s.addEventListener('abort', () => rej(new Error('aborted')), { once: true }); });
    const F = async (url, opt = {}) => (down && String(url).includes('open-meteo') ? hang(opt) : w.F(url, opt));
    const at = (ms) => W.handle(new Request('https://x/functions/v1/watch?bg=1&lat=41.11&lon=-123.16&code=AAAA2345'), F, Date.parse(NOW) + ms);
    const a = await (await at(0)).json(); assert.equal(a.ath, 59);
    down = true; const r = await at(31 * 60e3); assert.equal(r.status, 200); const b = await r.json(); assert.equal(b.st, undefined, 'η μικρή απάντηση δεν έχει άλλα πεδία'); assert.equal(b.ath, 59);
  });
});
