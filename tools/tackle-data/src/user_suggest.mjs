#!/usr/bin/env node
/* 1.14.115 · εγκεκριμένες προτάσεις χρηστών («Πρότεινέ το για τη βιβλιοθήκη», πίνακας tackle_suggest, status = 'ok') → tools/tackle-data/user-suggest.json
   Είσοδος: JSON πίνακας όπως τον δίνει το «Αντιγραφή εγκεκριμένων» (Προφίλ › Διαχείριση) ή το
     select kind, brand, name, spec, data from public.tackle_suggest where status = 'ok';
   Κανόνες:
   - χωρίς μάρκα δεν μπαίνει (η βιβλιοθήκη είναι «μάρκα + μοντέλο»)·
   - μόνο τα πεδία που δέχεται η βιβλιοθήκη, με τον ίδιο έλεγχο (το build-tackle-lib.mjs ξαναελέγχει)·
   - ό,τι υπάρχει ήδη (στο αρχείο ή στη βιβλιοθήκη) δεν ξαναμπαίνει.
   Ο διαχειριστής έχει ήδη ελέγξει τα στοιχεία με τον κατασκευαστή πριν την έγκριση. Μετά: node tools/build-tackle-lib.mjs και, στη βάση,
     update public.tackle_suggest set status = 'added' where status = 'ok';
   Χρήση: node tools/tackle-data/src/user_suggest.mjs approved.json */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..');
const OUT = path.join(root, 'tools', 'tackle-data', 'user-suggest.json');
const KINDS = ['rod', 'reel', 'line', 'leader', 'hook', 'lure', 'acc'];
const LURE_K = ['jig','slow','micro','minnow','popper','pencil','crank','jerk','soft','head','spoon','egi','tai','inch','troll','trsq','skirt','feather','octo','spin','vib','sabiki','other'];
const ACC_K = ['swivel','snap','ring','sinker','beads','led','rig','other'];
const TECH = ['slow','jig','cast','pop','egi','bottom','troll','any'];
const num = (x) => typeof x === 'number' && isFinite(x) && x > 0;
const pair = (x) => Array.isArray(x) && x.length === 2 && x.every((v) => typeof v === 'number' && v >= 0) && x[0] <= x[1];
const OK = {
  rod: { lw: pair, pe: pair, tech: (v) => TECH.includes(v) },
  reel: { hand: (v) => ['L', 'R', 'LR'].includes(v), drag: num, cap: (v) => Array.isArray(v) && v.length && v.every((c) => Array.isArray(c) && c.length === 2 && num(c[0]) && num(c[1])) },
  line: {}, leader: {}, hook: { sz: (v) => Array.isArray(v) && v.length && v.every((s) => typeof s === 'string' && s.length <= 12) },
  lure: { kind: (v) => LURE_K.includes(v), w: (v) => Array.isArray(v) && v.length && v.every(num) }, acc: { kind: (v) => ACC_K.includes(v) },
};
const norm = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');

export function convert(rows, have = new Set()) {
  const out = [], skip = [];
  for (const r of rows) {
    const k = r && r.kind, b = String((r && r.brand) || '').trim(); let m = String((r && r.name) || '').trim();
    if (!KINDS.includes(k) || m.length < 2) { skip.push([r && r.name, 'kind/name']); continue; }
    if (!b) { skip.push([m, 'χωρίς μάρκα']); continue; }
    if (norm(m).startsWith(norm(b) + ' ')) m = m.slice(b.length).trim();
    const key = k + '|' + norm(b + ' ' + m);
    if (have.has(key)) { skip.push([b + ' ' + m, 'υπάρχει ήδη']); continue; }
    have.add(key);
    const d = {}; if (r.spec && String(r.spec).trim()) d.spec = String(r.spec).trim().slice(0, 200);
    for (const [f, ok] of Object.entries(OK[k])) { const v = r.data && r.data[f]; if (v != null && ok(v)) d[f] = v; }
    out.push(Object.keys(d).length ? [k, b, m, d] : [k, b, m]);
  }
  return { out, skip };
}

function libKeys() {
  const have = new Set();
  for (const k of KINDS) { const f = path.join(root, `tackle-lib-${k}.js`); if (!fs.existsSync(f)) continue; const ctx = { window: { LANG: 'el' } }; vm.runInNewContext(fs.readFileSync(f, 'utf8'), ctx);
    for (const r of (ctx.window.TACKLE_LIB_K || {})[k] || []) have.add(k + '|' + norm(r[1] + ' ' + r[2])); }
  return have;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const src = process.argv[2]; if (!src) { console.error('χρήση: node tools/tackle-data/src/user_suggest.mjs approved.json'); process.exit(2); }
  const prev = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : [];
  const have = libKeys(); prev.forEach((r) => have.add(r[0] + '|' + norm(r[1] + ' ' + r[2])));
  const { out, skip } = convert(JSON.parse(fs.readFileSync(src, 'utf8')), have);
  fs.writeFileSync(OUT, '[\n' + prev.concat(out).map((r) => JSON.stringify(r)).join(',\n') + '\n]\n');
  console.log(`+${out.length} (σύνολο ${prev.length + out.length})` + (skip.length ? `, έξω ${skip.length}: ` + skip.map((s) => s.join(' → ')).join('; ') : ''));
}
