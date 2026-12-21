// m-crash-dsym (21/12/2026, Dinos «Ναι»): Sentry ALKYON-APP-1 «App Hang Fully Blocked» = ψευδής συναγερμός· dSYM στο Sentry από το ios.yml.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const AD = SRC('ios/App/App/AppDelegate.swift'), Y = SRC('.github/workflows/ios.yml');

test('iPhone: το Sentry ξεκινά με enableAppHangTracking = false, μέσα στο SentrySDK.start', () => {
  const blk = AD.slice(AD.indexOf('SentrySDK.start'), AD.indexOf('o.beforeSend'));
  assert.match(blk, /o\.enableAppHangTracking = false/);
  assert.match(blk, /o\.sendDefaultPii = false/);
});
test('ios.yml: βήμα «dSYM στο Sentry» μετά το Archive και πριν από το TestFlight, που δεν ρίχνει ποτέ το build', () => {
  const a = Y.indexOf('- name: Archive'), d = Y.indexOf('- name: dSYM στο Sentry'), t = Y.indexOf('- name: Ανέβασμα στο App Store Connect');
  assert.ok(a > 0 && d > a && t > d);
  const step = Y.slice(d, t);
  assert.match(step, /continue-on-error: true/);
  assert.match(step, /if \[ -z "\$SENTRY_AUTH_TOKEN" \]; then .*exit 0; fi/);
  assert.match(step, /--url https:\/\/de\.sentry\.io debug-files upload --org alkyon --project alkyon-app/);
  assert.match(step, /SENTRY_CLI_VERSION: \d+\.\d+\.\d+/, 'καρφωμένη έκδοση, όχι latest');
});
test('το token του Sentry έρχεται μόνο από secret και δεν τυπώνεται', () => {
  assert.match(Y, /SENTRY_AUTH_TOKEN: \$\{\{ secrets\.SENTRY_AUTH_TOKEN \}\}/);
  assert.doesNotMatch(Y, /echo[^\n]*\$\{?SENTRY_AUTH_TOKEN/);
  assert.doesNotMatch(Y, /--auth-token/);
  assert.doesNotMatch(Y + AD, /sntrys_[A-Za-z0-9]/);
});
