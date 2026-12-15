/* packs-a (§13 α, 3/12/2026): Species / Region packs — ισοδυναμία με τα σημερινά αρχεία. Η εφαρμογή δεν αλλάζει πηγή στο (α). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { ROOT } from './harness.mjs';
import { PACKS, globalsOf } from '../../tools/build-packs.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const pack = id => JSON.parse(SRC('packs/' + id + '.json'));
function loader() { const g = {}; vm.runInContext(SRC('packs.js'), vm.createContext({ window: g, Object, Error, JSON })); return g.AlkyonPacks; }

test('packs: up to date with the data files (tools/build-packs.mjs --check)', () => {
  execFileSync('node', [path.join(ROOT, 'tools/build-packs.mjs'), '--check'], { cwd: ROOT, stdio: 'pipe' });
});

test('packs: the loader gives EXACTLY the same data, under the same names, as the current files — every species, size, zone, law', () => {
  const P = loader();
  for (const id of Object.keys(PACKS)) {
    const old = globalsOf(PACKS[id].files), g = P.globals(pack(id));
    assert.deepEqual(Object.keys(g).sort(), Object.values(PACKS[id].map).sort(), id + ': names');
    for (const name of Object.keys(g)) assert.deepEqual(g[name], JSON.parse(JSON.stringify(old[name])), id + ': ' + name);
  }
  const cy = Object.assign(P.globals(pack('region-cy')), P.globals(pack('species-cy100'))), sp = P.globals(pack('species-med'));   /* 1.14.133: η Κύπρος σε 3 packs */
  assert.ok(cy.CY100.length === 100 && cy.ZONES.length > 10 && Object.keys(cy.MIN_SIZES).length > 20 && sp.SPKB.length > 10 && sp.SPECIES_DB.length > 300);
});

test('packs: loader rejects unknown format/kind and never overwrites data already loaded', () => {
  const P = loader();
  assert.throws(() => P.globals({ format: 'x', kind: 'species' }));
  assert.throws(() => P.globals({ format: 'alkyon-pack/1', kind: 'region', country: 'zz' }));
  assert.throws(() => P.globals({ format: 'alkyon-pack/1', id: 'species-med', kind: 'species', kb: [] }), /names/);
  const win = { SPKB: ['already'] }; P.apply(pack('species-med'), win);
  assert.deepEqual(win.SPKB, ['already']); assert.ok(Array.isArray(win.SPECIES_DB) && win.SPECIES_DB.length > 300);
});

test('packs: the app loads only the live packs (1.14.131 laws, 1.14.133 Cyprus, 1.14.140 Greece) — service worker only those; JSON is plain data', () => {
  assert.match(SRC('v4/index.html'), /<script src="\.\.\/packs\.js"><\/script>/);
  /* r-model (15/12/2026, ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ): η λίστα του service worker βγαίνει πλέον από το packs/index.json και έχει και τα νέα ενσωματωμένα
     (index, country-CY/GR/EU/EU-MED, laws2-CY/GR/EU, region/CY|GR|EU|EU-MED). Ο έλεγχος μένει ίδιος για τα παλιά packs: μόνο τα 7 ζωντανά, όχι το species-med. */
  const inSw = [...SRC('v4/sw.js').matchAll(/'\.\.\/packs\/([\w/-]+)\.json'/g)].map(m => m[1]);
  assert.deepEqual(inSw.filter(x => PACKS[x]).sort(), ['laws-local', 'laws-world', 'region-cy', 'region-gr', 'region-gr-local', 'species-cy100', 'species-cy100-en']);
  const I = JSON.parse(SRC('packs/index.json'));
  assert.deepEqual(inSw.slice().sort(), ['index'].concat(Object.values(I.packs).filter(p => p.embed).map(p => p.f.replace(/\.json$/, ''))).sort());
  for (const id of Object.keys(PACKS)) { const p = pack(id); assert.equal(p.format, 'alkyon-pack/1'); assert.equal(p.id, id); }
});
