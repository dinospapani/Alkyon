/* m-old-cond (Στάδιο Γ, Dinos 15/12 16:51/16:56): διόρθωση συνθηκών παλιών ψαριών στο σημείο τους, στο λεπτό, με «πριν»/«μετά».
   Επιλογή (α): η κάρτα δείχνει τις διορθωμένες τιμές με «Διορθώθηκαν … · πριν: …». Ό,τι έγραψε ο χρήστης δεν αλλάζει. Οι παλιές τιμές στο cond1. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const SRC = fs.readFileSync(path.join(ROOT, 'v4/condat.js'), 'utf8');
const H = 3600000, D = 86400000, NOW = Date.UTC(2026, 11, 15, 12, 0, 0);

function series(t0, hours, f) { const time = [], o = {}; for (let i = 0; i < hours; i++) { const t = t0 + i * H; time.push(new Date(t).toISOString().slice(0, 16)); for (const [k, v] of Object.entries(f(i, t))) (o[k] = o[k] || []).push(v); } return Object.assign({ time }, o); }
function app({ bites, calls }) {
  const store = { bites: bites.map(b => ({ ...b })) }, saved = [];
  const S = { raw: k => store[k], get: (k, id) => store[k].find(x => x.id === id), save: (k, o) => { const i = store[k].findIndex(x => x.id === o.id); store[k][i] = o; saved.push(o); } };
  const t0 = NOW - 40 * D;
  const W = series(t0, 40 * 24, (i, t) => ({ pressure_msl: 1015 - i * 0.1, wind_speed_10m: (i % 24), wind_direction_10m: (i * 10) % 360, wind_gusts_10m: 20, cloud_cover: 50, temperature_2m: 18, precipitation: i % 50 === 0 ? 2 : 0, weather_code: 0 }));
  const M = series(t0, 40 * 24, (i) => ({ wave_height: 0.1 * (i % 10), wave_period: 5, sea_surface_temperature: 20, sea_level_height_msl: Math.sin(i / 6), swell_wave_height: 0.2, swell_wave_direction: 200, swell_wave_period: 8 }));
  const fetch = u => { calls.push(u); return Promise.resolve({ ok: true, json: () => Promise.resolve({ hourly: /marine/.test(u) ? M : W }) }); };
  const ls = { v: {}, get(k, d) { return k in this.v ? this.v[k] : d; }, set(k, v) { this.v[k] = v; } };
  const B = { ls, store: S, pad: n => String(n).padStart(2, '0'), emit() {}, on() {}, biteMs: b => b.ms, cloud: null, num: (v) => String(v) };
  const win = { AK: B, Date: class extends Date { constructor(...a) { if (a.length) super(...a); else super(NOW); } static now() { return NOW; } }, fetch, navigator: { onLine: true }, setTimeout: () => 0, setInterval: () => 0, addEventListener() {}, document: { hidden: false }, Math, JSON, Promise, Object, Array, String, Number, isFinite, parseInt, Error };
  win.window = win; const ctx = vm.createContext(win); vm.runInContext(SRC.replace(/\(function\(\)\{\n'use strict';/, "(function(){\n"), ctx);
  return { OC: B.oldCond, store, saved };
}
const b = (id, daysAgo, extra) => Object.assign({ id, ms: NOW - daysAgo * D + 17 * 60000, lat: 34.95, lon: 32.4, wave: 0.9, wind: 14, press: 1009, species: 'Λαβράκι' }, extra);

test('παρεμβολή στο λεπτό (όχι στρογγύλεμα της ώρας) και κυκλική για την κατεύθυνση', () => {
  const { OC } = app({ bites: [], calls: [] });
  assert.equal(OC.lerp([0, H], [10, 20], H / 4), 12.5);
  assert.equal(Math.round(OC.lerpDir([0, H], [350, 10], H / 2)), 0, '350° → 10°: περνά από το 0, όχι από το 180');
});

test('ποια ψάρια: όχι λίμνη, όχι χωρίς θέση, όχι σβησμένα, όχι όσα διορθώθηκαν· νέο cond.v2 μόνο μετά από 6 ώρες· σειρά: κοντά στο όριο των 85 ημερών πρώτα, ERA5 στο τέλος', () => {
  const { OC } = app({ bites: [b('a', 10), b('b', 80), b('c', 200), b('lake', 20, { prof: 'lake' }), b('nopos', 20, { lat: null }), b('del', 20, { deleted: true }), b('done', 20, { cond: { v: 2, gv: 1 } }),
    b('new', 0.1, { cond: { v: 2, src: 'fc' } }), b('new8', 0.4, { cond: { v: 2, src: 'fc' } })], calls: [] });
  assert.deepEqual(OC.list().map(x => x.id), ['b', 'a', 'new8', 'c']);
});

test('διόρθωση: τιμές στο σημείο, pre/aft, πηγή fcpast· παλιές τιμές στο cond1· σημείωση fix· seaObs/pbaro ανέγγιχτα· 2η φορά τίποτα', async () => {
  const calls = [], { OC, store } = app({ bites: [b('a', 10, { seaObs: { cat: 'oil', dg: 0 }, pbaro: { pts: [[1, 1010]] } })], calls });
  assert.equal(await OC.one('a'), true);
  const x = JSON.parse(JSON.stringify(store.bites[0]));
  assert.equal(x.cond.src, 'fcpast'); assert.equal(x.cond.gv, 1); assert.equal(x.hist, true);
  assert.deepEqual(x.cond1.flat, { wind: 14, wave: 0.9, press: 1009 }); assert.ok(x.cond1.at > 0);
  assert.deepEqual(x.cond.fix.prev, { wave: 0.9, wind: 14, press: 1009 });
  assert.ok(x.cond.pre && 'dP3' in x.cond.pre && 'wMax3' in x.cond.pre && 'vTrend3' in x.cond.pre);
  assert.ok(x.cond.aft && x.cond.aftSrc === 'real' && 'dP6' in x.cond.aft && 'storm6' in x.cond.aft && 'tideTurn' in x.cond.aft);
  assert.equal(x.cond.pre.dP3, -0.3, 'πίεση −0,1 hPa/ώρα → −0,3 σε 3 ώρες');
  assert.deepEqual(x.seaObs, { cat: 'oil', dg: 0 }); assert.deepEqual(x.pbaro, { pts: [[1, 1010]] });
  assert.ok(calls.some(u => /api\.open-meteo\.com\/v1\/forecast.*past_days=/.test(u)) && calls.some(u => /latitude=34\.95&longitude=32\.40/.test(u)), 'κελί 0,05°, forecast past_days');
  assert.equal(await OC.one('a'), false, 'δεν ξανατρέχει');
});

test('ψάρι > 85 ημερών → ERA5 (archive)· νέο cond.v2 «fc» → κρατά τις τιμές της στιγμής, παίρνει μόνο pre/aft', async () => {
  const calls = [], { OC, store } = app({ bites: [b('old', 120), b('new8', 0.4, { cond: { v: 2, src: 'fc', waveM: 0.5 }, wave: 0.5 })], calls });
  await OC.one('old'); assert.equal(store.bites[0].cond.src, 'era5'); assert.ok(calls.some(u => /archive-api/.test(u)));
  await OC.one('new8'); const n = store.bites[1]; assert.equal(n.wave, 0.5); assert.equal(n.cond.src, 'fc'); assert.equal(n.cond.waveM, 0.5); assert.ok(n.cond.pre && n.cond.gv === 1); assert.ok(!n.cond1);
});

test('κάρτα: διορθωμένες τιμές + «Διορθώθηκαν … · πριν: …»· η δική σου παρατήρηση πρώτη· κανόνας ML στα σχόλια', () => {
  const L = fs.readFileSync(path.join(ROOT, 'v4/log-view.js'), 'utf8');
  assert.match(L, /\[T\('Κύμα','Waves'\),waveRow\(b,U\)\],fixRow\(b,U\),/);
  assert.match(L, /T\('Ενημερώθηκαν ','Updated '\)\+ds\+T\(' στο σημείο του ψαριού · προηγούμενη εκτίμηση: '/); assert.match(L, /χωρίς ουσιαστική αλλαγή/);
  assert.match(L, /T\(' \(δική σου παρατήρηση\)',' \(your observation\)'\)/);
  assert.match(SRC, /ΚΑΝΟΝΑΣ ML: pre\/aft και όλες οι συνθήκες ψαριού δεν γίνονται ποτέ features/);
  assert.match(SRC, /kind:'oclock'/); assert.match(SRC, /now-\(\+d\.t\|\|0\)<20\*60000\) return false;/, 'μία συσκευή ανά λογαριασμό');
});

test('m-old-cond-miss (Dinos 15/12 23:16): τσίμπημα χωρίς ψάρι με θέση μπαίνει στη διόρθωση· χωρίς θέση όχι· ήδη διορθωμένο όχι', async () => {
  const calls = [];
  const { OC, store } = app({ bites: [b('m1', 53, { miss: true, src: 'miss', species: '' }), b('m2', 53, { miss: true, src: 'miss', species: '', lat: null }),
    b('m3', 53, { miss: true, src: 'miss', species: '', cond: { v: 2, gv: 1 } })], calls });
  assert.deepEqual(OC.list().map(x => x.id), ['m1']);
  await OC.one('m1'); const m = store.bites.find(x => x.id === 'm1');
  assert.equal(m.cond.v, 2); assert.equal(m.cond.src, 'fcpast'); assert.ok(m.cond.pre && m.cond.aft); assert.equal(m.miss, true); assert.equal(m.species, '');
});
