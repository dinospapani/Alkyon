/* m-wke-closed (Μ12.34, 25/12/2026): το μήνυμα της Πέμπτης «Το Σαββατοκύριακό σου» όταν ο στόχος είναι κλειστός ή απαγορεύεται. */
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { wkeClosed } from '../../safety-job.mjs';
const R = p => fs.readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const g = {}; for (const f of ['score-config.js', 'score-config2.js', 'score-core.js', 'forecast.js']) new Function('self', R(f))(g); /* όπως το Edge Function (build_edge.py) */
const AC = g.AlkClosed, DOL = { n: 'Κυνηγός', l: 'Coryphaena hippurus' }, SWO = { n: 'Ξιφίας', l: 'Xiphias gladius' }, SAR = { n: 'Σαργός', l: 'Diplodus sargus' };
const LIM = { lat: 34.65, lon: 33.05 }, PAF = { lat: 34.75, lon: 32.4 }, thu = (y, m, d) => new Date(y, m - 1, d, 19, 0, 0);

test('Κυνηγός, Πέμπτη 31/12/2026 → Σάββατο 2/1 και Κυριακή 3/1/2027 κλειστός σε όλα τα σημεία → «season»', () => {
  assert.equal(wkeClosed(AC, [{ ...LIM, sp: DOL }, { ...PAF }], thu(2026, 12, 31)), 'season'); });
test('Κυνηγός, Πέμπτη 13/8/2026 → Σάββατο 15/8 ανοιχτός → null (μένει το παλιό κείμενο)· Πέμπτη 6/8 → κλειστός', () => {
  assert.equal(wkeClosed(AC, [{ ...LIM, sp: DOL }], thu(2026, 8, 13)), null); assert.equal(wkeClosed(AC, [{ ...LIM, sp: DOL }], thu(2026, 8, 6)), 'season'); });
test('Ξιφίας στη Λεμεσό → «ban»· Σαργός → null', () => {
  assert.equal(wkeClosed(AC, [{ ...LIM, sp: SWO }], thu(2026, 12, 31)), 'ban'); assert.equal(wkeClosed(AC, [{ ...LIM, sp: SAR }], thu(2026, 12, 31)), null); });
test('ένα σημείο έξω από Κύπρο / Ελλάδα (χωρίς κανόνα) → null· χωρίς στόχο, χωρίς σημεία, χωρίς AlkClosed → null, ποτέ σφάλμα', () => {
  assert.equal(wkeClosed(AC, [{ ...LIM, sp: DOL }, { lat: 43.3, lon: 5.3 }], thu(2026, 12, 31)), null);
  assert.equal(wkeClosed(AC, [{ ...LIM }], thu(2026, 12, 31)), null); assert.equal(wkeClosed(AC, [], thu(2026, 12, 31)), null); assert.equal(wkeClosed(AC, null, thu(2026, 12, 31)), null);
  assert.equal(wkeClosed(null, [{ ...LIM, sp: DOL }], thu(2026, 12, 31)), null); assert.equal(wkeClosed({ kind() { throw new Error('x'); } }, [{ ...LIM, sp: DOL }], thu(2026, 12, 31)), null);
  assert.equal(wkeClosed(AC, [{ sp: DOL }], thu(2026, 12, 31)), null); });
test('ανενεργό σημείο (watch:false) στο εξωτερικό δεν ακυρώνει τον κανόνα· lat κενό δεν μετρά· Σάββατο 14/8 κλειστό με Κυριακή 15/8 ανοιχτή → null', () => {
  assert.equal(wkeClosed(AC, [{ ...LIM, sp: DOL }, { lat: 43.3, lon: 5.3, watch: false }], thu(2026, 12, 31)), 'season'); assert.equal(wkeClosed(AC, [{ ...LIM, sp: DOL }, { lat: '', lon: '' }], thu(2026, 12, 31)), 'season');
  assert.equal(wkeClosed(AC, [{ ...LIM, sp: DOL }], thu(2027, 8, 12)), null); });
test('το κείμενο: «Το είδος που διάλεξες» (όχι «ο στόχος σου»)· λέξεις όπως στην υπόλοιπη εφαρμογή· χωρίς «δεν βγαίνει καλή μέρα» (θα έδειχνε τον καιρό)· 2027: «δεν έχει επιβεβαιωθεί»· πρώτη φορά και μετά μία τον μήνα· με «μόνο Καλή θάλασσα» τίποτα δεν αλλάζει· τα παράγωγα συμφωνούν', () => {
  const s = R('safety-job.mjs'); assert.match(s, /const ck = \(g \|\| res\.gdm === 'sea'\) \? null : wkeClosed\(/); assert.match(s, /const ckSay = !!ck && !res\.notified\[ckKey\];/); assert.match(s, /if \(body\) \{ if \(ckSay\) res\.notified\[ckKey\] = 1;/);
  assert.match(s, /Το είδος που διάλεξες είναι κλειστό για ερασιτέχνες αυτή την περίοδο\./); assert.match(s, /The species you chose is closed to recreational fishing at this time\./);
  assert.match(s, /Το είδος που διάλεξες απαγορεύεται για ερασιτέχνες στα σημεία σου\./); assert.match(s, /not allowed for recreational fishing at your spots\./); assert.match(s, /Διάλεξε άλλο είδος στην Πρόγνωση για να βλέπεις καλές μέρες\./);
  assert.match(s, /unconf = ck === 'season' && sat\.getFullYear\(\) > WKE_RULE_YEAR/); assert.match(s, /δεν έχει επιβεβαιωθεί· το ' \+ WKE_RULE_YEAR \+ ' ήταν κλειστό για ερασιτέχνες αυτή την περίοδο\. Να μην κρατηθεί\./); assert.match(s, /rule is not confirmed yet; in ' \+ WKE_RULE_YEAR \+ ' it was closed to recreational fishing at this time of year\. Better not to keep it\./); /* 2027: πρώτα «δεν έχει επιβεβαιωθεί», και «Να μην κρατηθεί» όπως στη φόρμα «Νέο ψάρι» */ assert.match(s, /Θάλασσα μέσα στα όριά σου: /);
  assert.ok(!/Ο στόχος σου είναι κλειστός|Your target is closed|δεν βγαίνει καλή μέρα ψαρέματος|Για άλλα είδη/.test(s));
  /* το κλειδί «είπα ήδη αυτόν τον μήνα» τελειώνει σε ημερομηνία (τέλος μήνα), ώστε να το καθαρίζει ο υπάρχων κανόνας του forecast.js (k.split(':').pop() < σήμερα) */
  assert.match(s, /const ckKey = 'wkc:' \+ [^;]+ \+ ':' \+ mEnd\.getFullYear\(\) \+ '-' \+ pad\(mEnd\.getMonth\(\) \+ 1\) \+ '-' \+ pad\(mEnd\.getDate\(\)\);/); assert.match(R('forecast.js'), /if\(k\.split\(':'\)\.pop\(\)<today\) delete notified\[k\];/);
  assert.match(R('quick-processor-index.ts'), /export function wkeClosed\(/); const n = R('v4/notif-i18n.js'); assert.match(n, /Το είδος που διάλεξες είναι κλειστό για ερασιτέχνες αυτή την περίοδο\./); assert.match(n, /The species you chose is closed to recreational fishing at this time\./); });
