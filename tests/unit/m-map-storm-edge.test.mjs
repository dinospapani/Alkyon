/* m-map-storm-edge (26/12/2026, ασφάλεια): έξω από το πλέγμα της βροχής ή όπου λείπει τιμή → «άγνωστο», ποτέ «χωρίς» */
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const R = p => fs.readFileSync(new URL('../../' + p, import.meta.url), 'utf8'), M = R('v4/map-view.js'), X = R('v4/wxtop.js'), C = R('v4/wxcard.js'), P = R('v4/wxpill.js');
const fn = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return s.slice(i, j); };
const N = 17;
function at(D) { const src = 'var RING=.37,rfcRing=l=>RING/Math.cos(l*Math.PI/180);' + fn(M, 'function rfcRound(', 'function rfcCov(') + 'var rfc={data:D},RFN=17,B={},hav=(a,b)=>Math.hypot(a.lat-b.lat,(a.lon-b.lon)*.82)*111200;' + fn(M, 'function rfcAtA(', '/* ===== m-map-storm-edge') + fn(M, 'B.tlAt=function', 'B.tlShow=') + ';return {a:rfcAtA,t:B.tlAt};'; return new Function('D', src)(D); }
function grid(p, c, cu) { const n = N * N, f = (T, v) => { const a = new T(n); for (let i = 0; i < n; i++) a[i] = v(i); return a; }; return { s: 34, n: 36, w: 32, e: 34, t: [0], p: [f(Float32Array, p)], k: [f(Float32Array, () => 10)], c: [f(Uint8Array, c)], cu: [f(Uint8Array, cu || (() => 0))] }; }
test('τιμή που λείπει → null, όχι 0· γειτονικός κόμβος με μηδενικό βάρος δεν μολύνει', () => {
  const g = at(grid(i => i === 8 * N + 8 ? NaN : 2, () => 1));
  assert.equal(g.t(35.01, 33.01).p[0], null); assert.equal(g.t(34.3, 32.3).p[0], 2); assert.equal(g.t(35.125, 33.125).p[0], 2);
});
test('έξω από το πλέγμα → βροχή και καταιγίδα άγνωστες', () => { const g = at(grid(() => 0, () => 1)); const o = g.t(35, 34.02); assert.equal(o.p[0], null); assert.equal(o.c[0], null); });
test('άγνωστος κωδικός σε μία γωνία → άγνωστο, εκτός αν εδώ υπάρχει ήδη καταιγίδα· γειτονικός κεραυνός σημειώνεται', () => {
  const u = i => i === 8 * N + 8 ? 1 : 0;
  assert.equal(at(grid(() => 0, () => 1, u)).t(35.1, 33.1).c[0], null);
  assert.equal(at(grid(() => 0, i => i === 9 * N + 9 ? 95 : 1, u)).t(35.1, 33.1).c[0], 95);
  const o = at(grid(() => 0, i => i === 9 * N + 9 ? 95 : 1)).t(35.02, 33.02); assert.equal(o.c[0], 1); assert.equal(o.n[0], true);
});
test('φόρτωση: ίδιο αίτημα δεν ξαναζητιέται, το όριο μένει 2 ανά 61″, παλιά απάντηση πετιέται πριν από τα δεδομένα', () => {
  const L = fn(M, 'function rfcLoad(){', 'B.rfcRetry='); assert.match(L, /if\(rfc\.busy&&rfc\.reqKey===key\)\{ tlPing\(\); return; \}/); assert.match(L, /rfc\.hist\.length>=2/); assert.match(L, /now-t<61000/);
  assert.ok(L.indexOf('if(id!==rfc.req||!map) return; arr=') < L.indexOf('rfc.data={')); assert.equal((L.match(/rfc\.data=\{/g) || []).length, 1);
  assert.match(L, /if\(rfc\.busy&&rfc\.reqKey!==key\)\{ rfc\.req\+\+; rfc\.busy=false;/);
});
test('μέρες 5–7 με άγνωστη καταιγίδα → κανένα «✓» σε ταινία, κάτω κάρτα, σταυρό, σημείο', () => {
  for (const [n, s] of [['wxtop', X], ['wxcard', C], ['wxpill', P], ['map-view', M]]) assert.match(s, /sdUnk\(s,/, n);
  const G = fn(X, 'function unkTxt(', 'function gapRow('); assert.match(G, /άγνωστο εδώ/); assert.ok(!/T\('[^']*χωρίς δεδομένα/.test(G));
});
test('«κοντά» σε km: κόμβος στα ~31 km μετρά, στα ~95 km όχι', () => {
  const g = at(grid(() => 0, i => i === 8 * N + 11 ? 95 : 1)); assert.equal(g.t(35, 33).n[0], true); assert.equal(g.t(35, 32.3).n[0], false);
});
