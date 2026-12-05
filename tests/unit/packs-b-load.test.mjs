/* packs-b-load (Packs β, βήμα 2, 5/12/2026, 1.14.131): οι νόμοι έρχονται από τα packs, με τα παλιά αρχεία ως εφεδρεία. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('packs-b-load: ο Οδηγός φορτώνει packs.js και τα δύο packs νόμων, αλλιώς τα παλιά .js (ένας φορτωτής για όλους τους νόμους)', () => {
  const gc = SRC('v4/guide-core.js'), f = gc.slice(gc.indexOf('function lawsLoad'), gc.indexOf('function lawsLoad') + 1200);
  assert.match(f, /lawsScript\('\.\.\/packs\.js'\)/);
  assert.match(f, /\['laws-local','laws-world'\]\.map\(id=>window\.AlkyonPacks\.load\(id\)\.then\(p=>window\.AlkyonPacks\.apply\(p\)\)\)/);
  assert.match(f, /\.catch\(\(\)=>Promise\.all\(\[window\.ALKYON_LAWS_LOCAL\?0:lawsScript\('\.\.\/laws-local\.js'\),window\.ALKYON_LAWS\?0:lawsScript\('\.\.\/laws-world\.js'\)\]\)/);
  assert.equal((gc.match(/document\.createElement\('script'\); s\.src='\.\.\/laws-(local|world)\.js'/g) || []).length, 0, 'καμία άλλη φόρτωση νόμων');
  assert.doesNotMatch(SRC('v4/shell.js'), /laws-local\.js/);
});

test('packs-b-load: το build ανεβάζει packs.js και μόνο τα packs που διαβάζει η εφαρμογή· ο service worker τα κρατά για χωρίς σήμα', () => {
  const bw = SRC('tools/build-web.mjs');
  assert.match(bw, /const PACKS_LIVE = new Set\(\['laws-local\.json', 'laws-world\.json'\]\)/);
  assert.doesNotMatch(bw, /'packs\.js'/); assert.doesNotMatch(bw, /'tools', 'packs'/);
  const sw = SRC('v4/sw.js');
  for (const f of ['../packs.js', '../packs/laws-local.json', '../packs/laws-world.json', '../laws-local.js', '../laws-world.js']) assert.ok(sw.includes("'" + f + "'"), f);
});

test('packs-b-load: το packs.js δίνει τα ονόματα που περιμένει ο Οδηγός (ALKYON_LAWS_LOCAL, ALKYON_LAWS, ALKYON_LAWS_EU)', () => {
  const g = {}; new Function('window', SRC('packs.js'))(g); const P = g.AlkyonPacks, w = {};
  for (const id of ['laws-local', 'laws-world']) P.apply(JSON.parse(SRC('packs/' + id + '.json')), w);
  assert.deepEqual(Object.keys(w).sort(), ['ALKYON_LAWS', 'ALKYON_LAWS_EU', 'ALKYON_LAWS_LOCAL']);
  assert.ok(w.ALKYON_LAWS_LOCAL.cy.blocks.length >= 10 && w.ALKYON_LAWS.hr && w.ALKYON_LAWS_EU.t);
});

test('packs-b-load: έκδοση 1.14.131 και «Τι νέο» ΕΛ/EN', () => {
  const v = /ALKYON_VERSION='1\.14\.(\d+)'/.exec(SRC('version.js')); assert.ok(v && +v[1] >= 131);
  assert.match(SRC('v4/help.js'), /\['1\.14\.131',\[T\('Οδηγός › Νόμοι: [^']+','Guide › Laws: [^']+\\'s[^']+'\)\]\]/);
});
