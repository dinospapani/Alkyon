// m-notif-ux1 (Dinos 22/12/2026 16:54 «Ναι» στο τελικό mockup· έλεγχος σελίδας Ειδοποιήσεων από ChatGPT + agents):
// 1) «Καιρός κατά το ψάρεμα»: ΔΥΟ διακόπτες (επιδείνωση / καλή ώρα)· οι παλιές επιλογές μένουν.
// 2) η προειδοποίηση επιδείνωσης μετρά με τα όρια της εξόδου (σκάφος) και τα νυχτερινά, όχι μόνο τα γενικά· χωρίς «ασφαλ…» στο μήνυμα.
// 3) τα «Αυστηρότερα όρια τη νύχτα» ισχύουν και στην «Καλή θάλασσα» του server (gd.ns), με τον ίδιο κανόνα της εφαρμογής.
// 4) κάρτα ορίων: νέος τίτλος / κείμενο, ερώτηση πριν από το «Εφαρμογή».
// 5) σελίδα: τοποθεσίες πρώτες με γραμμή ορίων, κάρτα «μπλοκαρισμένες».
// Ο Δείκτης δεν αλλάζει (golden ίδιο).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';

const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const av = rd('v4/alerts-view.js'), st = rd('v4/sea-tools.js'), ex = rd('v4/extras.js'), fj = rd('forecast.js');

/* ---------- 3) server: νυχτερινά όρια ---------- */
const hoursOf = f => Array.from({ length: 24 }, (_, hr) => Object.assign({ hr, t: '2026-11-09T' + String(hr).padStart(2, '0') + ':00', safe: true, wind: 10, gust: 14, code: 1, wave: 0.3, dir: 200 }, f(hr)));
const DAY = f => ({ date: '2026-11-09', rise: 6 * 60 + 20, set: 16 * 60 + 45, hours: hoursOf(f) }); /* ανατολή 06:20, δύση 16:45 (λεπτά, όπως η πρόγνωση) */
async function pf() { const { loadNew } = await import('./score-load.mjs'); return loadNew({ now: '2026-11-09T04:00:00Z', storage: null }).PF; }
const T0 = '2026-11-08T23:00';

test('night limits are the same rule as the app: wind −1 Bft, gusts −5 kn, waves −25%', async () => {
  const PF = await pf();
  /* ο πραγματικός κώδικας της εφαρμογής (v4/extras.js) δίπλα στον server, για όλες τις τιμές των ρυθμιστικών */
  const a = ex.indexOf('var BFT=['), b = ex.indexOf('B.limitsCard=function'); assert.ok(a > 0 && b > a);
  const w = { B: {}, ls: { get: () => false }, T: x => x, h: () => ({}), getL: () => ({}) }; vm.createContext(w); vm.runInContext(ex.slice(a, ex.indexOf('/* m-notif-ux1', a)) + '\nthis.NL=B.nightLims;', w);
  for (let wind = 6; wind <= 30; wind++) for (const gust of [10, 17, 24, 40]) for (const wave of [0.3, 0.9, 1.2, 2.5]) {
    assert.deepEqual(JSON.parse(JSON.stringify(PF.nightLims({ wind, gust, wave }))), JSON.parse(JSON.stringify(w.NL({ wind, gust, wave }))), wind + '/' + gust + '/' + wave);
  }
  assert.deepEqual(JSON.parse(JSON.stringify(PF.nightLims({ wind: 17, gust: 27, wave: 1.2 }))), { wind: 16.5, gust: 22, wave: 0.9 }); /* 17 kn = 5 Bft → ως το πάνω άκρο των 4 Bft */
});

test('server «good sea»: with ns the hours before sunrise and after sunset are judged by the night limits; without it nothing changes', async () => {
  const PF = await pf(), d = DAY(hr => ({ wind: 17 })); /* 17 kn όλη μέρα: μέσα στο γενικό 17, έξω από το νυχτερινό 16,5 */
  const base = { wind: 17, gust: 27, wave: 1.2 }, win = (gdx, X) => { const r = PF.seaWindow(d, PF.goodCfg({ gd: Object.assign({ m: 'sea', hs: 0, he: 24, n: 3 }, gdx) }), T0, X || {}); return r ? [r.s, r.e] : null; };
  assert.equal(PF.goodCfg({ gd: { m: 'sea', ns: 1 } }).ns, 1); assert.equal(PF.goodCfg({ gd: { m: 'sea' } }).ns, undefined); assert.equal(PF.goodCfg({ gd: { m: 'sea', ns: 'yes' } }).ns, undefined, 'only 1 / true');
  assert.deepEqual(win({}, {}), [0, 23], 'old payload: all day, as before');
  assert.deepEqual(win({ ns: 1 }, { nl: PF.nightLims(base) }), [6, 16], 'night hours drop out: 06:30 is after sunrise 06:20, 16:30 before sunset 16:45');
  /* νύχτα που περνά τα νυχτερινά όρια μόνο στις ριπές ή μόνο στο κύμα */
  const dg = DAY(hr => ({ wind: 8, gust: 24 })); assert.deepEqual((() => { const r = PF.seaWindow(dg, PF.goodCfg({ gd: { m: 'sea', hs: 0, he: 24, n: 3 } }), T0, { nl: PF.nightLims(base) }); return [r.s, r.e]; })(), [6, 16], 'gusts 24 > 22 at night');
  const dw = DAY(hr => ({ wind: 8, wave: 1.0 })); assert.deepEqual((() => { const r = PF.seaWindow(dw, PF.goodCfg({ gd: { m: 'sea', hs: 0, he: 24, n: 3 } }), T0, { nl: PF.nightLims(base) }); return [r.s, r.e]; })(), [6, 16], 'waves 1.0 > 0.9 at night');
  /* ήρεμη νύχτα: τίποτα δεν κόβεται */
  const dc = DAY(hr => ({ wind: 6 })); assert.deepEqual((() => { const r = PF.seaWindow(dc, PF.goodCfg({ gd: { m: 'sea', hs: 0, he: 24, n: 3 } }), T0, { nl: PF.nightLims(base) }); return [r.s, r.e]; })(), [0, 23]);
  /* διάστημα που περνά από μέρα σε νύχτα: οι συνεχόμενες ώρες ξαναμετριούνται μετά τα νυχτερινά όρια (ζητούνται 3) */
  const de = DAY(hr => ({ wind: hr >= 15 ? 17 : 30, safe: hr >= 15 })); /* καλά μόνο 15:00–23:00 με 17 kn */
  const g3 = PF.goodCfg({ gd: { m: 'sea', hs: 0, he: 24, n: 3 } });
  assert.deepEqual((() => { const r = PF.seaWindow(de, g3, T0, {}); return [r.s, r.e]; })(), [15, 23]);
  assert.equal(PF.seaWindow(de, g3, T0, { nl: PF.nightLims(base) }), null, 'only 15:00 and 16:00 are left: fewer than the 3 hours asked, so no message');
  /* ακριβώς στο όριο: η ώρα 06 (μέσο 06:30) είναι μέρα με ανατολή 06:20 και νύχτα με ανατολή 06:31· η ώρα 16 (16:30) μέρα με δύση 16:45, νύχτα με δύση 16:29 */
  const edge = (rise, set) => { const r = PF.seaWindow(Object.assign(DAY(hr => ({ wind: 17 })), { rise, set }), g3, T0, { nl: PF.nightLims(base) }); return [r.s, r.e]; };
  assert.deepEqual(edge(390, 990), [6, 16], 'the middle of the hour exactly at sunrise / sunset counts as day'); assert.deepEqual(edge(391, 989), [7, 15]);
  /* χωρίς ανατολή / δύση δεν ξέρει ποια ώρα είναι νύχτα: δεν κόβει τίποτα (όπως η Πρόγνωση) */
  const dn = Object.assign(DAY(hr => ({ wind: 17 })), { rise: null, set: null }); assert.deepEqual((() => { const r = PF.seaWindow(dn, g3, T0, { nl: PF.nightLims(base) }); return [r.s, r.e]; })(), [0, 23]);
});

test('night limits together with a place: its own limits are the base, and the wind limit relative to the shore also drops one Beaufort at night', async () => {
  const PF = await pf(), g = PF.goodCfg({ gd: { m: 'sea', hs: 0, he: 24, n: 3, ns: 1 } });
  /* όλη μέρα από στεριά (τομέας 0), 11 kn· όριο «από στεριά» 11 kn → τη νύχτα 10,5 kn */
  const d = DAY(hr => ({ wind: 11, dir: 0 })), pl = { sh: 0b1, off: 11 };
  assert.deepEqual((() => { const r = PF.seaWindow(d, g, T0, { pl }); return [r.s, r.e]; })(), [0, 23], 'without nl: 11 ≤ 11 all day');
  assert.deepEqual((() => { const r = PF.seaWindow(d, g, T0, { pl, nl: PF.nightLims({ wind: 17, gust: 27, wave: 1.2 }) }); return [r.s, r.e]; })(), [6, 16], 'at night the offshore limit is 10.5 kn');
  /* ο server φτιάχνει το nl από τα όρια της τοποθεσίας πάνω στα γενικά, μόνο όταν το ζήτησε ο χρήστης */
  assert.match(fj, /nl:GD\.ns\?nightLims\(Object\.assign\(\{\},lims\(\),PL\|\|\{\}\)\):null/);
  for (const f of ['quick-processor-index.ts', 'watch-edge-index.ts']) assert.ok(rd(f).includes('function nightLims(L)') && rd(f).includes('&&night(h)&&'), f + ' has the same rule');
});

test('the app sends ns with «My good day» only when the night switch is on, re-sends when it changes, and the preview uses the same rule', () => {
  assert.match(av, /function gdSend\(\)\{ var g=gdCfg\(\); try\{ if\(B\.nightStrict&&B\.nightStrict\(\)\) g\.ns=1; \}catch\(e\)\{\} return g; \}/);
  assert.match(av, /gd:gdSend\(\)/); assert.match(av, /p\.gd=gdSend\(\)/); assert.match(av, /\}\),gdSend\(\),mornV\(n\),[^\]]*ls\.get\('alkyon-limits',null\)(,unitsCfg\(\),frontOn\(n\)(,nightOn\(n\))?)?\]\); \}/ /* m-notif-s3a, m-notif-s3b (δηλωμένο): + μονάδες, μέτωπα, νυχτερινή επιλογή στην υπογραφή */, 'ns and the general limits are part of the signature, so a change is pushed');
  assert.match(av, /window\.addEventListener\('alkyon-limits',function\(\)\{/); assert.match(av, /PF\.goodCfg\(\{gd:gdSend\(\)\}\)/);
  assert.match(av, /nl:\(GD\.ns&&PF\.nightLims\)\?PF\.nightLims\(Object\.assign\(\{\},pvBase\(\),PF\.placeLim\(x\.p\)\|\|\{\}\)\):null/);
  assert.doesNotMatch(av, /ls\.set\('alkyon-gd',[^)]*ns/, 'ns is never stored inside «My good day»: it follows the limits card');
});

/* ---------- 1) + 2) καιρός κατά την έξοδο: ο πραγματικός κώδικας του sea-tools.js ---------- */
function seaWorld(o) {
  o = o || {}; const store = Object.assign({}, o.ls || {}), sent = [];
  const ls = { get: (k, d) => (k in store ? store[k] : d), set: (k, v) => { store[k] = v; } };
  const B = { fromBoat: () => true, limWave: (q, b) => b && q.waveOff != null ? q.waveOff : q.wave /* m-open-wave (δηλωμένη) */, EN: false, ls, pad: n => String(n).padStart(2, '0'), lastPos: () => ({ lat: 34.7, lon: 32.4 }), toast: () => {}, inboxAdd: (t, b) => sent.push({ t, b }),
    trip: { active: () => !!o.trip }, vessels: o.snap ? { tripSnap: () => o.snap, limOf: L => ({ wind: L.wind, gust: L.gust, wave: L.wave }) } : { tripSnap: () => null, limOf: L => L },
    nightStrict: () => !!o.night, nightLims: L => ({ wind: L.wind - 6, gust: L.gust - 5, wave: Math.round(L.wave * 75) / 100 }) };
  const w = { B, ls, document: { hidden: false, addEventListener() {} }, navigator: {}, setTimeout: () => 0, setInterval: () => 0, console };
  w.window = w; w.AlkyonUnits = null; w.PF = { lims: () => (o.gen || { wind: 26, gust: 40, wave: 1.2 }) };
  const a = st.indexOf('var U=window.AlkyonUnits;\nfunction T(a,b){ return B.EN?b:a; }\nfunction wxOn()'), b = st.indexOf('setTimeout(wxTick,9000);', a); assert.ok(a > 0 && b > a, 'the weather-alert block');
  vm.createContext(w); vm.runInContext('(function(){' + st.slice(a, b) + '\nwindow.__wxCheck=wxCheck; window.__wxOn=wxOn; window.__winOn=winOn; })();', w);
  return { w, B, store, sent };
}
/* πρόγνωση: «τώρα» 2026-11-09T10:15, οι επόμενες ώρες 11–14 με τις τιμές που δίνει το test */
function fc(next, o) { o = o || {}; const hrs = Array.from({ length: 24 }, (_, hr) => Object.assign({ hr, t: '2026-11-09T' + String(hr).padStart(2, '0') + ':00', wind: o.base || 8, gust: 12, wave: 0.3 }, (hr > (o.now || 10) && hr <= (o.now || 10) + 4) ? next : {}));
  return { nowLocal: '2026-11-09T' + String(o.now || 10).padStart(2, '0') + ':15', days: [{ date: '2026-11-09', rise: 380, set: 1005, safe: !!o.win, win: o.win || null, hours: hrs }] }; }

test('two switches: the old one keeps the worsening warning, the new one the «good window» message; an old «off» leaves both off, once', () => {
  let W = seaWorld({}); assert.equal(W.store['alkyon-wxwin'], true, 'old switch on (or never touched): both on'); assert.ok(W.w.__wxOn() && W.w.__winOn());
  W = seaWorld({ ls: { 'alkyon-wxal': false } }); assert.equal(W.store['alkyon-wxwin'], false, 'old switch off: both off, nobody gets an alert they had turned off'); assert.ok(!W.w.__wxOn() && !W.w.__winOn());
  W = seaWorld({ ls: { 'alkyon-wxal': false, 'alkyon-wxwin': true } }); assert.ok(!W.w.__wxOn() && W.w.__winOn(), 'after that they are stored independently (no second migration)');
  W.B.wxAlerts.set(true); W.B.wxAlerts.winSet(false); assert.equal(W.store['alkyon-wxal'], true); assert.equal(W.store['alkyon-wxwin'], false);
  /* ο ένας δεν κλείνει τον άλλον */
  W = seaWorld({ ls: { 'alkyon-wxwin': false } }); W.w.__wxCheck(fc({ wind: 40, gust: 50, wave: 1.0 })); assert.equal(W.sent.length, 1, 'good-window off: the worsening warning still fires');
  W = seaWorld({ ls: { 'alkyon-wxal': false, 'alkyon-wxwin': true } }); W.w.__wxCheck(fc({ wind: 40, gust: 50, wave: 1.0 })); assert.equal(W.sent.length, 0, 'warning off: no warning');
  W = seaWorld({ ls: { 'alkyon-wxal': false, 'alkyon-wxwin': true } }); W.w.__wxCheck(fc({}, { win: { s: 11, e: 13 } })); assert.equal(W.sent.length, 1); assert.match(W.sent[0].t, /καλή ώρα/);
  W = seaWorld({ ls: { 'alkyon-wxwin': false } }); W.w.__wxCheck(fc({}, { win: { s: 11, e: 13 } })); assert.equal(W.sent.length, 0, 'good-window off: no good-window message');
  assert.match(st, /if\(!PF\|\|\(!wxOn\(\)&&!winOn\(\)\)\|\|wxBusy\) return;/, 'the check runs while either is on');
});

test('the worsening warning uses the limits of the trip (its boat), not only the general ones: 22 kn with a general 26 and a boat at 18', () => {
  const blow = fc({ wind: 22, gust: 26, wave: 0.5 }, { base: 18 }); /* ο άνεμος τώρα 18 kn, ώστε να μη μετρά ο χωριστός κανόνας «δυναμώνει κατά 7 kn» */
  let W = seaWorld({ trip: true }); W.w.__wxCheck(blow); assert.equal(W.sent.length, 0, 'general 26 kn: 22 is inside, as before');
  W = seaWorld({ trip: true, snap: { id: 'v1', limits: { wind: 18, gust: 28, wave: 1.0 } } }); W.w.__wxCheck(blow); assert.equal(W.sent.length, 1, 'boat of the trip at 18 kn: warned');
  assert.match(W.sent[0].t, /^⚠ Άνεμος έως 22 kn γύρω στις 11:00$/); assert.match(W.sent[0].b, /Με τα όρια της εξόδου σου\./);
  W = seaWorld({ trip: false, snap: { id: 'v1', limits: { wind: 18, gust: 28, wave: 1.0 } } }); W.w.__wxCheck(blow); assert.equal(W.sent.length, 0, 'just over a limit without a trip or an anchor: still no «warn» (unchanged)');
  /* πολύ πάνω από το όριο του σκάφους: φεύγει και χωρίς έξοδο, όπως πριν με τα γενικά */
  W = seaWorld({ snap: { id: 'v1', limits: { wind: 18, gust: 28, wave: 1.0 } }, trip: true }); W.w.__wxCheck(fc({ wind: 27, gust: 30, wave: 0.5 })); assert.equal(W.sent.length, 1);
});

test('at night the stricter limits count, hour by hour; the message never says «safe» and always leaves the decision to the angler', () => {
  /* τώρα 17:15, οι επόμενες ώρες 18–21 είναι νύχτα (δύση 16:45)· 22 kn με γενικό 26 */
  const eve = fc({ wind: 22, gust: 26, wave: 0.5 }, { now: 17, base: 18 });
  let W = seaWorld({ trip: true }); W.w.__wxCheck(eve); assert.equal(W.sent.length, 0, 'night switch off: the general limits');
  W = seaWorld({ trip: true, night: true }); W.w.__wxCheck(eve); assert.equal(W.sent.length, 1, 'night switch on: 22 > 20 at night');
  W = seaWorld({ trip: true, night: true }); W.w.__wxCheck(fc({ wind: 22, gust: 26, wave: 0.5 }, { base: 18 })); assert.equal(W.sent.length, 0, 'the same wind in daylight is inside the limits');
  for (const o of [{ trip: true, night: true }, { trip: true, snap: { id: 'v', limits: { wind: 10, gust: 15, wave: 0.5 } } }]) { W = seaWorld(o); W.w.__wxCheck(fc({ wind: 40, gust: 50, wave: 2 }, { now: 17 }));
    assert.equal(W.sent.length, 1); assert.doesNotMatch(W.sent[0].t + ' ' + W.sent[0].b, /ασφαλ|safe/i); assert.match(W.sent[0].b, /Η απόφαση είναι πάντα δική σου\./); }
  const a = st.indexOf('function wxCheck'), b = st.indexOf('setTimeout(wxTick,9000);'); assert.doesNotMatch(st.slice(st.indexOf('function wxOn'), b).replace(/\/\*[\s\S]*?\*\//g, ''), /ασφαλ|[Ss]afety|is safe|(?<!\.)\bsafe\b/, 'no «safe» wording in the weather alert');
  assert.ok(a > 0);
});

test('never weaker than before (ChatGPT P1.1): a boat looser than the general limits does not silence the warning; after the trip ends the general limits count again', () => {
  /* γενικό 18, σκάφος 26, τώρα 20 kn, πρόγνωση 22 kn (αύξηση 2): πριν προειδοποιούσε (22 > 18) */
  const f = () => fc({ wind: 22, gust: 20, wave: 0.4 }, { base: 20 }), gen = { wind: 18, gust: 28, wave: 1.0 }, loose = { id: 'v', limits: { wind: 26, gust: 40, wave: 1.5 } };
  let W = seaWorld({ trip: true, gen }); W.w.__wxCheck(f()); assert.equal(W.sent.length, 1, 'general limits alone: warned');
  W = seaWorld({ trip: true, gen, snap: loose }); W.w.__wxCheck(f()); assert.equal(W.sent.length, 1, 'looser boat: still warned (the stricter of the two, limit by limit)');
  assert.deepEqual(JSON.parse(JSON.stringify(W.B.wxAlerts.lims().day)), { wind: 18, gust: 28, wave: 1.0 });
  W = seaWorld({ trip: true, gen: { wind: 26, gust: 22, wave: 1.2 }, snap: { id: 'v', limits: { wind: 18, gust: 30, wave: 0.8 } } }); assert.deepEqual(JSON.parse(JSON.stringify(W.B.wxAlerts.lims().day)), { wind: 18, gust: 22, wave: 0.8 }, 'mixed: each limit on its own');
  /* «δυνατό» και «πολύ δυνατό» μέσα στο ίδιο τρίωρο: το δεύτερο δεν κόβεται από το πρώτο */
  W = seaWorld({ trip: true, gen }); W.w.__wxCheck(f()); W.w.__wxCheck(fc({ wind: 30, gust: 36, wave: 0.4 }, { base: 20 })); assert.equal(W.sent.length, 2, 'warn, then bad');
  /* τέλος εξόδου: το tripSnap επιστρέφει null (μόνο ενεργή έξοδος) → μόνο τα γενικά, και το μήνυμα δεν λέει «της εξόδου» */
  W = seaWorld({ gen: { wind: 26, gust: 40, wave: 1.2 } }); assert.equal(W.B.wxAlerts.lims().trip, false); assert.deepEqual(JSON.parse(JSON.stringify(W.B.wxAlerts.lims().day)), { wind: 26, gust: 40, wave: 1.2 });
  assert.match(rd('v4/vessels.js'), /function tripSnap\(\)\{ try\{ var s=ls\.get\('alkyon-safe',null\); if\(s&&s\.active&&s\.vesselSnap/, 'the snapshot exists only while a trip is active');
});

test('the «good window» message never replaces or contradicts a warning (ChatGPT P1.2): own tag, not in the same run as a warning, and its hours are checked with the limits that apply', () => {
  assert.match(st, /tag:tag\|\|'alkyon-sea'/); assert.match(st, /':00\)','alkyon-win'\); \}/, 'its own notification tag');
  /* προειδοποίηση και καλή ώρα μαζί: φεύγει μόνο η προειδοποίηση, και η καλή ώρα δεν «ξοδεύεται» */
  let W = seaWorld({ trip: true }); W.w.__wxCheck(fc({ wind: 40, gust: 50, wave: 1 }, { win: { s: 11, e: 13 } })); assert.equal(W.sent.length, 1); assert.match(W.sent[0].t, /^⚠/); assert.ok(!Object.keys(W.store['alkyon-wxa-sent'] || {}).some(k => /^win/.test(k)), 'once() for the window is not consumed');
  /* οι επόμενες ώρες περνούν όρια αλλά η προειδοποίηση είναι κλειστή: ούτε τότε «καλή ώρα» */
  W = seaWorld({ ls: { 'alkyon-wxal': false, 'alkyon-wxwin': true } }); W.w.__wxCheck(fc({ wind: 30, gust: 30, wave: 0.5 }, { win: { s: 11, e: 13 } })); assert.equal(W.sent.length, 0);
  /* διάστημα που ξεκινά νύχτα (05:00–07:00, ανατολή 06:20) με 22 kn: μέσα στο γενικό 26, έξω από το νυχτερινό 20 → όχι μήνυμα με ανοιχτά νυχτερινά, μήνυμα χωρίς αυτά */
  const dawn = () => { const f = fc({}, { now: 4, base: 22, win: { s: 5, e: 7 } }); f.nowLocal = '2026-11-09T04:10'; return f; };
  W = seaWorld({ night: true }); W.w.__wxCheck(dawn()); assert.equal(W.sent.filter(m => /καλή ώρα/.test(m.t)).length, 0, 'night limits on: no «good window» for hours outside them');
  W = seaWorld({}); W.w.__wxCheck(dawn()); assert.equal(W.sent.filter(m => /καλή ώρα/.test(m.t)).length, 1, 'night limits off: as before');
  /* τίτλος και σώμα μιλούν για την ίδια ώρα */
  W = seaWorld({ trip: true }); const f2 = fc({ wind: 30, gust: 34, wave: 0.5 }, { base: 25 }); f2.days[0].hours[13].wind = 45; W.w.__wxCheck(f2); assert.match(W.sent[0].t, /45 kn γύρω στις 13:00/); assert.match(W.sent[0].b, /^Άνεμος 45 kn.*γύρω στις 13:00\./);
});

/* ---------- 4) κάρτα ορίων ---------- */
test('limits card: new title and wording without «safe»; «Apply» on a suggestion asks first, showing before → after and which way each limit moves', () => {
  assert.match(ex, /T\('Τα όριά μου για άνεμο και κύμα','My wind and wave limits'\)/);
  const card = ex.slice(ex.indexOf('B.limitsCard=function'), ex.indexOf('/* ---------- απαγορευμένες περιοχές'));
  assert.doesNotMatch(card.replace(/\/\*[\s\S]*?\*\//g, ''), /ασφαλής|ασφαλές|Όρια ασφαλείας|Safety limits|considered safe/);
  assert.match(card, /εμφανίζεται ως «Εκτός των ορίων σου»/); assert.match(card, /marked as “Outside your limits”/);
  assert.equal(card.split('askLimits(').length - 1, 2, 'both suggestions ask first'); assert.equal(card.split("T('Δες αλλαγές ›','See changes ›')").length - 1, 2, 'the button says what it does: it shows the changes, it does not apply them');
  assert.match(card, /if\(card\.closest&&card\.closest\('\.sheet'\)\) h2c\.hidden=true;/, 'inside a sheet with its own title there is no second heading'); assert.doesNotMatch(card, /text:T\('Εφαρμογή','Apply'\)/, 'no suggestion changes the limits directly');
  /* ο πραγματικός κώδικας της ερώτησης */
  const a = ex.indexOf('function ownPlaces()'), b = ex.indexOf('B.limitsAsk=askLimits;'); assert.ok(a > 0 && b > a);
  const run = (places, gps) => { let sheet = null, closed = 0; const el = (tag, p, ...kids) => ({ tag, p: p || {}, kids: kids.filter(k => k !== '' && k != null) });
    const w = { T: (x, y) => x, h: el, ls: { get: (k, d) => k === 'alkyon-places' ? places : k === 'alkyon-notify' ? (gps ? { gpsLim: { wind: 12 } } : {}) : d }, getL: () => ({ wind: 26, gust: 40, wave: 1.2 }),
      B: { num: (v, n) => v.toFixed(n).replace('.', ','), sheet: o => { sheet = o; }, closeSheet: () => { closed++; } } };
    w.window = w; vm.createContext(w); vm.runInContext(ex.slice(a, b) + '\nthis.ask=askLimits;', w); let done = 0; w.ask('Από ακτή', { wind: 18, gust: 28, wave: 1.3 }, () => { done++; });
    const flat = n => [n].concat((n.kids || []).flatMap(flat)), all = flat(sheet.body), txt = all.map(n => n.p && n.p.text).filter(Boolean);
    return { sheet, txt, all, done: () => done, closed: () => closed }; };
  let R = run([{ id: 'p1', name: 'Λιμανάκι Πάφου', lim: { wind: 17 } }, { id: 'p2', name: 'Λατσί' }], false);
  assert.equal(R.sheet.title, 'Εφαρμογή ορίων «Από ακτή»;'); assert.equal(R.sheet.stack, true, 'opens over the sheet it may be inside (Forecast, Map)');
  assert.ok(R.txt.includes('26 kn → 18 kn') && R.txt.includes('40 kn → 28 kn') && R.txt.includes('1,2 m → 1,3 m'), R.txt.join(' | '));
  assert.deepEqual(R.txt.filter(t => /^[▼▲]/.test(t)), ['▼ Πιο αυστηρό', '▼ Πιο αυστηρό', '▲ Πιο χαλαρό']);
  assert.ok(R.txt.some(t => t === 'Αλλάζουν μόνο τα γενικά όρια. Τα ειδικά όρια που έχεις ορίσει για κάθε τοποθεσία διατηρούνται.'), 'never «unaffected»: a place may take some limits from the general ones');
  assert.equal(R.done(), 0, 'nothing changes before the answer'); const btn = R.all.filter(n => n.tag === 'button');
  btn[0].p.onclick(); assert.equal(R.done(), 0, 'Cancel: nothing'); btn[1].p.onclick(); assert.equal(R.done(), 1, '«Change limits»: applied');
  R = run([{ id: 'p1', name: 'Α', lim: { wind: 17 } }, { id: 'p2', name: 'Β', lim: { wave: 1 } }], true); assert.ok(R.txt.some(t => /διατηρούνται\.$/.test(t)), '«My location» counted too');
  R = run([{ id: 'p2', name: 'Λατσί' }], false); assert.ok(R.txt.includes('Αλλάζουν μόνο τα γενικά όρια.'), 'no place with its own limits: nothing more is said');
  /* ίδιο όριο: «Χωρίς αλλαγή» */
  assert.match(ex, /T\('Χωρίς αλλαγή','Unchanged'\)/);
});

/* ---------- 5) σελίδα ---------- */
test('page: places come first, under the main switch, each with a full-width limits line; off places are tucked away but never vanish under the finger', () => {
  assert.match(av, /page\.append\(c\); var cTop=c/); assert.match(av, /put\('pl',c3\);/); assert.match(av, /\[grp\('pl',/, 'm-notif-ux3 (δηλωμένο): οι τοποθεσίες είναι η πρώτη γραμμή κάτω από τον γενικό διακόπτη'); assert.doesNotMatch(av, /page\.append\(c3\);/);
  assert.match(av, /T\('Τοποθεσίες και όρια ανέμου','Places and wind limits'\)/);
  assert.match(av, /if\(p\.watch===false&&!plShowAll&&!plKeep\[p\.id\]\)\{ plHid\+\+; return; \}/); assert.match(av, /plShowAll=plAll\|\|plOn===0/, 'all off: the whole list opens by itself');
  assert.match(av, /sw\.addEventListener\('change',function\(\)\{ plKeep\[p\.id\]=1;/, 'a place you switch off stays where it is until you leave the page');
  assert.match(av, /window\.addEventListener\('hashchange',function\(\)\{ if\(location\.hash!=='#alerts'\)\{ plAll=false; plKeep=\{\}; \} \}\);/);
  assert.match(av, /T\('Δεν έχεις ενεργές τοποθεσίες\.','No places are enabled\.'\)/); assert.match(av, /T\('＋ Προσθήκη από την Πρόγνωση ›','＋ Add from Forecast ›'\)/);
  const c3 = av.slice(av.indexOf("var c3=h('section'"), av.indexOf("put('pl',c3);")); assert.doesNotMatch(c3.replace(/\/\*[\s\S]*?\*\//g, ''), /ασφαλ|\bsafe/i);
  const css = rd('v4/app.css'); assert.match(css, /\.gdmpl\.gdmpl2 \.gdmplb\{[^}]*min-height:48px/); assert.match(css, /\.gdmpl2 \.gdmpla\{[^}]*color:var\(--accent\)/);
});

test('page: with the switch on but notifications blocked on the phone it does not say «Active»; and «Weather while fishing» has two switches', () => {
  assert.match(av, /if\(perm==='denied'&&n\.on\)\{ stEl\.hidden=true; c\.append\(h\('div',\{class:'alblk'\}/);
  assert.match(av, /T\('Οι ειδοποιήσεις είναι μπλοκαρισμένες','Notifications are blocked'\)/); assert.match(av, /B\.permSheet\('notif'\)/);
  assert.doesNotMatch(av, /Ο browser έχει μπλοκάρει τις ειδοποιήσεις για το Alkyon\./);
  assert.match(av, /B\.wxAlerts\.winSet\(ev\.target\.checked\)/); assert.doesNotMatch(av.slice(av.indexOf("class:'card wxalc'"), av.indexOf('function wspBox()')), /στο παρασκήνιο κατά την έξοδο|in the background during a trip/, 'no promise the code does not keep: the check runs only while the app is on screen'); assert.match(av, /Μόνο όσο η εφαρμογή είναι ανοιχτή στην οθόνη\./); assert.match(av, /T\('Προειδοποίηση όταν δυναμώνει ο άνεμος ή το κύμα','Warn me when winds or waves pick up'\)/);
  assert.match(av, /T\('Μήνυμα πριν από καλή ώρα ψαρέματος','Notify me before a good fishing window'\)/);
  assert.doesNotMatch(av, /Ειδοποίηση όταν δυναμώνει ο άνεμος ή το κύμα, και πριν από καλή ώρα ψαρέματος/, 'the single switch is gone');
});
