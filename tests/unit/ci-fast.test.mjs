/* ci-fast (6/12/2026, παρτίδα 1.14.143 σημείο 8, μόνο tests): το μεγάλο μπλοκ «1.14.88 / 1.14.118 ραντάρ» (~606″, μία ενότητα) χωρίστηκε σε
   μικρότερες ενότητες για να μοιράζεται στα 4 κομμάτια του CI· μερικές σταθερές αναμονές έγιναν αναμονή σε συνθήκη (poll, ίδιο ανώτατο όριο)·
   το WebSocket του Signal K έχει χρονικό όριο 10″. Ίδιοι έλεγχοι: κανένα check δεν αφαιρέθηκε. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const R = fs.readFileSync(path.join(ROOT, 'tests/run.py'), 'utf8');
test('ci-fast: poll() waits on a condition with the same upper limit and returns the last value', () => {
  assert.match(R, /def poll\(pg, _pexpr, _pok, _pms, _pevery=200, _parg=None\):/);
  assert.match(R, /if _pdone or \(time\.time\(\)-_pt0\)\*1000>=_pms: return _pr/);
});
test('ci-fast: the radar block is split into parts (each part starts after a c.close())', () => {
  const parts = R.match(/^    print\('# 1\.14\.88\+ μέρος \d\d: /gm) || [];
  assert.ok(parts.length >= 40, String(parts.length));
});
test('ci-fast: Signal K waits up to 10″ for «live» (no fixed 4″)', () => {
  const i = R.indexOf("print('# 1.10.12: βυθόμετρο"), blk = R.slice(i, i + 3000);
  assert.match(blk, /r=poll\(pg,"\(\)=>\{const s=AK\.sounder\.state\(\);/); assert.match(blk, /bool\(sub\),10000\)/);
});
test('ci-fast: no check removed (644 check( calls on main 5cb0b4f) and every replaced wait keeps its check', () => {
  assert.ok((R.match(/check\(/g) || []).length >= 644);
  for (const k of ["check('ραντάρ ΤΜ: εικόνα %d′", "check('έκθεση ακτής με χάρτη, σειρά σημασίας στη σελίδα (1.9.30)'", "check('Πού είναι ήρεμα τώρα (1.9.34)'", "check('Βυθόμετρο: Signal K ζωντανά"])
    assert.ok(R.includes(k), k);
});
