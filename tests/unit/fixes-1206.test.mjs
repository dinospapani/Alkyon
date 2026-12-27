/* fixes-1206 (6/12/2026, 1.14.156, ευρήματα Dinos 14:32: 1 κατεύθυνση κύματος, 3 καρτέλες Προφίλ, 4 λίστες Δόλωμα/Τεχνική, 5 ακολούθα, 2 άδειος χάρτης). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const ver = s => s.split('.').map(Number), atLeast = (v, w) => { const a = ver(v), b = ver(w); for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i]; return true; };
test('1 wave direction: Marine wave_direction for the boat position, arrow + «from» name in the sheet and on the bar', () => {
  const M = SRC('v4/map-view.js'); assert.match(M, /hourly=wave_direction&timezone=GMT&forecast_days=2&cell_selection=sea/);
  assert.match(M, /var wd=meWdAt\(q,fc\); var ww=B\.limWave\(q,B\.fromBoat\(\)\); return ww!=null\?\(wd!=null&&A\?A\(\(wd\+180\)%360/); assert.match(M, /var wd0=meWdAt\(q,fc\); t=T\('κύμα ','waves '\)\+\(wd0!=null\?meDirName\(wd0\)/);
});
test('3 Profile tabs: solid background and cover up to the top (refine.css made .seg transparent)', () => {
  assert.match(SRC('v4/app.css'), /\.seg\.ptabs\{background:var\(--bg\)!important;isolation:isolate\}/); assert.match(SRC('v4/refine.css'), /\.seg\{background:transparent/);
});
test('4 suggestion list opens on an empty field even with > 20 options, most used first', () => {
  const U = SRC('v4/ui.js'); assert.ok(!/if\(!q&&all\.length>20\)\{ box\.hidden=true; return; \}/.test(U)); assert.match(U, /if\(!q\)\{ var u=slUse\(id\); all=all\.slice\(\)\.sort/); assert.match(U, /function pick\(v\)\{ slCount\(id,v\);/); assert.match(U, /slice\(0,q\?8:40\)/);
});
test('5 follow comes back 30″ after the last touch on a trip, not with an open sheet or a pause; centres on return to the app', () => {
  const M = SRC('v4/map-view.js'); assert.match(M, /if\(!follow&&!force&&\(Date\.now\(\)-fTouch<30000\|\|Date\.now\(\)<followPause\)\) return;/); assert.match(M, /if\(document\.querySelector\('\.sheet\.on'\)\) return;/);
  assert.match(M, /map\.on\('dragstart',function\(\)\{ setFollow\(false\); fTouch=Date\.now\(\); \}\);/);
});
test('2 empty map watchdog at trip start / return: no tile in 5″ → invalidateSize + redraw', () => {
  const M = SRC('v4/map-view.js'); assert.match(M, /if\(c\.querySelector\('img\.leaflet-tile-loaded'\)\) return; map\.invalidateSize\(\); map\.eachLayer/); assert.match(M, /if\(t&&!wasTrip\)\{ setFollow\(true\); mapWatch\(\); \}/);
});
test('What’s new 1.14.156 + version', () => {
  assert.match(SRC('v4/help.js'), /\['1\.14\.156',\[T\('Χάρτης › «Καιρός στη θέση σου»: φαίνεται και η κατεύθυνση του κύματος/);
  const v = SRC('version.js').match(/ALKYON_VERSION='([\d.]+)'/)[1]; assert.ok(atLeast(v, '1.14.156')); assert.ok(SRC('v4/sw.js').includes("'alkyon4-" + v + "'"));
});
