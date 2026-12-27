// train-386: (α) καταιγίδα ως 40 km ⇒ ποτέ «✓» / «Νύχτα · μέσα στα όρια», και το «✕» μένει «✕»· (β) το βέλος του σταυρού γυρίζει με τον χάρτη
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { ROOT } from './harness.mjs';
const top = fs.readFileSync(path.join(ROOT, 'v4/wxtop.js'), 'utf8'), pill = fs.readFileSync(path.join(ROOT, 'v4/wxpill.js'), 'utf8');
const src = top.match(/^function gSt\(s,ms\)\{.*$/m)[0];
const g = (f, sd) => new Function('A', 'unc', 'tlPt', 'fcAt', src.replace(/\/\*.*?\*\//g, '') + ';return gSt')({ x: { kind: 'rain' } }, () => ({ stormDay: !!sd, d: 1 }), () => f, () => f)({ pt: 1 }, 5);
test('κεραυνός πάνω στο σημείο ή ως 40 km ανεβάζει την ώρα· μακριά, άγνωστο ή μέρες 5–7 όχι', () => {
  assert.equal(g({ t: [5], c: [95], n: [false] }), true); assert.equal(g({ t: [5], c: [3], n: [true] }), true); assert.equal(g({ t: [5], c: [null], n: [true] }), true);
  assert.equal(g({ t: [5], c: [3], n: [false] }), false); assert.equal(g({ t: [6], c: [95], n: [true] }), false); assert.equal(g({ t: [5], c: [3], n: [true] }, true), false); });
test('το «✕» κρίνεται πριν από την κοντινή καταιγίδα, η νύχτα μετά', () => {
  const c = top.slice(top.indexOf("return {k:'wave',lv:2}") - 400, top.indexOf("return {k:'night',lv:1}") + 40); assert.ok(c.indexOf('lv:2') < c.indexOf('gSt(') && c.indexOf('gSt(') < c.indexOf("k:'night'")); });
test('βέλος σταυρού: μοίρες μείον B.mapRot()', () => {
  const a = pill.match(/^function arrow\(deg\)\{.*$/m)[0]; const f = rot => new Function('B', a + ';return arrow')({ mapRot: () => rot, arrowSvg: d => String(d) });
  assert.match(f(0)(90), />90</); assert.match(f(-90)(90), />180</); assert.match(f(-180)(270), />90</); assert.equal(f(0)(null), ''); });
const map = fs.readFileSync(path.join(ROOT, 'v4/map-view.js'), 'utf8');
test('πλέγμα βροχής: με μεγάλο ζουμ καλύπτει πάντα 40 km γύρω από την οθόνη', () => {
  const a = map.slice(map.indexOf('var RING='), map.indexOf('function rfcAt(h,lat,lon)'));
  const Bd = (s, n, w, e) => ({ getSouth: () => s, getNorth: () => n, getWest: () => w, getEast: () => e, pad(p) { const y = (n - s) * p, x = (e - w) * p; return Bd(s - y, n + y, w - x, e + x); } });
  for (const [s, n, w, e] of [[34.6, 34.7, 33, 33.05], [34.6, 34.61, 33.2, 33.21], [60, 60.1, 5, 5.1], [34, 36, 32, 34]]) { const q = new Function('map', a + ';return rfcBounds()')({ getBounds: () => Bd(s, n, w, e) }), k = Math.cos(n * Math.PI / 180) * 111.2;
    assert.ok((s - q.s) * 111.2 >= 40 && (q.n - n) * 111.2 >= 40 && (w - q.w) * k >= 40 && (q.e - e) * k >= 40, JSON.stringify(q)); } });
const us = top.slice(top.indexOf("var suK=''"), top.indexOf('\n', top.indexOf('if(!f) return true; var k=(pt?')));
const U = (f, kind = 'rain') => new Function('A', 'unc', 'tlPt', 'fcAt', 'fcKey', 'dayKey', us + ';return sdUnk')({ x: { kind, at: 1 } }, () => ({ stormDay: false, d: 3 }), () => f, () => f, 'k', String)({ pt: 1, lat: 1, lon: 1 }, 5);
test('μέρες 1–4 με ανοιχτή Βροχή: άγνωστο εδώ ή γύρω → κανένα «✓»· γνωστό → όπως πριν', () => {
  assert.equal(U(null), true); assert.equal(U({ t: [5], c: [null], n: [false] }), true); assert.equal(U({ t: [5], c: [3], n: [false], r: true }), true);
  assert.equal(U({ t: [5], c: [3], n: [false], r: false }), false); assert.equal(U({ t: [5], c: [null], n: [true], r: true }), false); assert.equal(U({ t: [6], c: [3], n: [false] }), false); assert.equal(U(null, 'cloud'), false); });
test('σταθμός πάνω από το όριο: μένει αιτία και με κοντινή καταιγίδα', () => { const l = top.split('\n').find(x => x.includes("return {k:'obs',lv:1}")); assert.ok(!l.slice(0, l.indexOf("return {k:'obs'")).includes('gSt(')); });
test('μετακίνηση: μόλις ο σταυρός χάσει τα 40 km γύρω, το πλέγμα ξαναφορτώνει (ποτέ κολλημένο «χωρίς συμπέρασμα»)', () => {
  const a = map.slice(map.indexOf('var RING='), map.indexOf('function rfcAt(h,lat,lon)')), c = map.slice(map.indexOf('function rfcRound('), map.indexOf('\n', map.indexOf('function rfcCov(')));
  const run = (kind, dLat, dLon, h) => new Function('S', 'var map=S.map,B={},rfc={kind:S.kind};' + a + '\n' + c + ';var q=rfcBounds();rfc.data=Object.assign({at:Date.now(),key:"a"},q);S.move();var p=map.getCenter();return {cov:rfcCov("b"),r:!rfcRound(rfc.data,p.lat,p.lng)};')((() => { let y = 34.6, x = 33; const Bd = (s, n, w, e) => ({ getSouth: () => s, getNorth: () => n, getWest: () => w, getEast: () => e, pad(p) { return Bd(s - (n - s) * p, n + (n - s) * p, w - (e - w) * p, e + (e - w) * p); } });
    return { kind, map: { getBounds: () => Bd(y - h, y + h, x - h, x + h), getCenter: () => ({ lat: y, lng: x }) }, move() { y += dLat; x += dLon; } }; })());
  let kept = 0; for (const h of [0.03, 0.07, 0.15, 0.4]) for (const d of [0, 0.05, 0.1, 0.2, 0.3, 0.45, 0.7]) for (const [u, v] of [[d, 0], [-d, 0], [0, d], [0, -d]]) { const o = run('rain', u, v, h); assert.ok(!(o.cov && o.r), h + ' ' + u + ' ' + v); if (o.cov) kept++; }
  assert.ok(kept > 40, 'μικρές μετακινήσεις δεν ξαναφορτώνουν: ' + kept); });
