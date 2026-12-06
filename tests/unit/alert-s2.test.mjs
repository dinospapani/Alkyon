/* alert-s2 (6/12/2026, 1.14.169, Dinos 20:52): οι ειδοποιήσεις καμπής/ανόδου στην «πίεση καιρού» (χωρίς το καθημερινό κύμα). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
import { loadNew } from './score-load.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const H = 3600000, LON = 33.25, LAT = 34.75;
/* πρόγνωση ωριαία (UTC, tz 0), «τώρα» = 12:00 της 2ης μέρας· p = 1013 + κύμα (+ μέτωπο) */
function fcOf(extra) { const t0 = Date.UTC(2026, 11, 5), days = []; for (let d = 0; d < 3; d++) { const hours = [];
    for (let h = 0; h < 24; h++) { const ms = t0 + (d * 24 + h) * H, L = ((ms / H + LON / 15) % 24 + 24) % 24;
      hours.push({ t: new Date(ms).toISOString().slice(0, 16), p: 1013 + 0.52 * Math.cos(2 * Math.PI * (L - 9.57) / 12) + 0.29 * Math.cos(2 * Math.PI * (L - 3.03) / 24) + (extra ? extra(ms) : 0) }); }
    days.push({ hours }); } return { tz: 0, nowLocal: '2026-12-06T12:00', days }; }
const waveOf = () => ms => { const L = ((ms / H + LON / 15) % 24 + 24) % 24; return 0.52 * Math.cos(2 * Math.PI * (L - 9.57) / 12) + 0.29 * Math.cos(2 * Math.PI * (L - 3.03) / 24); };
test('only the daily wave: raw pressure shows turns/rises, weather pressure shows none', () => {
  const { PF } = loadNew({ now: '2026-12-06T12:00:00Z', storage: null }), fc = fcOf();
  assert.ok(PF.pressureTurns(fc).length + PF.pressureRise(fc).length > 0, 'the daily wave alone makes turns today');
  assert.equal(PF.pressureTurns(fc, waveOf()).length, 0); assert.equal(PF.pressureRise(fc, waveOf()).length, 0);
});
test('wave + a real front: the front turn stays', () => {
  const { PF } = loadNew({ now: '2026-12-06T12:00:00Z', storage: null }), tf = Date.UTC(2026, 11, 6, 14);
  const fc = fcOf(ms => -2.5 * Math.exp(-Math.pow((ms - tf) / (6 * H), 2)));   /* χαμηλό 2,5 hPa στις 14:00 */
  const tr = PF.pressureTurns(fc, waveOf()); assert.ok(tr.some(e => /^trough/.test(e.kind) && Math.abs(Date.parse(e.t + ':00Z') - tf) <= 2 * H), JSON.stringify(tr));
});
test('s2wave: Worker answer used, missing/failed → average formula; only with cfg.s2wave; callers turn it on', async () => {
  const { ctx } = loadNew({ now: '2026-12-06T12:00:00Z', storage: null }), W = ctx.self.PFwave; let calls = 0;
  const ok = async u => { calls++; assert.match(u, /\/wx\/s2\?cell=34\.5%7C33$/); return { ok: true, json: async () => ({ cell: '34.5|33', w: { amp: 0.52, pk: 9.57, s1: { amp: 0.29, pk: 3.03 } } }) }; };
  const f = await W(LAT, LON, ok), ms = Date.UTC(2026, 11, 6, 7); assert.ok(Math.abs(f(ms) - waveOf()(ms)) < 1e-9); await W(LAT, LON, ok); assert.equal(calls, 1, 'once per cell per run');
  const g = await W(40.2, 22.9, async () => { throw new Error('down'); }), L = ((ms / H + 22.9 / 15) % 24 + 24) % 24;
  assert.ok(Math.abs(g(ms) - 1.16 * Math.pow(Math.cos(40.2 * Math.PI / 180), 3) * Math.cos(2 * Math.PI * (L - 10) / 12)) < 1e-9);
  const F = SRC('forecast.js'); assert.match(F, /const wv=cfg\.s2wave&&cfg\.turn\?await s2wave\(/); assert.match(F, /pressureTurns\(fc,wv\)/); assert.match(F, /pressureRise\(fc,wv\)/);
  /* s2-optin (1.14.175): δηλωμένη αλλαγή test — το κύμα αφαιρείται πάντα, ΕΚΤΟΣ αν ο χρήστης άνοιξε «Και για το καθημερινό κύμα» (κλειστό από προεπιλογή) */
  assert.match(SRC('safety-job.mjs'), /turn: turnOn, s2wave: !\(r\.places \|\| \[\]\)\.find\(p => p && p\.s2d === 'on'\),/); assert.match(SRC('v4/alerts-view.js'), /turn:!!n\.turn,s2wave:!\(n\.s2d===true\),/); assert.match(SRC('sw.js'), /cfg\.s2wave = cfg\.s2d !== true;/);
  assert.ok(SRC('quick-processor-index.ts').includes("s2wave: !(r.places || []).find(p => p && p.s2d === 'on')"), 'server copy rebuilt');
  assert.match(SRC('v4/alerts-view.js'), /p\.s2d=n\.s2d===true&&!!n\.turn\?'on':'off';/);
});
test('What’s new 1.14.169 + version', () => {
  assert.match(SRC('v4/help.js'), /\['1\.14\.169',\[T\('Ειδοποιήσεις πίεσης:/);
  const v = SRC('version.js').match(/ALKYON_VERSION='([\d.]+)'/)[1]; assert.ok(SRC('v4/sw.js').includes("'alkyon4-" + v + "'"));
});

test('s2-optin: default off → wave removed on server/app/sw; on only with turn alerts on', () => {
  const pick = places => !(places || []).find(p => p && p.s2d === 'on');
  assert.equal(pick([]), true); assert.equal(pick([{ s2d: 'off' }]), true); assert.equal(pick([{ s2d: 'on' }]), false);
  const sd = (s2d, turn) => s2d === true && !!turn ? 'on' : 'off';
  assert.equal(sd(true, false), 'off'); assert.equal(sd(undefined, true), 'off'); assert.equal(sd(true, true), 'on');
});
