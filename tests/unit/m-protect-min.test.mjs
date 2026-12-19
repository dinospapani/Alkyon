// m-protect-min (Dinos 19/12/2026 07:30 «πάμε για 1-3», 13:18 δικαιούχος): LICENSE «All rights reserved» και minify (terser) στα Android/iOS builds.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('LICENSE: Copyright Constantinos Papanikolaou, All rights reserved, καμία άδεια χρήσης', () => {
  const l = R('LICENSE');
  assert.match(l, /Copyright \(c\) 2026 Constantinos Papanikolaou\. All rights reserved\./);
  assert.match(l, /No licence is granted/);
  assert.ok(!/MIT|Apache|GPL|permission is hereby granted/i.test(l));
});
for (const [f, plat] of [['.github/workflows/android.yml', 'android'], ['.github/workflows/ios.yml', 'ios']]) {
  test(f + ': minify (terser 5.51.4) ΜΕΤΑ το build-web --native και ΠΡΙΝ το cap sync, με έλεγχο σύνταξης, σχολίων και source maps', () => {
    const s = R(f), b = s.indexOf('node tools/build-web.mjs www --native'), m = s.indexOf('node tools/minify-web.mjs www'), c = s.indexOf('npx cap sync ' + plat);
    assert.ok(b > 0 && m > b && c > m, [b, m, c].join());
    assert.match(s, /npm i --no-save --no-audit --no-fund terser@5\.51\.4/);
    assert.match(s, /find www -name '\*\.js' -print0 \| xargs -0 -n1 node --check/);
    assert.match(s, /σχόλια έμειναν στο www/); assert.match(s, /source maps στο www/);
    assert.equal(s.split('npx cap sync ' + plat).length - 1, 1, 'ένα cap sync');
  });
}
test('minify-web.mjs: ίδιο με το web (sw.js/version.js ανέγγιχτα, ονόματα πάνω επιπέδου ίδια, χωρίς σχόλια)', () => {
  const s = R('tools/minify-web.mjs');
  assert.match(s, /new Set\(\['sw\.js', 'version\.js'\]\)/); assert.match(s, /mangle: \{ toplevel: false \}/); assert.match(s, /comments: false/); assert.ok(!/sourceMap/.test(s));
});
