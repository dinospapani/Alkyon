/* r-a1 (Dinos 15/12/2026 19:14 «Ναι»): διορθώσεις ονομάτων ειδών από τον έλεγχο της βιβλιοθήκης (15/12).
   Τα ψάρια που είναι ήδη γραμμένα δεν αλλάζουν: τα παλιά ονόματα/λατινικά δίνουν το ίδιο κλειδί (spKey) με τα σωστά. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

function load(lang = 'el', prof = '"boat"') {
  const store = new Map([['alkyon-fprof', prof]]);
  const win = { LANG: lang };
  const ctx = vm.createContext({ window: win, localStorage: { getItem: k => store.get(k) ?? null }, JSON, Object, Array, String, Math });
  for (const f of ['species.js', 'cy100.js', 'v4/spcanon.js']) vm.runInContext(R(f), ctx, { filename: f });
  return win;
}
const db = w => Object.fromEntries(w.SPECIES_DB.map(r => [r[2], r]));

test('ονόματα: Τούρνα, Αστακός, Ευρωπαϊκός αστακός, Μερλούτσο/Μπακαλιάρος, Μπακαλιάρος Ατλαντικού, Pacific chub mackerel', () => {
  const d = db(load());
  assert.equal(d['Esox lucius'][0], 'Τούρνα');
  assert.equal(d['Palinurus elephas'][0], 'Αστακός');
  assert.equal(d['Homarus gammarus'][0], 'Ευρωπαϊκός αστακός / Αστακοκαραβίδα'); assert.equal(load().spKey('Αστακοκαραβίδα'), 'homarus gammarus');
  assert.equal(d['Merluccius merluccius'][0], 'Μερλούτσο / Μπακαλιάρος');
  assert.equal(d['Gadus morhua'][0], 'Μπακαλιάρος Ατλαντικού');
  assert.equal(d['Scomber japonicus'][1], 'Pacific chub mackerel');
  assert.equal(d['Micropterus nigricans'][1], 'Largemouth bass'); assert.equal(d['Micropterus salmoides'][1], 'Florida bass');
  assert.ok(d['Dipturus intermedius']); assert.match(R('regions.js'), /\[null,"Bowfin","Amia ocellicauda","f"\],\[null,"Eastern bowfin","Amia calva","f"\]/);
});
test('σωστά λατινικά σε species.js / cy100 / cy100-en / spdepth· κανένα παλιό', () => {
  for (const f of ['species.js', 'cy100.js', 'cy100-en.js', 'spdepth.js'])
    for (const bad of ['Sparisome', 'Schyliorhinus', 'Trigloporus', 'Dasyatis centroura', 'Rhinobatos cemiculus', 'Atherinomorus lacunosus"', 'Etrumeus teres', 'Pempheris vanicolensis'])
      assert.ok(!R(f).toLowerCase().includes(bad.toLowerCase()), f + ': ' + bad);
  const cy = load().CY100; const k = Object.fromEntries(cy.map(x => [x.n, x.l]));
  assert.equal(k['Κολιός'], 'Scomber colias'); assert.equal(k['Σκάρος'], 'Sparisoma cretense'); assert.equal(k['Φατσούι'], 'Pempheris rhomboidea');
});
test('παλιά ψάρια: το παλιό όνομα/λατινικό μετρά μαζί με το σωστό (spKey), τίποτα δεν ξαναγράφεται', () => {
  const w = load();
  assert.equal(w.spKey('Pempheris vanicolensis'), 'pempheris rhomboidea');
  assert.equal(w.spKey('Sparisome cretense'), 'sparisoma cretense');
  assert.equal(w.spKey('Καραβίδα'), 'palinurus elephas');
  assert.equal(w.spKey('Αστακός'), 'palinurus elephas');
  assert.equal(w.spKey('Μπακαλιάρος'), 'merluccius merluccius');
  assert.equal(w.spKey('Φατσούι'), w.spKey('Pempheris vanicolensis'));
});
test('λούτσος: θάλασσα = λούτσος (Sphyraena), λίμνη = Τούρνα (Esox)· «τούρνα» στη λίμνη', () => {
  assert.equal(load('el', '"boat"').spKey('Λούτσος'), 'sphyraena sphyraena');
  assert.equal(load('el', '"lake"').spKey('Λούτσος'), 'esox lucius');
  assert.equal(load('el', '"lake"').spKey('Τούρνα'), 'esox lucius');
  assert.match(R('v4/bite-form.js'), /'τούρνα':'Esox lucius'/);
});
test('δεδομένα που κρατούνται με το λατινικό: εικόνα largemouth, βάρος/μήκος κολιού', () => {
  assert.match(R('v4/log-view.js'), /'largemouth bass':'micropterus-salmoides','micropterus nigricans':'micropterus-salmoides'/);
  assert.match(R('v4/extras.js'), /'Scomber colias':\[0\.0068,3\.17\]/); assert.match(R('v4/extras.js'), /'Scomber colias':\[3,64\]/);
  assert.match(R('v4/bite-form.js'), /var COMMONL=\['Cyprinus carpio','Micropterus nigricans',/);
});
