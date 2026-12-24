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
test('το κείμενο: λέει «κλειστός» / «απαγορεύεται» και «Άλλαξε στόχο», όχι «καμία μέρα δεν φτάνει τον στόχο σου»· με καλή μέρα ψαρέματος δεν αλλάζει τίποτα· τα παράγωγα συμφωνούν', () => {
  const s = R('safety-job.mjs'); assert.match(s, /const ck = g \? null : wkeClosed\(/); assert.match(s, /Ο στόχος σου είναι κλειστός για ερασιτέχνες αυτό το Σαββατοκύριακο/); assert.match(s, /Your target is closed to recreational fishing this weekend/);
  assert.match(s, /Ο στόχος σου απαγορεύεται στην ερασιτεχνική αλιεία/); assert.match(s, /Άλλαξε στόχο στην Πρόγνωση/); assert.match(s, /globalThis\.AlkClosed = g\.AlkClosed/);
  assert.match(R('quick-processor-index.ts'), /export function wkeClosed\(/); });
