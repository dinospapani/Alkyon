/* s2-all (6/12/2026, 1.14.166, Dinos 17:26 «(β)»): κύμα από όλους τους testers (s2_cells) + συγχώνευση με το κινητό. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const fn = (s, name) => { const i = s.indexOf('function ' + name + '('); assert.ok(i >= 0, name); let d = 0; for (let k = s.indexOf('{', i); k < s.length; k++) { if (s[k] === '{') d++; else if (s[k] === '}' && --d === 0) return s.slice(i, k + 1) + '\n'; } };
test('mergeTune: per cell the one with more measurements wins; own tuning kept where the community has nothing', () => {
  const m = new Function(fn(SRC('v4/pdyn.js'), 'mergeTune') + '; return mergeTune;')();
  const own = { '34|33': { n: 8, amp: 0.8, pk: 9.6, ok: 1 }, '35|33': { n: 20, amp: 0.7, pk: 9.8, ok: 1 }, '36|22': { n: 7, ok: 0, amp: null } };
  const comm = { '34|33': { n: 40, amp: 0.66, pk: 9.9, ok: 1, comm: 1 }, '35|33': { n: 12, amp: 0.6, pk: 10, ok: 1, comm: 1 }, '36|22': { n: 9, amp: 0.7, pk: 10.1, ok: 1, comm: 1 } };
  const r = m(own, comm); assert.equal(r['34|33'].comm, 1); assert.equal(r['35|33'].n, 20); assert.equal(r['36|22'].comm, 1, 'own outside limits → community');
  assert.deepEqual(m(null, null), {}); assert.equal(m(own, {})['34|33'].n, 8);
});
test('app reads s2_cells once a day (publishable key, ≥ 3 testers, ≥ 6), offline/missing table → own only', () => {
  const S = SRC('v4/pdyn.js'); assert.match(S, /SUPA_\+'\/rest\/v1\/s2_cells\?select=cell,n,users,amp,pk,base'/); assert.match(S, /if\(x&&x\.cell&&x\.n>=TMIN&&x\.users>=3\)/);
  assert.match(S, /if\(o&&Date\.now\(\)-o\.t<DAY\) return Promise\.resolve\(o\.c\);/); assert.match(S, /\.catch\(function\(\)\{ return o\?o\.c:\{\}; \}\)/);
});
test('admin page: compute per cell with distinct testers, publish only ok cells with ≥ 3 testers; message when SQL is missing', () => {
  const A = SRC('v4/admin-cond.js'); assert.match(A, /rpc\('admin_s2_series'\)/); assert.match(A, /pub=cs\.filter\(function\(x\)\{ return x\.ok&&x\.users>=3&&x\.n>=6; \}\)/);
  assert.match(A, /rpc\('admin_s2_publish',\{p_cells:/); assert.match(A, /χρειάζεται η ενημέρωση της βάσης «s2-cells»/); assert.ok(!/\.sql/.test(A.replace(/\/\*[\s\S]*?\*\//g, '')));
});
test('SQL: admin-only series/publish, public read-only cells, ≥ 3 testers enforced; rollback', () => {
  const Q = SRC('sql/2026-12-06-s2-cells.sql'); assert.match(Q, /users int not null check \(users >= 3\)/); assert.match(Q, /if not public\.is_app_admin\(\) then raise exception 'not admin' using errcode = '42501'/);
  assert.match(Q, /revoke insert, update, delete on public\.s2_cells from anon, authenticated;/); assert.match(Q, /delete from public\.s2_cells where true;/);
  assert.match(SRC('sql/2026-12-06-s2-cells-rollback.sql'), /drop table if exists public\.s2_cells;/); assert.match(SRC('tests/sql/run.sh'), /s2-cells\.test\.sql/);
});
test('What’s new 1.14.166 + version', () => {
  assert.match(SRC('v4/help.js'), /\['1\.14\.166',\[T\('Πίεση: το καθημερινό κύμα κουρδίζεται πλέον και από τις μετρήσεις όλων/);
  const v = SRC('version.js').match(/ALKYON_VERSION='([\d.]+)'/)[1]; assert.ok(SRC('v4/sw.js').includes("'alkyon4-" + v + "'"));
});
