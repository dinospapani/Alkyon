/* r-model (Φάση 1.1–1.2, 15/12/2026): μοντέλο περιοχής alkyon-region/2, packs/index.json, region.js, ενιαίοι νόμοι (laws2.js),
   φύλακες νόμων, lint των πακέτων χώρας (tools/region/validate.py), λίστα του service worker. Ελληνικά και αγγλικά κείμενα. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { ROOT } from './harness.mjs';
import { globalsOf, laws2 } from '../../tools/build-packs.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const JS = f => JSON.parse(SRC(f));
const I = JS('packs/index.json');
const J = x => JSON.parse(JSON.stringify(x));
const same = (a, b, m) => assert.deepEqual(J(a), J(b), m);   /* τιμές από άλλο vm context */

/* region.js σε ψεύτικο παράθυρο: fetch από τα αρχεία του repo, AK με χώρα από πίνακα */
function app({ country = 'cy', at = {}, store = {}, trip = null, tamper = null } = {}) {
  const ev = [], calls = [], legacy = [];
  const ls = { get: (k, d) => (k in store ? store[k] : d), set: (k, v) => { store[k] = v; } };
  const win = {
    crypto: globalThis.crypto, TextEncoder, URL, setTimeout: () => 0,
    AK: { ls, country: () => country, countryAt: (lat, lon) => (at[lat + ',' + lon] !== undefined ? at[lat + ',' + lon] : null), trip, on: () => {} },
    AlkyonPacks: { _map: { 'laws-local': {} }, _fallback: {}, need: ids => { legacy.push(...ids); return Promise.resolve(); } },
    addEventListener: () => {}, CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o.detail; } },
    dispatchEvent: e => { ev.push(e); return true; },
    fetch: u => { calls.push(u); const f = u.replace(/^\.\.\//, '').replace(/\?.*$/, '');
      if (!fs.existsSync(path.join(ROOT, f))) return Promise.resolve({ ok: false, status: 404 });
      let t = SRC(f); if (tamper && f.endsWith(tamper)) t = t.replace('"', ' "');
      return Promise.resolve({ ok: true, status: 200, text: () => Promise.resolve(t), json: () => Promise.resolve(JSON.parse(t)) }); },
  };
  win.window = win;
  vm.runInContext(SRC('regions.js'), vm.createContext(win));
  vm.runInContext(SRC('region.js'), win);
  return { R: win.AlkyonRegion, ev, calls, legacy, store, win };
}

test('laws2 (one law schema): Cyprus/Greece blocks and the 6 world countries + EU give EXACTLY the old data back; every block has checked + src', () => {
  const L2 = laws2(), loc = globalsOf(['laws-local.js']).ALKYON_LAWS_LOCAL, w = globalsOf(['laws-world.js']);
  for (const c of Object.keys(loc)) { const L = JS('packs/laws2-' + c.toUpperCase() + '.json'); same(J(L2.toLegacy(L)), J(loc[c]), c); }
  for (const c of Object.keys(w.ALKYON_LAWS)) { const L = JS('packs/laws2-' + c.toUpperCase() + '.json'); same(J(L2.toLegacy(L)), J(w.ALKYON_LAWS[c]), c); }
  same(J(L2.toLegacy(JS('packs/laws2-EU.json'))), J(w.ALKYON_LAWS_EU));
  for (const f of fs.readdirSync(path.join(ROOT, 'packs')).filter(f => f.startsWith('laws2-'))) {
    const L = JS('packs/' + f); assert.equal(L.format, 'alkyon-laws/2', f);
    for (const s of L.sections) { assert.ok('checked' in s, f + ' checked'); assert.ok(Array.isArray(s.src), f + ' src'); assert.ok(['note', 'law', 'links', 'dyn'].includes(s.k), f + ' k'); }
  }
  assert.equal(JS('packs/laws2-CY.json').sections.find(s => s.k === 'law').checked, '2026-11-11');
  assert.equal(JS('packs/laws2-HR.json').checked, '2026-11-10');
});

test('laws2 lint: Greek words in an English law line are reported (quoted markings such as “Υ.Δ.” are allowed)', () => {
  const L2 = laws2();
  const bad = L2.fromLocal('XX', { blocks: [{ t: ['Τίτλος', 'Title'], i: [['α', 'Use a σαλαγκιά']], src: [['πηγή', 'source']] }] }, '2026-12-15');
  assert.ok(L2.lint(bad).some(x => /ελληνικά στο αγγλικό/.test(x)));
  const ok = L2.fromLocal('XX', { blocks: [{ t: ['Τίτλος', 'Title'], i: [['α', 'A flag with “Υ.Δ.”']], src: [['πηγή', 'source']] }] }, '2026-12-15');
  same(L2.lint(ok), []);
  assert.ok(L2.lint(L2.fromLocal('XX', { blocks: [{ t: ['Τ', 'T'], i: [['α', 'a']] }] }, null)).some(x => /χωρίς πηγή/.test(x)));
});

test('index: every pack listed with the right SHA-256 (12), size and existing dependencies; rev is stable', () => {
  assert.equal(I.format, 'alkyon-packs/1');
  for (const [id, p] of Object.entries(I.packs)) {
    const t = SRC('packs/' + p.f);
    assert.equal(p.h, crypto.createHash('sha256').update(t, 'utf8').digest('hex').slice(0, 12), id);
    assert.equal(p.b, Buffer.byteLength(t), id);
    for (const d of p.deps) assert.ok(I.packs[d], id + ' → ' + d);
  }
  const rev = crypto.createHash('sha256').update(Object.keys(I.packs).sort().map(i => i + ':' + I.packs[i].h).join(','), 'utf8').digest('hex').slice(0, 12);
  assert.equal(I.rev, rev);
  assert.equal(Object.keys(I.packs).filter(i => i.startsWith('rp-')).length, 78, '78 πακέτα χώρας');
});

test('built in: only Cyprus, Greece, EU and EU-Med (and today\'s live packs); other countries download on demand', () => {
  const emb = Object.keys(I.packs).filter(i => I.packs[i].embed).sort();
  same(emb.filter(i => i.startsWith('country-')), ['country-CY', 'country-EU', 'country-EU-MED', 'country-GR']);
  same(emb.filter(i => i.startsWith('rp-')), ['rp-CY', 'rp-EU', 'rp-EU-MED', 'rp-GR']);
  for (const i of ['country-US', 'rp-US-FL', 'laws2-HR', 'country-JP', 'species-med']) assert.equal(I.packs[i].embed, false, i);
});

test('manifests alkyon-region/2: one per ISO-2 country with its sub-regions; groups EU, EU-MED, EU-BALTIC; extends resolve', () => {
  const man = id => JS('packs/country-' + id + '.json');
  const cy = man('CY');
  assert.equal(cy.format, 'alkyon-region/2'); assert.equal(cy.iso, 'cy'); same(cy.extends, ['EU-MED']);
  same(cy.parts.pack, ['rp-CY']); same(cy.parts.laws, ['laws2-CY']); same(cy.parts.zones, ['region-cy']);
  const n = cy.subs.find(s => s.id === 'CY-N'); assert.ok(n && n.laws === 'none' && n.note[0] && n.note[1] && !/[Ͱ-Ͽ]/.test(n.note[1]), 'Βόρεια Κύπρος: χωρίς νόμους Δημοκρατίας');
  assert.equal(man('US').subs.length, 11); same(man('DE').subs.map(s => s.sub).sort(), ['BB', 'BY', 'NW']);
  same(man('FR').subs.find(s => s.id === 'FR-MED').extends.sort(), ['EU-MED', 'FR']);
  for (const g of ['EU', 'EU-MED', 'EU-BALTIC']) assert.equal(man(g).iso, null, g);
  for (const [iso, id] of Object.entries(I.countries)) { assert.match(iso, /^[a-z]{2}$/); assert.equal(man(id).iso, iso); }
  assert.ok(!fs.existsSync(path.join(ROOT, 'packs/country-US-FL.json')), 'υπο-περιοχή δεν γίνεται χώρα');
});

test('resolve(lat,lon): country from the existing AK.countryAt (no own country table), basin kept separate; null without a position', async () => {
  const { R } = app({ at: { '34.7,33': 'cy', '22.3,114.2': 'hk', '0,-30': '' } });
  await R.index().catch(() => 0);
  assert.equal(R.resolve(null, 33), null); assert.equal(R.resolve(1, 2), null, 'χώρα δεν φορτώθηκε ακόμα');
  await new Promise(r => setTimeout(r, 0));
  const cy = R.resolve(34.7, 33); assert.equal(cy.id, 'CY'); assert.equal(cy.iso, 'cy'); assert.equal(cy.basin, 'm');
  const hk = R.resolve(22.3, 114.2); assert.equal(hk.id, 'HK'); assert.equal(hk.known, false, 'Χονγκ Κονγκ: χωρίς πακέτο → σημερινές λίστες');
  const sea = R.resolve(0, -30); assert.equal(sea.id, ''); assert.equal(sea.iso, null);
});

test('current(): fish GPS → trip → profile; the "alkyon-region" event fires only when the user\'s region changes', () => {
  const { R, ev } = app({ country: 'gr', at: { '34.7,33': 'cy', '36,14.5': 'mt' }, trip: { active: () => true, fix: () => ({ lat: 36, lon: 14.5 }) } });
  assert.equal(R.current({ fish: { lat: 34.7, lon: 33 } }).source, 'fish');
  assert.equal(R.current({ fish: { lat: 34.7, lon: 33 } }).id, 'CY');
  assert.equal(ev.length, 0, 'ψάρι: όχι event');
  const t = R.current(); assert.equal(t.source, 'trip'); assert.equal(t.id, 'MT');
  assert.equal(ev.length, 1); R.current(); assert.equal(ev.length, 1, 'ίδια περιοχή: όχι δεύτερο event');
  const p = app({ country: 'gr' }); const r = p.R.current(); assert.equal(r.source, 'profile'); assert.equal(r.id, 'GR'); assert.equal(p.ev.length, 1);
  const x = app({ country: 'xx' }); assert.equal(x.R.current().id, '');
});

test('need(): manifest + extends chain (EU → EU-MED → CY), parents first; built-in files without ?h, others with ?h=<hash>', async () => {
  const { R, calls } = app();
  const c = await R.need('CY', ['pack', 'laws']);
  same(c.chain.map(m => m.id), ['EU', 'EU-MED', 'CY']);
  same(c.parts.pack.map(x => x.id), ['rp-EU', 'rp-EU-MED', 'rp-CY']);
  same(c.parts.laws.map(x => x.id), ['laws2-EU', 'laws2-CY']);
  assert.equal(c.parts.pack[2].data.id, 'CY');
  assert.ok(calls.includes('../packs/region/CY.json') && !calls.some(u => /CY\.json\?h=/.test(u)));
  const us = await R.need('us', ['pack']);
  same(us.chain.map(m => m.id), ['US']);
  assert.ok(calls.includes('../packs/region/US.json?h=' + I.packs['rp-US'].h), 'άλλη χώρα: με hash → αποθήκη alkyon-region');
  await assert.rejects(R.need('ZZ'), /δεν υπάρχει/);
});

test('need(): a file whose content does not match the index hash is refused (never a half-updated law)', async () => {
  const { R } = app({ tamper: 'region/US.json' });
  await assert.rejects(R.need('US', ['pack']), /hash/);
});

test('need(): old pack ids go through AlkyonPacks unchanged (shim), so today\'s screens keep their data', async () => {
  const { R, legacy } = app();
  const r = await R.need('laws-local'); assert.equal(r.legacy, true); same(legacy, ['laws-local']);
});

test('law guards: unverified hide/forceRelease/mustKill → warn; checked > 18 months or expired → info; unverified relaxation ignored; never blocks', () => {
  const { R } = app(), now = Date.parse('2026-12-15T12:00:00Z');
  same(R.guard({ action: 'hide', verified: false, checked: '2026-12-15' }, now), { action: 'warn', why: 'unverified' });
  same(R.guard({ action: 'mustKill', checked: '2026-12-15' }, now), { action: 'warn', why: 'unverified' });
  assert.equal(R.guard({ action: 'hide', verified: true, checked: '2026-12-15' }, now).action, 'hide');
  same(R.guard({ action: 'hide', verified: true, checked: '2025-05-01' }, now), { action: 'info', why: 'stale' });
  assert.equal(R.guard({ action: 'hide', verified: true, checked: '2025-07-01' }, now).action, 'hide', '17,5 μήνες: ακόμα ισχύει');
  same(R.guard({ action: 'limit', verified: true, checked: '2026-01-01', expires: '2026-12-01' }, now), { action: 'info', why: 'expired' });
  same(R.guard({ action: 'suppress', verified: false, checked: '2026-12-15' }, now), { action: null, why: 'unverified-relax' });
  assert.equal(R.guard({ action: 'hide', verified: true }, now).action, 'info', 'χωρίς ημερομηνία ελέγχου');
  /* όλοι οι 482 κανόνες των 78 πακέτων */
  const seen = new Set(); let strongUnverified = 0;
  for (const f of fs.readdirSync(path.join(ROOT, 'packs/region'))) for (const r of JS('packs/region/' + f).rules) {
    const g = R.guard(r, now); seen.add(g.action);
    if (['hide', 'forceRelease', 'mustKill'].includes(r.action) && !r.verified) { strongUnverified++; assert.ok(['warn', 'info'].includes(g.action), r.id); }
  }
  assert.ok(strongUnverified >= 6);
  for (const a of seen) assert.ok([null, 'hide', 'warn', 'info', 'validate', 'limit', 'forceRelease', 'mustKill', 'suppress'].includes(a), String(a));
});

test('lint: the 78 country packs pass tools/region/validate.py (ids known, ≤5 cards, ≤6 styles, source url + checked on every rule, no Greek in English)', () => {
  const out = execFileSync('python3', ['-I', path.join(ROOT, 'tools/region/validate.py')], { encoding: 'utf8' });
  assert.match(out, /packs: 78 /);
});

test('service worker: other countries live in "alkyon-region" (asked with ?h=) and that cache is never deleted on an app update', () => {
  const sw = SRC('v4/sw.js');
  assert.match(sw, /^const PACKS = \['\.\.\/packs\/index\.json'/m);
  assert.match(sw, /const SHELL = \[[^\n]*'\.\.\/region\.js'[^\n]*\]\.concat\(PACKS\);/);
  assert.match(sw, /caches\.open\('alkyon-region'\)/);
  const act = sw.slice(sw.indexOf("addEventListener('activate'"), sw.indexOf("addEventListener('fetch'"));
  assert.match(act, /k\.startsWith\('alkyon4-'\) && k !== V\) \|\| k === 'alkyon-knots'/);
  assert.doesNotMatch(act, /alkyon-region/);
  assert.match(SRC('v4/index.html'), /<script src="\.\.\/packs\.js"><\/script>\n<script src="\.\.\/laws2\.js"><\/script>\n<script src="\.\.\/region\.js"><\/script>/);
});

test('basin ≠ region: regions.js is the species basin (basinAt), region.js is the country/sub-region', () => {
  const g = {}; g.window = g; vm.runInContext(SRC('regions.js'), vm.createContext(g));
  assert.equal(g.basinAt, g.regionAt); assert.equal(g.basinAt(34.7, 33), 'm');
  assert.match(SRC('regions.js'), /ΛΕΚΑΝΗ/); assert.match(SRC('region.js'), /ΔΕΝ είναι η «λεκάνη»/);
});
