// m-fc-fix3 (1.14.305, Dinos 17/12 05:34 «Οκ»): 25 λάθη της Πρόγνωσης (claude/alkyon-m-fc-fix3-brief-2026-12-17.md)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const R = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const fn = (src, name) => { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name); let d = 0, j = src.indexOf('{', i); for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}') { d--; if (!d) break; } } return src.slice(i, j + 1); };
const F = R('v4/forecast-view.js'), M = R('v4/forecast-more.js'), A = R('v4/advise.js');

test('A1: το «Πότε και πού» έχει δικό του κλειδί (δεν γράφει στο alkyon-advsp)· όχι αποθηκευμένη πρόγνωση άλλου είδους', () => {
  assert.match(M, /B\.ls\.set\('alkyon-ww-sp',ss\.value\); rerender\(\);/);
  assert.doesNotMatch(M, /B\.ls\.set\('alkyon-advsp'/);
  assert.match(fn(F, 'load'), /if\(cache&&cache\.id===p\.id&&cache\.fc&&\(cache\.sp\|\|''\)===spk\)\{ st\.fc=cache\.fc;/);
});
test('A2: στη Σύνοψη δεν μπαίνει η εξήγηση του παλιού μοντέλου όταν υπάρχει το νέο (κλειδί καρτέλας sum)', () => {
  assert.match(F, /if\(new2&&k==='sum'&&\/hwhy2\/\.test\(s\)\) return;/);
});
test('A3: οι καλύτερες ώρες του «Πότε και πού» = Δείκτης (q.score)', () => {
  assert.match(A, /return \{hr:q\.hr,idx:q\.score!=null\?Math\.round\(q\.score\):/);
});
