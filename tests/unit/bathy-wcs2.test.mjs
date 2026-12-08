// bathy-wcs2 1.14.208 (Dinos 8/12 18:37 «Ναι ξεκίνα»): η EMODnet σταμάτησε το WCS 1.0.0 → 2.0.1
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const R = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
const src = R('bathy-lines.js');
const fn = src.match(/var NATIVE=1\/960;\nfunction wcsUrl\(b,res\)\{[\s\S]*?\n/)[0] + src.match(/  return WCS\+'\?service=WCS[^\n]*\n/)[0];
const wcsUrl = new Function("var WCS='https://ows.emodnet-bathymetry.eu/wcs';" + fn + '; return wcsUrl;')();
test('εφαρμογή: WCS 2.0.1, coverageId, subset Lat/Long, χωρίς το παλιό 1.0.0', () => {
  const u = wcsUrl({ w: 32.25, s: 35, e: 32.5, n: 35.25 }, 1 / 960);
  assert.match(u, /service=WCS&version=2\.0\.1&request=GetCoverage&coverageId=emodnet__mean/);
  assert.match(u, /subset=Lat\(35,35\.25\)&subset=Long\(32\.25,32\.5\)&format=image\/tiff$/);
  assert.doesNotMatch(src, /version=1\.0\.0/);
  assert.doesNotMatch(u, /interpolation/); // το interpolation του 2.0.1 δίνει σφάλμα χωρίς CORS
});
test('πιο αραιό πλέγμα → scalefactor· φυσική ανάλυση → χωρίς', () => {
  assert.match(wcsUrl({ w: 0, s: 0, e: 1, n: 1 }, 1 / 480), /&scalefactor=0\.5$/);
  assert.doesNotMatch(wcsUrl({ w: 0, s: 0, e: 1, n: 1 }, 1 / 960), /scalefactor/);
});
test('νέο κλειδί προσήμου (η νέα υπηρεσία δίνει βάθος θετικό)', () => {
  assert.match(src, /lsGet\('alkyon-dsign2',0\)/); assert.match(src, /lsSet\('alkyon-dsign2',sg\)/);
});
test('server (ρολόι) και εργαλείο ακτής: WCS 2.0.1', () => {
  for (const f of ['watch-index.ts', 'watch-edge-index.ts', 'coastline_build.py']) {
    const s = R(f); assert.match(s, /version=2\.0\.1&request=GetCoverage&coverageId=emodnet__mean/, f); assert.doesNotMatch(s, /version=1\.0\.0&request=getcoverage/, f);
  }
});
test('βάθος φόρμας: το REST δίνει υψόμετρο (θάλασσα < 0) → βάθος = −τιμή· στεριά (> 0) δεν γίνεται βάθος', () => {
  const t = R('v4/sea-tools.js');
  assert.match(t, /if\(v!=null&&v<0\) return Math\.round\(-v\); throw 0;/);
  assert.match(t, /var v=num\(p\[k\]\); if\(v!=null&&v<0\) return Math\.round\(-v\);/); // WMS εφεδρεία όπως πριν
});
