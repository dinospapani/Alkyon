// m-depth-land (Dinos 26/12/2026 00:02): κανένα βάθος χάρτη πάνω σε στεριά ή βράχια, με την ακριβή ακτή (πραγματικά πλακίδια cx_*).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
function mk({ fail = false, delay = 0 } = {}) {
  const ev = []; const o = { fail };
  const box = { console, Math, Date, Promise, JSON, setTimeout: (f, m) => { const t = setTimeout(f, m); t.unref && t.unref(); return t; }, clearTimeout, atob, Event: class { constructor(n) { this.type = n; } }, location: { pathname: '/' }, AbortSignal,
    fetch: u => new Promise((res, rej) => setTimeout(() => { if (o.fail) return rej(new Error('net')); const p = path.join(ROOT, 'v4', u); fs.existsSync(p) ? res({ ok: true, json: async () => JSON.parse(fs.readFileSync(p, 'utf8')) }) : res({ ok: false, status: 404 }); }, delay)) };
  box.window = box; box.dispatchEvent = e => ev.push(e.type); box.AK = {}; vm.createContext(box);
  vm.runInContext(SRC('seastate-core.js'), box); vm.runInContext(SRC('v4/landpt.js'), box); return { B: box.AK, S: box.AlkyonSeaCore, ev, o };
}
/* νησάκι Αγίου Γεωργίου (Πέγεια): το μικρό πολύγωνο δίπλα στο 34.90, 32.31 */
async function isle(m) { await m.B.landPt(34.9, 32.31); const t = m.B._landTL.N34E032.t; return t.rings.filter(r => r.b[0] > 32.29 && r.b[2] < 32.33 && r.b[1] > 34.88 && r.b[3] < 34.92 && r.b[2] - r.b[0] > 0.0015 && r.b[2] - r.b[0] < 0.006).sort((a, b) => (b.b[2] - b.b[0]) - (a.b[2] - a.b[0]))[0]; }
test('σελίδα στο «/»: τα πλακίδια ζητιούνται από το ../ ΧΩΡΙΣ να μπουν στο κοινό του κύματος (η Πρόγνωση δεν αλλάζει)', async () => { const m = mk(); assert.equal((await m.B.landPt(34.95, 32.6)).k, 'land'); assert.equal(Object.keys(m.S.TL).length, 0); assert.match(SRC('seastate-core.js'), /return \/\\\/v4\\\/\/\.test\(root\.location\.pathname\)\?'\.\.\/':'';/); });
test('νησάκι Αγίου Γεωργίου: κέντρο = στεριά, ακριβώς μέσα από την ακτή = άκρη, 150 m έξω = θάλασσα', async () => {
  const m = mk(), r = await isle(m); assert.ok(r, 'βρέθηκε το νησάκι'); const la = (r.b[1] + r.b[3]) / 2, lo = (r.b[0] + r.b[2]) / 2;
  assert.equal((await m.B.landPt(la, lo)).k, 'land'); let edge = 0; for (let x = r.b[0]; x < r.b[2]; x += 0.00004) if (m.B.landPtNow(la, x).k === 'edge') edge++; assert.ok(edge >= 4, 'άκρη ' + edge);
  const w = m.B.landPtNow(la, r.b[0] - 0.0017); assert.equal(w.k, 'sea'); assert.equal(w.near, false); let near = false; for (let x = r.b[0] - 0.0003; x < r.b[0] + 0.0005; x += 0.00002) { const q = m.B.landPtNow(la, x); if (q.k === 'sea' && q.near) near = true; } assert.ok(near, 'νερό ως 20 m = κοντά σε ακτή');
});
test('αποτυχία ή αργό πλακίδιο: unknown με κάλυψη, ΠΟΤΕ «θάλασσα»· όταν φτάσει, στέλνει γεγονός μία φορά', async () => {
  const f = mk({ fail: true }); const r = await f.B.landPt(34.9, 32.31); assert.deepEqual([r.k, r.cov], ['unknown', true]);
  const s = mk({ delay: 120 }); const q = await s.B.landPt(34.95, 32.6, 20); assert.equal(q.k, 'unknown'); await new Promise(z => setTimeout(z, 900)); assert.equal(s.ev.filter(x => x === 'alkyon-landpt').length, 1); assert.equal(s.B.landPtNow(34.95, 32.6).k, 'land');
});
test('εκτός Κύπρου / Ελλάδας: unknown χωρίς κάλυψη, χωρίς φόρτωση', async () => { const m = mk(); const r = await m.B.landPt(41.4, 2.3); assert.deepEqual([r.k, r.cov], ['unknown', false]); });
test('όριο πλακιδίου 1° μέσα στην Κύπρο: η ευθεία κοπή δεν είναι ακτή', async () => {
  const m = mk(); await Promise.all(['N34E032', 'N34E033', 'N35E032', 'N35E033'].map(k => m.B.landPt(+k.slice(1, 3) + 0.5, +k.slice(4) + 0.5)));
  for (const [la, lo] of [[34.99997, 32.8], [35.00003, 32.8], [34.9, 32.99997], [34.9, 33.00003]]) assert.equal(m.B.landPtNow(la, lo).k, 'land', la + ',' + lo);
});
function snd({ L, live = null, chart = 0.9 }) { /* μόνο το wrap() του sounder.js */ const s = SRC('v4/sounder.js'), i = s.indexOf('function wrap(){'), j = s.indexOf('\nwrap();'), B = { landPt: async () => L, depthAt: async () => 5 }; let asked = 0;
  new Function('B', 'liveAt', 'near', 'chartBest', s.slice(i, j) + '\nwrap();')(B, () => live, async () => null, async () => { asked++; B.lastDepthSrc = 'cop'; return chart; }); return { B, n: () => asked }; }
test('B.depthAt: στεριά / άκρη → κενό χωρίς να ρωτηθεί χάρτης· θάλασσα / άγνωστο → όπως πριν· ζωντανό βυθόμετρο δεν περιμένει', async () => {
  for (const k of ['land', 'edge']) { const x = snd({ L: { k } }); assert.equal(await x.B.depthAt(1, 1), null); assert.equal(x.B.lastDepthSrc, k); assert.equal(x.n(), 0); }
  for (const k of ['sea', 'unknown']) { const x = snd({ L: { k } }); assert.equal(await x.B.depthAt(1, 1), 0.9); }
  const y = snd({ L: { k: 'land' }, live: 3.2 }); assert.equal(await y.B.depthAt(1, 1), 3.2);
});
test('όλα τα νησάκια Κύπρου ως 5 km² (χωρίς τα κομμένα): κάποιο σημείο μέσα τους ποτέ «θάλασσα»', async () => {
  const m = mk(); let n = 0; for (const k of ['N34E032', 'N34E033', 'N34E034', 'N35E032', 'N35E033', 'N35E034']) { const la0 = +k.slice(1, 3), lo0 = +k.slice(4); await m.B.landPt(la0 + 0.5, lo0 + 0.5);
    for (const r of m.B._landTL[k].t.rings) { if (r.b[0] < lo0 || r.b[1] < la0 || r.b[2] > lo0 + 1 || r.b[3] > la0 + 1 || r.b[2] - r.b[0] > 0.02) continue; let hit = ''; for (let i = 1; i < 24 && !hit; i++) for (let j = 1; j < 24; j++) { const q = m.B.landPtNow(r.b[1] + (r.b[3] - r.b[1]) * i / 24, r.b[0] + (r.b[2] - r.b[0]) * j / 24).k; if (q !== 'sea') { hit = q; break; } } assert.ok(hit === 'land' || hit === 'edge', k); n++; } }
  assert.ok(n > 40, 'νησάκια ' + n);
});
test('ταινία πάνω κάρτας: στεριά / βράχια / άγνωστη ακτή → φεύγει μόνο το «✓»· «!» και «✕» μένουν', () => {
  const W = SRC('v4/wxtop.js'), i = W.indexOf('function lvMap0(s){'), f = new Function(W.slice(i, W.indexOf('\n', i)) + '}\nreturn lvMap0;')();
  for (const k of ['land', 'edge', 'unk']) assert.deepEqual(f({ ms: [1, 2, 3], lv: [0, 1, 2], [k]: true }), { 1: -1, 2: 1, 3: 2 }); assert.deepEqual(f({ ms: [1, 2, 3], lv: [0, 1, 2] }), { 1: 0, 2: 1, 3: 2 });
});
test('ψάρι χωρίς βάθος, συμπλήρωση μετά την αποθήκευση: στεριά / βράχια → κενό· ακτή που δεν φόρτωσε → κενό και ξαναδοκιμάζει· θάλασσα → γράφει', async () => {
  const S = SRC('v4/sea-tools.js'), i = S.indexOf('function fillDepths(){'), j = S.indexOf('\n}\n', i) + 3;
  for (const [L, saved, tr] of [[{ k: 'land', cov: true }, 0, 1], [{ k: 'edge', cov: true }, 0, 1], [{ k: 'unknown', cov: true }, 0, 0], [{ k: 'unknown', cov: false }, 1, 1], [{ k: 'sea', cov: true }, 1, 1]]) { const sv = [], tried = {}, b = { id: 'a', lat: 35, lon: 33, prof: 'boat' };
    const B = { landPtNow: () => L, depthAt: async () => 7.5, store: { raw: () => [b], get: () => b, save: (k, r) => sv.push(r) } };
    new Function('B', 'tried', 'navigator', 'setTimeout', 'dBusy', S.slice(i, j) + '\nfillDepths();')(B, tried, { onLine: true }, () => {}, false); await new Promise(r => setTimeout(r, 5)); assert.equal(sv.length, saved, L.k); assert.equal(+!!tried.a, tr, L.k); }
});
