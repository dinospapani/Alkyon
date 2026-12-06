/* fc-conf (6/12/2026, 1.14.148, παρτίδα σημείο 6 · §8 · Κ1.17): βεβαιότητα δίπλα στον Δείκτη στην Απλή Πρόγνωση, από τον ίδιο πυρήνα με την Αρχική.
   Ο έλεγχος στον browser: tests/run.py «forecast-simple». */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const F = SRC('v4/forecast-view.js'), SP = SRC('v4/start-pick.js');
const ver = s => s.split('.').map(Number), atLeast = (v, w) => { const a = ver(v), b = ver(w); for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i]; return true; };
test('fc-conf: the level comes from the same core as Home (PF.scoreHour → confidence.level), at the best hour of the window', () => {
  assert.match(F, /e=PF\.scoreHour\(sm,pk,\{dayOffset:off,unc:day\.unc,prof:B\.prof\(\),sp:spCfg\(\)\}\), lv=e&&e\.confidence&&e\.confidence\.level;/);
  assert.match(SP, /PF\.scoreHour\(sm,pk,\{dayOffset:tom\?1:0,unc:d\.unc,prof:cur\(\)\}\), lv=e&&e\.confidence&&e\.confidence\.level;/, 'Home uses the same rule');
  assert.match(F, /if\(inW&&q\.score!=null&&\(!pk\|\|q\.score>pk\.score\)\) pk=q;/);
  assert.match(F, /LV=\{high:T\('Υψηλή','High'\),medium:T\('Μέτρια','Medium'\),low:T\('Χαμηλή','Low'\)\}/);
});
test('fc-conf: shown only in the simple view, next to «Index · …»; the Index itself is not touched', () => {
  assert.match(F, /if\(tx&&o\.psc!=null\)\{ var cf=simpleConf\(o\), lw=tx\.querySelector\('\.hlvw'\);/);
  const sc = F.slice(F.indexOf('function simpleConf('), F.indexOf('function simplify('));
  assert.doesNotMatch(sc, /\.score=|\.best=|psc=/, 'no score is written');
  assert.match(F, /\(\'Βεβαιότητα · \',\'Confidence · \'\)/);
});
test('fc-conf: «What\'s new» 1.14.148 ΕΛ/EN + How it works, version', () => {
  const H = SRC('v4/help.js'); assert.match(H, /\['1\.14\.148',\[T\('Απλή Πρόγνωση: δίπλα στον Δείκτη φαίνεται πλέον η βεβαιότητα/); assert.match(H, /Simple Forecast: next to «Index · Good\/Fair\/Poor» there is also «Confidence · High\/Medium\/Low»/);
  const v = SRC('version.js').match(/ALKYON_VERSION='([\d.]+)'/)[1]; assert.ok(atLeast(v, '1.14.148'), v); assert.ok(SRC('v4/sw.js').includes("'alkyon4-" + v + "'"));
});
