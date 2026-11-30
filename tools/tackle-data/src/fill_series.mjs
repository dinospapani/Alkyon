#!/usr/bin/env node
/* Γραμμή που είναι όνομα σειράς χωρίς μέγεθος (συνήθως από κατάστημα, π.χ. «Daiwa Ninja LT», «Shimano Ultegra»):
   παίρνει σύνοψη από τα μοντέλα της ίδιας σειράς που έχουν specs στη βιβλιοθήκη (ίδια μάρκα, ίδιο είδος, όλες οι λέξεις
   της σειράς στο όνομα του μοντέλου, τουλάχιστον 2 μοντέλα). Π.χ. «σειρά · 5,2–6,2:1 · 205–365 g · drag 5–12 kg».
   Γράφει tools/tackle-data/fill/series.json. Τρέχει τελευταίο (διαβάζει όλα τα άλλα fill). */
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
const dir = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const NUMK = ['w','lw','pe','drag','cap','sz','qty'];
const fill = {};
for (const f of fs.readdirSync(path.join(dir, 'fill')).filter((x) => x.endsWith('.json') && x !== 'series.json'))
  for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(path.join(dir, 'fill', f), 'utf8')))) fill[k] = { ...(fill[k] || {}), ...v };
const merged = (r) => { const p = fill[r[0] + '|' + r[1] + '|' + r[2]]; if (p && p.drop) return 'drop'; const d = { ...(r[3] || {}) }; if (!p) return d;
  for (const [k, v] of Object.entries(p)) { if (k === 'add') d.spec = d.spec ? d.spec + ' · ' + v : v; else if (d[k] == null) d[k] = v; } return d; };
const has = (d) => d && (NUMK.some((k) => d[k] != null) || /\d/.test(d.spec || ''));
const STOP = new Set('reel rod rods reels spinning casting baitcasting surf boat new the series lt καλάμι καλαμι καλάμια μηχανισμός μηχανισμοσ μηχανάκι τεχνητό τεχνητά ψαρέματος ηλεκτρικός με και για'.split(' '));
const words = (s) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N}+]+/gu, ' ').trim().split(' ')
  .filter((w) => w && !STOP.has(w) && !/^(19|20)\d\d$/.test(w) && !/^\d\d$/.test(w));
const rows = [];
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort())
  for (const r of JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))) { const d = merged(r); if (d !== 'drop') rows.push({ r, d, w: new Set(words(r[2])) }); }
/* και τα ονόματα σειρών του χειρόγραφου base.js (30/11) */
{ const ctx = { window: { LANG: 'el' } }; vm.runInNewContext(fs.readFileSync(path.join(dir, 'base.js'), 'utf8'), ctx);
  for (const r of ctx.window.TACKLE_LIB) { const d = merged(r); if (d !== 'drop') rows.push({ r, d, w: new Set(words(r[2])), base: true }); } }
const byBK = new Map();
for (const x of rows) if (has(x.d)) { const k = x.r[0] + '|' + x.r[1].toLowerCase(); (byBK.get(k) || byBK.set(k, []).get(k)).push(x); }
const fnum = (s) => parseFloat(s.replace(',', '.'));
const rng = (a, u = '', d = 1) => { a = a.filter((x) => isFinite(x)); if (!a.length) return ''; const lo = Math.min(...a), hi = Math.max(...a);
  const f = (x) => String(+x.toFixed(d)).replace('.', ','); return (lo === hi ? f(lo) : f(lo) + '–' + f(hi)) + u; };
const out = {};
for (const x of rows) {
  if (has(x.d)) continue;
  if (/\d/.test(x.r[2].replace(/\b(19|20)\d\d\b/g, ''))) continue;   /* μόνο ονόματα σειρών, όχι συγκεκριμένα μοντέλα */
  const sw = [...x.w];
  if (!sw.length || (sw.length === 1 && sw[0].length < 4)) continue;
  const cand = (byBK.get(x.r[0] + '|' + x.r[1].toLowerCase()) || []).filter((y) => y !== x && sw.every((w) => y.w.has(w)));
  if (cand.length < 2) continue;
  const sp = cand.map((y) => y.d.spec || '');
  const parts = ['σειρά'];
  if (x.r[0] === 'reel') {
    const ratio = sp.flatMap((s) => [...s.matchAll(/(\d+(?:[.,]\d)?):1/g)].map((m) => fnum(m[1])));
    const wt = sp.flatMap((s) => [...s.matchAll(/(?:^|·)\s*(\d{2,4}) g\b/g)].map((m) => +m[1]));
    const dr = cand.map((y) => y.d.drag).filter((v) => v != null);
    if (ratio.length) parts.push(rng(ratio, ':1')); if (wt.length) parts.push(rng(wt, ' g', 0)); if (dr.length) parts.push('drag ' + rng(dr, ' kg'));
  } else if (x.r[0] === 'rod') {
    const L = sp.flatMap((s) => [...s.matchAll(/(\d+,\d+|\d+) m\b/g)].map((m) => fnum(m[1]))).filter((v) => v >= 1 && v <= 15);
    const lw = cand.map((y) => y.d.lw).filter(Boolean);
    if (L.length) parts.push(rng(L, ' m', 2)); if (lw.length) parts.push(rng(lw.flat(), ' g', 1));
  } else if (x.r[0] === 'lure') {
    const W = [...new Set(cand.flatMap((y) => y.d.w || []))].sort((a, b) => a - b);
    const L = sp.flatMap((s) => [...s.matchAll(/(?<![\d,.])(\d+(?:,\d+)?) mm\b/g)].map((m) => fnum(m[1]))).filter((v) => v >= 10);   /* μήκος τεχνητού· όχι διάμετρος πετονιάς (0,30 mm) */
    if (W.length) parts.push(W.length <= 8 ? W.map((v) => String(v).replace('.', ',')).join('/') + ' g' : rng(W, ' g'));
    if (L.length) parts.push(rng(L, ' mm', 1));
  } else {
    const nums = sp.flatMap((s) => [...s.matchAll(/(\d+(?:[.,]\d+)?)\s*(lb|mm|g|m)\b/g)]).slice(0, 40);
    const by = {}; for (const m of nums) (by[m[2]] = by[m[2]] || []).push(fnum(m[1]));
    for (const [u, a] of Object.entries(by)) parts.push(rng(a, ' ' + u, 3));
  }
  if (parts.length > 1) out[`${x.r[0]}|${x.r[1]}|${x.r[2]}`] = { add: parts.join(' · ') + ` (${cand.length} μοντέλα)` };
}
fs.writeFileSync(path.join(dir, 'fill', 'series.json'), JSON.stringify(out).replace(/\},"/g, '},\n"') + '\n');
console.log(Object.keys(out).length + ' series rows summarised from their models');
