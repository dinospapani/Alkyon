#!/usr/bin/env node
/* Alkyon · μικραίνει τα .js της ιστοσελίδας ΜΟΝΟ στο αντίγραφο ανεβάσματος (dist/web), με terser.
   node tools/minify-web.mjs dist/web
   Το repo μένει αναγνώσιμο. m-protect-min (19/12/2026): και οι εφαρμογές Android/iOS (node tools/minify-web.mjs www, στα android.yml/ios.yml).
   - sw.js και version.js μένουν όπως είναι (ο έλεγχος μετά το ανέβασμα διαβάζει την έκδοση από το version.js,
     και τα tests διαβάζουν το sw.js ως κείμενο).
   - Τα ονόματα στο πάνω επίπεδο δεν αλλάζουν (τα αρχεία μοιράζονται globals: window.AK, AlkyonNav κ.λπ.).
   - Αν ένα αρχείο αποτύχει, μένει το αρχικό και βγαίνει προειδοποίηση· το ανέβασμα δεν σταματά γι' αυτό. */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { minify } from 'terser';

const OUT = path.resolve(process.argv[2] || 'dist/web');
const KEEP = new Set(['sw.js', 'version.js']);

async function* walk(d) {
  for (const e of await fs.readdir(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (e.name.endsWith('.js') && !KEEP.has(e.name)) yield p;
  }
}

let n = 0, before = 0, after = 0, failed = 0;
for await (const f of walk(OUT)) {
  const src = await fs.readFile(f, 'utf8');
  try {
    const r = await minify(src, { compress: true, mangle: { toplevel: false }, toplevel: false, format: { comments: false } });
    if (typeof r.code !== 'string' || !r.code.length) throw new Error('κενό αποτέλεσμα');
    if (r.code.length < src.length) { await fs.writeFile(f, r.code); before += src.length; after += r.code.length; n++; }
  } catch (e) {
    failed++;
    console.log('::warning::minify: έμεινε όπως ήταν ' + path.relative(OUT, f) + ' (' + (e.message || e) + ')');
  }
}
console.log('minify: ' + n + ' αρχεία, ' + Math.round(before / 1024) + ' KB → ' + Math.round(after / 1024) + ' KB' + (failed ? ', ' + failed + ' έμειναν ίδια' : ''));
