/* species-country (6/12/2026, 1.14.145, παρτίδα σημείο 3): Οδηγός › Είδη — κυπριακά μεγέθη, «Κύπρος (Τμήμα Αλιείας)» και «Τα 100 είδη…»
   μόνο όταν η χώρα είναι Κύπρος (θέση ή επιλογή). Η συμπεριφορά στον browser: tests/run.py «1.14.118 worldwide» (Φλόριντα / Κύπρος). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const G = SRC('v4/guide-core.js');
const ver = s => s.split('.').map(Number), atLeast = (v, w) => { const a = ver(v), b = ver(w); for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i]; return true; };
function fn(src, name) { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name); let d = 0, j = src.indexOf('{', i);
  for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}') { d--; if (!d) return src.slice(i, j + 1); } } throw new Error(name); }

test('species-country: spIsCy = location in Cyprus OR country Cyprus (setting or from location)', () => {
  const run = (pos, country) => { const c = vm.createContext({ window: { AK: { lastPos: () => pos, region: (la) => la > 34.4 && la < 35.8 ? 'cy' : null, country: () => country } } });
    vm.runInContext(fn(G, 'spIsCy') + ';var r=spIsCy();', c); return c.r; };
  assert.equal(run({ lat: 34.7, lon: 33.0 }, 'gr'), true, 'standing in Cyprus');
  assert.equal(run(null, 'cy'), true, 'chosen Cyprus, no location');
  assert.equal(run({ lat: 37.9, lon: 23.6 }, 'gr'), false, 'Greece');
  assert.equal(run({ lat: 25.7, lon: -80.1 }, 'us'), false, 'Florida');
  assert.equal(run(null, ''), false, 'unknown');
});
test('species-country: Cyprus-only parts are behind spCy (badge, filter, region chip, «100 species» text); a line to Guide › Law elsewhere', () => {
  assert.match(G, /mn=spCy\?minOf\(sp\.la\):0/);
  assert.match(G, /\.filter\(x=>spCy\|\|x\[0\]!=='min'\)/);
  assert.match(G, /\(spCy\?\[\['cy',en\?'Cyprus \(Dept\. of Fisheries\)':'Κύπρος \(Τμήμα Αλιείας\)'\]\]:\[\]\)/);
  assert.match(G, /\(q\|\|!spCy\?'':\(en\?'The 100 species of Cyprus waters/);
  assert.match(G, /if\(spReg==null\|\|\(!spCy&&spReg==='cy'\)\)\{ spReg=spRegDef\(\); if\(!spCy&&spReg==='cy'\) spReg='\*'; \}/);
  assert.match(G, /Minimum sizes depend on the country: see /);
  assert.match(G, /spFBar\(\); spLawHint\(\);/);
});
test('species-country: «Release» (noKeep) stays for everyone (general: quota/toxic/protected)', () => {
  assert.match(G, /if\(noKeep\(sp\)\) b\.append\(h\('i',\{class:'bd no',text:en\?'Release':'Ελευθέρωσε'\}\)\);/);
  assert.match(G, /usually protected, under quota or toxic: release them, and check the local rules/);
});
test('species-country: «What\'s new» 1.14.145 + How it works, ΕΛ/EN, version', () => {
  const H = SRC('v4/help.js');
  assert.match(H, /\['1\.14\.145',\[T\('Οδηγός › Είδη: εκτός Κύπρου/); assert.match(H, /Guide › Species: outside Cyprus the Cyprus minimum sizes/);
  assert.match(H, /Guide › Species: in Cyprus you see the 100 species/);
  const v = SRC('version.js').match(/ALKYON_VERSION='([\d.]+)'/)[1]; assert.ok(atLeast(v, '1.14.145'), v); assert.ok(SRC('v4/sw.js').includes("'alkyon4-" + v + "'"));
});
