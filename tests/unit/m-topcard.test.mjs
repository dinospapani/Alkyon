// m-topcard 1.14.295 (Dinos 16/12 07:12 «Οκ»): πάνω κάρτα με ταινία ώρας · 7 μέρες στον χάρτη · μενού ως έχει
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const R = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
test('7 μέρες + 18 προηγούμενες ώρες σε όλους τους δρόμους του ανέμου (απευθείας, κοινή μνήμη, στατικό Κύπρου) και 169 h στο κύμα', () => {
  assert.match(R('windmap.js'), /past_hours=18&forecast_hours=168&timezone=UTC/);
  const G = R('wind-grid-index.ts'); assert.match(G, /const PAST = 18;/); assert.match(G, /const HOURS = 168;/); assert.match(G, /'h' \+ HOURS, 'p' \+ PAST\]\.join\('_'\)/); assert.match(G, /past_hours=' \+ PAST \+ '&forecast_hours=' \+ HOURS/);
  const P = R('wind_build.py'); assert.match(P, /^HOURS = 168/m); assert.match(P, /^PAST = 18/m); assert.match(P, /past_hours=%d&forecast_hours=%d/);
  const S = R('seastate.js'); assert.equal((S.match(/forecast_hours=169/g) || []).length, 2); assert.equal((S.match(/forecast_hours=121/g) || []).length, 0);
});
test('το wxtop.js φορτώνεται με τον χάρτη και είναι στο cache του service worker', () => {
  assert.match(R('v4/lazy.js'), /'wxfx\.js','wxtop\.js',/); assert.match(R('v4/sw.js'), /'wxfx\.js', 'wxtop\.js', /);
});
test('το κάτω μενού δεν μαζεύεται για τον άνεμο/κύμα στον καθαρό χάρτη (και σε έξοδο· μόνο κλασικό και ραντάρ μαζεύουν)', () => {
  assert.match(R('v4/shell.js'), /return !!\(\(!cl\.contains\('mapclean'\)&&document\.querySelector\('\.rainbar'\)\)\|\|\(d&&!d\.hidden&&!cl\.contains\('mapclean'\)\)\);/); /* m-timeline: ούτε το ραντάρ μαζεύει το μενού στον καθαρό */
});
test('με την πάνω κάρτα κρύβονται slider/υπόμνημα κάτω και η πάνω μπάρα· η κάρτα σημείου μένει', () => {
  const C = R('v4/map.css'); assert.match(C, /body\.wxtopon #ndWindPanel,body\.wxtopon #wxLeg,body\.wxtopon #ndSeaLeg\{display:none!important\}/); assert.doesNotMatch(C, /body\.wxtopon #wxCard\{display:none/);
  assert.match(R('windmap.js'), /function vis\(c\)\{ if\(c\.hidden\) return false; try\{ return getComputedStyle\(c\)\.display!=='none'; \}/);
});
test('το wxtop μόνο στον καθαρό χάρτη· σε έξοδο πάντα (m-topcard-trip)', () => {
  const X = R('v4/wxtop.js'); assert.match(X, /function eligible\(\)\{ return bc\('mapon'\)&&bc\('mapclean'\)&&!bc\('mappick'\)/); assert.match(X, /var want=eligible\(\)&&\(trip\(\)\|\|anyOn\(\)\)/);
});
test('MOB: ένα πάτημα, επιβεβαίωση και «Ακύρωση» 10″· όχι κράτημα στα μεγάλα κουμπιά', () => {
  assert.match(R('v4/trip.js'), /mobOk\(t0[,)]/); /* m-safety-ui (δηλωμένη αλλαγή test): mobOk(t0, κείμενο θέσης) */ assert.match(R('v4/trip.js'), /B\.mobDel\(t\)/); assert.doesNotMatch(R('v4/bigtrip.js'), /hold\(mob,900/);
});
