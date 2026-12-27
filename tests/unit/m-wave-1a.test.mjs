// m-wave-1a (Φάση 1Α του κοινού σχεδίου Claude + ChatGPT, Dinos 19/12 22:34 «ΝΑΙ»): claude/alkyon-wave-joint-plan-chatgpt-2026-12-19.md
// Κάθε test αναπαράγει ένα εύρημα του ελέγχου του ChatGPT (Alkyon-review-59e1e83) και αποτυγχάνει στον κώδικα του main 59e1e83.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const HOUR = 3600000;

/* ---------- βοηθητικά ---------- */
/* ο κώδικας μιας συνάρτησης από το αρχείο (για συναρτήσεις που ζουν μέσα σε μεγάλα αρχεία με DOM) */
function fnSrc(src, name) {
  const re = new RegExp('(^|[\\s;}])function ' + name + '\\(');
  const m = re.exec(src); if (!m) throw new Error('δεν βρέθηκε η συνάρτηση ' + name);
  let i = src.indexOf('{', m.index + m[0].length), d = 0, j = i;
  for (; j < src.length; j++) { const c = src[j]; if (c === '{') d++; else if (c === '}') { d--; if (d === 0) break; } }
  return src.slice(m.index + m[1].length, j + 1);
}
function tileFetch(u) {
  const f = path.join(ROOT, path.basename(String(u)));
  if (/cx_/.test(u) && fs.existsSync(f)) { const t = fs.readFileSync(f, 'utf8'); return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(t)) }); }
  return Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve(null) });
}
function coreBox(extra) {
  const box = Object.assign({ console, Math, Date, JSON, Promise, Uint8Array, Int32Array, Float64Array, isFinite, parseInt, setTimeout,
    atob: s => Buffer.from(s, 'base64').toString('binary'), location: { pathname: '/' }, fetch: tileFetch }, extra || {});
  box.window = box; box.globalThis = box; vm.createContext(box);
  vm.runInContext(SRC('seastate-core.js'), box, { filename: 'seastate-core.js' });
  return box;
}
/* ψεύτικο Open-Meteo: σταθερός άνεμος/κύμα για 24 ώρες πίσω και 6 μπροστά */
function omFake(opt) {
  const o = Object.assign({ windKn: 20, windDir: 270, open: 1.6, swH: 0.8, swDir: 270, swPer: 7, failWind: false, swNull: false, swDirNull: false }, opt || {});
  const now = Math.floor(Date.now() / HOUR) * HOUR, times = [];
  for (let k = -24; k <= 6; k++) times.push(new Date(now + k * HOUR).toISOString().slice(0, 16));
  const calls = [];
  const f = u => {
    u = String(u); calls.push(u);
    if (/cx_/.test(u)) return tileFetch(u);
    if (/api\.open-meteo\.com\/v1\/forecast/.test(u)) {
      if (o.failWind) return Promise.resolve({ ok: false, status: 503, json: () => Promise.resolve(null) });
      return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ hourly: { time: times, wind_speed_10m: times.map(() => o.windKn), wind_direction_10m: times.map(() => o.windDir) } }) });
    }
    if (/marine-api\.open-meteo\.com/.test(u)) return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ latitude: 0, longitude: 0, hourly: { time: times,
      wave_height: times.map(() => o.open), wave_period: times.map(() => 6), swell_wave_height: times.map(() => o.swNull ? null : o.swH),
      swell_wave_direction: times.map(() => o.swDirNull ? null : o.swDir), swell_wave_period: times.map(() => o.swPer) } }) });
    return tileFetch(u);
  };
  f.calls = calls; f.now = now; return f;
}
function waveBox(fake) {
  const box = coreBox({ fetch: fake, navigator: { onLine: true } });
  box.AK = { num: (v, d) => (+v).toFixed(d), T: (el, en) => el };
  vm.runInContext(SRC('v4/waveat.js'), box, { filename: 'v4/waveat.js' });
  return box;
}

/* ---------- 1. cache: το σημείο που ζητήθηκε πρώτο δεν αλλάζει το δεύτερο ---------- */
test('cache: δύο κοντινά σημεία (Πάφος, ίδιο κελί 0,02°) δίνουν το καθένα τη δική του τιμή, όποια σειρά κι αν ζητηθούν', async () => {
  const A = [34.735, 32.435], Bp = [34.735, 32.445];
  async function one(p) { const f = omFake(), b = waveBox(f); const r = await b.AK.waveAt(p[0], p[1], f.now); return r && r.spot; }
  const a0 = await one(A), b0 = await one(Bp);
  assert.ok(a0 != null && b0 != null, 'και τα δύο σημεία έχουν τιμή');
  assert.ok(Math.abs(a0 - b0) > 0.2, 'το τεστ έχει νόημα μόνο αν τα δύο σημεία διαφέρουν (' + a0 + ' / ' + b0 + ')');
  for (const order of [[A, Bp], [Bp, A]]) {
    const f = omFake(), b = waveBox(f); const res = {};
    for (const p of order) { const r = await b.AK.waveAt(p[0], p[1], f.now); res[p.join()] = r && r.spot; }
    assert.equal(res[A.join()], a0, 'Α με σειρά ' + order.map(p => p.join()).join(' → '));
    assert.equal(res[Bp.join()], b0, 'Β με σειρά ' + order.map(p => p.join()).join(' → '));
    /* και η σύγχρονη ανάγνωση (waveNow) δίνει την τιμή του σωστού σημείου */
    assert.equal(b.AK.waveNow(A[0], A[1], f.now).spot, a0); assert.equal(b.AK.waveNow(Bp[0], Bp[1], f.now).spot, b0);
  }
});

/* ---------- 2. ελλιπή δεδομένα δεν γίνονται «μπουνάτσα» ---------- */
test('ελλιπή δεδομένα: χωρίς άνεμο ή χωρίς ύψος swell → η τιμή του μοντέλου με σήμα, ποτέ 0 m', async () => {
  for (const opt of [{ failWind: true }, { swNull: true }]) {
    const f = omFake(opt), b = waveBox(f); const r = await b.AK.waveAt(34.735, 32.435, f.now);
    assert.ok(r, JSON.stringify(opt));
    assert.equal(r.spot, 1.6, 'spot = ανοιχτά (' + JSON.stringify(opt) + ')'); assert.equal(r.cons, 1.6); assert.equal(r.src, 'model'); assert.equal(r.nolocal, true);
  }
});
test('swell με ύψος αλλά χωρίς διεύθυνση → θεωρείται εκτεθειμένο (όχι η διεύθυνση του ανέμου)', () => {
  const b = coreBox(), SC = b.AlkyonSeaCore;
  return SC.cellLoad(35.115, 32.29).then(cl => {
    assert.ok(cl, 'κελί κοντά στο Αρναούτη');
    const r = SC.spot(cl, { windKn: 0, windDir: 90, open: 1.0, swH: 1.0, swDir: null, swPer: 8, dur: 6 });
    assert.equal(Math.round(r.swellEff * 100) / 100, 1.0);
  });
});

/* ---------- 4. το όριο βάθους δεν ακυρώνει τις δικλίδες του conservative ---------- */
function capeCell() {
  /* συνθετικό κελί: βάθος 1 m, 1 km από ακτή, κλειστό προς Δ (2 km) αλλά ανοιχτό ±40° (80 km) → capeNear */
  const f = new Uint8Array(16).fill(210); f[12] = 8;
  return { t: { f, d: new Uint8Array([20]), z: new Uint8Array([1]) }, k: 0 };
}
test('conservative: με βάθος 1 m και ενεργό κανόνα ακρωτηρίου δίνει τουλάχιστον το κύμα ανοιχτά', () => {
  const SC = coreBox().AlkyonSeaCore, cl = capeCell(), inp = { windKn: 0, windDir: 270, open: 2.0, swH: 1.8, swDir: 270, swPer: 8, dur: 6 };
  assert.equal(SC.capeNear(cl, 270), true);
  const r = SC.spot(cl, inp), c = SC.conservative(cl, inp, r);
  assert.ok(c >= 2.0, 'cons ' + c);
  assert.ok(r.spot <= 0.55 + 1e-9, 'το spot κρατά το όριο θραύσης'); assert.equal(r.breaking, true, 'σήμα πιθανής θραύσης');
  assert.ok(r.hiRaw >= r.hi, 'το hiRaw κρατιέται πριν από το όριο');
});
test('conservative: χωρίς ακρωτήριο, το ελάχιστο 50% του swell δεν το κόβει το βάθος', () => {
  const SC = coreBox().AlkyonSeaCore, cl = capeCell(); cl.t.f.fill(8); /* κλειστό παντού → όχι capeNear */
  const inp = { windKn: 0, windDir: 270, open: 2.0, swH: 1.8, swDir: 270, swPer: 8, dur: 6 };
  assert.equal(SC.capeNear(cl, 270), false);
  assert.ok(SC.conservative(cl, inp) >= 0.9 - 1e-9);
});

/* ---------- 3 + 5. πύλη θάλασσας, νυχτερινά όρια, είδος τόπου, διόρθωση χρήστη ---------- */
const FV = SRC('v4/forecast-view.js');
function gateBox(o) {
  o = Object.assign({ prof: 'boat', f: 1, place: { id: 'p1', kind: 'fcpoint', lat: 35.07, lon: 32.35 }, w: null, night: true }, o);
  /* δηλωμένη αλλαγή m-dam-fc (27/12): τρόπος της σελίδας = FP()· στη θάλασσα ίδιος με το B.prof */ 
  const B = { prof: () => o.prof, nightStrict: () => o.night, nightLims: L => ({ wind: 10, gust: 15, wave: 0.75 }), waveNow: () => o.w, waveCov: () => o.cov || { st: 'none', need: false }, fcpIs: p => !!(p && p.kind === 'fcpoint') };
  const box = { wvLoad: () => {}, FP: () => o.prof, B, PF: { lims: () => ({ wind: 20, gust: 30, wave: 1.0 }) }, st: { place: o.place, fc: null }, waveFactor: () => o.f,
    today: () => '2026-12-19', nowHr: () => 0, bestRun: () => null, window: o.window || {}, Math, Date, JSON, isFinite, String };
  vm.createContext(box);
  const names = ['LIM', 'wvQ', 'wvF', 'waveOf', 'wvV', 'wvGate', 'gateOf'];
  for (const n of ['gateWhy', 'shelOk', 'seaPlace', 'safeV', 'vv', 'locPend', 'aggGate', 'dayGateK', 'offV', 'noLoc']) if (new RegExp('function ' + n + '\\(').test(FV)) names.push(n);
  vm.runInContext(names.map(n => fnSrc(FV, n)).join('\n'), box);
  return box;
}
function day(q) { return { date: '2026-12-19', rise: 6 * 60, set: 17 * 60, safe: true, win: null, best: 50, hours: [q] }; }
test('πύλη: νύχτα, άνεμος 15 kn πάνω από το νυχτερινό όριο 10 → ⛔, όχι «⚠ μόνο σε προφυλαγμένα»', () => {
  const w = { src: 'coast', open: 1.3, spot: 0.3, cons: 0.4, hi: 0.35 };
  const b = gateBox({ w }), q = { hr: 22, t: '2026-12-19T22:00', wind: 15, gust: 18, wave: 1.3, safe: false, code: 0 }, fc = { tz: 0, days: [day(q)] };
  b.wvGate(fc); assert.equal(q.safe, false); assert.equal(b.gateOf(q, fc), 'no');
});
test('πύλη: ακτή, κύμα που φαίνεται 0,95 αλλά συντηρητική τιμή 1,20 πάνω από όριο 1,00 → εκτός ορίων', () => {
  const w = { src: 'coast', open: 1.3, spot: 0.95, cons: 1.2, hi: 1.0 };
  const b = gateBox({ w, prof: 'shore', night: false }), q = { hr: 10, t: '2026-12-19T10:00', wind: 8, gust: 10, wave: 0.95, safe: true, code: 0 }, fc = { tz: 0, days: [day(q)] };
  b.wvGate(fc); assert.equal(q.safe, false);
});
test('πύλη: σκάφος με τόπο GPS → ⛔ (κρίνει το ανοιχτά)· με επιλεγμένο σημείο στη θάλασσα → ⚠, ποτέ πράσινο', () => {
  const w = { src: 'coast', open: 1.3, spot: 0.3, cons: 0.5, hi: 0.4, distKm: 1.5, depth: 30, breaking: false, depthQ: 'emodnet', durQ: 'complete' };
  const mk = place => { const b = gateBox({ w, place, night: false }), q = { hr: 10, t: '2026-12-19T10:00', wind: 8, gust: 10, wave: 1.3, safe: false, code: 0 }, fc = { tz: 0, days: [day(q)] }; b.wvGate(fc); return [q.safe, b.gateOf(q, fc)]; };
  assert.deepEqual(mk({ id: 'gps', gps: true, lat: 35.07, lon: 32.35 }), [false, 'no']);
  assert.deepEqual(mk({ id: 'p1', kind: 'fcpoint', lat: 35.07, lon: 32.35 }), [false, 'shel']);
});
test('πύλη: χωρίς ⚠ όταν υπάρχει πιθανή θραύση ή ελλιπή τοπικά δεδομένα', () => {
  for (const extra of [{ breaking: true }, { nolocal: true }, { breaking: undefined }, { depthQ: undefined }, { depthQ: 'shallow' }, { durQ: 'missing_gap' }]) {
    const w = Object.assign({ src: 'coast', open: 1.3, spot: 0.3, cons: 0.5, hi: 0.4, distKm: 1.5, depth: 30, breaking: false, depthQ: 'emodnet', durQ: 'complete' }, extra);
    const b = gateBox({ w, night: false }), q = { hr: 10, t: '2026-12-19T10:00', wind: 8, gust: 10, wave: 1.3, safe: false, code: 0 }, fc = { tz: 0, days: [day(q)] };
    b.wvGate(fc); assert.equal(b.gateOf(q, fc), 'no', JSON.stringify(extra));
  }
});
test('διόρθωση χρήστη: «πιο ήρεμη» (f 0,875) δεν χαλαρώνει τον έλεγχο ορίων (ωμό ανοιχτά 1,10 > όριο 1,00)', () => {
  const w = { src: 'coast', open: 1.10, spot: 0.5, cons: 0.6, hi: 0.55 };
  const b = gateBox({ w, f: 0.875, night: false }), q = { hr: 10, t: '2026-12-19T10:00', wind: 8, gust: 10, wave: 0.96, safe: true, code: 0 }, fc = { tz: 0, days: [day(q)] };
  b.wvGate(fc); assert.equal(q.safe, false);
});
test('διόρθωση χρήστη χωρίς τοπική εκτίμηση: το ωμό κύμα (κύμα ÷ f) κρίνει', () => {
  const b = gateBox({ w: null, f: 0.875, night: false }), q = { hr: 10, t: '2026-12-19T10:00', wind: 8, gust: 10, wave: 0.96, safe: true, code: 0 }, fc = { tz: 0, days: [day(q)] };
  b.wvGate(fc); assert.equal(q.safe, false);
});

/* ---------- 6. seaF: κενή τιμή δεν γίνεται +1 ---------- */
test('seaF: όταν δεν ξέρουμε τι έδειχνε η εφαρμογή (null/undefined/NaN), f = 0', () => {
  const T = SRC('v4/trip.js'), box = { Math, isFinite };
  vm.createContext(box); vm.runInContext(T.match(/var SEAC=\[[\s\S]*?\];/)[0] + '\n' + fnSrc(T, 'seaF'), box);
  for (let i = 0; i < 5; i++) for (const v of [null, undefined, NaN, '']) assert.equal(box.seaF(i, v), 0, 'κατηγορία ' + i + ', τιμή ' + v);
  assert.equal(box.seaF(4, 0.4), 1); assert.equal(box.seaF(0, 0.9), -1); /* οι κανονικές περιπτώσεις μένουν ίδιες */
});

/* ---------- 7. πλακίδια: ημισφαίρια και ακέραιο πλάτος ---------- */
test('tkey: νότιο/δυτικό ημισφαίριο δεν μπερδεύεται με βόρειο/ανατολικό· τα σημερινά ονόματα μένουν ίδια', () => {
  const SC = coreBox().AlkyonSeaCore;
  assert.equal(SC.tkey(34, 32), 'N34E032'); assert.notEqual(SC.tkey(-34, -32), SC.tkey(34, 32));
  assert.equal(SC.tkey(-34, -32), 'S34W032'); assert.equal(SC.tkey(-1, 5), 'S01E005');
});
test('cellAt: σημείο σε ακριβώς ακέραιο πλάτος (35,000°) βρίσκει το κελί του', async () => {
  const SC = coreBox().AlkyonSeaCore; await SC.loadIndex(); await SC.loadTile('N35E032');
  const t = SC.tileAt(35.5, 32.5); assert.ok(t);
  let c = -1; for (let i = 0; i < t.w; i++) if (t.idx[(t.h - 1) * t.w + i] >= 0) { c = i; break; }
  assert.ok(c >= 0, 'υπάρχει θαλάσσιο κελί στην κάτω σειρά του πλακιδίου');
  assert.ok(SC.cellAt(35.0, 32 + (c + 0.5) * 0.01), 'κελί στο 35,000°');
});

/* ---------- 8. τα ψάρια κρατούν την έκδοση του αλγορίθμου κύματος ---------- */
test('cond: νέο ψάρι κρατά την έκδοση αλγορίθμου κύματος (walg), ώστε τα παλιά (πιθανή σύγκρουση cache) να ξεχωρίζουν', async () => {
  assert.match(SRC('v4/condat.js'), /walg/);
  const f = omFake(), b = waveBox(f); const r = await b.AK.waveAt(34.735, 32.435, f.now);
  assert.equal(r.alg, b.AlkyonSeaCore.ALG); assert.ok(b.AlkyonSeaCore.ALG);
});

/* ---------- 2ο commit: review του ChatGPT στο 9d9f18f (Alkyon-review-9d9f18f) ---------- */
test('cache (review 9d9f18f): δύο σημεία 18 m μακριά, σε διαφορετικά κελιά, ίδιο κλειδί 3 δεκαδικών → το καθένα τη δική του τιμή', async () => {
  const A = [34.735, 32.4399], Bp = [34.735, 32.4401];
  async function one(p) { const f = omFake(), b = waveBox(f); return (await b.AK.waveAt(p[0], p[1], f.now)).spot; }
  const a0 = await one(A), b0 = await one(Bp);
  assert.ok(Math.abs(a0 - b0) > 0.2, a0 + ' / ' + b0);
  for (const order of [[A, Bp], [Bp, A]]) {
    const f = omFake(), b = waveBox(f), res = {};
    for (const p of order) res[p.join()] = (await b.AK.waveAt(p[0], p[1], f.now)).spot;
    assert.equal(res[A.join()], a0); assert.equal(res[Bp.join()], b0);
    assert.equal(b.AK.waveNow(A[0], A[1], f.now).spot, a0); assert.equal(b.AK.waveNow(Bp[0], Bp[1], f.now).spot, b0);
    /* και ένα μόνο αίτημα στο Open-Meteo για τα δύο σημεία (ίδιο αίτημα 3 δεκαδικών) */
    assert.equal(f.calls.filter(u => /marine-api/.test(u)).length, 1);
  }
});
test('διάρκεια (review 9d9f18f): αν λείπει η ώρα t−1 του ανέμου, η συντηρητική τιμή δεν πέφτει (ποτέ ευνοϊκότερη ένδειξη)', async () => {
  const P = [34.735, 32.4401], opt = { windKn: 18, windDir: 270, open: 0.8, swH: 0.2, swDir: 270, swPer: 7 };
  const f1 = omFake(opt), b1 = waveBox(f1), full = await b1.AK.waveAt(P[0], P[1], f1.now);
  /* ίδιο, αλλά η ώρα t−1 h λείπει από τον άνεμο */
  const f2 = omFake(opt), b2 = waveBox((u) => { const r = f2(u); if (!/api\.open-meteo\.com\/v1\/forecast/.test(String(u))) return r;
    return r.then(x => ({ ok: true, status: 200, json: () => x.json().then(j => { const k = j.hourly.time.indexOf(new Date(f2.now - HOUR).toISOString().slice(0, 16)); j.hourly.wind_speed_10m[k] = null; j.hourly.wind_direction_10m[k] = null; return j; }) })); });
  const gap = await b2.AK.waveAt(P[0], P[1], f2.now);
  assert.equal(full.durQ, 'complete'); assert.equal(gap.durQ, 'missing_gap');
  assert.ok(gap.cons >= full.cons - 1e-9, 'cons με κενό ' + gap.cons + ' ≥ πλήρες ' + full.cons);
  assert.ok(gap.hi >= full.hi - 1e-9, 'hi με κενό ' + gap.hi + ' ≥ πλήρες ' + full.hi);
});
test('ελλιπή arrays (review 9d9f18f): απάντηση ανέμου χωρίς wind_direction_10m → καμία εξαίρεση JS, τιμή μοντέλου', async () => {
  const f = omFake(), b = waveBox((u) => { const r = f(u); if (!/api\.open-meteo\.com\/v1\/forecast/.test(String(u))) return r;
    return r.then(x => ({ ok: true, status: 200, json: () => x.json().then(j => { delete j.hourly.wind_direction_10m; return j; }) })); });
  const r = await b.AK.waveAt(34.735, 32.435, f.now);
  assert.equal(r.src, 'model'); assert.equal(r.spot, 1.6); assert.equal(r.nolocal, true);
});
test('safeV (review 9d9f18f): σκάφος f<1 κρατά και το ωμό σημείο· ακτή f>1 κρατά και cons×f', () => {
  const day1 = q => ({ date: '2026-12-19', rise: 6 * 60, set: 17 * 60, safe: true, win: null, best: 50, hours: [q] });
  const b1 = gateBox({ w: { src: 'coast', open: 0.9, spot: 1.1, cons: 1.3, hi: 1.2 }, f: 0.875, night: false }), q1 = { hr: 10, t: '2026-12-19T10:00', wind: 8, gust: 10, wave: 0.9, safe: true, code: 0 };
  b1.wvGate({ tz: 0, days: [day1(q1)] }); assert.equal(q1.safe, false, 'σκάφος');
  const b2 = gateBox({ w: { src: 'coast', open: 0.9, spot: 0.85, cons: 0.96, hi: 0.9 }, f: 1.1, prof: 'shore', night: false }), q2 = { hr: 10, t: '2026-12-19T10:00', wind: 8, gust: 10, wave: 0.85, safe: true, code: 0 };
  b2.wvGate({ tz: 0, days: [day1(q2)] }); assert.equal(q2.safe, false, 'ακτή');
});
test('seaPlace (review 9d9f18f): τόπος kind=port ή αποθηκευμένος χωρίς τύπο → όχι ⚠ για σκάφος· άγνωστος άνεμος → όχι ⚠', () => {
  const w = { src: 'coast', open: 1.3, spot: 0.3, cons: 0.5, hi: 0.4, distKm: 1.0, depth: 30, breaking: false, depthQ: 'emodnet', durQ: 'complete' };
  const mk = (place, wind) => { const b = gateBox({ w, place, night: false }), q = { hr: 10, t: '2026-12-19T10:00', wind, gust: 10, wave: 1.3, safe: false, code: 0 }, fc = { tz: 0, days: [day(q)] }; b.wvGate(fc); return b.gateOf(q, fc); };
  assert.equal(mk({ id: 'port', kind: 'port', lat: 35, lon: 32 }, 8), 'no');
  assert.equal(mk({ id: 'p7', name: 'Λατσί', lat: 35, lon: 32 }, 8), 'no');
  assert.equal(mk({ id: 'p1', kind: 'fcpoint', lat: 35, lon: 32 }, null), 'no');
  assert.equal(mk({ id: 'p1', kind: 'fcpoint', lat: 35, lon: 32 }, 8), 'shel');
});
test('ocLerp/ocLerpDir (review 9d9f18f): κενό δεν γεμίζει με την άλλη ώρα· σε ακριβή ώρα με τιμή, η τιμή', () => {
  const C = SRC('v4/condat.js'), box = { Math, isFinite, HOUR }; vm.createContext(box);
  vm.runInContext(fnSrc(C, 'num') + '\n' + fnSrc(C, 'ocLerp') + '\n' + fnSrc(C, 'ocLerpDir'), box);
  const ts = [0, HOUR, 2 * HOUR];
  assert.equal(box.ocLerp(ts, [10, null, 20], HOUR), null); assert.equal(box.ocLerp(ts, [10, null, 20], HOUR / 2), null);
  assert.equal(box.ocLerp(ts, [10, null, 20], 0), 10); assert.equal(box.ocLerp(ts, [10, 20, 30], HOUR / 2), 15);
  assert.equal(box.ocLerpDir(ts, [350, null, 10], HOUR), null); assert.equal(box.ocLerpDir(ts, [350, 10, 30], HOUR / 2), 0);
});
test('condWaveQ (review 9d9f18f): waveSpot χωρίς walg = potential_cache_conflict· μόνο το ok επιτρέπεται για αξιολόγηση', () => {
  const C = SRC('v4/condat.js'), box = {}; vm.createContext(box); vm.runInContext(fnSrc(C, 'waveQ'), box);
  assert.equal(box.waveQ({ waveSpot: 0.4, waveOpen: 0.9, waveSrc: 'coast' }), 'potential_cache_conflict');
  assert.equal(box.waveQ({ waveSpot: 0.4, waveOpen: 0.9, waveSrc: 'coast', walg: 'w1a', waveDurQ: 'complete', waveBreaking: false, waveDepthQ: 'emodnet' }), 'ok');
  assert.equal(box.waveQ({ waveSpot: 0.4, waveOpen: 0.9, waveSrc: 'coast', walg: 'w1a', waveDurQ: 'missing_gap', waveBreaking: false, waveDepthQ: 'emodnet' }), 'uncertain');
  assert.equal(box.waveQ({ waveSpot: 0.9, waveOpen: 0.9, waveSrc: 'coast', walg: 'w1a', waveNoLocal: true }), 'no_local');
  assert.equal(box.waveQ({ waveSpot: 0.9, waveOpen: 0.9, waveSrc: 'model', walg: 'w1a' }), 'model');
  assert.equal(box.waveQ({}), 'none'); assert.match(C, /B\.condWaveQ=waveQ/);
});

/* ---------- 3ο commit: review του ChatGPT στο 99de7c2 (Alkyon-review-99de7c2) ---------- */
test('ανεπαρκή τοπικά δεδομένα (review 99de7c2): με ακτή και nolocal → ⚪ «unk», ποτέ «εντός»· με άλλη υπέρβαση → ⛔', () => {
  const w = { src: 'model', open: 0.8, spot: 0.8, cons: 0.8, hi: 0.8, nolocal: true };
  const mk = wind => { const b = gateBox({ w, prof: 'shore', night: false }), q = { hr: 10, t: '2026-12-19T10:00', wind, gust: 10, wave: 0.8, safe: true, code: 0 }, fc = { tz: 0, days: [day(q)] }; b.wvGate(fc); return [q.safe, b.gateOf(q, fc)]; };
  assert.deepEqual(mk(8), [false, 'unk']); assert.deepEqual(mk(25), [false, 'no']);
  const FVs = SRC('v4/forecast-view.js'); assert.match(FVs, /unk:\['\?'/); assert.match(SRC('v4/refine.css'), /\.fbsea\.g-unk/);
});
test('offline (review 99de7c2): νέο γειτονικό σημείο από δεδομένα 4 ωρών δεν φαίνεται φρέσκο (ηλικία = λήψης, όχι υπολογισμού)', async () => {
  const f = omFake(), b = waveBox(f); await b.AK.waveAt(34.735, 32.4399, f.now);
  const R = b.AK._waveRaw(); Object.keys(R).forEach(k => { R[k].t -= 4 * HOUR; }); b.navigator.onLine = false;
  const r = await b.AK.waveAt(34.735, 32.4401, f.now); assert.ok(r, 'η παλιά πρόγνωση χρησιμοποιείται για την ώρα της');
  assert.equal(b.AK.waveNow(34.735, 32.4401, f.now), null, 'αλλά δεν δίνεται ως τρέχουσα');
  const m = Object.values(b.AK._waveMem()).sort((x, y) => y.ct - x.ct)[0]; /* ο τελευταίος υπολογισμός = σημείο Β */ assert.ok(m.ct - m.rt >= 4 * HOUR - 1000, 'rt = χρόνος λήψης, ct = υπολογισμού');
});
test('τόπος (review 99de7c2, πραγματικά fcpIs/fcpMig): ρητό kind=port δεν γίνεται ποτέ fcpoint από το όνομα· seaPlace θέλει ρητό kind', () => {
  const FVs = SRC('v4/forecast-view.js'), store = {};
  const box = { B: {}, ls: { get: (k, d) => k in store ? store[k] : d, set: (k, v) => { store[k] = v; } }, String };
  vm.createContext(box);
  vm.runInContext(FVs.match(/var FCPN=[^\n]*/)[0] + '\n' + FVs.match(/B\.fcpIs=function[^\n]*/)[0] + '\n' + fnSrc(FVs, 'fcpMig') + '\n' + fnSrc(FVs, 'seaPlace'), box);
  store['alkyon-places'] = [{ id: 'p', kind: 'port', name: 'Map point', lat: 35, lon: 32 }, { id: 'q', name: 'Map point', lat: 35, lon: 32 }];
  box.fcpMig(); const [port, old] = store['alkyon-places'];
  assert.equal(port.kind, 'port'); assert.equal(box.B.fcpIs(port), false); assert.equal(box.seaPlace(port, { src: 'coast' }), false);
  assert.equal(old.kind, 'fcpoint', 'παλιά καρφίτσα χάρτη χωρίς kind → fcpoint (μόνο με θαλάσσιο κελί δίνει ⚠)');
  assert.equal(box.seaPlace(old, { src: 'coast' }), true); assert.equal(box.seaPlace(old, { src: 'model' }), false);
  assert.equal(box.seaPlace({ id: 'z', name: 'Map point', lat: 35, lon: 32 }, { src: 'coast' }), false, 'χωρίς ρητό kind (πριν τη μετατροπή) → όχι');
});
test('ocLerp (review 99de7c2): λείπει ολόκληρη η ώρα από τη σειρά → null· κανονική παρεμβολή ανάμεσα σε διαδοχικές ώρες μένει', () => {
  const C = SRC('v4/condat.js'), box = { Math, isFinite, HOUR }; vm.createContext(box);
  vm.runInContext(fnSrc(C, 'num') + '\n' + fnSrc(C, 'ocLerp') + '\n' + fnSrc(C, 'ocLerpDir'), box);
  assert.equal(box.ocLerp([0, 2 * HOUR], [10, 30], HOUR), null); assert.equal(box.ocLerpDir([0, 2 * HOUR], [350, 10], HOUR), null);
  assert.ok(Math.abs(box.ocLerp([0, HOUR], [10, 20], 35 * 60000) - (10 + 10 * 35 / 60)) < 1e-9);
});
test('waveAt (review 99de7c2): κάθε τοπική εκτίμηση έχει durQ, breaking, depthQ· το shelOk θέλει durQ complete', async () => {
  const f = omFake(), b = waveBox(f), r = await b.AK.waveAt(34.735, 32.4401, f.now);
  assert.equal(r.src, 'coast'); assert.ok(['complete', 'history_start', 'missing_gap'].includes(r.durQ)); assert.equal(typeof r.breaking, 'boolean'); assert.ok(r.depthQ);
  const w = { src: 'coast', open: 1.3, spot: 0.3, cons: 0.5, hi: 0.4, breaking: false, depthQ: 'emodnet' }; /* χωρίς durQ */
  const g = gateBox({ w, night: false }), q = { hr: 10, t: '2026-12-19T10:00', wind: 8, gust: 10, wave: 1.3, safe: false, code: 0 }, fc = { tz: 0, days: [day(q)] };
  g.wvGate(fc); assert.equal(g.gateOf(q, fc), 'no');
});

/* ---- review ChatGPT 40f776d ---- */
function _unused_loadBox(o) {
  const calls = [], B = { waveDay: (la, lo) => { calls.push([la, lo]); return o.fail ? Promise.reject(new Error('x')) : Promise.resolve({ h: { a: 1 } }); }, waveNow: () => o.have || null };
  let now = 1e12; const D = { now: () => now };
  const box = { B, st: { place: o.place }, draw: () => {}, Date: D, String, Promise };
  vm.createContext(box); vm.runInContext('var wvKey=null;\n' + fnSrc(FV, 'wvLoad').replace(/^\/\*[\s\S]*?\*\/\s*/, ''), box);
  box.vmVars = SRC; return { box, calls, tick: ms => { now += ms; } };
}
test('wvLoad (review 40f776d P0.1): σημείο Β 18 m από το Α (ίδια 2 δεκαδικά) → νέα φόρτωση· ίδιο σημείο με φρέσκα δεδομένα → καμία', async () => {
  const pre = FV.match(/var wvAt=0, wvBusy=false;/); assert.ok(pre, 'wvAt/wvBusy');
  const calls = [], B = { waveDay: (la, lo) => { calls.push([la, lo]); return Promise.resolve({ h: { a: 1 } }); }, waveNow: () => B._have };
  const box = { B, st: { place: { lat: 34.735, lon: 32.4399 } }, draw: () => {}, Date, String, Promise };
  vm.createContext(box); vm.runInContext('var wvKey=null, wvAt=0, wvBusy=false;\n' + fnSrc(FV, 'wvLoad'), box);
  box.wvLoad(); await new Promise(r => setTimeout(r, 0));
  box.st.place = { lat: 34.735, lon: 32.4401 }; box.wvLoad(); await new Promise(r => setTimeout(r, 0));
  assert.equal(calls.length, 2); assert.deepEqual(calls[1], [34.735, 32.4401]);
  B._have = { spot: 1 }; box.wvLoad(); assert.equal(calls.length, 2);
});
test('wvLoad (review 40f776d P0.1): μετά από αποτυχία ξαναδοκιμάζει (όχι αμέσως, όχι βρόχος)· όταν λήξουν τα δεδομένα ξαναφορτώνει', async () => {
  let now = 1e12, fail = true; const calls = [];
  const B = { waveDay: () => { calls.push(1); return fail ? Promise.reject(new Error('x')) : Promise.resolve({ h: { a: 1 } }); }, waveNow: () => null };
  const box = { B, st: { place: { lat: 34.7, lon: 32.4 } }, draw: () => {}, Date: { now: () => now }, String, Promise };
  vm.createContext(box); vm.runInContext('var wvKey=null, wvAt=0, wvBusy=false;\n' + fnSrc(FV, 'wvLoad'), box);
  box.wvLoad(); await new Promise(r => setTimeout(r, 0)); box.wvLoad(); assert.equal(calls.length, 1);
  now += 61000; fail = false; box.wvLoad(); await new Promise(r => setTimeout(r, 0)); assert.equal(calls.length, 2);
});
test('dayGateK (review 40f776d P0.2): «νύχτα» δεν σημαίνει εντός· 21:00 με 25 kn → ⛔, με ανεπαρκή δεδομένα → unk', () => {
  const mk = (wind, w) => { const b = gateBox({ w, prof: 'shore', night: false }), q = { hr: 21, t: '2026-12-19T21:00', wind, gust: 10, wave: 0.3, safe: wind <= 20, code: 0 },
    d = { date: '2026-12-19', rise: 6 * 60, set: 17 * 60, safe: false, why: 'night', win: null, best: null, hours: [q] }, fc = { tz: 0, days: [d] }; b.wvGate(fc); return b.dayGateK(fc, d); };
  assert.equal(mk(25, null), 'no');
  assert.equal(mk(8, { src: 'model', open: 0.8, spot: 0.8, cons: 0.8, hi: 0.8, nolocal: true }), 'unk');
  assert.equal(mk(8, null), 'ok');
});
test('εκκρεμής τοπική αξιολόγηση (review 40f776d): περιοχή με πλακίδια ακτής, ώρα σε 72 h, χωρίς τοπικά δεδομένα ακόμα → όχι πράσινο', () => {
  const t = new Date(Date.now() + 2 * HOUR).toISOString().slice(0, 13) + ':00';
  const SC = { st: 'loading', need: true };
  const run = sc => { const b = gateBox({ w: null, prof: 'shore', night: false, cov: sc }), q = { hr: 10, t, wind: 8, gust: 10, wave: 0.3, safe: true, code: 0 }, fc = { tz: 0, days: [day(q)] }; b.wvGate(fc); return [q.safe, b.gateOf(q, fc)]; };
  assert.deepEqual(run(SC), [false, 'unk']);
  assert.deepEqual(run({ st: 'none', need: false }), [true, 'ok']); assert.deepEqual(run({ st: 'error', need: false }), [false, 'unk']);
});
test('κύρια κάρτα (review 40f776d UX): μόνη αιτία ανεπαρκή δεδομένα → ουδέτερη ένδειξη, όχι «Μείνε μέσα»· SVG «?», όχι emoji, χωρίς κόψιμο', () => {
  assert.match(FV, /unkOnly=!lake&&!CL&&!shelOnly|unkOnly=!CL&&agg==='unk'/); /* δηλωμένη αλλαγή (m-wave-ux): κοινός κανόνας aggGate */ assert.match(FV, /unkEl\(unkQ,fc,'fcasea unk'\)/);
  assert.match(FV, /Δεν υπάρχουν αρκετά στοιχεία για το κύμα εδώ/); assert.match(FV, /Άγνωστο τοπικό κύμα/); assert.doesNotMatch(FV, /'⚪/);
  const css = SRC('v4/refine.css'); assert.match(css, /\.fcasea\.unk\{[^}]*white-space:normal/); assert.match(css, /\.qico\{/);
});

/* ---- review ChatGPT 0e63501 ---- */
test('πλακίδια (review 0e63501 P0.1): η ενσωματωμένη λίστα = cx_index.json· χωρίς index η κάλυψη είναι γνωστή', () => {
  const idx = JSON.parse(SRC('cx_index.json')).tiles.map(t => t.slice(3)).sort();
  const b = coreBox({ fetch: () => Promise.reject(new Error('offline')) }), SC = b.AlkyonSeaCore;
  assert.deepEqual([...SC.MAN].sort(), idx);
  assert.equal(SC.hasTile('N34E032'), true); assert.equal(SC.hasTile('N10E010'), false);
  assert.equal(SC.tileState('N34E032'), 'loading'); assert.equal(SC.tileState('N10E010'), 'none');
});
function slowFake(opt) { const f = omFake(opt), o = Object.assign({ idxFail: false, seaFail: false }, opt || {});
  const g = u => { u = String(u); if (/cx_index/.test(u) && o.idxFail) { f.calls.push(u); return Promise.resolve({ ok: false, status: 503, json: () => Promise.resolve(null) }); }
    if (/marine-api/.test(u) && o.seaFail) { f.calls.push(u); return Promise.resolve({ ok: false, status: 503, json: () => Promise.resolve(null) }); } return f(u); };
  g.calls = f.calls; g.now = f.now; g.o = o; return g; }
test('cold start (review 0e63501 P0.1): πριν φορτώσει ή αν αποτύχει το cx_index, η Πάφος δεν κρίνεται «χωρίς κάλυψη»· μετά → coast', async () => {
  const f = slowFake({ idxFail: true, windKn: 18, windDir: 270, open: 0.8, swH: 0.2 }), b = waveBox(f), P = [34.735, 32.4401];
  assert.equal(b.AK.waveCov(P[0], P[1]).st, 'loading');
  await b.AK.waveDay(P[0], P[1]);
  const c = b.AK.waveCov(P[0], P[1]); assert.equal(c.st, 'ok', JSON.stringify(c));
  assert.equal(b.AK.waveNow(P[0], P[1], f.now).src, 'coast');
});
test('αποτυχία θάλασσας (review 0e63501 P0.1): κατάσταση error (όχι none), ξαναδοκιμάζει μετά την αναμονή, όχι πριν', async () => {
  const f = slowFake({ seaFail: true }), b = waveBox(f), P = [34.735, 32.4401];
  assert.equal(await b.AK.waveDay(P[0], P[1]), null);
  let c = b.AK.waveCov(P[0], P[1]); assert.equal(c.st, 'error'); assert.equal(c.need, false);
  const n0 = f.calls.filter(u => /marine-api/.test(u)).length;
  await b.AK.waveDay(P[0], P[1]); assert.equal(f.calls.filter(u => /marine-api/.test(u)).length, n0, 'όχι νέο αίτημα μέσα στην αναμονή');
  b.AK._waveFail()['34.735,32.440'].next = 0; f.o.seaFail = false;
  assert.equal(b.AK.waveCov(P[0], P[1]).need, true);
  const m = await b.AK.waveDay(P[0], P[1]); assert.ok(m && m.h); assert.equal(b.AK.waveCov(P[0], P[1]).st, 'ok');
});
test('μερική αποτυχία (review 0e63501 P1.2): πέφτει μόνο ο άνεμος → unk· στη νέα προσπάθεια ζητείται ΜΟΝΟ ο άνεμος και γίνεται coast', async () => {
  const f = omFake({ failWind: true }), b = waveBox(f), P = [34.735, 32.4401];
  await b.AK.waveDay(P[0], P[1]);
  assert.equal(b.AK.waveNow(P[0], P[1], f.now).nolocal, true); assert.equal(b.AK.waveCov(P[0], P[1]).st, 'error');
  const mar = () => f.calls.filter(u => /marine-api/.test(u)).length, wnd = () => f.calls.filter(u => /v1\/forecast/.test(u)).length, m0 = mar(), w0 = wnd();
  b.AK._waveFail()['34.735,32.440'].next = 0;
  const g = omFake({ failWind: false }); b.fetch = u => { f.calls.push(String(u)); return g(u); };
  await b.AK.waveDay(P[0], P[1]);
  assert.equal(wnd(), w0 + 1); assert.equal(mar(), m0, 'η θάλασσα δεν ξαναζητήθηκε');
  assert.equal(b.AK.waveNow(P[0], P[1], f.now).src, 'coast'); assert.equal(b.AK.waveCov(P[0], P[1]).st, 'ok');
});
test('ορίζοντας (review 0e63501 P1.1): forecast_hours=73 + past_hours=24 και στα δύο αιτήματα· τοπική εκτίμηση μόνο ως +72 h', async () => {
  const W = SRC('v4/waveat.js'); assert.doesNotMatch(W.replace(/\/\*[\s\S]*?\*\//g, ''), /forecast_days/); assert.match(W, /past_hours=24&forecast_hours=73/);
  const now = Math.floor(Date.now() / HOUR) * HOUR, times = []; for (let k = -24; k <= 96; k++) times.push(new Date(now + k * HOUR).toISOString().slice(0, 16));
  const f = u => { u = String(u); if (/cx_/.test(u)) return tileFetch(u);
    if (/v1\/forecast/.test(u)) return Promise.resolve({ ok: true, json: () => Promise.resolve({ hourly: { time: times, wind_speed_10m: times.map(() => 15), wind_direction_10m: times.map(() => 270) } }) });
    return Promise.resolve({ ok: true, json: () => Promise.resolve({ latitude: 0, longitude: 0, hourly: { time: times, wave_height: times.map(() => 1), wave_period: times.map(() => 6), swell_wave_height: times.map(() => 0.5), swell_wave_direction: times.map(() => 270), swell_wave_period: times.map(() => 7) } }) }); };
  const b = waveBox(f), m = await b.AK.waveDay(34.735, 32.4401);
  assert.ok(m.h[now + 72 * HOUR]); assert.equal(m.h[now + 73 * HOUR], undefined); assert.equal(m.h[now + 90 * HOUR], undefined);
});
test('τιμή ανοιχτά (review 0e63501 P0.2): w.open → q.waveOff → q.wave· ετικέτα από την προέλευση, και σε ⛔ για άνεμο', () => {
  const b = gateBox({ w: null, prof: 'shore', night: false, cov: { st: 'loading', need: true } }), t = new Date(Date.now() + 2 * HOUR).toISOString().slice(0, 13) + ':00';
  const q = { hr: 10, t, wind: 8, gust: 10, wave: 0.3, waveOff: 0.8, safe: true, code: 0 }, fc = { tz: 0, days: [day(q)] };
  b.wvGate(fc); assert.equal(b.offV(q, fc), 0.8); assert.equal(b.safeV(q, fc), 0.8); assert.equal(b.noLoc(q, fc), true);
  const b2 = gateBox({ w: { src: 'model', open: 0.9, spot: 0.9, cons: 0.9, hi: 0.9, nolocal: true }, prof: 'shore', night: false });
  const q2 = { hr: 10, t, wind: 25, gust: 10, wave: 0.3, waveOff: 0.8, safe: false, code: 0 }, fc2 = { tz: 0, days: [day(q2)] }; b2.wvGate(fc2);
  assert.equal(b2.gateOf(q2, fc2), 'no'); assert.equal(b2.offV(q2, fc2), 0.9); assert.equal(b2.noLoc(q2, fc2), true);
  assert.match(FV, /nl1=!lake&&noLoc\(q,fc\)/); assert.match(FV, /noLoc\(pk,fc\)\?T\('Κύμα ανοιχτά'/);
});

test('ηλικία (review f355ea2): σε παρατεταμένη διακοπή ανέμου η θάλασσα που κρατιέται δεν φαίνεται καινούργια· > 1 h ξαναζητείται', async () => {
  let now = Date.UTC(2026, 11, 20, 6, 0); const RD = Date;
  const D = function (...a) { return a.length ? new RD(...a) : new RD(now); }; D.now = () => now; D.parse = RD.parse; D.UTC = RD.UTC;
  const f = omFake({ failWind: true }), box = coreBox({ fetch: f, navigator: { onLine: true }, Date: D });
  box.AK = { num: (v, d) => (+v).toFixed(d), T: (el, en) => el }; vm.runInContext(SRC('v4/waveat.js'), box);
  const P = [34.735, 32.4401], k = '34.735,32.440', mar = () => f.calls.filter(u => /marine-api/.test(u)).length;
  await box.AK.waveDay(P[0], P[1]); const t0 = box.AK._waveRaw()[k].tm; assert.equal(mar(), 1);
  for (let i = 0; i < 4; i++) { now += 50 * 60000; box.AK._waveFail()[k].next = 0; await box.AK.waveDay(P[0], P[1]); }
  const r = box.AK._waveRaw()[k];
  assert.ok(r.t <= r.tm && now - r.tm < 3600000, 'η θάλασσα δεν είναι πάνω από 1 h: ' + (now - r.tm) / 60000);
  assert.ok(mar() >= 3, 'η θάλασσα ξαναζητήθηκε όταν πέρασε 1 h: ' + mar()); assert.ok(r.tm > t0);
});
