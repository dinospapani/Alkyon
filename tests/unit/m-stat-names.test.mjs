/* m-stat-names (Dinos 27/12/2026 08:52): ένα είδος = ένα όνομα στα Στατιστικά, και ένας κοινός κανόνας ομάδων (v4/spgroup.js).
   Τρέχουν οι πραγματικές λίστες ειδών, spcanon.js, spgroup.js, records.js, rate.js. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const REGION = SRC('v4/core.js').match(/window\.AK\.region=function[\s\S]*?return 'gr'; \};/)[0];
function load(o = {}) {
  const w = { LANG: o.en ? 'en' : 'el', AK: {}, localStorage: { getItem: k => k === 'alkyon-fprof' ? JSON.stringify(o.prof || 'boat') : null } };
  w.window = w; vm.createContext(w); vm.runInContext(REGION, w);
  for (const f of ['knowledge.js', 'species.js', 'v4/spcanon.js', 'v4/spgroup.js', 'regions.js', 'cy100.js']) vm.runInContext(SRC(f), w, { filename: f });
  return w;
}
const DAM = { lat: 34.9, lon: 33.0 }, GR = { lat: 39.66, lon: 20.88 };

test('άτονα και κεφαλαία μετρούν μαζί· κανένα ζευγάρι ειδών δεν μπερδεύεται όταν φύγουν οι τόνοι', () => {
  const w = load();
  for (const n of ['Σαργός', 'ΣΑΡΓΟΣ', 'ΣΑΡΓΌΣ', 'σαργος', ' σαργός ']) assert.equal(w.spKey(n), 'diplodus sargus', n);
  for (const e of w.SPECIES_DB) for (const n of String(e[0] || '').split('/').map(x => x.trim()).filter(x => x.length > 2)) assert.equal(w.spKey(n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase(), 'boat'), w.spKey(n, 'boat'), n);
  assert.equal(w.dataName('σαργος'), 'Σαργός'); assert.equal(w.dataName('Μινέρι'), 'Μινέρι'); for (const [a, b] of [['ΜΙΝΕΡΙ', 'Μινέρι'], ['ΟΡΦΟΣ', 'Ορφός'], ['ζαργανα', 'Ζαργάνα'], ['ΛΑΜΠΟΥΚΑ', 'Λαμπούκα']]) assert.equal(w.dataName(a), b, 'ίδια λέξη, μόνο ο τόνος');   /* η σωστή γραφή του χρήστη μένει */
  assert.equal(w.spKey('ΆΓΝΩΣΤΟ ψάρι'), w.spKey('αγνωστο ψαρι')); assert.equal(w.spLatin('αγνωστο ψαρι'), null);
});
test('Λαμπούκα = Mahi mahi = Κυνηγός· Ερυθρός τόνος = Bluefin tuna = Τόνος', () => {
  const w = load(); for (const n of ['Λαμπούκα', 'λαμπουκα', 'Mahi mahi', 'Mahi-mahi', 'Κυνηγός', 'Common dolphinfish']) assert.equal(w.spKey(n), 'coryphaena hippurus', n);
  for (const n of ['Ερυθρός τόνος', 'Bluefin tuna', 'Τόνος', 'Τούνα', 'Atlantic bluefin tuna']) assert.equal(w.spKey(n), 'thunnus thynnus', n);
});
test('Πέρκα, Λούτσος: με το νερό του ψαριού, ίδιο ό,τι ψάρεμα κι αν έχει τώρα ο χρήστης', () => {
  for (const prof of ['boat', 'lake']) { const w = load({ prof }), k = (species, x) => w.spKeyB({ species, ...x });
    assert.equal(k('Πέρκα', { prof: 'lake' }), 'perca fluviatilis'); assert.equal(k('περκα', { prof: 'shore' }), 'serranus scriba'); assert.equal(k('Πέρκα', {}), 'serranus scriba');
    assert.equal(k('Λούτσος', { prof: 'lake', water: 'river' }), 'esox lucius'); assert.equal(k('Λούτσος', { prof: 'boat' }), 'sphyraena sphyraena'); assert.equal(k('Λούτσος', { water: 'river' }), 'esox lucius'); }
  const w = load(); assert.equal(w.dataNameB({ species: 'Πέρκα', prof: 'lake' }), 'Πέρκα γλυκού νερού'); assert.equal(w.dataNameB({ species: 'Πέρκα', prof: 'boat' }), 'Πέρκα');
});
test('παλιό ψάρι χωρίς ψάρεμα: το νερό της εξόδου του, αλλιώς θάλασσα', () => {
  const w = load({ prof: 'lake' }), T = { id: 't', prof: 'lake' }; w.AK.effort = { ownerOf: b => b.trip === 't' ? T : null };
  assert.equal(w.spKeyB({ species: 'Πέρκα', trip: 't' }), 'perca fluviatilis'); assert.equal(w.spKeyB({ species: 'Λαυράκι', trip: 't', ...DAM }), 'micropterus nigricans'); assert.equal(w.AlkyonSpGroup.of({ species: 'Πέρκα', trip: 't' }), 'fresh');
  assert.equal(w.spKeyB({ species: 'Πέρκα' }), 'serranus scriba'); T.prof = undefined; T.water = 'river'; assert.equal(w.spKeyB({ species: 'Λούτσος', trip: 't' }), 'esox lucius');
});
test('«Λαυράκι» σε φράγμα Κύπρου = black bass· θάλασσα, άλλη χώρα, χωρίς θέση: μένει όπως γράφτηκε', () => {
  const w = load(), b = { species: 'Λαυράκι', prof: 'lake', ...DAM }, c = JSON.stringify(b);
  assert.equal(w.spKeyB(b), 'micropterus nigricans'); assert.equal(w.dataNameB(b), 'Λαυράκι (black bass)'); assert.equal(JSON.stringify(b), c, 'η εγγραφή δεν αλλάζει');
  assert.equal(w.spKeyB({ species: 'black bass', prof: 'lake', ...DAM }), 'micropterus nigricans');
  for (const x of [{ prof: 'boat', ...DAM }, { prof: 'shore', ...DAM }, { prof: 'lake', ...GR }, { prof: 'lake' }, { prof: 'lake', lat: null, lon: null }]) assert.equal(w.spKeyB({ species: 'Λαυράκι', ...x }), 'dicentrarchus labrax', JSON.stringify(x));
  assert.equal(load({ en: true }).dataNameB(b), 'Largemouth bass');
});
test('ομάδες: κάθε είδος της εφαρμογής έχει ομάδα (και όσα προστεθούν)· «Άλλα» μόνο οστρακοειδή', () => {
  const w = load(), G = w.AlkyonSpGroup, all = [...w.SPECIES_DB.map(e => e[2]), ...w.SPKB.map(x => x.l), ...w.CY100.map(x => x.l)];
  assert.ok(w.SPECIES_DB.length >= 536); assert.deepEqual(all.filter(l => !G.ofLatin(l)), [], 'είδος χωρίς ομάδα: βάλε το γένος στο v4/spgroup.js');
  assert.ok(all.filter(l => G.ofLatin(l) === 'other').every(l => /^(charonia|eriphia|hexaplex|homarus|lithophaga|maja|melicertus|mytilus|ostrea|palinurus|patella|pecten|pinna|portunus|scyllarides|venus)\b/i.test(l)));
});
test('ομάδες: η μοιρασιά που ενέκρινε ο Dinos', () => {
  const w = load(), G = w.AlkyonSpGroup, is = (g, L) => L.split(' · ').forEach(n => assert.equal(G.of({ species: n, prof: 'boat', kg: 0.3 }), g, n));
  is('big', 'Ροφός · Ορφός · Στήρα · Σφυρίδα · Βλάχος · Συναγρίδα · Φαγκρί · Μαγιάτικο · Μινέρι · Κυνηγός · Λίτσα · Τόνος · Τονάκι · Μάκερελ · Μουγγρί · Κρανιός · Σαλάχι · ΚΑΡΧΑΡΙΑΣ');
  is('mid', 'Σαργός · Τσιπούρα · Λυθρίνι · Λαβράκι · Μπαλάς · Μουρμούρα · Σκαθάρι · Ούγενα · Μελανούρι · Παλαμίδα · Γοφάρι · Λούτσος · Κέφαλος · Μπαρμπούνι · Κουτσομούρα · Σκάρος · Κουρκούνα · Σάλπα · Σκορπίνα · Λεοντόψαρο · Μυλοκόπι');
  is('small', 'Γόπα · Σαρδέλα · Σαφρίδι · Μαρίδα · Κολιός · Σκουμπρί · Ζαργάνα · Χάνος · Πέρκα · Γύλος · Αθερίνα · Γαύρος · Φρίσσα');
  is('ceph', 'Καλαμάρι · ΚΑΛΑΜΑΡΙ · Σουπιά · Χταπόδι · Θράψαλο · Σουπιοκαλάμαρο · Squid'); is('other', 'Αστακός · Κάτι άλλο');
  assert.equal(G.of({ prof: 'boat' }), 'other'); assert.equal(G.of({ species: 'Λαγοκέφαλος', latin: 'Lagocephalus sceleratus' }), 'pest');
  assert.equal(G.of({ species: 'Πέρκα', prof: 'lake' }), 'fresh'); assert.equal(G.of({ species: 'Κάτι', prof: 'lake', water: 'river' }), 'fresh'); assert.equal(G.of({ species: 'Κυπρίνος', prof: 'boat' }), 'fresh');
  assert.equal(G.of({ species: 'Snapper χ', latin: 'Lutjanus campechanus', prof: 'boat' }), 'big'); assert.equal(G.of({ species: 'Νέο', latin: 'Epinephelus polyphekadion', prof: 'boat' }), 'big', 'νέο είδος γνωστού γένους');
  assert.equal(G.ofLatin('Novus piscis'), null); assert.ok(G.add('Novus', 'small')); assert.equal(G.ofLatin('Novus piscis'), 'small'); assert.ok(!G.add('Novus', 'τίποτα'));
});
const GKEY = (SRC('v4/records.js').match(/GK='([^']+)'/) || [])[1];
function recs(bites) {
  const w = load(), subs = {}, h = (tag, a, ...k) => { const e = { tag, a: a || {}, k: k.flat().filter(Boolean), append(...x) { e.k.push(...x.filter(Boolean)); }, replaceChildren(...x) { e.k = x; } }; e.tx = () => [e.a.text || ''].concat(...e.k.map(x => x.tx ? x.tx() : [])).filter(Boolean); return e; };
  let L = bites, msgs = []; const timers = [], mem = {};
  Object.assign(w.AK, { T: el => el, EN: false, h, ls: { get: (k, d) => k in mem ? mem[k] : d, set: (k, v) => { mem[k] = v; } }, num: (v, d) => Number(v).toFixed(d), pad: n => String(n).padStart(2, '0'), store: { bites: () => L, raw: () => [], get: (_, id) => L.find(x => x.id === id) }, on: (n, f) => { subs[n] = f; }, dateShort: d => d, toast: m => msgs.push(m), toastSoft: m => msgs.push(m) });
  w.setTimeout = f => { timers.push(f); return 0; }; w.document = { querySelector: () => null }; vm.runInContext(SRC('v4/records.js'), w);
  const run = () => { while (timers.length) timers.shift()(); }; run();
  return { add: b => { L = L.concat(b); msgs = []; subs.store('alkyon-bites'); run(); return msgs; }, card: () => { const p = h('div'); w.AK.recordsCards(p); return p.tx().join('|'); }, goal: (sp, n) => { mem[GKEY] = [{ id: 'g', type: sp ? 'one' : 'species', per: 'year', n, sp: sp || '' }]; const p = h('div'); w.AK.recordsCards(p); return p.tx().find(x => / \/ /.test(x)); } };
}
test('ρεκόρ: Πέρκα λίμνης και θάλασσας χωριστά· black bass όχι ρεκόρ λαυρακιού· λαμπούκα και κυνηγός ένα', () => {
  const y = '2026-05-01', R = recs([{ id: 'a', species: 'Πέρκα', prof: 'boat', kg: 0.1, date: y }, { id: 'b', species: 'Λαυράκι', prof: 'shore', kg: 1, date: y }, { id: 'c', species: 'Κυνηγός', prof: 'boat', kg: 3, date: y }]);
  assert.deepEqual(R.add({ id: 'd', species: 'Πέρκα', prof: 'lake', kg: 0.5, date: y }), ['🎉 Πρώτη φορά: Πέρκα γλυκού νερού!']);
  assert.deepEqual(R.add({ id: 'e', species: 'Λαυράκι', prof: 'lake', ...DAM, kg: 2, date: y }), ['🎉 Πρώτη φορά: Λαυράκι (black bass)!']);
  assert.match(R.add({ id: 'f', species: 'λαμπουκα', prof: 'boat', kg: 4, date: y })[0], /^🏆 Νέο ρεκόρ: Λαμπούκα 4\.00 kg \(πριν 3\.00 kg\)/);
  const c = R.card(); for (const s of ['Πέρκα γλυκού νερού|0.5 kg', '|Πέρκα|0.1 kg', 'Λαυράκι (black bass)|2 kg', '|Λαυράκι|1 kg']) assert.ok(c.includes(s), s + ' … ' + c);
});
test('στόχος «ένα είδος»: μένει ό,τι μετρούσε με το όνομα· πιάνει και το νέο όνομα· «διαφορετικά είδη» με το νερό', () => {
  const d = new Date().getFullYear() + '-01-01', R = recs([{ id: 'a', species: 'Λαυράκι', prof: 'lake', ...DAM, date: d, cnt: 2 }, { id: 'b', species: 'λαβρακι', prof: 'shore', date: d }, { id: 'c', species: 'ΛΑΜΠΟΥΚΑ', prof: 'boat', date: d }, { id: 'e', species: 'Πέρκα', prof: 'lake', date: d }, { id: 'f', species: 'Πέρκα', prof: 'boat', date: d }]);
  assert.equal(R.goal('Λαυράκι', 9), '3 / 9'); assert.equal(R.goal('Λαυράκι (black bass)', 9), '2 / 9'); assert.equal(R.goal('black bass', 9), '2 / 9'); assert.equal(R.goal('Κυνηγός', 9), '1 / 9'); assert.equal(R.goal('', 9), '5 / 9');
});
test('ό,τι όνομα δείχνει το dataNameB ξαναδίνει το ίδιο κλειδί και την ίδια ομάδα (ΕΛ, EN)', () => {
  for (const en of [false, true]) { const w = load({ en });
    for (const b of [{ species: 'Λαυράκι', prof: 'lake', ...DAM }, { species: 'Πέρκα', prof: 'lake' }, { species: 'Λούτσος', prof: 'lake' }, { species: 'Πέρκα', prof: 'boat' }, { species: 'ΛΑΜΠΟΥΚΑ', prof: 'boat' }]) {
      const n = { ...b, species: w.dataNameB(b) }; assert.equal(w.spKeyB(n), w.spKeyB(b), n.species); assert.equal(w.AlkyonSpGroup.of(n), w.AlkyonSpGroup.of(b), n.species); } }
});
test('εγγραφές χωρίς λατινικό: ποτάμι Κύπρου δεν είναι φράγμα, calamari, καραβίδα και χωρίς είδος στη λίμνη· οι ομάδες αθροίζουν στο σύνολο', () => {
  const w = load(), G = w.AlkyonSpGroup; assert.equal(w.spKeyB({ species: 'Λαυράκι', prof: 'lake', water: 'river', ...DAM }), 'dicentrarchus labrax');
  assert.ok(G.isCeph({ species: 'Calamari' })); assert.equal(G.of({ prof: 'lake' }), 'other'); assert.equal(G.of({ species: 'Κάτι', latin: 'Astacus astacus', prof: 'lake' }), 'other'); assert.equal(G.of({ species: 'Κουνουπιέρης', prof: 'lake' }), 'fresh');
  w.AK.effort = { ownerOf: () => ({ prof: 'lake', water: 'river' }) }; assert.equal(w.spKeyB({ species: 'Λαυράκι', ...DAM }), 'dicentrarchus labrax', 'ποτάμι από την έξοδο'); assert.equal(w.spKeyB({ species: 'Πέρκα' }), 'perca fluviatilis'); delete w.AK.effort;
  for (const n of ['Καραβίδα', 'Crayfish', 'ΚΑΒΟΥΡΙ']) assert.equal(G.of({ species: n, prof: 'lake' }), 'other', n); assert.equal(w.dataName('ΛΟΥΤΣΙΟΠΕΡΚΑ'), 'Λουτσιοπέρκα');
  assert.equal(w.spKey('Ποντικός'), w.spKey('Pearly razorfish'));
  const L = [['Γόπα', 40, 'boat'], ['Ροφός', 1, 'spear'], ['', 3, 'boat'], ['Λαγοκέφαλος', 2, 'boat'], ['Πέρκα', 5, 'lake'], ['Calamari', 7, 'shore'], ['Σαργός', 4, 'shore'], ['Αστακός', 1, 'boat']].map(x => ({ species: x[0], cnt: x[1], prof: x[2] })), s = {};
  L.forEach(b => { const g = G.of(b); assert.ok(G.ORDER.includes(g)); s[g] = (s[g] || 0) + b.cnt; }); assert.deepEqual(s, { small: 40, big: 1, other: 4, pest: 2, fresh: 5, ceph: 7, mid: 4 });
});
test('σύνδεση: το spgroup.js φορτώνει μετά το spcanon.js και πριν από όποιον το χρησιμοποιεί, και είναι στο SHELL· ένας κανόνας για καλαμάρια, σουπιές, χταπόδια', () => {
  const I = SRC('v4/index.html'), at = f => I.indexOf('src="' + f + '"'); assert.ok(at('spcanon.js') > 0 && at('spgroup.js') > at('spcanon.js'));
  for (const f of ['bite-form.js', 'lure-adv.js', 'effort.js', 'rate.js', 'records.js']) { const i = at(f); assert.ok(i < 0 || i > at('spgroup.js'), f); }
  assert.ok(SRC('v4/sw.js').includes("'spgroup.js'")); for (const f of ['effort.js', 'bite-form.js', 'lure-adv.js']) assert.ok(!/CEPH_LA=\/\^/.test(SRC('v4/' + f)), f);
  for (const f of ['spgroup.js']) assert.ok(!/localStorage|fetch\(|\.save\(/.test(SRC('v4/' + f)), 'μόνο ανάγνωση');
});
