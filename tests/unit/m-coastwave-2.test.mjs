// m-coastwave-2 (Dinos 25/12/2026 18:09· brief claude/alkyon-m-coastwave-2-brief-2026-12-25.md): το κύμα ακτής δεν πέφτει κάτω από ό,τι φτάνει από το κύμα
// του ΜΟΝΤΕΛΟΥ (κύμα ανέμου, swell, ό,τι λείπει, το καθένα × τη δική του έκθεση). Ίδια συνάρτηση για Πρόγνωση, παλιές ώρες, Χάρτη.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const HOUR = 3600000;
function fnSrc(src, name) { const m = new RegExp('(^|[\\s;}])function ' + name + '\\(').exec(src); if (!m) throw new Error('λείπει ' + name);
  let i = src.indexOf('{', m.index + m[0].length), d = 0, j = i; for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}') { d--; if (!d) break; } } return src.slice(m.index + m[1].length, j + 1); }
function tileFetch(u) { const f = path.join(ROOT, path.basename(String(u))); if (/cx_/.test(u) && fs.existsSync(f)) { const t = fs.readFileSync(f, 'utf8'); return Promise.resolve({ ok: true, json: async () => JSON.parse(t) }); } return Promise.resolve({ ok: false, status: 404, json: async () => null }); }
function coreBox(extra) { const b = Object.assign({ console, Math, Date, JSON, Promise, Object, Uint8Array, Int32Array, Float64Array, Float32Array, isFinite, parseInt, setTimeout, atob: s => Buffer.from(s, 'base64').toString('binary'), location: { pathname: '/' }, fetch: tileFetch, navigator: { onLine: true } }, extra || {});
  b.window = b; b.globalThis = b; vm.createContext(b); vm.runInContext(SRC('seastate-core.js'), b); return b; }
const box = coreBox(), S = box.AlkyonSeaCore;
/* 2/1/2027: οι ακριβείς τιμές κρίνουν τον ΚΩΔΙΚΑ, άρα θέλουν σταθερή ακτή. Η αυτόματη ενημέρωση OSM (b1e65fe9) άλλαξε το κελί της Αγίας Νάπας: 0,5346 → 0,5326 και 1,07 → 1,03 m (κυματογράφος 1,01).
   Εδώ η ακτή του main 8e2ed547· όλα τα άλλα tests διαβάζουν τη σημερινή */
const S0 = coreBox({ fetch: u => { const f = path.join(ROOT, 'tests/fixtures/coast-napa-2026-12', path.basename(String(u))); return Promise.resolve(fs.existsSync(f) ? { ok: true, json: async () => JSON.parse(fs.readFileSync(f, 'utf8')) } : { ok: false, status: 404, json: async () => null }); } }).AlkyonSeaCore;
const NAPA = [34.9762, 33.9396];
const FULL = { windKn: 10, windDir: 230, dur: 4, open: 1.6, per: 6, wvDir: 225, wwH: 1.4, wwDir: 230, wwPer: 5, swH: 0.4, swDir: 200, swPer: 7 };
const old = i => { const o = { ...i }; for (const k of ['wvDir', 'wwH', 'wwDir', 'wwPer', 'per']) delete o[k]; return o; };
/* τιμές από το seastate-core.js του main 69ce73e */
const GOLD = [[{"windKn":10,"windDir":230,"dur":4,"open":1.6,"swH":0.4,"swDir":200,"swPer":7},"0.534570","0.600483","0.600483"],[{"windKn":24,"windDir":180,"dur":12,"open":2.2,"swH":1.1,"swDir":170,"swPer":8},"2.231324","2.439980","2.439980"],[{"windKn":6,"windDir":20,"dur":3,"open":0.5,"swH":0.3,"swDir":null,"swPer":6},"0.309815","0.313753","0.500000"]];
const NAPA16 = {"windKn":7.3,"windDir":250,"dur":7,"open":1.18,"per":4.7,"wvDir":232,"wwH":1.1,"wwDir":232,"wwPer":3.9,"swH":0.22,"swDir":225,"swPer":5.55};
let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
const cells = async (key, st = 7) => { await S.loadIndex(); await S.loadTile(key); const t = S.TL[key].t, L = []; for (let r = 0; r < t.h; r += st) for (let c = 0; c < t.w; c += st) { const cl = S.cellAt(t.lat1 - (r + .5) * .01, t.lon0 + (c + .5) * .01); if (cl) L.push(cl); } return L; };

test('ποτέ κάτω από πριν: spot, πάνω άκρο και συντηρητική, σε τυχαία κελιά και καιρούς· το κάτω άκρο δεν αλλάζει', async () => {
  let n = 0, up = 0;
  for (const key of ['N34E033', 'N35E032', 'N37E025', 'N38E023']) for (const cl of await cells(key)) for (let q = 0; q < 6; q++) {
    const wwH = rnd() * 2.5, swH = rnd() * 2, i = { windKn: rnd() * 30, windDir: rnd() * 360, dur: 1 + Math.floor(rnd() * 24), open: Math.hypot(wwH, swH, rnd()), per: 3 + rnd() * 6, wvDir: rnd() * 360, wwH, wwDir: rnd() * 360, wwPer: 2 + rnd() * 5, swH, swDir: rnd() * 360, swPer: 4 + rnd() * 7 };
    const a = S.spot(cl, old(i)), b = S.spot(cl, i), e = 1e-9; n++; if (b.spot > a.spot + 0.01) up++;
    assert.ok(b.spot >= a.spot - e && b.hi >= a.hi - e && b.hiRaw >= a.hiRaw - e && b.spot <= b.hi + e, JSON.stringify(i)); assert.equal(b.lo, a.lo);
    assert.ok(S.conservative(cl, i, b) >= S.conservative(cl, old(i), a) - e); assert.ok(S.conservative(cl, i, b) >= b.spot - e, 'η πύλη ορίων ποτέ κάτω από την τιμή που φαίνεται');
    assert.ok(b.near <= Math.max(i.open, i.swH) + e, 'ποτέ πάνω από το ύψος ανοιχτών'); }
  assert.ok(n > 1000 && up > 50, n + ' / ' + up);
});

test('χωρίς τα νέα πεδία (ή με ένα να λείπει): ακριβώς οι τιμές του main 69ce73e', async () => { const S = S0;
  const cl = await S.cellLoad(...NAPA), a = S.spot(cl, old(FULL)); assert.equal(a.near, null); assert.equal(a.byModel, false);
  GOLD.forEach(([i, spot, hi, cons]) => { const r = S.spot(cl, i); assert.equal(r.spot.toFixed(6), spot); assert.equal(r.hi.toFixed(6), hi); assert.equal(S.conservative(cl, i, r).toFixed(6), cons); });
  for (const k of ['open', 'wvDir', 'wwH', 'wwDir']) { assert.equal(S.modelNear(cl, { ...FULL, [k]: null }), null, k); assert.equal(S.modelNear(cl, { ...FULL, [k]: NaN }), null, k); }
  assert.equal(S.modelNear(cl, { ...FULL, wwH: null }), null); assert.ok(S.modelNear(cl, { ...FULL, wwH: 0, wwDir: null }) >= 0, 'μηδενικό κύμα ανέμου δεν χρειάζεται διεύθυνση');
});

test('Αγία Νάπα, 9/4/2025 13:00 UTC: 0,38 → ~1,07 m (κυματογράφος 1,01)', async () => { const S = S0;
  const cl = await S.cellLoad(...NAPA), r = S.spot(cl, NAPA16); assert.ok(Math.abs(S.spot(cl, old(NAPA16)).spot - 0.38) < 0.01); assert.ok(Math.abs(r.spot - 1.07) < 0.02, r.spot); assert.equal(r.byModel, true);
  const now = await box.AlkyonSeaCore.cellLoad(...NAPA), rn = box.AlkyonSeaCore.spot(now, NAPA16); assert.ok(Math.abs(rn.spot - 1.01) < 0.15, 'σημερινή ακτή, κοντά στον κυματογράφο: ' + rn.spot); assert.equal(rn.byModel, true);
});

test('κλειστός κόλπος μένει ήρεμος· ακτή απάνεμη στο κύμα δεν ανεβαίνει', async () => {
  let shut = 0, lee = 0; for (const key of ['N34E033', 'N35E024', 'N38E023', 'N37E023', 'N38E022', 'N39E022']) for (const cl of await cells(key, 1)) {
    let mx = 0; for (let d = 0; d < 360; d += 22.5) mx = Math.max(mx, S.fetchKm(cl, d));
    if (mx <= 5) { shut++; assert.equal(S.modelNear(cl, { ...FULL, open: 3, wwH: 2.5, swH: 1.5 }), 0); }
    for (const d of [0, 90, 180, 270]) { let m = 0; for (let k = -80; k <= 80; k += 10) m = Math.max(m, S.fetchKm(cl, d + k)); if (m <= 5) { lee++; const i = { ...FULL, windDir: d, wvDir: d, wwDir: d, swDir: d }; assert.equal(S.spot(cl, i).spot, S.spot(cl, old(i)).spot); } } }
  assert.ok(shut > 0 && lee > 0, shut + ' / ' + lee);
});

test('δύο κύματα από αντίθετες μεριές: κάθε μέρος με τη δική του έκθεση· swell χωρίς διεύθυνση = εκτεθειμένο', async () => {
  const cl = await S.cellLoad(...NAPA), dep = S.depthM(cl), x = (d, p) => S.swellExpo(cl, d, dep, p);
  const i = { ...FULL, open: Math.SQRT2, wwH: 1, wwDir: 180, wwPer: 5, swH: 1, swDir: 0, swPer: 7, wvDir: 90 }; assert.ok(Math.abs(S.modelNear(cl, i) - Math.hypot(x(180, 5), x(0, 7))) < 1e-6, 'χωρίς υπόλοιπο η μέση διεύθυνση δεν παίζει ρόλο');
  const j = { ...i, open: 1.8 }; assert.ok(Math.abs(S.modelNear(cl, j) - Math.hypot(x(180, 5), x(0, 7), Math.sqrt(1.8 * 1.8 - 2) * x(90, 6))) < 1e-6);
  assert.ok(S.modelNear(cl, { ...i, swDir: null }) >= S.modelNear(cl, i)); assert.ok(S.modelNear(cl, { ...i, open: 1 }) <= 1 + 1e-9, 'μέρη μεγαλύτερα από το σύνολο: όριο το σύνολο');
});

function om(i, drop) { const now = Math.floor(Date.now() / HOUR) * HOUR, T = []; for (let k = -24; k <= 6; k++) T.push(new Date(now + k * HOUR).toISOString().slice(0, 16)); const calls = [], c = v => T.map(() => v);
  const mar = { wave_height: i.open, wave_period: i.per, wave_direction: i.wvDir, swell_wave_height: i.swH, swell_wave_direction: i.swDir, swell_wave_period: i.swPer, wind_wave_height: i.wwH, wind_wave_direction: i.wwDir, wind_wave_period: i.wwPer };
  const f = async u => { u = String(u); if (/cx_/.test(u)) return tileFetch(u); calls.push(u); const want = /hourly=([^&]+)/.exec(u)[1].split(','), h = { time: T }; want.forEach(k => { if (k === drop) return; h[k] = c(k === 'wind_speed_10m' ? i.windKn : k === 'wind_direction_10m' ? i.windDir : mar[k]); }); return { ok: true, json: async () => ({ latitude: 0, longitude: 0, hourly: h }) }; };
  f.calls = calls; f.now = now; return f; }
const waveBox = f => { const b = coreBox({ fetch: f }); b.AK = { num: (v, d) => (+v).toFixed(d), T: (el, en) => el }; vm.runInContext(SRC('v4/waveat.js'), b); return b; };

test('B.waveAt: δύο κλήσεις όπως πριν, νέα τιμή, συντηρητική ≥ τιμή· χωρίς ένα πεδίο = όπως πριν', async () => {
  const f = om(FULL), b = waveBox(f), r = await b.AK.waveAt(...NAPA, f.now); assert.equal(f.calls.length, 2); const cl = await S.cellLoad(...NAPA), e = S.spot(cl, { ...FULL, dur: 24 });
  assert.equal(r.spot, Math.round(e.spot * 100) / 100); assert.equal(r.byModel, true); assert.ok(r.cons >= r.spot && r.hi >= r.spot && r.lo <= r.spot); assert.equal(r.alg, 'w2a');
  for (const k of ['wind_wave_height', 'wind_wave_direction', 'wave_direction']) { const g = om(FULL, k), q = await waveBox(g).AK.waveAt(...NAPA, g.now); assert.equal(q.src, 'coast'); assert.equal(q.spot, Math.round(S.spot(cl, old({ ...FULL, dur: 24 })).spot * 100) / 100, k); assert.ok(!q.byModel); }
});

test('παλιές ώρες (condat): ίδιος τύπος, διεύθυνση κυκλικά (350° → 10°), ίδια 2 αιτήματα', async () => {
  const C = SRC('v4/condat.js'), b = coreBox(); vm.runInContext("var HOUR=3600000,num=function(v){return typeof v==='number'&&isFinite(v)?v:null;};function cloudW(){return null;}" + ['ocLerp', 'ocLerpDir', 'ocRange', 'ocMax', 'ocMean', 'r1', 'ocCompute', 'ocSpot'].map(n => fnSrc(C, n)).join('\n'), b);
  const ms0 = Date.parse('2026-06-10T00:00Z'), T = [...Array(30)].map((_, k) => ms0 + k * HOUR), c = v => T.map(() => v), ms = ms0 + 26 * HOUR + HOUR / 2;
  const Sr = { wt: T, mt: T, w: { wind_speed_10m: c(10), wind_direction_10m: c(230) }, m: { wave_height: c(1.6), wave_period: c(6), wave_direction: T.map((_, k) => k % 2 ? 10 : 350), swell_wave_height: c(.4), swell_wave_direction: c(200), swell_wave_period: c(7), wind_wave_height: c(1.4), wind_wave_direction: c(230), wind_wave_period: c(5) } };
  const raw = b.ocCompute(Sr, ms).raw; assert.ok(raw.wvDir < 1e-6 || raw.wvDir > 360 - 1e-6, raw.wvDir); assert.equal(raw.wwH, 1.4); assert.equal(raw.wwDir, 230);
  const r = await b.ocSpot(...NAPA, raw, Sr, ms), cl = await S.cellLoad(...NAPA); assert.equal(r.spot, Math.round(S.spot(cl, { ...FULL, wvDir: 0, dur: 24 }).spot * 100) / 100); assert.equal(r.alg, 'w2a');
  const nom = b.ocCompute({ ...Sr, m: null, mt: [] }, ms).raw; assert.equal(nom.wvDir, null); assert.equal(nom.wwH, null);
});

test('Χάρτης: με ίδιο καιρό δίνει την ίδια τιμή με το spot· παλιά περιοχή χωρίς τα νέα πεδία = όπως πριν', async () => {
  const M = SRC('seastate.js'), b = coreBox(); vm.runInContext("var SC=window.AlkyonSeaCore,REG=null,hsWind=SC.hsWind,tpWind=SC.tpWind,clamp01=SC.clamp01,levelOf=SC.levelOf,adiff=SC.adiff,fetchKm=SC.fetchKm,swellExpo=SC.swellExpo,fetchEff=SC.fetchEff,distKm=SC.distKm,depthM=SC.depthM;" + ['latSample', 'prep', 'az', 'calc'].map(n => fnSrc(M, n)).join('\n'), b);
  const cl = await b.AlkyonSeaCore.cellLoad(...NAPA), L = { la0: 34.5, la1: 35.5, lo0: 33.5, lo1: 34.5, nla: 3, nlo: 3 }, t = '2026-06-10T12:00', c = v => Array.from({ length: 9 }, () => [v]);
  const reg = z => ({ wind: null, waves: [{ name: 'm', L, t: [t], h: c(z.open), tp: c(z.per), wd: c(z.wvDir), sh: c(z.swH), sd: c(z.swDir), st: c(z.swPer), ...(z.wwH == null ? {} : { vh: c(z.wwH), vd: c(z.wwDir), vt: c(z.wwPer) }) }] });
  const W = { sp: FULL.windKn, dir: FULL.windDir }, r = b.calc(cl, ...NAPA, W, [], b.prep(t, reg(FULL))), e = b.AlkyonSeaCore.spot(cl, { ...FULL, dur: Infinity }); assert.ok(Math.abs(r.hs - e.spot) < 1e-4, r.hs + ' ' + e.spot); assert.ok(r.hi >= r.hs); assert.equal(r.byModel, true);
  const q = b.calc(cl, ...NAPA, W, [], b.prep(t, reg(old(FULL)))); assert.ok(Math.abs(q.hs - S.spot(cl, old({ ...FULL, dur: Infinity })).spot) < 1e-4); assert.equal(q.byModel, false);
  const part = reg(FULL); part.waves[0].vd = c(null); assert.equal(b.calc(cl, ...NAPA, W, [], b.prep(t, part)).byModel, false, 'κύμα ανέμου χωρίς διεύθυνση δεν γίνεται «από Βορρά»');
  assert.match(M, /wind_wave_height,wind_wave_direction,wind_wave_period/);
});

test('Χάρτης: όταν η τιμή βγαίνει από το μοντέλο, διεύθυνση και περίοδος είναι του μοντέλου, όχι του τοπικού ανέμου', async () => {
  const M = SRC('seastate.js'), b = coreBox(); vm.runInContext("var SC=window.AlkyonSeaCore,REG=null,hsWind=SC.hsWind,tpWind=SC.tpWind,clamp01=SC.clamp01,levelOf=SC.levelOf,adiff=SC.adiff,fetchKm=SC.fetchKm,swellExpo=SC.swellExpo,fetchEff=SC.fetchEff,distKm=SC.distKm,depthM=SC.depthM;" + ['latSample', 'prep', 'az', 'calc'].map(n => fnSrc(M, n)).join('\n'), b);
  const cl = await b.AlkyonSeaCore.cellLoad(...NAPA), L = { la0: 34.5, la1: 35.5, lo0: 33.5, lo1: 34.5, nla: 3, nlo: 3 }, t = '2026-06-10T12:00', c = v => Array.from({ length: 9 }, () => [v]);
  const r = b.calc(cl, ...NAPA, { sp: 6, dir: 20 }, [], b.prep(t, { wind: null, waves: [{ name: 'm', L, t: [t], h: c(1.6), tp: c(6), wd: c(225), sh: c(.4), sd: c(200), st: c(7), vh: c(1.4), vd: c(230), vt: c(5) }] }));
  assert.equal(r.byModel, true); assert.ok(Math.abs(r.wdir - 225) < 1 && Math.abs(r.period - 6) < 0.01, r.wdir + ' / ' + r.period);
});

test('Χάρτης: δύο κόμβοι με αντίθετα κύματα δεν γίνονται ένα κύμα από τη μέση διεύθυνση', async () => {
  const M = SRC('seastate.js'), b = coreBox(); vm.runInContext("var SC=window.AlkyonSeaCore,REG=null,hsWind=SC.hsWind,tpWind=SC.tpWind,clamp01=SC.clamp01,levelOf=SC.levelOf,adiff=SC.adiff,fetchKm=SC.fetchKm,swellExpo=SC.swellExpo,fetchEff=SC.fetchEff,distKm=SC.distKm,depthM=SC.depthM;" + ['latSample', 'prep', 'az', 'calc'].map(n => fnSrc(M, n)).join('\n'), b);
  const at = [35.135, 33.955], cl = await b.AlkyonSeaCore.cellLoad(...at); assert.ok(cl); const L = { la0: 35, la1: 35.27, lo0: 33.82, lo1: 34.09, nla: 2, nlo: 2 }, t = '2026-06-10T12:00', D = [150, 30, 150, 30], c = v => D.map(() => [v]), d = D.map(x => [x]);
  const one = x => b.AlkyonSeaCore.modelNear(cl, { open: 1.5, per: 6, wvDir: x, wwH: 1.5, wwDir: x, wwPer: 5, swH: 0, swDir: null, swPer: 0 }), r = b.calc(cl, ...at, { sp: 1, dir: 20 }, [], b.prep(t, { wind: null, waves: [{ name: 'm', L, t: [t], h: c(1.5), tp: c(6), wd: d, sh: c(0), sd: c(0), st: c(0), vh: c(1.5), vd: d, vt: c(5) }] }));
  assert.ok(r.near <= Math.max(one(150), one(30)) + 1e-3, r.near + ' / ' + one(150) + ' / ' + one(30));
});

test('«Πού είναι ήρεμα τώρα»: μέρος στη στεριά παίρνει το κοντινότερο κελί θάλασσας ως 2 km· πιο μέσα, κανένα', async () => {
  await S.loadTile('N34E033'); assert.ok(S.nearCell(34.9762, 33.9396)); let land = 0; for (let a = 34.96; a < 35; a += .01) if (!S.cellAt(a, 33.94)) { land++; const c = S.nearCell(a, 33.94, 5); assert.ok(c === null || S.distKm(c) >= 0); }
  assert.ok(land > 0); assert.equal(S.nearCell(34.99, 33.3, 2), null, 'ενδοχώρα');
  assert.equal(S.cellAt(34.983, 33.94), null); assert.ok(S.nearCell(34.983, 33.94, 2), 'παραλιακό μέρος στη στεριά');
  const V = SRC('v4/forecast-view.js'), i = V.indexOf('function calmNow'), T = V.slice(i, i + 9000); assert.match(T, /SC\.modelNear\(cl/); assert.match(T, /nr>E\.tot/); assert.match(T, /wind_wave_height,wind_wave_direction/);
});

test('παλιό «ήταν πιο πολύ» για ακτή δεν ανεβάζει ξανά τη νέα τιμή· όλα τα άλλα μετρούν όπως πριν', () => {
  const F = fnSrc(SRC('v4/forecast-view.js'), 'waveFactor'), run = a => { const b = { Math, Date, Array, String, window: { AlkyonSeaCore: { ALG: 'w2a' } }, ls: { get: () => a } }; vm.createContext(b); return vm.runInContext(F + ';waveFactor(35,33)', b); };
  const o = x => ({ t: Date.now(), lat: 35, lon: 33, f: 1, src: 'coast', ...x }); assert.equal(run([o(), o()]), 1); assert.ok(run([o({ alg: 'w2a' }), o({ alg: 'w2a' })]) > 1); assert.ok(run([o({ src: 'model' }), o({ src: 'model' })]) > 1); assert.equal(run([o({ f: -1 }), o({ f: -1 })]), 1); /* δηλωμένη αλλαγή m-wave-nolow: το «πιο ήρεμη» δεν χαμηλώνει πια */
  assert.match(SRC('v4/trip.js'), /ob\.alg=wn\.alg/);
});
test('swell χωρίς έγκυρη διεύθυνση (NaN) δεν δίνει NaN, και το condat περνά κυκλικά τη διεύθυνση swell',()=>{
  const SRC=fs.readFileSync(new URL('../../v4/condat.js',import.meta.url),'utf8');
  assert.match(SRC,/swDir:LD\('swell_wave_direction'\)/); assert.doesNotMatch(SRC,/LM\('swell_wave_direction'/);
  const cl=S.cellAt(...NAPA), a=S.modelNear(cl,{...FULL,swDir:NaN}), b=S.modelNear(cl,{...FULL,swDir:null}); assert.ok(Number.isFinite(a)&&a===b&&a>=S.modelNear(cl,FULL)-1e-9);
});
test('Χάρτης: η κάρτα γράφει ότι το ύψος βγήκε από το κύμα ανοιχτά όταν byModel, και τα ανοιχτά κελιά δεν ξαναϋπολογίζονται',()=>{
  assert.match(fs.readFileSync(new URL('../../v4/map-view.js',import.meta.url),'utf8'),/if\(r\.byModel&&!PF2\) row\(/);
  assert.match(fs.readFileSync(new URL('../../seastate.js',import.meta.url),'utf8'),/if\(SC\.nearPlan&&SC\.ALG!=='w1a'&&w<1\)/);
});
test('σειρά: lo ≤ spot ≤ hi ≤ συντηρητική, με βάθος και ακρωτήρια, σε τυχαίους καιρούς', async () => {
  let n = 0;
  for (const key of ['N34E033', 'N35E032', 'N37E025']) for (const cl of await cells(key)) for (let q = 0; q < 6; q++) {
    const wwH = rnd() * 2.5, swH = rnd() * 2, i = { windKn: rnd() * 30, windDir: rnd() * 360, dur: 1 + Math.floor(rnd() * 24), open: Math.hypot(wwH, swH, rnd()), per: 3 + rnd() * 6, wvDir: rnd() * 360, wwH, wwDir: rnd() * 360, wwPer: 2 + rnd() * 5, swH, swDir: rnd() * 360, swPer: 4 + rnd() * 7 };
    const s = S.spot(cl, i), c0 = S.conservative(cl, i, s), c = typeof c0 === 'number' ? c0 : c0.cons; n++;
    assert.ok(s.lo <= s.spot + 1e-9 && s.spot <= s.hi + 1e-9 && c >= s.spot - 1e-9, JSON.stringify([key, i, s, c0]));
  } assert.ok(n > 300);
});
test('διακόπτης coastw2: κλειστός = ακριβώς ο παλιός υπολογισμός και έκδοση w1a, ανοιχτός = w2a', async () => {
  const cl = S.cellAt(...NAPA), full = S.spot(cl, FULL), was = S.spot(cl, old(FULL)); assert.ok(full.spot > was.spot); assert.equal(S.ALG, 'w2a');
  box.AK = { flag: k => k !== 'coastw2' };
  try { const o = S.spot(cl, FULL); assert.equal(o.spot, was.spot); assert.equal(o.hi, was.hi); assert.equal(o.lo, was.lo); assert.ok(!o.byModel); assert.equal(S.ALG, 'w1a'); assert.equal(S.modelNear(cl, FULL), null); }
  finally { delete box.AK; } assert.equal(S.ALG, 'w2a');
  assert.match(SRC('v4/flags.js'), /coastw2:/);
});
test('όπου φαίνεται το κύμα ακτής γράφεται ότι είναι εκτίμηση και μπορεί να είναι ψηλότερο', () => {
  assert.match(SRC('v4/forecast-view.js'), /εκτίμηση, ίσως ψηλότερο/); assert.match(SRC('v4/map-view.js'), /μπορεί να είναι ψηλότερο: δες και το κύμα ανοιχτά/); assert.match(SRC('v4/wxtop.js'), /δοκιμαστική εκτίμηση: το πραγματικό κύμα μπορεί να είναι ψηλότερο/);
  for (const f of ['seastate.js', 'v4/forecast-view.js', 'v4/map-view.js']) assert.doesNotMatch(SRC(f), /επαληθευμένο κύμα|verified wave/i);
});
test('nearPlan + nearAt (Χάρτης) = ο τύπος με swellExpo, σε τυχαία κελιά, διευθύνσεις και βάθη', async () => {
  let n = 0, mx = 0; const L = await cells('N38E023', 3);
  for (const cl of L) for (let q = 0; q < 5; q++) { const wwH = rnd() * 2.5, swH = rnd() * 2, i = { open: Math.hypot(wwH, swH, rnd()), per: 3 + rnd() * 6, wvDir: rnd() * 720 - 360, wwH, wwDir: rnd() * 360, wwPer: 2 + rnd() * 5, swH, swDir: q ? rnd() * 360 : null, swPer: 4 + rnd() * 7 };
    const dep = [Infinity, 3, 12, 60][n % 4], x = (d, p) => S.swellExpo(cl, d, dep, p), rest = Math.sqrt(Math.max(0, i.open ** 2 - wwH ** 2 - swH ** 2));
    const want = Math.min(Math.hypot(wwH * x(i.wwDir, i.wwPer), swH * (i.swDir == null ? 1 : x(i.swDir, i.swPer)), rest * x(i.wvDir, i.per)), Math.max(i.open, swH)), got = S.nearAt(S.openRow(cl), dep, S.nearPlan(i)); mx = Math.max(mx, Math.abs(want - got)); n++; }
  assert.ok(n > 500 && mx < 1e-9, n + ' / ' + mx);
});
test('κλειστός διακόπτης: η διόρθωση από τις δικές σου παρατηρήσεις μετρά όλες, όπως πριν· ο Χάρτης δεν ψάχνει κόμβους', () => {
  const F = fnSrc(SRC('v4/forecast-view.js'), 'waveFactor'), run = alg => { const b = { Math, Date, Array, String, window: { AlkyonSeaCore: { ALG: alg } }, ls: { get: () => [1, 2, 3].map(() => ({ t: Date.now(), lat: 35, lon: 33, f: 1, src: 'coast' })) } }; vm.createContext(b); return vm.runInContext('(' + F + ')', b)(35, 33); };
  assert.ok(run('w1a') > 1.1); assert.equal(run('w2a'), 1); assert.match(SRC('seastate.js'), /SC\.ALG!=='w1a'/);
});
test('μαζί με το m-map-swell: μοντέλο χωρίς swell δεν δίνει κύμα ακτής και δεν κατεβάζει των άλλων· κανένα swell = κύμα ανοιχτά', async () => {
  const c = { atob, console, Math, Date, Object, Promise, isFinite, parseInt, setTimeout, navigator: { onLine: true }, localStorage: { getItem() { return null; }, setItem() {} }, document: { querySelector() { return null; }, createElement() { return { style: {}, setAttribute() {}, appendChild() {} }; }, addEventListener() {} }, addEventListener() {}, fetch: async u => ({ ok: true, json: async () => JSON.parse(SRC(u.split('/').pop())) }) };
  c.window = c; c.ALKYON_BASE = ''; vm.createContext(c); vm.runInContext(SRC('seastate-core.js'), c); vm.runInContext(SRC('seastate.js'), c);
  const SS = c.AlkyonSeaState, cl2 = await c.AlkyonSeaCore.cellLoad(34.975, 33.985), T0 = '2026-12-27T11:00', L = { la0: 34, la1: 36, lo0: 33, lo1: 35, nla: 3, nlo: 3 }, F9 = v => Array(9).fill([v]);
  const mk = (name, sw, dir) => ({ name, L, t: [T0], h: F9(1.6), tp: F9(6), wd: F9(180), sh: F9(sw), sd: F9(dir), st: F9(sw == null ? null : 8), vh: F9(1.2), vd: F9(180), vt: F9(5) });
  const at = w => SS.calc(cl2, 34.975, 33.985, { sp: 4, dir: 180 }, [], SS.prep(T0, { wind: null, waves: w }));
  const one = at([mk('MF', 1, 180)]), two = at([mk('EC', null, null), mk('MF', 1, 180)]), nodir = at([mk('X', 1, null), mk('MF', 1, 180)]), none = at([mk('EC', null, null)]);
  assert.ok(one.byModel && one.near > 0.8); assert.ok(Math.abs(two.near - one.near) < 1e-9 && Math.abs(two.hs - one.hs) < 1e-9); assert.ok(Math.abs(nodir.near - one.near) < 1e-9);
  assert.equal(none.near, null); assert.equal(none.noSwell, true); assert.ok(!none.byModel && Math.abs(none.hs - 1.6) < 0.011);
  c.AK = { flag: k => k !== 'coastw2' }; const off = at([mk('EC', null, null), mk('MF', 1, 180)]); assert.equal(off.near, null); assert.ok(off.hs <= two.hs);
});
