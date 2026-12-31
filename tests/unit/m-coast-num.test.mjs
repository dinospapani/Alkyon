// m-coast-num (Dinos 26/12/2026 11:06): η δική μας εκτίμηση κύματος σε μία γραμμή (B.waveOwn) και η διαδρομή των πλακιδίων ακτής στο «/».
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), rd = f => fs.readFileSync(path.join(R, f), 'utf8');
function core(src, pathname, extra = {}) { const urls = [], w = { location: { pathname }, document: src === null ? undefined : { currentScript: { src } }, fetch: u => { urls.push(u); return Promise.resolve({ ok: false, status: 404 }); }, setTimeout: () => 0, Promise, Date, Math, console, ...extra }; w.window = w; w.self = w; w.globalThis = w; vm.createContext(w); vm.runInContext(rd('seastate-core.js'), w); return { w, urls }; }
test('πλακίδια ακτής: από εκεί που φορτώθηκε το ίδιο το αρχείο· ALKYON_BASE προηγείται· χωρίς document ο παλιός κανόνας', async () => {
  const go = async (s, p, x) => { const c = core(s, p, x); await c.w.AlkyonSeaCore.loadTile('N34E033'); return c.urls.at(-1); };
  assert.equal(await go('https://alkyonfishing.com/seastate-core.js', '/'), 'https://alkyonfishing.com/cx_N34E033.json');
  assert.equal(await go('https://localhost/seastate-core.js?v=1', '/v4/index.html'), 'https://localhost/cx_N34E033.json');
  assert.equal(await go('https://x.github.io/Alkyon/seastate-core.js', '/Alkyon/v4/'), 'https://x.github.io/Alkyon/cx_N34E033.json');
  assert.equal(await go('https://alkyonfishing.com/seastate-core.js', '/', { ALKYON_BASE: '../' }), '../cx_N34E033.json');
  assert.equal(await go('https://a.com/bundle.js', '/v4/'), '../cx_N34E033.json');
  assert.equal(await go(null, '/v4/'), '../cx_N34E033.json');
});
const SRC = rd('v4/waveat.js'), FN = SRC.slice(SRC.indexOf('function waveOwn('), SRC.indexOf('/* φορτώνει ό,τι λείπει για το waveOwn'));
function own(w, open, lim, alg = 'w2a') { const c = { window: { AlkyonSeaCore: { ALG: alg } }, B: { T: a => a }, fmt: v => v.toFixed(1).replace('.', ',') + ' m', waveNow: () => w }; vm.createContext(c); vm.runInContext(FN, c); const r = c.waveOwn(34.9, 33.6, 0, open, lim); return r && [r.t, r.warn]; }
const W = (spot, open, x) => ({ src: 'coast', w2: true, spot, open, ...x });
test('waveOwn: κείμενα', () => {
  assert.deepEqual(own(W(0.6, 1.2), 1.2, 1.5), ['Κύμα Alkyon ≈ 0,6 m · δοκιμή, ίσως ψηλότερο', false]);
  assert.deepEqual(own(W(0.2, 0.5), 0.5, 1.5), ['Κύμα Alkyon < 0,3 m · δοκιμή, ίσως ψηλότερο', false]);
  assert.deepEqual(own(W(1.0, 0.9), 0.6, 1.5), ['Κύμα Alkyon ≈ 1,0 m · δοκιμή, πάνω από τα ανοιχτά', false]);
  assert.deepEqual(own(W(1.0, 0.9), 0.6, 0.8), ['Κύμα Alkyon ≈ 1,0 m · δοκιμή, πάνω από το όριό σου', true]);
  assert.deepEqual(own(W(1.0, 1.4), 1.4, 0.8), ['Κύμα Alkyon ≈ 1,0 m · δοκιμή, ίσως ψηλότερο', false]); // τα ανοιχτά ήδη πάνω από το όριο: το λέει η κρίση
});
test('waveOwn: σχεδόν μηδέν δίπλα σε κύμα ≥ 1 m δεν γράφεται ως αριθμός (25/12: «0,0 m» με 2,3 m ανοιχτά)', () => {
  for (const [s, o, m] of [[0, 2.3, 2.3], [0.29, 1, 0.4], [0.1, 0.5, 1]]) { const r = own(W(s, m), o, 1.5); assert.match(r[0], /δεν ξέρουμε πόσο/); assert.doesNotMatch(r[0], /\d/); }
});
test('waveOwn: χωρίς νέο υπολογισμό, στοιχεία ή κελί ακτής → καμία γραμμή', () => {
  assert.equal(own(W(0.6, 1.2), 1.2, 1.5, 'w1a'), null); assert.equal(own(null, 1.2, 1.5), null);
  assert.equal(own(W(0.6, 1.2, { w2: false }), 1.2, 1.5), null); assert.equal(own(W(0.6, 1.2, { src: 'model' }), 1.2, 1.5), null);
});
test('waveOwn: «πάνω από το όριο» με τη στρογγυλεμένη τιμή που φαίνεται', () => { assert.equal(own(W(0.54, 0.4), 0.4, 0.5)[1], false); assert.equal(own(W(0.56, 0.4), 0.4, 0.5)[1], true); });
test('κρίση: η εκτίμηση αλλάζει μόνο το «✓» σε «!», ποτέ προς το πιο χαλαρό', () => {
  /* m-map-offwx (δηλωμένη αλλαγή): και το «?» λόγω ηλικίας γίνεται «!» όταν η εκτίμησή μας περνά το όριο */ /* δηλωμένη αλλαγή (κρίση ασφάλειας 26/12): και η νύχτα μέσα στα όρια γίνεται «!» */ assert.match(rd('v4/wxcard.js'), /if\(own&&own\.warn&&\(v\.cls==='ok'\|\|\(q\.k==='night'&&!isStale\(W\)&&!waiting\(s\)\)\|\|\(q\.a&&!isStale\(W\)\)\)\) v=\{cls:'warn'/); assert.match(rd('v4/map-view.js'), /if\(own&&own\.warn&&\(o\.cl==='ok'\|\|o\.cl==='ni'\)\)/);
  assert.match(rd('v4/wxpill.js'), /\(lvv===0\|\|cz\.k==='night'\|\|ag\(\)\)&&!s\.land&&!s\.edge&&ms>=n0&&B\.wxCard&&B\.wxCard\.ownOver/); assert.doesNotMatch(rd('v4/wxtop.js'), /waveOwn/);
});
test('waveOwnLoad: true = ήρθε, false = δεν υπάρχει εδώ, null = απέτυχε', async () => {
  const LF = SRC.slice(SRC.indexOf('function waveOwnLoad('), SRC.indexOf('B.waveOwnMsg='));
  const go = async ({ cl = {}, m = { partial: false }, ts = 'ok', on = true, alg = 'w2a', thr = false }) => { let n = 0; const SC = { ALG: alg, tkey: () => 'k', tileState: () => ts, cellLoad: () => thr ? Promise.reject(new Error('x')) : Promise.resolve(cl) }; const c = { window: { AlkyonSeaCore: SC }, navigator: { onLine: on }, Promise, Math, waveDay: () => { n++; return Promise.resolve(m); } }; vm.createContext(c); vm.runInContext(LF, c); return [await c.waveOwnLoad(34.9, 33.6), n]; };
  assert.deepEqual(await go({}), [true, 1]); assert.deepEqual(await go({ m: null }), [null, 1]); assert.deepEqual(await go({ m: { partial: true } }), [null, 1]);
  assert.deepEqual(await go({ cl: null }), [false, 0]); assert.deepEqual(await go({ cl: null, ts: 'error' }), [null, 0]); assert.deepEqual(await go({ on: false }), [null, 0]); assert.deepEqual(await go({ alg: 'w1a' }), [false, 0]); assert.deepEqual(await go({ thr: true }), [null, 0]);
});
test('«πάνω από το όριο από τις …»: δεν σβήνει νωρίτερη προειδοποίηση (άνεμος 13:00, εκτίμηση 16:00 → μένει ο άνεμος)', () => {
  const S = rd('v4/wxcard.js'), a = S.indexOf('function ownFrom('), c = { HR: 3600000, dayStart: m => new Date(m).setHours(0, 0, 0, 0) }; vm.createContext(c); vm.runInContext(S.slice(a, S.indexOf('\n', a)), c);
  const T0 = new Date(2026, 11, 26, 8).getTime(), s = { ms: [...Array(40)].map((_, i) => T0 + i * 3600000) }, over = j => j >= 8;
  assert.equal(c.ownFrom(s, 0, () => ({ lv: 0 }), over), 8); assert.equal(c.ownFrom(s, 0, j => ({ lv: j >= 5 ? 1 : 0 }), over), null); assert.equal(c.ownFrom(s, 0, j => ({ lv: j === 5 ? -1 : 0 }), over), null);
  assert.equal(c.ownFrom(s, 0, j => (j >= 7 ? { lv: 1, k: 'night' } : { lv: 0 }), over), 8, 'νύχτα μέσα στα όρια δεν κρύβει την εκτίμηση'); assert.equal(c.ownFrom(s, 0, () => ({ lv: 0 }), j => j >= 20), null, 'άλλη μέρα δεν μετρά'); s.ms[6] += 3600000; assert.equal(c.ownFrom(s, 0, () => ({ lv: 0 }), over), null, 'κενό ωρών');
});
