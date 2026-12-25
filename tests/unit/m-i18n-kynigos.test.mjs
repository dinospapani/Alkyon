/* m-i18n-kynigos (Μ13.11, 25/12/2026): το «Κυνηγός» στα αγγλικά έβγαινε “Little tunny” (άλλο είδος: Καρβούνι, Euthynnus alletteratus). Ο Κυνηγός είναι Coryphaena hippurus. */
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const R=p=>fs.readFileSync(new URL('../../'+p,import.meta.url),'utf8');
test('«Κυνηγός» → “Mahi-mahi”, όπως γράφουν ήδη τα κείμενα κλειστής περιόδου· το «Καρβούνι» μένει Little tunny στα είδη', ()=>{ const s=R('i18n-en.js');
  assert.match(s,/"Κυνηγός":"Mahi-mahi"/); assert.ok(!/"Κυνηγός":"Little tunny"/.test(s));
  assert.match(R('species.js'),/\["Καρβούνι","Little tunny","Euthynnus alletteratus"\]/); assert.match(R('species.js'),/\["Κυνηγός","Common dolphinfish","Coryphaena hippurus"\]/);
  assert.match(R('v4/trip.js'),/'Mahi-mahi: closed to recreational fishing/); });
