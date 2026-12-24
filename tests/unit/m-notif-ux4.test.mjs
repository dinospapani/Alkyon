// m-notif-ux4 (Dinos 23/12/2026 «Ό,τι προτείνεις», 22:18 «Ναι»): οι 4 ρυθμίσεις εξόδου φεύγουν από τις Ειδοποιήσεις
// και ζουν σε ένα φύλλο «Ρυθμίσεις εξόδου» (Προφίλ › Ρυθμίσεις › Ψάρεμα + σύνδεσμος κάτω στις Ειδοποιήσεις).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const av = fs.readFileSync(new URL('../../v4/alerts-view.js', import.meta.url), 'utf8');
const pv = fs.readFileSync(new URL('../../v4/profile-view.js', import.meta.url), 'utf8');
const css = fs.readFileSync(new URL('../../v4/app.css', import.meta.url), 'utf8');
const tc = av.slice(av.indexOf('function tripCards(){'), av.indexOf('function goodCard(n){'));
const draw = av.slice(av.indexOf('function draw(){'), av.indexOf('function loadHist(){'));

test('ux4: ένα σημείο χτίζει τις 4 κάρτες, με τα ίδια κλειδιά αποθήκευσης όπως πριν', () => {
  assert.ok(tc.length > 500);
  for (const k of ['B.autoStart.set(as.checked)', 'B.prefetchRow()', 'B.tripNotif.set(ev.target.checked)', 'B.driftAsk.set(ev.target.checked)']) assert.ok(tc.includes(k), k);
  assert.match(tc, /return \[CK\.auto,CK\.pre,CK\.watch,CK\.spots\]\.filter\(Boolean\); \}/);
  for (const k of ['B.autoStart.set', 'B.prefetchRow', 'B.tripNotif.set', 'B.driftAsk.set']) assert.ok(!draw.includes(k), 'η σελίδα Ειδοποιήσεων δεν τις χτίζει πια: ' + k);
});

test('ux4: φύλλο «Ρυθμίσεις εξόδου», ίδιο από Προφίλ και Ειδοποιήσεις· η γραμμή κατάστασης λέει τι είναι ανοιχτό', () => {
  assert.match(tc, /B\.tripSetSheet=function\(done\)\{[^\n]*B\.sheet\(\{title:T\('Ρυθμίσεις εξόδου','Trip settings'\)[^\n]*onclose:done\|\|null\}\); \};/);
  assert.match(tc, /B\.tripSetSum=tripSum;/);
  assert.match(tc, /T\('Ανοιχτά: ','On: '\)\+on\.join\(' · '\)/);
  assert.match(tc, /T\('Όλα κλειστά','All off'\)/); assert.match(tc, /T\('Όλα ανοιχτά','All on'\)/);
  const as = fs.readFileSync(new URL('../../v4/autostart.js', import.meta.url), 'utf8'); assert.ok(as.includes('Προφίλ › Ρυθμίσεις › Ρυθμίσεις εξόδου'), 'το μήνυμα «δεν θα ρωτάει» δείχνει τη νέα θέση');
  assert.match(draw, /button',\{class:'li altrip',type:'button',onclick:function\(\)\{ B\.tripSetSheet\(function\(\)\{ tsS\.textContent=tripSum\(\); \}\); \}\}/);
  assert.match(pv, /B\.tripSetSheet\?row\('flag',T\('Ρυθμίσεις εξόδου','Trip settings'\),B\.tripSetSum\?B\.tripSetSum\(\):''/);
  assert.ok(pv.indexOf("B.tripSetSheet?row('flag'") > pv.indexOf("page.append(group(T('Ψάρεμα','Fishing'),[") && pv.indexOf("B.tripSetSheet?row('flag'") < pv.indexOf("page.append(group(T('Ασφάλεια','Safety'),["), 'μέσα στην ομάδα «Ψάρεμα»');
});

test('ux4: εμφάνιση φύλλου και κανόνας λέξεων', () => {
  assert.doesNotMatch(tc, /h\('h2',/, 'm-notif-ux5: μέσα στο φύλλο οι τίτλοι είναι h3 (ο τίτλος του φύλλου είναι h2)'); assert.doesNotMatch(av, /hTrip/);
  assert.match(css, /\.tripset>section\.card\+section\.card\{[^}]*border-top:1px solid var\(--line\)!important\}/);
  assert.match(css, /button\.li\.altrip\{/);
  assert.doesNotMatch(tc, /ασφαλ[έή]ς|\bsafe\b/i);
});
