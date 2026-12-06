/* admin-conditions (6/12/2026, 1.14.155, Dinos 12:48 (ε) / 12:51): μόνιμη σελίδα Admin «Συνθήκες ψαριών (όλοι οι testers)».
   SQL: tests/sql/admin-conditions.test.sql (μόνο διαχειριστές, μόνο πεδία συνθηκών). Browser: tests/run.py «admin-conditions». */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const ver = s => s.split('.').map(Number), atLeast = (v, w) => { const a = ver(v), b = ver(w); for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i]; return true; };

test('data problems: future date, no position, likely wrong sign (far from the same tester’s other catches, near with a flipped «−»)', () => {
  const g = { AK: { h: () => ({}), T: (a) => a, biteMs: b => Date.parse(b.date + 'T' + b.time + ':00Z') } }; g.window = g; vm.createContext(g); vm.runInContext(SRC('v4/admin-cond.js'), g);
  const P = g.AK.adminCond._problems, near = i => ({ u: 'a', date: '2026-11-0' + i, time: '07:00', lat: 35 + i * 0.01, lon: 33.3 });
  const r = P([near(1), near(2), near(3), { u: 'a', date: '2026-11-05', time: '07:00', lat: 35.0, lon: -33.3 }, { u: 'a', date: '2099-01-01', time: '07:00', lat: 35, lon: 33.3 }, { u: 'b', date: '2026-11-05', time: '07:00' }]);
  assert.equal(r.sign.length, 1); assert.equal(r.sign[0].lon, -33.3); assert.equal(r.future.length, 1); assert.equal(r.nopos.length, 1);
});
test('admin only, read-only SQL function, self-updating every 5′ while open, same chart (bitewx chart) with the trip events', () => {
  const A = SRC('v4/admin-cond.js'), S = SRC('sql/2026-12-06-admin-conditions.sql');
  assert.match(A, /cl\.rest\('rpc\/admin_conditions'/); assert.match(A, /EVERY=5\*MIN/); assert.match(A, /W\.chart\(Object\.assign\(\{\},b,\{id:'adm-'\+b\.u\+'-'\+b\.id,trip:null\}\),slot,\{events:ev\}\)/);
  assert.match(S, /if not public\.is_app_admin\(\) then raise exception 'not admin' using errcode = '42501'/); assert.match(S, /security definer/); assert.match(S, /revoke all on function public\.admin_conditions\(date\) from public, anon;/);
  assert.ok(!/insert|update |delete from/i.test(S.replace(/--.*$/gm, '')), 'read-only');
  assert.ok(fs.existsSync(path.join(ROOT, 'sql/2026-12-06-admin-conditions-rollback.sql')));
  assert.match(SRC('bitewx.js'), /chart:fullChart\};/); assert.match(SRC('bitewx.js'), /var ev=opts&&opts\.events\?opts\.events:tripEvents\(b\)/);
  assert.match(SRC('v4/profile-view.js'), /T\('Συνθήκες ψαριών \(όλοι οι testers\)','Catch conditions \(all testers\)'\)/);
  assert.match(SRC('tests/sql/run.sh'), /admin-conditions\.test\.sql/);
});
test('What’s new 1.14.155 ΕΛ/EN; version; service worker (lazy file cached)', () => {
  const Hh = SRC('v4/help.js'); assert.match(Hh, /\['1\.14\.155',\[T\('Διαχειριστής: Προφίλ › Διαχείριση › «Συνθήκες ψαριών \(όλοι οι testers\)»/); assert.match(Hh, /Catch conditions \(all testers\)/);
  const v = SRC('version.js').match(/ALKYON_VERSION='([\d.]+)'/)[1]; assert.ok(atLeast(v, '1.14.155'), v); assert.ok(SRC('v4/sw.js').includes("'alkyon4-" + v + "'")); assert.ok(SRC('v4/sw.js').includes("'admin-cond.js'"));
});
