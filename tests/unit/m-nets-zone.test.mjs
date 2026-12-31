// m-nets-zone (Λ6, Dinos 30/12/2026 23:29, 1/1/2027 00:27): η ζώνη διχτυών της Κύπρου μόνο όταν ψαρεύεις με δίχτυ
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const R = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
const Z = JSON.parse(R('v4/data/cy-fish-rules.json')).z.filter(z => z.rk === 'nets5');
const rings = p => typeof p[0][0] === 'number' ? [p] : typeof p[0][0][0] === 'number' ? p : p.flatMap(rings);
const pip = (la, lo, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][0] > la) !== (r[j][0] > la) && lo < (r[j][1] - r[i][1]) * (la - r[i][0]) / (r[j][0] - r[i][0]) + r[i][1]) c = !c; return c; };
const netAt = (la, lo) => Z.some(z => rings(z.p).some(r => pip(la, lo, r)));
function box(o = {}) {
  const st = Object.assign({}, o.st), el = (t, p, ...k) => ({ t, x: [p && p.text || '', ...k.flat().filter(Boolean).map(c => typeof c === 'string' ? c : c.x)].join('') });
  const AK = { h: el, T: (a, b) => o.en ? b : a, ls: { get: (k, d) => k in st ? st[k] : d }, prof: () => 'boat', country: () => o.c ?? 'cy',
    countryAt: (a, b) => a > 34.4 && a < 35.8 && b > 32 && b < 34.8 ? 'cy' : 'gr', damPl: p => Math.abs(p.lat - 34.7259) < .005 && Math.abs(p.lon - 32.5543) < .005 ? ['x'] : null,
    dlsZones: o.data === false ? undefined : { active: () => true, netAt } };
  const w = { AK, Date, Intl, JSON, Math, Object, Array, Promise }; w.window = w; vm.createContext(w); vm.runInContext(R('v4/zone-rules.js'), w); return { N: AK.nets, AK, st };
}
const ms = s => Date.parse(s + '+03:00');
/* ένα σημείο σίγουρα μέσα, ένα σίγουρα έξω (ανοιχτά) */
let IN = null; for (const z of Z) { for (const r of rings(z.p)) { const b = r.reduce((a, q) => [Math.min(a[0], q[0]), Math.min(a[1], q[1]), Math.max(a[2], q[0]), Math.max(a[3], q[1])], [90, 180, -90, -180]); for (let i = 1; i < 40 && !IN; i++) for (let j = 1; j < 40 && !IN; j++) { const la = b[0] + (b[2] - b[0]) * i / 40, lo = b[1] + (b[3] - b[1]) * j / 40; if (netAt(la, lo)) IN = [la, lo]; } } if (IN) break; }
const OUT = [34.45, 32.9];

test('εποχή 1/5–31/10: μετρά κάθε μέρα από τη ρίψη ως το ανέβασμα', () => {
  const { N } = box();
  for (const [a, b, e] of [['2026-04-30T18:00', '2026-04-30T23:00', false], ['2026-04-30T18:00', '2026-05-02T06:00', true], ['2026-10-31T12:00', '2026-10-31T13:00', true], ['2026-11-01T12:00', '2026-11-02T06:00', false], ['2026-12-31T18:00', '2027-01-01T06:00', false], ['2026-11-05T18:00', '2027-05-01T06:00', true], ['2026-07-10T18:00', '2026-07-11T06:00', true]])
    assert.equal(N.season(ms(a), ms(b)), e, a + ' → ' + b);
  assert.equal(N.season('2026-04-30', '2026-05-01'), true, 'ημερομηνίες της φόρμας, χωρίς ζώνη ώρας'); assert.equal(N.season('2026-04-29', '2026-04-30'), false);
  assert.equal(N.season(null, ms('2026-07-01T00:00')), false);
  /* μεσάνυχτα ώρα Κύπρου, ό,τι ζώνη ώρας κι αν έχει το κινητό */
  assert.equal(N.season(Date.parse('2026-04-30T21:30Z'), Date.parse('2026-04-30T21:40Z')), true, '00:30 της 1/5 στην Κύπρο');
  assert.equal(N.season(Date.parse('2026-04-30T20:30Z'), Date.parse('2026-04-30T20:40Z')), false, '23:30 της 30/4 στην Κύπρο');
});
test('«Πιθανή ζώνη» μόνο μέσα στα όρια, στην εποχή, με θέση και με φορτωμένα δεδομένα', () => {
  assert.ok(IN, 'βρέθηκε σημείο μέσα στη ζώνη'); const a = ms('2026-07-10T18:00'), b = ms('2026-07-11T06:00'), { N } = box();
  assert.equal(N.warn([IN], a, b), true); assert.equal(N.warn([OUT, IN], a, b), true, 'μία άκρη της γραμμής αρκεί');
  /* διαδρομή που περνά μέσα από τη ζώνη με τις δύο άκρες έξω */
  let A = null, C = null; for (let d = .0005; d < .2 && !(A && C); d += .0005) { if (!A && !netAt(IN[0] - d, IN[1])) A = [IN[0] - d - .002, IN[1]]; if (!C && !netAt(IN[0] + d, IN[1])) C = [IN[0] + d + .002, IN[1]]; }
  assert.equal(N.warn([A], a, b), false); assert.equal(N.warn([C], a, b), false); assert.equal(N.warn([A, C], a, b), true, 'περνά από μέσα');
  assert.equal(N.warnIt({ type: 'net', state: 'out', set: { a: A, ta: a, pts: [] }, haul: { a: C, ta: b, tb: b, pts: [] } }), false, 'ρίψη και ανέβασμα δεν ενώνονται');
  assert.equal(N.warn([OUT], a, b), false); assert.equal(N.warn([], a, b), false); assert.equal(N.warn([IN], ms('2026-12-10T18:00'), ms('2026-12-11T06:00')), false);
  assert.equal(box({ data: false }).N.warn([IN], a, b), false, 'χωρίς δεδομένα καμία γραμμή');
  const it = { type: 'net', state: 'out', set: { a: IN, ta: a, pts: [], b: null }, haul: { a: null, ta: b, tb: b, pts: [] } };
  assert.equal(N.warnIt(it), true); assert.equal(N.warnIt({ ...it, set: { ...it.set, unknown: true } }), false, 'ανέβασμα χωρίς ρίψη');
});
test('πότε φαίνεται η ζώνη: Δίχτυ στην έξοδο ή δίχτυ σε εξέλιξη στην Κύπρο', () => {
  const net = (o = {}) => ({ items: [{ id: 'g1', type: 'net', state: 'out', set: { a: IN, pts: [] }, ...o }] }), on = (st, c) => box({ st, c }).N.on();
  assert.equal(on({}), false); assert.equal(on({ 'alkyon-safe': { active: true } }), false, 'έξοδος χωρίς ctx');
  assert.equal(on({ 'alkyon-safe': { active: true, ctx: { h: 'net' } } }), true); assert.equal(on({ 'alkyon-safe': { active: false, ctx: { h: 'net' } } }), false);
  assert.equal(on({ 'alkyon-safe': { active: true, ctx: { h: 'rod' } } }), false);
  for (const s of ['setting', 'out', 'hauling']) assert.equal(on({ 'alkyon-gear': net({ state: s }) }), true, s);
  assert.equal(on({ 'alkyon-gear': net({ state: 'done' }) }), false); assert.equal(on({ 'alkyon-gear': net({ type: 'll' }) }), false);
  assert.equal(on({ 'alkyon-gear': net({ set: { a: [38, 24], pts: [] } }) }), false, 'δίχτυ στην Ελλάδα');
  assert.equal(on({ 'alkyon-gear': net({ set: { a: null, pts: [] } }) }), true, 'χωρίς θέση, χώρα Κύπρος'); assert.equal(on({ 'alkyon-gear': net({ set: { a: null, pts: [] } }) }, 'gr'), false);
});
test('κείμενα: ποτέ «επιτρέπεται», ποτέ μήκος διχτυού, οι αγγλικές ημερομηνίες με λέξεις', () => {
  for (const en of [false, true]) { const { N } = box({ en }), t = N.note(true).x + N.sheetBody().x + N.title;
    assert.doesNotMatch(t, /επιτρέπ|allowed|permitted|\b25\b|\b40\b/i); if (en) assert.ok(!/1\/5|31\/10/.test(t) && /1 May–31 Oct/.test(t)); else assert.match(t, /1\/5–31\/10/);
    assert.ok(!/⚠/.test(N.note(false).x)); }
});
test('φράγμα Κύπρου → χωρίς δίχτυ· θάλασσα και άλλη χώρα όχι', () => {
  const { N } = box(); assert.equal(N.noNet([34.7259, 32.5543]), true); assert.equal(N.noNet(OUT), false); assert.equal(N.noNet([38, 24]), false); assert.equal(N.noNet(null), false);
});
test('ειδοποιήσεις ίδιες: ο κανόνας της ζώνης μένει «ok» και το restr() δεν φιλτράρει', () => {
  const { AK } = box(); for (const m of ['boat', 'shore', 'spear']) for (const d of ['2026-07-15', '2026-12-15']) assert.equal(AK.zoneRule({ rk: 'nets5' }, m, new Date(d)).k, 'ok');
  assert.match(R('v4/dlszones.js'), /function restr\(\)\{ return active\(\)\?DATA\.filter\(function\(z\)\{ return RK\[z\.rk\]&&z\.rk!=='pro'; \}\):\[\]; \}/);
});
