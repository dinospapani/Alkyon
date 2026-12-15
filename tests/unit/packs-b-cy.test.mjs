/* packs-b-cy (Packs β, βήμα 3, 5/12/2026, 1.14.133): δεδομένα Κύπρου από τα packs, με τα παλιά .js ως εφεδρεία. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const pack = id => JSON.parse(SRC('packs/' + id + '.json'));
const old = f => { const w = {}; new Function('window', SRC(f))(w); return w; };

test('packs-b-cy: η Κύπρος σε 3 packs, ίδια δεδομένα με τα παλιά αρχεία, με τα ίδια ονόματα', () => {
  const P = new Function('window', SRC('packs.js') + ';return window.AlkyonPacks')({});
  const w = {}; ['region-cy', 'species-cy100', 'species-cy100-en'].forEach(id => P.apply(pack(id), w));
  assert.deepEqual(Object.keys(w).sort(), ['CY100', 'CY100EN', 'MIN_SIZES', 'ZONES']);
  assert.deepEqual(w.MIN_SIZES, old('rules.js').MIN_SIZES); assert.deepEqual(w.ZONES, old('zones.js').ZONES);
  assert.deepEqual(w.CY100, old('cy100.js').CY100); assert.deepEqual(w.CY100EN, old('cy100-en.js').CY100EN);
  assert.ok(SRC('packs/region-cy.json').length < 60000, 'το pack της εκκίνησης μένει μικρό');
  assert.deepEqual([P._fallback['region-cy'], P._fallback['species-cy100'], P._fallback['species-cy100-en']], [['../rules.js', '../zones.js'], ['../cy100.js'], ['../cy100-en.js']]);
});

test('packs-b-cy: κανένα σημείο δεν φορτώνει πια απευθείας rules.js / zones.js / cy100*.js (μόνο μέσω AlkyonPacks.need, ή όταν λείπει το packs.js)', () => {
  assert.doesNotMatch(SRC('v4/index.html'), /src="\.\.\/rules\.js"/);
  assert.match(SRC('v4/index.html'), /AlkyonPacks\.need\(\['region-cy'\]\)/);
  assert.match(SRC('v4/extras.js'), /AlkyonPacks\.need\(\['region-cy'\]\)/);
  assert.match(SRC('v4/map-view.js'), /AlkyonPacks\.need\(\['region-cy'\]\)/);
  assert.match(SRC('v4/guide-view.js'), /AlkyonPacks\.need\(\['species-cy100','region-cy'\]\)/);
  assert.match(SRC('v4/shell.js'), /AlkyonPacks\.need\(\['species-cy100'\]\)/);
  const gc = SRC('v4/guide-core.js');
  assert.match(gc, /AlkyonPacks\.need\(\['species-cy100-en'\]\)/); assert.match(gc, /AlkyonPacks\.need\(\['region-cy'\]\)/);
  assert.doesNotMatch(gc, /src='\.\.\/(zones|cy100-en|cy100|rules)\.js'/);
});

test('packs-b-cy: build και service worker με τα 3 packs της Κύπρου· τα παλιά .js μένουν ως εφεδρεία', () => {
/* r-model (15/12/2026, ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ): το build παίρνει τα packs από το packs/index.json (όχι λίστα με το χέρι)· ελέγχεται ότι αυτά είναι ενσωματωμένα στο index */
  { const bw = SRC('tools/build-web.mjs'), I = JSON.parse(SRC('packs/index.json')); assert.match(bw, /packs', 'index\.json'/); for (const id of ["region-cy", "species-cy100", "species-cy100-en"]) assert.equal(I.packs[id] && I.packs[id].embed, true, id); }
  const sw = SRC('v4/sw.js');
  for (const f of ['../packs/region-cy.json', '../packs/species-cy100.json', '../packs/species-cy100-en.json', '../rules.js', '../zones.js', '../cy100.js', '../cy100-en.js']) assert.ok(sw.includes("'" + f + "'"), f);
});

test('packs-b-cy: «Τι νέο» 1.14.133 ΕΛ/EN', () => {
  assert.match(SRC('v4/help.js'), /\['1\.14\.133',\[T\('Τα δεδομένα της Κύπρου[^']+','Cyprus data[^']+\\'s[^']+'\)\]\]/);
});
