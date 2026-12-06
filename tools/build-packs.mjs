/* Alkyon · §13 Species / Region packs (α), 3/12/2026.
   Παράγει τα packs (JSON) από τα σημερινά αρχεία δεδομένων, χωρίς χειροκίνητη αντιγραφή:
     packs/species-med.json  ← knowledge.js (SPKB), species.js (SPECIES_DB)
     packs/region-cy.json    ← rules.js (MIN_SIZES), zones.js (ZONES)
     packs/species-cy100.json, species-cy100-en.json ← cy100.js (CY100), cy100-en.js (CY100EN)   (1.14.133)
     packs/region-gr.json    ← zones-gr.js (ZONES_GR)            (1.14.140: χωριστά από τα τοπικά των Λιμενικών)
     packs/region-gr-local.json ← gr-local.js (GR_LOCAL)
     packs/laws-world.json   ← laws-world.js (ALKYON_LAWS, ALKYON_LAWS_EU)
     packs/laws-local.json   ← laws-local.js (ALKYON_LAWS_LOCAL: νόμοι Κύπρου/Ελλάδας, 1.14.129 Packs β)
   Στο (α) η εφαρμογή ΔΕΝ διαβάζει ακόμα τα packs: τα παλιά αρχεία μένουν η πηγή. Τα tests ισοδυναμίας (tests/unit/packs.test.mjs)
   δείχνουν ότι packs.js δίνει ακριβώς τα ίδια δεδομένα· στο (β) αλλάζει η πηγή, μία χώρα τη φορά.
   Χρήση: node tools/build-packs.mjs [--check]   (--check: αποτυγχάνει αν τα packs δεν είναι ενημερωμένα) */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const PACKS = {
  'species-med': { kind: 'species', title: 'Μεσόγειος / Mediterranean', files: ['knowledge.js', 'species.js'], map: { kb: 'SPKB', names: 'SPECIES_DB' } },
  /* 1.14.133 (β, βήμα 3): η Κύπρος σε 3 packs, όπως φορτώνονται: μεγέθη+ζώνες (νωρίς), 100 είδη (Οδηγός), αγγλικά των 100 (Οδηγός στα αγγλικά) */
  'region-cy': { kind: 'region', country: 'cy', files: ['rules.js', 'zones.js'], map: { minSizes: 'MIN_SIZES', zones: 'ZONES' } },
  'species-cy100': { kind: 'species', country: 'cy', files: ['cy100.js'], map: { list: 'CY100' } },
  'species-cy100-en': { kind: 'species', country: 'cy', files: ['cy100-en.js'], map: { list: 'CY100EN' } },
  /* 1.14.140 (β, βήμα 4): η Ελλάδα σε 2 packs, όπως φορτώνονται: ζώνες MPA (και στην έναρξη εξόδου), τοπικές απαγορεύσεις Λιμενικών (χάρτης, Οδηγός) */
  'region-gr': { kind: 'region', country: 'gr', files: ['zones-gr.js'], map: { zones: 'ZONES_GR' } },
  'region-gr-local': { kind: 'region', country: 'gr', files: ['gr-local.js'], map: { local: 'GR_LOCAL' } },
  'laws-world': { kind: 'laws', files: ['laws-world.js'], map: { laws: 'ALKYON_LAWS', eu: 'ALKYON_LAWS_EU' } },
  'laws-local': { kind: 'laws', files: ['laws-local.js'], map: { laws: 'ALKYON_LAWS_LOCAL' } },
};
export function globalsOf(files) {
  const win = {}, ctx = vm.createContext({ window: win, Math, JSON, Object, Array, String, Number, Date });
  for (const f of files) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
  return win;
}
export function build(id) {
  const P = PACKS[id], g = globalsOf(P.files), out = { format: 'alkyon-pack/1', id, kind: P.kind };
  if (P.country) out.country = P.country;
  if (P.title) out.title = P.title;
  out.from = P.files;
  for (const [k, name] of Object.entries(P.map)) {
    if (g[name] === undefined) throw new Error(id + ': λείπει το ' + name);
    const v = JSON.parse(JSON.stringify(g[name]));
    if (!isDeepStrictEqual(v, g[name])) throw new Error(id + ': το ' + name + ' δεν γίνεται JSON χωρίς απώλεια');
    out[k] = v;
  }
  return out;
}
import { isDeepStrictEqual as _eq } from 'node:util';
function isDeepStrictEqual(a, b) { return _eq(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b))) && sameShape(a, b); }
function sameShape(a, b) { /* undefined/NaN/συναρτήσεις χάνονται στο JSON: έλεγχος ότι δεν υπήρχαν */
  if (typeof b === 'function' || (typeof b === 'number' && !Number.isFinite(b)) || b === undefined) return false;
  if (b && typeof b === 'object') return Object.keys(b).every(k => sameShape(a && a[k], b[k]));
  return true;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check'); let bad = 0;
  for (const id of Object.keys(PACKS)) {
    const f = path.join(ROOT, 'packs', id + '.json'), txt = JSON.stringify(build(id)) + '\n';
    if (check) { const cur = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : ''; if (cur !== txt) { console.log('ΠΑΛΙΟ: packs/' + id + '.json'); bad++; } }
    else { fs.writeFileSync(f, txt); console.log('packs/' + id + '.json', Math.round(txt.length / 1024) + ' KB'); }
  }
  if (bad) process.exit(1);
}
