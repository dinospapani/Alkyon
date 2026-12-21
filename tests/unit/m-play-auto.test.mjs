// m-play-auto (21/12/2026, Dinos «Ναι με αυτούς τους όρους»): αυτόματο ανέβασμα στο Play μόνο σε Internal + Wear, ποτέ Production,
// μόνο από το main, με φρένο έκδοσης και σημειώσεις από το «Τι νέο». + m-crash-dsym Γ: χάρτης R8 στο Sentry.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
import { notesFor } from '../../tools/play-notes.mjs';
const Y = fs.readFileSync(path.join(ROOT, '.github/workflows/android.yml'), 'utf8');
const ups = Y.split('\n      - name: ').filter(s => /r0adkll\/upload-google-play/.test(s));

test('δύο μόνο βήματα ανεβάσματος: internal και wear:internal — καμία λέξη production / alpha / beta ως track', () => {
  assert.equal(ups.length, 2);
  assert.deepEqual(ups.map(s => s.match(/\n\s+track: (\S+)/)[1]), ['internal', 'wear:internal']);
  assert.doesNotMatch(Y, /track:\s*(production|alpha|beta|\$\{\{)/);
  assert.match(Y, /options: \[internal, none\]/);
});
test('ανεβαίνει μόνο από το main, μόνο με track internal, μόνο αφού περάσει το φρένο και ο έλεγχος κορυφής', () => {
  for (const s of ups) assert.match(s, /if: steps\.tip\.outputs\.ok == '1'/);
  const tip = Y.split('\n      - name: ').find(s => s.startsWith('Είναι ακόμη η κορυφή του main;'));
  assert.match(tip, /steps\.brake\.outputs\.ok == '1' && env\.PLAY_JSON != '' && inputs\.track == 'internal' && github\.ref == 'refs\/heads\/main'/);
  assert.match(tip, /\[ "\$T" = "\$GITHUB_SHA" \]/);
});
test('φρένο: έκδοση μέσα στα APK κινητού και ρολογιού = version.js, sw.js ίδιο, υπάρχει «Τι νέο»', () => {
  const b = Y.split('\n      - name: ').find(s => s.startsWith('Φρένο έκδοσης'));
  assert.match(b, /versionCode='\$CODE' versionName='\$V'/);
  assert.match(b, /versionCode='\$\(\(CODE\*10\+1\)\)' versionName='\$V'/);
  assert.match(b, /alkyon4-\$V'/);
  assert.match(b, /node tools\/play-notes\.mjs "\$V"/);
});
test('το JSON του service account έρχεται μόνο από secret και δεν τυπώνεται', () => {
  assert.doesNotMatch(Y, /echo[^\n]*PLAY_JSON/);
  assert.doesNotMatch(Y, /"private_key"/);
});
test('σημειώσεις Play από το «Τι νέο»: ΕΛ / EN, έως 500 χαρακτήρες, άγνωστη έκδοση → null', () => {
  const src = "var NEWS=[\n ['9.9.2',[T('Πρώτη γραμμή με \\'εισαγωγικά\\'.','First line with \\'quotes\\'.'),\n   T('Δεύτερη.','Second.')]],\n ['9.9.1',[T('" + 'α'.repeat(700) + "','" + 'a '.repeat(350) + "')]],\n];";
  assert.deepEqual(notesFor(src, '9.9.2'), { el: "Πρώτη γραμμή με 'εισαγωγικά'.\nΔεύτερη.", en: "First line with 'quotes'.\nSecond." });
  const long = notesFor(src, '9.9.1'); assert.ok([...long.el].length <= 500 && [...long.en].length <= 500 && long.en.endsWith('…'));
  assert.equal(notesFor(src, '9.9.0'), null);
  const real = notesFor(fs.readFileSync(path.join(ROOT, 'v4/help.js'), 'utf8'), fs.readFileSync(path.join(ROOT, 'version.js'), 'utf8').match(/'(\d+\.\d+\.\d+)'/)[1]);
  assert.ok(real && real.el && real.en && !/[α-ω]/i.test(real.en), 'η τρέχουσα έκδοση έχει «Τι νέο» και στις δύο γλώσσες');
});
test('χάρτης R8 στο Sentry: αναγνωριστικό στο manifest πριν από το χτίσιμο, ανέβασμα με το ίδιο, ποτέ δεν ρίχνει το build', () => {
  assert.ok(Y.indexOf('Αναγνωριστικό χάρτη R8') < Y.indexOf('Χτίσιμο (υπογεγραμμένο AAB + APK)'));
  const s = Y.split('\n      - name: ').find(x => x.startsWith('Χάρτης R8 στο Sentry'));
  assert.match(s, /continue-on-error: true/);
  assert.match(s, /upload-proguard --org alkyon --project alkyon-app --uuid "\$\{\{ steps\.pg\.outputs\.uuid \}\}"/);
  assert.doesNotMatch(Y, /--auth-token/);
});
