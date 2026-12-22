/* m-wx-7days πακέτο 1 (22/12/2026, Dinos 11:07 «Ναι»): όλα τα στρώματα πρόγνωσης του Χάρτη ζητούν 7 μέρες. Ίδιο πλήθος κλήσεων Open-Meteo
   (≤ 10 μεταβλητές, ≤ 14 μέρες → βάρος 1 ανά σημείο, όπως το μετρά ο Worker). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './harness.mjs';
const R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
test('βροχή / καταιγίδα / σύννεφα 168 ώρες, ρεύματα 7 μέρες, νερό 168 ώρες· άνεμος και κύμα όπως ήταν', () => {
  const mv = R('v4/map-view.js'), fx = R('v4/wxfx.js');
  assert.match(mv, /hourly=precipitation,weather_code,cloud_cover&past_hours=1&forecast_hours=168&/); assert.ok(!/forecast_hours=74\b/.test(mv));
  assert.match(mv, /hourly=ocean_current_velocity,ocean_current_direction&forecast_days=7&/); assert.ok(!/ocean_current_direction&forecast_days=6/.test(mv));
  assert.match(fx, /hourly=sea_surface_temperature&past_hours=1&forecast_hours=168&/);
  assert.match(R('windmap.js'), /forecast_hours=168/); assert.match(R('seastate.js'), /forecast_hours=169/);
});
test('το βάρος κλήσης στον Worker δεν αλλάζει με τις 7 μέρες (ίδιο πλήθος κλήσεων)', async () => {
  const { weight } = await import(pathToFileURL(path.join(ROOT, 'cloudflare/wx/worker.js')).href);
  const la = Array(289).fill('34.6').join(','), w = (kind, qs) => weight({ host: 'api', kind, qs });
  assert.equal(w('forecast', `latitude=${la}&longitude=${la}&hourly=precipitation,weather_code,cloud_cover&past_hours=1&forecast_hours=168`), w('forecast', `latitude=${la}&longitude=${la}&hourly=precipitation,weather_code,cloud_cover&past_hours=1&forecast_hours=74`));
  assert.equal(w('marine', 'latitude=1,2&longitude=1,2&hourly=ocean_current_velocity,ocean_current_direction&forecast_days=7'), 2);
  assert.equal(w('marine', 'latitude=1&longitude=1&hourly=sea_surface_temperature&past_hours=1&forecast_hours=168'), 1);
});
test('κείμενα: «τέλος πρόγνωσης (7 μέρες)» και βοήθεια ΕΛ/EN', () => {
  const t = R('v4/wxtop.js'); assert.ok(t.includes('τέλος πρόγνωσης (7 μέρες)') && t.includes('forecast ends (7 days)') && t.includes('ανά ώρα ως 7 μέρες') && t.includes('by the hour for 7 days'));
  assert.ok(!/3 μέρες\)|\(3 days\)|ως 3 μέρες|for 3 days/.test(t));
});
