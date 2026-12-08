// a11y-44 1.14.197 (Dinos 7/12 23:03: 44 px «τι νομίζεις;» → ναι · γραμμή πηγών «Β»)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const R = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
test('44 px: chips, Forecast segment, sliders, day ‹, small buttons', () => {
  const C = R('v4/refine.css');
  assert.match(C, /\.chip,\.chip\.sm,\.pnpick \.chip\.pnt\{min-height:44px\}/); assert.match(C, /\.tgchips\.tgchips \.chip,\.mepick \.chip[^{]*\{min-height:44px\}/);
  assert.match(C, /\.pwh \.seg button\{min-height:44px;min-width:44px\}/); assert.match(C, /\.limc \.limr input\[type=range\]\{height:44px\}/); assert.match(C, /\.dstrip \.dpast\{flex-basis:44px\}/);
});
test('Map: one source line under the bar on the right (B); bar and everything above it +20 px only on the Map; NEWS ΕΛ/EN, version', () => {
  const C = R('v4/refine.css');
  assert.match(R('v4/map.css'), /body\.mapon:not\(:has\(\.sppage\)\)\{--safe-b:calc\(env\(safe-area-inset-bottom,0px\) \+ 20px\)\}/);
  assert.match(C, /body\.mapon:not\(:has\(\.sppage\)\) \.omcred\{left:auto;right:14px;bottom:calc\(env\(safe-area-inset-bottom,0px\) \+ 4px\);flex-direction:row/);
  assert.match(R('v4/help.js'), /\['1\.14\.197',\[T\('Χάρτης: οι πηγές \(Open-Meteo, Esri, OpenSeaMap\) σε μία γραμμή κάτω από την μπάρα/); assert.match(R('version.js'), /'1\.14\.(19[7-9]|[2-9]\d\d)'/);
});
