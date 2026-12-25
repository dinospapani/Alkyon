/* profile-tabs (6/12/2026, 1.14.146, παρτίδα σημείο 4 · Dinos 08:03): σταθερές καρτέλες Προφίλ, Εισαγωγή στα «Τα δικά μου»,
   σειρά Λογαριασμού. Ο έλεγχος στον browser: tests/run.py «profile-tabs». */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const P = SRC('v4/profile-view.js'), CSS = SRC('v4/app.css');
const ver = s => s.split('.').map(Number), atLeast = (v, w) => { const a = ver(v), b = ver(w); for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i]; return true; };
test('profile-tabs: the tabs are sticky (below the status bar)', () => {
  assert.match(P, /ptab\.classList\.add\('ptabs'\); page\.append\(ptab\);/);
  assert.match(CSS, /\.seg\.ptabs\{position:sticky;top:max\(var\(--safe-t,0px\),var\(--safe-area-inset-top,0px\)\);z-index:14;/);
});
test('profile-tabs: Import + A friend\'s catches are in My stuff › Gear and devices, not in Account › Data', () => {
  assert.match(P, /B\.sounder\.sheet\(\); \}\):null\]\.concat\(importRows\(\)\)\.filter\(Boolean\)\)\);/);
  const acc = P.slice(P.indexOf('function accountTab('), P.indexOf('function privGroup('));
  assert.doesNotMatch(acc, /Import from a plotter|A friend’s catches \(CSV\)/);
  assert.match(acc, /bkRow\(\),/); /* m-profile-acc: δηλωμένη αλλαγή, η γραμμή αντιγράφου έχει δική της συνάρτηση */ assert.match(acc, /drow\('gx',/); assert.match(acc, /drow\('xl',/); assert.match(acc, /drow\('ck',/);
});
test('profile-tabs: Account order 1 account → 2 privacy → 3 data → 4 Sign out → 5 Delete (separate card)', () => {
  const acc = P.slice(P.indexOf('function accountTab('), P.indexOf('function privGroup('));
  const i = k => acc.indexOf(k);
  assert.ok(i('accountCard(s)') < i('privGroup(page,s)') && i('privGroup(page,s)') < i("group(T('Δεδομένα','Data')") && i("group(T('Δεδομένα','Data')") < i('signOutCard()') && i('signOutCard()') < i('deleteCard()'));
  assert.doesNotMatch(P, /function dangerCard\(/);
});
test('profile-tabs: «What\'s new» 1.14.146 ΕΛ/EN + How it works, version', () => {
  const H = SRC('v4/help.js'); assert.match(H, /\['1\.14\.146',\[T\('Προφίλ: οι καρτέλες μένουν σταθερές/); assert.match(H, /Profile: the tabs stay fixed at the top when you scroll/);
  assert.match(H, /Profile: the «My stuff», «Settings», «Account» tabs stay at the top while you scroll/);
  const v = SRC('version.js').match(/ALKYON_VERSION='([\d.]+)'/)[1]; assert.ok(atLeast(v, '1.14.146'), v); assert.ok(SRC('v4/sw.js').includes("'alkyon4-" + v + "'"));
});
