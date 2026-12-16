// m-fc-fix (Dinos 16/12 11:08 «Ξεκινα»): λάθη δεδομένων/κειμένων της Πρόγνωσης· ο Δείκτης δεν αλλάζει (score-parity / golden ίδια)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadNew } from './score-load.mjs';
const R = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const V = R('v4/forecast-view.js');
test('#3 σελήνη: 15/12/2026 = αύξων μηνίσκος (όχι πρώτο τέταρτο), 17/12 = πρώτο τέταρτο, 24/12 = πανσέληνος, 21/12 = αύξουσα', () => {
  const { PF, ctx } = loadNew({ now: '2026-12-15T12:00:00Z', storage: null }); const I = ctx.self.AlkyonMoonIdx;
  const at = s => I(PF.moonPhase(Date.parse(s)).f);
  assert.equal(at('2026-12-15T17:00:00Z'), 1); assert.equal(at('2026-12-17T06:00:00Z'), 2); assert.equal(at('2026-12-24T02:00:00Z'), 4); assert.equal(at('2026-12-21T12:00:00Z'), 3);
  assert.equal(I(0.01), 0); assert.equal(I(0.99), 0); assert.equal(I(0.2), 1); assert.equal(I(0.7), 5); assert.equal(I(0.76), 6); assert.equal(I(0.9), 7);
});
test('#2 «Γιατί»: οι γραμμές αθροίζουν ακριβώς στον Δείκτη (apportion)· χωρίς «σε κλίμακα»', () => {
  const src = V.slice(V.indexOf('function apportion('), V.indexOf('B.fcApportion=')); const apportion = new Function(src + '; return apportion;')();
  for (const [vals, tot] of [[[3.4, -1.2, 0.7], 2], [[5, 5], 1], [[-2.6, 0.4], -2], [[0, 0, 0], 0], [[1.5, 1.5, 1.5], 4]]) {
    const r = apportion(vals, tot); assert.equal(r.reduce((a, b) => a + b, 0), tot, JSON.stringify([vals, tot, r])); }
  assert.doesNotMatch(V, /fish points \(scaled\)/); assert.match(V, /T\('Δείκτης = ','Index = '\)\+base/);
});
test('#4 λέξεις θάλασσας κατά WMO: 0,7 m = λίγος κυματισμός, όχι «μέτρια»', () => {
  const src = V.slice(V.indexOf('function seaWord('), V.indexOf('B.fcSeaWord=')); const seaWord = new Function('T', src + '; return seaWord;')((a) => a);
  assert.equal(seaWord(0.05), 'ήρεμη θάλασσα'); assert.equal(seaWord(0.4), 'ήπια θάλασσα'); assert.equal(seaWord(0.7), 'θάλασσα με λίγο κυματισμό'); assert.equal(seaWord(1.6), 'μέτρια θάλασσα'); assert.equal(seaWord(3), 'ταραγμένη θάλασσα');
});
test('#1 ένα κύμα: κάρτα, λωρίδα, Ώρες, ανά ώρα, Γιατί και Είδη από το ίδιο waveOf', () => {
  for (const s of ["wv=mxW(whs,fc)", "var wtq=lake?'':wvTxt(q,fc,'short')", "var v=wvV(q,st.fc); return v!=null?U.waveP(v)", "var wo=waveOf(hr)", "wv=waveOf(pk,fc)?wvTxt(pk,fc)"]) assert.ok(V.includes(s), s);
  assert.match(R('v4/forecast-more.js'), /B\.fcWaveTxt\?B\.fcWaveTxt\(q,false\)/);
});
test('#5/#12 ρεύμα < 0,05 kn = «Χωρίς αισθητό ρεύμα» χωρίς βέλος· μία μόνο function level στο clarity.js', () => {
  const C = R('v4/clarity.js'); assert.equal((C.match(/function level\(/g) || []).length, 1); assert.match(C, /var CALM=0\.05;/); assert.match(C, /n\.kn<CALM\?null:arrow\(n\.dir,34\)/);
});
test('#8 γράφημα: επιλογή ώρας μόνο με πάτημα/οριζόντιο σύρσιμο ≥ 8 px· ήλιος με τις σωστές σταθερές', () => {
  const P = R('v4/pwchart.js'); assert.match(P, /if\(dy>8&&dy>dx\)\{ on=false; return; \} if\(dx<8\) return;/); assert.match(P, /Hh=\(280\.1470\+360\.9856235\*d\)/); assert.doesNotMatch(P, /280\.46061837/);
});
test('#9/#10 Ώρες χωρίς στήλη «Τσίμπ.»· υπενθύμιση με την ώρα έναρξης και όχι όταν το παράθυρο άρχισε', () => {
  assert.doesNotMatch(V, /T\('Τσίμπ\.','Bite'\)/); assert.match(V, /T\('ριπές ','gusts '\)\+U\.windP\(q\.gust\)\[0\]\+'\)'/);
  assert.match(V, /&&!wStarted\)\{ var pl=B\.plans\.get\(D\.date\)/); assert.match(V, /B\.pad\(W\.s\)\+':00';/);
});
