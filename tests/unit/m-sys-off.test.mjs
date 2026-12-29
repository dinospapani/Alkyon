// m-sys-off (Dinos 29/12/2026 19:27): «Χάρτης και πρόγνωση χωρίς σήμα» ποτέ ✓ χωρίς έγκυρα δεδομένα για την περιοχή. Αληθινό offline.js και limMiss, ψεύτικη αποθήκη.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), DAY = 864e5, P = { lat: 34.7, lon: 32.4 };
const iso = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }, TD = iso(Date.now()), TM = iso(Date.now() + DAY);
const tile = (la, lo, z = 12) => { const s = Math.sin(la * Math.PI / 180), n = 2 ** z; return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${Math.floor((.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n)}/${Math.floor((lo + 180) / 360 * n)}`; };
/* τα πραγματικά αναμενόμενα πλακίδια: το ίδιο το urls() του prefetch.js */
const PJ = rd('v4/prefetch.js'), URLS = new Function('B', PJ.slice(PJ.indexOf('var ZR='), PJ.indexOf('/* δίκτυο:')) + 'return urls;')({}), FULL = URLS(34.7, 32.4).filter(u => /World_Imagery/.test(u)), zOf = u => +/tile\/(\d+)/.exec(u)[1];
const DAYH = (h = {}, skip = []) => Array.from({ length: 24 }, (_, hr) => Object.assign({ hr, wave: 0.4, gust: 9 }, h)).filter(q => !skip.includes(q.hr));
const MAP = (o = {}) => Object.assign({ t: Date.now() - 2 * DAY, n: 9, s: 34.6, w: 32.3, nn: 34.8, e: 32.5 }, o);
const FC = (o = {}, h = {}) => Object.assign({ t: Date.now() - 3600e3, lat: 34.7, lon: 32.4, fc: { days: [TD, TM].map(date => ({ date, hours: DAYH(h) })) } }, o);
const PLAN = { date: TM, lat: 34.7, lon: 32.4, name: 'Λατσί' };
async function run({ maps = [], fc = null, tiles = FULL, plan = null, pos = P, st = {}, online = true, prof = 'boat', boom = false, plans = null, od = [] } = {}) {
  const L = { 'alkyon-offl': maps, 'alkyon-v4-planfc': fc, 'alkyon-v4-plans': plans }, before = JSON.stringify(L);
  const caches = { open: n => boom ? Promise.reject(new Error('x')) : Promise.resolve({ keys: () => Promise.resolve((n === 'alkyon-tiles' ? tiles : n === 'alkyon-offdata' ? od : []).map(url => ({ url }))), match: () => Promise.resolve(undefined) }) };
  const B = { T: a => a, EN: false, num: String, pad: n => String(n).padStart(2, '0'), h: () => ({}), prof: () => prof, ls: { get: (k, d) => L[k] != null ? L[k] : d, set: () => { throw new Error('γράφει δεδομένα'); } }, prefetch: { due: () => plan, status: () => st, urls: URLS }, trip: { state: () => ({}), fix: () => null }, lastPos: () => pos };
  const W = rd('v4/waveat.js'); new Function('B', W.slice(W.indexOf('B.limMiss='), W.indexOf('/* m: τι λείπει')))(B);
  const c = vm.createContext({ window: { AK: B, caches }, caches, navigator: { onLine: online }, Math, Promise, Date, Object, Array, isFinite, JSON, String, Number }); vm.runInContext(rd('v4/offline.js'), c);
  const r = await B.offline.ready(); assert.equal(JSON.stringify(L), before); return r;
}
test('✓ μόνο με χάρτη ΚΑΙ πρόγνωση για την περιοχή, με και χωρίς πλάνο', async () => {
  let r = await run({ maps: [MAP()], fc: FC() }); assert.equal(r.lv, 'ok'); assert.match(r.txt, /Για εκεί που ήσουν τελευταία: χάρτης και πρόγνωση αποθηκευμένα/); assert.equal(r.dl, undefined);
  r = await run({ maps: [MAP()], fc: FC(), plan: PLAN, pos: null }); assert.equal(r.lv, 'ok'); assert.match(r.txt, /«Λατσί»/);
});
test('κανένας χάρτης: χωρίς πλάνο «–», με πλάνο «!», αιτία και λήψη', async () => {
  let r = await run({ tiles: [] }); assert.equal(r.lv, 'off'); assert.match(r.txt, /κανένας χάρτης αποθηκευμένος · καμία πρόγνωση αποθηκευμένη/); assert.equal(r.dl, true);
  r = await run({ plan: PLAN }); assert.equal(r.lv, 'warn'); r = await run({ maps: [MAP()] }); assert.equal(r.lv, 'off'); assert.doesNotMatch(r.txt, /χάρτης/);
});
test('πλάνο που το B.plans δεν βλέπει ακόμη (δεν άνοιξε η Πρόγνωση): μετρά· παλιό ή μακρινό πλάνο όχι', async () => {
  const r = await run({ plans: [PLAN] }); assert.equal(r.lv, 'warn'); assert.match(r.txt, /«Λατσί»/);
  for (const date of ['2026-01-01', iso(Date.now() + 3 * DAY)]) assert.equal((await run({ plans: [Object.assign({}, PLAN, { date })] })).lv, 'off');
});
test('άγνωστη περιοχή: ποτέ ✓, ακόμη και με χάρτες', async () => { const r = await run({ pos: null, maps: [MAP()], fc: FC() }); assert.equal(r.lv, 'off'); assert.match(r.txt, /Δεν ξέρουμε για ποια περιοχή/); assert.ok(r.fix); assert.ok(!r.dl); });
test('άλλη περιοχή, παλιά, μισά ή σβησμένα δεδομένα: ποτέ ✓, με την ακριβή αιτία', async () => {
  const far = { s: 35, w: 33.9, nn: 35.1, e: 34.05 };
  for (const [o, re] of [[{ maps: [MAP(far)], fc: FC(), tiles: [] }, /ο χάρτης που έχεις είναι για άλλη περιοχή/], [{ maps: [MAP()], fc: FC({ lat: 35.05, lon: 34 }) }, /η πρόγνωση που έχεις είναι για άλλη περιοχή/], [{ maps: [MAP({ t: Date.now() - 40 * DAY })], fc: FC() }, /ο χάρτης είναι παλιός/],
    [{ maps: [MAP()], fc: FC({ t: Date.now() - 2 * DAY }) }, /η πρόγνωση είναι παλιά/], [{ maps: [MAP()], fc: FC({ t: Date.now() - 9 * DAY }) }, /η πρόγνωση είναι παλιά/], [{ maps: [MAP()], fc: FC(), tiles: [] }, /δεν βρέθηκε στο κινητό/], [{ maps: [MAP()], fc: FC(), tiles: [tile(35.05, 34)] }, /δεν βρέθηκε στο κινητό/], [{ maps: [MAP()], fc: FC(), boom: true }, /δεν μπορέσαμε να ελέγξουμε/],
    [{ maps: [MAP()], fc: FC({ fc: { days: [{ date: TD, hours: DAYH() }] } }) }, /δεν καλύπτει τη μέρα/], [{ maps: [MAP()], fc: FC({}, { wave: null }) }, /στην πρόγνωση λείπει το κύμα/], [{ maps: [MAP()], fc: FC(), st: { key: TM + '|34.700,32.400', tiles: 100, fail: 60 } }, /κατέβηκε μισός/]]) {
    const r = await run(Object.assign({ plan: PLAN }, o)); assert.equal(r.lv, 'warn', String(re)); assert.match(r.txt, re); assert.ok(r.fix); }
});
test('m-sys-cov: φρέσκια εγγραφή αλλά έμεινε ένα πλακίδιο, ή λείπει ζουμ ή πάνω από 10 % → «δεν επαληθεύτηκε», ποτέ ✓· λίγα που λείπουν δεν πειράζουν', async () => {
  const bad = [[tile(34.7, 32.4)], FULL.filter(u => zOf(u) !== 9), FULL.filter(u => zOf(u) !== 15), FULL.filter((u, i) => i % 5)];
  for (const plan of [null, PLAN]) for (const tiles of bad) { const r = await run({ maps: [MAP()], fc: FC(), tiles, plan }); assert.equal(r.lv, plan ? 'warn' : 'off'); assert.match(r.txt, new RegExp('ο χάρτης δεν επαληθεύτηκε ότι φτάνει για την περιοχή \\(βρέθηκαν ' + tiles.length + ' από ' + FULL.length)); assert.equal(r.dl, true); assert.ok(r.fix); }
  assert.equal((await run({ maps: [MAP()], fc: FC(), tiles: FULL.filter((u, i) => i % 25) })).lv, 'ok');
  assert.equal((await run({ maps: [MAP()], fc: FC(), tiles: [tile(34.7, 32.4)], prof: 'lake' })).lv, 'off');
});
test('m-sys-cov: η θέση σου λίγο πιο πέρα από το κέντρο της λήψης εξόδου μετρά· 20 km μακριά όχι', async () => {
  const at = dk => ({ maps: [{ t: Date.now(), n: 9, plan: 'x', s: 34.7 - 35 / 111, nn: 34.7 + 35 / 111, w: 32.4 - .38, e: 32.4 + .38 }], fc: FC(), pos: { lat: 34.7 + dk / 111, lon: 32.4 } });
  assert.equal((await run(at(4))).lv, 'ok'); const r = await run(at(20)); assert.equal(r.lv, 'off'); assert.match(r.txt, /ο χάρτης δεν επαληθεύτηκε/);
});
test('m-sys-cov: κενό ή μία μόνο ώρα στην πρόγνωση της μέρας → ποτέ ✓· σχέδιο μετά τα μεσάνυχτα θέλει και την επόμενη μέρα', async () => {
  const D2 = iso(Date.now() + 2 * DAY), fcOf = (a, b) => FC({ fc: { days: [{ date: TD, hours: DAYH() }, { date: TM, hours: a }].concat(b ? [{ date: D2, hours: b }] : []) } }), t = TM.split('-'), PN = Object.assign({}, PLAN, { dep: +new Date(+t[0], t[1] - 1, +t[2], 22), dur: 6 });
  for (const prof of ['boat', 'lake']) for (const h of [DAYH({}, [13]), DAYH().slice(9, 10), DAYH().slice(0, 20)]) { const r = await run({ maps: [MAP()], plan: PLAN, prof, fc: fcOf(h) }); assert.equal(r.lv, 'warn'); assert.match(r.txt, /λείπουν ώρες από την πρόγνωση της μέρας/); }
  assert.equal((await run({ maps: [MAP()], fc: FC({ fc: { days: [{ date: TD, hours: DAYH({}, [23]) }] } }) })).lv, 'off');
  assert.equal((await run({ maps: [MAP()], plan: PN, fc: fcOf(DAYH()) })).lv, 'warn'); assert.equal((await run({ maps: [MAP()], plan: PN, fc: fcOf(DAYH(), DAYH({}, [2])) })).lv, 'warn'); assert.equal((await run({ maps: [MAP()], plan: PN, fc: fcOf(DAYH(), DAYH().slice(0, 4)) })).lv, 'ok');
});
test('λήψη με κλειστή εφαρμογή (πλακίδια και πρόγνωση χωρίς εγγραφή): «δεν επαληθεύτηκε», ποτέ «δεν υπάρχει», ποτέ ✓', async () => {
  const OD = q => 'https://alkyonfishing.com/wx/om/api/v1/forecast?forecast_days=7&' + q, near = [OD('latitude=34.7000&longitude=32.4000')];
  for (const plan of [null, PLAN]) for (const maps of [[], [MAP({ s: 35, w: 33.9, nn: 35.1, e: 34.05 })]]) {
    const r = await run({ plan, maps, od: near }); assert.equal(r.lv, plan ? 'warn' : 'off'); assert.match(r.txt, /ο χάρτης δεν επαληθεύτηκε \(βρέθηκαν κομμάτια/); assert.match(r.txt, /η πρόγνωση δεν επαληθεύτηκε/); assert.doesNotMatch(r.txt, /κανένας|καμία|άλλη περιοχή|αποθηκευμένα/); assert.equal(r.dl, true); }
  let r = await run({ boom: true }); assert.equal(r.lv, 'off'); assert.match(r.txt, /ο χάρτης δεν επαληθεύτηκε · η πρόγνωση δεν επαληθεύτηκε/);
  r = await run({ tiles: [tile(34.7, 32.4, 9)] }); assert.match(r.txt, /κανένας χάρτης/); /* μόνο αραιό πλακίδιο: μπορεί να είναι γειτονικής περιοχής */
  r = await run({ tiles: [], od: [OD('latitude=35.0500&longitude=34.0000'), OD('latitude=34.7,34.8&longitude=32.4,32.5')] }); assert.match(r.txt, /καμία πρόγνωση/);
  assert.equal((await run({ maps: [MAP()], fc: FC(), od: near })).lv, 'ok');
});
test('λίμνη: δεν ζητά κύμα· χωρίς σύνδεση: λέει πότε, χωρίς κουμπί', async () => { assert.equal((await run({ maps: [MAP()], fc: FC({}, { wave: null }), prof: 'lake' })).lv, 'ok'); const r = await run({ online: false }); assert.equal(r.dl, false); assert.match(r.fix, /όταν έχεις σήμα/); });
test('ο Έλεγχος συστήματος ρωτά μόνο το ready· το forecast.js και ο Δείκτης δεν άλλαξαν', () => { const s = rd('v4/syscheck.js'), i = s.indexOf(" ['off',T("), b = s.slice(i, s.indexOf(" ['speed'", i)); assert.match(b, /B\.offline\.ready\(\)/); assert.doesNotMatch(b, /R\('ok'/); });
