/* m-crash (Dinos 15/12/2026 21:54 «Ναι»): αναφορές καταρρεύσεων με Sentry (ΕΕ), ανοιχτές από προεπιλογή, διακόπτης στο Προφίλ,
   χωρίς IP / χρήστη / θέση / στιγμιότυπα / sessions. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const DSN = 'https://b6e86fda951696a71b1caa73cf991edf@o4512606667997184.ingest.de.sentry.io/4512607181733968';

test('Android: Sentry μόνο από τον κώδικα, πριν από το super.onCreate, με τον διακόπτη (προεπιλογή ανοιχτό) και χωρίς προσωπικά', () => {
  const p = R('android/app/src/main/java/com/alkyonfishing/app/AlkCrashPlugin.java');
  assert.ok(p.includes(DSN)); assert.match(p, /ingest\.de\.sentry\.io/);
  assert.match(p, /getBoolean\(KEY, true\)/);
  for (const x of ['setSendDefaultPii(false)', 'setAttachScreenshot(false)', 'setAttachViewHierarchy(false)', 'setEnableAutoSessionTracking(false)', 'setEnableUserInteractionBreadcrumbs(false)', 'e.setUser(null)', 'e.setServerName(null)', 'Sentry.close()'])
    assert.ok(p.includes(x), x);
  assert.match(R('android/app/src/main/java/com/alkyonfishing/app/MainActivity.java'), /AlkCrashPlugin\.start\(getApplicationContext\(\)\);[^\n]*\n\s*registerPlugin\(AlkCrashPlugin\.class\);[\s\S]*super\.onCreate/);
  assert.match(R('android/app/src/main/AndroidManifest.xml'), /io\.sentry\.auto-init" android:value="false"/);
  assert.match(R('android/app/build.gradle'), /io\.sentry:sentry-android-core:8\.\d+\.\d+/);
});
test('iPhone: ίδιες ρυθμίσεις, πακέτο sentry-cocoa στο Xcode, καταχώρηση στο SceneDelegate', () => {
  const a = R('ios/App/App/AppDelegate.swift');
  assert.match(a, /import Sentry/); assert.match(a, /AlkCrashPlugin\.start\(\)/); assert.ok(a.includes(DSN));
  for (const x of ['sendDefaultPii = false', 'attachScreenshot = false', 'attachViewHierarchy = false', 'enableAutoSessionTracking = false', 'e.user = nil', 'SentrySDK.close()', '?? true'])
    assert.ok(a.includes(x), x);
  assert.match(R('ios/App/App/SceneDelegate.swift'), /registerPluginInstance\(AlkCrashPlugin\(\)\)/);
  const x = R('ios/App/App.xcodeproj/project.pbxproj');
  assert.match(x, /repositoryURL = "https:\/\/github\.com\/getsentry\/sentry-cocoa";/);
  assert.equal((x.match(/A1C0FFEE00000000000C0001 \/\* Sentry \*\//g) || []).length, 3);
  assert.equal((x.match(/A1C0FFEE00000000000C0002 \/\* Sentry in Frameworks \*\//g) || []).length, 2);
});
test('εφαρμογή: διακόπτης «Αναφορές καταρρεύσεων» μόνο στο native· privacy ΕΛ/EN', () => {
  assert.match(R('native.js'), /crash:reg\('AlkCrash'\)/);
  const v = R('v4/profile-view.js');
  assert.match(v, /\(window\.AKN&&window\.AKN\.crash\)\?crashRow\(\):null/);
  assert.match(v, /T\('Αναφορές όταν η εφαρμογή κλείνει μόνη της','Reports when the app closes by itself'\)/); /* m-profile-acc: δηλωμένη αλλαγή κειμένου */
  const p = R('privacy.html');
  assert.match(p, /id="crash-reports"[\s\S]*Sentry[\s\S]*EU \(Frankfurt, Germany\)[\s\S]*does not contain your IP address/);
  assert.match(p, /id="el-crash"[\s\S]*Sentry[\s\S]*ΕΕ \(Φρανκφούρτη, Γερμανία\)[\s\S]*90 μέρες/);
});
