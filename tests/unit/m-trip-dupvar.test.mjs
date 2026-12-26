// m-troll-mob (26/12/2026, ⚠ ασφάλεια): στο trip.js δύο «var endEl» στο ίδιο scope έσβηναν την ένδειξη «Η επιστροφή δεν επιβεβαιώθηκε». Κανένα όνομα δεν δηλώνεται δύο φορές.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { ROOT } from './harness.mjs';
export function dups(src) { const c = {}, add = n => { if (n) c[n] = (c[n] || 0) + 1; };
  for (const l of src.split('\n')) { const f = l.match(/^function\s+([\w$]+)/); if (f) { add(f[1]); continue; } const m = l.match(/^var\s+(.*)/); if (!m) continue;
    let d = 0, cur = '', q = null; const parts = [];
    for (let i = 0; i < m[1].length; i++) { const ch = m[1][i]; if (q) { if (ch === '\\') i++; else if (ch === q) q = null; continue; } if ('\'"`'.includes(ch)) { q = ch; continue; }
      if ('([{'.includes(ch)) d++; if (')]}'.includes(ch)) d--; if (!d && ch === ',') { parts.push(cur); cur = ''; continue; } if (!d && ch === ';') break; cur += ch; }
    parts.push(cur); parts.forEach(x => add((x.trim().match(/^[\w$]+/) || [])[0])); }
  return Object.keys(c).filter(k => c[k] > 1); }
test('ο έλεγχος πιάνει διπλή δήλωση', () => { assert.deepEqual(dups('var a=1, endEl=null;\nvar endEl=null, t=0;\nfunction x(){}'), ['endEl']); });
for (const f of ['trip.js', 'troll.js', 'map-view.js']) test(f + ': κανένα όνομα δύο φορές στην κορυφή', () => { assert.deepEqual(dups(fs.readFileSync(path.join(ROOT, 'v4', f), 'utf8')), []); });
