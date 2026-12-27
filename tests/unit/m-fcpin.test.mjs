/* m-fcpin (25/12/2026, Dinos 12:29 «Ναι»): η πινέζα του σημείου πρόγνωσης φορτώνει μόνη της· ένα αίτημα ανά σημείο + είδος, παλιά απάντηση δεν γράφει */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const R = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const F = R('v4/forecast-view.js'), M = R('v4/map-view.js');
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return s.slice(i, j); };
const tick = () => new Promise(z => setTimeout(z, 0));
function mk() {
  const win = {}; const src = cut(F, 'var RQ={}, RN=0, RF={}, RE=0;', 'var busy=null;') + cut(F, 'var busy=null;', '/* ---------- βοηθητικά') + cut(F, 'B.fcBg=function(o)', '/* ---------- καμπύλη ημέρας');
  const e = { store: {}, ev: [], calls: [], hist: 0, sel: 'A', sp: '', lims: 1, wf: 1, online: true, now: 1e12, draws: 0 };
  const P = { A: { id: 'A', lat: 35, lon: 32 }, B: { id: 'B', lat: 34, lon: 33 } };
  const env = { B: { emit: (n, k) => e.ev.push(n + ':' + k), locate: () => Promise.resolve(null) }, ls: { get: (k, d) => k in e.store ? JSON.parse(e.store[k]) : d, set: (k, v) => { e.store[k] = JSON.stringify(v); } },
    DM: () => null, spk0: () => e.sp, damOk: () => true, damFetch: null, /* δηλωμένη αλλαγή m-dam-fc (27/12): τρόπος της σελίδας = FP()· στη θάλασσα ίδιος με το B.prof */ 
    current: () => P[e.sel], spCfg: () => e.sp ? { n: e.sp } : null, waveFactor: () => e.wf, wfFetch: () => null, chlNow: () => null, thdNow: () => null, saveHist: () => e.hist++, T: a => a, draw: () => e.draws++,
    PF: { lims: () => ({ wind: e.lims }), getForecast: (la, lo, ff, o) => new Promise((ok, no) => e.calls.push({ la, sp: o.sp ? o.sp.n : '', ok: n => ok({ n }), no: () => no(new Error('x')) })) },
    navigator: { get onLine() { return e.online; } }, window: { addEventListener: (n, f) => { win[n] = f; } }, Date: { now: () => e.now }, st: { fc: null, loading: false, err: '', note: '' } };
  const k = Object.keys(env); const f = new Function(...k, src + ';return {load:load,bg:B.fcBg,state:B.fcState};')(...k.map(x => env[x]));
  return Object.assign(e, f, { P, fire: n => win[n](), st: env.st, cache: () => env.ls.get('alkyon-fc7', null) });
}
test('Α → Β → Α με απαντήσεις σε αντίστροφη σειρά: μένει το Α, το Β δεν γράφει, δύο αιτήματα και όχι τρία', async () => {
  const e = mk(); e.bg(); e.sel = 'B'; e.bg(); e.sel = 'A'; e.bg(); assert.equal(e.calls.length, 2, 'το Α ξαναχρησιμοποιεί το δικό του αίτημα');
  e.calls[1].ok('fB'); await tick(); assert.equal(e.cache(), null, 'το Β δεν είναι πια επιλεγμένο'); assert.equal(e.state().busy, true);
  e.calls[0].ok('fA'); await tick(); assert.equal(e.cache().id, 'A'); assert.equal(e.cache().fc.n, 'fA'); assert.equal(e.state().busy, false); assert.equal(e.hist, 1); assert.ok(e.ev.includes('store:alkyon-fc7'));
});
test('ίδιο σημείο, άλλο είδος: απάντηση του παλιού είδους δεν γράφει· η πρόγνωση άλλου είδους δεν μετρά ως έτοιμη', async () => {
  const e = mk(); e.bg(); e.sp = 'Λούτσος'; e.bg(); assert.equal(e.calls.length, 2); e.calls[0].ok('όλα'); await tick(); assert.equal(e.cache(), null); e.calls[1].ok('λ'); await tick(); assert.equal(e.cache().sp, 'Λούτσος');
  e.sp = ''; assert.equal(e.state().t, 0);
});
test('αποτυχία του Β δεν φαίνεται στο Α· επιτυχία τη σβήνει', async () => {
  const e = mk(); e.sel = 'B'; e.bg(); e.calls[0].no(); await tick(); assert.ok(e.state().fail > 0); e.sel = 'A'; assert.equal(e.state().fail, 0); e.sel = 'B'; const r = e.bg(); e.calls[1].ok('b'); assert.equal((await r).fc.n, 'b'); assert.equal(e.state().fail, 0);
});
test('σελίδα Πρόγνωση και παρασκήνιο μοιράζονται ένα αίτημα· η φόρτωση της σελίδας δεν κολλά ποτέ', async () => {
  const e = mk(); e.bg(); e.load(false); assert.equal(e.calls.length, 1); assert.equal(e.st.loading, true); e.calls[0].ok('x'); await tick(); await tick(); assert.equal(e.st.loading, false); assert.equal(e.st.fc.n, 'x');
  const q = mk(); q.load(false); q.sel = 'B'; q.load(false); q.calls[0].ok('A'); await tick(); await tick(); assert.equal(q.st.fc, null, 'η απάντηση του Α δεν μπαίνει στη σελίδα του Β'); assert.equal(q.st.loading, true); q.calls[1].no(); await tick(); await tick(); assert.equal(q.st.loading, false); assert.equal(q.st.err, 'net');
});
test('σελίδα: αλλαγή σε σημείο με φρέσκια πρόγνωση όσο φορτώνει άλλο → η παλιά απάντηση δεν αλλάζει τη σελίδα', async () => {
  const e = mk(); e.store['alkyon-fc7'] = JSON.stringify({ id: 'B', sp: '', t: e.now, fc: { n: 'B' } }); e.load(false); e.sel = 'B'; e.load(false); assert.equal(e.st.fc.n, 'B'); e.calls[0].ok('A'); await tick(); await tick(); assert.equal(e.st.fc.n, 'B'); assert.equal(e.cache().id, 'B');
});
test('νέα όρια όσο τρέχει αίτημα → νέο αίτημα, και γράφει μόνο το νεότερο', async () => {
  const e = mk(); e.load(true); e.lims = 2; e.load(true); assert.equal(e.calls.length, 2); e.calls[1].ok('νέα'); await tick(); e.calls[0].ok('παλιά'); await tick(); assert.equal(e.cache().fc.n, 'νέα');
  const q = mk(); q.load(true); q.lims = 2; q.load(true); q.calls[0].ok('παλιά'); await tick(); assert.equal(q.cache(), null); assert.equal(q.state().busy, true);
});
test('χωρίς σήμα: τίποτα στο παρασκήνιο, εκτός από «Δοκίμασε ξανά»· φρέσκια (< 1 ώρας) → κανένα αίτημα· αίτημα που πάγωσε πάνω από 90″ δεν μπλοκάρει', async () => {
  const e = mk(); e.online = false; await e.bg(); assert.equal(e.calls.length, 0); e.bg({ retry: true }); assert.equal(e.calls.length, 1); e.now += 91e3; assert.equal(e.state().busy, false); e.online = true; e.bg(); assert.equal(e.calls.length, 2); e.calls[1].ok('n'); await tick(); e.now += 30 * 60e3; await e.bg(); assert.equal(e.calls.length, 2); e.now += 31 * 60e3; e.bg(); assert.equal(e.calls.length, 3);
});
test('σήμα που γυρίζει στη μέση ενός αιτήματος: νέο αίτημα, και η αποτυχία του παλιού δεν φαίνεται', async () => {
  const e = mk(); e.bg(); e.fire('online'); assert.equal(e.state().busy, false); e.bg(); assert.equal(e.calls.length, 2); e.calls[0].no(); await tick(); assert.equal(e.state().fail, 0); assert.equal(e.state().busy, true); e.calls[1].ok('n'); await tick(); assert.equal(e.cache().fc.n, 'n');
  const q = mk(); q.load(true); q.fire('online'); q.load(true); q.calls[0].no(); await tick(); await tick(); assert.equal(q.st.err, ''); assert.equal(q.st.loading, true);
});
test('νέα όρια στη μέση ενός αιτήματος: δεν μετρά ως «σε εξέλιξη» και η απάντηση με τα παλιά όρια δεν αποθηκεύεται', async () => {
  const e = mk(); const r = e.bg(); e.lims = 2; assert.equal(e.state().busy, false); e.calls[0].ok('παλιά όρια'); assert.equal(await r, null); assert.equal(e.cache(), null);
});
test('σύρσιμο μέσα στο ίδιο κελί (ίδιο id, άλλη θέση) → νέο αίτημα για τη νέα θέση', async () => {
  const e = mk(); e.bg(); e.P.A.lat = 35.003; e.bg(); assert.equal(e.calls.length, 2); assert.equal(e.calls[1].la, 35.003); e.calls[1].ok('νέα'); await tick(); e.calls[0].ok('παλιά'); await tick(); assert.equal(e.cache().fc.n, 'νέα');
});
test('διόρθωση κύματος που αλλάζει στα τελευταία δεκαδικά δεν πετά έγκυρη απάντηση· πραγματική αλλαγή ναι', async () => {
  const e = mk(); e.bg(); e.wf = 1.0000001; assert.equal(e.state().busy, true); e.calls[0].ok('n'); await tick(); assert.equal(e.cache().fc.n, 'n');
  const q = mk(); q.bg(); q.wf = 1.2; assert.equal(q.state().busy, false); q.calls[0].ok('n'); await tick(); assert.equal(q.cache(), null);
});
test('αλλαγή ορίων μετά την αποθήκευση (αλλαγή σκάφους): δεν μετρά ως φρέσκια, ζητείται νέα· παλιά εγγραφή χωρίς όρια μετρά όπως πριν', async () => {
  const e = mk(); e.bg(); e.calls[0].ok('n'); await tick(); assert.equal(e.state().t, e.now); e.lims = 9; assert.equal(e.state().t, 0); e.bg(); assert.equal(e.calls.length, 2);
  const q = mk(); q.store['alkyon-fc7'] = JSON.stringify({ id: 'A', sp: '', t: q.now, fc: {} }); await q.bg(); assert.equal(q.calls.length, 0);
});
test('σήμα που γυρίζει με κλειδωμένη οθόνη: η παλιά αποτυχία σβήνει, και η αποτυχία του παλιού αιτήματος δεν μετρά', async () => {
  const e = mk(); e.bg(); e.calls[0].no(); await tick(); assert.ok(e.state().fail); e.fire('online'); assert.equal(e.state().fail, 0); const q = mk(); q.bg(); q.fire('online'); q.calls[0].no(); await tick(); assert.equal(q.state().fail, 0);
});
test('Χάρτης: πότε ζητά, παύση 5′ ανά κλειδί, ποτέ από το drawFcp, κλειστό στα αυτόματα tests', () => {
  const W = cut(M, 'function fcpWant(why){', '\nvar fcpMin=0;'), run = (q, o = {}) => { let n = 0; const env = { map: 1, root: o.root === undefined ? 1 : o.root, document: { hidden: !!o.hidden }, fcpPlace: () => o.none ? null : {}, fcpAuto: () => o.auto !== false, navigator: { onLine: !o.off }, drawFcp() {}, B: { fcState: () => q, fcBg: () => { n++; } } }; const k = Object.keys(env); new Function(...k, 'why', W + ';fcpWant(why);')(...k.map(x => env[x]), o.why || 'mount'); return n; };
  const now = Date.now(); assert.equal(run({ t: 0 }), 1); assert.equal(run({ t: now - 30 * 60e3 }), 0); assert.equal(run({ t: now - 61 * 60e3 }), 1); assert.equal(run({ t: 0, busy: true }), 0);
  assert.equal(run({ t: 0, fail: now - 60e3 }), 0); assert.equal(run({ t: 0, fail: now - 6 * 60e3 }), 1); assert.equal(run({ t: 0, fail: now }, { why: 'retry' }), 1); assert.equal(run({ t: 0, fail: now }, { why: 'online' }), 1);
  assert.equal(run({ t: 0 }, { hidden: true }), 0); assert.equal(run({ t: 0 }, { root: null }), 0); assert.equal(run({ t: 0 }, { none: true }), 0); assert.equal(run({ t: 0 }, { off: true }), 0); assert.equal(run({ t: 0 }, { auto: false }), 0);
  const D = cut(M, 'function drawFcp(){', 'function fcpLong(').replace(/\.on\('click'[\s\S]*?\.on\('contextmenu'/, ''); assert.ok(!/fcpWant|fcBg/.test(D)); /* μόνο το ρητό πάτημα */ for (const w of ['mount', 'resume', 'online', 'store', 'move', 'limits', 'tick', 'retry']) assert.ok(M.includes("fcpWant('" + w + "')"), w);
});
