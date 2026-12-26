// m-play-auto (21/12/2026): σημειώσεις έκδοσης για το Google Play από τη γραμμή «Τι νέο» της έκδοσης (v4/help.js, NEWS).
// Χρήση: node tools/play-notes.mjs <έκδοση> <φάκελος>  →  <φάκελος>/whatsnew-el-GR και whatsnew-en-US (έως 500 χαρακτήρες το καθένα, όριο του Play).
// Αν η έκδοση δεν έχει γραμμή στο NEWS → έξοδος 1 (το ανέβασμα δεν γίνεται με λάθος σημειώσεις).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function notesFor(src, ver) {
  const start = src.indexOf(" ['" + ver + "',[");
  if (start < 0) return null;
  const rest = src.slice(start + 1), next = rest.slice(1).search(/\n \['\d+\.\d+\.\d+',\[/);
  const blk = next < 0 ? rest : rest.slice(0, next + 1);
  const S = "'((?:[^'\\\\]|\\\\.)*)'", re = new RegExp('T\\(' + S + '\\s*,\\s*' + S + '\\)', 'g');
  const un = s => s.replace(/\\(.)/g, '$1'), el = [], en = [];
  let m; while ((m = re.exec(blk))) { el.push(un(m[1])); en.push(un(m[2])); }
  if (!el.length) return null;
  const cut = a => { let t = a.join('\n'); if ([...t].length > 500) t = [...t].slice(0, 497).join('').replace(/\s+\S*$/, '') + '…'; return t; };
  return { el: cut(el), en: cut(en) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [ver, dir] = process.argv.slice(2);
  const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
  const n = ver && dir ? notesFor(fs.readFileSync(path.join(root, 'v4/help.js'), 'utf8'), ver) : null;
  if (!n) { console.error('Δεν βρέθηκε «Τι νέο» για την έκδοση ' + ver); process.exit(1); }
  /* χωρίς αλλαγή γραμμής στο τέλος: το Play τη μετρά στα 500 (26/12/2026, 1.14.385: 500 + 1 = απόρριψη) */
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'whatsnew-el-GR'), n.el);
  fs.writeFileSync(path.join(dir, 'whatsnew-en-US'), n.en);
  console.log('el-GR (' + [...n.el].length + '):\n' + n.el + '\n\nen-US (' + [...n.en].length + '):\n' + n.en);
}
