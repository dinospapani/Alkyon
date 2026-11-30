#!/usr/bin/env node
/* Συμπλήρωση specs από το ίδιο το όνομα του προϊόντος (όπως το γράφει κατασκευαστής ή κατάστημα):
   μήκος (mm/cm/m), βάρος (g), βάρος ρίψης καλαμιού (a-b g ή max N g). Μόνο για γραμμές χωρίς κανέναν αριθμό στα specs.
   Γράφει tools/tackle-data/fill/names.json. Χρήση: node tools/tackle-data/src/fill_from_names.mjs */
import fs from 'node:fs'; import path from 'node:path';
const dir = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const NUMK = ['w','lw','pe','drag','cap','sz','qty'];
const hasSpec = (d) => d && (NUMK.some((k) => d[k] != null) || /\d/.test(d.spec || ''));
const f = (s) => parseFloat(s.replace(',', '.'));
const fmt = (x) => String(+x.toFixed(2)).replace('.', ',');
const out = {};
for (const file of fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
  for (const r of JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'))) {
    const [k, b, m, d] = r; if (hasSpec(d)) continue;
    const name = ' ' + m + ' ', p = {}, add = [];
    if (k === 'rod') {
      let g = name.match(/[\s(|]-?\s*\(?(\d+(?:[.,]\d+)?)\s*-\s*(\d+(?:[.,]\d+)?)\s*(?:gr|g)\b/i);
      if (g && f(g[1]) < f(g[2]) && f(g[2]) <= 1000) p.lw = [f(g[1]), f(g[2])];
      else if ((g = name.match(/\bmax\.?\s*(\d+(?:[.,]\d+)?)\s*(?:gr|g)\b/i))) p.lw = [0, f(g[1])];
      const l = name.match(/[\s(](\d{1,2}[.,]\d{1,2})\s?m\b/);
      if (l && f(l[1]) >= 1.2 && f(l[1]) <= 15) add.push(fmt(f(l[1])) + ' m');
    } else {
      const mm = [...name.matchAll(/[\s(](\d+(?:[.,]\d+)?)\s?(mm|cm)\b/g)];
      const gg = [...name.matchAll(/[\s(](\d+(?:[.,]\d+)?)\s?(gr|g)\b/gi)];
      if (mm.length === 1) { const v = f(mm[0][1]) * (mm[0][2] === 'cm' ? 10 : 1); if (v >= 3 && v <= 2000) add.push(Math.round(v) + ' mm'); }
      /* μέγεθος καλαμαριέρας (#2.5, #3.0, 3.5): το γράφει ο κατασκευαστής στο όνομα */
      const eg = (k === 'lure' && (d && d.kind === 'egi' || /egi|squid|καλαμαρ/i.test(name))) ? (name.match(/#\s?([1-4](?:[.,][05])?)(?![\d.,])/) || name.match(/(?:\bno\.?\s?|\s)([1-4][.,][05])(?=[\s)]|$)/i)) : null;
      if (eg) { const v = eg[1].replace(',', '.'); add.push('#' + (v.includes('.') ? v : v + '.0')); }
      if (gg.length === 1) { const v = f(gg[0][1]); if (v > 0 && v <= 3000) { if (k === 'lure') p.w = [v]; else add.push(fmt(v) + ' g'); } }
    }
    if (add.length) p.add = add.join(' · ');
    if (Object.keys(p).length) out[`${k}|${b}|${m}`] = p;
  }
}
fs.writeFileSync(path.join(dir, 'fill', 'names.json'), JSON.stringify(out, null, 0).replace(/\},"/g, '},\n"') + '\n');
console.log(Object.keys(out).length + ' rows filled from names');
