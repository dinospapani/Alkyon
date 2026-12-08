// watch-parity 1.14.210 (Κ1.24, Dinos 8/12 20:57 «Ναι»)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const R = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
const W = 'android/wear/src/main/java/com/alkyonfishing/app/wear/';
test('Apple Watch: lite κάθε 60″, πίεση κάθε 2′ / αποστολή 15′ + στο τέλος, λογαριασμός', () => {
  const c = R('ios/App/AlkyonWatch/Core.swift'), e = R('ios/App/AlkyonWatch/Engine.swift'), m = R('ios/App/AlkyonWatch/Menus.swift');
  assert.match(c, /static func lite\(\) async -> JO\?/); assert.match(c, /"lite": "1", "dev": "applewatch"/);
  assert.match(c, /"kind": "baro", "pts": pts/);
  assert.match(e, /nowS\(\) - liteAt >= 60/); assert.match(e, /now - baroAt >= 120/); assert.match(e, /now - baroSentAt >= 900/);
  assert.match(e, /func tripEnd\(_ save: Bool\) \{\n        baroTick\(true\)/);
  assert.match(e, /liteSync\(\); baroTick\(false\)/);
  assert.match(m, /L\.t\("AcctUa", ua\)/);
});
test('Wear OS: ίδια λογική', () => {
  const c = R(W + 'Core.kt'), e = R(W + 'Engine.kt'), m = R(W + 'ui/Menus.kt');
  assert.match(c, /fun lite\(\): JSONObject\?/); assert.match(c, /"dev" to "wearos"/); assert.match(c, /put\("kind", "baro"\)/);
  assert.match(e, /nowS\(\) - liteAt < 60/); assert.match(e, /now - baroAt >= 120/); assert.match(e, /now - baroSentAt >= 900/);
  assert.match(e, /fun tripEnd\(save: Boolean\) \{\n        baroTick\(true\)/);
  assert.match(m, /L\.t\("AcctUa", P\.s\("ua"\)\)/);
});
test('κείμενα ΕΛ/EN και «Τι νέο»', () => {
  for (const f of ['ios/App/AlkyonShared/Strings.swift', W + 'S.kt']) { const s = R(f); assert.match(s, /AcctUa.*Account · /); assert.match(s, /AcctUa.*Λογαριασμός · /); }
  const hp = R('v4/help.js'), i = hp.indexOf("['1.14.210'"); assert.ok(i > 0); assert.match(hp.slice(i, i + 900), /Wear OS like Garmin/);
});
