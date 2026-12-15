/* m-dls-public (Dinos 15/12 17:17, «ναι και στα 2»): άδεια ΤΚΧ CC BY 4.0 (email 15/12) → τα δεδομένα ΤΚΧ για όλους,
   τοπωνύμια ανοιχτά από προεπιλογή, το λεκτικό του ΤΚΧ σε φύλλα / γωνία χάρτη / «Πηγές δεδομένων» / privacy, δήλωση των αλλαγών μας. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const EL = 'Πηγή: Τμήμα Κτηματολογίου και Χωρομετρίας, Κυπριακή Δημοκρατία. Διατίθεται με άδεια CC BY 4.0.';
const EN = 'Source: Department of Lands and Surveys, Republic of Cyprus. Licensed under CC BY 4.0.';

test('χωρίς πύλη testers: για όλους (στους αυτόματους ελέγχους μόνο με alkyon-dls-test)· η λίστα testers σβήστηκε', () => {
  const s = R('v4/dlsnames.js');
  assert.match(s, /function gate\(\)\{ var t=dTest\(\); okNow=t!=null\?t:true; return Promise\.resolve\(okNow\); \}/);
  assert.ok(!fs.existsSync(path.join(ROOT, 'v4/data/dls-testers.json')));
  assert.doesNotMatch(s, /dls-testers/);
});
test('τοπωνύμια ανοιχτά από προεπιλογή (μέχρι να τα κλείσει ο χρήστης)', () => {
  assert.match(R('v4/dlsnames.js'), /on=ls\.get\(KEY,true\)!==false/);
});
test('το λεκτικό του ΤΚΧ ακριβώς όπως το ζήτησαν, ΕΛ/EN, σε φύλλα, «Πηγές δεδομένων», privacy· γωνία χάρτη στην Κύπρο', () => {
  const s = R('v4/dlsnames.js');
  assert.ok(s.includes(`B.dlsAttr=function(){ return T('${EL}','${EN}'); };`));
  assert.match(s, /h\('p',\{class:'foot',text:B\.dlsAttr\(\)\}\)/);
  assert.match(R('v4/dlszones.js'), /text:B\.dlsAttr\(\)\+' '\+T\('Η πηγή είναι οδηγός· ισχύει το επίσημο κείμενο\.'/);
  assert.match(R('v4/profile-view.js'), /B\.dlsAttr\?B\.dlsAttr\(\):''/); assert.match(R('v4/profile-view.js'), /ProtectedSeas Navigator \(protectedseas\.net\), άδεια CC BY 4\.0/);
  const p = R('privacy.html'); assert.ok(p.includes(EL) && p.includes(EN));
  assert.match(s, /addAttribution\(ATTR\)/); assert.match(s, /inCy\(c\.lat,c\.lng\)/);
  assert.match(R('v4/map-view.js'), /T\('ΤΚΧ · CC BY 4\.0','DLS · CC BY 4\.0'\)/);
  for (const f of ['v4/dlsnames.js', 'v4/dlszones.js']) assert.doesNotMatch(R(f), /Δοκιμαστικό|Trial:/, f);
});
test('δήλωση αλλαγών (CC BY): πλέγμα από ισοβαθείς με τριγωνοποίηση, «ασφαλές» = ρηχότερο, απαγορεύσεις = οδηγός', () => {
  const s = R('v4/dlsnames.js'); assert.match(s, /τριγωνοποίηση/); assert.match(s, /ρηχότερο/); assert.match(s, /ισχύει το επίσημο κείμενο/);
});
