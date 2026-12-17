#!/usr/bin/env node
// m-sp-names (Dinos 17/12/2026 04:52): τα είδη του Οδηγού (CY100, λίστα Τμήματος Αλιείας) να βρίσκονται σε κάθε αναζήτηση ψαριού.
// Γεμίζει το species.js από το cy100.js:
//   - ελληνικό όνομα null → το όνομα του CY100
//   - άλλο όνομα → «Κύριο / Κυπριακό» (το όνομα που φαίνεται μένει το πρώτο)
// Αποφάσεις: πουθενά η λέξη «Κύπρος»· Tetrapturus belone = «Αγριόψαρο / Ζαργάνα» (το σκέτο «Ζαργάνα» μένει Belone belone).
// Χρήση: node tools/sp_names.mjs [--check]   (--check: έξοδος 1 αν το species.js δεν είναι ενημερωμένο)
import { readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';
const ROOT = new URL('../', import.meta.url);
const SRC = new URL('species.js', ROOT), CYF = new URL('cy100.js', ROOT);
const OVR = { 'tetrapturus belone': 'Αγριόψαρο / Ζαργάνα' };
const ctx = { window: {} }; vm.createContext(ctx); vm.runInContext(readFileSync(CYF, 'utf8'), ctx);
const CY = ctx.window.CY100;
const base = n => String(n).replace(/\s*\(.*?\)\s*/g, ' ').trim().toLowerCase();
const cyBy = {}; for (const c of CY) { if (c && c.l && c.n) (cyBy[c.l.trim().toLowerCase()] ||= []).push(c.n.trim()); }
const txt = readFileSync(SRC, 'utf8'), out = [], log = [];
for (const line of txt.split('\n')) {
  const m = /^(\s*)(\[.*\])(,?\s*)$/.exec(line); let row = null;
  if (m) { try { row = JSON.parse(m[2]); } catch (e) { row = null; } }
  if (!row || row.length < 3 || typeof row[2] !== 'string') { out.push(line); continue; }
  const lk = row[2].trim().toLowerCase(), cn = cyBy[lk];
  if (!cn) { out.push(line); continue; }
  let el = row[0];
  if (OVR[lk]) el = OVR[lk];
  else {
    for (const n of cn) {
      if (/κύπρ/i.test(n)) continue;
      if (el == null) { el = n; continue; }
      const have = String(el).split('/').map(base);
      if (!have.includes(base(n))) el = el + ' / ' + n;
    }
  }
  if (el === row[0]) { out.push(line); continue; }
  log.push((row[0] == null ? '∅' : row[0]) + ' → ' + el + '  (' + row[2] + ')');
  row[0] = el; out.push(m[1] + JSON.stringify(row) + m[3]);
}
const res = out.join('\n');
if (process.argv.includes('--check')) { if (res !== txt) { console.error('species.js: ' + log.length + ' ονόματα από το CY100 λείπουν (τρέξε node tools/sp_names.mjs)'); process.exit(1); } console.log('species.js: ενημερωμένο'); process.exit(0); }
if (res !== txt) writeFileSync(SRC, res);
console.log(log.length + ' αλλαγές'); for (const l of log) console.log('  ' + l);
