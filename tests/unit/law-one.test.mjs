/* law-one (6/12/2026, 1.14.144, παρτίδα σημείο 2): Οδηγός › Νόμοι με ΕΝΑ κουμπί χώρας + ▾ (πριν: «Κύπρος 📍 | Ελλάδα», δύο κουμπιά).
   Η συμπεριφορά στον browser: tests/run.py «law-tabs» (ενημερώθηκε για το ένα κουμπί). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const G = SRC('v4/guide-core.js'), CSS = SRC('v4/app.css');
const ver = s => s.split('.').map(Number), atLeast = (v, w) => { const a = ver(v), b = ver(w); for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i]; return true; };

test('law-one: no row of country buttons; one label with the current country + ▾ and the list on top of it', () => {
  assert.doesNotMatch(G, /class:'seg lawc'/, 'the old two-button row is gone');
  assert.match(G, /h\('label',\{class:'lawone'\+\(lawC\?'':' need'\)\},h\('span',\{class:'lawcur'/);
  assert.match(G, /h\('span',\{class:'lawdd','aria-hidden':'true',text:'▾'\}\)/);
  assert.match(CSS, /\.lawone \.lawsel,\.guide \.lawone \.lawsel\{position:absolute;inset:0;width:100%;height:100%;min-height:0;opacity:0/);
});
test('law-one: list order = 📍 country of the location (your location) → With a guide → All countries; no duplicate of the location', () => {
  assert.match(G, /if\(hasPos\) sel\.append\(h\('option',\{value:pos,class:'lawpos',text:'📍 '\+nm\(pos\)\+\(EN\?' \(your location\)':' \(η θέση σου\)'\)\}\)\);/);
  assert.match(G, /filter\(c=>c!==pos\)/);
  assert.ok(G.indexOf("class:'lawpos'") < G.indexOf("label:EN?'With a guide':'Με οδηγό'"));
  assert.match(G, /sel\.value=lawC\|\|'';/);
});
test('law-one: the law-tabs order of choice is unchanged (choice → location → Profile → ask)', () => {
  assert.match(G, /function lawPick\(\)\{ return lawManual\|\|lawPos\(\)\|\|lawSetting\(\)\|\|''; \}/);
  assert.match(G, /Choose a country/);
});
test('law-one: «What\'s new» 1.14.144 + How it works › Guide, ΕΛ/EN, version', () => {
  const H = SRC('v4/help.js');
  assert.match(H, /\['1\.14\.144',\[T\('Οδηγός › Νόμοι: ένα κουμπί χώρας με ▾/); assert.match(H, /Guide › Law: one country button with ▾/);
  assert.match(H, /\[T\('Οδηγός','Guide'\),\[/);
  const v = SRC('version.js').match(/ALKYON_VERSION='([\d.]+)'/)[1]; assert.ok(atLeast(v, '1.14.144'), v); assert.ok(SRC('v4/sw.js').includes("'alkyon4-" + v + "'"));
});
