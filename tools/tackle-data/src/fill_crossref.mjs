#!/usr/bin/env node
/* Ίδιο προϊόν σε δύο πηγές: μια γραμμή χωρίς specs (συνήθως από κατάστημα) παίρνει τα specs της γραμμής του κατασκευαστή
   όταν έχουν ίδια μάρκα, ίδιο είδος και κοινό κωδικό μοντέλου (π.χ. SSN611LSS, 1000FJ, FCS-862L), μοναδικό ανάμεσα στις γραμμές με specs.
   Γράφει tools/tackle-data/fill/crossref.json. Τρέχει μετά τα άλλα fill (διαβάζει και αυτά). */
import fs from 'node:fs'; import path from 'node:path';
const dir = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const NUMK = ['w','lw','pe','drag','cap','sz','qty'];
const fill = {};
for (const f of fs.readdirSync(path.join(dir, 'fill')).filter((x) => x.endsWith('.json') && x !== 'crossref.json'))
  for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(path.join(dir, 'fill', f), 'utf8')))) fill[k] = { ...(fill[k] || {}), ...v };
const merged = (r) => { const p = fill[r[0] + '|' + r[1] + '|' + r[2]]; if (!p) return r[3] || null; const d = { ...(r[3] || {}) };
  for (const [k, v] of Object.entries(p)) { if (k === 'add') d.spec = d.spec ? d.spec + ' · ' + v : v; else if (d[k] == null) d[k] = v; } return d; };
const has = (d) => d && (NUMK.some((k) => d[k] != null) || /\d/.test(d.spec || ''));
const codes = (m) => [...new Set(m.split(/[\s/()]+/).map((w) => w.replace(/[^A-Za-z0-9]/g, '').toUpperCase()).filter((w) => w.length >= 4 && /\d/.test(w) && /[A-Z]/.test(w)))];
const rows = [];
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort())
  for (const r of JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))) rows.push({ r, d: merged(r), f });
const idx = new Map();
for (const x of rows) if (has(x.d) && /\d/.test(x.d.spec || '') || NUMK.some((k) => x.d && x.d[k] != null))
  for (const c of codes(x.r[2])) { const k = x.r[0] + '|' + x.r[1].toLowerCase() + '|' + c; (idx.get(k) || idx.set(k, []).get(k)).push(x); }
const out = {};
for (const x of rows) {
  if (has(x.d)) continue;
  const cand = new Set();
  for (const c of codes(x.r[2])) for (const y of idx.get(x.r[0] + '|' + x.r[1].toLowerCase() + '|' + c) || []) cand.add(y);
  if (cand.size !== 1) continue;
  const y = [...cand][0], p = {};
  for (const k of NUMK) if (y.d[k] != null) p[k] = y.d[k];
  const sp = (y.d.spec || '').split(' · ').filter((s) => /\d/.test(s)).join(' · ');
  if (sp) p.add = sp;
  if (Object.keys(p).length) out[`${x.r[0]}|${x.r[1]}|${x.r[2]}`] = p;
}
fs.writeFileSync(path.join(dir, 'fill', 'crossref.json'), JSON.stringify(out).replace(/\},"/g, '},\n"') + '\n');
console.log(Object.keys(out).length + ' rows filled from the same model in another source');
