/* 4/12/2026 · screens-look: εικόνες ειδών, εικονίδια Προφίλ, ουρανός/φεγγάρι στην Πρόγνωση */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const R = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
test('κάθε είδος της λίστας έχει εικόνα και υπάρχει στο SPECIES_DB', () => {
  const lv = R('v4/log-view.js'), keys = JSON.parse(/var SPK=(\[[^\]]*\])/.exec(lv)[1].replace(/'/g, '"'));
  const ctx = { window: {} }; vm.runInNewContext(R('species.js'), ctx);
  for (const k of keys) { assert.ok(fs.existsSync(path.join(ROOT, 'img/sp', k + '.webp')), k); assert.ok(ctx.window.SPECIES_DB.some((r) => r[2] && r[2].toLowerCase().replace(/ /g, '-') === k), 'όχι στο SPECIES_DB: ' + k); }
  assert.equal(keys.length, fs.readdirSync(path.join(ROOT, 'img/sp')).length, 'εικόνα χωρίς είδος στη λίστα');
});
test('εικονίδια Προφίλ και ουρανού υπάρχουν', () => {
  for (const m of R('v4/profile-view.js').match(/'\.\.\/img\/ui\/[a-z]+\.webp'/g)) assert.ok(fs.existsSync(path.join(ROOT, m.slice(4, -1))), m);
  for (const n of ['sun', 'moon', 'cloud', 'overcast', 'fog', 'rain', 'storm']) assert.ok(fs.existsSync(path.join(ROOT, 'img/ui', n + '.webp')), n);
});
