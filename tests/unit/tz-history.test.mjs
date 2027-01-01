/* tz-history (§25, 3/12/2026): ώρα του τόπου σε έξοδους/ψάρια, ετικέτα όταν διαφέρει από τη ζώνη του κινητού,
   στατιστικά που δεν μετακινούνται, θερινή ώρα, παλιές εγγραφές χωρίς ζώνη. Τρέχει με TZ=Europe/London (process.env). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const J = x => JSON.parse(JSON.stringify(x));

function tzh() { const B = { T: (a) => a }; vm.runInContext(SRC('v4/tzh.js'), vm.createContext({ window: { AK: B }, Date, Intl, Math })); return B.tzh; }
/* 3/12/2026 06:30 ώρα Κύπρου (UTC+2) = 04:30 UTC */
const MS = Date.UTC(2026, 11, 3, 4, 30);

test('tz-history: a Cyprus trip shows 06:30 local time, wherever the phone is', () => {
  const Z = tzh();
  assert.equal(Z.hm(MS, 120), '06:30'); assert.equal(Z.hour(MS, 120), 6);
  assert.equal(Z.hm(MS, 0), '04:30', 'London trip at the same instant');
  assert.equal(Z.local(MS, 120), '2026-12-03T06:30'); assert.equal(Z.fromLocal('2026-12-03T06:30', 120), MS);
});

test('tz-history: label only when the place zone differs from the phone zone at that moment', () => {
  const Z = tzh(), dev = -new Date(MS).getTimezoneOffset();
  assert.equal(Z.label(MS, dev), '');
  assert.match(Z.label(MS, dev + 120), /ώρα τόπου, UTC\+\d/);
  assert.equal(Z.label(MS, null), '', 'old trip without zone: no guess, no label');
  assert.match(Z.label(MS, dev + 330), /UTC\+\d+:30/);
});

test('tz-history: trip zone from the trip, else from its catches, else none', () => {
  const Z = tzh();
  assert.equal(Z.tripTz({ tz: 180 }, [{ tz: 120 }]), 180);
  assert.equal(Z.tripTz({}, [{}, { tz: 120 }]), 120);
  assert.equal(Z.tripTz({}, [{}]), null);
});

test('tz-history: personal model uses each catch’s own zone (summer +3 vs winter +2) — same result when zones match', () => {
  const require = createRequire(import.meta.url);
  const g = { PF: null };
  const ctx = vm.createContext({ window: g, globalThis: g, Math, Date, Object, Array, JSON, isFinite, console });
  ctx.self = g;
  const code = SRC('personal.js');
  /* μόνο το biteMs: δεν χρειάζεται όλο το μοντέλο */
  const m = /const biteMs=\(b,utcMin\)=>\{[^\n]*\};/.exec(code); assert.ok(m, 'biteMs found');
  const biteMs = vm.runInContext('(' + m[0].replace('const biteMs=', '') .replace(/;$/, '') + ')', ctx);
  const summer = { date: '2026-07-15', time: '06:00', tz: 180 }, winter = { date: '2026-12-03', time: '06:00', tz: 120 };
  assert.equal(biteMs(summer, 120), Date.UTC(2026, 6, 15, 3, 0), 'summer 06:00 Cyprus = 03:00 UTC even when the phone is now on winter time');
  assert.equal(biteMs(winter, 120), Date.UTC(2026, 11, 3, 4, 0));
  assert.equal(biteMs({ date: '2026-12-03', time: '06:00' }, 120), Date.UTC(2026, 11, 3, 4, 0), 'old record without tz: as before');
  assert.equal(biteMs({ date: '2026-12-03', time: '06:00', tz: 120 }, 120), biteMs({ date: '2026-12-03', time: '06:00' }, 120), 'same zone → identical to before');
  assert.match(code, /const stz=typeof s\.tz==='number'\?s\.tz:/); assert.match(code, /phaseAt\(ms,lat,lon,stz\)/); assert.match(code, /phaseAt\(mid,lat,lon,stz\)/);
});

test('tz-history: new trips/catches store tz (+ zone name); trip details, timeline, time correction and summary use place time', () => {
  const tr = SRC('v4/trip.js'), bf = SRC('v4/bite-form.js'), lv = SRC('v4/log-view.js'), ts = SRC('v4/tripsum.js');
  assert.match(tr, /startMs:s\.start,endMs:NOW,tz:-new Date\(s\.start\|\|NOW\)\.getTimezoneOffset\(\),tzn:/);
  assert.equal((bf.match(/tz:-new Date\(\)\.getTimezoneOffset\(\),tzn:B\.tzh\?B\.tzh\.zone\(\)\.tzn:''/g) || []).length, 2);
  assert.match(lv, /var TZ=B\.tzh\?B\.tzh\.tripTz\(t,tripBites\(t\)\):null, HM=function\(ms\)/);
  assert.equal((lv.match(/h\('b',\{text:HM\(t\.(startMs|endMs)\)\}\)/g) || []).length, 4);
  assert.match(lv, /function tripTimes\(t,fresh\)\{[^\n]*\/\* tz-history/); assert.match(lv, /B\.tzh\.fromLocal\(v,tz\)/);
  assert.match(ts, /TZ=B\.tzh\?B\.tzh\.tripTz\(t,evs\):null;/); assert.match(ts, /inc\(W\.hr,hrOf\(x\.ms\),n\);/);
  assert.match(SRC('v4/index.html'), /<script src="tzh\.js"><\/script>/); assert.match(SRC('v4/sw.js'), /'tzh\.js', /);
  assert.match(SRC('v4/help.js'), /Ζώνες ώρας: κάθε έξοδος/); assert.match(SRC('v4/help.js'), /Time zones: every trip and catch/);
});
