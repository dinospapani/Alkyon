/* moon-sel (5/12/2026, 1.14.139, pending §1.8): η γραμμή «Σελήνη» της κάρτας «Πίεση, άνεμος, σελήνη» ακολουθεί την ώρα του γραφήματος
   (πριν έγραφε πάντα «τώρα», ενώ οι ετικέτες έδειχναν την ώρα που διάλεξες). Ο έλεγχος στον browser είναι στο tests/run.py (ενότητα moon-sel). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const ver = s => s.split('.').map(Number), atLeast = (v, w) => { const a = ver(v), b = ver(w); for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i]; return true; };   /* νεότερες εκδόσεις περνούν */
const FV = rd('v4/forecast-view.js'), PW = rd('v4/pwchart.js');

test('moon-sel: the chart selection updates the moon line (onSel → moonSel), and it starts at the restored selection or «now»', () => {
  assert.match(FV, /onSel:function\(ri\)\{ st\.pwT=pts\[ri\]&&pts\[ri\]\.t; if\(moonSel\) moonSel\(ri\); \}/);
  assert.match(FV, /moonSel\(pwi!=null\?pwi:nowI\); out\.push\(mEl\);/);
  assert.match(PW, /if\(cfg\.onSel\) cfg\.onSel\(ri\);/, 'pwchart still calls onSel on every selection');
});
test('moon-sel: «now» keeps the old text; another time uses the same period as the chips (middle of the hour)', () => {
  assert.match(FV, /ri===nowI\|\|!pts\[ri\]\)\{ var cur=moonAt\(now\); return cur\?T\('Σελήνη: τώρα ','Moon: now '\)/);
  assert.match(FV, /q=moonAt\(t\+1800000\)/); assert.match(PW, /var mq=moonAt\(ri===nowI\?Date\.now\(\):q\.t\+1800000\)/); /* m-fc-fix3 B1: η «τώρα» βλέπει τη σελήνη τώρα */
  assert.match(FV, /T\('Σελήνη στις ','Moon at '\)\+when\+': '\+T\('εκτός περιόδου','no period'\)/);
  assert.ok(!/text:T\('Σελήνη: τώρα ','Moon: now '\)\+mLbl\(cur\)/.test(FV), 'the fixed «now» line is gone');
});
test('moon-sel: «Next good moon times» still count from now (decision 5/12)', () => {
  assert.match(FV, /var gd=per\.filter\(function\(x\)\{ return x\.good&&x\.e>now; \}\)/); /* m-fc-fix3 B2: και η τρέχουσα περίοδος (x.e>now) */
});
test('moon-sel: «What\'s new» 1.14.139 ΕΛ/EN and version', () => {
  const H = rd('v4/help.js'); assert.match(H, /\['1\.14\.139',\[T\('Πρόγνωση › «Πίεση, άνεμος, σελήνη»/); assert.match(H, /Moon at Tomorrow 09:00/);
  const v = rd('version.js').match(/ALKYON_VERSION='([\d.]+)'/)[1]; assert.ok(atLeast(v, '1.14.139'), v); assert.ok(rd('v4/sw.js').includes("'alkyon4-" + v + "'"));
});
