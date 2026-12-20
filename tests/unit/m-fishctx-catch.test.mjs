// m-fishctx-catch (Dinos 20/12 06:00): «Ποτάμι» στο «Ψάρεμα» του ψαριού = prof 'lake' (Σ1) + water 'river'. Οι λέξεις μένουν «Βάρκα/Στεριά».
import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const bf = fs.readFileSync(path.join(ROOT, 'v4/bite-form.js'), 'utf8');
const FC = createRequire(import.meta.url)(path.join(ROOT, 'v4/fishctx.js'));
test('Σ1: το Ποτάμι γράφει prof lake, ποτέ prof river', () => {
  assert.match(bf, /prof=pfPrev=\(pfSel\.value==='river'\?'lake':pfSel\.value\)/);
  assert.match(bf, /rec\.prof=PFN\[prof\]\?prof:'boat'/); // PFN δεν έχει river → το prof μένει στις 4 τιμές
  assert.doesNotMatch(bf.match(/var PFN=\{[^}]*\}/)[0], /river/);
  assert.equal(FC.legacyProf('river', 'bank', 'rod'), 'lake');
  const r = FC.resolve({ prof: 'lake', water: 'river', env: 'fresh', ctxSource: 'user' });
  assert.equal(r.water, 'river'); assert.equal(r.env, 'fresh'); assert.equal(r.prof, 'lake'); assert.equal(r.ctxSource, 'user');
});
test('λέξεις όπως σήμερα: Βάρκα / Στεριά στο «Ψάρεμα»', () => {
  assert.match(bf, /boat:T\('Βάρκα','Boat'\),shore:T\('Στεριά','Shore'\)/);
  assert.match(bf, /river:T\('Ποτάμι','River'\)/);
});
test('stamp δεν αλλάζει το water river που διάλεξε ο χρήστης', () => {
  const rec = FC.stamp({ prof: 'lake', water: 'river', env: 'fresh', ctxSource: 'user' });
  assert.equal(rec.water, 'river'); assert.equal(rec.ctxSource, 'user'); assert.equal(rec.how, 'rod');
});
