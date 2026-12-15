/* packs-b-gr (Packs β, βήμα 4, 5/12/2026, 1.14.140): δεδομένα Ελλάδας από τα packs, με τα παλιά .js ως εφεδρεία.
   Η ισοδυναμία στον browser (ζώνες, Λιμενικά, κάρτα Οδηγού ΕΛ/EN, έξοδος, χωρίς σήμα) είναι στο tests/run.py (ενότητα packs-b-gr) με το tests/gr-golden.json. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const ver = s => s.split('.').map(Number), atLeast = (v, w) => { const a = ver(v), b = ver(w); for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i]; return true; };   /* νεότερες εκδόσεις περνούν */
const pack = id => JSON.parse(SRC('packs/' + id + '.json'));
const old = f => { const w = {}; new Function('window', SRC(f))(w); return w; };

test('packs-b-gr: η Ελλάδα σε 2 packs, ίδια δεδομένα με τα παλιά αρχεία, με τα ίδια ονόματα', () => {
  const P = new Function('window', SRC('packs.js') + ';return window.AlkyonPacks')({});
  const a = {}, b = {}; P.apply(pack('region-gr'), a); P.apply(pack('region-gr-local'), b);
  assert.deepEqual(Object.keys(a), ['ZONES_GR']); assert.deepEqual(Object.keys(b), ['GR_LOCAL']);
  assert.deepEqual(a.ZONES_GR, old('zones-gr.js').ZONES_GR); assert.deepEqual(b.GR_LOCAL, old('gr-local.js').GR_LOCAL);
  assert.ok(SRC('packs/region-gr.json').length < 60000, 'το pack της έναρξης εξόδου μένει μικρό (όσο το zones-gr.js)');
  assert.deepEqual([P._fallback['region-gr'], P._fallback['region-gr-local']], [['../zones-gr.js'], ['../gr-local.js']]);
});

test('packs-b-gr: κανένα σημείο δεν φορτώνει πια απευθείας zones-gr.js / gr-local.js (μόνο μέσω AlkyonPacks.need, ή όταν λείπει το packs.js)', () => {
  const ex = SRC('v4/extras.js'), mv = SRC('v4/map-view.js'), gc = SRC('v4/guide-core.js');
  assert.match(ex, /window\.AlkyonPacks\?window\.AlkyonPacks\.need\(\['region-gr'\]\)\.catch\(function\(\)\{\}\):loadOne\('ZONES_GR','\.\.\/zones-gr\.js'\)/);
  assert.match(ex, /load:function\(\)\{ return window\.AlkyonPacks\?window\.AlkyonPacks\.need\(\['region-gr-local'\]\)\.catch\(function\(\)\{\}\):loadOne\('GR_LOCAL','\.\.\/gr-local\.js'\); \}/);
  assert.match(mv, /window\.AlkyonPacks\.need\(\['region-gr','region-gr-local'\]\)/);
  assert.match(mv, /\(window\.AlkyonPacks\?\[\]:\[\['ZONES_GR','\.\.\/zones-gr\.js'\],\['GR_LOCAL','\.\.\/gr-local\.js'\],\['ZONES','\.\.\/zones\.js'\]\]\)/);
  assert.match(gc, /window\.AlkyonPacks\.need\(\['region-gr-local'\]\)/);
});

test('packs-b-gr: build και service worker με τα 2 packs της Ελλάδας· τα παλιά .js μένουν ως εφεδρεία', () => {
/* r-model (15/12/2026, ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ): το build παίρνει τα packs από το packs/index.json (όχι λίστα με το χέρι)· ελέγχεται ότι αυτά είναι ενσωματωμένα στο index */
  { const bw = SRC('tools/build-web.mjs'), I = JSON.parse(SRC('packs/index.json')); assert.match(bw, /packs', 'index\.json'/); for (const id of ["region-gr", "region-gr-local"]) assert.equal(I.packs[id] && I.packs[id].embed, true, id); }
  const sw = SRC('v4/sw.js');
  for (const f of ['../packs/region-gr.json', '../packs/region-gr-local.json', '../zones-gr.js', '../gr-local.js']) assert.ok(sw.includes("'" + f + "'"), f);
});

test('packs-b-gr: αποτύπωμα πριν από την αλλαγή (tests/gr-golden.json) με ζώνες, Λιμενικά και κάρτα ΕΛ/EN', () => {
  const G = JSON.parse(SRC('tests/gr-golden.json'));
  assert.ok(G.zones.hits.length > 50 && G.zones.counts[0] === old('zones-gr.js').ZONES_GR.length);
  assert.ok(G.local.out.filter(x => x[5].length).length > 20);
  assert.equal(G['cardli-el'], G['cardli-en']);
});

test('packs-b-gr: «Τι νέο» 1.14.140 ΕΛ/EN και έκδοση', () => {
  assert.match(SRC('v4/help.js'), /\['1\.14\.140',\[T\('Τα δεδομένα της Ελλάδας[^']+','Greece data[^']+\\'s[^']+'\)\]\]/);
  const v = SRC('version.js').match(/ALKYON_VERSION='([\d.]+)'/)[1]; assert.ok(atLeast(v, '1.14.140'), v); assert.ok(SRC('v4/sw.js').includes("'alkyon4-" + v + "'"));
});
