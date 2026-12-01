#!/usr/bin/env node
/* Λίστα γραμμών χωρίς specs (κανένα αριθμητικό πεδίο και κανένας αριθμός στο spec), μετά από όλα τα fill/*.json.
   Χρήση: node tools/tackle-data/src/list_missing.mjs [--brand Daiwa] [--json out.json] [--base]
   --base: και τα ονόματα του base.js (χειρόγραφο μέρος) */
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
const dir = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const NUMK = ['w', 'lw', 'pe', 'drag', 'cap', 'sz', 'qty'];
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const fill = {};
for (const f of fs.readdirSync(path.join(dir, 'fill')).filter((x) => x.endsWith('.json')))
  for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(path.join(dir, 'fill', f), 'utf8')))) fill[k] = { ...(fill[k] || {}), ...v };
const merged = (r) => { const p = fill[r[0] + '|' + r[1] + '|' + r[2]]; if (p && p.drop) return 'drop'; const d = { ...(r[3] || {}) }; if (!p) return d;
  for (const [k, v] of Object.entries(p)) { if (k === 'add') d.spec = d.spec ? d.spec + ' · ' + v : v; else if (k === 'spec') d.spec = v; else if (d[k] == null) d[k] = v; } return d; };
const has = (d) => d && (NUMK.some((k) => d[k] != null) || /\d/.test(d.spec || ''));
const out = [];
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort())
  for (const r of JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))) { const d = merged(r); if (d !== 'drop' && !has(d)) out.push({ f, k: r[0], b: r[1], m: r[2], spec: d.spec || '' }); }
if (process.argv.includes('--base')) {
  const ctx = { window: { LANG: 'el' } }; vm.runInNewContext(fs.readFileSync(path.join(dir, 'base.js'), 'utf8'), ctx);
  for (const r of ctx.window.TACKLE_LIB) { const d = merged(r); if (d !== 'drop' && !has(d)) out.push({ f: 'base.js', k: r[0], b: r[1], m: r[2], spec: d.spec || '' }); }
}
const b = arg('--brand'); const sel = b ? out.filter((x) => x.b.toLowerCase() === b.toLowerCase()) : out;
if (arg('--json')) fs.writeFileSync(arg('--json'), JSON.stringify(sel, null, 0));
const by = {}; for (const x of sel) by[x.b] = (by[x.b] || 0) + 1;
if (b) for (const x of sel) console.log(`${x.f}\t${x.k}\t${x.m}\t${x.spec}`);
else console.log(Object.entries(by).sort((a, c) => c[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '));
console.log(sel.length + ' rows without specs');
