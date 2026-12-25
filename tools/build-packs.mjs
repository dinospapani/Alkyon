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
/* ---------- r-model (Φάση 1.1–1.2, 15/12/2026): μοντέλο περιοχής «alkyon-region/2», ενιαίοι νόμοι, index, λίστα του service worker ----------
   Από τα ίδια αρχεία φτιάχνονται επιπλέον:
     packs/laws2-<ID>.json   ενιαίο σχήμα νόμων (laws2.js): CY, GR από laws-local.js · HR, SI, ES, IT, FR, MT από laws-world.js · EU
     packs/country-<ID>.json manifest περιοχής (μία ανά χώρα ISO-2, με υπο-περιοχές): χειρόγραφα στο tools/regions/, τα υπόλοιπα από laws-world.js
     packs/index.json        κάθε pack με hash (SHA-256, 12 χαρακτήρες), μέγεθος, εξαρτήσεις, «ενσωματωμένο» ή όχι, και rev όλου του συνόλου
     v4/sw.js                η γραμμή «const PACKS = […]»: ό,τι είναι ενσωματωμένο (μπαίνει στην αποθήκη της έκδοσης)
   Τα ενσωματωμένα (CY, GR, ΕΕ) έρχονται με την εφαρμογή. Τα άλλα κατεβαίνουν όταν χρειαστούν και μένουν στην αποθήκη «alkyon-region»
   με το hash τους, οπότε δεν σβήνονται σε κάθε αναβάθμιση. Οι παλιές μορφές (laws-local.json, laws-world.json) μένουν όπως είναι για τις
   σημερινές οθόνες· το laws2 → παλιό ελέγχεται εδώ ότι δίνει ακριβώς τα ίδια (αλλιώς το build σταματά). */
import crypto from 'node:crypto';
export const FORMAT_REGION = 'alkyon-region/2', FORMAT_INDEX = 'alkyon-packs/1';
/* τα packs που φορτώνει σήμερα η εφαρμογή (ενσωματωμένα)· το species-med δεν φορτώνεται ακόμα */
export const LIVE = ['laws-local', 'laws-world', 'region-cy', 'species-cy100', 'species-cy100-en', 'region-gr', 'region-gr-local'];
export function laws2() {
  const g = {}; vm.runInContext(fs.readFileSync(path.join(ROOT, 'laws2.js'), 'utf8'), vm.createContext({ window: g, JSON, Object, Array, Error, String }));
  return g.AlkyonLaws2;
}
const J = x => JSON.parse(JSON.stringify(x));
function readRegions() {
  const dir = path.join(ROOT, 'tools/regions'), out = {};
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort()) { const r = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); out[r.id] = r; }
  return out;
}
/* πακέτα χώρας των agents (packs/region/<ID>.json, 78, γύρος 2 15/12): δεδομένα όπως ήρθαν· ο έλεγχος είναι το tools/region/validate.py */
export function regionPacks() {
  const dir = path.join(ROOT, 'packs/region'), out = {};
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort()) {
    const t = fs.readFileSync(path.join(dir, f), 'utf8'), p = JSON.parse(t);
    if (p.id + '.json' !== f) throw new Error('packs/region/' + f + ': id ' + p.id);
    out[p.id] = { p, t };
  }
  return out;
}
const isoOf = m => (m && typeof m.country === 'string') ? m.country : null;
export function buildRegion() {
  const L2 = laws2(), files = {}, problems = [], over = readRegions(), RP = regionPacks();
  const loc = globalsOf(['laws-local.js']).ALKYON_LAWS_LOCAL, w = globalsOf(['laws-world.js']), world = w.ALKYON_LAWS;
  const put = (id, obj) => { files[id] = JSON.stringify(obj) + '\n'; };
  const check = (L, legacy) => { if (!_eq(J(L2.toLegacy(J(L))), J(legacy))) throw new Error(L.id + ': το laws2 δεν δίνει ίδια τα παλιά δεδομένα'); };
  for (const c of Object.keys(loc)) { const ID = c.toUpperCase(), L = J(L2.fromLocal(ID, loc[c], over[ID] && over[ID].checked)); check(L, loc[c]); put('laws2-' + ID, L); }
  for (const c of Object.keys(world)) { const ID = c.toUpperCase(), L = J(L2.fromWorld(ID, world[c])); check(L, world[c]); put('laws2-' + ID, L); }
  { const L = J(L2.fromEu(w.ALKYON_LAWS_EU, over.EU && over.EU.checked)); check(L, w.ALKYON_LAWS_EU); put('laws2-EU', L); }
  for (const id of Object.keys(files)) problems.push(...L2.lint(JSON.parse(files[id])));
  put('emergency', buildEmergency());
  /* manifests: ένα ανά χώρα ISO-2 (υπο-περιοχές = τα πακέτα με match.sub) και ένα ανά ομάδα (EU, EU-MED, EU-BALTIC) */
  const regions = {};
  for (const [id, { p }] of Object.entries(RP)) {
    const iso = isoOf(p.match), sub = p.match && p.match.sub;
    if (iso && sub) continue;                                   /* υπο-περιοχή: πάει μέσα στη χώρα της */
    regions[id] = { id, iso: iso ? iso.toLowerCase() : null, name: null, extends: p.extends || [], embed: false, basins: [], checked: p.checked || null,
      src: [], parts: { pack: ['rp-' + id] }, subs: [], match: p.match || null };
  }
  for (const [id, { p }] of Object.entries(RP)) {
    const iso = isoOf(p.match), sub = p.match && p.match.sub; if (!(iso && sub)) continue;
    if (!regions[iso]) throw new Error(id + ': λείπει η χώρα ' + iso);
    const s = { id, sub: String(sub), extends: p.extends || [], checked: p.checked || null, parts: { pack: ['rp-' + id] }, geo: p.match.geo || null };
    regions[iso].subs.push(s);
  }
  for (const id of Object.keys(regions)) { const r = regions[id], L = files['laws2-' + id];
    if (L) { r.parts.laws = ['laws2-' + id]; const W = world[id.toLowerCase()]; if (W && W.off && !r.src.length) r.src = W.off.map(o => ({ u: o[0], n: o[1] })); } }
  for (const [id, o] of Object.entries(over)) {                 /* χειρόγραφα (tools/regions/): όνομα, πηγή, ενσωμάτωση, επιπλέον κομμάτια και υπο-περιοχές */
    const r = regions[id]; if (!r) throw new Error('tools/regions/' + id + ': δεν υπάρχει πακέτο');
    for (const k of ['name', 'basins', 'src', 'embed']) if (o[k] !== undefined) r[k] = o[k];
    if (o.checked && !r.checked) r.checked = o.checked;
    for (const [k, ids] of Object.entries(o.parts || {})) r.parts[k] = Array.from(new Set((r.parts[k] || []).concat(ids)));
    for (const s of o.subs || []) { if (r.subs.some(x => x.id === s.id)) throw new Error(id + ': διπλή υπο-περιοχή ' + s.id); r.subs.push(s); }
  }
  for (const r of Object.values(regions)) {
    const srcs = new Set(); for (const ru of (RP[r.id].p.rules || [])) if (ru.source && ru.source.url) srcs.add(ru.source.url);
    if (!r.src.length) r.src = Array.from(srcs).slice(0, 3).map(u => ({ u, n: null }));
    const m = { format: FORMAT_REGION, id: r.id, iso: r.iso, name: r.name, extends: r.extends, embed: !!r.embed, basins: r.basins,
      checked: r.checked, src: r.src, match: r.match, parts: r.parts, subs: r.subs };
    for (const e of m.extends.concat(...m.subs.map(s => s.extends || []))) if (!regions[e] && !m.subs.some(s => s.id === e)) throw new Error(r.id + ': extends άγνωστο ' + e);
    for (const ids of Object.values(m.parts).concat(...m.subs.map(s => Object.values(s.parts || {})))) for (const id of ids)
      if (!files[id] && !PACKS[id] && !(id.startsWith('rp-') && RP[id.slice(3)])) throw new Error(r.id + ': άγνωστο κομμάτι ' + id);
    if (!m.src.length) problems.push('country-' + r.id + ': χωρίς πηγή');
    if (!m.checked) problems.push('country-' + r.id + ': χωρίς ημερομηνία ελέγχου');
    put('country-' + r.id, m);
  }
  return { files, regions, problems, RP };
}
/* ---------- r-sos (Φάση 2.1, 15/12/2026): packs/emergency.json — αριθμοί έκτακτης ανάγκης για ~230 χώρες/περιοχές, πάντα ενσωματωμένο ----------
   Βάση: tools/emergency/base.csv (Wikipedia «List of emergency telephone numbers», 15/12/2026· ΑΝΕΠΙΒΕΒΑΙΩΤΟ → «έλεγξε τοπικά»).
   Από πάνω: tools/emergency/official.json (επίσημες πηγές: 112 σε όλη την ΕΕ, Ελλάδα, Κύπρος, Ιαπωνία, Κορέα, λιμενικά). Το VHF κανάλι 16 / DSC ισχύει παντού. */
const EM_ALIAS = { 'republic of congo': 'CG', 'democratic republic of congo': 'CD', 'ivory coast': 'CI', 'saint helena': 'SH', 'sao tome and principe': 'ST',
  'antigua and barbuda': 'AG', 'curacao': 'CW', 'saint barthélemy': 'BL', 'saint kitts and nevis': 'KN', 'saint lucia': 'LC', 'saint martin': 'MF',
  'saint vincent and the grenadines': 'VC', 'trinidad and tobago': 'TT', 'turks and caicos': 'TC', 'saint pierre and miquelon': 'PM', 'hong kong': 'HK',
  'macau': 'MO', 'myanmar': 'MM', 'palestine': 'PS', 'bosnia and herzegovina': 'BA', 'wallis and futuna': 'WF', 'turkey': 'TR' };
export function buildEmergency() {
  const names = {}, D = new Intl.DisplayNames(['en'], { type: 'region' }), AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const OLD = new Set(['CS', 'DD', 'NH', 'RH', 'VD', 'YD', 'BU', 'TP', 'ZR', 'YU', 'SU', 'UK', 'EU', 'EZ', 'UN', 'QO', 'FX', 'AN', 'DY', 'HV', 'NT', 'EA', 'IC', 'CP', 'DG', 'XA', 'XB', 'CT', 'JT', 'MI', 'NQ', 'PC', 'PU', 'PZ', 'WK', 'AQ']);   /* παλιοί/ειδικοί κωδικοί που το Intl ονομάζει όπως τις σημερινές χώρες */
  for (const a of AZ) for (const b of AZ) { const c = a + b; if (OLD.has(c)) continue; try { const n = D.of(c); if (n && n !== c && !names[n.toLowerCase()]) names[n.toLowerCase()] = c; } catch (e) { /* */ } }
  const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/emergency/official.json'), 'utf8'));
  const rows = fs.readFileSync(path.join(ROOT, 'tools/emergency/base.csv'), 'utf8').trim().split('\n').slice(1);
  const BASE = { u: 'https://en.wikipedia.org/wiki/List_of_emergency_telephone_numbers', n: 'Wikipedia: List of emergency telephone numbers (2026-12-15)' };
  const nums = s => String(s || '').split(/ or | and |\//).map(x => x.replace(/\s+/g, '')).filter(x => /^\+?\d[\d-]*$/.test(x)).map(x => x.replace(/-/g, ''));
  const c = {};
  for (const r of rows) {
    const [name, pol, amb, fire, notes] = r.split(','), iso = (EM_ALIAS[name.toLowerCase()] || names[name.toLowerCase()] || '').toLowerCase();
    if (!iso) throw new Error('emergency: άγνωστη χώρα ' + name);
    const e = { call: nums(pol), v: false, src: [BASE] }, nt = notes || '';
    const pick = (re) => { const m = nt.match(re); return m ? nums(m[1])[0] : null; };
    e.police = pick(/Police (\d[\d ]*)/); e.amb = nums(amb)[0] || pick(/Ambulance (\d[\d ]*)/); e.fire = nums(fire)[0] || pick(/Fire (\d[\d ]*)/);
    const gen = pick(/(?:General emergency|Emergency) (\d+)/); if (gen && !e.call.includes(gen)) e.call.unshift(gen);
    const mob = pick(/Mobile (\d+)/); if (mob && !e.call.includes(mob)) e.call.push(mob);
    const sea = pick(/(?:Coast guard|Sea emergency|Maritime) (\d+)/); if (sea) e.sea = [{ n: ['Θάλασσα', 'Sea'], tel: sea, v: false, src: BASE }];
    if (!e.call.length) e.call = [e.amb || e.fire].filter(Boolean);
    for (const k of ['police', 'amb', 'fire']) if (!e[k] || e.call[0] === e[k] && e.call.length === 1) delete e[k];
    c[iso] = e;
  }
  for (const iso of O.eu112.iso) { const e = c[iso] || (c[iso] = { call: [], v: false, src: [] });
    e.call = ['112'].concat(e.call.filter(x => x !== '112')); e.v = true; e.src = [O.eu112.src].concat(e.src); }
  for (const [iso, o] of Object.entries(O.c)) { const e = c[iso] || (c[iso] = { call: [], v: false, src: [] });
    /* m-emg-b1 (Μ1.46): only:true = η χώρα γράφεται ΜΟΝΟ από την επίσημη πηγή· οι αριθμοί του ανεπίσημου καταλόγου φεύγουν, αλλιώς θα έπαιρναν κι αυτοί το v:true της χώρας */
    if (o.only) { if (!o.src || !o.call || O.eu112.iso.includes(iso)) throw new Error('emergency ' + iso + ': το only θέλει δικά του call και src και δεν μπαίνει σε χώρα του eu112');
      e.call = []; e.src = []; for (const k of ['police', 'amb', 'fire', 'sea']) delete e[k]; }
    if (o.call) e.call = o.call.concat(e.call.filter(x => !o.call.includes(x)));
    for (const k of ['police', 'amb', 'fire', 'note', 'subs', 'checked']) if (o[k] !== undefined) e[k] = o[k];
    if (o.v !== undefined) e.v = o.v; if (o.src) e.src = o.src.concat(e.src);
    if (o.sea) e.sea = o.sea; }
  for (const [iso, e] of Object.entries(c)) { if (!e.call.length) throw new Error('emergency ' + iso + ': χωρίς αριθμό'); for (const x of e.call.concat((e.sea || []).map(s => s.tel))) if (!/^\+?\d{2,15}$/.test(x)) throw new Error('emergency ' + iso + ': ' + x); }
  return { format: 'alkyon-emergency/1', checked: O.checked, vhf: { ch: 16, dsc: true }, fallback: ['112'], c: Object.fromEntries(Object.entries(c).sort()) };
}
const sha = t => crypto.createHash('sha256').update(t, 'utf8').digest('hex').slice(0, 12);
/* index: όλα τα packs (παλιά + νέα) με hash. Εξαρτήσεις manifest = τα κομμάτια του + οι manifests που επεκτείνει */
export function buildIndex(legacyTxt, region) {
  const packs = {}, R = region.regions;
  for (const id of Object.keys(PACKS)) { const t = legacyTxt[id]; packs[id] = { f: id + '.json', h: sha(t), b: Buffer.byteLength(t), kind: PACKS[id].kind, embed: LIVE.includes(id), deps: [] }; }
  const embedOf = {}; for (const r of Object.values(R)) if (r.embed) { embedOf['country-' + r.id] = 1; for (const ids of Object.values(r.parts || {})) ids.forEach(i => { embedOf[i] = 1; }); }
  for (const [id, { t }] of Object.entries(region.RP)) packs['rp-' + id] = { f: 'region/' + id + '.json', h: sha(t), b: Buffer.byteLength(t), kind: 'region-pack', embed: !!embedOf['rp-' + id], deps: [] };
  for (const id of Object.keys(region.files).sort()) {
    const t = region.files[id], m = id.startsWith('country-') ? JSON.parse(t) : null;
    const deps = m ? [].concat(...Object.values(m.parts)).concat(m.extends.map(e => 'country-' + e)) : [];   /* υπο-περιοχές: φορτώνονται μόνο όταν χρειαστούν */
    packs[id] = { f: id + '.json', h: sha(t), b: Buffer.byteLength(t), kind: m ? 'country' : id === 'emergency' ? 'emergency' : 'laws', embed: !!embedOf[id] || id === 'emergency', deps };
  }
  for (const [id, p] of Object.entries(packs)) for (const d of p.deps) if (!packs[d]) throw new Error(id + ': λείπει εξάρτηση ' + d);
  const ids = Object.keys(packs).sort(), countries = {};
  for (const r of Object.values(R)) if (r.iso) countries[r.iso] = r.id;
  const o = { format: FORMAT_INDEX, rev: sha(ids.map(i => i + ':' + packs[i].h).join(',')), countries: Object.fromEntries(Object.entries(countries).sort()), packs: Object.fromEntries(ids.map(i => [i, packs[i]])) };
  return JSON.stringify(o) + '\n';
}
/* η γραμμή του service worker με τα ενσωματωμένα */
export function swLine(indexTxt) {
  const I = JSON.parse(indexTxt), list = ['../packs/index.json'].concat(Object.keys(I.packs).filter(i => I.packs[i].embed).map(i => '../packs/' + I.packs[i].f));
  return "const PACKS = [" + list.map(x => "'" + x + "'").join(', ') + "]; /* @generated: node tools/build-packs.mjs (από packs/index.json) */";
}
export function buildAll() {
  const out = {}, legacy = {};
  for (const id of Object.keys(PACKS)) { legacy[id] = JSON.stringify(build(id)) + '\n'; out['packs/' + id + '.json'] = legacy[id]; }
  const region = buildRegion();
  for (const [id, t] of Object.entries(region.files)) out['packs/' + id + '.json'] = t;
  const idx = buildIndex(legacy, region); out['packs/index.json'] = idx;
  const swp = path.join(ROOT, 'v4/sw.js'), sw = fs.readFileSync(swp, 'utf8');
  if (!/^const PACKS = .*$/m.test(sw)) throw new Error('v4/sw.js: λείπει η γραμμή const PACKS');
  out['v4/sw.js'] = sw.replace(/^const PACKS = .*$/m, swLine(idx));
  return { out, problems: region.problems };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check'); let bad = 0;
  const { out, problems } = buildAll();
  const known = new Set(fs.readdirSync(path.join(ROOT, 'packs')).filter(f => /^(laws2|country)-.*\.json$|^emergency\.json$/.test(f)).map(f => 'packs/' + f));
  for (const [f, txt] of Object.entries(out)) {
    known.delete(f); const fp = path.join(ROOT, f);
    if (check) { const cur = fs.existsSync(fp) ? fs.readFileSync(fp, 'utf8') : ''; if (cur !== txt) { console.log('ΠΑΛΙΟ: ' + f); bad++; } }
    else { fs.writeFileSync(fp, txt); if (f.startsWith('packs/')) console.log(f, Math.round(txt.length / 1024) + ' KB'); }
  }
  for (const f of known) { if (check) { console.log('ΠΕΡΙΤΤΟ: ' + f); bad++; } else { fs.unlinkSync(path.join(ROOT, f)); console.log('σβήστηκε ' + f); } }
  if (problems.length) console.log('Σημειώσεις lint (' + problems.length + '):\n  ' + problems.join('\n  '));
  if (bad) process.exit(1);
}
