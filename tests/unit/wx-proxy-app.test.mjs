/* wx-proxy-app (1.14.190, Κ5.1 + Κ1.40, Dinos 7/12 16:41 «ναι», τρόπος Β): όλες οι κλήσεις καιρού της εφαρμογής μέσω του Worker «wx».
   Τρέχει το πραγματικό v4/wxsrc.js σε vm (όπως το wx-app-trim). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
function boot(base, impl, direct) {
  const calls = [], store = {};
  const g = { document: {}, localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } }, Response, DOMException, Date, JSON, Map, Promise, setTimeout, String };
  g.fetch = async (u) => { calls.push(String(u)); return impl(String(u)); };
  g.window = g; vm.createContext(g);
  let code = SRC('v4/wxsrc.js').replace(/var WX_BASE='[^']*';/, "var WX_BASE='" + base + "';");
  if (direct === false) code = code.replace('var OM_DIRECT_FALLBACK=true;', 'var OM_DIRECT_FALLBACK=false;');
  vm.runInContext(code, g); return { g, calls, store };
}
const B = 'https://alkyonfishing.com/wx';
const U = 'https://api.open-meteo.com/v1/forecast?latitude=34.7&longitude=33&hourly=wind_speed_10m';
const isOM = u => /\.open-meteo\.com\//.test(u);
test('the flag exists and is ON today (free API until launch); the root service worker has the same flag', () => {
  assert.match(SRC('v4/wxsrc.js'), /var OM_DIRECT_FALLBACK=true;/);
  assert.match(SRC('sw.js'), /const OM_DIRECT = true;/);
});
test('place search (geocoding) goes to the Worker too', async () => {
  const { g, calls } = boot(B, () => new Response('{"results":[{"name":"Larnaca"}]}'));
  const r = await (await g.fetch('https://geocoding-api.open-meteo.com/v1/search?name=Larnaca&count=20&format=json&language=en')).json();
  assert.equal(r.results[0].name, 'Larnaca'); assert.equal(calls.length, 1);
  assert.equal(calls[0], B + '/om/geocoding-api/v1/search?count=20&format=json&language=en&name=Larnaca');
});
test('flag OFF + Worker down → ZERO calls to *.open-meteo.com; last answer from the phone memory (stale), otherwise an error', async () => {
  let up = true;
  const { g, calls, store } = boot(B, u => up ? new Response('{"v":1}') : new Response('down', { status: 502 }), false);
  assert.deepEqual(await (await g.fetch(U)).json(), { v: 1 });
  up = false;
  /* μετά τα 10′ της μνήμης: ξαναζητά, ο Worker πέφτει → η παλιά απάντηση, σημαδεμένη */
  const realNow = Date.now; g.Date = class extends Date { static now() { return realNow() + 11 * 60000; } };
  const r = await g.fetch(U); assert.equal(r.headers.get('x-alkyon-wx'), 'stale'); assert.deepEqual(await r.json(), { v: 1 });
  const r2 = await g.fetch(U.replace('wind_speed', 'wind_gusts')); assert.equal(r2.status, 502);
  assert.equal(calls.filter(isOM).length, 0, calls.join('\n'));
  assert.ok(JSON.parse(store['alkyon-v4-wxstat']).stale >= 1);
});
test('flag ON (today) + Worker down → direct Open-Meteo as before', async () => {
  const { g, calls } = boot(B, u => u.includes('/wx/') ? new Response('down', { status: 502 }) : new Response('{"ok":1}'));
  assert.deepEqual(await (await g.fetch(U)).json(), { ok: 1 }); assert.ok(isOM(calls[1]));
});
test('root service worker (web push): weather through the Worker with the app\'s exact URL; offline cache also keeps Worker answers', () => {
  const S = SRC('sw.js');
  assert.match(S, /function omW\(u\)/); assert.match(S, /self\.location\.origin \+ '\/wx\/om\/' \+ m\[1\] \+ '\/v1\/' \+ p\[1\] \+ '\?' \+ qs/);
  assert.match(S, /PF\.getForecast\(lat, lon, ff, \{ days: 7 \}\)/); assert.match(S, /if \(OM_DIRECT\) return fetch\(u, o\)/);
  assert.match(SRC('v4/sw.js'), /u\.hostname === 'alkyonfishing\.com' && u\.pathname\.indexOf\('\/wx\/om\/'\) === 0/);
  /* ίδια ταξινόμηση με την πύλη */
  const ctx = { self: { location: { origin: 'https://alkyonfishing.com' } }, URL };
  vm.createContext(ctx); vm.runInContext(S.match(/function omW\(u\)[^\n]*\n[^\n]*\n?/)[0], ctx);
  assert.equal(ctx.omW('https://marine-api.open-meteo.com/v1/marine?latitude=1&longitude=2&hourly=wave_height'), 'https://alkyonfishing.com/wx/om/marine-api/v1/marine?hourly=wave_height&latitude=1&longitude=2');
  assert.equal(ctx.omW('https://example.com/x'), null);
});
test('scan: every Open-Meteo URL in the app code goes through the gate (loaded first); no XMLHttpRequest / web workers for weather', () => {
  const files = fs.readdirSync(path.join(ROOT, 'v4')).filter(f => f.endsWith('.js')).map(f => 'v4/' + f)
    .concat(['forecast.js', 'hist.js', 'bitewx.js', 'seastate.js', 'exposure.js', 'windlocal.js', 'windmap.js']);
  for (const f of files) { const s = SRC(f); if (!/open-meteo\.com/.test(s)) continue;
    assert.ok(!/XMLHttpRequest|new Worker\(|sendBeacon/.test(s), f + ': weather without fetch'); }
  const I = SRC('v4/index.html'); assert.ok(I.indexOf('src="wxsrc.js"') > 0 && I.indexOf('src="wxsrc.js"') < I.indexOf('src="../forecast.js"'));
});
test('attribution: «Weather data by Open-Meteo.com» on the Map + Profile › About › Data sources (licence, providers, changes); Forecast keeps its link', () => {
  /* map-credits 1.14.194 (δηλωμένη αλλαγή): ο σύνδεσμος μπήκε μέσα σε γραμμή πηγών (.omcred .omlink) μαζί με τις πηγές του χάρτη */
  assert.match(SRC('v4/map-view.js'), /class:'omlink',href:'https:\/\/open-meteo\.com\/'[^}]*text:'Weather data by Open-Meteo\.com'/);
  assert.match(SRC('v4/map.css'), /\.omcred \.omlink,\.omcred \.mapcred\{font:600 12px/);
  const P = SRC('v4/profile-view.js'); assert.match(P, /row\('cloud',T\('Πηγές δεδομένων','Data sources'\)/); assert.match(P, /CC BY 4\.0/); assert.match(P, /open-meteo\.com\/en\/licence/);
  for (const w of ['ECMWF', 'Deutscher Wetterdienst', 'Météo-France', 'Copernicus Marine Service', 'GeoNames', 'Αλλαγές:']) assert.ok(P.includes(w), w);
  assert.match(SRC('v4/forecast-view.js'), /h\('a',\{href:'https:\/\/open-meteo\.com',target:'_blank',rel:'noopener',text:'Open-Meteo'\}\)/);
  assert.match(SRC('v4/help.js'), /\['1\.14\.190',\[T\('Καιρός: και η αναζήτηση τόπου/);
});
